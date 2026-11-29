import type { PersonCredit } from './Movie';

export type TVShow = {
    id: number;
    name: string;
    description: string;
    firstAirDate: Date;
    rating: number;
    images: {
        original: string;
        w1280?: string;
        w185: string;
        w300: string;
        w500: string;
    };
};

export type EpisodeRating = {
    episodeNumber: number;
    name: string;
    airDate: string | null;
    rating: number | null;
};

export type WatchProvider = {
    id: number;
    name: string;
    logo: string | null;
};

export type SeasonWatchProviders = {
    region: string;
    link: string | null;
    providers: {
        streaming: WatchProvider[];
        free: WatchProvider[];
        ads: WatchProvider[];
        rent: WatchProvider[];
        buy: WatchProvider[];
    };
};

export type TVShowDetailed = TVShow & {
    inProduction: boolean;
    numberOfEpisodes: number;
    numberOfSeasons: number;
    genres: { id: number; name: string }[];
    seasons: {
        firstAirDate: string;
        numberOfEpisodes: number;
        id: number;
        name: string;
        description: string;
        seasonNumber: number;
        rating: number;
        images: {
            original: string;
            w185: string;
            w300: string;
            w500: string;
        };
    }[];
    tagline: string;
    homepage: string;
    episodeRuntime: number[];
    originalLanguage: string;
    creators: string[];
    cast: PersonCredit[];
    featuredSeasonNumber?: number;
    featuredSeasonLabel?: 'Current season' | 'Latest season';
};
