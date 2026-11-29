import { stringify } from 'qs';
import { BrowseCountry, BrowseQuery, CatalogPage, Movie, TVShow } from '@tv-app-packages/shared-types';
import { tvAppApi } from './tv-app.config';
import requestJson from './requestJson';

const {
    config: { baseURL, isAPIMocked },
} = tvAppApi;

const apiMock = (async () => {
    const { default: mocks } = await import('../../../../__mocks__/tv.api.service.mock');
    return mocks;
})();

export const getCatalog = async <T extends Movie | TVShow>(query: BrowseQuery, signal?: AbortSignal): Promise<CatalogPage<T>> => {
    if (isAPIMocked) {
        const { moviesMock, tvshowsMock } = await apiMock;
        const results = query.mediaType === 'movie' ? moviesMock.results : tvshowsMock.results;
        return {
            page: 1,
            totalPages: 1,
            totalResults: results.length,
            results: results as unknown as T[],
        };
    }

    return requestJson<CatalogPage<T>>(`${baseURL}/browse?${stringify(query)}`, signal);
};

export const getCountries = async (signal?: AbortSignal): Promise<BrowseCountry[]> => {
    if (isAPIMocked) return (await apiMock).countriesMock;

    return requestJson<BrowseCountry[]>(`${baseURL}/browse/countries`, signal);
};
