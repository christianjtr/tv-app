import qs from 'qs';
import { default as HTTPClient } from '../httpClient';
import { Movie } from '../types/Movie';
import { MovieDetailed } from '../types/MovieDetailed';
import validateTMDBResponse, { movieDetailsSchema, movieListSchema } from '../responseValidation';

export interface MovieServiceInterface {
    search: (criteria: string) => Promise<{ page: number; results: Movie[] }>;
    searchById: (id: number | string) => Promise<MovieDetailed>;
}

export default {
    search: async (criteria: string): Promise<{ page: number; results: Movie[] }> => {
        try {
            const queryString = qs.stringify({ query: criteria }, { format: 'RFC1738' });
            const results = await HTTPClient.get<unknown>(`/search/movie?${queryString}`);
            return validateTMDBResponse<{ page: number; results: Movie[] }>(results, movieListSchema);
        } catch (error) {
            console.error('[TMDB API][MOVIES][ERROR] ::: search', error);
            throw error;
        }
    },
    searchById: async (id: number | string): Promise<MovieDetailed> => {
        try {
            const result = await HTTPClient.get<unknown>(`/movie/${id}?append_to_response=credits`);
            return validateTMDBResponse<MovieDetailed>(result, movieDetailsSchema);
        } catch (error) {
            console.error('[TMDB API][MOVIES][ERROR] ::: searchById', error);
            throw error;
        }
    },
} as MovieServiceInterface;
