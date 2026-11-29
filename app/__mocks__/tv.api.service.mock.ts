import movieMock from '../__fixtures__/movie.json';
import moviesMock from '../__fixtures__/movies.json';
import tvshowMock from '../__fixtures__/tvshow.json';
import tvshowsMock from '../__fixtures__/tvshows.json';
import episodeRatings from '../__fixtures__/episodeRatings.json';
import type { EpisodeRating } from '@tv-app-packages/shared-types';

const episodeRatingsMock: Record<number, EpisodeRating[]> = episodeRatings;
const countriesMock = [
    { code: 'CA', name: 'Canada' },
    { code: 'CL', name: 'Chile' },
    { code: 'ES', name: 'Spain' },
    { code: 'GB', name: 'United Kingdom' },
    { code: 'US', name: 'United States' },
];

export default {
    movieMock,
    moviesMock,
    tvshowMock,
    tvshowsMock,
    episodeRatingsMock,
    seasonWatchProvidersMock: {
        region: 'US',
        link: 'https://www.themoviedb.org/tv/1399/watch?locale=US',
        providers: {
            streaming: [{ id: 8, name: 'Stream Eight', logo: 'https://example.org/provider.png' }],
            free: [],
            ads: [],
            rent: [],
            buy: [],
        },
    },
    countriesMock,
    preferenceOptionsMock: {
        genres: [
            { id: 18, name: 'Drama' },
            { id: 10765, name: 'Sci-Fi & Fantasy' },
        ],
        providers: [{ id: 8, name: 'Stream Eight', logo: 'https://example.org/provider.png' }],
    },
    topPicksMock: tvshowsMock.results,
};
