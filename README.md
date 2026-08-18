# Golden Coast

**A fan-made concept series page**, tonally inspired by GMMTV's _Never Let Me Go_. Not affiliated with or endorsed by GMMTV.

## About this project

Golden Coast started as a "what if" — what would a real GMMTV-style production
page actually look like, front to back? Not just a poster and a title, but the
whole thing: a hero, a synopsis, a full cast list, an episode guide, and even a
merch shop, the way an actual studio's show page would be built.

It's a portfolio piece built to show what I can do end to end — layout, theming,
animation, and content — rather than just a single static mockup. The page has
two moods, **Sandy** (warm, daytime) and **Tide** (cool, blue-hour), toggleable
with the button in the top-right corner. Every visual element — the poster, the
cast portraits, the episode thumbnails, even the merch photography — has a
matching pair for both themes, generated to keep a consistent cinematic look
across the whole site.

## Features

- Two full visual themes (Sandy / Tide) with a crossfade toggle, no page reload
- A full-page animated wave background (canvas, vanilla JS) for the Tide theme
- Responsive layout — mobile-first, scales up to desktop
- Cast, episode, and merch sections with themed photography for both moods
- Zero dependencies — plain HTML/CSS/JS, no build step, no framework

## Tech stack

Plain HTML, CSS, and vanilla JavaScript. No frameworks, no bundler — open
`index.html` and it runs.

## Project structure

```
golden-coast/
├── index.html
├── style.css
├── script.js
└── assets/
    ├── posters/
    │   ├── poster-sandy.jpg
    │   └── poster-tide.jpg
    ├── cast/
    │   ├── fah.jpg
    │   ├── khian.jpg
    │   ├── aom.jpg
    │   ├── nual.jpg
    │   ├── prim.jpg
    │   └── tul.jpg
    └── merch/
        ├── coastline-tee.jpg
        ├── postmark-tote.jpg
        ├── hibiscus-pins.jpg
        ├── boathouse-mug.jpg
        ├── goldencoast-cap.jpg
        └── tide-poster-print.jpg
```

## Running it locally

No build step — just open `index.html` in a browser, or use a simple local
server (e.g. the VS Code "Live Server" extension) so the Google Fonts link
and relative paths behave exactly like they will once deployed.

## Notes

- Theme toggle (top-right button) switches between "Sandy" and "Tide" — logic lives in `script.js`.
- The wave animation on the Tide theme is a `<canvas>` drawn full-page in `script.js`; it's intentionally placed as the first element in `.frame` so every section paints above it.
- Both posters are compressed to ~200KB JPEGs so the repo stays light.
