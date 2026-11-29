import supertest from 'supertest';
import app from '../../src/app';
import tmdbHTTPClient from '../../src/apis/tmdb/httpClient';
import tvShowDetailed from '../../__fixtures__/tvShowDetailed.json';

const agent = supertest(app);
const uri = (id: number | string, season: number | string) => `/api/tv-shows/${id}/seasons/${season}/episode-ratings`;

afterEach(() => jest.restoreAllMocks());

it('maps season episode ratings and caches them per TV show and season number', async () => {
    const get = jest
        .spyOn(tmdbHTTPClient, 'get')
        .mockResolvedValueOnce({
            episodes: [
                { episode_number: 1, name: 'Winter Is Coming', air_date: '2011-04-17', vote_average: 8.9, vote_count: 20, overview: 'Excluded' },
                { episode_number: 2, name: '', air_date: null, vote_average: 0, vote_count: 0 },
            ],
        })
        .mockResolvedValue({ episodes: [] });

    const expected = [
        { episodeNumber: 1, name: 'Winter Is Coming', airDate: '2011-04-17', rating: 8.9 },
        { episodeNumber: 2, name: 'Episode 2', airDate: null, rating: null },
    ];
    await agent.get(uri(1399, 1)).expect(200, expected);
    await agent.get(uri(1399, 0)).expect(200, []);
    await agent.get(uri(1400, 1)).expect(200, []);
    await agent.get(uri(1399, 1)).expect(200, expected);
    expect(get.mock.calls).toEqual([['/tv/1399/season/1'], ['/tv/1399/season/0'], ['/tv/1400/season/1']]);
});

it.each([
    [0, 1],
    [1399, -1],
    [1399, 1.5],
    [1399, 2_147_483_648],
])('rejects invalid ID %s or season %s before requesting TMDB', async (id, season) => {
    const get = jest.spyOn(tmdbHTTPClient, 'get');
    await agent.get(uri(id, season)).expect(400, { error: { message: 'Invalid request' } });
    expect(get).not.toHaveBeenCalled();
});

it('rejects a TV search query longer than 200 characters before requesting TMDB', async () => {
    const get = jest.spyOn(tmdbHTTPClient, 'get');
    await agent
        .get('/api/tv-shows/search')
        .query({ query: 'x'.repeat(201) })
        .expect(400, { error: { message: 'Invalid request' } });
    expect(get).not.toHaveBeenCalled();
});

it('normalizes malformed TV search JSON as an upstream error', async () => {
    jest.spyOn(tmdbHTTPClient, 'get').mockResolvedValue({ page: 1, results: null });

    await agent
        .get('/api/tv-shows/search')
        .query({ query: 'malformed response' })
        .expect(502, { error: { message: 'Catalog provider unavailable' } });
});

it('normalizes a TV detail response without seasons as an upstream error', async () => {
    const get = jest.spyOn(tmdbHTTPClient, 'get').mockResolvedValue({ id: 1399, name: 'Game of Thrones', genres: [], seasons: null });

    await agent.get('/api/tv-shows/1399').expect(502, { error: { message: 'Catalog provider unavailable' } });
    expect(get).toHaveBeenCalledWith('/tv/1399?append_to_response=aggregate_credits');
});

it('maps appended aggregate credits and features the latest regular season', async () => {
    const get = jest.spyOn(tmdbHTTPClient, 'get').mockResolvedValue(tvShowDetailed);

    const response = await agent.get('/api/tv-shows/1399');

    expect(response.status).toBe(200);
    expect(get).toHaveBeenCalledWith('/tv/1399?append_to_response=aggregate_credits');
    expect(response.body.creators).toEqual(['David Benioff', 'D.B. Weiss']);
    expect(response.body.cast[0]).toMatchObject({ name: 'Kit Harington', character: 'Jon Snow' });
    expect(response.body.featuredSeasonNumber).toBe(8);
    expect(response.body.featuredSeasonLabel).toBe('Latest season');
});

it('validates and maps watch providers by region and season', async () => {
    const get = jest.spyOn(tmdbHTTPClient, 'get').mockResolvedValue({
        id: 1399,
        results: {
            US: {
                link: 'https://www.themoviedb.org/tv/1399/watch?locale=US',
                flatrate: [{ logo_path: '/stream.png', provider_id: 8, provider_name: 'Stream One', display_priority: 1 }],
                rent: [{ logo_path: null, provider_id: 9, provider_name: 'Rental', display_priority: 2 }],
            },
        },
    });

    await agent
        .get('/api/tv-shows/1399/seasons/2/watch-providers')
        .query({ region: 'US' })
        .expect(200, {
            region: 'US',
            link: 'https://www.themoviedb.org/tv/1399/watch?locale=US',
            providers: {
                streaming: [{ id: 8, name: 'Stream One', logo: 'https://example.org/w92/stream.png' }],
                free: [],
                ads: [],
                rent: [{ id: 9, name: 'Rental', logo: null }],
                buy: [],
            },
        });
    expect(get).toHaveBeenCalledWith('/tv/1399/season/2/watch/providers');
    await agent
        .get('/api/tv-shows/1399/seasons/2/watch-providers')
        .query({ region: 'CA' })
        .expect(200, {
            region: 'CA',
            link: null,
            providers: { streaming: [], free: [], ads: [], rent: [], buy: [] },
        });
    expect(get).toHaveBeenCalledTimes(2);
});

it.each(['', 'us', 'USA', '1'])('rejects invalid provider region %s before requesting TMDB', async (region) => {
    const get = jest.spyOn(tmdbHTTPClient, 'get');
    await agent.get('/api/tv-shows/1399/seasons/1/watch-providers').query({ region }).expect(400);
    expect(get).not.toHaveBeenCalled();
});

it('rejects unsafe watch-provider links from the upstream response', async () => {
    jest.spyOn(tmdbHTTPClient, 'get').mockResolvedValue({
        id: 1399,
        results: { US: { link: 'javascript:alert(1)', flatrate: [] } },
    });

    await agent.get('/api/tv-shows/1399/seasons/5/watch-providers').query({ region: 'US' }).expect(502);
});

it('returns a normalized error for malformed season data and allows retry', async () => {
    const get = jest.spyOn(tmdbHTTPClient, 'get').mockResolvedValueOnce({ episodes: null }).mockResolvedValueOnce({ episodes: [] });
    await agent.get(uri(1399, 5)).expect(502, { error: { message: 'Catalog provider unavailable' } });
    await agent.get(uri(1399, 5)).expect(200, []);
    expect(get).toHaveBeenCalledTimes(2);
});
