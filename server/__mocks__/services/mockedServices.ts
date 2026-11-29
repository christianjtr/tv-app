import { Mock } from 'moq.ts';
import Movies from '../../__fixtures__/trendingMovies.json';
import TVShows from '../../__fixtures__/trendingTVShows.json';
import movieDetailed from '../../__fixtures__/movieDetailed.json';
import tvShowDetailed from '../../__fixtures__/tvShowDetailed.json';
import movies from '../../__fixtures__/movies.json';

// Services...
import { tmdbApiInterface } from '../../src/apis/tmdb';
import { CacheServiceInterface } from '../../src/services/cache.services';
import { MovieServiceInterface } from '../../src/services/movie.services';

const tmdbAPIMock = new Mock<tmdbApiInterface>().object();
const cacheServiceMock = new Mock<CacheServiceInterface>().object();
const movieServiceMock = new Mock<MovieServiceInterface>().object();

tmdbAPIMock.config = { TMBD_SECURE_BASE_URL_IMAGE: '__TMBD_SECURE_BASE_URL_IMAGE__' };
tmdbAPIMock.services = {
    MovieServices: {
        search: jest.fn().mockResolvedValue(Movies),
        searchById: jest.fn().mockResolvedValue(movieDetailed),
    },
    TVShowServices: {
        search: jest.fn().mockResolvedValue(TVShows),
        searchById: jest.fn().mockResolvedValue(tvShowDetailed),
        getEpisodeRatings: jest.fn().mockResolvedValue([]),
        getSeasonWatchProviders: jest
            .fn()
            .mockResolvedValue({ region: 'US', link: null, providers: { streaming: [], free: [], ads: [], rent: [], buy: [] } }),
    },
    TrendingServices: {
        getTrendingMovies: jest.fn().mockResolvedValue(Movies),
        getTrendingTVShows: jest.fn().mockResolvedValue(TVShows),
    },
    BrowseServices: {
        getCatalog: jest.fn().mockImplementation((query) => {
            const results = query.mediaType === 'movie' ? Movies.results : TVShows.results;
            return Promise.resolve({ page: 1, totalPages: 1, totalResults: results.length, results });
        }),
        getCountries: jest.fn().mockResolvedValue([{ code: 'US', name: 'United States' }]),
        getPreferenceOptions: jest.fn().mockResolvedValue({
            genres: [{ id: 18, name: 'Drama' }],
            providers: [{ id: 8, name: 'Stream Eight', logo: 'https://example.org/provider.png' }],
        }),
        getTopPicks: jest.fn().mockResolvedValue(TVShows.results),
    },
};

cacheServiceMock.generateKey = jest.fn();
cacheServiceMock.retrieveOrLoad = jest.fn((_key: string, load: () => Promise<unknown>) => load()) as CacheServiceInterface['retrieveOrLoad'];

movieServiceMock.search = jest.fn().mockResolvedValue(movies);
movieServiceMock.searchById = jest.fn();
movieServiceMock.getTrendingMovies = jest.fn().mockResolvedValue(movies);

export function mockedServices() {
    return {
        tmdbAPIMock,
        cacheServiceMock,
        movieServiceMock,
    };
}
