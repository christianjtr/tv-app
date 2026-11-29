import tvShowDetailed from '../../../../__fixtures__/tvShowDetailed.json';
import { tvshowDetailedMapper } from '../../../../src/entityMappers/tmdb/tvshow.entity.mapper';
import { TVShowDetailed as TMDBTVShowDetailed } from '../../../../src/apis/tmdb/types/TVShowDetailed';

describe('tvshowDetailedMapper', () => {
    it('uses each season’s own poster', () => {
        const mapped = tvshowDetailedMapper(tvShowDetailed as unknown as TMDBTVShowDetailed);
        const season = tvShowDetailed.seasons[0];

        expect(mapped.images.w1280).toBe(`https://example.org/w1280${tvShowDetailed.backdrop_path}`);
        expect(mapped.seasons[0].images.w300).toBe(`https://example.org/w300${season.poster_path}`);
        expect(mapped.seasons[0].images.w300).not.toBe(mapped.images.w300);
    });

    it('prefers the next episode season and never features specials', () => {
        const current = tvshowDetailedMapper({
            ...tvShowDetailed,
            next_episode_to_air: { ...tvShowDetailed.last_episode_to_air, season_number: 2 },
        } as unknown as TMDBTVShowDetailed);
        expect(current.featuredSeasonNumber).toBe(2);
        expect(current.featuredSeasonLabel).toBe('Current season');

        const noRegularEpisode = tvshowDetailedMapper({
            ...tvShowDetailed,
            next_episode_to_air: { ...tvShowDetailed.last_episode_to_air, season_number: 0 },
            last_episode_to_air: null,
        } as unknown as TMDBTVShowDetailed);
        expect(noRegularEpisode.featuredSeasonNumber).toBeUndefined();
    });
});
