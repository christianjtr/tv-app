import qs from 'qs';
import Joi from 'joi';
import { BrowseCountry, BrowseQuery, CatalogPage } from '@tv-app-packages/shared-types';
import HTTPClient from '../httpClient';
import { Movie } from '../types/Movie';
import { TVShow } from '../types/TVShow';
import validateTMDBResponse, { movieSchema, tvShowSchema } from '../responseValidation';

type TMDBCatalogPage<T> = {
    page: number;
    total_pages: number;
    total_results: number;
    results: T[];
};

type BrowseCatalogItem = Movie | TVShow;

export interface BrowseServiceInterface {
    getCatalog: (query: BrowseQuery) => Promise<CatalogPage<BrowseCatalogItem>>;
    getCountries: () => Promise<BrowseCountry[]>;
}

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
} as BrowseServiceInterface;
