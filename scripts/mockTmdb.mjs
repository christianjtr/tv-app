import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';

const fixture = (name) => JSON.parse(readFileSync(new URL(`../server/__fixtures__/${name}`, import.meta.url), 'utf8'));
const movies = fixture('trendingMovies.json');
const tvShows = fixture('trendingTVShows.json');
const movieDetailed = fixture('movieDetailed.json');
const tvShowDetailed = fixture('tvShowDetailed.json');
const catalogPage = (source, page = 1) => ({
    page,
    total_pages: 3,
    total_results: source.results.length * 3,
    results: source.results,
});

const server = createServer((request, response) => {
    const { pathname, searchParams } = new URL(request.url ?? '/', 'http://localhost');
    const send = (status, body) => {
        response.writeHead(status, { 'content-type': 'application/json' });
        response.end(JSON.stringify(body));
    };

    if (pathname === '/health') return send(200, { ok: true });
    if (pathname === '/3/configuration/countries') {
        return send(200, [
            { iso_3166_1: 'CA', english_name: 'Canada', native_name: 'Canada' },
            { iso_3166_1: 'CL', english_name: 'Chile', native_name: 'Chile' },
            { iso_3166_1: 'ES', english_name: 'Spain', native_name: 'España' },
            { iso_3166_1: 'GB', english_name: 'United Kingdom', native_name: 'United Kingdom' },
            { iso_3166_1: 'US', english_name: 'United States', native_name: 'United States' },
        ]);
    }
    if (pathname === '/3/genre/tv/list') {
        return send(200, {
            genres: [
                { id: 18, name: 'Drama' },
                { id: 10765, name: 'Sci-Fi & Fantasy' },
            ],
        });
    }
    if (pathname === '/3/watch/providers/tv') {
        return send(200, {
            results: [
                { provider_id: 8, provider_name: 'Stream Eight', logo_path: '/provider.png', display_priority: 1 },
                { provider_id: 9, provider_name: 'Rental Service', logo_path: null, display_priority: 2 },
            ],
        });
    }

    const trendingMatch = /^\/3\/trending\/(movie|tv)\/(day|week)$/.exec(pathname);
    if (trendingMatch) {
        const source = trendingMatch[1] === 'movie' ? movies : tvShows;
        return send(200, catalogPage(source, Number(searchParams.get('page') ?? 1)));
    }

    if (
        pathname === '/3/movie/popular' ||
        pathname === '/3/movie/now_playing' ||
        pathname === '/3/movie/upcoming' ||
        pathname === '/3/discover/movie'
    ) {
        return send(200, catalogPage(movies, Number(searchParams.get('page') ?? 1)));
    }

    if (pathname === '/3/tv/popular' || pathname === '/3/tv/on_the_air' || pathname === '/3/discover/tv') {
        return send(200, catalogPage(tvShows, Number(searchParams.get('page') ?? 1)));
    }

    if (pathname === '/3/search/movie') {
        if (searchParams.get('query') === '__API_ERROR__') return send(503, { status_message: 'Unavailable' });
        return send(200, { page: 1, results: [], total_pages: 1, total_results: 0 });
    }

    if (pathname === '/3/search/tv') {
        const query = searchParams.get('query');
        if (query === '__API_ERROR__') return send(503, { status_message: 'Unavailable' });
        const results = query === '__SOME__TV__PROGRAM__' ? [tvShowDetailed] : [];
        return send(200, { page: 1, results, total_pages: 1, total_results: results.length });
    }

    if (pathname === '/3/movie/999999' || pathname === '/3/tv/999999') return send(503, { status_message: 'Unavailable' });
    if (pathname === '/3/tv/999998') {
        return send(200, { ...tvShowDetailed, number_of_episodes: 0, number_of_seasons: 0, seasons: [] });
    }
    const seasonMatch = /^\/3\/tv\/1399\/season\/(\d+)$/.exec(pathname);
    if (seasonMatch) {
        const [, season] = seasonMatch;
        if (season === '3') return send(503, { status_message: 'Unavailable' });
        if (season === '1') {
            const episodes = Array.from({ length: 12 }, (_, index) => ({
                episode_number: index + 1,
                name:
                    ['Winter Is Coming', 'The Kingsroad', 'A Very Long Episode Title That Wraps Across Multiple Lines', 'Lord Snow'][index] ??
                    `Episode ${index + 1}`,
                air_date: index === 3 ? null : '2011-04-17',
                vote_average: 9.1,
                vote_count: 100,
            }));
            return send(200, { episodes });
        }
        if (season === '2') {
            return send(200, {
                episodes: [
                    { episode_number: 1, name: 'The North Remembers', air_date: null, vote_average: 0, vote_count: 0 },
                    { episode_number: 2, name: 'The Night Lands', air_date: '2099-01-01', vote_average: 0, vote_count: 0 },
                    { episode_number: 10, name: 'Valar Morghulis', air_date: '2012-06-03', vote_average: 8.4, vote_count: 100 },
                ],
            });
        }
        if (season === '4') {
            return send(200, {
                episodes: [
                    { episode_number: 1, name: 'The Garden of Bones', air_date: '2012-04-22', vote_average: 0, vote_count: 0 },
                    { episode_number: 2, name: 'The Ghost of Harrenhal', air_date: '2012-04-29', vote_average: 0, vote_count: 0 },
                ],
            });
        }
        if (season === '8') {
            return send(200, {
                episodes: Array.from({ length: 6 }, (_, index) => ({
                    episode_number: index + 1,
                    name: `Final Season Episode ${index + 1}`,
                    air_date: '2019-05-19',
                    vote_average: 7.5,
                    vote_count: 100,
                })),
            });
        }
        return send(200, { episodes: [] });
    }
    const providerMatch = /^\/3\/tv\/1399\/season\/(\d+)\/watch\/providers$/.exec(pathname);
    if (providerMatch) {
        const season = Number(providerMatch[1]);
        return send(200, {
            id: 1399,
            results: {
                US: {
                    link: `https://www.themoviedb.org/tv/1399-game-of-thrones/watch?locale=US&season=${season}`,
                    flatrate: [{ logo_path: '/provider.png', provider_id: 8, provider_name: season === 1 ? 'Stream One' : 'Stream Eight', display_priority: 1 }],
                    rent: [{ logo_path: null, provider_id: 9, provider_name: 'Rental Service', display_priority: 2 }],
                },
            },
        });
    }
    if (/^\/3\/movie\/\d+$/.test(pathname)) return send(200, movieDetailed);
    if (/^\/3\/tv\/\d+$/.test(pathname)) return send(200, tvShowDetailed);

    return send(404, { status_message: 'Not found' });
});

server.listen(Number(process.env.TMDB_STUB_PORT ?? 4000), '127.0.0.1');
