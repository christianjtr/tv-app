import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useSearchQueryParams } from '@hooks/useSearchQueryParams';
import './Header.css';

const Header: React.FC = (): React.ReactElement => {
    const { pathname } = useLocation();
    const { query, setQueryParams } = useSearchQueryParams();
    const searchButtonRef = useRef<HTMLButtonElement | null>(null);
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const [isSearchOpen, setIsSearchOpen] = useState(pathname === '/search');
    const [searchValue, setSearchValue] = useState(query);

    useEffect(() => {
        setSearchValue(query);
        setIsSearchOpen(pathname === '/search');
    }, [pathname, query]);

    const focusFirstRailItem = (railId: string): void => {
        requestAnimationFrame(() => document.getElementById(railId)?.querySelector<HTMLElement>('[data-element="tv-program-rail-item"]')?.focus());
    };

    const openSearch = (): void => {
        setIsSearchOpen(true);
        requestAnimationFrame(() => searchInputRef.current?.focus());
    };

    const closeSearch = (): void => {
        setIsSearchOpen(false);
        if (pathname !== '/search') setSearchValue('');
        requestAnimationFrame(() => searchButtonRef.current?.focus());
    };

    const submitSearch = (): void => {
        const criteria = searchValue.trim();
        if (!criteria || (pathname === '/search' && query === criteria)) return;

        setQueryParams('/search', { query: criteria });
    };

    const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
        event.preventDefault();
        submitSearch();
    };

    const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
        if (event.key === 'Escape') {
            event.preventDefault();
            closeSearch();
            return;
        }

        if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
            event.preventDefault();
            submitSearch();
            return;
        }

        if (event.key === 'ArrowDown') {
            const firstResult = document.querySelector<HTMLElement>('[data-element="tv-program-rail-item"]');
            if (firstResult) {
                event.preventDefault();
                firstResult.focus();
            }
        }
    };

    return (
        <header className={`site-header${isSearchOpen ? ' site-header--search-open' : ''}`}>
            <div className="site-header__inner">
                <NavLink to="/" end className="site-brand" aria-label="TV app home" data-cy="site-brand-home">
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <rect x="3" y="7" width="18" height="13" rx="2" />
                        <path d="m8 3 4 4 4-4" />
                    </svg>
                    <span>TV app</span>
                </NavLink>
                <nav className="site-navigation" aria-label="Main navigation">
                    <NavLink id="btn_home" data-testid="btn_home" to="/" end className="site-navigation__link">
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" />
                        </svg>
                        <span>Home</span>
                    </NavLink>
                    <NavLink id="btn_browse" data-testid="btn_browse" to="/browse" className="site-navigation__link">
                        Browse
                    </NavLink>
                    <NavLink id="btn_my_list" data-testid="btn_my_list" to="/my-list" className="site-navigation__link">
                        My List
                    </NavLink>
                    {pathname === '/' && (
                        <>
                            <button
                                type="button"
                                className="site-navigation__link site-navigation__section-link"
                                data-testid="btn_movies"
                                onClick={() => focusFirstRailItem('movies')}
                            >
                                Movies
                            </button>
                            <button
                                type="button"
                                className="site-navigation__link site-navigation__section-link"
                                data-testid="btn_tv_shows"
                                onClick={() => focusFirstRailItem('tv-shows')}
                            >
                                TV Shows
                            </button>
                        </>
                    )}
                    <div className="site-search-control">
                        <button
                            id="btn_search"
                            data-testid="btn_search"
                            ref={searchButtonRef}
                            type="button"
                            aria-label={isSearchOpen ? 'Focus search input' : 'Open search'}
                            aria-expanded={isSearchOpen}
                            aria-controls="global-search-form"
                            onClick={() => (isSearchOpen ? searchInputRef.current?.focus() : openSearch())}
                            className="site-navigation__link site-search__trigger"
                        >
                            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                <circle cx="10.8" cy="10.8" r="6.8" />
                                <path d="m16 16 5 5" />
                            </svg>
                            {!isSearchOpen && <span>Search</span>}
                        </button>
                        <form
                            id="global-search-form"
                            className="site-search"
                            role="search"
                            aria-label="Search movies and TV shows"
                            hidden={!isSearchOpen}
                            onSubmit={handleSearchSubmit}
                        >
                            <label className="sr-only" htmlFor="global-search-input">
                                Search movies and TV shows
                            </label>
                            <input
                                id="global-search-input"
                                ref={searchInputRef}
                                name="search_input"
                                type="text"
                                placeholder="Search by title"
                                maxLength={200}
                                value={searchValue}
                                onChange={(event) => setSearchValue(event.currentTarget.value)}
                                onKeyDown={handleSearchKeyDown}
                                autoComplete="off"
                                required
                                data-cy="search_input"
                            />
                            <button type="button" className="site-search__close" aria-label="Close search" onClick={closeSearch}>
                                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                    <path d="m6 6 12 12M18 6 6 18" />
                                </svg>
                            </button>
                        </form>
                    </div>
                </nav>
            </div>
        </header>
    );
};

export default Header;
