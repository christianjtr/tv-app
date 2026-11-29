export type WatchlistEntry = {
    type: 'movie' | 'tv-show';
    id: number;
};

const STORAGE_KEY = 'tv-app.watchlist';

function isWatchlistEntry(value: unknown): value is WatchlistEntry {
    return (
        typeof value === 'object' &&
        value !== null &&
        !Array.isArray(value) &&
        ((value as WatchlistEntry).type === 'movie' || (value as WatchlistEntry).type === 'tv-show') &&
        Number.isSafeInteger((value as WatchlistEntry).id) &&
        (value as WatchlistEntry).id > 0
    );
}

export function getWatchlist(): WatchlistEntry[] {
    try {
        const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
        if (!Array.isArray(stored)) return [];

        const entries = stored.filter(isWatchlistEntry);
        return [...new Map(entries.map((entry) => [`${entry.type}:${entry.id}`, entry])).values()];
    } catch {
        return [];
    }
}

export function isOnWatchlist(entry: WatchlistEntry): boolean {
    return getWatchlist().some((item) => item.type === entry.type && item.id === entry.id);
}

export function setWatchlistEntry(entry: WatchlistEntry, isSaved: boolean): boolean {
    const entries = getWatchlist();
    const next = isSaved
        ? entries.some((item) => item.type === entry.type && item.id === entry.id)
            ? entries
            : [...entries, entry]
        : entries.filter((item) => item.type !== entry.type || item.id !== entry.id);

    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        return true;
    } catch {
        return false;
    }
}
