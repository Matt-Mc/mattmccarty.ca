# mattmccarty.ca

Personal landing page for Matt McCarty — security engineering + AI.

Plain HTML, CSS and JavaScript. No build step and no dependencies (fonts load from Google Fonts).

```
index.html        page content
styles.css        layout and type
starfield.js      the animated sky: drifting stars, red gas, space patterns, black-hole cursor
assets/           favicon, tool and company icons, résumé PDF
```

## Run locally

Any static server works, e.g.

```
npx serve .
# or
python3 -m http.server 8000
```

## Deploy

Upload the folder as-is to any static host (GitHub Pages, Netlify, Vercel, Cloudflare Pages, S3).

- **GitHub Pages:** push to a repo, then Settings → Pages → deploy from the branch root.
- **Vercel / Netlify / Cloudflare Pages:** import the repo, framework preset "Other", no build command, output directory `.`.

If you add this to an existing framework project (Vite, Next.js, Astro…), put `index.html`'s body markup in your page component, import `styles.css`, copy `assets/` into the public folder, and load `starfield.js` after the page renders. It finds its elements by id: `root`, `sky`, `hero`, `main`, `title`, `tagline`, `bio`, `setup`, `experience`, `contact`, `footer`.

## Editing

- Text, links and experience: `index.html`.
- Colours: the variables at the top of `styles.css`. The animation's accent colours are the `ACCENTS` list in `starfield.js`.
- Black hole: `FULL` in `starfield.js` sets how much mass triggers the page-swallowing sequence (higher = takes longer).
- The LinkedIn links currently point to linkedin.com — swap in your profile URL.
