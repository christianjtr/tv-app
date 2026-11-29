import qs from 'qs';
import Joi from 'joi';
import { BrowseCountry, BrowsePreferenceOptions, BrowseQuery, CatalogPage, TopPicksQuery } from '@tv-app-packages/shared-types';
import { TMDB_API_CONFIGURATION } from '../configuration';
import HTTPClient from '../httpClient';
import { Movie } from '../types/Movie';
import { TVShow as TMDBTVShow } from '../types/TVShow';
import validateTMDBResponse, { movieSchema, tvShowSchema } from '../responseValidation';

type TMDBCatalogPage<T> = {
    page: number;
    total_pages: number;
    total_results: number;
    results: T[];
};

type BrowseCatalogItem = Movie | TMDBTVShow;

export interface BrowseServiceInterface {
    getCatalog: (query: BrowseQuery) => Promise<CatalogPage<BrowseCatalogItem>>;
    getCountries: () => Promise<BrowseCountry[]>;
    getPreferenceOptions: (region?: string) => Promise<BrowsePreferenceOptions>;
    getTopPicks: (query: TopPicksQuery) => Promise<TMDBTVShow[]>;
}

const imageBaseUrl = TMDB_API_CONFIGURATION.TMBD_SECURE_BASE_URL_IMAGE;

const catalogPageSchema = (itemSchema: Joi.Schema): Joi.ObjectSchema =>
    Joi.object({
        page: Joi.number().integer().min(1).required(),
        total_pages: Joi.number().integer().min(0).required(),
        total_results: Joi.number().integer().min(0).required(),
        results: Joi.array().items(itemSchema).required(),
    }).unknown(true);

const countriesSchema = Joi.array()
    .items(
        Joi.object({
            iso_3166_1: Joi.string().length(2).required(),
            english_name: Joi.string().required(),
        }).unknown(true)
    )
    .required();

const genreOptionsSchema = Joi.object({
    genres: Joi.array()
        .items(Joi.object({ id: Joi.number().integer().min(1).required(), name: Joi.string().required() }).unknown(true))
        .required(),
}).unknown(true);
const providerOptionsSchema = Joi.object({
    results: Joi.array()
        .items(
            Joi.object({
                provider_id: Joi.number().integer().min(1).required(),
                provider_name: Joi.string().required(),
                logo_path: Joi.string()
                    .pattern(/^\/[A-Za-z0-9._-]+$/)
                    .allow(null)
                    .required(),
                display_priority: Joi.number().integer().min(0).required(),
            }).unknown(true)
        )
        .required(),
}).unknown(true);

const topPicksPageSchema = catalogPageSchema(tvShowSchema);

function catalogRequestPath(query: BrowseQuery): string {
    const { category, mediaType, page, region, timeWindow, timezone } = query;
    const mediaPath = mediaType === 'movie' ? 'movie' : 'tv';
    let path: string;
    const params: Record<string, string | number> = { language: 'en-US', page };

    switch (category) {
        case 'popular':
            path = `/${mediaPath}/popular`;
            break;
        case 'streaming':
        case 'for-rent':
            path = `/discover/${mediaPath}`;
            params.watch_region = region as string;
            params.with_watch_monetization_types = category === 'streaming' ? 'flatrate|free|ads' : 'rent';
            break;
        case 'on-tv':
            path = '/tv/on_the_air';
            if (timezone) params.timezone = timezone;
            break;
        case 'in-theatres':
            path = '/movie/now_playing';
            params.region = region as string;
            break;
        case 'upcoming':
            path = '/movie/upcoming';
            if (region) params.region = region;
            break;
        case 'trending':
            path = `/trending/${mediaPath}/${timeWindow}`;
            break;
        default:
            throw new Error('Unsupported catalog category.');
    }

    return `${path}?${qs.stringify(params)}`;
}

export default {
    getCatalog: async (query: BrowseQuery): Promise<CatalogPage<BrowseCatalogItem>> => {
        try {
            const response = await HTTPClient.get<unknown>(catalogRequestPath(query));
            const schema = catalogPageSchema(query.mediaType === 'movie' ? movieSchema : tvShowSchema);
            const { page, total_pages, total_results, results } = validateTMDBResponse<TMDBCatalogPage<BrowseCatalogItem>>(response, schema);

            return {
                page,
                totalPages: total_pages,
                totalResults: total_results,
                results,
            };
        } catch (error) {
            console.error('[TMDB API][BROWSE][ERROR] ::: getCatalog', error);
            throw error;
        }
    },
    getCountries: async (): Promise<BrowseCountry[]> => {
        try {
            const countries = validateTMDBResponse<{ iso_3166_1: string; english_name: string }[]>(
                await HTTPClient.get<unknown>('/configuration/countries?language=en-US'),
                countriesSchema
            );
            return countries.map(({ iso_3166_1, english_name }) => ({ code: iso_3166_1, name: english_name }));
        } catch (error) {
            console.error('[TMDB API][BROWSE][ERROR] ::: getCountries', error);
            throw error;
        }
    },
    getPreferenceOptions: async (region?: string): Promise<BrowsePreferenceOptions> => {
        try {
            const genresRequest = HTTPClient.get<unknown>('/genre/tv/list?language=en-US');
            const providersRequest = region
                ? HTTPClient.get<unknown>(`/watch/providers/tv?${qs.stringify({ language: 'en-US', watch_region: region })}`)
                : Promise.resolve({ results: [] });
            const [genresResponse, providersResponse] = await Promise.all([genresRequest, providersRequest]);
            const { genres } = validateTMDBResponse<{ genres: { id: number; name: string }[] }>(genresResponse, genreOptionsSchema);
            const { results: providers } = validateTMDBResponse<{
                results: { provider_id: number; provider_name: string; logo_path: string | null; display_priority: number }[];
            }>(providersResponse, providerOptionsSchema);

            return {
                genres,
                providers: [...providers]
                    .sort((a, b) => a.display_priority - b.display_priority)
                    .map(({ provider_id, provider_name, logo_path }) => ({
                        id: provider_id,
                        name: provider_name,
                        logo: logo_path ? `${imageBaseUrl}/w92${logo_path}` : null,
                    })),
            };
        } catch (error) {
            console.error('[TMDB API][BROWSE][ERROR] ::: getPreferenceOptions', error);
            throw error;
        }
    },
    getTopPicks: async (query: TopPicksQuery): Promise<TMDBTVShow[]> => {
        const now = new Date();
        const today = now.toISOString().slice(0, 10);
        const withinSevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
        const preferences: Record<string, string | number> = {
            language: 'en-US',
            page: 1,
            sort_by: 'popularity.desc',
            ...(query.genreIds?.length ? { with_genres: query.genreIds.join('|') } : {}),
            ...(query.providerIds?.length && query.region ? { with_watch_providers: query.providerIds.join('|'), watch_region: query.region } : {}),
            ...(query.timezone ? { timezone: query.timezone } : {}),
        };
        const path = (dates: Record<string, string>) => `/discover/tv?${qs.stringify({ ...preferences, ...dates })}`;

        try {
            const [current, upcoming] = await Promise.all([
                HTTPClient.get<unknown>(path({ 'air_date.gte': today, 'air_date.lte': withinSevenDays })),
                HTTPClient.get<unknown>(path({ 'first_air_date.gte': today })),
            ]);
            const currentResults = validateTMDBResponse<TMDBCatalogPage<TMDBTVShow>>(current, topPicksPageSchema).results;
            const upcomingResults = validateTMDBResponse<TMDBCatalogPage<TMDBTVShow>>(upcoming, topPicksPageSchema).results;
            return [...new Map([...currentResults, ...upcomingResults].map((show) => [show.id, show])).values()]
                .sort((a, b) => b.popularity - a.popularity)
                .slice(0, 20);
        } catch (error) {
            console.error('[TMDB API][BROWSE][ERROR] ::: getTopPicks', error);
            throw error;
        }
    },
} as BrowseServiceInterface;
