# Portfolio work data

Project metadata for Marc's locally maintained work is loaded directly by the portfolio. Add a local project folder, put its `project.json` inside it, then add that metadata path to `manifest.json`.

Marc's shared projects and their screenshots are loaded from the generated shared-data index using the owner ID in the page metadata. Their repository `project.json` and image files are the source of truth; do not maintain a second local gallery manifest.

Local projects may use `thumbnail` in `project.json` for a file relative to the project folder. External project links are set in the page markup. No build step is required.
