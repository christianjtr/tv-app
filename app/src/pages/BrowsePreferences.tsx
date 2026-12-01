import { useEffect, useState } from 'react';
import { getPreferenceOptions } from '@services/apis/tv-app/browse.api.services';
import { getUserPreferences, updateUserPreferences } from '@services/userPreferences';
import BrowsePreferencePicker from './BrowsePreferencePicker';
import './BrowsePreferences.css';

export default function BrowsePreferences({ region }: { region: string }) {
    const [isOpen, setIsOpen] = useState(false);
    const [genreIds, setGenreIds] = useState(() => getUserPreferences().genreIds ?? []);
    const [providerIds, setProviderIds] = useState(() => getUserPreferences().providerIds ?? []);
    const [genres, setGenres] = useState<{ id: number; name: string }[]>([]);
    const [providers, setProviders] = useState<{ id: number; name: string; logo: string | null }[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [hasError, setHasError] = useState(false);
    const [storageError, setStorageError] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        const controller = new AbortController();
        setIsLoading(true);
        setHasError(false);
        getPreferenceOptions(region || undefined, controller.signal)
            .then((options) => {
                if (!controller.signal.aborted) {
                    setGenres(options.genres);
                    setProviders(options.providers);
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) setHasError(true);
            })
            .finally(() => {
                if (!controller.signal.aborted) setIsLoading(false);
            });
        return () => controller.abort();
    }, [isOpen, region]);

    const toggleGenre = (id: number, checked: boolean): void => {
        const next = checked ? [...genreIds, id] : genreIds.filter((item) => item !== id);
        if (!updateUserPreferences({ genreIds: next.length ? next : undefined })) {
            setStorageError(true);
            return;
        }
        setGenreIds(next);
        setStorageError(false);
    };

    const toggleProvider = (id: number, checked: boolean): void => {
        const next = checked ? [...providerIds, id] : providerIds.filter((item) => item !== id);
        if (!updateUserPreferences({ providerIds: next.length ? next : undefined })) {
            setStorageError(true);
            return;
        }
        setProviderIds(next);
        setStorageError(false);
    };

    return (
        <details className="browse-preferences" onToggle={(event) => setIsOpen(event.currentTarget.open)}>
            <summary>Personalize Top Picks</summary>
            <p>Choose genres and streaming services. These preferences are saved on this device.</p>
            {storageError && <p role="alert">Your preference could not be saved on this device.</p>}
            {isLoading && <p role="status">Loading recommendation options…</p>}
            {hasError && <p role="alert">Recommendation options could not be loaded. Try again later.</p>}
            {!isLoading && !hasError && (
                <div className="browse-preferences__groups" data-cy="browse-preferences-groups">
                    <fieldset className="browse-preferences__group">
                        <legend>Genres</legend>
                        <BrowsePreferencePicker
                            id="genre"
                            label="genres"
                            searchLabel="Search genres"
                            options={genres}
                            selectedIds={genreIds}
                            onToggle={toggleGenre}
                        />
                    </fieldset>
                    <fieldset className="browse-preferences__group">
                        <legend>Streaming services</legend>
                        <p className="browse-preferences__attribution">
                            Availability data by{' '}
                            <a href="https://www.justwatch.com/" target="_blank" rel="noreferrer">
                                JustWatch
                            </a>
                            .
                        </p>
                        {!region ? (
                            <p role="status">Choose a region to select providers.</p>
                        ) : providers.length ? (
                            <BrowsePreferencePicker
                                id="provider"
                                label="services"
                                searchLabel="Search streaming services"
                                options={providers}
                                selectedIds={providerIds}
                                onToggle={toggleProvider}
                            />
                        ) : (
                            <p role="status">No providers are listed for this region.</p>
                        )}
                    </fieldset>
                </div>
            )}
        </details>
    );
}
