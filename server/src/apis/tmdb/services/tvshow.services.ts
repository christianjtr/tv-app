import qs from 'qs';
import Joi from 'joi';
import { EpisodeRating } from '@tv-app-packages/shared-types';
import HTTPClient from '../httpClient';
import { TVShow } from '../types/TVShow';
import { TVShowDetailed } from '../types/TVShowDetailed';
import validateTMDBResponse, { tvShowDetailsSchema, tvShowListSchema } from '../responseValidation';

export interface TVShowServiceInterface {
    search: (criteria: string) => Promise<{ page: number; results: TVShow[] }>;
    searchById: (id: number | string) => Promise<TVShowDetailed>;
    getEpisodeRatings: (id: number, seasonNumber: number) => Promise<EpisodeRating[]>;
}

type TMDBEpisodeRating = {
    episode_number: number;
    name?: string;
    air_date?: string | null;
    vote_average: number;
    vote_count: number;
};

const seasonRatingsSchema = Joi.object({
    episodes: Joi.array()
        .items(
            Joi.object({
                episode_number: Joi.number().integer().min(1).required(),
                name: Joi.string().allow(''),
                air_date: Joi.string()
                    .pattern(/^\d{4}-\d{2}-\d{2}$/)
                    .allow(null, ''),
                vote_average: Joi.number().min(0).max(10).required(),
                vote_count: Joi.number().integer().min(0).required(),
            }).unknown(true)
        )
        .unique('episode_number')
        .required(),
}).unknown(true);

export default {
    search: async (criteria: string): Promise<{ page: number; results: TVShow[] }> => {
        try {
            const queryString = qs.stringify({ query: criteria }, { format: 'RFC1738' });
            const results = await HTTPClient.get<unknown>(`/search/tv?${queryString}`);
            return validateTMDBResponse<{ page: number; results: TVShow[] }>(results, tvShowListSchema);
        } catch (error) {
            console.error('[TMDB API][TV SHOW][ERROR] ::: search', error);
            throw error;
        }
    },
    searchById: async (id: number | string): Promise<TVShowDetailed> => {
        try {
            const result = await HTTPClient.get<unknown>(`/tv/${id}`);
            return validateTMDBResponse<TVShowDetailed>(result, tvShowDetailsSchema);
        } catch (error) {
            console.error('[TMDB API][TV SHOW][ERROR] ::: searchById', error);
            throw error;
        }
    },
    getEpisodeRatings: async (id: number, seasonNumber: number): Promise<EpisodeRating[]> => {
        const result = await HTTPClient.get<unknown>(`/tv/${id}/season/${seasonNumber}`);
        const { episodes } = validateTMDBResponse<{ episodes: TMDBEpisodeRating[] }>(result, seasonRatingsSchema);
        return episodes.map((episode) => ({
            episodeNumber: episode.episode_number,
            name: episode.name?.trim() || `Episode ${episode.episode_number}`,
            airDate: episode.air_date || null,
            rating: episode.vote_count > 0 ? episode.vote_average : null,
        }));
    },
} as TVShowServiceInterface;
