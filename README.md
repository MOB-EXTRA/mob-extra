# MOB EXTRA

MOB EXTRA is a static, mobile-first website that brings together browser tools, mobile-game hubs, guides, portfolios, services, and a storefront preview. The site is built with HTML, CSS, and browser-side JavaScript and is published as a GitHub Pages project site.

> **Architecture note:** `assets/js/server/` is a shared browser-side data/service layer, not a hosted server. Requests to GitHub Pages data repositories, Firebase, analytics, and other providers originate in visitors' browsers. Do not put credentials, private keys, or trusted authorization logic in this repository.

## Contents

- [Quick start](#quick-start)
- [Site map](#site-map)
- [Repository structure](#repository-structure)
- [Shared site architecture](#shared-site-architecture)
- [Data sources and integrations](#data-sources-and-integrations)
- [Reviews](#reviews)
- [Themes, responsive UI, and accessibility](#themes-responsive-ui-and-accessibility)
- [How to add or change content](#how-to-add-or-change-content)
- [Validation and deployment](#validation-and-deployment)
- [Privacy, advertising, and operational limits](#privacy-advertising-and-operational-limits)

## Quick start

There is no package manager, framework build, or dependency-install step. To preview locally:

1. Open the repository root in an editor.
2. Start a static HTTP server from the repository root (for example, VS Code Live Server or `python -m http.server 5500`).
3. Generate canonical, search, and social-sharing metadata with `node scripts/sync-seo-metadata.js`.
4. Generate the sitemap catalog, full-text search index, and static directory cards with `node scripts/sync-static-directories.js`.
5. Open the server's URL in a browser and test both the root page and the `/pages/` routes.

Use an HTTP server rather than opening files with `file://`. Shared navigation, JavaScript modules, sitemap discovery, and remote data requests rely on browser HTTP behavior. Static directory links are committed/generated into the HTML, so directory content remains available to crawlers and visitors without JavaScript; client-side code adds search filtering.

## Site map

| Route | Purpose |
| --- | --- |
| `/` | Home page, resource links, and featured portfolio showcase. |
| `/pages/gaming/` | Static game directory for current and future game resources. |
| `/pages/gaming/codm/` | CODM overview and automatically synchronized CODM resources. |
| `/pages/gaming/codm/redeem-codes/` | Shared-data CODM redeem-code hub. |
| `/pages/gaming/codm/ptb-hub/` | CODM public test-build guide and shared-status view. |
| `/pages/gaming/mlbb/` | MLBB overview and automatically synchronized MLBB resources. |
| `/pages/gaming/mlbb/redeem-codes/` | Shared-data MLBB redeem-code hub. |
| `/pages/gaming/mlbb/ptb-hub/` | MLBB advanced-server information; no live source or download is currently claimed. |
| `/pages/tools/` | Searchable directory of every published MOB EXTRA tool across all categories. |
| `/pages/mob-extra-eng/` | Overview of the MOB EXTRA ENG construction workspace, with links to open its external tools. |
| `/pages/web-dev/` | Static directory for web-development tools. |
| `/pages/gaming/codm/ign-formatter/` | Client-side CODM name formatter. |
| `/pages/web-dev/px-rem-converter/` | PX/REM converter, batch CSS converter, and `clamp()` helper. |
| `/pages/programming/` | Directory reserved for programming guides and utilities. |
| `/pages/portfolio/` | Portfolio directory and shared portfolio showcase. |
| `/pages/portfolio/team/marc/` | Marc Johnford portfolio, including project gallery and legal page. |
| `/pages/portfolio/team/carl/` | Engr. Carl Vincent portfolio, remote project gallery, and `legal.html`. |
| `/pages/portfolio/team/vile-tempest-official/` | Vile Tempest Official portfolio and CODM utility pages; linked from Marc's featured project. |
| `/pages/services/` | Searchable/filterable professional service catalog, portfolio links, and project consultation information. |
| `/pages/store/` | Searchable/filterable storefront preview with a local demo cart; no live checkout. |
| `/pages/about.html`, `/pages/contact.html` | Site information and contact form. |
| `/pages/editorial.html` | Editorial and content standards. |
| `/pages/privacy.html`, `/pages/terms.html` | Site privacy and terms. |
| `/404.html` | Custom GitHub Pages not-found page. |

The website's public page catalog and route inventory are based on `sitemap.xml`. Directory routes are served through `index.html` in their respective folders.

## Repository structure

```text
.
├── index.html                         # Home page
├── 404.html                           # GitHub Pages not-found page
├── sitemap.xml                        # Public route catalog for search and discovery
├── robots.txt                         # Crawler policy and sitemap location
├── ADSENSE-READINESS.md               # Advertising review checklist/status
├── assets/
│   ├── ads/                           # First-party promotion config, styles, loader
│   ├── data/                          # Generated project index and site catalog
│   ├── img/                           # MOB EXTRA identity and shared artwork
│   ├── css/                           # Shared styles, tokens, and feature modules
│   │   └── animations/                # Motion and review animation styles
│   ├── font-awesome/                  # Shared icon fallback CSS and JavaScript
│   └── js/
│       ├── animations/                # Shared animation/replay behavior
│       ├── pages/                     # Feature-specific hub, tool, and store logic
│       └── server/                    # Shared GitHub/Firebase browser adapters
├── pages/
│   ├── tools/                         # Cross-category directory of all tools
│   ├── gaming/                        # Game directory, CODM, MLBB, and game-specific tools
│   ├── web-dev/                       # Web-development tools and category directory
│   ├── programming/                   # Programming directory
│   ├── portfolio/                     # Directory and portfolio sites
│   │   ├── team/                      # MOB EXTRA team/owner portfolios
│   │   └── community/                 # Reserved for hosted community portfolios
│   ├── services/                      # Services page
│   ├── store/                         # Store preview
│   └── *.html                         # About, contact, editorial, policies
├── scripts/
│   ├── generate-shared-portfolio-project-index.js
│   ├── sync-seo-metadata.js           # Generates canonical, search, and social metadata
│   └── sync-static-directories.js     # Builds the site catalog and HTML card fallbacks
└── .github/workflows/
    ├── update-shared-portfolio-project-index.yml
    └── sync-static-directories.yml
```

### Shared assets

#### CSS

- `assets/css/site.css` is the shared-site stylesheet entry point. It imports the base, navigation, components, page styles, footer, animation styles, responsive rules, and theme overrides.
- `assets/css/tokens.css` defines shared theme colors, surfaces, typography, and other design tokens.
- `assets/css/themes.css` contains shared light-theme component overrides.
- `assets/css/navigation.css`, `components.css`, `footer.css`, and `responsive.css` style shared site UI.
- Feature styles are kept in focused files such as `content-pages.css`, `redeem-hubs.css`, `ptb-hub.css`, `tools.css`, `codm-ign-formatter.css`, `px-rem-tool.css`, `store.css`, and `contact.css`.
- `assets/css/portfolio-theme.css` applies shared MOB EXTRA theme tokens and appearance behavior to themed owner portfolios. `portfolio-return.css` styles the return control used by the shared portfolio viewer.
- `assets/css/review-widget.css` and `service-reviews.css` style reviews; `verification-ui.css` styles verification dialogs/countdowns.
- `assets/font-awesome/fontawesome-fallback.css` and `assets/font-awesome/fontawesome-fallback.js` provide accessible visual icon fallbacks if the external Font Awesome stylesheet cannot load.

#### JavaScript

- `assets/js/components.js` builds the common site header and footer, loads shared site configuration when needed, and reads `assets/data/site-catalog.json` for shared navigation. It falls back to sitemap/page-metadata discovery if the generated catalog is unavailable.
- `assets/js/site.js` initializes shared navigation, including its mobile menu, reveal behavior, and common site interactions.
- `assets/js/theme.js` applies the saved or device-default color preference and installs the appearance control on eligible portfolio pages. `scroll-header.js` provides shared scroll-aware header behavior.
- `assets/js/global-search.js` provides reusable full-text search with a domain synonym dictionary, relevance ranking, and typo tolerance. `assets/data/search-index.json` indexes every HTML page under `pages/` and the homepage; the dedicated `/pages/search/` page can filter results by category. Add `data-global-search` to an input inside its `data-static-directory` container to limit results to that folder and its nested routes (for example, CODM results stay within `gaming/codm`, while `gaming` includes all game hubs). Inputs outside a directory container search site-wide. Load the script after `components.js`; static directory cards remain the no-JavaScript fallback. `portfolio-showcase.js` uses the generated sitemap catalog to discover portfolio entries.
- `assets/js/pages/` contains feature logic: CODM formatter, CODM PTB guide, redeem hubs, PX/REM tool, and store preview.
- `assets/js/server/` owns shared external data and review service adapters; see [Data sources and integrations](#data-sources-and-integrations).
- `assets/js/review-bootstrap.js`, `review-widget.js`, `review-stars.js`, and `service-reviews.js` provide shared review initialization, display, and submission behavior.
- `assets/js/animations/replay.js` coordinates viewport-triggered and dynamically inserted animation behavior.
- `assets/js/contact.js`, `media-embeds.js`, `portfolio-return.js`, `portfolio-showcase.js`, `scroll-header.js`, and `verification-*.js` support their corresponding reusable page features.
- `assets/js/site-config.js` centralizes shared contact details and the view-counter endpoint/configuration.

#### Page-local portfolio assets

Portfolio pages preserve their own presentation and scripts while reusing shared services selectively:

- `pages/portfolio/team/marc/assets/css/style.css` imports the focused modules in `assets/css/modules/`. The matching `assets/js/` directory contains Marc-specific navigation, project data/gallery behavior, contact, branding, and animation logic. Local work descriptions are organized under `works/`, with `works/manifest.json` listing project JSON files.
- `pages/portfolio/team/carl/assets/css/` and `assets/js/` contain Carl's portfolio styles, recent-project gallery, animations, and navigation behavior. Its legal page uses `assets/css/legal.css`.
- `pages/portfolio/team/vile-tempest-official/assets/` contains Vile Tempest's portfolio styling, navigation, data loader, search/filter, and other site behavior. The nested `pages/codm-ptb-download/` and `pages/codm-redeem-codes/` directories keep their own markup, CSS, scripts, and legal pages.
- Portfolio image assets live with their portfolio under `assets/img/`; shared brand artwork lives in the root `assets/img/`.

`pages/portfolio/community/` is currently a reserved location with a README, not a populated set of live community profile pages.

## Shared site architecture

### Static pages and common shell

Most MOB EXTRA pages contain `[data-site-header]` and `[data-site-footer]` placeholders and load the shared `assets/js/components.js`. The component script replaces those placeholders with the common header/footer, then uses `sitemap.xml` page metadata to populate navigation, directories, and related discovery UI. `assets/js/site.js` provides the shared interactive behavior.

Paths to shared assets are relative to the HTML file, so a page nested more deeply under `pages/` must use the correct number of `../` segments. Use the existing neighboring page as a template.

### Sitemap metadata

`scripts/sync-static-directories.js` reads the sitemap, extracts navigation metadata, writes `assets/data/site-catalog.json`, generates `assets/data/search-index.json` from every HTML page under `pages/` plus the homepage, and renders cards into marked directory sections. This full-text index includes standalone portfolio and legal pages even when they are not in the sitemap. The `/pages/tools/` directory automatically includes every sitemap-listed page with `nav-section="tools"`, regardless of its category or folder; the Web Development page remains scoped to `directory-category="web-dev"`. Homepage Gaming cards are selected by their `pages/gaming/` route, so tools and hubs in that folder appear there; pages marked `nav-section="tools"` also appear in Utilities. Gaming card artwork automatically uses the game name from its folder, with known display names for CODM and MLBB and a readable folder-name fallback for new games. New pages are discovered after they are added to the sitemap and given the standard navigation metadata. Run the script after changing routes or page metadata. The `sync-static-directories.yml` workflow runs on relevant pushes and manual dispatch, then commits generated output when it changes. Static cards are present in the HTML before JavaScript runs; search is progressive enhancement only.

### Search and social metadata

Every public HTML page should have a unique title and a useful description in its initial HTML. Run `node scripts/sync-seo-metadata.js` after adding a page or changing its title, description, route, or the site's canonical base URL. It adds canonical URLs, rich Google preview directives, Open Graph tags, and large-image Twitter card tags using the branded `assets/img/social-preview.jpg`. Keep titles under 60 characters and descriptions between 70 and 160 characters; the generator reports pages outside those limits. The custom `404.html` remains `noindex` and intentionally has no canonical URL. The homepage also contains the site's Organization and WebSite structured data.

Directory and navigation entries are sourced from pages listed in `sitemap.xml`; their page metadata supplies labels and descriptions. The More dropdown automatically includes sitemap-listed pages marked `nav-section="more"` unless the destination already has a top-level navigation link. Typical fields include:

```html
<meta name="nav-section" content="tools" />
<meta name="nav-label" content="Example tool" />
<meta name="nav-description" content="A concise directory description." />
```

Use `nav-section="hubs"` for game pages, `nav-section="tools"` for utilities, and `nav-section="more"` for portfolio or other catalog entries. Add `directory-category` to pages that should appear in a specific generated directory. Current values include `gaming`, `gaming/codm`, `gaming/mlbb`, and `web-dev`; programming entries can use `programming`. Every page marked `nav-section="tools"` is also included in the all-tools directory, independent of `directory-category`. Portfolio pages also use `portfolio-group="team"` or `portfolio-group="community"` and `directory-*` metadata for their showcase cards. Add a new public page to the sitemap as well as adding its metadata; metadata on an unlisted page does not make it discoverable.

### Themes and shared UI

The main site and eligible portfolio pages support `system`, `light`, and `dark` appearance preferences. The selected preference is stored in browser local storage; system mode follows the device color preference. Shared tokens and theme overrides provide a consistent palette, while portfolio-specific styles retain each site's layout and identity.

Marc, Carl, and Vile Tempest pages identify their portfolio through `<meta name="mob-extra-portfolio" content="...">`. They use a shared appearance control and theme integration, but their own page styles differ. Carl's engineering portfolio has its own style system and palette; do not replace it with a copied Marc or Vile layout.

The shared navigation and appearance controls support mouse, keyboard, and touch interaction. Keep mobile targets large enough to tap, retain visible focus indicators, and test at narrow widths as well as desktop sizes when changing shared CSS.

## Data sources and integrations

### Shared-data repositories

The data adapter reads public files from three mirrored GitHub Pages repositories:

```text
https://mob-extra.github.io/MOBEXTRA.github.shared-data-repo.1/
https://mob-extra.github.io/MOBEXTRA.github.shared-data-repo.2/
https://mob-extra.github.io/MOBEXTRA.github.shared-data-repo.3/
```

The browser-side client is `assets/js/server/shared-data.js`. It coordinates mirror requests, timeout/failover behavior, parsing, validation, and portfolio project loading. Every shared file is requested sequentially from repository 1, then repository 2 only if repository 1 fails, and repository 3 only if both earlier repositories fail. Each attempt times out after six seconds. Shared files and the local portfolio index bypass the browser HTTP cache on every visit so the browser requests current data; GitHub Pages/CDN propagation can still delay newly published changes. Its public interface is exposed as `window.MobExtraDataClient`:

- `loadRedeemCodes(game)` loads CODM or MLBB redeem-code source data.
- `loadTestServer()` loads CODM test-server configuration.
- `loadGarenaTestServer()` loads Garena APK links and obtains the verification code/source from the shared Global CODM `codm-config.js`.
- `loadPortfolioProjects(ownerId)` reads a portfolio owner's indexed project folders, validates their `project.json` files, and returns project records and image URLs.

Page-specific code should call this client rather than build its own mirror URLs or fallback logic. The currently supported source paths are `codm-redeem-code/redeem-codes.js`, `mlbb-redeem-code/redeem-codes.js`, `codm-test-server/codm-config.js`, and `codm-test-server/garena-download-links.js`. Portfolio project data follows `portfolio/<owner-id>/project/<folder>/project.json`. Garena download loading requests the Garena mirror file first and fetches the verification code/source from the shared Global `codm-config.js` so both regions use the same access code.

The client uses a generated static folder/image index at `assets/data/shared-portfolio-project-index.json`. The generator reads file listings supplied by Git, not repository blobs or browser-side GitHub API calls. The scheduled/manual GitHub Actions workflow in `.github/workflows/update-shared-portfolio-project-index.yml` refreshes the index every 15 minutes and on manual dispatch. The workflow clones each mirror, lists its portfolio tree, runs the Node script, and commits the index only if it changed.

To change shared repository hosts, mirror ordering, timeouts, source parsers, or data validation, update `assets/js/server/shared-data.js`. Tests for primary-first access and fallback ordering are in `tests/shared-data.test.js`. To change how the static portfolio index is generated, update the script and its workflow together.

Remote portfolio `project.json` records are validated before display. Required fields currently include `slug`, `type`, `title`, `description`, `status`, `area.value`, `area.unit`, `location`, `budget.display`, `completed` (`YYYY-MM`), a non-empty `scope` string array, `qualityAssurance`, `coverImage`, and a non-empty `images` filename array that contains the cover image. Image values are filenames (not paths); the project images are resolved against the shared repository's project folder.

### Test-server availability estimate

`assets/js/server/test-server-status.js` exposes `window.MobExtraTestServerStatus`. The CODM PTB pages use its release-date resolver:

- A valid release date younger than seven days is labeled `LIVE · ESTIMATED`.
- A release date at least seven days old is labeled `MIGHT BE CLOSED`.
- Missing or future release dates fall back to the source-reported status.

This is a date-based community estimate, not a live check against CODM servers. The PTB pages should continue to state that users must confirm availability through official announcements.

### Firebase and site configuration

`assets/js/server/firebase.js` is the sole Firebase SDK/Firestore adapter for community reviews. `assets/js/server/api.js` re-exports the review-facing services/helpers to consumers. Keep Firestore imports and operations in the adapter; page modules should not initialize a second Firebase app or query Firestore directly.

`assets/js/site-config.js` centralizes shared contact details, mailto generation, and the CounterAPI view-counter endpoint and display offset. These settings are public browser configuration, not secrets. Third-party providers process requests according to their own policies; see the site privacy pages and verify live provider configuration when it changes.

### Hosted portfolio project data

Marc and Carl set `shared-portfolio-owner` metadata and use the shared data client to load portfolio project records. Remote project JSON provides project details; the generated index provides folder and image-file discovery. The project cards and galleries are rendered by portfolio-specific scripts. Marc also keeps locally maintained project metadata under `pages/portfolio/team/marc/works/`.

## Reviews

The shared review feature is implemented across these layers:

| File | Responsibility |
| --- | --- |
| `assets/js/review-bootstrap.js` | Determines eligibility, injects review UI, and initializes feature context. |
| `assets/js/review-widget.js` | Review form, editing/submission flow, and main widget behavior. |
| `assets/js/service-reviews.js` | Live review feed and review display/analytics behavior. |
| `assets/js/server/api.js` | Shared module entry point for review services. |
| `assets/js/server/firebase.js` | Firebase initialization, Firestore reads/writes, subscriptions, and username registry. |
| `assets/js/server/review-catalog.js` | Sitemap catalog, page context, category, feature options, and target IDs. |
| `assets/js/server/review-identity.js` | Browser review identity and username normalization/validation helpers. |
| `assets/js/server/review-policy.js` | Determines whether a portfolio route is review-enabled. |
| `assets/js/server/review-config.js` | Review initialization configuration. |
| `assets/css/review-widget.css` and `service-reviews.css` | Shared review layout and presentation. |

MOB EXTRA pages opt in through the shared site bootstrap. Portfolio routes are excluded by default; owner-managed portfolios opt in with `<meta name="review-enabled" content="true" />` and the shared review bootstrap module. Do not add a separate review form or Firebase client to a page.

The catalog uses the current page and sitemap metadata to choose a default category/feature. `Utilities` reviews require a selected utility/hub; available choices come from sitemap-listed pages and can grow without editing the shared form markup. Review targets are feature-scoped for selected utilities and page-scoped for other categories. Visitors can see submitted reviews; review access/editing is tied to the browser's stored device identity and the implemented review flow, not to account authentication.

## How to add or change content

### Add a tool or hub page

1. Create the page under the appropriate category, such as `pages/web-dev/` or `pages/gaming/`.
2. Reuse the common shell placeholders and load `components.js` and `site.js` with correct relative paths.
3. Add a unique title, a 70–160 character description, the page URL to `sitemap.xml`, and any `nav-section`, `nav-label`, and `nav-description` metadata; run `node scripts/sync-seo-metadata.js`.
4. Link shared styles from `assets/css/` and put page-specific behavior in `assets/js/pages/` when it is reusable or substantial.
5. For a tool or hub review category, add `review-feature` or `review-category` metadata only when the automatic page context should be overridden. Use `data-review-primary` to identify a custom primary content element for compact review placement.
6. For a data-driven redeem hub, mark its root with `data-code-hub="<game>"`, load `assets/js/server/shared-data.js`, and load `assets/js/pages/redeem-hub.js`. Supported games must also be configured in the shared adapter and the page module.
7. For a PTB view, use the shared data client and test-server status resolver rather than duplicating source requests or release-date rules.

### Add a portfolio

1. Place it in `pages/portfolio/team/<slug>/` or `pages/portfolio/community/<slug>/`.
2. Add its entry URL to `sitemap.xml` and give the page a unique title and 70–160 character description.
3. Set `nav-section="more"`, `nav-label`, `nav-description`, and `portfolio-group`. Add `directory-title`, `directory-kicker`, and the appropriate `directory-image`, `directory-image-webp`, `directory-image-alt`, `directory-logo`, and `directory-logo-alt` metadata when the showcase should use artwork.
4. Keep portfolio CSS, JavaScript, and images under that portfolio's own `assets/` directory.
5. If it is owner-managed and approved for reviews, add `review-enabled="true"` and load the shared review bootstrap on each standalone HTML page. Third-party/community portfolios do not automatically receive review widgets.
6. If it displays projects from shared-data repositories, set `shared-portfolio-owner` and use `MobExtraDataClient.loadPortfolioProjects(ownerId)`. Ensure project records follow the validated schema and image files are directly inside the indexed project folder.

The shared portfolio showcase at the home page and portfolio directory is rendered by `assets/js/portfolio-showcase.js`; its entries come from sitemap metadata rather than duplicated card markup.

### Add another redeem-code game

1. Add its repository folder mapping and source parser to `assets/js/server/shared-data.js`.
2. Add the game's display name/default region and data handling to `assets/js/pages/redeem-hub.js`.
3. Add a page with the `data-code-hub` value matching the adapter key and use the shared redeem-hub styles/markup patterns.
4. Add a unique title, a 70–160 character description, and the page URL to `sitemap.xml`; run `node scripts/sync-seo-metadata.js` to generate canonical and social tags.
5. Add or update directory/homepage links only where the presentation is intentionally curated; sitemap-driven catalogs should not need a separate list.

### Update branding, contact, or promotions

- Update common color/type tokens in `assets/css/tokens.css`, not scattered copies of the shared palette.
- Update site email and view-counter settings in `assets/js/site-config.js`.
- Update first-party promotion copy, destination, keywords, or enabled state in `assets/ads/config.json`; loader and CSS are in `assets/ads/`.
- Update the first site URL in `sitemap.xml` and `robots.txt` if the canonical deployment domain or project path changes, then run `node scripts/sync-seo-metadata.js` to refresh canonical and social URLs.

## Validation and deployment

There is currently no npm manifest, build step, or repository test runner. At minimum, after a change:

1. Serve the repository root over HTTP.
2. Open each affected route and verify navigation, theme selection, page-specific controls, data loading, and empty/error states.
3. Test a narrow mobile viewport, a tablet viewport, and desktop. Check for horizontal overflow and that menus/controls remain reachable by keyboard, mouse, and touch.
4. Regenerate and verify sitemap-derived HTML/catalog output:

   ```sh
   node scripts/sync-seo-metadata.js
   node scripts/sync-static-directories.js
   ```

5. Check JavaScript syntax for changed scripts with Node, for example:

   ```sh
   node --check assets/js/site.js
   node --check assets/js/server/shared-data.js
   ```

6. For shared-data changes, run `node --test tests/shared-data.test.js` and verify successful loading and mirror/data failure states. For review changes, verify the form, feed, category selection, and Firebase rules in the intended Firebase project.
7. For portfolio index generator changes, run the GitHub Actions workflow or run the generator with one file listing per shared-data repository:

   ```sh
   node scripts/generate-shared-portfolio-project-index.js repo-1-files.txt repo-2-files.txt repo-3-files.txt
   ```

   Each listing should contain repository-relative Git paths, one per line. The script writes `assets/data/shared-portfolio-project-index.json`.

The GitHub Pages site is hosted from this repository at the configured project path. Before publishing route/domain changes, verify asset URLs, canonical URLs, sitemap entries, `robots.txt`, the 404 route, and the production browser console.

## Privacy, advertising, and operational limits

- This repository is a static client application. It has no application server or server-side secret storage.
- GitHub shared-data repositories are public and read by visitor browsers. Firebase review data is also accessed client-side; Firestore security rules must enforce allowed operations and must be reviewed independently of client code.
- The site uses third-party services including Firebase, Google Tag Manager/analytics configuration, CounterAPI, Google Fonts, Font Awesome CDN, and GitHub Pages data repositories. Their availability and data practices are external dependencies.
- `assets/ads/` currently serves first-party MOB EXTRA promotions; it is not an AdSense integration. No ad-network publisher/unit IDs are configured by this site code. `ADSENSE-READINESS.md` documents the current state and a pre-application checklist.
- A verification dialog, client-side code check, or hidden UI is not authentication or a security boundary. Do not rely on it to protect private content or secrets.
- Public test-server status, redeem-code sources, and third-party project data can become stale or unavailable. Show source context and avoid promising real-time accuracy.
- Google independently determines publisher eligibility and ad delivery. A privacy page or technical checklist does not guarantee approval.

