import HTTPStatus from 'http-status';
import supertest from 'supertest';
import tmdbHTTPClient from '../../src/apis/tmdb/httpClient';
import app from '../../src/app';

const agent = supertest(app);
const uri = '/api/browse';
const listResponse = { page: 1, total_pages: 3, total_results: 48, results: [] };

afterEach(() => jest.restoreAllMocks());

it('returns a normalized, paginated catalog page', async () => {
    const get = jest.spyOn(tmdbHTTPClient, 'get').mockResolvedValue({
        page: 2,
        total_pages: 4,
        total_results: 80,
        results: [
            {
                id: 10,
                title: 'Popular movie',
                overview: '',
                release_date: '2024-01-01',
                vote_average: 7.5,
                backdrop_path: '/backdrop.jpg',
                poster_path: '/poster.jpg',
            },
        ],
    });

    const response = await agent.get(uri).query({ category: 'popular', mediaType: 'movie', page: 2 }).expect(HTTPStatus.OK);

    expect(response.body).toMatchObject({
        page: 2,
        totalPages: 4,
        totalResults: 80,
        results: [{ id: 10, title: 'Popular movie', rating: 7.5 }],
    });
    expect(get).toHaveBeenCalledWith('/movie/popular?language=en-US&page=2');
});

it.each([
    ['popular', 'movie', undefined, undefined, '/movie/popular'],
    ['streaming', 'tv-show', 'CL', undefined, '/discover/tv'],
    ['on-tv', 'tv-show', undefined, undefined, '/tv/on_the_air'],
    ['for-rent', 'movie', 'US', undefined, '/discover/movie'],
    ['in-theatres', 'movie', 'US', undefined, '/movie/now_playing'],
    ['upcoming', 'movie', undefined, undefined, '/movie/upcoming'],
    ['trending', 'tv-show', undefined, 'week', '/trending/tv/week'],
])('maps %s/%s to its TMDB source', async (category, mediaType, region, timeWindow, expectedPath) => {
    const get = jest.spyOn(tmdbHTTPClient, 'get').mockResolvedValue(listResponse);

    const response = await agent
        .get(uri)
        .query({
            category,
            mediaType,
            page: 1,
            ...(region ? { region } : {}),
            ...(timeWindow ? { timeWindow } : {}),
        })
        .expect(HTTPStatus.OK);

    expect(response.body).toMatchObject({ page: 1, totalPages: 3, totalResults: 48, results: [] });
    expect(get.mock.calls[0][0]).toContain(expectedPath);
    const requestUrl = new URL(`https://api.themoviedb.org${get.mock.calls[0][0]}`);
    expect(requestUrl.searchParams.get('page')).toBe('1');
    if (region) expect(requestUrl.searchParams.get(category === 'streaming' || category === 'for-rent' ? 'watch_region' : 'region')).toBe(region);
    if (category === 'streaming') expect(requestUrl.searchParams.get('with_watch_monetization_types')).toBe('flatrate|free|ads');
    if (category === 'for-rent') expect(requestUrl.searchParams.get('with_watch_monetization_types')).toBe('rent');
});

it('uses the browser-provided time zone for On TV when present', async () => {
    const get = jest.spyOn(tmdbHTTPClient, 'get').mockResolvedValue(listResponse);

    await agent.get(uri).query({ category: 'on-tv', mediaType: 'tv-show', timezone: 'America/Santiago' }).expect(HTTPStatus.OK);

    expect(get).toHaveBeenCalledWith('/tv/on_the_air?language=en-US&page=1&timezone=America%2FSantiago');
});

it('returns country codes and names for the manual region selector', async () => {
    const get = jest
        .spyOn(tmdbHTTPClient, 'get')
        .mockResolvedValue([{ iso_3166_1: 'US', english_name: 'United States', native_name: 'United States' }]);

    await agent.get(`${uri}/countries`).expect(HTTPStatus.OK, [{ code: 'US', name: 'United States' }]);
    expect(get).toHaveBeenCalledWith('/configuration/countries?language=en-US');
});

it('keeps regional catalog cache entries separate by country and page', async () => {
    const get = jest.spyOn(tmdbHTTPClient, 'get').mockResolvedValue(listResponse);
    const request = (region: string, page: number) => agent.get(uri).query({ category: 'for-rent', mediaType: 'movie', region, page });

    await request('AA', 37).expect(HTTPStatus.OK);
    await request('AA', 37).expect(HTTPStatus.OK);
    await request('BB', 37).expect(HTTPStatus.OK);
    await request('AA', 38).expect(HTTPStatus.OK);

    expect(get).toHaveBeenCalledTimes(3);
});

it.each([
    [{ category: 'on-tv', mediaType: 'movie' }],
    [{ category: 'streaming', mediaType: 'movie' }],
    [{ category: 'trending', mediaType: 'movie' }],
    [{ category: 'popular', mediaType: 'movie', page: 0 }],
    [{ category: 'popular', mediaType: 'movie', region: 'usa' }],
])('rejects invalid browse query %j before requesting TMDB', async (query) => {
    const get = jest.spyOn(tmdbHTTPClient, 'get');

    await agent
        .get(uri)
        .query(query)
        .expect(HTTPStatus.BAD_REQUEST, { error: { message: 'Invalid request' } });
    expect(get).not.toHaveBeenCalled();
});

it('normalizes malformed catalog data as an upstream error', async () => {
    jest.spyOn(tmdbHTTPClient, 'get').mockResolvedValue({ page: 1, total_pages: 1, total_results: 1, results: null });

    await agent
        .get(uri)
        .query({ category: 'popular', mediaType: 'tv-show', page: 47 })
        .expect(HTTPStatus.BAD_GATEWAY, { error: { message: 'Catalog provider unavailable' } });
});
