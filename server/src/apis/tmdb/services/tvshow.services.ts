import qs from 'qs';
import Joi from 'joi';
import { EpisodeRating, SeasonWatchProviders } from '@tv-app-packages/shared-types';
import HTTPClient from '../httpClient';
import { TVShow } from '../types/TVShow';
import { TVShowDetailed } from '../types/TVShowDetailed';
import { TMDB_API_CONFIGURATION } from '../configuration';
import validateTMDBResponse, { tvShowDetailsSchema, tvShowListSchema } from '../responseValidation';

export interface TVShowServiceInterface {
    search: (criteria: string) => Promise<{ page: number; results: TVShow[] }>;
    searchById: (id: number | string) => Promise<TVShowDetailed>;
    getEpisodeRatings: (id: number, seasonNumber: number) => Promise<EpisodeRating[]>;
    getSeasonWatchProviders: (id: number, seasonNumber: number, region: string) => Promise<SeasonWatchProviders>;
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

const providerSchema = Joi.object({
    logo_path: Joi.string()
        .pattern(/^\/[A-Za-z0-9._-]+$/)
        .allow(null)
        .required(),
    provider_id: Joi.number().integer().min(1).required(),
    provider_name: Joi.string().required(),
    display_priority: Joi.number().integer().min(0).required(),
}).unknown(true);
const availabilitySchema = Joi.object({
    link: Joi.string()
        .uri()
        .pattern(/^https:\/\/(?:www\.)?themoviedb\.org\//)
        .optional(),
    flatrate: Joi.array().items(providerSchema).optional(),
    free: Joi.array().items(providerSchema).optional(),
    ads: Joi.array().items(providerSchema).optional(),
    rent: Joi.array().items(providerSchema).optional(),
    buy: Joi.array().items(providerSchema).optional(),
}).unknown(true);
const seasonProvidersSchema = Joi.object({
    id: Joi.number().integer().min(1).required(),
    results: Joi.object()
        .pattern(/^[A-Z]{2}$/, availabilitySchema)
        .required(),
}).unknown(true);
type TMDBProvider = { logo_path: string | null; provider_id: number; provider_name: string; display_priority: number };
const imageBaseUrl = TMDB_API_CONFIGURATION.TMBD_SECURE_BASE_URL_IMAGE;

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
            const result = await HTTPClient.get<unknown>(`/tv/${id}?append_to_response=aggregate_credits`);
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
    getSeasonWatchProviders: async (id: number, seasonNumber: number, region: string): Promise<SeasonWatchProviders> => {
        const result = validateTMDBResponse<{
            results: Record<
                string,
                { link?: string; flatrate?: TMDBProvider[]; free?: TMDBProvider[]; ads?: TMDBProvider[]; rent?: TMDBProvider[]; buy?: TMDBProvider[] }
            >;
        }>(await HTTPClient.get<unknown>(`/tv/${id}/season/${seasonNumber}/watch/providers`), seasonProvidersSchema);
        const availability = result.results[region];
        const mapProviders = (providers: TMDBProvider[] = []) =>
            [...providers]
                .sort((a, b) => a.display_priority - b.display_priority)
                .map(({ logo_path, provider_id, provider_name }) => ({
                    id: provider_id,
                    name: provider_name,
                    logo: logo_path ? `${imageBaseUrl}/w92${logo_path}` : null,
                }));

        return {
            region,
            link: availability?.link ?? null,
            providers: {
                streaming: mapProviders(availability?.flatrate),
                free: mapProviders(availability?.free),
                ads: mapProviders(availability?.ads),
                rent: mapProviders(availability?.rent),
                buy: mapProviders(availability?.buy),
            },
        };
    },
} as TVShowServiceInterface;
