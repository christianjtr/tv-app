import supertest from 'supertest';
import app from '../../src/app';
import tmdbHTTPClient from '../../src/apis/tmdb/httpClient';

const agent = supertest(app);
const originalTrustProxy = app.get('trust proxy');

afterEach(() => {
    app.set('trust proxy', originalTrustProxy);
    jest.restoreAllMocks();
});

it('limits TMDB requests to 60 per minute per client IP', async () => {
    app.set('trust proxy', 1);
    jest.spyOn(console, 'info').mockImplementation();
    const get = jest.spyOn(tmdbHTTPClient, 'get').mockResolvedValue({ page: 1, results: [] } as never);

    for (let index = 0; index < 60; index++) {
        await agent
            .get('/api/movies/search')
            .set('X-Forwarded-For', '203.0.113.1')
            .query({ query: `rate-limit-${index}` })
            .expect(200);
    }

    const limited = await agent.get('/api/movies/search').set('X-Forwarded-For', '203.0.113.1').query({ query: 'rate-limit-blocked' });
    expect(limited.status).toBe(429);
    expect(limited.body).toEqual({ error: { message: 'Too many requests' } });
    expect(limited.headers.ratelimit).toBeDefined();
    expect(limited.headers['retry-after']).toBeDefined();
    expect(get).toHaveBeenCalledTimes(60);

    await agent.get('/api/movies/search').set('X-Forwarded-For', '203.0.113.2').query({ query: 'other-client' }).expect(200);
    expect(get).toHaveBeenCalledTimes(61);
});
