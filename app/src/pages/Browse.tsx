import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    type BrowseCategory,
    type BrowseCountry,
    type BrowseMediaType,
    type CatalogPage,
    type Movie,
    type TVShow,
    type TimeWindow,
} from '@tv-app-packages/shared-types';
import TVProgramItem from '@components/TVProgamItem/TVProgramItem';
import { getCatalog, getCountries } from '@services/apis/tv-app/browse.api.services';
import { getBrowserRegion, getUserPreferences, updateUserPreferences } from '@services/userPreferences';
import BrowsePreferences from './BrowsePreferences';
import './Browse.css';

const categories: { value: BrowseCategory; label: string }[] = [
    { value: 'popular', label: "What's Popular" },
    { value: 'streaming', label: 'Streaming' },
    { value: 'on-tv', label: 'On TV' },
    { value: 'for-rent', label: 'For Rent' },
    { value: 'in-theatres', label: 'In Theatres' },
    { value: 'upcoming', label: 'Upcoming' },
    { value: 'trending', label: 'Trending' },
];

const regionalCategories: BrowseCategory[] = ['streaming', 'for-rent', 'in-theatres'];
const timeWindows: TimeWindow[] = ['day', 'week'];

const parseCategory = (value: string | null): BrowseCategory => categories.find(({ value: category }) => category === value)?.value ?? 'popular';

const parsePage = (value: string | null): number => {
    const page = Number(value);
    return Number.isSafeInteger(page) && page > 0 ? page : 1;
};

const isMediaType = (value: string | null): value is BrowseMediaType => value === 'movie' || value === 'tv-show';

export default function Browse(): React.ReactElement {
    const navigate = useNavigate();
    const { pathname, search } = useLocation();
    const searchParams = new URLSearchParams(search);
    const category = parseCategory(searchParams.get('category'));
    const fixedMediaType: BrowseMediaType | undefined =
        category === 'on-tv' ? 'tv-show' : category === 'in-theatres' || category === 'upcoming' ? 'movie' : undefined;
    const requestedMediaType = searchParams.get('mediaType');
    const mediaType: BrowseMediaType = fixedMediaType ?? (isMediaType(requestedMediaType) ? requestedMediaType : 'movie');
    const page = parsePage(searchParams.get('page'));
    const timeWindow: TimeWindow = timeWindows.find((window) => window === searchParams.get('timeWindow')) ?? 'day';
    const needsRegion = regionalCategories.includes(category);
    const [region, setRegion] = useState(() => getUserPreferences().region ?? getBrowserRegion() ?? '');
    const [countries, setCountries] = useState<BrowseCountry[]>([]);
    const [countriesLoaded, setCountriesLoaded] = useState(false);
    const [countriesError, setCountriesError] = useState(false);
    const [catalog, setCatalog] = useState<CatalogPage<Movie | TVShow>>();
    const [isLoading, setIsLoading] = useState(false);
    const [hasError, setHasError] = useState(false);
    const [regionStorageError, setRegionStorageError] = useState(false);
    const timezone = category === 'on-tv' ? Intl.DateTimeFormat().resolvedOptions().timeZone : undefined;

    const updateBrowseUrl = (updates: Record<string, string | undefined>): void => {
        const nextSearchParams = new URLSearchParams(search);
        for (const [key, value] of Object.entries(updates)) {
            if (value === undefined) nextSearchParams.delete(key);
            else nextSearchParams.set(key, value);
        }
        const query = nextSearchParams.toString();
        navigate({ pathname, search: query ? `?${query}` : '' });
    };

    useEffect(() => {
        if (countriesLoaded) return;

        const controller = new AbortController();
        setCountriesError(false);
        getCountries(controller.signal)
            .then((result) => {
                if (!controller.signal.aborted) {
                    setCountries(result);
                    setCountriesLoaded(true);
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) setCountriesError(true);
            });

        return () => controller.abort();
    }, [countriesLoaded]);

    useEffect(() => {
        if (!countriesLoaded) return;
        if (region && countries.some(({ code }) => code === region)) {
            if (getUserPreferences().region !== region) setRegionStorageError(!updateUserPreferences({ region }));
        } else if (region) {
            setRegion('');
            setRegionStorageError(!updateUserPreferences({ region: undefined }));
        }
    }, [countries, countriesLoaded, region]);

    useEffect(() => {
        const controller = new AbortController();
        setCatalog(undefined);
        setHasError(false);

        if (needsRegion && !region) {
            setIsLoading(false);
            return () => controller.abort();
        }

        setIsLoading(true);
        const query = {
            category,
            mediaType,
            page,
            ...(region && (needsRegion || category === 'upcoming') ? { region } : {}),
            ...(category === 'trending' ? { timeWindow } : {}),
            ...(timezone ? { timezone } : {}),
        };
        const request = mediaType === 'movie' ? getCatalog<Movie>(query, controller.signal) : getCatalog<TVShow>(query, controller.signal);

        request
            .then((result) => {
                if (!controller.signal.aborted) setCatalog(result);
            })
            .catch(() => {
                if (!controller.signal.aborted) setHasError(true);
            })
            .finally(() => {
                if (!controller.signal.aborted) setIsLoading(false);
            });

        return () => controller.abort();
    }, [category, mediaType, page, region, needsRegion, timeWindow, timezone]);

    const title = categories.find((item) => item.value === category)?.label ?? "What's Popular";
    const detailPath = mediaType === 'movie' ? 'movies' : 'tv-shows';
    const showMediaTypePicker = !fixedMediaType;
    const totalPages = Math.max(1, catalog?.totalPages ?? 1);
    const programs = catalog?.results ?? [];

    const handleCategoryChange = (nextCategory: BrowseCategory): void => {
        const nextMediaType: BrowseMediaType = nextCategory === 'on-tv' ? 'tv-show' : 'movie';
        updateBrowseUrl({
            category: nextCategory,
            mediaType: nextMediaType,
            page: '1',
            timeWindow: nextCategory === 'trending' ? 'day' : undefined,
        });
    };

    const handleRegionChange = (value: string): void => {
        setRegion(value);
        setRegionStorageError(!updateUserPreferences({ region: value || undefined }));
        updateBrowseUrl({ page: '1' });
    };

    return (
        <div className="browse-page" data-cy="browse-page">
            <h1>Browse</h1>
            <div className="browse-category-row" data-cy="browse-category-row">
                <nav className="browse-categories" aria-label="Browse categories">
                    {categories.map(({ value, label }) => (
                        <button
                            key={value}
                            type="button"
                            data-cy={`browse-category-${value}`}
                            aria-pressed={category === value}
                            className="browse-categories__button"
                            onClick={() => handleCategoryChange(value)}
                        >
                            {label}
                        </button>
                    ))}
                </nav>
                <p className="browse-categories__hint" data-cy="browse-category-hint">
                    Swipe or scroll to see all categories.
                </p>
                <label className="browse-region">
                    <span>Availability region</span>
                    <span className="browse-region__select">
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <circle cx="12" cy="12" r="9" />
                            <path d="M3 12h18M12 3a15 15 0 0 1 0 18m0-18a15 15 0 0 0 0 18" />
                        </svg>
                        <select
                            aria-label="Availability region"
                            data-cy="browse-region"
                            value={region}
                            disabled={!countriesLoaded}
                            onChange={(event) => handleRegionChange(event.currentTarget.value)}
                        >
                            <option value="">Choose a country</option>
                            {countries.map(({ code, name }) => (
                                <option key={code} value={code}>
                                    {name}
                                </option>
                            ))}
                        </select>
                    </span>
                    <span className="browse-region__hint">Suggested by your browser’s region setting. You can change it anytime.</span>
                </label>
            </div>

            <div className="browse-controls">
                {showMediaTypePicker && (
                    <div className="browse-control-group" role="group" aria-label="Media type">
                        <button type="button" aria-pressed={mediaType === 'movie'} onClick={() => updateBrowseUrl({ mediaType: 'movie', page: '1' })}>
                            Movies
                        </button>
                        <button
                            type="button"
                            aria-pressed={mediaType === 'tv-show'}
                            onClick={() => updateBrowseUrl({ mediaType: 'tv-show', page: '1' })}
                        >
                            TV Shows
                        </button>
                    </div>
                )}
                {category === 'trending' && (
                    <div className="browse-control-group" role="group" aria-label="Trending time period">
                        <button type="button" aria-pressed={timeWindow === 'day'} onClick={() => updateBrowseUrl({ timeWindow: 'day', page: '1' })}>
                            Today
                        </button>
                        <button type="button" aria-pressed={timeWindow === 'week'} onClick={() => updateBrowseUrl({ timeWindow: 'week', page: '1' })}>
                            This Week
                        </button>
                    </div>
                )}
            </div>
            {regionStorageError && <p role="alert">Your region could not be saved on this device.</p>}

            <BrowsePreferences region={region} />

            <section className="browse-results" aria-labelledby="browse-results-title">
                <div className="browse-results__heading">
                    <div>
                        <h2 id="browse-results-title">{title}</h2>
                        <p>{fixedMediaType ? (mediaType === 'movie' ? 'Movies' : 'TV Shows') : mediaType === 'movie' ? 'Movies' : 'TV Shows'}</p>
                    </div>
                    {catalog && !isLoading && !hasError && <span className="browse-results__count">{catalog.totalResults} titles</span>}
                </div>

                {category === 'trending' && <p className="browse-attribution">Trending and popularity are different signals.</p>}
                {category === 'on-tv' && <p className="browse-attribution">Shows airing over the next seven days.</p>}
                {category === 'upcoming' && <p className="browse-attribution">Movies with upcoming releases.</p>}
                {(category === 'streaming' || category === 'for-rent') && (
                    <p className="browse-attribution">
                        Availability data by{' '}
                        <a href="https://www.justwatch.com/" target="_blank" rel="noreferrer">
                            JustWatch
                        </a>
                        . Offers can change.
                    </p>
                )}
                {countriesError && <p role="alert">Country options could not be loaded. Reload to try again.</p>}
                {needsRegion && !region && countriesLoaded && (
                    <p className="browse-state" role="status">
                        Choose a country to see availability.
                    </p>
                )}
                {isLoading && (
                    <p className="browse-state" role="status">
                        Loading titles…
                    </p>
                )}
                {hasError && (
                    <p className="browse-state browse-state--error" role="alert">
                        This catalog could not be loaded. Try again.
                    </p>
                )}
                {!isLoading && !hasError && catalog?.results.length === 0 && (
                    <p className="browse-state" role="status">
                        No titles found in this category.
                    </p>
                )}
                {!isLoading && !hasError && catalog && catalog.results.length > 0 && (
                    <>
                        <div className="browse-grid" data-cy="browse-grid">
                            {programs.map((program) => (
                                <TVProgramItem
                                    info={program}
                                    key={`${mediaType}-${program.id}`}
                                    onClick={() => navigate(`/${detailPath}/${program.id}`)}
                                />
                            ))}
                        </div>
                        <nav className="browse-pagination" aria-label="Catalog pages">
                            <button
                                type="button"
                                data-cy="browse-previous"
                                disabled={page <= 1}
                                onClick={() => updateBrowseUrl({ page: String(page - 1) })}
                            >
                                Previous
                            </button>
                            <span>
                                Page {page} of {totalPages}
                            </span>
                            <button
                                type="button"
                                data-cy="browse-next"
                                disabled={page >= totalPages}
                                onClick={() => updateBrowseUrl({ page: String(page + 1) })}
                            >
                                Next
                            </button>
                        </nav>
                    </>
                )}
            </section>
        </div>
    );
}
