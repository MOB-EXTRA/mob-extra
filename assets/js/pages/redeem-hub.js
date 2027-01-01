(() => {
  "use strict";

  // ==================================================
  // 1. GAME CONFIGURATION
  // ==================================================
  // Add future games here.
  // The identifier must match data-code-hub in HTML.
  // ==================================================

  const GAME_CONFIG = {
    codm: {
      name: "CODM",
      defaultRegion: "Global",
      allVersionsLabel: "All",
    },

    mlbb: {
      name: "MLBB",
      defaultRegion: "Global",
      allVersionsLabel: "All",
    },

    // FUTURE EXAMPLES:
    //
    // genshin: {
    //   name: 'Genshin Impact',
    //   repositoryFolder: 'genshin-redeem-code',
    //   defaultRegion: 'Global'
    // },
    //
    // pubgm: {
    //   name: 'PUBG Mobile',
    //   repositoryFolder: 'pubgm-redeem-code',
    //   defaultRegion: 'Global'
    // }
  };

  // ==================================================
  // 2. INITIALIZATION
  // ==================================================

  const hub = document.querySelector("[data-code-hub]");

  if (!hub) return;

  const game = hub.dataset.codeHub?.toLowerCase();
  const config = GAME_CONFIG[game];

  if (!config) {
    console.error(`[Redeem Hub] Unknown game identifier: ${game}`);
    return;
  }

  const listRoot = hub.querySelector("[data-code-list]");
  const countLabel = hub.querySelector("[data-code-count]");
  const sourceLabel = hub.querySelector("[data-code-source]");
  const searchInput = hub.querySelector("[data-code-search]");
  const limitSelect = hub.querySelector("[data-code-limit]");
  const filterRoot = hub.querySelector("[data-code-filters]");

  if (!listRoot || !filterRoot) {
    console.error("[Redeem Hub] Code list or version filter element not found.");
    return;
  }

  // ==================================================
  // 3. STATE
  // ==================================================

  let codes = [];
  let activeRegion = "";
  let isLoading = true;

  function normalizeVersion(version) {
    return version.trim().toLowerCase();
  }

  // ==================================================
  // 4. HTML ESCAPING
  // ==================================================

  function escapeHTML(value) {
    return String(value).replace(
      /[&<>"']/g,
      (character) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[character],
    );
  }

  // ==================================================
  // 5. SOURCE PARSER
  // ==================================================

  function parseSource(sourceText) {
    if (Array.isArray(sourceText)) {
      return sourceText.map((entry) => ({
        code: entry["r-code"],
        description: entry.description,
        region: entry.version || config.defaultRegion,
        added: entry["data-added"] || "Date not listed",
        locked: Boolean(entry.locked),
      }));
    }

    if (typeof sourceText !== "string" || !/^\s*r-code\s*:/im.test(sourceText)) {
      throw new Error("No redeem code data found in source.");
    }

    const entries = [];

    const blocks = sourceText.split(/\r?\n\s*\r?\n/);

    for (const block of blocks) {
      const code = block.match(/^\s*r-code:\s*(.+?)\s*$/im)?.[1];

      if (!code) continue;

      const region =
        block.match(/^\s*version:\s*(.+?)\s*$/im)?.[1] || config.defaultRegion;

      const added =
        block.match(/^\s*data-added:\s*(.+?)\s*$/im)?.[1] || "Date not listed";

      const locked =
        /^\s*locked:\s*1\s*$/im.test(block) || /^\s*1\s*$/m.test(block);

      entries.push({
        code: code.trim(),
        description: "",
        region: region.trim(),
        added: added.trim(),
        locked,
      });
    }

    if (!entries.length) {
      throw new Error("The source contained no readable code entries.");
    }

    return entries;
  }

  // ==================================================
  // 6. SHARED REPOSITORY DATA
  function loadSource() {
    if (!window.MobExtraDataClient) {
      return Promise.reject(new Error("Shared data client is not loaded."));
    }

    return window.MobExtraDataClient.loadRedeemCodes(game).then((result) => ({
      entries: parseSource(result.data),
      source: result.repository,
    }));
  }

  // ==================================================
  // 7. RENDER CODE LIST
  // ==================================================

  function render() {
    if (isLoading) return;
    const query = searchInput?.value.trim().toLowerCase() || "";

    const filteredCodes = codes.filter((item) => {
      const matchesRegion =
        !activeRegion || normalizeVersion(item.region) === activeRegion;

      const matchesSearch =
        !query ||
        item.code.toLowerCase().includes(query) ||
        item.region.toLowerCase().includes(query) ||
        item.added.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query);

      return matchesRegion && matchesSearch;
    });

    // ----------------------------------------------
    // DISPLAY LIMIT
    // ----------------------------------------------

    const requestedLimit = limitSelect?.value || "20";

    const maxItems =
      requestedLimit === "all"
        ? filteredCodes.length
        : Math.max(20, Number.parseInt(requestedLimit, 10) || 20);

    const visibleCodes = filteredCodes.slice(0, maxItems);

    // ----------------------------------------------
    // CODE COUNT
    // ----------------------------------------------

    if (countLabel) {
      countLabel.textContent = `Showing ${visibleCodes.length} of ${filteredCodes.length} matching codes`;
    }

    // ----------------------------------------------
    // EMPTY RESULTS
    // ----------------------------------------------

    if (!visibleCodes.length) {
      const emptyMessage =
        game === "mlbb"
          ? "No MLBB codes match these filters."
          : "No codes match these filters.";

      listRoot.innerHTML = `<div class="no-codes">${emptyMessage}</div>`;

      return;
    }

    // ----------------------------------------------
    // GENERATE CODE CARDS
    // ----------------------------------------------

    listRoot.innerHTML = visibleCodes
      .map((item) => {
        const lockedMarkup = item.locked
          ? `
          <a
            class="copy-btn code-source-link"
            href="https://www.youtube.com/channel/UCbDtYZS08VvB6luAcyn08bQ"
            target="_blank"
            rel="noopener noreferrer"
          >
            View source
          </a>
        `
          : `
          <button
            class="copy-btn"
            type="button"
            data-copy="${escapeHTML(item.code)}"
            aria-label="Copy code ${escapeHTML(item.code)}"
          >
            Copy
          </button>
        `;

        const codeLabel = item.locked ? "••••••••••" : item.code;

        const lockedClass = item.locked ? " is-locked" : "";

        return `
        <article
          class="code-card${lockedClass}"
          data-region="${escapeHTML(item.region.toLowerCase())}"
        >

          <span class="code-symbol" aria-hidden="true">
            <i class="fa-solid fa-ticket" aria-hidden="true"></i>
          </span>

          <div class="code-detail">

            <code>${escapeHTML(codeLabel)}</code>

            <span>
              ${escapeHTML(item.region)}
              · Added ${escapeHTML(item.added)}
              ${item.locked ? " · See source" : ""}
            </span>
            ${item.description ? `<small>${escapeHTML(item.description)}</small>` : ""}

          </div>

          ${lockedMarkup}

        </article>
      `;
      })
      .join("");
  }

  function renderVersionFilters() {
    const versions = new Map();

    codes.forEach((item) => {
      const key = normalizeVersion(item.region);
      if (key && !versions.has(key)) versions.set(key, item.region.trim());
    });

    filterRoot.replaceChildren();

    const filters = [
      { key: "", label: config.allVersionsLabel },
      ...[...versions].map(([key, label]) => ({ key, label })),
    ];

    filters.forEach(({ key, label }, index) => {
      const button = document.createElement("button");
      button.className = `filter-btn${index === 0 ? " active" : ""}`;
      button.type = "button";
      button.dataset.codeFilter = key;
      button.textContent = label;
      button.setAttribute("aria-pressed", index === 0 ? "true" : "false");
      filterRoot.appendChild(button);
    });
  }

  // ==================================================
  // 8. INITIALIZE DATA LOADING
  // ==================================================

  function setLoadingState() {
    isLoading = true;
    listRoot.innerHTML = `
      <p class="visually-hidden" role="status">
        Connecting to the shared code source…
      </p>
      <div class="data-loading-skeleton" aria-hidden="true">
        <span></span><span></span><span></span>
      </div>
    `;
    listRoot.setAttribute("aria-busy", "true");

    if (sourceLabel) {
      sourceLabel.textContent = `Checking ${config.name} shared sources…`;
    }

    if (countLabel) {
      countLabel.textContent = "Loading code count…";
    }
  }

  function loadData() {
    setLoadingState();

    loadSource()
      .then((result) => {
        codes = result.entries;
        renderVersionFilters();
        isLoading = false;
        listRoot.setAttribute("aria-busy", "false");

        if (sourceLabel) {
          sourceLabel.textContent = `Live data · ${result.source}`;
        }

        console.info(
          `[Redeem Hub] ${config.name}: Loaded ${codes.length} codes from ${result.source}.`,
        );

        render();
      })
      .catch((error) => {
        isLoading = false;
        listRoot.setAttribute("aria-busy", "false");
        console.error(`[Redeem Hub] ${config.name} failed to load:`, error);

        if (sourceLabel) {
          sourceLabel.textContent = "Shared sources are currently unavailable";
        }

        if (countLabel) {
          countLabel.textContent = "Unable to load code count.";
        }

        listRoot.innerHTML = `
          <div class="data-fetch-error" role="alert">
            <i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
            <strong>We couldn’t load the shared code sources.</strong>
            <p>The repositories may be temporarily unavailable. Try refreshing the data.</p>
            <button class="button button-danger" type="button" data-retry-data>
              <i class="fa-solid fa-arrows-rotate" aria-hidden="true"></i>
              Refresh codes
            </button>
          </div>
        `;
      });
  }

  loadData();

  // ==================================================
  // 9. SEARCH
  // ==================================================

  searchInput?.addEventListener("input", render);

  // ==================================================
  // 10. DISPLAY LIMIT
  // ==================================================

  limitSelect?.addEventListener("change", render);

  // ==================================================
  // 11. REGION FILTERS
  // ==================================================

  filterRoot.addEventListener("click", (event) => {
    const button = event.target.closest("[data-code-filter]");
    if (!button || !filterRoot.contains(button)) return;

    activeRegion = button.dataset.codeFilter;

    filterRoot.querySelectorAll("[data-code-filter]").forEach((candidate) => {
      const isActive = candidate === button;
      candidate.classList.toggle("active", isActive);
      candidate.setAttribute("aria-pressed", String(isActive));
    });

    render();
  });

  // ==================================================
  // 12. COPY CODE (WITH SECURE / LEGACY FALLBACK)
  // ==================================================

  listRoot.addEventListener("click", async (event) => {
    if (event.target.closest("[data-retry-data]")) {
      loadData();
      return;
    }

    const copyButton = event.target.closest("[data-copy]");

    if (!copyButton) return;

    const codeText = copyButton.dataset.copy;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(codeText);
      } else {
        // Fallback for non-HTTPS or older local environments
        const textarea = document.createElement("textarea");
        textarea.value = codeText;
        textarea.style.position = "fixed"; // Avoid scrolling to bottom
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }

      copyButton.textContent = "Copied";
    } catch {
      copyButton.textContent = "Copy failed";
    }

    window.setTimeout(() => {
      if (copyButton.isConnected) {
        copyButton.textContent = "Copy";
      }
    }, 1500);
  });

  // ==================================================
  // END
  // ==================================================
})();
