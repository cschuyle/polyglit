See envrc-template:
- Env var to use local data rather than in-cloud

## Running

```
npm install # once
# Data used depends on values of REACT_APP_USE_FIXTURES_FLAG
npm run start
```

Languages are maintained in the moocho/languages trove.

## Deploying

The site is served by GitHub Pages from the `gh-pages` branch of `cschuyle/polyglit`, which has the custom domain. Deploy from your local machine (from the `frontend/` directory); it builds the site and pushes it to that branch:

```
npm run deploy
```

The production bundle is built with **`env-cmd` and `frontend/.env.deploy`**, not your shell-only variables. Edit `.env.deploy` to set `REACT_APP_*` values for GitHub Pages (for example `REACT_APP_GROUP_BY_FLAG` and `REACT_APP_SORT_NAV_FLAG`). To try that build locally without publishing:

```
npm run build:deploy
```

Plain `npm run build` uses `.env.production` (if present) and your shell environment, as with Vite.

### Custom Domain and Github Pages configuration

Plain old domain is https://cschuyle.github.io/polyglit

Custom domain is https://lepetitprince.international

GitHub Pages redirects from the plain domain to the custom one if custom domain is configured correctly:
```
Build and deployment
Source: Deploy from a branch
Branch: gh-pages  /root
```

### Deploy issues

Several times I've resorted to removing and putting back the custom domain at the Github site.


## Environment Variables

### `REACT_APP_USE_FIXTURES_FLAG`

Controls whether trove data is loaded from local fixtures instead of S3.

- `true` (case-insensitive): use `/fixtures/public/...`
- Any other value (including unset): use S3 URLs

### `REACT_APP_GROUP_BY_FLAG` (feature flag)

Controls whether the `Group by` dropdown is shown in the UI.

- The dropdown is visible only when this value is exactly `true` (case-insensitive).
- Any other value (including unset) hides the dropdown.

For **`npm run deploy`**, set this in **`frontend/.env.deploy`** (see the Deploying section above). That keeps deploy settings separate from `envrc-template` / your interactive shell.

### `REACT_APP_SORT_NAV_FLAG` (feature flag)

Controls whether the right-hand navigator is shown when **not** grouping (that is, `Group by = none`).

- `true` (case-insensitive): show right-hand navigator in sort-only gallery mode.
- Any other value (including unset): hide right-hand navigator in sort-only gallery mode.
- This flag does **not** affect grouped mode: when grouping is active, the right-hand navigator still appears.

For **`npm run deploy`**, set this in **`frontend/.env.deploy`** as needed.

Examples:

```bash
# use local fixtures + show Group by dropdown + show sort-only right nav
REACT_APP_USE_FIXTURES_FLAG=true REACT_APP_GROUP_BY_FLAG=true REACT_APP_SORT_NAV_FLAG=true npm run start

# show Group by dropdown
REACT_APP_GROUP_BY_FLAG=true npm run start

# show right nav in sort-only mode (Group by = none)
REACT_APP_SORT_NAV_FLAG=true npm run start

# hide Group by dropdown (default behavior)
REACT_APP_GROUP_BY_FLAG=false npm run start

# hide sort-only right nav (default behavior)
REACT_APP_SORT_NAV_FLAG=false npm run start
```

### `REACT_APP_TROVE_DATA`

A JSON array (as a literal string) describing the troves available in the app. Each entry drives the header display and determines which data file is loaded.

**Shape of each entry:**

| Field | Required | Description |
|-------|----------|-------------|
| `troveId` | yes | Identifier; also used as the URL path segment and as `${troveId}.json` to locate the data file |
| `shortName` | yes | Label shown on the trove-selector tab button |
| `h1` | yes | Main header title (plain text) |
| `h2` | yes | Subtitle — supports inline Markdown (`*italic*`, `**bold**`) |
| `h3` | no | Optional tagline — supports inline Markdown |

If unset or empty, the app renders no header content and loads no trove.

For **`npm run deploy`**, set this in **`frontend/.env.deploy`**.

**Single-trove example:**

```bash
REACT_APP_TROVE_DATA='[{"troveId":"hobbit","shortName":"The Hobbit","h1":"The Hobbit","h2":"or, *There and Back Again*, by J.R.R. Tolkien","h3":"... in Lots of Languages"}]' npm run start
```

**Multi-trove example** (combine with `REACT_APP_MULTI_TROVES_FLAG=true` for selector tabs):

```bash
REACT_APP_TROVE_DATA='[{"troveId":"little-prince","shortName":"Le Petit Prince","h1":"Le Petit Prince","h2":"or, *The Little Prince*, by Antoine de Saint-Exup\u00e9ry","h3":"... in Lots of Languages"},{"troveId":"hobbit","shortName":"The Hobbit","h1":"The Hobbit","h2":"or, *There and Back Again*, by J.R.R. Tolkien","h3":"... in Lots of Languages"},{"troveId":"books","shortName":"Books","h1":"A sundry collection of books in many languages,","h2":"or translated from one"}]' REACT_APP_MULTI_TROVES_FLAG=true npm run start
```

### `REACT_APP_MULTI_TROVES_FLAG`

Controls whether trove-selector tabs appear in the header. Defaults to `false`.

- Must be `true` for the tabs to render.
- Also requires `REACT_APP_TROVE_DATA` to contain more than one entry — both conditions must be met.

### `REACT_APP_TROVE_BASE_URL`

Where trove JSON is read from: `<base>/<trove id>.json`. Set in `frontend/.env`, which every mode
reads; override it in the shell or in `frontend/.env.deploy`. Not used with
`REACT_APP_USE_FIXTURES_FLAG`.

### `REACT_APP_IMAGE_CACHE_BUSTER`

Manual cache-buster for S3 **images** (cover thumbnails and large images).

- When set to a non-empty value, it is appended to image URLs as `?v=<value>` (or `&v=<value>` if the URL already has a query string), forcing clients past previously cached images.
- When unset or empty, image URLs are left untouched and images cache normally — which is the desired behavior most of the time, since images rarely change.
- Bump this value (for example to a new date like `2026-06-15` or an incrementing number) whenever you publish new or updated images to S3.

Note: this var does **not** affect the trove **JSON** data. That data is always cache-busted automatically on every page load (via an internal `Date.now()` value in `frontend/src/troveUrls.ts`), so data changes show up immediately without touching this var.

For **`npm run deploy`**, set this in **`frontend/.env.deploy`** (see the Deploying section above).

```bash
# force clients to re-fetch images after publishing new covers to S3
REACT_APP_IMAGE_CACHE_BUSTER=2026-06-15 npm run start
```