import { tmdbAPI } from '@apis';
import { TVShowDetailed, TVShow } from '@tv-app-packages/shared-types';

const {
    config: { TMBD_SECURE_BASE_URL_IMAGE },
} = tmdbAPI;

const baseImgURL = TMBD_SECURE_BASE_URL_IMAGE;

// NICE_TO_HAVE...
// To have a placeholder image hosted...
// i.e: https://placehold.co/{size}

export const tvshowMapper = (source: TMDB.TVShow): TVShow => {
    const { id, name, overview, first_air_date, vote_average, backdrop_path, poster_path } = source;

    return {
        id,
        name,
        description: overview,
        firstAirDate: new Date(first_air_date),
        rating: vote_average,
        images: {
            original: `${baseImgURL}/original${backdrop_path}`,
            w1280: backdrop_path ? `${baseImgURL}/w1280${backdrop_path}` : '',
            w185: poster_path ? `${baseImgURL}/w185${poster_path}` : 'https://placehold.co/185',
            w300: poster_path ? `${baseImgURL}/w300${poster_path}` : 'https://placehold.co/300',
            w500: poster_path ? `${baseImgURL}/w500${poster_path}` : 'https://placehold.co/500',
        },
    };
};

export const tvshowDetailedMapper = (source: TMDB.TVShowDetailed): TVShowDetailed => {
    const {
        id,
        name,
        overview,
        first_air_date,
        vote_average,
        backdrop_path,
        poster_path,
        homepage,
        original_language,
        tagline,
        genres,
        in_production,
        number_of_episodes,
        number_of_seasons,
        seasons,
        episode_run_time,
        created_by,
        aggregate_credits,
        next_episode_to_air,
        last_episode_to_air,
    } = source;

    const regularSeasons = seasons.filter(({ season_number }) => season_number > 0);
    const nextSeason = next_episode_to_air?.season_number;
    const lastSeason = last_episode_to_air?.season_number;
    const currentSeason = regularSeasons.find(({ season_number }) => season_number === nextSeason)?.season_number;
    const latestSeason = regularSeasons.find(({ season_number }) => season_number === lastSeason)?.season_number;
    const featuredSeasonNumber = currentSeason ?? latestSeason;

    return {
        id,
        name,
        description: overview,
        firstAirDate: new Date(first_air_date),
        rating: vote_average,
        images: {
            original: `${baseImgURL}/original${backdrop_path}`,
            w1280: backdrop_path ? `${baseImgURL}/w1280${backdrop_path}` : '',
            w185: poster_path ? `${baseImgURL}/w185${poster_path}` : 'https://placehold.co/185',
            w300: poster_path ? `${baseImgURL}/w300${poster_path}` : 'https://placehold.co/300',
            w500: poster_path ? `${baseImgURL}/w500${poster_path}` : 'https://placehold.co/500',
        },
        genres,
        seasons: seasons.map((season) => ({
            firstAirDate: season.air_date,
            numberOfEpisodes: season.episode_count,
            id: season.id,
            name: season.name,
            description: season.overview,
            seasonNumber: season.season_number,
            rating: season.vote_average,
            images: {
                original: season.poster_path ? `${baseImgURL}/original${season.poster_path}` : 'https://placehold.co/500',
                w185: season.poster_path ? `${baseImgURL}/w185${season.poster_path}` : 'https://placehold.co/185',
                w300: season.poster_path ? `${baseImgURL}/w300${season.poster_path}` : 'https://placehold.co/300',
                w500: season.poster_path ? `${baseImgURL}/w500${season.poster_path}` : 'https://placehold.co/500',
            },
        })),
        tagline,
        inProduction: in_production,
        homepage: homepage,
        originalLanguage: original_language,
        numberOfEpisodes: number_of_episodes,
        numberOfSeasons: number_of_seasons,
        episodeRuntime: episode_run_time,
        creators: created_by.map(({ name }) => name),
        cast: aggregate_credits.cast
            .sort((a, b) => b.total_episode_count - a.total_episode_count || a.order - b.order)
            .slice(0, 8)
            .map(({ id, name, profile_path, roles }) => ({
                id,
                name,
                character: [...roles].sort((a, b) => b.episode_count - a.episode_count)[0]?.character,
                profileImage: profile_path ? `${baseImgURL}/w185${profile_path}` : null,
            })),
        featuredSeasonNumber,
        featuredSeasonLabel: currentSeason ? 'Current season' : latestSeason ? 'Latest season' : undefined,
    };
};
