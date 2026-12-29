# Content

Everything the page shows comes from the JSON files in this folder. `index.ts` puts them together, `../types.ts` holds the matching TypeScript types, and `npm run typecheck` finds missing or wrong fields.

- The build also writes all of it to `/llms.txt`, as plain text for AI assistants (`../llms.ts`).
- Lists show in the order of the file.
- Fields marked "optional" can be left out; all others are required.
- After a change, run `npm test && npm run typecheck`.

## `profile.json`

An object.

| Field | Type | What it does |
| --- | --- | --- |
| `name` | string | Big title and browser tab |
| `title` | string | Job title in the browser tab |
| `subtitle` | string | Line below the name |
| `about` | string[] | Paragraphs that `whoami` prints; the first one is bold |
| `more` | string[] | Paragraphs that `about` prints |
| `patch.apps`, `patch.minutes` | number | What the `patch` command replays; keep it in line with the text in `experiences.json` |
| `contact.email` | string | Contact section and the `contact` command |
| `contact.github` | string | Full URL |
| `contact.linkedin` | string | Full URL without a slash at the end; the link to the recommendations is built from it |
| `contact.website` | string | Full URL, not shown |

`index.html` repeats the name, title and description for search engines and link previews. Change them there too.

## `experiences.json`

A list of jobs, newest first.

| Field | Type | What it does |
| --- | --- | --- |
| `company` | string | `Freelance` is special: only the position shows |
| `url` | string, optional | Turns the company into a link |
| `position` | string | |
| `start` | string | Month and year, such as `Feb 2026`; it has to end with the year |
| `end` | string | The same, or `Present`, which shows as a green "now" |
| `location` | string | |
| `workType` | string | `Remote` adds ", remote" to the location; other values do not show |
| `description` | string | `\n` starts a new paragraph, `**text**` makes a result stand out |

```json
{
    "company": "Example GmbH",
    "url": "https://example.com",
    "position": "Lead Developer",
    "start": "Feb 2026",
    "end": "Present",
    "location": "Berlin, Germany",
    "workType": "Hybrid",
    "description": "What I do there.\nCut deployments **from 27 minutes to 7**."
}
```

## `projects.json`

A list of projects for the Work section and the `work` command.

| Field | Type | What it does |
| --- | --- | --- |
| `title` | string | |
| `description` | string | |
| `links` | list of `{ "label", "href" }` | Full URLs |
| `code` | `{ "language", "text" }`, optional | Sample next to the text |
| `images` | list of `{ "src", "alt", "width", "height" }`, optional | Shown next to the text instead of `code`; the files are in `public/`, and `src` starts with `./` |

Without `code` and `images`, the text uses the full width.

`code.language` is `php`, `yaml`, `http` or `json`. For another language, add a pattern to `../utils/highlight.ts`.

## `skills.json`

An object with one field, `skills`. Each key in it is the name of a group, and its value is a list of strings:

```json
{
    "skills": {
        "Security": ["Patch management", "Hardening"]
    }
}
```

## `recommendations.json`

A list of quotes from LinkedIn, kept word for word. They show after the `references` command, or at `/#references`.

| Field | Type | What it does |
| --- | --- | --- |
| `name` | string | Who wrote it |
| `relation` | string | How we worked together |
| `quote` | string | Without quotation marks, the page adds them; the first quote in the file shows larger |

## `education.json`

A list, printed by `whoami`.

| Field | Type | What it does |
| --- | --- | --- |
| `degree`, `field`, `institution` | string | Shown as "degree in field, institution" |
| `start`, `end` | string | Years |
| `location` | string | Not shown |

## `site.json`

| Field | Type | What it does |
| --- | --- | --- |
| `contactLinks` | list | Links below the email address |
| `contactLinks[].label` | string | |
| `contactLinks[].urlKey` | string | Takes the URL from `contact` in `profile.json`, such as `github` |
| `contactLinks[].url` | string | A full URL, used instead of `urlKey` |
| `canonicalDomain` | string | Not shown; a test checks it |
| `theme` | string, optional | A note, not shown |

## `github_activities.json`

The contribution calendar that the snake eats. **Do not edit it by hand**: every deployment replaces it with fresh data from GitHub. The copy in the repository is only for local development.

| Field | Type | What it does |
| --- | --- | --- |
| `totalContributions` | number | Contributions in the whole year |
| `weeks` | list | One column each, oldest first |
| `weeks[].firstDay` | string | `YYYY-MM-DD` |
| `weeks[].contributionDays` | list | Up to 7 of `{ "date", "contributionCount", "contributionLevel" }` |

`contributionLevel` sets the shade of grey: `NONE`, `FIRST_QUARTILE`, `SECOND_QUARTILE`, `THIRD_QUARTILE` or `FOURTH_QUARTILE`.

To refresh the local copy, use a GitHub token that may read the profile:

```bash
GH_CONTRIBUTION_TOKEN=... node scripts/fetch-github-activity.js
```
