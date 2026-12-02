describe('Browse catalog', () => {
    const browseURL = `${Cypress.expose('APP_HOME_URL')}/browse`;

    it('keeps the new navigation usable without horizontal overflow on a narrow screen', () => {
        cy.viewport(320, 640);
        cy.intercept('GET', '**/api/movies/trending*', { body: { page: 1, results: [] } });
        cy.intercept('GET', '**/api/tv-shows/trending*', { body: { page: 1, results: [] } });
        cy.visit(Cypress.expose('APP_HOME_URL'));

        cy.get('[data-testid="btn_browse"]').should('be.visible');
        cy.document().should((document) => {
            expect(document.documentElement.scrollWidth).to.be.at.most(document.documentElement.clientWidth);
        });
        cy.get('[data-testid="btn_search"]').click();
        cy.get('[data-cy="search_input"]').should('be.visible');
        cy.document().should((document) => {
            expect(document.documentElement.scrollWidth).to.be.at.most(document.documentElement.clientWidth);
        });
    });

    it('hints that Browse categories can be scrolled on a narrow screen', () => {
        cy.viewport(320, 640);
        cy.intercept('GET', '**/api/movies/trending*', { body: { page: 1, results: [] } });
        cy.intercept('GET', '**/api/tv-shows/trending*', { body: { page: 1, results: [] } });
        cy.visit(browseURL);

        cy.get('[data-cy="browse-category-hint"]').should('be.visible').and('contain.text', 'Swipe or scroll');
        cy.get('.browse-categories').should(($nav) => {
            expect($nav[0].scrollWidth).to.be.greaterThan($nav[0].clientWidth);
        });
        cy.get('.browse-categories')
            .scrollTo('right')
            .should(($nav) => {
                expect($nav[0].scrollLeft).to.be.greaterThan(0);
            });
    });

    it('lays genre and streaming preference chips side by side on desktop', () => {
        cy.viewport(1280, 800);
        cy.intercept('GET', '**/api/browse/preferences*', {
            body: {
                genres: [{ id: 18, name: 'Drama' }],
                providers: [{ id: 8, name: 'Stream Eight', logo: null }],
            },
        }).as('recommendationOptions');
        cy.visit(browseURL);
        cy.get('.browse-preferences summary').click();
        cy.wait('@recommendationOptions');

        cy.get('[data-cy="browse-preferences-groups"]').should(($container) => {
            const groups = [...$container[0].querySelectorAll('.browse-preferences__group')];
            expect(groups).to.have.length(2);
            const genres = groups[0].getBoundingClientRect();
            const services = groups[1].getBoundingClientRect();
            expect(services.left).to.be.greaterThan(genres.right);
            expect(services.top).to.be.closeTo(genres.top, 1);
        });
    });

    it('pairs the region selector with categories and accents media controls on desktop', () => {
        cy.viewport(1280, 800);
        cy.intercept('GET', '**/api/browse/countries').as('countries');
        cy.intercept('GET', '**/api/browse?*').as('browsePage');
        cy.visit(`${browseURL}?category=trending&mediaType=movie`);

        cy.wait('@countries');
        cy.wait('@browsePage');
        cy.get('[data-cy="browse-category-row"]').should(($row) => {
            const document = $row[0].ownerDocument;
            const row = $row[0].getBoundingClientRect();
            const categories = document.querySelector('.browse-categories')!.getBoundingClientRect();
            const region = document.querySelector('.browse-region')!.getBoundingClientRect();
            expect(categories.left).to.be.closeTo(row.left, 1);
            expect(region.right).to.be.closeTo(row.right, 1);
            expect(categories.top + categories.height / 2).to.be.closeTo(region.top + region.height / 2, 1);
        });
        cy.get('.browse-control-group').should(($groups) => {
            const media = $groups[0].getBoundingClientRect();
            const time = $groups[1].getBoundingClientRect();
            expect($groups).to.have.length(2);
            expect(time.left - media.right).to.be.closeTo(16, 1);
            expect(time.top).to.be.closeTo(media.top, 1);
        });
        cy.get('[aria-label="Media type"] button[aria-pressed="true"]').should(($button) => {
            const background = $button[0].ownerDocument.defaultView?.getComputedStyle($button[0]).backgroundColor;
            expect(background).to.equal('rgb(251, 191, 36)');
        });
        cy.get('[aria-label="Trending time period"] button[aria-pressed="true"]').should(($button) => {
            const color = $button[0].ownerDocument.defaultView?.getComputedStyle($button[0]).color;
            expect(color).to.equal('rgb(23, 22, 30)');
        });
    });

    it('paginates popular titles and switches between movie and TV results', () => {
        cy.intercept('GET', '**/api/movies/trending*', { body: { page: 1, results: [] } });
        cy.intercept('GET', '**/api/tv-shows/trending*', { body: { page: 1, results: [] } });
        cy.intercept('GET', '**/api/browse?*').as('browsePage');
        cy.visit(Cypress.expose('APP_HOME_URL'));
        cy.get('[data-testid="btn_browse"]').click();
        cy.location('pathname').should('eq', '/tv-app/browse');
        cy.wait('@browsePage');

        cy.get('[data-cy="browse-grid"] [data-cy="tv-program-rail-item"]').should('have.length.greaterThan', 0);
        cy.get('[data-cy="browse-next"]').click();
        cy.wait('@browsePage');
        cy.location('search').should('include', 'page=2');
        cy.get('[data-cy="browse-previous"]').should('be.enabled');
        cy.get('[data-cy="browse-pagination"]').should(($pagination) => {
            const nav = $pagination[0];
            expect(getComputedStyle(nav).marginTop).to.equal('32px');
            expect(getComputedStyle(nav.querySelector('button')!).borderRadius).to.equal('999px');
            expect(nav.querySelector('span')?.getAttribute('aria-live')).to.equal('polite');
        });
        cy.get('[data-cy="browse-previous"]').click();
        cy.wait('@browsePage');
        cy.location('search').should('include', 'page=1');

        cy.contains('[role="group"][aria-label="Media type"] button', 'TV Shows').click();
        cy.wait('@browsePage');
        cy.location('search').should('include', 'mediaType=tv-show');
        cy.location('search').should('include', 'page=1');
        cy.get('[data-cy="browse-grid"] [data-cy="tv-program-rail-item"]').first().should('have.attr', 'aria-label').and('include', 'Sweet Tooth');
    });

    it('suggests the browser-locale region and remembers a manual selection', () => {
        cy.viewport(390, 844);
        const preferenceOptions = {
            genres: [
                { id: 18, name: 'Drama' },
                { id: 10765, name: 'Sci-Fi & Fantasy' },
                { id: 28, name: 'Action' },
                { id: 12, name: 'Adventure' },
                { id: 16, name: 'Animation' },
                { id: 35, name: 'Comedy' },
                { id: 80, name: 'Crime' },
                { id: 99, name: 'Documentary' },
                { id: 14, name: 'Fantasy' },
                { id: 36, name: 'History' },
            ],
            providers: [
                'Stream One',
                'Stream Two',
                'Stream Three',
                'Stream Four',
                'Stream Five',
                'Stream Six',
                'Stream Seven',
                'Stream Eight',
                'Stream Nine',
                'Stream Ten',
            ].map((name, index) => ({
                id: index + 1,
                name,
                logo: null,
            })),
        };
        cy.intercept('GET', '**/api/browse/countries').as('countries');
        cy.intercept('GET', '**/api/browse?*').as('browsePage');
        cy.intercept('GET', '**/api/browse/preferences*', { body: preferenceOptions }).as('recommendationOptions');
        cy.visit(`${browseURL}?category=streaming&mediaType=movie`, {
            onBeforeLoad(window) {
                Object.defineProperty(window.navigator, 'language', { configurable: true, value: 'es-CL' });
            },
        });

        cy.wait('@countries');
        cy.get('[data-cy="browse-region"]').should('be.enabled').and('have.value', 'CL');
        cy.wait('@browsePage');
        cy.get('[data-cy="browse-grid"] [data-cy="tv-program-rail-item"]').should('have.length.greaterThan', 0);
        cy.get('.browse-attribution').should('contain.text', 'JustWatch').and('contain.text', 'Offers can change');
        cy.window()
            .its('localStorage')
            .invoke('getItem', 'tv-app.preferences')
            .should((value) => {
                expect(value).not.to.be.null;
                expect(JSON.parse(value as string).region).to.equal('CL');
            });

        cy.get('[data-cy="browse-region"]').select('US');
        cy.wait('@browsePage');
        cy.get('[data-cy="browse-region"]').should('have.value', 'US');
        cy.get('[data-cy="browse-category-for-rent"]').click();
        cy.wait('@browsePage');
        cy.get('[data-cy="browse-region"]').should('have.value', 'US');
        cy.get('[data-cy="browse-grid"] [data-cy="tv-program-rail-item"]').should('have.length.greaterThan', 0);
        cy.get('.browse-attribution').should('contain.text', 'JustWatch').and('contain.text', 'Offers can change');

        cy.get('.browse-preferences summary').click();
        cy.wait('@recommendationOptions');
        cy.get('[data-cy="browse-preferences-groups"]').should(($container) => {
            const groups = [...$container[0].querySelectorAll('.browse-preferences__group')];
            expect(groups).to.have.length(2);
            expect(groups[1].getBoundingClientRect().top).to.be.greaterThan(groups[0].getBoundingClientRect().bottom);
        });
        cy.get('[data-cy="genre-options"] .browse-preferences__option').should('have.length', 8);
        cy.get('[data-cy="genre-results"]').should('contain.text', 'Showing 8 of 10 genres');
        cy.get('[data-cy="provider-options"] .browse-preferences__option').should('have.length', 8);

        cy.get('[data-cy="genre-search"]').type('dRaMa');
        cy.get('[data-cy="genre-options"] .browse-preferences__option').should('have.length', 1);
        cy.contains('.browse-preferences__option', 'Drama').find('input').check();
        cy.get('[data-cy="genre-search"]').clear().type('sci-fi');
        cy.contains('.browse-preferences__option', 'Sci-Fi & Fantasy').find('input').check();
        cy.get('[data-cy="genre-search"]').clear().type('not-a-genre');
        cy.get('[data-cy="genre-results"]').should('contain.text', 'No genres match your search');
        cy.get('[data-cy="genre-options"]').should('not.exist');

        cy.get('[data-cy="provider-search"]').type('Stream Eight');
        cy.contains('.browse-preferences__option', 'Stream Eight').find('input').check();
        cy.get('[data-cy="provider-search"]').clear().type('Stream Nine');
        cy.get('[data-cy="provider-options"] .browse-preferences__option').should('have.length', 1);
        cy.contains('.browse-preferences__option', 'Stream Nine').find('input').check();
        cy.window().should((window) => {
            const preferences = JSON.parse(window.localStorage.getItem('tv-app.preferences') ?? '{}');
            expect(preferences).to.deep.equal({ region: 'US', genreIds: [18, 10765], providerIds: [8, 9] });
        });
        cy.document()
            .its('documentElement')
            .should((documentElement) => {
                expect(documentElement.scrollWidth, 'Browse width').to.be.at.most(documentElement.clientWidth);
            });
    });

    it('uses the airing window for On TV and the separate day/week Trending control', () => {
        cy.intercept('GET', '**/api/browse?*').as('browsePage');
        cy.visit(browseURL);
        cy.wait('@browsePage');

        cy.get('[data-cy="browse-category-on-tv"]').click();
        cy.location('search').should('include', 'category=on-tv').and('include', 'mediaType=tv-show');
        cy.wait('@browsePage');
        cy.get('[data-cy="browse-grid"] [data-cy="tv-program-rail-item"]').should('have.length.greaterThan', 0);

        cy.get('[data-cy="browse-category-trending"]').click();
        cy.get('[role="group"][aria-label="Trending time period"]').contains('This Week').click();
        cy.location('search').should('include', 'timeWindow=week');
        cy.wait('@browsePage');
        cy.get('[data-cy="browse-grid"] [data-cy="tv-program-rail-item"]').should('have.length.greaterThan', 0);

        cy.get('[data-cy="browse-category-upcoming"]').click();
        cy.location('search').should('include', 'category=upcoming').and('include', 'mediaType=movie');
        cy.wait('@browsePage');
        cy.get('[data-cy="browse-grid"] [data-cy="tv-program-rail-item"]').should('have.length.greaterThan', 0);
    });
});
