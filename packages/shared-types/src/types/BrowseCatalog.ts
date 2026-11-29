import type { TimeWindow } from './TimeWindow';

export const BrowseCategoryOptions = ['popular', 'streaming', 'on-tv', 'for-rent', 'in-theatres', 'upcoming', 'trending'] as const;
export type BrowseCategory = (typeof BrowseCategoryOptions)[number];

export const BrowseMediaTypeOptions = ['movie', 'tv-show'] as const;
export type BrowseMediaType = (typeof BrowseMediaTypeOptions)[number];

export type BrowseQuery = {
    category: BrowseCategory;
    mediaType: BrowseMediaType;
    page: number;
    region?: string;
    timeWindow?: TimeWindow;
    timezone?: string;
};

export type CatalogPage<T> = {
    page: number;
    totalPages: number;
    totalResults: number;
    results: T[];
};

export type BrowseCountry = {
    code: string;
    name: string;
};

export type BrowsePreferenceOptions = {
    genres: { id: number; name: string }[];
    providers: { id: number; name: string; logo: string | null }[];
};

export type TopPicksQuery = {
    region?: string;
    genreIds?: number[];
    providerIds?: number[];
    timezone?: string;
};
