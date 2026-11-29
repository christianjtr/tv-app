import { BrowseCountry, BrowsePreferenceOptions, BrowseQuery, CatalogPage, Movie, TopPicksQuery, TVShow } from '@tv-app-packages/shared-types';
import { tmdbAPI } from '@apis';
import { movieMapper } from '@entityMappers/tmdb/movie.entity.mapper';
import { tvshowMapper } from '@entityMappers/tmdb/tvshow.entity.mapper';
import CacheServices from './cache.services';

export interface BrowseServiceInterface {
    getCatalog: (query: BrowseQuery) => Promise<CatalogPage<Movie | TVShow>>;
    getCountries: () => Promise<BrowseCountry[]>;
    getPreferenceOptions: (region?: string) => Promise<BrowsePreferenceOptions>;
    getTopPicks: (query: TopPicksQuery) => Promise<TVShow[]>;
}

const { services: tmdbAPIServices } = tmdbAPI;

export default {
    getCatalog: async (query: BrowseQuery): Promise<CatalogPage<Movie | TVShow>> => {
        const key = CacheServices.generateKey([
            'browse',
            query.category,
            query.mediaType,
            `page:${query.page}`,
            `region:${query.region ?? 'none'}`,
            `timeWindow:${query.timeWindow ?? 'none'}`,
            `timezone:${query.timezone ?? 'none'}`,
        ]);

        return CacheServices.retrieveOrLoad(key, async () => {
            const response = await tmdbAPIServices.BrowseServices.getCatalog(query);
            const results =
                query.mediaType === 'movie'
                    ? response.results.map((movie) => movieMapper(movie as TMDB.Movie))
                    : response.results.map((tvShow) => tvshowMapper(tvShow as TMDB.TVShow));

            return { ...response, results };
        });
    },
    getCountries: async (): Promise<BrowseCountry[]> => {
        const key = CacheServices.generateKey(['browse', 'countries']);
        return CacheServices.retrieveOrLoad(key, () => tmdbAPIServices.BrowseServices.getCountries());
    },
    getPreferenceOptions: async (region?: string): Promise<BrowsePreferenceOptions> => {
        const key = CacheServices.generateKey(['browse', 'preferences', `region:${region ?? 'none'}`]);
        return CacheServices.retrieveOrLoad(key, () => tmdbAPIServices.BrowseServices.getPreferenceOptions(region));
    },
    getTopPicks: async (query: TopPicksQuery): Promise<TVShow[]> => {
        const genreIds = [...(query.genreIds ?? [])].sort((a, b) => a - b).join(',');
        const providerIds = [...(query.providerIds ?? [])].sort((a, b) => a - b).join(',');
        const key = CacheServices.generateKey([
            'browse',
            'top-picks',
            `date:${new Date().toISOString().slice(0, 10)}`,
            `region:${query.region ?? 'none'}`,
            `genres:${genreIds}`,
            `providers:${providerIds}`,
            `timezone:${query.timezone ?? 'none'}`,
        ]);
        return CacheServices.retrieveOrLoad(key, async () => (await tmdbAPIServices.BrowseServices.getTopPicks(query)).map(tvshowMapper));
    },
} as BrowseServiceInterface;
