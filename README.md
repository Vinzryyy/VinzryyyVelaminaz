# VinzryyySaga

A photo archive for idol events: 833 photos from 20 JKT48, KLP48, AKB48 and Quadlips events, with a page for every event and every member.

**Live site:** https://vinzryyy-velaminaz.vercel.app

## Why it exists

Event photos usually end up scattered across social media posts, compressed and hard to find again. This site keeps them in one place, where a visitor can:

- browse by event, by group, or by member ("oshi")
- open any photo full size, zoom in, and share a link to that exact photo
- get a proper preview when a link is posted on X, WhatsApp, Discord or LINE

## The interesting problems

**Hundreds of photos on a phone connection.** The originals average 321 KB. The build makes four smaller copies of each one, and the page picks the right size through `srcset`. The 480px copy used for thumbnails averages 18 KB. Copies are cached by content, so a rebuild only processes new photos.
→ [`scripts/generate-image-variants.ts`](scripts/generate-image-variants.ts), [`src/lib/imageVariants.ts`](src/lib/imageVariants.ts)

**Link previews from a single-page app.** Preview bots don't run JavaScript, so every shared link used to show the home page. After the build, a script writes an HTML file for each page with its own title, description and 1200 × 630 image.
→ [`scripts/generate-share-pages.ts`](scripts/generate-share-pages.ts)

**Publishing without a backend.** The site has no server or database. An in-browser admin panel edits events and photos, then commits them to this repository through the GitHub API. A whole upload goes into one commit, so it triggers one deploy.
→ [`src/lib/ghUpload.ts`](src/lib/ghUpload.ts)

**Japanese fonts without the megabytes.** The build collects the Japanese characters the site actually uses and requests only those from Google Fonts.
→ [`vite.config.ts`](vite.config.ts)

## Built with

React 19, TypeScript, Vite, Tailwind CSS 4, React Router 7 and sharp. Tested with Vitest and Testing Library. Hosted on Vercel.

## Run it locally

Needs Node 20.19 or newer.

```bash
npm install
npm run dev       # development server
npm test          # unit and component tests
npm run lint
npm run build     # full production build, including image copies and link previews
```

The first build is slow because it makes the smaller copies of every photo. Later builds reuse them.

## Where things are

| Path | What it holds |
| --- | --- |
| `src/content/events.ts` | Every event and photo |
| `src/content/heroPhotos.ts` | The hand-picked photos on the home page hero |
| `src/content/todaysFrames.ts` | The hand-picked photos “Today’s frame” rotates through |
| `src/content/page.ts` | Home page text |
| `src/pages`, `src/components` | The interface |
| `src/lib` | Logic without UI: members, image sizes, publishing |
| `scripts` | Build steps: image copies, link previews, RSS, sitemap |
| `public/gallery` | The original photos |

## Known limits

- The admin login only hides the panel. It runs in the browser, so it is not real security. Publishing needs a GitHub token, which is kept in the browser's local storage and never committed.
- Photos live in the Git repository, which makes cloning slow. Object storage would be the next step if the archive keeps growing.

## Photos

Photos © Vinzryyy. Please ask before reusing them: [@VinzryyySaga](https://instagram.com/VinzryyySaga) on Instagram.
