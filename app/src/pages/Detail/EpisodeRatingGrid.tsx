import { createElement, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { EpisodeRating, SeasonWatchProviders as SeasonWatchProvidersData, TVShowDetailed } from '@tv-app-packages/shared-types';
import { getEpisodeRatings, getSeasonWatchProviders } from '@services/apis/tv-app/tvshow.api.services';
import SeasonCard from '@components/SeasonCard';
import { getUserPreferences } from '@services/userPreferences';
import './EpisodeRatingGrid.css';

type Season = TVShowDetailed['seasons'][number];
type SeasonRatings = Map<number, EpisodeRating> | 'unavailable';
const episodesPerPage = 12;

const ratingBands = [
    { min: 9, label: '9–10' },
    { min: 8, label: '8–8.9' },
    { min: 6, label: '6–7.9' },
    { min: 0, label: '0–5.9' },
];

function episodeCell(episode: EpisodeRating | undefined, result: SeasonRatings | undefined, expectedEpisode: boolean, today: string) {
    if (result === undefined) return <span className="episode-ratings__state">Loading</span>;
    if (result === 'unavailable') return <span className="episode-ratings__state">Unavailable</span>;
    if (!episode && expectedEpisode) return <span className="episode-ratings__state">No rating data</span>;
    if (!episode) return <span className="episode-ratings__gap">—</span>;
    if (episode.airDate && episode.airDate > today) return <span className="episode-ratings__chip">Upcoming</span>;
    if (episode.rating === null) return <span className="episode-ratings__chip">No votes</span>;

    const score = episode.rating.toFixed(1);
    const band = ratingBands.find(({ min }) => Number(score) >= min);
    return (
        <span className="episode-ratings__chip episode-ratings__score" data-band={band?.min}>
            {score}
        </span>
    );
}

function episodeDate(value: string): string {
    return new Date(`${value}T00:00:00Z`).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
    });
}

function EpisodeGrid({ showId, season }: { showId: number; season: Season }) {
    const [ratings, setRatings] = useState<SeasonRatings>();
    const [page, setPage] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;
        setRatings(undefined);

        // Wait for effect cleanup before sending requests during Strict Mode's development replay.
        queueMicrotask(async () => {
            if (signal.aborted) return;
            try {
                const episodes = await getEpisodeRatings(showId, season.seasonNumber, signal);
                if (!signal.aborted) setRatings(new Map(episodes.map((episode) => [episode.episodeNumber, episode])));
            } catch {
                if (!signal.aborted) setRatings('unavailable');
            }
        });
        return () => controller.abort();
    }, [showId, season.seasonNumber, setRatings]);

    const episodeCount = Math.max(season.numberOfEpisodes, ratings instanceof Map ? Math.max(0, ...ratings.keys()) : 0);
    const episodeNumbers = Array.from({ length: episodeCount }, (_, index) => index + 1);
    const pageCount = Math.ceil(episodeCount / episodesPerPage);
    const firstEpisodeIndex = page * episodesPerPage;
    const visibleEpisodeNumbers = episodeNumbers.slice(firstEpisodeIndex, firstEpisodeIndex + episodesPerPage);
    const today = new Date().toISOString().slice(0, 10);
    if (ratings instanceof Map && ratings.size === 0) {
        return (
            <p className="episode-ratings__status" role="status">
                {episodeNumbers.length === 0 ? `No episodes are listed for ${season.name}.` : `No episode data is available for ${season.name}.`}
            </p>
        );
    }

    let status = '';
    if (ratings === undefined) status = `Loading ratings for ${season.name}…`;
    else if (ratings === 'unavailable') status = `Ratings for ${season.name} could not be loaded. Reload to try again.`;
    else if (episodeNumbers.length === 0) status = `No episodes are listed for ${season.name}.`;

    return (
        <>
            <p className="episode-ratings__status" role={ratings === 'unavailable' ? 'alert' : 'status'}>
                {status}
            </p>
            <ul className="episode-ratings__legend" aria-label="Rating scale">
                {ratingBands.map(({ min, label }) => (
                    <li key={min}>
                        <span className="episode-ratings__swatch" data-band={min} aria-hidden="true" />
                        {label}
                    </li>
                ))}
            </ul>
            <ol className="episode-ratings__grid" aria-label={`Episodes in ${season.name}`}>
                {visibleEpisodeNumbers.map((episodeNumber) => (
                    <li className="episode-ratings__episode" key={episodeNumber}>
                        <h4 title={ratings instanceof Map ? ratings.get(episodeNumber)?.name : undefined}>
                            {ratings instanceof Map ? ratings.get(episodeNumber)?.name || `Episode ${episodeNumber}` : `Episode ${episodeNumber}`}
                        </h4>
                        {ratings instanceof Map && ratings.get(episodeNumber)?.airDate ? (
                            <time className="episode-ratings__air-date" dateTime={ratings.get(episodeNumber)?.airDate ?? undefined}>
                                {episodeDate(ratings.get(episodeNumber)?.airDate as string)}
                            </time>
                        ) : (
                            <span className="episode-ratings__air-date" aria-hidden="true"></span>
                        )}
                        <div className="episode-ratings__episode-score">
                            {episodeCell(
                                ratings instanceof Map ? ratings.get(episodeNumber) : undefined,
                                ratings,
                                episodeNumber <= season.numberOfEpisodes,
                                today
                            )}
                        </div>
                    </li>
                ))}
            </ol>
            {pageCount > 1 && (
                <nav className="episode-ratings__pagination" aria-label={`Episode pages for ${season.name}`}>
                    <button type="button" disabled={page === 0} onClick={() => setPage((currentPage) => currentPage - 1)}>
                        Previous
                    </button>
                    <span aria-live="polite" aria-atomic="true">
                        {firstEpisodeIndex + 1}–{Math.min(firstEpisodeIndex + episodesPerPage, episodeCount)} of {episodeCount} episodes
                    </span>
                    <button type="button" disabled={page >= pageCount - 1} onClick={() => setPage((currentPage) => currentPage + 1)}>
                        Next
                    </button>
                </nav>
            )}
        </>
    );
}

function SeasonAvailability({ showId, seasonNumber }: { showId: number; seasonNumber: number }) {
    const [region] = useState(() => getUserPreferences().region ?? '');
    const [availability, setAvailability] = useState<SeasonWatchProvidersData | 'unavailable'>();

    useEffect(() => {
        if (!region) {
            setAvailability(undefined);
            return;
        }
        const controller = new AbortController();
        queueMicrotask(() => {
            if (controller.signal.aborted) return;
            getSeasonWatchProviders(showId, seasonNumber, region, controller.signal)
                .then((result) => {
                    if (!controller.signal.aborted) setAvailability(result);
                })
                .catch(() => {
                    if (!controller.signal.aborted) setAvailability('unavailable');
                });
        });
        return () => controller.abort();
    }, [showId, seasonNumber, region]);

    const categories = [
        ['streaming', 'Streaming'],
        ['free', 'Free'],
        ['ads', 'With ads'],
        ['rent', 'Rent'],
        ['buy', 'Buy'],
    ] as const;

    return (
        <section className="season-providers" aria-labelledby="season-providers-title">
            <h3 id="season-providers-title">Where to watch · {region || 'Choose a region'}</h3>
            <p className="season-providers__attribution">
                Availability data by{' '}
                <a href="https://www.justwatch.com/" target="_blank" rel="noreferrer">
                    JustWatch
                </a>
                . Offers can change.
            </p>
            {!region ? (
                <p role="status">
                    Choose a region in <Link to="/browse?category=streaming">Browse</Link> to see availability.
                </p>
            ) : availability === undefined ? (
                <p role="status">Loading providers…</p>
            ) : availability === 'unavailable' ? (
                <p role="alert">Season availability could not be loaded. Try again later.</p>
            ) : (
                <>
                    {categories.map(([key, label]) => {
                        const providers = availability.providers[key];
                        if (!providers.length) return null;
                        return (
                            <div className="season-providers__group" key={key}>
                                <h4>{label}</h4>
                                <ul>
                                    {providers.map((provider) => (
                                        <li key={provider.id}>
                                            {provider.logo && <img src={provider.logo} alt="" aria-hidden="true" loading="lazy" />}
                                            <span>{provider.name}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        );
                    })}
                    {!categories.some(([key]) => availability.providers[key].length) && <p role="status">No providers found for {region}.</p>}
                    {availability.link && (
                        <a className="season-providers__tmdb-link" href={availability.link} target="_blank" rel="noreferrer">
                            View offers on TMDB
                        </a>
                    )}
                </>
            )}
        </section>
    );
}

export default function EpisodeRatingGrid({
    showId,
    seasons,
    featuredSeasonNumber,
    featuredSeasonLabel,
}: {
    showId: number;
    seasons?: Season[];
    featuredSeasonNumber?: number;
    featuredSeasonLabel?: TVShowDetailed['featuredSeasonLabel'];
}) {
    const regularSeasons = useMemo(
        () => seasons?.filter(({ seasonNumber }) => seasonNumber > 0).sort((a, b) => a.seasonNumber - b.seasonNumber) ?? [],
        [seasons]
    );
    const [selectedSeasonNumber, setSelectedSeasonNumber] = useState(
        () => regularSeasons.find(({ seasonNumber }) => seasonNumber === featuredSeasonNumber)?.seasonNumber ?? regularSeasons[0]?.seasonNumber
    );
    const [showAllSeasons, setShowAllSeasons] = useState(false);
    const selectedSeason = regularSeasons.find(({ seasonNumber }) => seasonNumber === selectedSeasonNumber) ?? regularSeasons[0];
    if (!seasons?.length) return null;
    const visibleSeasons = showAllSeasons ? regularSeasons : selectedSeason ? [selectedSeason] : [];

    return (
        <section className="season-section episode-ratings" aria-labelledby="episode-ratings-title">
            <div className="episode-ratings__heading">
                <h2 id="episode-ratings-title" className="season-section__title">
                    Episode ratings
                </h2>
                <p>Choose a season to explore its episode titles, original air dates and community scores.</p>
            </div>
            <div className="episode-ratings__layout">
                <aside className="episode-ratings__seasons" aria-labelledby="episode-ratings-seasons-title">
                    <h3 id="episode-ratings-seasons-title">Seasons</h3>
                    {selectedSeason && (
                        <select
                            className="episode-ratings__season-select"
                            aria-labelledby="episode-ratings-seasons-title"
                            value={selectedSeason.seasonNumber}
                            onChange={(event) => setSelectedSeasonNumber(Number(event.currentTarget.value))}
                        >
                            <button>{createElement('selectedcontent')}</button>
                            {regularSeasons.map((season) => (
                                <option key={season.id} value={season.seasonNumber}>
                                    <img src={season.images.w185} alt="" loading="lazy" />
                                    <span className="episode-ratings__option-copy">
                                        <span className="episode-ratings__option-name">{season.name}</span>
                                        <span className="episode-ratings__option-count">{season.numberOfEpisodes} episodes</span>
                                    </span>
                                </option>
                            ))}
                        </select>
                    )}
                    {regularSeasons.length > 1 && (
                        <button
                            type="button"
                            className="episode-ratings__more-seasons"
                            aria-expanded={showAllSeasons}
                            onClick={() => setShowAllSeasons((expanded) => !expanded)}
                        >
                            {showAllSeasons ? 'Show fewer seasons' : 'View more seasons'}
                        </button>
                    )}
                    <div className={`episode-ratings__season-list${selectedSeason ? ' episode-ratings__season-list--selectable' : ''}`}>
                        {visibleSeasons.map((season) => (
                            <SeasonCard
                                info={season}
                                key={season.id}
                                isSelected={season.seasonNumber === selectedSeason?.seasonNumber}
                                onSelect={season.seasonNumber > 0 ? () => setSelectedSeasonNumber(season.seasonNumber) : undefined}
                            />
                        ))}
                    </div>
                </aside>
                <div className="episode-ratings__comparison">
                    {selectedSeason ? (
                        <>
                            <div className="episode-ratings__comparison-heading">
                                <div>
                                    <h3>{selectedSeason.name}</h3>
                                    <p>
                                        <span className="episode-ratings__episode-count">{selectedSeason.numberOfEpisodes}</span> episodes
                                        <span className="episode-ratings__source">TMDB community scores · out of 10</span>
                                    </p>
                                    {selectedSeason.seasonNumber === featuredSeasonNumber && featuredSeasonLabel && (
                                        <span className="episode-ratings__featured-season">{featuredSeasonLabel}</span>
                                    )}
                                </div>
                            </div>
                            <SeasonAvailability
                                key={`${showId}-${selectedSeason.seasonNumber}`}
                                showId={showId}
                                seasonNumber={selectedSeason.seasonNumber}
                            />
                            <EpisodeGrid key={selectedSeason.seasonNumber} showId={showId} season={selectedSeason} />
                        </>
                    ) : (
                        <p>No regular seasons are available.</p>
                    )}
                </div>
            </div>
        </section>
    );
}
