describe('Episode ratings', () => {
    it('selects seasons to show larger episode ratings without nested scrolling', () => {
        cy.viewport(390, 844);
        cy.intercept('GET', '**/api/tv-shows/1399/seasons/*/episode-ratings').as('seasonRatings');
        cy.intercept('GET', '**/api/tv-shows/1399/seasons/*/watch-providers*').as('seasonProviders');
        cy.intercept('GET', '**/api/tv-shows/1399/seasons/3/watch-providers*', {
            statusCode: 502,
            body: { error: { message: 'Catalog provider unavailable' } },
        }).as('seasonProviderError');
        cy.visit(`${Cypress.expose('APP_HOME_URL')}/tv-shows/1399`, {
            onBeforeLoad(window) {
                window.localStorage.setItem('tv-app.preferences', JSON.stringify({ region: 'US' }));
            },
        });

        cy.get('.episode-ratings__layout').should('be.visible');
        cy.get('.detail-score').should('contain.text', '/ 10');
        cy.get('[data-cy="detail-credits"]')
            .should('contain.text', 'David Benioff')
            .and('contain.text', 'Kit Harington')
            .and('not.contain.text', 'Director');
        cy.get('.detail-cast').should(($cast) => {
            expect($cast.find('li')).to.have.length.at.most(4);
        });
        cy.get('.detail-credits > p').should(($creators) => {
            expect($creators.text().replace('Created by', '').split(',')).to.have.length.at.most(4);
        });
        const seasonSelect = '.episode-ratings__season-select';
        cy.get(seasonSelect).should('be.visible').and('have.value', '8');
        cy.get(`${seasonSelect} option`).should('have.length', 8);
        cy.get('.episode-ratings__seasons').should('have.css', 'position', 'sticky');
        cy.get('#episode-ratings-title').should(($heading) => {
            const appWindow = $heading[0].ownerDocument.defaultView!;
            expect(appWindow.getComputedStyle($heading[0]).fontFamily).to.equal(
                appWindow.getComputedStyle($heading[0].ownerDocument.querySelector('.detail-title') as HTMLElement).fontFamily
            );
            expect(appWindow.getComputedStyle($heading[0]).color).to.equal('rgb(247, 168, 212)');
        });
        cy.contains('.episode-ratings__featured-season', 'Latest season').should('be.visible');
        cy.contains('.episode-ratings__heading p', 'original air dates').should('be.visible');
        cy.get('.episode-ratings__seasons').should(($seasons) => {
            expect(getComputedStyle($seasons[0]).borderTopWidth).to.equal('0px');
            expect(getComputedStyle($seasons[0]).backgroundColor).to.equal('rgb(8, 8, 13)');
        });
        cy.get('.episode-ratings__comparison').should(($comparison) => {
            expect(getComputedStyle($comparison[0]).borderTopWidth).to.equal('0px');
            expect(getComputedStyle($comparison[0]).backgroundColor).to.equal('rgba(0, 0, 0, 0)');
        });
        cy.wait('@seasonRatings');
        cy.wait('@seasonProviders');
        cy.contains('.episode-ratings__comparison-heading h3', 'Season 8').should('be.visible');
        cy.contains('.season-providers__group', 'Stream Eight').should('be.visible');
        cy.contains('.season-providers__attribution', 'JustWatch').should('contain.text', 'Offers can change');
        cy.get('.season-providers__tmdb-link').should('have.attr', 'href').and('include', 'themoviedb.org');
        cy.get('.episode-ratings__episode').should('have.length', 6);

        cy.get(seasonSelect).select('1');
        cy.wait('@seasonRatings');
        cy.wait('@seasonProviders');
        cy.contains('.episode-ratings__comparison-heading h3', 'Season 1').should('be.visible');
        cy.contains('.season-providers__group', 'Stream One').should('be.visible');
        cy.contains('.episode-ratings__comparison-heading p', 'TMDB community scores').should('be.visible');
        cy.get('.episode-ratings__episode').should('have.length', 12);
        cy.get('.episode-ratings__grid').should(($grid) => {
            expect(getComputedStyle($grid[0]).rowGap).to.equal('24px');
            expect(getComputedStyle($grid[0]).columnGap).to.equal('16px');
        });
        cy.get('.episode-ratings__episode').first().should('contain.text', 'Winter Is Coming').and('contain.text', '9.1');
        cy.get('.episode-ratings__episode time').first().should('have.attr', 'datetime', '2011-04-17');
        cy.get('.episode-ratings__score')
            .first()
            .should(($score) => {
                expect(Number.parseFloat(getComputedStyle($score[0]).fontSize)).to.be.greaterThan(24);
                expect(getComputedStyle($score[0]).backgroundColor).to.equal('rgba(172, 229, 183, 0.15)');
                expect(getComputedStyle($score[0]).color).to.equal('rgb(172, 229, 183)');
            });
        cy.get('.episode-ratings__episode-score').then(($scores) => {
            const rows = new Map<number, number[]>();
            $scores.toArray().forEach((score) => {
                const card = score.closest('.episode-ratings__episode') as HTMLElement;
                const rowTop = Math.round(card.getBoundingClientRect().top);
                const positions = rows.get(rowTop) ?? [];
                positions.push(score.getBoundingClientRect().top);
                rows.set(rowTop, positions);
            });
            for (const positions of rows.values()) {
                if (positions.length < 2) continue;
                expect(Math.max(...positions) - Math.min(...positions)).to.be.lessThan(1);
            }
        });

        cy.get(seasonSelect).select('2');
        cy.wait('@seasonRatings');
        cy.get(`${seasonSelect} selectedcontent img`)
            .should('be.visible')
            .and('have.attr', 'src')
            .and('include', '/w185/9xfNkPwDOqyeUvfNhs1XlWA0esP.jpg');
        cy.get(`${seasonSelect} option`).eq(1).find('img').should('have.attr', 'src').and('include', '/w185/9xfNkPwDOqyeUvfNhs1XlWA0esP.jpg');
        cy.contains('.episode-ratings__comparison-heading h3', 'Season 2').should('be.visible');
        cy.get('.episode-ratings__episode').should('have.length', 10);
        cy.get('.episode-ratings__episode').eq(0).should('contain.text', 'The North Remembers').and('contain.text', 'No votes');
        cy.get('.episode-ratings__episode').eq(1).should('contain.text', 'The Night Lands').and('contain.text', 'Upcoming');
        cy.get('.episode-ratings__episode').eq(2).should('contain.text', 'Episode 3').and('contain.text', 'No rating data');
        cy.get('.episode-ratings__episode').eq(9).should('contain.text', 'Valar Morghulis').and('contain.text', '8.4');
        cy.get('.episode-ratings__grid').should(($grid) => {
            expect($grid[0].scrollHeight).to.equal($grid[0].clientHeight);
            expect($grid[0].scrollWidth).to.equal($grid[0].clientWidth);
        });

        cy.get(seasonSelect).select('3');
        cy.wait('@seasonRatings');
        cy.wait('@seasonProviderError');
        cy.contains('[role="alert"]', 'Season 3 could not be loaded').should('be.visible');
        cy.contains('.season-providers [role="alert"]', 'Season availability could not be loaded').should('be.visible');
        cy.get('.episode-ratings__episode').should('have.length', 10).and('contain.text', 'Unavailable');

        cy.get(seasonSelect).select('4');
        cy.wait('@seasonRatings');
        cy.wait('@seasonProviders');
        cy.get('.episode-ratings__grid').should('be.visible');
        cy.get('.episode-ratings__episode').should('have.length', 10).and('contain.text', 'No votes').and('contain.text', 'No rating data');
        cy.get('@seasonRatings.all').should('have.length', 5);
        cy.document()
            .its('documentElement')
            .should((documentElement) => {
                expect(documentElement.scrollWidth, 'document width').to.be.at.most(documentElement.clientWidth);
                const hero = documentElement.querySelector('.detail-container__wrapper')!;
                const { left, right } = hero.getBoundingClientRect();
                expect(left, 'hero left edge').to.be.closeTo(0, 1);
                expect(right, 'hero right edge').to.be.closeTo(documentElement.clientWidth, 1);
            });
        // Simulate the narrower content area of a classic scrollbar on overlay-scrollbar systems.
        cy.get('main').invoke('css', 'width', 'calc(100% - 15px)');
        cy.get('main').should(($main) => {
            const main = $main[0];
            const hero = main.querySelector('.detail-container__wrapper')!;
            expect(hero.getBoundingClientRect().right, 'hero edge with reserved space').to.be.closeTo(main.getBoundingClientRect().right, 1);
        });
        cy.get('main').invoke('css', 'width', '');

        cy.viewport(1280, 900);
        cy.get(seasonSelect).should('not.be.visible');
        cy.get('.episode-ratings__season-list').should('be.visible');
        cy.get('.episode-ratings__seasons').should('have.css', 'position', 'sticky');
        cy.get('.episode-ratings__grid').should(($grid) => {
            expect(getComputedStyle($grid[0]).rowGap).to.equal('32px');
            expect(getComputedStyle($grid[0]).columnGap).to.equal('40px');
        });
        cy.get('.episode-ratings__more-seasons').should('contain.text', 'View more seasons').and('have.attr', 'aria-expanded', 'false').click();
        cy.get('.episode-ratings__more-seasons').should('have.attr', 'aria-expanded', 'true');
        cy.get('.episode-ratings__season-list .season-card').should('have.length', 8);
        cy.get('.episode-ratings__season-list .season-card__poster').first().should('be.visible');
        cy.contains('button.season-card--selectable', 'Season 4').should('have.attr', 'aria-pressed', 'true');
        cy.contains('button.season-card--selectable', 'Season 1').click().should('have.attr', 'aria-pressed', 'true');
        cy.contains('.episode-ratings__comparison-heading h3', 'Season 1').should('be.visible');
        cy.get('.episode-ratings__seasons').then(($seasons) => {
            cy.get('.episode-ratings__comparison').then(($grid) => {
                expect($seasons[0].getBoundingClientRect().right).to.be.lessThan($grid[0].getBoundingClientRect().left);
            });
        });
        cy.get('.episode-ratings__grid').should('be.visible');
    });

    it('paginates long seasons without nested scrolling and resets when changing seasons', () => {
        cy.viewport(390, 844);
        cy.intercept('GET', '**/api/tv-shows/1399/seasons/8/episode-ratings', {
            body: Array.from({ length: 27 }, (_, index) => ({
                episodeNumber: index + 1,
                name: `Long Season Episode ${index + 1}`,
                airDate: null,
                rating: 7.5,
            })),
        }).as('longSeasonRatings');
        cy.intercept('GET', '**/api/tv-shows/1399/seasons/1/episode-ratings').as('seasonOneRatings');
        cy.visit(`${Cypress.expose('APP_HOME_URL')}/tv-shows/1399`);

        cy.wait('@longSeasonRatings');
        cy.get('.episode-ratings__episode').should('have.length', 12).first().should('contain.text', 'Long Season Episode 1');
        cy.get('[data-cy="episode-ratings-pagination"]')
            .should('contain.text', '1–12 of 27 episodes')
            .and(($pagination) => {
                const nav = $pagination[0];
                expect(getComputedStyle(nav).marginTop).to.equal('32px');
                expect(getComputedStyle(nav.querySelector('button')!).borderRadius).to.equal('999px');
                expect(nav.querySelector('span')?.getAttribute('aria-live')).to.equal('polite');
            })
            .within(() => {
                cy.contains('button', 'Previous').should('be.disabled');
                cy.contains('button', 'Next').click();
            });
        cy.get('.episode-ratings__episode').should('have.length', 12).first().should('contain.text', 'Long Season Episode 13');
        cy.get('[data-cy="episode-ratings-pagination"]')
            .should('contain.text', '13–24 of 27 episodes')
            .within(() => {
                cy.contains('button', 'Previous').should('be.enabled');
                cy.contains('button', 'Next').click();
            });
        cy.get('.episode-ratings__episode').should('have.length', 3).first().should('contain.text', 'Long Season Episode 25');
        cy.get('[data-cy="episode-ratings-pagination"]')
            .should('contain.text', '25–27 of 27 episodes')
            .within(() => cy.contains('button', 'Next').should('be.disabled'));
        cy.get('.episode-ratings__grid').should(($grid) => {
            expect($grid[0].scrollHeight).to.equal($grid[0].clientHeight);
        });

        cy.get('.episode-ratings__season-select').select('1');
        cy.wait('@seasonOneRatings');
        cy.get('.episode-ratings__episode').first().should('contain.text', 'Winter Is Coming');
        cy.get('[data-cy="episode-ratings-pagination"]').should('not.exist');
        cy.get('.episode-ratings__season-select').select('8');
        cy.wait('@longSeasonRatings');
        cy.get('[data-cy="episode-ratings-pagination"]').should('contain.text', '1–12 of 27 episodes');
    });

    it('keeps five seasons visible while the rest of a long selector scrolls', () => {
        cy.viewport(1280, 720);
        cy.intercept('GET', '**/api/tv-shows/1399', (request) => {
            request.continue((response) => {
                const template = response.body.seasons.find((season: { seasonNumber: number }) => season.seasonNumber > 0);
                expect(template).to.exist;
                response.body.seasons = Array.from({ length: 16 }, (_, index) => ({
                    ...template,
                    id: 10000 + index,
                    name: `Season ${index + 1}`,
                    seasonNumber: index + 1,
                }));
                response.body.numberOfSeasons = 16;
                response.body.featuredSeasonNumber = 8;
            });
        }).as('longSeasonShow');
        cy.intercept('GET', '**/api/tv-shows/1399/seasons/*/episode-ratings', { body: [] }).as('seasonRatings');
        cy.intercept('GET', '**/api/tv-shows/1399/seasons/*/watch-providers*', {
            body: {
                region: 'US',
                link: null,
                providers: { streaming: [], free: [], ads: [], rent: [], buy: [] },
            },
        });
        cy.visit(`${Cypress.expose('APP_HOME_URL')}/tv-shows/1399`, {
            onBeforeLoad(window) {
                window.localStorage.setItem('tv-app.preferences', JSON.stringify({ region: 'US' }));
            },
        });

        cy.wait('@longSeasonShow');
        cy.wait('@seasonRatings');
        cy.get('.episode-ratings__more-seasons').click();
        cy.get('.episode-ratings__seasons').scrollIntoView();
        cy.get('.episode-ratings__season-list').should(($list) => {
            const list = $list[0];
            const listRect = list.getBoundingClientRect();
            const visibleCards = Array.from(list.querySelectorAll('.season-card')).filter((card) => {
                const rect = card.getBoundingClientRect();
                return rect.top >= listRect.top && rect.bottom <= listRect.bottom;
            });

            expect(getComputedStyle(list).overflowY).to.equal('auto');
            expect(list.scrollHeight).to.be.greaterThan(list.clientHeight);
            expect(visibleCards.length).to.be.at.least(5);
        });

        cy.get('.episode-ratings__season-list').scrollTo('bottom');
        cy.contains('button.season-card--selectable', 'Season 16').should('be.visible').click();
        cy.contains('.episode-ratings__comparison-heading h3', 'Season 16').should('be.visible');
    });

    it('does not offer an episode grid for movies or series without seasons', () => {
        cy.visit(`${Cypress.expose('APP_HOME_URL')}/movies/550`);
        cy.get('h1').should('not.be.empty');
        cy.get('[data-testid="btn_back"]').should('not.exist');
        cy.get('.detail-score').should('contain.text', '/ 10');
        cy.get('[data-cy="detail-credits"]')
            .should('contain.text', 'David Fincher')
            .and('contain.text', 'Edward Norton')
            .and('not.contain.text', 'Created by');
        cy.get('.episode-ratings').should('not.exist');

        cy.visit(`${Cypress.expose('APP_HOME_URL')}/tv-shows/1399`);
        cy.get('[data-testid="btn_back"]').should('not.exist');
        cy.contains('.season-providers', 'Choose a region in').should('be.visible');

        cy.visit(`${Cypress.expose('APP_HOME_URL')}/tv-shows/999998`);
        cy.contains('0 seasons').should('be.visible');
        cy.get('.episode-ratings').should('not.exist');
    });

    it('disables poster hover motion when reduced motion is requested', () => {
        cy.visit(`${Cypress.expose('APP_HOME_URL')}/tv-shows/1399`);
        cy.get('.detail-poster').should('be.visible');
        cy.then(() =>
            Cypress.automation('remote:debugger:protocol', {
                command: 'Emulation.setEmulatedMedia',
                params: { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] },
            })
        );
        cy.window().should((appWindow) => {
            expect(appWindow.matchMedia('(prefers-reduced-motion: reduce)').matches).to.equal(true);
        });
        cy.get('.detail-poster').then(($poster) => {
            const { x, y, width, height } = $poster[0].getBoundingClientRect();
            return Cypress.automation('remote:debugger:protocol', {
                command: 'Input.dispatchMouseEvent',
                params: { type: 'mouseMoved', x: x + width / 2, y: y + height / 2 },
            });
        });
        cy.get('.detail-poster').should(($poster) => {
            expect(getComputedStyle($poster[0]).transform).to.equal('none');
            expect(getComputedStyle($poster[0]).transitionDuration).to.equal('0s');
        });
        cy.then(() =>
            Cypress.automation('remote:debugger:protocol', {
                command: 'Emulation.setEmulatedMedia',
                params: { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] },
            })
        );
    });
});
