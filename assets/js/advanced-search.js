(() => {
  const form = document.querySelector("#advanced-search-form");
  const input = document.querySelector("#advanced-search-query");
  const category = document.querySelector("#advanced-search-category");
  const clearButton = document.querySelector("#advanced-search-clear");
  const status = document.querySelector("#advanced-search-status");
  const results = document.querySelector("#advanced-search-results");

  if (!form || !input || !category || !clearButton || !status || !results) {
    console.error("The advanced search page is missing required elements.");
    return;
  }

  let matches = [];
  let totalPages = 0;
  let requestId = 0;
  let debounceTimer;

  function updateUrl() {
    const url = new URL(window.location.href);
    if (input.value.trim()) url.searchParams.set("q", input.value.trim());
    else url.searchParams.delete("q");
    if (category.value !== "all") {
      url.searchParams.set("type", category.value);
    } else {
      url.searchParams.delete("type");
    }
    window.history.replaceState(null, "", url);
  }

  function createResult(result) {
    const article = document.createElement("article");
    article.className = "advanced-search-result";

    const type = document.createElement("span");
    type.className = "advanced-search-result-type";
    type.textContent = result.type;

    const heading = document.createElement("h3");
    heading.textContent = result.title;

    const excerpt = document.createElement("p");
    excerpt.textContent = result.excerpt || result.description;

    const link = document.createElement("a");
    link.href = result.url;
    link.textContent = "Open page";

    article.append(type, heading, excerpt, link);
    return article;
  }

  function renderMatches(query) {
    const filtered = category.value === "all"
      ? matches
      : matches.filter((result) => result.type === category.value);
    results.replaceChildren(...filtered.map(createResult));

    if (!query) {
      status.textContent = `${totalPages} site pages are ready to search.`;
      return;
    }
    status.textContent = filtered.length
      ? `${filtered.length} result${filtered.length === 1 ? "" : "s"}${category.value === "all" ? "" : ` in ${category.selectedOptions[0].textContent.toLowerCase()}`}.`
      : "No matching pages. Try a broader search or another category.";
  }

  async function search({ scrollToFirstResult = false } = {}) {
    const query = input.value.trim();
    const currentRequest = ++requestId;
    updateUrl();

    if (!query) {
      matches = [];
      renderMatches("");
      return;
    }

    status.textContent = "Searching all site pages...";
    try {
      matches = await window.MobExtraSearch.search(query, 100);
      if (currentRequest === requestId) {
        renderMatches(query);
        const firstResult = results.firstElementChild;
        if (scrollToFirstResult && firstResult) {
          firstResult.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    } catch (error) {
      console.error("The advanced site search failed.", error);
      if (currentRequest === requestId) {
        status.textContent =
          "Search is temporarily unavailable. Please reload the page and try again.";
        results.replaceChildren();
      }
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    window.clearTimeout(debounceTimer);
    input.blur();
    search({ scrollToFirstResult: true });
  });

  input.addEventListener("input", () => {
    requestId += 1;
    window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(search, 120);
  });

  category.addEventListener("change", () => {
    updateUrl();
    if (input.value.trim()) renderMatches(input.value.trim());
  });

  clearButton.addEventListener("click", () => {
    requestId += 1;
    window.clearTimeout(debounceTimer);
    input.value = "";
    category.value = "all";
    matches = [];
    updateUrl();
    renderMatches("");
    input.focus();
  });

  const params = new URLSearchParams(window.location.search);
  input.value = params.get("q") || "";
  if ([...category.options].some((option) => option.value === params.get("type"))) {
    category.value = params.get("type");
  }

  if (!window.MobExtraSearch) {
    console.error("The shared site search engine was not loaded.");
    status.textContent =
      "Search is temporarily unavailable. Please reload the page and try again.";
    return;
  }

  window.MobExtraSearch.indexStatus
    .then((indexStatus) => {
      totalPages = indexStatus.pageCount;
      if (!indexStatus.fullTextAvailable) {
        status.textContent =
          "The full-text index is unavailable; results may be limited.";
      } else {
        renderMatches("");
      }
      if (input.value.trim()) search();
    })
    .catch((error) => {
      console.error("The full-text search index could not be prepared.", error);
      status.textContent =
        "Search is temporarily unavailable. Please reload the page and try again.";
    });
})();
