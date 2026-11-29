import { BrowseCountry, BrowseQuery, CatalogPage, Movie, TVShow } from '@tv-app-packages/shared-types';
import { tmdbAPI } from '@apis';
import { movieMapper } from '@entityMappers/tmdb/movie.entity.mapper';
import { tvshowMapper } from '@entityMappers/tmdb/tvshow.entity.mapper';
import CacheServices from './cache.services';

export interface BrowseServiceInterface {
    getCatalog: (query: BrowseQuery) => Promise<CatalogPage<Movie | TVShow>>;
    getCountries: () => Promise<BrowseCountry[]>;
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
} as BrowseServiceInterface;
