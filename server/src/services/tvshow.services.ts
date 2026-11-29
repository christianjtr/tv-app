import { EpisodeRating, SeasonWatchProviders, TVShow, TVShowDetailed } from '@tv-app-packages/shared-types';
import { tmdbAPI } from '@apis';
import { tvshowMapper, tvshowDetailedMapper } from '@entityMappers/tmdb/tvshow.entity.mapper';
import { default as CacheServices } from './cache.services';

export interface TVShowServiceInterface {
    search: (criteria: string) => Promise<{ page: number; results: TVShow[] }>;
    searchById: (id: number | string) => Promise<TVShowDetailed>;
    getEpisodeRatings: (id: number, seasonNumber: number) => Promise<EpisodeRating[]>;
    getSeasonWatchProviders: (id: number, seasonNumber: number, region: string) => Promise<SeasonWatchProviders>;
    getTrendingTVShows: (timeWindow: TMDB.TimeWindow, language?: string) => Promise<{ page: number; results: TVShow[] }>;
}

const { services: tmdbAPIServices } = tmdbAPI;

export default {
    search: async (criteria: string): Promise<{ page: number; results: TVShow[] }> => {
        const key = CacheServices.generateKey(['tv-show', 'search', `criteria:${criteria}`]);
        try {
            return await CacheServices.retrieveOrLoad(key, async () => {
                const { page, results } = await tmdbAPIServices.TVShowServices.search(criteria);
                return {
                    page,
                    results: results.map((tvshow) => tvshowMapper(tvshow)),
                };
            });
        } catch (error) {
            console.error('[TV APP][TV][ERROR] ::: search', error);
            throw error;
        }
    },
    searchById: async (id: number | string): Promise<TVShowDetailed> => {
        const key = CacheServices.generateKey(['tv-show', 'searchById', `id:${String(id)}`]);
        try {
            return await CacheServices.retrieveOrLoad(key, async () => {
                const result = await tmdbAPIServices.TVShowServices.searchById(id);
                return tvshowDetailedMapper(result);
            });
        } catch (error) {
            console.error('[TV APP][TV][ERROR] ::: searchById', error);
            throw error;
        }
    },
    getEpisodeRatings: async (id: number, seasonNumber: number): Promise<EpisodeRating[]> => {
        const key = CacheServices.generateKey(['tv-show', 'episode-ratings', `id:${id}`, `season:${seasonNumber}`]);
        return CacheServices.retrieveOrLoad(key, () => tmdbAPIServices.TVShowServices.getEpisodeRatings(id, seasonNumber));
    },
    getSeasonWatchProviders: async (id: number, seasonNumber: number, region: string): Promise<SeasonWatchProviders> => {
        const key = CacheServices.generateKey(['tv-show', 'season-providers', `id:${id}`, `season:${seasonNumber}`, `region:${region}`]);
        return CacheServices.retrieveOrLoad(key, () => tmdbAPIServices.TVShowServices.getSeasonWatchProviders(id, seasonNumber, region));
    },
    getTrendingTVShows: async (timeWindow: TMDB.TimeWindow, language?: string): Promise<{ page: number; results: TVShow[] }> => {
        const key = CacheServices.generateKey(['tv-show', 'getTrendingTVShows', `timeWindow:${timeWindow}`, `language:${language || 'default'}`]);
        try {
            return await CacheServices.retrieveOrLoad(key, async () => {
                const { page, results } = await tmdbAPIServices.TrendingServices.getTrendingTVShows(timeWindow, language);
                return {
                    page,
                    results: results.map((tvshow) => tvshowMapper(tvshow)),
                };
            });
        } catch (error) {
            console.error('[TV APP][TV][ERROR] ::: getTrendingTVShows', error);
            throw error;
        }
    },
} as TVShowServiceInterface;
