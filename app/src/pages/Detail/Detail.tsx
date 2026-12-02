import React, { useEffect, useState } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { AllowedTVProgramResource } from '@app-types/TVProgram';
import { useFetchTVProgram } from '@hooks/useFetchTVProgram';
import { useBasePathCheckerForDetailedPage } from '@hooks/useSearchQueryParams';
import EpisodeRatingGrid from './EpisodeRatingGrid';
import { Loading } from '@layout';
import { isOnWatchlist, setWatchlistEntry, type WatchlistEntry } from '@services/watchlist';
import formatReleaseDate from '../../utils/formatReleaseDate';
import ClockIcon from '@assets/clock.svg';
import IMDb from '@assets/imdb.svg';
import './Detail.css';

const Detail: React.FC = (): React.ReactElement => {
    const { pathname } = useLocation();
    const { id = '' } = useParams<{ id: string }>();
    const basePath = useBasePathCheckerForDetailedPage(pathname);
    const { tvProgram, isLoading, hasError } = useFetchTVProgram(id, basePath as AllowedTVProgramResource);

    const title = tvProgram?.title || tvProgram?.name;
    const releaseDate = tvProgram?.releaseDate || tvProgram?.firstAirDate;
    const formattedReleaseDate = releaseDate ? formatReleaseDate(releaseDate) : '';
    const cast = tvProgram?.cast?.slice(0, 4) ?? [];
    const creators = tvProgram?.creators?.slice(0, 4) ?? [];

    const isTVShow = basePath === 'tv-shows';
    const watchlistType: WatchlistEntry['type'] = isTVShow ? 'tv-show' : 'movie';
    const [isSaved, setIsSaved] = useState(false);
    const [watchlistError, setWatchlistError] = useState(false);

    useEffect(() => {
        setIsSaved(tvProgram?.id ? isOnWatchlist({ type: watchlistType, id: tvProgram.id }) : false);
        setWatchlistError(false);
    }, [tvProgram?.id, watchlistType]);

    const toggleWatchlist = (): void => {
        if (!tvProgram?.id) return;
        const nextSaved = !isSaved;
        if (setWatchlistEntry({ type: watchlistType, id: tvProgram.id }, nextSaved)) {
            setIsSaved(nextSaved);
            setWatchlistError(false);
        } else {
            setWatchlistError(true);
        }
    };

    if (isLoading) return <Loading />;
    if (hasError) return <p role="alert">Could not load this title. Reload the page to try again.</p>;

    return (
        <>
            <div
                className="hero min-h-max text-left detail-container__wrapper bg-transparent"
                style={{ '--background-image': `url(${tvProgram?.images?.original})` } as React.CSSProperties}
            >
                <div className="hero-content detail-content flex-col lg:flex-row mt-16">
                    <img src={tvProgram?.images?.w500} className="detail-poster" alt={`${title} poster`} />
                    <div className="detail-copy">
                        {tvProgram?.tagLine && <p className="detail-tagline">{tvProgram.tagLine}</p>}
                        <h1 className="detail-title">{title}</h1>
                        <div className="detail-meta">
                            <div className="detail-meta__group">
                                {typeof tvProgram?.rating === 'number' && <span className="detail-score">{tvProgram.rating.toFixed(1)} / 10</span>}
                                {!isTVShow && (
                                    <>
                                        <img src={ClockIcon} className="inline-block" alt="" width="16" />
                                        <span>{tvProgram?.runtime} min.</span>
                                    </>
                                )}
                                <a
                                    id="official_site"
                                    data-testid="official_site"
                                    href={tvProgram?.homepage}
                                    className="link link-hover mx-2"
                                    target="_blank"
                                    title="Official site"
                                    rel="noreferrer"
                                    aria-label="TV program official site"
                                >
                                    Official site
                                </a>
                            </div>
                            <div className="detail-meta__group">
                                {!isTVShow && (
                                    <a
                                        id="imdb_link"
                                        data-testid="imdb_link"
                                        className="link link-hover inline-block"
                                        href={`https://www.imdb.com/title/${tvProgram?.IMDBId}`}
                                        rel="noreferrer"
                                        target="_blank"
                                        title="IMDb Official site"
                                        aria-label="IMDb official site"
                                    >
                                        <img src={IMDb} className="inline-block" alt="IMDb" width="45" />
                                    </a>
                                )}
                                <span className="inline-block">{formattedReleaseDate}</span>
                                {isTVShow && (
                                    <>
                                        <span>{tvProgram?.numberOfSeasons} seasons</span>
                                        <span>{tvProgram?.numberOfEpisodes} episodes</span>
                                        <span>{tvProgram?.inProduction ? 'In production' : 'Ended'}</span>
                                    </>
                                )}
                            </div>
                        </div>
                        <button
                            type="button"
                            className="detail-watchlist"
                            data-cy="detail-watchlist"
                            aria-pressed={isSaved}
                            onClick={toggleWatchlist}
                        >
                            {isSaved ? 'Remove from My List' : 'Add to My List'}
                        </button>
                        {watchlistError && <p role="alert">This title could not be saved on this device.</p>}
                        <div className="detail-genres">
                            {tvProgram?.genres?.map(({ id, name }, index) => (
                                <span className="badge badge-secondary" key={`genre_${index}_${id}`}>
                                    {name}
                                </span>
                            ))}
                        </div>
                        <p className="detail-description">{tvProgram?.description}</p>
                        {(isTVShow ? tvProgram?.creators?.length : tvProgram?.director) || cast.length > 0 ? (
                            <section className="detail-credits" aria-labelledby="detail-credits-title" data-cy="detail-credits">
                                <h2 id="detail-credits-title">Credits</h2>
                                {!isTVShow && tvProgram?.director && (
                                    <p>
                                        <strong>Director</strong> {tvProgram.director}
                                    </p>
                                )}
                                {isTVShow && creators.length > 0 ? (
                                    <p>
                                        <strong>Created by</strong> {creators.join(', ')}
                                    </p>
                                ) : null}
                                {cast.length > 0 && (
                                    <div>
                                        <h3>Cast</h3>
                                        <ul className="detail-cast">
                                            {cast.map((person) => (
                                                <li key={person.id}>
                                                    {person.profileImage && (
                                                        <img src={person.profileImage} alt="" aria-hidden="true" loading="lazy" />
                                                    )}
                                                    <span>{person.name}</span>
                                                    {person.character && <small>{person.character}</small>}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </section>
                        ) : null}
                    </div>
                </div>
            </div>
            {isTVShow && tvProgram?.id && (
                <EpisodeRatingGrid
                    key={id}
                    showId={tvProgram.id}
                    seasons={tvProgram.seasons}
                    featuredSeasonNumber={tvProgram.featuredSeasonNumber}
                    featuredSeasonLabel={tvProgram.featuredSeasonLabel}
                />
            )}
        </>
    );
};

export default Detail;
