(() => {
  const searchInput = document.getElementById("service-search");
  const status = document.getElementById("service-results-status");
  const emptyState = document.querySelector("[data-service-empty]");
  const cards = [...document.querySelectorAll("[data-service-card]")];
  const filterButtons = [
    ...document.querySelectorAll("[data-service-filter]"),
  ];

  if (!searchInput || !status || !emptyState || !cards.length || !filterButtons.length) {
    console.error("The service catalog controls could not be initialized.");
    return;
  }

  const normalize = (value) =>
    String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase()
      .replace(/\bc\+\+/g, "cplusplus")
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .replace(/\s+/g, " ");
  const categoryNames = new Map(
    filterButtons.map((button) => [
      button.dataset.serviceFilter,
      button.textContent.trim(),
    ]),
  );
  let activeCategory = "all";

  function updateCatalog() {
    const query = normalize(searchInput.value);
    let visibleCount = 0;

    cards.forEach((card) => {
      const matchesCategory =
        activeCategory === "all" ||
        card.dataset.serviceCategory === activeCategory;
      const matchesSearch =
        !query || normalize(card.textContent).includes(query);
      const visible = matchesCategory && matchesSearch;
      card.hidden = !visible;
      if (visible) visibleCount += 1;
    });

    emptyState.hidden = visibleCount > 0;
    if (visibleCount === 0) {
      status.textContent = "No services match these filters. Try another category or search term.";
    } else if (activeCategory === "all" && !query) {
      status.textContent = `Showing all ${visibleCount} services.`;
    } else {
      const categoryName = categoryNames.get(activeCategory);
      const categorySuffix =
        activeCategory === "all" ? "" : ` in ${categoryName}`;
      status.textContent = query
        ? `Showing ${visibleCount} matching service${visibleCount === 1 ? "" : "s"}${categorySuffix}.`
        : `Showing ${visibleCount} ${categoryName.toLocaleLowerCase()} service${visibleCount === 1 ? "" : "s"}.`;
    }
  }

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activeCategory = button.dataset.serviceFilter;
      filterButtons.forEach((filterButton) => {
        filterButton.setAttribute(
          "aria-pressed",
          String(filterButton === button),
        );
      });
      updateCatalog();
    });
  });

  searchInput.addEventListener("input", updateCatalog);
  updateCatalog();
})();
