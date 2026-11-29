describe('Local personalization', () => {
    it('keeps movie and TV titles in the same local list and lets users remove them', () => {
        cy.viewport(390, 844);
        const home = Cypress.expose('APP_HOME_URL');

        cy.visit(`${home}/movies/550`);
        cy.get('[data-testid="btn_back"]').should('not.exist');
        cy.get('[data-cy="detail-watchlist"]').should('have.attr', 'aria-pressed', 'false').click();
        cy.get('[data-cy="detail-watchlist"]').should('contain.text', 'Remove from My List').and('have.attr', 'aria-pressed', 'true');

        cy.visit(`${home}/tv-shows/1399`);
        cy.get('[data-testid="btn_back"]').should('not.exist');
        cy.get('[data-cy="detail-watchlist"]').should('have.attr', 'aria-pressed', 'false').click();
        cy.get('[data-cy="detail-watchlist"]').should('have.attr', 'aria-pressed', 'true');
        cy.get('[data-testid="btn_my_list"]').click();
        cy.location('pathname').should('eq', '/tv-app/my-list');
        cy.contains('.my-list__note', 'Saved on this device only').should('be.visible');
        cy.get('.my-list__grid [data-cy="tv-program-rail-item"]').should('have.length', 2);
        cy.document().should((document) => {
            expect(document.documentElement.scrollWidth, 'My List width').to.be.at.most(document.documentElement.clientWidth);
        });
        cy.contains('.my-list__remove', 'Remove Fight Club from My List').click();
        cy.get('.my-list__grid [data-cy="tv-program-rail-item"]').should('have.length', 1);
        cy.contains('.my-list__remove', 'Remove Game of Thrones from My List').click();
        cy.contains('[role="status"]', 'Your list is empty').should('be.visible');
    });

    it('explains general Top Picks and excludes titles already in My List', () => {
        const home = Cypress.expose('APP_HOME_URL');
        cy.intercept('GET', '**/api/browse/top-picks*').as('topPicks');
        cy.visit(home, {
            onBeforeLoad(window) {
                window.localStorage.setItem('tv-app.preferences', '{}');
                window.localStorage.setItem('tv-app.watchlist', JSON.stringify([{ type: 'tv-show', id: 103768 }]));
            },
        });

        cy.wait('@topPicks');
        cy.contains('#top-picks .program-rail__description', 'general selection of current and upcoming shows').should('be.visible');
        cy.get('#top-picks [data-cy="tv-program-rail-item"]').should('have.length.greaterThan', 0);
        cy.get('#top-picks [aria-label="View Sweet Tooth details"]').should('not.exist');
    });

    it('explains when Top Picks use saved genre and provider preferences', () => {
        const home = Cypress.expose('APP_HOME_URL');
        cy.intercept('GET', '**/api/browse/top-picks*').as('topPicks');
        cy.visit(home, {
            onBeforeLoad(window) {
                window.localStorage.setItem('tv-app.preferences', JSON.stringify({ region: 'US', genreIds: [18], providerIds: [8] }));
            },
        });

        cy.wait('@topPicks');
        cy.contains('#top-picks .program-rail__description', 'genres and streaming services saved on this device').should('be.visible');
    });
});
