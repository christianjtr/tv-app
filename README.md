# TV App

Discover movies and TV shows through a responsive catalog powered by TMDB.

[Open the live demo](https://christianjtr.github.io/tv-app/)

## Explore

- **Home** — a featured-title carousel, locally informed Top Picks, and trending movie and TV rails.
- **Browse** — popular, streaming, On TV, rental, theatrical, upcoming, and trending catalogs. Filter by region and media type, then tune Top Picks with searchable genre and streaming-service preferences.
- **Search** — search movies and TV shows from the global header. Results have shareable URLs and work with browser history.
- **Title details** — movie directors and cast; TV creators and cast; season selection, episode ratings, and regional watch availability.
- **My List** — save movies and TV shows to a list stored on this device.

Preferences and My List stay in the current browser. There are no accounts or cross-device sync. The interface supports keyboard navigation and reduced-motion preferences.

## Screenshots

Home, Search, My List, and Mobile Home were captured from the [live demo](https://christianjtr.github.io/tv-app/) on December 1, 2026. Browse and title details were refreshed from the live demo on December 2, 2026. Catalog titles and availability can change.

<table>
  <tr>
    <td><strong>Home</strong><br><img src="samples/current/home.jpeg" alt="Home page with featured-title carousel, Top Picks, and trending rails"></td>
    <td><strong>Browse</strong><br><img src="samples/current/browse.jpeg" alt="Browse page with Streaming selected, United Kingdom availability, JustWatch notice, and movie results"></td>
  </tr>
  <tr>
    <td><strong>Global search</strong><br><img src="samples/current/search.jpeg" alt="Search results for Dune across movies and TV shows"></td>
    <td><strong>My List</strong><br><img src="samples/current/my-list.jpeg" alt="My List with a saved TV show"></td>
  </tr>
</table>

<details>
  <summary>Title details and mobile Home</summary>
  <p><strong>Title details:</strong> credits, season-specific watch availability, and episode ratings.</p>
  <img src="samples/current/detail.jpeg" alt="Game of Thrones detail page with four cast credits, poster-led season selection, JustWatch offer notice, and episode ratings">
  <p><strong>Mobile Home:</strong> the featured carousel and catalog rails at a narrow viewport.</p>
  <img src="samples/current/home-mobile.jpeg" alt="Mobile Home page with featured-title carousel and Top Picks">
</details>

## Before the product improvements

At the project baseline in [`8265cfd`](https://github.com/christianjtr/tv-app/tree/8265cfd), the project README described the app mainly as movie and TV trending rails. These earlier Home and detail captures show that visual direction; they are historical illustrations, not pixel-perfect screenshots of that commit:

| Earlier Home | Earlier title details |
| --- | --- |
| ![Earlier Home interface](samples/home.png) | ![Earlier title-details interface](samples/detail.png) |

## Project documentation

- [Technical, development, and deployment guide](docs/technical-and-deployment.md) — setup, configuration, API, tests, containers, and CI/CD.
- [Product decisions and implementation status](docs/adr/0003-stage-3-discovery-and-personalization.md)
- [Development and review workflow](docs/adr/0001-sequential-modernization.md)

This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming availability data is powered by JustWatch.
