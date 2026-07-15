# Tasteprint Evidence Explorer

Static React demo for a recorded standing-desk recommendation case. The opening replays the user-agent interaction, then hands reviewers into an evidence path covering signals, Tasteprint priors, task constraints, and the recorded Top 5.

## Local development

```bash
npm ci
npm test
npm run dev -- --port 4173
```

Open `http://127.0.0.1:4173/`. Run `npm run test:browser` after installing Chromium once with `npx playwright install chromium`.

## Public case export

`src/data/generated/standing-desk-case.public.json` is the only case input imported by the frontend. Regenerate it locally from the reviewed allow-list with:

```bash
npm run export:public
npm run verify:data
```

The exporter requires the separate source archive and an approved consent record. A clean clone intentionally does not need those private-source files to build the already reviewed public artifact.

## Production

```bash
npm run build
npm run preview -- --port 4173
```

The GitHub Pages workflow tests a clean checkout, runs browser and Lighthouse checks, rebuilds with the repository base path, and deploys `dist/`. GitHub Pages does not honor `_headers`; the CSP and referrer policy therefore also have supported HTML meta equivalents. Hosts that support a `_headers` file receive the additional permissions, framing, and content-type headers.
