import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Autoplay from 'embla-carousel-autoplay';
import Fade from 'embla-carousel-fade';
import useEmblaCarousel from 'embla-carousel-react';
import './SliderImage.css';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const getPrefersReducedMotion = (): boolean => typeof window !== 'undefined' && (window.matchMedia?.(REDUCED_MOTION_QUERY).matches ?? false);

export interface SliderImageProps {
    imageSources: { source: string; title: string }[];
}

const EMBLA_OPTIONS = {
    loop: true,
    duration: 40,
    breakpoints: {
        '(prefers-reduced-motion: reduce)': { duration: 0 },
    },
};

const SliderImage: React.FC<SliderImageProps> = (props: SliderImageProps): React.ReactElement => {
    const { imageSources } = props;
    const plugins = useMemo(
        () => [
            Fade({
                breakpoints: {
                    '(prefers-reduced-motion: reduce)': { active: false },
                },
            }),
            Autoplay({
                delay: 10000,
                playOnInit: false,
                stopOnFocusIn: false,
                stopOnInteraction: true,
                stopOnMouseEnter: false,
                breakpoints: {
                    [REDUCED_MOTION_QUERY]: { active: false },
                },
            }),
        ],
        []
    );
    const [emblaRef, emblaApi] = useEmblaCarousel(EMBLA_OPTIONS, plugins);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [isAutoplayPlaying, setIsAutoplayPlaying] = useState(false);
    const [prefersReducedMotion, setPrefersReducedMotion] = useState(getPrefersReducedMotion);
    const [autoplayEnabled, setAutoplayEnabled] = useState(() => !getPrefersReducedMotion());
    const heroRef = useRef<HTMLDivElement>(null);
    const autoplayRef = useRef<ReturnType<typeof Autoplay> | null>(null);
    const autoplayEnabledRef = useRef(autoplayEnabled);
    const prefersReducedMotionRef = useRef(prefersReducedMotion);
    const pointerOverRef = useRef(false);
    const focusWithinRef = useRef(false);

    const resumeAutoplay = useCallback((): void => {
        if (autoplayEnabledRef.current && !prefersReducedMotionRef.current && !pointerOverRef.current && !focusWithinRef.current) {
            const autoplay = autoplayRef.current;
            autoplay?.play();
            setIsAutoplayPlaying(autoplay?.isPlaying() ?? false);
        }
    }, []);

    useEffect(() => {
        if (!emblaApi) return;

        const autoplay = emblaApi.plugins().autoplay;
        const hero = heroRef.current;
        const updateSelectedIndex = (): void => setSelectedIndex(emblaApi.selectedScrollSnap());
        const updateAutoplayState = (): void => setIsAutoplayPlaying(autoplay.isPlaying());
        const stopAfterDrag = (): void => {
            autoplayEnabledRef.current = false;
            setAutoplayEnabled(false);
            autoplay.stop();
            setIsAutoplayPlaying(false);
        };
        const stopWhilePointerIsOver = (): void => {
            pointerOverRef.current = true;
            autoplay.stop();
            setIsAutoplayPlaying(false);
        };
        const resumeAfterPointerLeaves = (): void => {
            pointerOverRef.current = false;
            resumeAutoplay();
        };

        autoplayRef.current = autoplay;
        updateSelectedIndex();
        updateAutoplayState();
        emblaApi.on('select', updateSelectedIndex);
        emblaApi.on('reInit', updateSelectedIndex);
        emblaApi.on('autoplay:play', updateAutoplayState);
        emblaApi.on('autoplay:stop', updateAutoplayState);
        emblaApi.on('pointerDown', stopAfterDrag);
        hero?.addEventListener('mouseenter', stopWhilePointerIsOver);
        hero?.addEventListener('mouseleave', resumeAfterPointerLeaves);

        if (autoplayEnabledRef.current && !prefersReducedMotionRef.current) {
            autoplay.play();
            updateAutoplayState();
        }

        return () => {
            emblaApi.off('select', updateSelectedIndex);
            emblaApi.off('reInit', updateSelectedIndex);
            emblaApi.off('autoplay:play', updateAutoplayState);
            emblaApi.off('autoplay:stop', updateAutoplayState);
            emblaApi.off('pointerDown', stopAfterDrag);
            hero?.removeEventListener('mouseenter', stopWhilePointerIsOver);
            hero?.removeEventListener('mouseleave', resumeAfterPointerLeaves);
            autoplayRef.current = null;
        };
    }, [emblaApi, resumeAutoplay]);

    useEffect(() => {
        const mediaQuery = window.matchMedia?.(REDUCED_MOTION_QUERY);
        if (!mediaQuery) return;

        const updateMotionPreference = (): void => {
            prefersReducedMotionRef.current = mediaQuery.matches;
            setPrefersReducedMotion(mediaQuery.matches);
            if (!mediaQuery.matches) return;

            autoplayEnabledRef.current = false;
            setAutoplayEnabled(false);
            autoplayRef.current?.stop();
            setIsAutoplayPlaying(false);
        };

        mediaQuery.addEventListener('change', updateMotionPreference);
        return () => mediaQuery.removeEventListener('change', updateMotionPreference);
    }, []);

    const toggleAutoplay = (): void => {
        if (prefersReducedMotionRef.current) return;

        const nextEnabled = !autoplayEnabledRef.current;
        autoplayEnabledRef.current = nextEnabled;
        setAutoplayEnabled(nextEnabled);
        const autoplay = autoplayRef.current;
        if (nextEnabled) autoplay?.play();
        else autoplay?.stop();
        setIsAutoplayPlaying(autoplay?.isPlaying() ?? false);
    };

    const pauseForFocus = (): void => {
        focusWithinRef.current = true;
        autoplayRef.current?.stop();
        setIsAutoplayPlaying(false);
    };

    const resumeAfterFocusLeaves = (event: React.FocusEvent<HTMLButtonElement>): void => {
        const controls = event.currentTarget.parentElement;
        if (event.relatedTarget instanceof Node && controls?.contains(event.relatedTarget)) return;
        focusWithinRef.current = false;
        resumeAutoplay();
    };

    if (!imageSources.length) {
        return <div className="hero-slider h-[20rem] md:h-[32rem] skeleton flex w-full items-center justify-center opacity-60"></div>;
    }

    return (
        <div className="hero-slider" data-cy="hero-slider" role="region" aria-label="Featured titles" aria-roledescription="carousel" ref={heroRef}>
            {imageSources.length > 1 && (
                <div className="hero-slider__controls" role="group" aria-label="Featured titles controls">
                    <button
                        type="button"
                        className="hero-slider__control"
                        aria-label="Previous featured title"
                        aria-controls="hero-slider-viewport"
                        data-cy="hero-prev"
                        onFocus={pauseForFocus}
                        onBlur={resumeAfterFocusLeaves}
                        onClick={() => emblaApi?.scrollPrev()}
                    >
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <path d="m15 18-6-6 6-6" />
                        </svg>
                    </button>
                    <button
                        type="button"
                        className="hero-slider__control hero-slider__autoplay"
                        aria-label={
                            prefersReducedMotion
                                ? 'Play featured titles (disabled by reduced motion preference)'
                                : autoplayEnabled
                                  ? 'Pause featured titles'
                                  : 'Play featured titles'
                        }
                        aria-describedby={prefersReducedMotion ? 'hero-reduced-motion-note' : undefined}
                        data-cy="hero-autoplay"
                        disabled={prefersReducedMotion}
                        onFocus={pauseForFocus}
                        onBlur={resumeAfterFocusLeaves}
                        onClick={toggleAutoplay}
                    >
                        {autoplayEnabled ? 'Pause' : 'Play'}
                    </button>
                    {prefersReducedMotion && (
                        <span id="hero-reduced-motion-note" className="sr-only">
                            Disabled because reduced motion is enabled.
                        </span>
                    )}
                    <button
                        type="button"
                        className="hero-slider__control"
                        aria-label="Next featured title"
                        aria-controls="hero-slider-viewport"
                        data-cy="hero-next"
                        onFocus={pauseForFocus}
                        onBlur={resumeAfterFocusLeaves}
                        onClick={() => emblaApi?.scrollNext()}
                    >
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <path d="m9 18 6-6-6-6" />
                        </svg>
                    </button>
                </div>
            )}
            <div id="hero-slider-viewport" className="hero-slider__viewport h-[20rem] md:h-[32rem]" ref={emblaRef}>
                <div className="hero-slider__container" data-cy="hero-track" aria-live={isAutoplayPlaying ? 'off' : 'polite'}>
                    {imageSources.map((item, key) => (
                        <div
                            className="hero-slider__slide"
                            data-cy="hero-slide"
                            key={`image_item_${key}`}
                            role="group"
                            aria-roledescription="slide"
                            aria-label={`${key + 1} of ${imageSources.length}`}
                            aria-hidden={key !== selectedIndex}
                        >
                            <img src={item.source} alt="" aria-hidden="true" data-cy="hero-image" loading={key === 0 ? 'eager' : 'lazy'} />
                            <div className="hero-caption">
                                <p className="hero-caption__title" data-cy="hero-title">
                                    {item.title}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default SliderImage;
