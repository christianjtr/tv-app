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

        cy.contains('[role="group"][aria-label="Media type"] button', 'TV Shows').click();
        cy.wait('@browsePage');
        cy.location('search').should('include', 'mediaType=tv-show');
        cy.location('search').should('include', 'page=1');
        cy.get('[data-cy="browse-grid"] [data-cy="tv-program-rail-item"]').first().should('have.attr', 'aria-label').and('include', 'Sweet Tooth');
    });

    it('requires and remembers a manually selected region for availability categories', () => {
        cy.intercept('GET', '**/api/browse/countries').as('countries');
        cy.intercept('GET', '**/api/browse?*').as('browsePage');
        cy.visit(`${browseURL}?category=streaming&mediaType=movie`);

        cy.wait('@countries');
        cy.contains('[role="status"]', 'Choose a country to see availability').should('be.visible');
        cy.get('[data-cy="browse-region"]').should('be.enabled').select('US');
        cy.wait('@browsePage');
        cy.get('[data-cy="browse-grid"] [data-cy="tv-program-rail-item"]').should('have.length.greaterThan', 0);
        cy.contains('Availability data by').should('contain.text', 'JustWatch');

        cy.get('[data-cy="browse-category-for-rent"]').click();
        cy.wait('@browsePage');
        cy.get('[data-cy="browse-region"]').should('have.value', 'US');
        cy.get('[data-cy="browse-grid"] [data-cy="tv-program-rail-item"]').should('have.length.greaterThan', 0);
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
