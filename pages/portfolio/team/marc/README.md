# Marc Johnford portfolio

This portfolio is included as a standalone, static site inside MOB EXTRA. It keeps its own branding, assets, CSS modules, JavaScript, project data, and legal content.

## Edit the site

- `index.html` is the page served to visitors.
- `assets/css/style.css` imports the focused files in `assets/css/modules/`.
- `assets/js/` contains the portfolio’s separate site behaviors.
- `assets/img/` contains the portfolio imagery and identity assets.
- `works/` contains metadata for locally maintained projects. Shared project data and screenshots load from the `team-user-1` shared-data repository index.
- `legal/index.html` contains the portfolio policy page.

Edit these files directly. The portfolio is plain HTML, CSS, JavaScript, and JSON, so it does not require Node.js, npm, or a build step. Use any static file preview server to review changes.

The portfolio uses MOB EXTRA's shared review bootstrap and Firebase client. Keep `review-enabled=true` metadata and the shared `assets/js/review-bootstrap.js` module on owner-managed HTML pages; do not add page-specific review forms or Firebase setup.

The `MOB EXTRA` link in the portfolio header returns visitors to the main site. The featured Vile Tempest Official project links to the sibling `../vile-tempest-official/` portfolio and stays in the same tab.
