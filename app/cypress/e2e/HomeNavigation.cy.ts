import 'cypress-wait-until';

// COMMENT: Just an example on how to do a e2e test within the client-side app...

describe('Home view page navigation', () => {
    it('should visit home page', () => {
        cy.visit(Cypress.expose('APP_HOME_URL'));

        cy.get('.hero-slider').should(($hero) => {
            const { left, right, width } = $hero[0].getBoundingClientRect();
            const pageDocument = $hero[0].ownerDocument;

            expect(width).to.be.closeTo(pageDocument.documentElement.clientWidth, 1);
            expect(left).to.be.closeTo(0, 1);
            expect(right).to.be.closeTo(pageDocument.documentElement.clientWidth, 1);
        });

        cy.get('[data-cy="hero-slide"]')
            .first()
            .within(() => {
                cy.get('[data-cy="hero-title"]')
                    .invoke('text')
                    .then((title) => cy.get('[data-cy="hero-image"]').should('have.attr', 'alt', `${title} backdrop`));
                cy.get('[data-cy="hero-description"]').should('not.exist');
            });

        cy.get('[data-cy="hero-image"]')
            .should('have.length', 40)
            .each(($image, index) => {
                expect($image.attr('src')).to.include('/w1280/');
                expect($image.attr('loading')).to.equal(index === 0 ? 'eager' : 'lazy');
            });
    });

    it('navigates spatially using all arrow keys', () => {
        const urlPattern = Cypress.expose('APP_DETAIL_URL_REGEX_PATTERN');
        const movieItems = '#movies [data-cy="tv-program-rail-item"]';
        const tvItems = '#tv-shows [data-cy="tv-program-rail-item"]';

        cy.visit(Cypress.expose('APP_HOME_URL'));

        cy.get('[data-cy="loading"]').should('not.exist');
        cy.get('[data-cy="skeleton"]').should('not.exist');
        cy.get('#top-picks').should('be.visible').and('contain.text', 'Top Picks');
        cy.get('[data-cy="main_container"]').should('be.visible');
        cy.get('[data-cy="tv-program-rail-item"]').should('be.visible');

        cy.get('[data-testid="btn_home"]').focus();
        cy.press('ArrowRight');
        cy.focused().should('have.attr', 'data-testid', 'btn_browse');
        cy.press('ArrowRight');
        cy.focused().should('have.attr', 'data-testid', 'btn_my_list');
        cy.press('ArrowRight');
        cy.focused().should('have.attr', 'data-testid', 'btn_movies');
        cy.press('ArrowRight');
        cy.focused().should('have.attr', 'data-testid', 'btn_tv_shows');
        cy.press('ArrowRight');
        cy.focused().should('have.attr', 'data-testid', 'btn_search');
        cy.press('ArrowDown');
        cy.focused().then(($focused) => {
            if ($focused.is('[data-cy="rail-prev"], [data-cy="rail-next"]')) cy.press('ArrowDown');
        });
        cy.focused().should('have.attr', 'data-cy', 'tv-program-rail-item');

        cy.get(`${movieItems}:first-of-type`)
            .invoke('attr', 'aria-label')
            .then((firstMovieLabel) => {
                cy.get('[data-testid="btn_movies"]').click();
                cy.focused().should('have.attr', 'aria-label', firstMovieLabel);
            });

        cy.get(`${tvItems}:first-of-type`)
            .invoke('attr', 'aria-label')
            .then((firstTVLabel) => {
                cy.get('[data-testid="btn_tv_shows"]').click();
                cy.focused().should('have.attr', 'aria-label', firstTVLabel);
            });

        cy.get(`${movieItems}:nth-of-type(2)`)
            .invoke('attr', 'aria-label')
            .then((secondMovieLabel) => {
                cy.get(`${movieItems}:first-of-type`).focus();
                cy.press('ArrowRight');
                cy.focused().should('have.attr', 'aria-label', secondMovieLabel);
            });

        cy.get(movieItems).then(($movieCards) => {
            const movieLabels = $movieCards.toArray().map((card) => card.getAttribute('aria-label'));

            cy.get(tvItems).then(($tvCards) => {
                const tvLabels = $tvCards.toArray().map((card) => card.getAttribute('aria-label'));

                cy.get(`${movieItems}:first-of-type`).focus();
                cy.press('ArrowDown');
                cy.focused().should(($focused) => {
                    expect(tvLabels).to.include($focused.attr('aria-label'));
                });
                cy.press('ArrowUp');
                cy.focused().should(($focused) => {
                    expect(movieLabels).to.include($focused.attr('aria-label'));
                });
                cy.press('ArrowLeft');
                cy.focused().should(($focused) => {
                    expect(movieLabels).to.include($focused.attr('aria-label'));
                });
                cy.focused().click();
                cy.url().should('match', new RegExp(urlPattern));
            });
        });
    });

    it('loops focus within a poster rail', () => {
        const movieItems = '[data-element="tv-program-rail"]:first-of-type [data-cy="tv-program-rail-item"]';

        cy.visit(Cypress.expose('APP_HOME_URL'));
        cy.get('[data-cy="skeleton"]').should('not.exist');
        cy.get(`${movieItems}:first-of-type`)
            .invoke('attr', 'aria-label')
            .then((firstMovieLabel) => {
                cy.get(`${movieItems}:last-of-type`)
                    .invoke('attr', 'aria-label')
                    .then((lastMovieLabel) => {
                        cy.get(`${movieItems}:last-of-type`).focus();
                        cy.press('ArrowRight');
                        cy.focused().should(($card) => {
                            expect($card).to.have.attr('aria-label', firstMovieLabel);
                            const card = $card[0];
                            const viewport = card.closest('.program-rail__viewport') as HTMLElement;
                            const poster = card.querySelector('img') as HTMLImageElement;
                            const cardRect = card.getBoundingClientRect();
                            const viewportRect = viewport.getBoundingClientRect();
                            const visibleWidth = Math.min(cardRect.right, viewportRect.right) - Math.max(cardRect.left, viewportRect.left);
                            expect(visibleWidth / cardRect.width).to.be.greaterThan(0.5);
                            expect(window.getComputedStyle(card).outlineStyle).to.equal('none');
                            expect(window.getComputedStyle(poster).filter).to.include('brightness');
                        });
                        cy.press('ArrowLeft');
                        cy.focused().should('have.attr', 'aria-label', lastMovieLabel);
                    });
            });
    });

    it('shows carousel controls and uses them to move through poster rails', () => {
        cy.viewport(320, 640);
        cy.visit(Cypress.expose('APP_HOME_URL'));
        cy.get('[data-cy="skeleton"]').should('not.exist');

        cy.get('#movies [data-cy="rail-prev"]').should('be.visible').and('have.attr', 'aria-label', 'Previous Trending movies');
        cy.get('#movies [data-cy="rail-next"]').should('be.visible').and('have.attr', 'aria-label', 'Next Trending movies');

        const expectLeadingPoster = (index: number): void => {
            cy.get('#movies-viewport').should(($viewport) => {
                const viewport = $viewport[0].getBoundingClientRect();
                const poster = $viewport.find('[data-cy="tv-program-rail-item"]').eq(index)[0];
                expect(poster, `poster ${index + 1}`).to.exist;
                const { left, right } = poster.getBoundingClientRect();
                // The leading poster covers this point even when the loop exposes a sliver of its neighbor.
                const leadingPoint = viewport.left + viewport.width / 4;
                expect(left, `poster ${index + 1} starts before the leading point`).to.be.lessThan(leadingPoint);
                expect(right, `poster ${index + 1} ends after the leading point`).to.be.greaterThan(leadingPoint);
            });
        };

        expectLeadingPoster(0);
        cy.get('#movies [data-cy="rail-next"]').click();
        expectLeadingPoster(1);
        cy.get('#movies [data-cy="rail-prev"]').click();
        expectLeadingPoster(0);

        cy.document().should((document) => {
            const { clientWidth, scrollWidth } = document.documentElement;
            expect(scrollWidth, 'page width').to.equal(clientWidth);
        });

        // Simulate the space used by a classic scrollbar on browsers with overlay scrollbars.
        cy.get('main').invoke('css', 'width', 'calc(100% - 15px)');
        cy.get('main').should(($main) => {
            const content = $main[0].getBoundingClientRect();
            const hero = $main.find('[data-cy="hero-slider"]')[0].getBoundingClientRect();
            expect(hero.right, 'hero right edge with reserved scrollbar space').to.be.closeTo(content.right, 1);
        });
    });
});
