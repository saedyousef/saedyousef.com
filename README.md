# SaedYousef.com Portfolio

This repository contains Saed Yousef's personal portfolio site. It is a static site built with Vite, TypeScript and SCSS, without a framework: a dark, minimal page with a terminal that visitors can type in, and a GitHub contribution calendar that a snake eats.

## Local Development

Install dependencies:

```bash
npm ci
```

Start the Vite dev server:

```bash
npm run dev
```

Open `http://localhost:8096`.

Preview the production build locally:

```bash
npm run build
npm run preview
```

Open `http://localhost:8096`.

## Quality Checks

```bash
npm run lint
npm test
npm run typecheck
npm run build
```

## Structure

```
index.html          the page; src/main.ts fills it
src/
  main.ts           entry point
  page.ts           renders the sections
  types.ts          shapes of the data
  llms.ts           writes llms.txt, the page as plain text for AI assistants
  data/             all content, as JSON
  terminal/         the shell: commands, animations and a few secrets
  snake/            the contribution calendar, the snake's route, the game and its sounds
  utils/            DOM helpers and the code highlighter
  styles/           SCSS, one partial per part of the page
public/             copied to the build as it is: CNAME, favicon, badges and old versions
tests/              Vitest, one file per topic
scripts/            GitHub activity refresh and version snapshots
```

## Content

All content lives in `src/data` and becomes part of the build. [`src/data/README.md`](src/data/README.md) describes every file and field; in short:

- `profile.json`: name, title, intro, the text `whoami` and `about` print, and contact URLs
- `site.json`: domain and contact links
- `experiences.json`: roles; wrap a result in `**` to make it stand out
- `recommendations.json`: quotes from LinkedIn recommendations, kept word for word; the first one shows larger. The section opens with the `references` command, or directly at `/#references`
- `education.json`: education, printed by `whoami`
- `skills.json`: grouped skills and technologies
- `projects.json`: projects with links and an optional code sample (`php`, `yaml`, `http` or `json`)
- `github_activities.json`: contribution calendar; every deployment refreshes it

The current root site is v2. The v1 static snapshot is preserved in `public/v1/` and should not be edited.

## Deployment

The `Pages` workflow runs on pushes to `main`, manual dispatch, and every four hours. It uses the Node.js version in `.nvmrc`, refreshes GitHub activity data in the workflow workspace, runs checks, builds with Vite, verifies `dist/CNAME`, and publishes `dist` to the `gh-pages` branch.

The custom domain is `saedyousef.com`.

The root URL, `https://saedyousef.com`, always serves the latest build.

## Versioned Snapshots

Historical releases are stored as complete static snapshots in version folders such as `public/v1`, `public/v2`, and `public/v3`. The deployed site exposes them as `https://saedyousef.com/v1/`, `https://saedyousef.com/v2/`, and so on.

To create a new version from GitHub Actions:

1. Open the `Pages` workflow in GitHub Actions.
2. Choose `Run workflow` from the `main` branch.
3. Enter the next version folder name, for example `v2`, in the `version` input.
4. Run the workflow.

The workflow builds the current site, copies the generated `dist` output into the requested version folder, commits that folder back to the repository, and deploys the latest root site plus all committed version folders to `gh-pages`.

Version folders are intended to be immutable. If `v2` already exists, create `v3` instead of editing or replacing `v2`.

To create a snapshot locally:

```bash
npm run build
npm run snapshot -- v2
```

Commit the generated `public/v2` folder with the source changes that introduce that release.

## Path Compatibility

The Vite build uses a relative base path (`base: './'`), so generated assets are referenced as `./assets/...` instead of `/assets/...`. This allows the same build output to work from both `https://saedyousef.com/` and `https://saedyousef.com/v1/` without a backend or server rewrites.

Vite rewrites the root-absolute paths in `index.html`, such as `/src/main.ts` and `/favicon.svg`. Avoid them in TypeScript, where nothing rewrites them.

## Version Subdomains

GitHub Pages serves version folders by path, not by subdomain. Cloudflare DNS alone cannot map `v1.saedyousef.com` directly to the `/v1` folder.

Use one of these Cloudflare options if version subdomains are needed later:

1. Redirect rule: redirect `https://v1.saedyousef.com/*` to `https://saedyousef.com/v1/*`. This is simplest and keeps GitHub Pages unchanged.
2. Worker route: proxy `v1.saedyousef.com/*` to `https://saedyousef.com/v1/*` while preserving the subdomain in the browser. Repeat the route logic for `v2`, `v3`, and later versions.

## Requirements

- Node.js 26, the version in `.nvmrc` (24.15 or newer also works)
- npm

## License

MIT
