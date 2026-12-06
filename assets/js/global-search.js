(() => {
  const STOP_WORDS = new Set([
    "a",
    "an",
    "and",
    "for",
    "how",
    "in",
    "is",
    "of",
    "on",
    "the",
    "to",
    "what",
    "with",
  ]);
  const normalize = (value) =>
    String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase()
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .replace(/\s+/g, " ");
  const synonymGroups = [
    ["codm", "call of duty mobile", "call of duty", "cod mobile"],
    ["mlbb", "mobile legends bang bang", "mobile legends"],
    [
      "test server",
      "public test build",
      "public test builds",
      "test build",
      "ptb",
      "advanced server",
      "beta server",
      "beta build",
    ],
    [
      "redeem code",
      "redeem codes",
      "redemption codes",
      "promo code",
      "promo codes",
      "gift codes",
    ],
    [
      "ign",
      "name formatter",
      "player name",
      "player names",
      "nickname",
      "username",
      "game name",
    ],
    [
      "px rem",
      "px to rem",
      "pixel to rem",
      "pixels to rem",
      "css unit converter",
      "clamp",
      "responsive clamp",
    ],
  ].map((group) => group.map(normalize));

  function tokens(value) {
    return normalize(value)
      .split(" ")
      .filter((token) => token && !STOP_WORDS.has(token));
  }

  function oneEditAway(left, right) {
    if (left === right) return true;
    if (Math.abs(left.length - right.length) > 1) return false;
    if (left.length === right.length) {
      const differences = [];
      for (let index = 0; index < left.length; index += 1) {
        if (left[index] !== right[index]) differences.push(index);
      }
      if (
        differences.length === 2 &&
        differences[1] === differences[0] + 1 &&
        left[differences[0]] === right[differences[1]] &&
        left[differences[1]] === right[differences[0]]
      ) {
        return true;
      }
      if (differences.length > 1) return false;
    }

    let leftIndex = 0;
    let rightIndex = 0;
    let edits = 0;
    while (leftIndex < left.length && rightIndex < right.length) {
      if (left[leftIndex] === right[rightIndex]) {
        leftIndex += 1;
        rightIndex += 1;
        continue;
      }
      edits += 1;
      if (edits > 1) return false;
      if (left.length > right.length) leftIndex += 1;
      else if (right.length > left.length) rightIndex += 1;
      else {
        leftIndex += 1;
        rightIndex += 1;
      }
    }
    return edits + (leftIndex < left.length || rightIndex < right.length ? 1 : 0) <= 1;
  }

  function phraseMatches(query, phrase) {
    if (!query || !phrase) return false;
    if (
      query === phrase ||
      query.includes(phrase) ||
      (query.length >= 4 && phrase.includes(query))
    ) {
      return true;
    }
    const queryWords = query.split(" ");
    const phraseWords = phrase.split(" ");
    return (
      queryWords.length === phraseWords.length &&
      queryWords.every(
        (word, index) =>
          word === phraseWords[index] ||
          (word.length >= 4 && oneEditAway(word, phraseWords[index])),
      )
    );
  }

  function queryVariants(query) {
    const normalized = normalize(query);
    const core = tokens(normalized).join(" ");
    const variants = new Set([normalized, core]);
    synonymGroups.forEach((group) => {
      if (
        group.some(
          (phrase) =>
            phraseMatches(normalized, phrase) || phraseMatches(core, phrase),
        )
      ) {
        group.forEach((phrase) => variants.add(phrase));
      }
    });
    return [...variants].filter(Boolean);
  }

  function toDocument(page) {
    if (!page || typeof page.url !== "string") return null;
    const url = new URL(page.url, window.siteBase || window.location.href);
    const label =
      page.homeCardTitle ||
      page.directoryTitle ||
      page.label ||
      page.title ||
      "MOB EXTRA resource";
    const description = String(page.description || "").trim();
    const content = String(page.content || "").trim();
    const category = String(
      page.directoryCategory || page.parentFolder || page.section || "",
    )
      .replace(/\//g, " · ")
      .toLocaleUpperCase();
    const categoryPath = String(
      page.directoryCategory || page.parentFolder || page.section || "",
    )
      .split("/")
      .filter(Boolean)
      .map(normalize)
      .join("/");
    const alternateTitles = normalize(
      [page.label, page.homeCardTitle, page.directoryTitle].join(" "),
    );
    const descriptionText = normalize(description);
    const searchable = normalize(
      [
        label,
        page.label,
        page.homeCardTitle,
        page.directoryTitle,
        description,
        page.directoryCategory,
        page.parentFolder,
        page.section,
        content,
        url.pathname,
      ].join(" "),
    );
    return {
      key: `${url.origin}${url.pathname}${url.search}`,
      url: url.href,
      pathname: url.pathname,
      title: label,
      description,
      category,
      section: String(page.section || ""),
      categoryPath,
      type: String(page.searchCategory || "Other pages"),
      titleText: normalize(label),
      alternateTitles,
      descriptionText,
      content,
      contentText: normalize(content),
      searchable,
      words: new Set(searchable.split(" ")),
      titleWords: new Set(normalize(label).split(" ")),
      contentWords: new Set(normalize(content).split(" ")),
    };
  }

  function localDocuments() {
    return [...document.querySelectorAll("[data-directory-card]")].flatMap(
      (card) => {
        const link = card.querySelector("a[href]");
        const heading = card.querySelector("h2, h3");
        if (!link || !heading) return [];
        const directory = card.closest("[data-static-directory]");
        const document = toDocument({
          label: heading.textContent.trim(),
          description: card.querySelector("p")?.textContent.trim() || "",
          directoryCategory: directory?.dataset.staticDirectory || "",
          section:
            directory?.dataset.globalSearchScope === "tools" ? "tools" : "",
          url: link.href,
        });
        return document ? [document] : [];
      },
    );
  }

  function searchScopeFor(directory) {
    if (directory?.dataset.globalSearchScope === "tools") return "tools";

    const categoryPath = String(directory?.dataset.staticDirectory || "")
      .split("/")
      .filter(Boolean)
      .map(normalize)
      .join("/");
    if (!categoryPath) return null;

    const pathSegments = window.location.pathname
      .split("/")
      .filter(Boolean);
    const scopeSegments = categoryPath.split("/");
    let scopeIndex = -1;
    for (let index = 0; index <= pathSegments.length - scopeSegments.length; index += 1) {
      if (
        scopeSegments.every(
          (segment, offset) =>
            normalize(pathSegments[index + offset]) === segment,
        )
      ) {
        scopeIndex = index;
      }
    }

    if (scopeIndex >= 0) {
      return `/${pathSegments
        .slice(0, scopeIndex + scopeSegments.length)
        .join("/")}/`;
    }

    const pagesIndex = pathSegments.lastIndexOf("pages");
    if (pagesIndex >= 0) {
      return `/${pathSegments
        .slice(0, pagesIndex + 1)
        .concat(scopeSegments)
        .join("/")}/`;
    }
    return null;
  }

  async function loadFullTextIndex() {
    const response = await fetch(
      new URL("assets/data/search-index.json", window.siteBase),
      { cache: "no-cache" },
    );
    if (!response.ok) {
      throw new Error(
        `Full-text search index unavailable (HTTP ${response.status}).`,
      );
    }
    const generated = await response.json();
    if (generated.version !== 1 || !Array.isArray(generated.pages)) {
      throw new Error("The full-text search index has an unsupported format.");
    }
    return generated.pages;
  }

  const localIndex = localDocuments();
  const catalogPromise = window.siteCatalogReady;
  const catalogReady = Promise.resolve(
    catalogPromise && typeof catalogPromise.then === "function"
      ? catalogPromise
      : [],
  ).catch((error) => {
    console.error("The shared site catalog could not be loaded.", error);
    return [];
  });
  const fullTextReady = loadFullTextIndex()
    .then((pages) => ({ pages, available: pages.length > 0 }))
    .catch((error) => {
      console.error("The full-text site search index could not be loaded.", error);
      return { pages: [], available: false };
    });
  const indexReady = Promise.all([catalogReady, fullTextReady]).then(
    ([pages, fullTextIndex]) => {
      if (!Array.isArray(pages)) {
        throw new Error("The shared site catalog is not a page list.");
      }
      const documents = new Map();
      [...fullTextIndex.pages, ...pages, ...localIndex].forEach((page) => {
        const document = toDocument(page);
        if (document && !documents.has(document.key)) {
          documents.set(document.key, document);
        }
      });
      return {
        documents: [...documents.values()],
        fullTextAvailable: fullTextIndex.available,
      };
    },
  );
  const documentsReady = indexReady.then((index) => index.documents);

  function rankDocuments(index, query) {
    const normalized = normalize(query);
    const queryTokens = tokens(query);
    if (!normalized || !queryTokens.length) return [];
    const variants = queryVariants(query);

    return index
      .map((document) => {
        let score = 0;
        const titleFields = [document.titleText, document.alternateTitles];
        const phraseFields = [
          ...titleFields,
          document.descriptionText,
          document.contentText,
        ];
        const exactTitleMatch = titleFields.some((field) =>
          field.includes(normalized),
        );
        const exactDescriptionMatch =
          document.descriptionText.includes(normalized);
        const exactContentMatch = document.contentText.includes(normalized);
        const synonymMatches = variants
          .filter(
            (variant) =>
              variant !== normalized &&
              variant !== tokens(normalized).join(" "),
          )
          .filter((variant) =>
            phraseFields.some((field) => field.includes(variant)),
          );
        let matchedTokens = 0;

        if (document.titleText === normalized) score += 20;
        else if (document.titleText.includes(normalized)) score += 14;
        if (document.alternateTitles.includes(normalized)) score += 11;
        if (exactDescriptionMatch) score += 7;
        else if (exactContentMatch) score += 4;
        else if (document.searchable.includes(normalized)) score += 2;

        synonymMatches.forEach((variant) => {
          if (document.titleText.includes(variant)) score += 8;
          else if (document.alternateTitles.includes(variant)) score += 6;
          else if (document.descriptionText.includes(variant)) score += 4;
          else if (document.contentText.includes(variant)) score += 2;
        });

        queryTokens.forEach((token) => {
          if (document.titleWords.has(token)) {
            score += 4;
            matchedTokens += 1;
          } else if (document.alternateTitles.split(" ").includes(token)) {
            score += 3;
            matchedTokens += 1;
          } else if (document.descriptionText.split(" ").includes(token)) {
            score += 1.5;
            matchedTokens += 1;
          } else if (document.contentWords.has(token)) {
            score += 1;
            matchedTokens += 1;
          } else if (document.words.has(token)) {
            score += 0.5;
            matchedTokens += 1;
          } else if (token.length >= 4) {
            const titleMatch = [...document.titleWords].some((word) =>
              oneEditAway(token, word),
            );
            const alternateMatch =
              !titleMatch &&
              document.alternateTitles
                .split(" ")
                .some((word) => oneEditAway(token, word));
            const descriptionMatch =
              !titleMatch &&
              !alternateMatch &&
              document.descriptionText
                .split(" ")
                .some((word) => oneEditAway(token, word));
            if (titleMatch) {
              score += 2.5;
              matchedTokens += 1;
            } else if (alternateMatch || descriptionMatch) {
              score += 1;
              matchedTokens += 1;
            }
          }
        });

        if (
          queryTokens.length > 1 &&
          matchedTokens < queryTokens.length &&
          !exactTitleMatch &&
          !exactDescriptionMatch &&
          !exactContentMatch &&
          !synonymMatches.length
        ) {
          score = 0;
        }

        return { document, score };
      })
      .filter((result) => result.score > 0)
      .sort(
        (left, right) =>
          right.score - left.score ||
          left.document.title.localeCompare(right.document.title),
      )
      .map((result) => result.document);
  }

  function excerptFor(document, query) {
    const source = document.content || document.description;
    if (!source) return document.description;
    if (normalize(document.description).includes(normalize(query))) {
      return document.description;
    }
    const sourceLower = source.toLocaleLowerCase();
    const matchPosition = tokens(query)
      .map((token) => sourceLower.indexOf(token))
      .filter((position) => position >= 0)
      .sort((left, right) => left - right)[0];
    let start = Math.max(0, (matchPosition ?? 0) - 70);
    if (start > 0) {
      const boundary = source.lastIndexOf(" ", start);
      if (boundary >= 0) start = boundary + 1;
    }
    let end = Math.min(source.length, start + 230);
    if (end < source.length) {
      const boundary = source.lastIndexOf(" ", end);
      if (boundary > (matchPosition ?? 0)) end = boundary;
    }
    return `${start > 0 ? "… " : ""}${source.slice(start, end).trim()}${end < source.length ? " …" : ""}`;
  }

  function search(query, limit = 8, scopePath = null) {
    const maxResults = Math.max(1, Math.min(Number(limit) || 8, 100));
    return indexReady.then(({ documents }) => {
      const scopedIndex = scopePath
        ? scopePath === "tools"
          ? documents.filter((document) => document.section === "tools")
          : documents.filter((document) => document.pathname.startsWith(scopePath))
        : documents;
      return rankDocuments(scopedIndex, query)
        .slice(0, maxResults)
        .map((document) => ({
          title: document.title,
          description: document.description,
          excerpt: excerptFor(document, query),
          category: document.category,
          type: document.type,
          url: document.url,
        }));
    });
  }

  window.MobExtraSearch = Object.freeze({
    dictionary: Object.freeze(synonymGroups.map((group) => Object.freeze(group))),
    ready: documentsReady,
    indexStatus: indexReady.then(({ documents, fullTextAvailable }) => ({
      pageCount: documents.length,
      fullTextAvailable,
    })),
    search,
  });

  function createResultCard(result) {
    const article = document.createElement("article");
    article.className = "tool-card directory-card global-search-result";
    const category = document.createElement("span");
    category.className = "category-label";
    category.textContent = result.category || "MOB EXTRA";
    const heading = document.createElement("h2");
    heading.textContent = result.title;
    const description = document.createElement("p");
    description.textContent =
      result.description.length > 180
        ? `${result.description.slice(0, 177).trimEnd()}...`
        : result.description;
    const link = document.createElement("a");
    link.className = "text-link";
    link.href = result.url;
    link.textContent = "Open resource";
    article.append(category, heading, description, link);
    return article;
  }

  function attachSearch(input, instance) {
    const directory = input.closest("[data-static-directory]");
    const scopePath = searchScopeFor(directory);
    const label = input.closest(".directory-search") || input;
    const results = document.createElement("section");
    const status = document.createElement("p");
    const resultGrid = document.createElement("div");
    const resultId = `global-search-results-${instance}`;
    results.id = resultId;
    results.className = "global-search-results";
    results.setAttribute("aria-label", "Site search results");
    results.hidden = true;
    status.className = "global-search-status";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    resultGrid.className = "global-search-result-grid";
    results.append(status, resultGrid);
    label.insertAdjacentElement("afterend", results);
    input.setAttribute("aria-controls", resultId);
    input.setAttribute("aria-expanded", "false");

    const fallbackCards = directory
      ? [
          ...directory.querySelectorAll(
            "[data-directory-card], .directory-empty",
          ),
        ]
      : [];
    const originalHiddenState = fallbackCards.map((card) => card.hidden);
    let requestId = 0;

    input.addEventListener("input", () => {
      const query = input.value.trim();
      const currentRequest = ++requestId;
      if (!query) {
        results.hidden = true;
        input.setAttribute("aria-expanded", "false");
        fallbackCards.forEach((card, index) => {
          card.hidden = originalHiddenState[index];
        });
        resultGrid.replaceChildren();
        return;
      }

      fallbackCards.forEach((card) => {
        card.hidden = true;
      });
      results.hidden = false;
      input.setAttribute("aria-expanded", "true");
      status.textContent = scopePath
        ? "Searching this section..."
        : "Searching all MOB EXTRA resources...";
      resultGrid.replaceChildren();

      search(query, 6, scopePath)
        .then((matches) => {
          if (currentRequest !== requestId) return;
          resultGrid.replaceChildren(...matches.map(createResultCard));
          status.textContent = matches.length
            ? `${matches.length} relevant resource${matches.length === 1 ? "" : "s"} found ${scopePath ? "in this section" : "across MOB EXTRA"}.`
            : `No matching resources${scopePath ? " in this section" : ""}. Try another search.`;
        })
        .catch((error) => {
          console.error("The global search request failed.", error);
          if (currentRequest !== requestId) return;
          status.textContent =
            "Search is temporarily unavailable. Please reload the page and try again.";
        });
    });
  }

  document
    .querySelectorAll("[data-global-search], [data-directory-filter]")
    .forEach((input, index) => attachSearch(input, index + 1));
})();
