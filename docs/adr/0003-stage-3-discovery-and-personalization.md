# ADR 0003: Stage 3 discovery, title details, and personalization

**Status:** Accepted
**Date:** 2026-11-29
**Accepted:** 2026-11-29

## Context

Stage 2 is complete and merged. At the time this ADR was proposed, Stage 3 was intended to improve catalog discovery and title details without adding accounts or a database. The app then had a Home page with movie and TV trending rails, a separate `/search` page, and basic detail pages; the server did not yet have Browse categories, regional availability endpoints, credits models, or local personalization.

The maintainer wants to define the product layout and data contracts before implementing features, then deliver one reviewed, self-contained scope at a time. These decisions are a roadmap, not authorization to start every scope.

## Decision

### Navigation and search

- Keep Home and add Browse and My List as product destinations. Search is a global header action, not a navigation destination.
- The header search expands to an input. Opening or typing does not change the URL or call the API. Submit a non-empty, trimmed query to `/search?query=…`.
- Keep `/search?query=…` as the query-specific results view so direct links, refresh, and browser history work. A submitted search with no matches uses a persistent, accessible empty state; reserve popovers for optional suggestions if typeahead is added later.
- Show loading and request failure distinctly from an empty result. Do not request results for each keystroke in the first version.

### Browse taxonomy

Browse has one category selection at a time. Load that category on demand rather than fetching every category on initial page load. For categories containing both media types, keep Movies and TV Shows distinguishable.

| Category | Content and source |
|---|---|
| **What's Popular** | Separate movie and TV lists from TMDB `/3/movie/popular` and `/3/tv/popular`. |
| **Streaming** | Movies and TV available in the selected region through subscription, free, or ad-supported offers (`flatrate`, `free`, `ads`). Use TMDB Discover with `watch_region` and monetization filters; display JustWatch attribution with availability results. |
| **On TV** | TV shows airing during the next seven days, from `/3/tv/on_the_air`; pass a timezone where supported. |
| **For Rent** | Movies and TV available to rent in the selected region (`rent`), through TMDB Discover; display JustWatch attribution with availability results. |
| **In Theatres** | Movies currently in theatres for the selected region, from `/3/movie/now_playing`. |
| **Upcoming** | Upcoming movie releases remain distinct from movies already in theatres. |
| **Trending** | Separate from general popularity. Keep movie and TV trends with a **Today / This Week** time-window control, using the existing trending endpoints. |

The manual country selection is populated from TMDB's supported country list and stored locally on the device. `In Theatres`, `Streaming`, and `For Rent` must make the selected region visible. The Browse implementation includes its API routes, query validation, caching, shared response types, pagination, UI, and tests in one scope.

The app API exposes Browse through `GET /api/browse` with `category`, `mediaType`, and `page` query parameters. Region is required for regional availability categories; `timeWindow` is required for Trending; `timezone` is used by On TV. The response includes `page`, `totalPages`, `totalResults`, and normalized results. `GET /api/browse/countries` supplies the manual selector.

### Title details

- Preserve the cinematic detail hero and use a clearly labeled score such as `8.7 / 10`, not an unlabeled percentage.
- **Movies:** show the director (`department = Directing`, `job = Director`) and a small number of top-billed cast members in TMDB billing order.
- **TV:** show up to four series creators and four people from the most relevant aggregate cast. Do not imply that a series has one director; direction varies by episode or season.
- Limit the detail-page cast to four people so credits cannot dominate the page height.
- Feature the season containing `next_episode_to_air` as **Current season**. If there is no next episode, use the season from `last_episode_to_air` as **Latest season** instead. Do not call a completed series' season current. Keep specials out of the current/latest regular-season selection.
- Keep season selection poster-led: show the selected season card and a revealable list on desktop, and a poster-preview picker on narrow screens. When expanded on desktop, keep at least five season entries visible and make the remainder vertically scrollable; keep the selector sticky below the site header while scrolling the ratings section. Selecting a season updates its episode ratings and watch-provider availability.
- Use one shared, accessible pagination control for Browse and episode ratings. Browse shows the current page; episode ratings show the visible episode range and remain paginated in groups of 12, without nested scrolling.
- Give the episode score grid generous row and column spacing without reducing its responsive column count.
- Show provider logos and names for the selected region and season, with TMDB's regional link where available. Do not imply the link always opens directly in the streaming service.
- Keep the rating grid's score, missing-vote, missing-data, upcoming, loading, and error states distinct and in English. Never communicate rating bands by color alone.

### Local preferences, My List, and Top Picks

- No account or server-side profile is introduced. Preferences are local to the browser/device and do not sync across devices.
- Store the manual region, selected genre IDs, and selected provider IDs as `region`, `genreIds`, and `providerIds` under `tv-app.preferences` in localStorage. Store My List under `tv-app.watchlist` as `{ type: "movie" | "tv-show", id: number }[]`; validate entries when reading and ignore malformed records.
- Browse preference controls share one searchable multi-select chip component for genres and streaming services. Keep selected matches visible and limit the initial unselected choices to eight so large provider lists are not dumped into the page; lay the groups side by side on wide screens and stack them on narrow screens.
- My List supports both movies and TV shows, distinguished by media type and TMDB ID. It represents intent to watch, not watch history.
- Use the list and selected genres/providers as positive signals for a **Top Picks** rail of current or upcoming TV shows; exclude titles already in My List.
- Provide a useful general-catalog fallback when preferences are empty. Do not claim cross-device personalization.

### Visual and accessibility direction

Retain the app's existing dark cinematic style and inherited sans-serif type; add no font dependency. Use a restrained palette based on existing styles: background `#08080D`, surface `#151720`, divider `#363949`, primary text `#F7F5FB`, secondary text `#C0BDCE`, and accent `#F7A8D4`. Existing rating-band colors remain semantic and secondary.

The Home featured-title carousel stays compact (20rem on narrow screens, 32rem on wider screens), provides visible previous/next and rotation controls, pauses on focus or hover, and exposes only its active slide to assistive technology. Keep its controls clear of the nearby catalog rails, and respect reduced-motion preferences.

Use imagery as the main visual anchor, with a clear hierarchy from title to section heading to card title to metadata. In the detail view, organize the hero and score first, then credits and regional availability, followed by the current/latest season and episode grid. On small screens, keep provider and season controls usable without horizontal page overflow. My List is a poster grid; Top Picks is a catalog rail with a short explanation of its local preference basis.

Interactive elements remain native links, buttons, and form controls. The TV App brand mark links to Home in addition to the explicit Home navigation item. Loading feedback pairs a visible message with an announced status; decorative skeletons reserve content space and remain hidden from assistive technology. Provide visible focus, a logical keyboard/remote focus order, adequately sized targets, descriptive names for provider logos, persistent empty/error states, and reduced-motion support. Rating text and status labels remain understandable without color.

## Evidence and open verification

- TMDB's current v3 documentation describes the Browse sources above: `/3/movie/popular`, `/3/tv/popular`, `/3/tv/on_the_air`, `/3/movie/now_playing`, `/3/discover/movie`, `/3/discover/tv`, and `/3/trending/{movie|tv}/{day|week}`. Discover supports `watch_region`, `with_watch_providers`, and monetization types `flatrate`, `free`, `ads`, `rent`, and `buy`.
- TMDB provides upcoming movies at `/3/movie/upcoming` and supported country names/codes at `/3/configuration/countries`.
- TMDB's watch-provider data is powered by JustWatch and requires visible JustWatch attribution wherever the availability data is shown: [movie providers](https://developer.themoviedb.org/reference/movie-watch-providers), [TV providers](https://developer.themoviedb.org/reference/tv-series-watch-providers).
- TMDB documents season-specific TV watch providers at `/3/tv/{series_id}/season/{season_number}/watch/providers`, with results by country, provider names/logos, and a TMDB link. The selected season and region therefore determine the provider display.
- TMDB documents movie credits at `/3/movie/{movie_id}/credits`, aggregate series credits at `/3/tv/{series_id}/aggregate_credits`, and TV series creators in `/3/tv/{series_id}`. Detail endpoints support `append_to_response`; validate appended data before mapping it into shared types.
- The app currently requests `/tv/{id}/season/{seasonNumber}` for episode ratings, maps `vote_average` only when `vote_count > 0`, and has an integration test for this route and mapping: [TMDB TV service](../../server/src/apis/tmdb/services/tvshow.services.ts), [integration test](../../server/__tests__/integration/tvshow.e2e.spec.ts), [rating-grid E2E](../../app/cypress/e2e/EpisodeRatings.cy.ts).
- **Episode-rating source is not yet empirically confirmed against TMDB's website.** Official season-details and individual-episode documentation both list `vote_average` and `vote_count`; their example payloads for the same Game of Thrones episode differ (8.1/396 versus 7.8/286), likely because the examples were captured at different times. This is not evidence that either endpoint is wrong. On 2026-12-01, TMDB's S1E1 page JSON-LD reported 8.2/10 with 549 votes (the page displays 82%), while the deployed app's season-details-backed endpoint returned 8.17/10; these scores agree at one-decimal precision. The deployed app response does not include vote counts, and direct requests to both TMDB endpoints returned 401 because no API token is configured locally. Before changing the rating source, compare both authenticated API responses with the page at the same time, record their vote counts and timestamp, and add a regression for confirmed behavior.

References: [TMDB API v3 OpenAPI](https://developer.themoviedb.org/openapi/tmdb-api.json), [country list](https://developer.themoviedb.org/reference/configuration-countries), [movie upcoming](https://developer.themoviedb.org/reference/movie-upcoming-list), [movie watch providers](https://developer.themoviedb.org/reference/movie-watch-providers), [TV season details](https://developer.themoviedb.org/reference/tv-season-details), [TV episode details](https://developer.themoviedb.org/reference/tv-episode-details), [append to response](https://developer.themoviedb.org/docs/append-to-response).

## Implementation status

The roadmap below has been implemented as independent, reviewed changes from the latest `origin/main`, rather than stacked task branches. Merge commits on `main` provide the implementation evidence.

| Scope | Status and evidence |
|---|---|
| `feat/global-search` — expandable header search and query results | Complete — [PR #37](https://github.com/christianjtr/tv-app/pull/37), merged as `4146514`. |
| `feat/browse-catalog` — Browse taxonomy, regional category filters, and pagination | Complete — [PR #38](https://github.com/christianjtr/tv-app/pull/38), merged as `802286c`. |
| `feat/title-details` — credits, season organization, provider display, and episode ratings | Complete — [PR #39](https://github.com/christianjtr/tv-app/pull/39), merged as `fd53c2a`. Rating-source parity with TMDB's live page remains an open verification item above. |
| `feat/local-personalization` — local preferences, My List, and Top Picks | Complete — [PR #41](https://github.com/christianjtr/tv-app/pull/41), merged as `deef2a9`. |
| Browse preference controls | Complete — [PR #43](https://github.com/christianjtr/tv-app/pull/43), merged as `a81e75c`. |
| Home and poster-rail carousel accessibility/layout | Complete — [PR #42](https://github.com/christianjtr/tv-app/pull/42) and [PR #44](https://github.com/christianjtr/tv-app/pull/44), merged as `08134ca` and `a2863c2`. |
| Same-origin Swagger URL and grouped Search results | Complete — [PR #46](https://github.com/christianjtr/tv-app/pull/46), merged as `9c12c71`; [PR #47](https://github.com/christianjtr/tv-app/pull/47), merged as `0e35aa1`. |
| JustWatch availability-change notice | Complete — [PR #48](https://github.com/christianjtr/tv-app/pull/48), merged as `b2f9b64`. |
| Episode-rating pagination and poster-led sticky season selection | Complete — [PR #50](https://github.com/christianjtr/tv-app/pull/50), merged as `a91859c`; [PR #51](https://github.com/christianjtr/tv-app/pull/51), merged as `b96862e`. |

The review gate in [ADR 0001](0001-sequential-modernization.md) remains in force for future work; this completed list is implementation history, not blanket authorization for new scopes.

## Consequences

Browse and detail features make more than one provider request, but on-demand loading, the existing process cache, and regional selection avoid loading every category for every visit. Local personalization is deliberately limited to one browser/device. Episode ratings remain an explicit verification gate rather than an assumed endpoint decision.
