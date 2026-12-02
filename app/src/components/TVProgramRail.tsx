import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useEmblaCarousel from 'embla-carousel-react';
import { TVProgram, TVProgramType } from '@app-types/TVProgram';
import TVProgramItem from './TVProgamItem/TVProgramItem';
import { NotFound } from '@pages';
import './TVProgramRail.css';

const RAIL_OPTIONS = {
    align: 'start' as const,
    containScroll: false as const,
    duration: 32,
    loop: true,
    watchFocus: false,
    breakpoints: {
        '(prefers-reduced-motion: reduce)': { duration: 0 },
    },
};

export interface TVProgramRailProps {
    id?: string;
    title: string;
    description?: string;
    tvPrograms: TVProgram[];
    tvProgramType: TVProgramType;
    isLoading?: boolean;
    hasError?: boolean;
}

const TVProgramRail: React.FC<TVProgramRailProps> = (props: TVProgramRailProps): React.ReactElement => {
    const { id, title, description, tvPrograms, tvProgramType, isLoading = false, hasError = false } = props;
    const navigate = useNavigate();
    const [viewportRef, emblaApi] = useEmblaCarousel(RAIL_OPTIONS);
    const [canScrollPrev, setCanScrollPrev] = useState(false);
    const [canScrollNext, setCanScrollNext] = useState(false);
    const railId = id ?? (tvProgramType === 'movie' ? 'movies' : 'tv-shows');

    useEffect(() => {
        if (!emblaApi) return;

        const updateScrollControls = (): void => {
            setCanScrollPrev(emblaApi.canScrollPrev());
            setCanScrollNext(emblaApi.canScrollNext());
        };

        updateScrollControls();
        emblaApi.on('select', updateScrollControls);
        emblaApi.on('reInit', updateScrollControls);

        return () => {
            emblaApi.off('select', updateScrollControls);
            emblaApi.off('reInit', updateScrollControls);
        };
    }, [emblaApi]);

    const detailPath: Record<TVProgramType, string> = {
        movie: 'movies',
        'tv-show': 'tv-shows',
    };

    const skeletonCards = isLoading
        ? Array.from({ length: 6 }, (_, index) => (
              <div className="program-rail__skeleton skeleton" data-testid="skeleton" data-cy="skeleton" aria-hidden="true" key={index} />
          ))
        : null;
    const TVPrograms = tvPrograms.map(({ id, ...tvProgram }, index) => (
        <TVProgramItem
            key={id}
            info={tvProgram}
            onClick={() => navigate(`/${detailPath[tvProgramType]}/${id}`)}
            onFocus={() => emblaApi?.scrollTo(index)}
        />
    ));

    return (
        <section id={railId} className="program-rail" data-element="tv-program-rail" data-cy="tv-program-rail" aria-labelledby={`${railId}-heading`}>
            <div className="program-rail__header">
                <div className="program-rail__heading-group">
                    <h2 id={`${railId}-heading`} className="program-rail__heading">
                        {title}
                    </h2>
                    {description && <p className="program-rail__description">{description}</p>}
                </div>
                {(canScrollPrev || canScrollNext) && !isLoading && !hasError && (
                    <div className="program-rail__controls" role="group" aria-label={`${title} controls`}>
                        <button
                            type="button"
                            className="program-rail__control"
                            aria-label={`Previous ${title}`}
                            aria-controls={`${railId}-viewport`}
                            data-cy="rail-prev"
                            disabled={!canScrollPrev}
                            onClick={() => emblaApi?.scrollPrev()}
                        >
                            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                <path d="m15 18-6-6 6-6" />
                            </svg>
                        </button>
                        <button
                            type="button"
                            className="program-rail__control"
                            aria-label={`Next ${title}`}
                            aria-controls={`${railId}-viewport`}
                            data-cy="rail-next"
                            disabled={!canScrollNext}
                            onClick={() => emblaApi?.scrollNext()}
                        >
                            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                <path d="m9 18 6-6-6-6" />
                            </svg>
                        </button>
                    </div>
                )}
            </div>
            {hasError && <p role="alert">Could not load {title.toLowerCase()}. Reload the page to try again.</p>}
            {!hasError && tvPrograms.length === 0 && !isLoading && <NotFound title="Ups, nothing here..." />}
            {isLoading && (
                <p className="sr-only" role="status">
                    Loading {title}…
                </p>
            )}
            <div id={`${railId}-viewport`} className="program-rail__viewport" ref={viewportRef} aria-busy={isLoading}>
                <div className="program-rail__track">{isLoading ? skeletonCards : TVPrograms}</div>
            </div>
        </section>
    );
};
export default TVProgramRail;
