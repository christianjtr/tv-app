import { getWatchlist, isOnWatchlist, setWatchlistEntry } from '../../src/services/watchlist';

describe('watchlist', () => {
    beforeEach(() => localStorage.clear());

    it('ignores malformed entries and deduplicates by media type and ID', () => {
        localStorage.setItem(
            'tv-app.watchlist',
            JSON.stringify([
                { type: 'movie', id: 550 },
                { type: 'movie', id: 550 },
                { type: 'tv-show', id: 550 },
                { type: 'movie', id: -1 },
                { type: 'series', id: 1399 },
                null,
            ])
        );

        expect(getWatchlist()).toEqual([
            { type: 'movie', id: 550 },
            { type: 'tv-show', id: 550 },
        ]);
    });

    it('adds and removes entries without conflating movie and TV IDs', () => {
        const movie = { type: 'movie' as const, id: 550 };
        const tvShow = { type: 'tv-show' as const, id: 550 };

        expect(setWatchlistEntry(movie, true)).toBe(true);
        expect(setWatchlistEntry(tvShow, true)).toBe(true);
        expect(isOnWatchlist(movie)).toBe(true);
        expect(isOnWatchlist(tvShow)).toBe(true);
        expect(setWatchlistEntry(movie, false)).toBe(true);
        expect(getWatchlist()).toEqual([tvShow]);
    });

    it('reports when the list cannot be persisted', () => {
        const setItem = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('Storage unavailable');
        });

        expect(setWatchlistEntry({ type: 'movie', id: 550 }, true)).toBe(false);
        setItem.mockRestore();
    });
});
