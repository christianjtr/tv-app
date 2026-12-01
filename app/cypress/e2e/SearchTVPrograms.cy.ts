import { stringify } from 'qs';

// COMMENT: Just an example on how to do a e2e test within the client-side app...

describe('Global search', () => {
    const query = '__SOME__TV__PROGRAM__';

    const stubSearchResults = (): void => {
        cy.intercept('GET', '**/api/movies/search*', { body: { page: 1, results: [] } });
        cy.intercept('GET', '**/api/tv-shows/search*', (request) => {
            const results =
                request.query.query === '__NO_MATCH__'
                    ? []
                    : [
                          {
                              id: 1399,
                              name: 'Game of Thrones',
                              description: '',
                              firstAirDate: '2011-04-17',
                              rating: 8.5,
                              images: {
                                  original: '',
                                  w185: 'https://example.org/game-of-thrones.jpg',
                                  w300: 'https://example.org/game-of-thrones.jpg',
                                  w500: 'https://example.org/game-of-thrones.jpg',
                              },
                          },
                      ];
            request.reply({ body: { page: 1, results } });
        });
    };

    beforeEach(() => {
        cy.intercept('GET', '**/api/movies/trending*', { body: { page: 1, results: [] } });
        cy.intercept('GET', '**/api/tv-shows/trending*', { body: { page: 1, results: [] } });
    });

    it('opens from the header, searches, and keeps results tied to the query URL', () => {
        cy.visit(Cypress.expose('APP_HOME_URL'));
        cy.get('[data-testid="btn_search"]').click().should('have.attr', 'aria-expanded', 'true');
        cy.get('[data-cy="search_input"]').should('be.focused').type(`${query}{enter}`);
        cy.location('pathname').should('eq', '/tv-app/search');
        cy.location('search').should('eq', `?query=${query}`);
        cy.get('[data-cy="tv-program-rail-item"]').should('have.length', 1).and('contain.text', 'Game of Thrones');
    });

    it('closes with Escape and returns focus to the search control', () => {
        cy.visit(Cypress.expose('APP_HOME_URL'));
        cy.get('[data-testid="btn_search"]').click();
        cy.get('[data-cy="search_input"]').should('be.focused').type('{esc}');
        cy.get('[data-testid="btn_search"]').should('have.attr', 'aria-expanded', 'false').and('be.focused');
        cy.get('[data-cy="search_input"]').should('not.be.visible');

        cy.get('[data-testid="btn_search"]').click();
        cy.get('[data-cy="search_input"]').type('draft');
        cy.get('[aria-label="Close search"]').click();
        cy.get('[data-testid="btn_search"]').should('have.attr', 'aria-expanded', 'false').and('be.focused');
        cy.get('[data-cy="search_input"]').should('not.be.visible');
    });

    it('can visit the search results route without a query', () => {
        cy.visit(Cypress.expose('APP_SEARCH_URL'));
        cy.get('h1').should('contain.text', 'Search results');
        cy.get('[role="status"]').should('contain.text', 'Open search in the header');
    });

    it('groups movie and TV show results separately', () => {
        cy.intercept('GET', '**/api/movies/search*', {
            body: {
                page: 1,
                results: [{ id: 550, title: 'Fight Club', images: { w185: 'https://example.org/fight-club.jpg' } }],
            },
        });
        cy.intercept('GET', '**/api/tv-shows/search*', {
            body: {
                page: 1,
                results: [{ id: 1399, name: 'Game of Thrones', images: { w185: 'https://example.org/game-of-thrones.jpg' } }],
            },
        });

        cy.visit(`${Cypress.expose('APP_SEARCH_URL')}?query=shared`);

        cy.get('[data-cy="search-results-group"]').should('have.length', 2);
        cy.get('[data-cy="search-results-group"]')
            .eq(0)
            .within(() => {
                cy.get('h2').should('have.text', 'Movies');
                cy.get('.search-results__group-count').should('have.text', '1 title');
                cy.get('[data-cy="tv-program-rail-item"]').should('contain.text', 'Fight Club');
            });
        cy.get('[data-cy="search-results-group"]')
            .eq(1)
            .within(() => {
                cy.get('h2').should('have.text', 'TV Shows');
                cy.get('.search-results__group-count').should('have.text', '1 title');
                cy.get('[data-cy="tv-program-rail-item"]').should('contain.text', 'Game of Thrones');
            });
        cy.get('.search-results__count').should('have.text', '2 titles');

        cy.get('[data-cy="search-results-group"]').eq(0).find('[data-cy="tv-program-rail-item"]').click();
        cy.location('pathname').should('eq', '/tv-app/movies/550');
        cy.go('back');
        cy.get('[data-cy="search-results-group"]').eq(1).find('[data-cy="tv-program-rail-item"]').click();
        cy.location('pathname').should('eq', '/tv-app/tv-shows/1399');
    });

    it('restores a deep link redirected by GitHub Pages', () => {
        const appHomeURL = Cypress.expose('APP_HOME_URL');
        const route = `/search?query=${query}`;
        stubSearchResults();

        cy.visit(`${appHomeURL}/?__spa_route=${encodeURIComponent(route)}`);

        cy.location('pathname').should('eq', '/tv-app/search');
        cy.location('search').should('eq', `?query=${query}`);
        cy.get('[data-testid="btn_search"]').should('have.attr', 'aria-expanded', 'true');
        cy.get('[data-cy="search_input"]').should('have.value', query);
        cy.document().should((document) => {
            expect(document.activeElement).not.to.equal(document.getElementById('global-search-input'));
        });
        cy.get('[data-cy="tv-program-rail-item"]').should('have.length', 1).and('contain.text', 'Game of Thrones');
    });

    it('shows an error when a search request fails', () => {
        cy.visit(`${Cypress.expose('APP_SEARCH_URL')}?query=__API_ERROR__`);

        cy.get('[role="alert"]').should('contain.text', 'Some search results could not be loaded');
        cy.get('[data-cy="tv-program-rail-item"]').should('not.exist');
    });

    it('shows an error when a detail request fails', () => {
        cy.visit(`${Cypress.expose('APP_HOME_URL')}/tv-shows/999999`);

        cy.get('[role="alert"]').should('contain.text', 'Could not load this title');
    });

    it('renders a TV show correctly when its episode and season counts are zero', () => {
        cy.visit(`${Cypress.expose('APP_HOME_URL')}/tv-shows/999998`);

        cy.contains('0 seasons').should('be.visible');
        cy.contains('0 episodes').should('be.visible');
        cy.get('#imdb_link').should('not.exist');
        cy.contains('undefined min.').should('not.exist');
    });

    it('should search a tv program correctly and navigate to program detail', () => {
        const urlPattern = Cypress.expose('APP_DETAIL_URL_REGEX_PATTERN');
        stubSearchResults();

        cy.visit(Cypress.expose('APP_HOME_URL'));
        cy.get('[data-testid="btn_search"]').click();
        cy.get('[data-cy="search_input"]').type(`${query}{enter}`);
        cy.get('[data-cy="tv-program-rail-item"]').should('have.length', 1);
        cy.get('[data-cy="search_input"]').focus();
        cy.press('ArrowDown');
        cy.focused().should('have.attr', 'data-cy', 'tv-program-rail-item');
        cy.get('[data-cy="tv-program-rail-item"]')
            .first()
            .click()
            .then(() => {
                cy.url().should('match', new RegExp(urlPattern));
            });
        cy.get('h1').should('contain.text', 'Game of Thrones');
        cy.get('.detail-poster').should(($poster) => {
            expect($poster.attr('src')).to.include('/w500/');
            expect($poster[0].getBoundingClientRect().width).to.be.greaterThan(310);
            expect(getComputedStyle($poster[0]).filter).to.not.equal('none');
        });
        cy.go('back');
        cy.location('pathname').should('eq', '/tv-app/search');
        cy.get('[data-cy="search_input"]').should('have.value', query);
        cy.get('[data-cy="tv-program-rail-item"]').should('contain.text', 'Game of Thrones');
    });

    it('follows search query changes from browser history and rejects unmatched queries', () => {
        stubSearchResults();

        cy.visit(Cypress.expose('APP_HOME_URL'));
        cy.get('[data-testid="btn_search"]').click();
        cy.get('[data-cy="search_input"]').type(`${query}{enter}`);
        cy.get('[data-cy="tv-program-rail-item"]').should('have.length', 1).and('contain.text', 'Game of Thrones');

        cy.get('[data-cy="search_input"]').clear().type('__NO_MATCH__{enter}');
        cy.get('[role="status"]').should('contain.text', 'No matches found');

        cy.go('back');
        cy.url().should('include', stringify({ query }));
        cy.get('[data-cy="tv-program-rail-item"]').should('have.length', 1).and('contain.text', 'Game of Thrones');
    });
});
