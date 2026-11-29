import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import TVProgramItem from '@components/TVProgamItem/TVProgramItem';
import { getTVProgramById } from '@services/apis/tv-app/tvprogram.api.services';
import { getWatchlist, setWatchlistEntry, WatchlistEntry } from '@services/watchlist';
import { TVProgramDetailed } from '@app-types/TVProgram';
import './MyList.css';

type LoadedEntry = {
    entry: WatchlistEntry;
    program?: TVProgramDetailed;
};

export default function MyList(): React.ReactElement {
    const navigate = useNavigate();
    const [items, setItems] = useState<LoadedEntry[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [storageError, setStorageError] = useState(false);
    const failedCount = items.filter(({ program }) => !program).length;

    useEffect(() => {
        let isCurrent = true;
        const entries = getWatchlist();

        queueMicrotask(async () => {
            if (!isCurrent) return;
            // shortcut: one detail request per saved title; batch or page this list if it can exceed the 60/min API limit.
            const loaded = await Promise.all(
                entries.map(async (entry) => {
                    try {
                        const program = await getTVProgramById(entry.id, entry.type === 'movie' ? 'movies' : 'tv-shows');
                        return { entry, program };
                    } catch {
                        return { entry };
                    }
                })
            );
            if (!isCurrent) return;
            setItems(loaded);
            setIsLoading(false);
        });

        return () => {
            isCurrent = false;
        };
    }, []);

    const removeFromList = (entry: WatchlistEntry): void => {
        if (!setWatchlistEntry(entry, false)) {
            setStorageError(true);
            return;
        }
        setItems((current) => current.filter(({ entry: item }) => item.type !== entry.type || item.id !== entry.id));
        setStorageError(false);
    };

    return (
        <section className="my-list" aria-labelledby="my-list-title">
            <h1 id="my-list-title">My List</h1>
            <p className="my-list__note">Saved on this device only. Your list is a reminder of what you intend to watch.</p>
            {storageError && <p role="alert">This title could not be removed from your list.</p>}
            {failedCount > 0 && (
                <p role="alert">
                    {failedCount} saved title{failedCount === 1 ? '' : 's'} could not be loaded. They remain in your list.
                </p>
            )}
            {isLoading ? (
                <p className="my-list__state" role="status">
                    Loading your list…
                </p>
            ) : items.length === 0 ? (
                <div className="my-list__empty">
                    <p role="status">Your list is empty.</p>
                    <Link to="/browse">Browse movies and TV shows</Link>
                </div>
            ) : (
                <ul className="my-list__grid">
                    {items.map(({ entry, program }) => {
                        const title = program?.title || program?.name || `${entry.type === 'movie' ? 'Movie' : 'TV show'} ${entry.id}`;
                        return (
                            <li className="my-list__item" key={`${entry.type}-${entry.id}`}>
                                {program ? (
                                    <TVProgramItem
                                        info={program}
                                        onClick={() => navigate(`/${entry.type === 'movie' ? 'movies' : 'tv-shows'}/${entry.id}`)}
                                    />
                                ) : (
                                    <div className="my-list__unavailable" role="status">
                                        {title} is unavailable.
                                    </div>
                                )}
                                <button type="button" className="my-list__remove" onClick={() => removeFromList(entry)}>
                                    Remove {title} from My List
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}
