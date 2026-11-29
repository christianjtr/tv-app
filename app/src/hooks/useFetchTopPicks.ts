import { useEffect, useState } from 'react';
import type { TVShow } from '@tv-app-packages/shared-types';
import { getTopPicks } from '@services/apis/tv-app/browse.api.services';
import { getUserPreferences } from '@services/userPreferences';
import { getWatchlist } from '@services/watchlist';

export default function useFetchTopPicks() {
    const [tvShows, setTVShows] = useState<TVShow[]>([]);
    const [hasTastePreferences, setHasTastePreferences] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        queueMicrotask(async () => {
            if (controller.signal.aborted) return;
            try {
                const preferences = getUserPreferences();
                const region = preferences.region;
                const genreIds = preferences.genreIds ?? [];
                const providerIds = region ? (preferences.providerIds ?? []) : [];
                setHasTastePreferences(genreIds.length > 0 || providerIds.length > 0);

                const picks = await getTopPicks(
                    {
                        ...(region && { region }),
                        ...(genreIds.length > 0 && { genreIds }),
                        ...(providerIds.length > 0 && { providerIds }),
                        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                    },
                    controller.signal
                );
                const savedShows = new Set(
                    getWatchlist()
                        .filter(({ type }) => type === 'tv-show')
                        .map(({ id }) => id)
                );
                if (!controller.signal.aborted) setTVShows(picks.filter(({ id }) => !savedShows.has(id)));
            } catch {
                if (!controller.signal.aborted) setHasError(true);
            } finally {
                if (!controller.signal.aborted) setIsLoading(false);
            }
        });
        return () => controller.abort();
    }, []);

    return { tvShows, hasTastePreferences, isLoading, hasError };
}
