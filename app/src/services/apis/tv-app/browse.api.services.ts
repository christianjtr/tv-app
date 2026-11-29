import { stringify } from 'qs';
import { BrowseCountry, BrowsePreferenceOptions, BrowseQuery, CatalogPage, Movie, TopPicksQuery, TVShow } from '@tv-app-packages/shared-types';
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

export const getPreferenceOptions = async (region?: string, signal?: AbortSignal): Promise<BrowsePreferenceOptions> => {
    if (isAPIMocked) return (await apiMock).preferenceOptionsMock as BrowsePreferenceOptions;
    const query = region ? `?${stringify({ region })}` : '';
    return requestJson<BrowsePreferenceOptions>(`${baseURL}/browse/preferences${query}`, signal);
};

export const getTopPicks = async (query: TopPicksQuery, signal?: AbortSignal): Promise<TVShow[]> => {
    if (isAPIMocked) return (await apiMock).topPicksMock as unknown as TVShow[];
    const queryString = stringify({
        region: query.region,
        genreIds: query.genreIds?.join('|'),
        providerIds: query.providerIds?.join('|'),
        timezone: query.timezone,
    });
    return requestJson<TVShow[]>(`${baseURL}/browse/top-picks${queryString ? `?${queryString}` : ''}`, signal);
};
