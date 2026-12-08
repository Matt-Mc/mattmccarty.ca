# mattmccarty.ca

Personal landing page for Matt McCarty — security engineering + AI.

Plain HTML, CSS and JavaScript. No build step and no dependencies (fonts load from Google Fonts).

```
public/index.html     page content
public/styles.css     layout and type
public/starfield.js   the animated sky: drifting stars, red gas, space patterns, black-hole cursor
public/assets/        favicon, tool and company icons, résumé PDF
vercel.json           tells Vercel to serve public/ as-is (no build step)
```

## Run locally

Any static server works, e.g.

```
npx serve public
# or
cd public && python3 -m http.server 8000
```

## Deploy

Serve the `public/` folder from any static host (GitHub Pages, Netlify, Vercel, Cloudflare Pages, S3).

- **GitHub Pages:** deploy the `public/` folder (e.g. with a Pages workflow).
- **Vercel:** `vercel.json` already sets this up — no build, output directory `public`.
- **Netlify / Cloudflare Pages:** no build command, publish directory `public`.

If you add this to an existing framework project (Vite, Next.js, Astro…), put `index.html`'s body markup in your page component, import `styles.css`, copy `assets/` into the public folder, and load `starfield.js` after the page renders. It finds its elements by id: `root`, `sky`, `hero`, `main`, `title`, `tagline`, `bio`, `setup`, `experience`, `contact`, `footer`.

## Editing

- Text, links and experience: `index.html`.
- Colours: the variables at the top of `styles.css`. The animation's accent colours are the `ACCENTS` list in `starfield.js`.
- Black hole: `FULL` in `starfield.js` sets how much mass triggers the page-swallowing sequence (higher = takes longer).
