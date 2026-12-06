// ==========================================
// DYNAMIC FILTER & VIEW ALL FOR RECENT BUILDS
// Reads existing .build-card elements in DOM,
// auto-collects filter options, and manages
// initial 3-card preview vs. View All state.
// ==========================================

(() => {
  const INITIAL_VISIBLE_COUNT = 3;

  function normalizeText(value) {
    return (value || "").replace(/\s+/g, " ").trim();
  }

  function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function renderSharedProject(projectRecord) {
    const { project, assetBaseUrl, repositoryNumber } = projectRecord;
    const card = createElement("article", "build-card");
    const completedDate = new Date(`${project.completed}-01T00:00:00Z`);
    const completedLabel = completedDate.toLocaleDateString(undefined, {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
    const scope = project.scope.join(" · ");

    card.setAttribute("aria-busy", "false");
    card.dataset.category = project.type;
    card.dataset.location = project.location;
    card.dataset.budget = project.budget.display;
    card.dataset.year = project.completed.slice(0, 4);
    card.dataset.scope = scope;
    card.dataset.sharedRepository = String(repositoryNumber);

    const media = createElement("div", "build-media");
    const gallery = createElement("div", "build-image-gallery");
    const imageNames = [
      ...new Set([project.coverImage, ...project.images]),
    ];
    gallery.setAttribute(
      "aria-label",
      `${project.title} project photos, ${imageNames.length} images`,
    );
    const imageLinks = imageNames.map((imageName, index) => {
      const imageUrl = new URL(
        encodeURIComponent(imageName),
        assetBaseUrl,
      ).href;
      const link = createElement("a", "build-gallery-item");
      link.href = imageUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.setAttribute(
        "aria-label",
        `Open project image ${index + 1} of ${imageNames.length} for ${project.title}`,
      );

      const image = createElement("img");
      image.src = imageUrl;
      image.alt = `${project.title} project image ${index + 1}`;
      image.loading = index === 0 ? "eager" : "lazy";
      image.decoding = "async";
      const photoLabel = createElement(
        "span",
        "build-gallery-item-label",
        index === 0 ? `Main Photo · 1 / ${imageNames.length}` : `Photo ${index + 1}`,
      );
      photoLabel.setAttribute("aria-hidden", "true");
      link.append(image, photoLabel);
      return link;
    });

    const heroLink = imageLinks[0];
    heroLink.classList.add("build-gallery-cover");
    const galleryTabs = createElement("nav", "build-project-tabs");
    galleryTabs.setAttribute("aria-label", `${project.title} project sections`);
    const photosTab = createElement(
      "button",
      "build-project-tab is-active",
      `All Photos (${imageLinks.length})`,
    );
    photosTab.type = "button";
    photosTab.setAttribute("aria-pressed", "true");
    const detailsTab = createElement(
      "button",
      "build-project-tab",
      "Project Details",
    );
    detailsTab.type = "button";
    detailsTab.setAttribute("aria-pressed", "false");
    galleryTabs.append(photosTab, detailsTab);

    const thumbnails = createElement("div", "build-gallery-thumbnails");
    imageLinks.slice(1).forEach((link, index) => {
      link.classList.add("build-gallery-thumbnail");
      const image = link.querySelector("img");
      if (image) image.alt = `${project.title} project image ${index + 2}`;
      thumbnails.append(link);
    });
    const heroStage = createElement("div", "build-gallery-stage");
    heroStage.append(heroLink, thumbnails);

    const status = createElement("span", "build-status");
    const statusIcon = createElement("i", "fa-solid fa-circle-check");
    statusIcon.setAttribute("aria-hidden", "true");
    status.append(statusIcon, document.createTextNode(` ${project.status}`));

    const content = createElement("div", "build-content");
    const projectLabel = createElement(
      "p",
      "build-project-label",
      "PROJECT CASE STUDY",
    );
    const kicker = createElement("div", "build-kicker-line");
    kicker.append(
      createElement("span", "", project.type),
      createElement("span", "", `${project.area.value} ${project.area.unit}`),
    );
    const projectTitle = createElement(
      "h3",
      "build-project-title",
      project.title,
    );
    const headingCopy = createElement("div", "build-project-heading-copy");
    headingCopy.append(
      projectLabel,
      kicker,
      projectTitle,
    );
    const heading = createElement("div", "build-project-heading");
    heading.append(headingCopy, status);

    content.append(
      createElement("p", "build-summary", project.description),
    );

    const metadata = createElement("div", "build-meta-grid");
    [
      ["Location", project.location],
      ["Budget", project.budget.display],
      ["Finished", completedLabel],
      ["Scope", scope],
    ].forEach(([label, value]) => {
      const cell = createElement("div", "meta-cell");
      cell.append(createElement("span", "", label), createElement("strong", "", value));
      metadata.append(cell);
    });

    const footer = createElement("div", "build-footer");
    footer.append(createElement("span", "build-note", project.qualityAssurance));
    const inquire = createElement("a", "build-inquire-link");
    inquire.href = "#contact";
    inquire.append(
      document.createTextNode("Inquire "),
      createElement("i", "fa-solid fa-arrow-right"),
    );
    inquire.querySelector("i").setAttribute("aria-hidden", "true");
    footer.append(inquire);
    content.append(metadata, footer);

    gallery.append(heroStage, galleryTabs);
    media.append(gallery);
    card.append(heading, media, content);

    let detailsHighlight;
    let galleryHighlights = [];
    function zoomGalleryPhotos() {
      if (
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        return;
      }

      galleryHighlights.forEach((animation) => animation.cancel());
      galleryHighlights = imageLinks
        .map((link) => link.querySelector("img"))
        .filter((image) => image && typeof image.animate === "function")
        .map((image) =>
          image.animate(
            [
              { transform: "scale(1)" },
              { transform: "scale(1.055)", offset: 0.18 },
              { transform: "scale(1.055)", offset: 0.74 },
              { transform: "scale(1)" },
            ],
            {
              duration: 1500,
              easing: "cubic-bezier(0.2, 0.65, 0.3, 1)",
            },
          ),
        );
    }

    photosTab.addEventListener("click", () => {
      galleryTabs
        .querySelectorAll(".build-project-tab")
        .forEach((tab) => tab.classList.toggle("is-active", tab === photosTab));
      photosTab.setAttribute("aria-pressed", "true");
      detailsTab.setAttribute("aria-pressed", "false");
      thumbnails.scrollIntoView({ behavior: "smooth", block: "nearest" });
      zoomGalleryPhotos();
    });
    detailsTab.addEventListener("click", () => {
      galleryTabs
        .querySelectorAll(".build-project-tab")
        .forEach((tab) => tab.classList.toggle("is-active", tab === detailsTab));
      photosTab.setAttribute("aria-pressed", "false");
      detailsTab.setAttribute("aria-pressed", "true");
      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      content.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "nearest",
      });

      if (prefersReducedMotion || typeof content.animate !== "function") return;

      detailsHighlight?.cancel();
      detailsHighlight = content.animate(
        [
          { transform: "scale(1)" },
          { transform: "scale(1.015)", offset: 0.18 },
          { transform: "scale(1.015)", offset: 0.74 },
          { transform: "scale(1)" },
        ],
        {
          duration: 1500,
          easing: "cubic-bezier(0.2, 0.65, 0.3, 1)",
        },
      );
    });

    return card;
  }

  async function loadSharedProjects() {
    const ownerId = document
      .querySelector('meta[name="shared-portfolio-owner"]')
      ?.getAttribute("content");
    const section = document.querySelector("#finished-projects");
    const grid = section?.querySelector("[data-shared-portfolio-projects]");
    const status = section?.querySelector("[data-project-load-status]");
    if (!section || !grid) {
      console.error("The shared portfolio project grid is missing.");
      return;
    }

    grid.replaceChildren();

    function showStatus(message, className = "build-data-note") {
      if (!status) return;
      status.className = className;
      status.textContent = message;
      status.hidden = false;
    }

    if (!ownerId) {
      showStatus(
        "This portfolio is missing its shared repository owner setting.",
        "build-data-error",
      );
      return;
    }

    try {
      if (!window.MobExtraDataClient) {
        throw new Error("The shared data client is not loaded.");
      }
      const result =
        await window.MobExtraDataClient.loadPortfolioProjects(ownerId);
      if (!result.projects.length) {
        showStatus("No projects have been published to this portfolio yet.");
        return;
      }

      grid.replaceChildren(...result.projects.map(renderSharedProject));
      grid.hidden = false;
      if (result.errors.length) {
        showStatus(
          `${result.projects.length} project${result.projects.length === 1 ? "" : "s"} loaded. Some shared project records could not be loaded.`,
        );
      } else if (status) {
        status.hidden = true;
      }
    } catch (error) {
      console.error("Shared portfolio projects could not be loaded.", error);
      showStatus(
        "Project folders or details are temporarily unavailable. Please reload the page and try again.",
        "build-data-error",
      );
    }
  }

  function createProjectDetailViewer() {
    const dialog = createElement("dialog", "project-detail-dialog");
    dialog.setAttribute("aria-label", "Project details and photo gallery");

    const scrollArea = createElement("div", "project-detail-scroll");
    const header = createElement("header", "project-detail-header");
    const titleBlock = createElement("div", "project-detail-title-block");
    const subtitle = createElement("p", "project-detail-subtitle");
    const title = createElement("h2", "project-detail-title");
    titleBlock.append(subtitle, title);

    const closeButton = createElement("button", "project-detail-close");
    closeButton.type = "button";
    closeButton.setAttribute("aria-label", "Close project details");
    const closeIcon = createElement("i", "fa-solid fa-xmark");
    closeIcon.setAttribute("aria-hidden", "true");
    closeButton.append(closeIcon);
    header.append(titleBlock, closeButton);

    const facts = createElement("div", "project-detail-facts");
    const heroStage = createElement("div", "project-detail-hero");
    const previousButton = createElement(
      "button",
      "project-detail-image-control project-detail-previous",
    );
    previousButton.type = "button";
    previousButton.setAttribute("aria-label", "Previous project photo");
    const previousIcon = createElement("i", "fa-solid fa-chevron-left");
    previousIcon.setAttribute("aria-hidden", "true");
    previousButton.append(previousIcon);

    const heroImage = createElement("img", "project-detail-hero-image");
    heroImage.alt = "";
    const imageCaption = createElement("span", "project-detail-image-caption");
    const nextButton = createElement(
      "button",
      "project-detail-image-control project-detail-next",
    );
    nextButton.type = "button";
    nextButton.setAttribute("aria-label", "Next project photo");
    const nextIcon = createElement("i", "fa-solid fa-chevron-right");
    nextIcon.setAttribute("aria-hidden", "true");
    nextButton.append(nextIcon);
    heroStage.append(
      previousButton,
      heroImage,
      imageCaption,
      nextButton,
    );

    const navigation = createElement("nav", "project-detail-tabs");
    navigation.setAttribute("aria-label", "Project details sections");
    const photosTab = createElement("button", "project-detail-tab");
    photosTab.type = "button";
    photosTab.dataset.scrollTarget = "photos";
    photosTab.classList.add("is-active");
    const detailsTab = createElement("button", "project-detail-tab");
    detailsTab.type = "button";
    detailsTab.dataset.scrollTarget = "overview";
    navigation.append(photosTab, detailsTab);

    const photosSection = createElement("section", "project-detail-photos");
    photosSection.id = "project-detail-photos";
    const thumbnails = createElement("div", "project-detail-thumbnails");
    photosSection.append(thumbnails);

    const overview = createElement("section", "project-detail-overview");
    overview.id = "project-detail-overview";
    const overviewHeading = createElement("h3");
    const overviewIcon = createElement("i", "fa-regular fa-file-lines");
    overviewIcon.setAttribute("aria-hidden", "true");
    overviewHeading.append(overviewIcon, document.createTextNode(" Project Overview"));
    const description = createElement("p", "project-detail-description");
    const overviewGrid = createElement("dl", "project-detail-overview-grid");
    overview.append(overviewHeading, description, overviewGrid);

    scrollArea.append(header, facts, heroStage, navigation, photosSection, overview);

    const footer = createElement("footer", "project-detail-footer");
    const inquireLink = createElement(
      "a",
      "project-detail-inquire",
      "Inquire About This Project",
    );
    inquireLink.href = "#contact";
    const inquireIcon = createElement("i", "fa-solid fa-arrow-right");
    inquireIcon.setAttribute("aria-hidden", "true");
    inquireLink.append(inquireIcon);
    footer.append(inquireLink);
    dialog.append(scrollArea, footer);
    document.body.append(dialog);

    const closeDuration = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches
      ? 0
      : 240;
    let galleryLinks = [];
    let thumbnailButtons = [];
    let currentIndex = 0;
    let opener = null;
    let closeTimer = 0;
    let isClosing = false;

    function readProjectDetails(card) {
      const meta = {};
      card.querySelectorAll(".build-meta-grid .meta-cell").forEach((cell) => {
        const label = normalizeText(
          cell.querySelector("span")?.textContent,
        ).toLowerCase();
        const value = normalizeText(
          cell.querySelector("strong")?.textContent,
        );
        if (label && value) meta[label] = value;
      });

      const kicker = Array.from(
        card.querySelectorAll(".build-kicker-line span"),
      ).map((item) => normalizeText(item.textContent));

      return {
        title: normalizeText(card.querySelector(".build-project-title")?.textContent),
        type: kicker[0] || "",
        area: kicker[1] || "",
        description: normalizeText(
          card.querySelector(".build-summary")?.textContent,
        ),
        status: normalizeText(card.querySelector(".build-status")?.textContent),
        location: meta.location || "",
        budget: meta.budget || "",
        finished: meta.finished || "",
        scope: meta.scope || "",
        qualityAssurance: normalizeText(
          card.querySelector(".build-note")?.textContent,
        ),
      };
    }

    function appendFact(label, value, isStatus = false) {
      if (!value) return;
      const fact = createElement(
        "span",
        isStatus ? "project-detail-fact is-status" : "project-detail-fact",
      );
      if (isStatus) {
        const icon = createElement("i", "fa-solid fa-circle-check");
        icon.setAttribute("aria-hidden", "true");
        fact.append(icon, document.createTextNode(` ${value}`));
      } else {
        fact.append(
          createElement("span", "project-detail-fact-label", `${label}:`),
          createElement("strong", "", value),
        );
      }
      facts.append(fact);
    }

    function appendOverviewItem(label, value) {
      if (!value) return;
      const item = createElement("div", "project-detail-overview-item");
      item.append(
        createElement("dt", "", label),
        createElement("dd", "", value),
      );
      overviewGrid.append(item);
    }

    function showCurrentImage() {
      const currentLink = galleryLinks[currentIndex];
      const thumbnail = currentLink.querySelector("img");
      heroImage.classList.remove("is-loaded");
      heroImage.src = currentLink.href;
      heroImage.alt = thumbnail?.alt || "Project photo";
      imageCaption.textContent = `Photo ${currentIndex + 1} of ${galleryLinks.length}`;
      previousButton.disabled = galleryLinks.length < 2;
      nextButton.disabled = galleryLinks.length < 2;
      thumbnailButtons.forEach((button) => {
        const isCurrent = Number(button.dataset.imageIndex) === currentIndex;
        button.classList.toggle("is-active", isCurrent);
        button.setAttribute("aria-pressed", String(isCurrent));
      });
    }

    function moveImage(direction) {
      if (galleryLinks.length < 2 || isClosing) return;
      currentIndex =
        (currentIndex + direction + galleryLinks.length) % galleryLinks.length;
      showCurrentImage();
    }

    function closeViewer() {
      if (!dialog.open || isClosing) return;
      isClosing = true;
      dialog.classList.remove("is-visible");
      closeTimer = window.setTimeout(() => {
        dialog.close();
        isClosing = false;
      }, closeDuration);
    }

    function populateViewer(link) {
      const card = link.closest(".build-card");
      const gallery = link.closest(".build-image-gallery");
      if (!card || !gallery) return false;
      galleryLinks = Array.from(
        gallery.querySelectorAll(".build-gallery-item"),
      );
      currentIndex = galleryLinks.indexOf(link);
      if (currentIndex < 0) return false;

      const project = readProjectDetails(card);
      title.textContent = project.title || "Project";
      subtitle.textContent = [project.type, project.area]
        .filter(Boolean)
        .join(" · ");
      photosTab.textContent = `All Photos (${galleryLinks.length})`;
      detailsTab.textContent = "Project Details";
      facts.replaceChildren();
      appendFact("", project.status, true);
      appendFact("Finished", project.finished);
      appendFact("Location", project.location);
      appendFact("Budget", project.budget);

      description.textContent = project.description;
      description.hidden = !project.description;
      overviewGrid.replaceChildren();
      appendOverviewItem("Project type", project.type);
      appendOverviewItem("Floor area", project.area);
      appendOverviewItem("Location", project.location);
      appendOverviewItem("Budget", project.budget);
      appendOverviewItem("Finished", project.finished);
      appendOverviewItem("Scope", project.scope);
      appendOverviewItem("Delivery", project.qualityAssurance);

      thumbnailButtons = [];
      thumbnails.replaceChildren();
      galleryLinks.forEach((photoLink, index) => {
        if (index === 0) return;
        const source = photoLink.querySelector("img");
        const button = createElement("button", "project-detail-thumbnail");
        button.type = "button";
        button.dataset.imageIndex = String(index);
        button.setAttribute(
          "aria-label",
          `Show project photo ${index + 1} of ${galleryLinks.length}`,
        );
        button.setAttribute("aria-pressed", "false");
        const thumbnailImage = createElement("img");
        thumbnailImage.src = source?.currentSrc || source?.src || photoLink.href;
        thumbnailImage.alt = "";
        thumbnailImage.loading = "lazy";
        thumbnailImage.decoding = "async";
        const thumbnailLabel = createElement(
          "span",
          "project-detail-thumbnail-label",
          `Photo ${index + 1}`,
        );
        button.append(thumbnailImage, thumbnailLabel);
        button.addEventListener("click", () => {
          currentIndex = index;
          showCurrentImage();
        });
        thumbnailButtons.push(button);
        thumbnails.append(button);
      });
      showCurrentImage();
      return true;
    }

    heroImage.addEventListener("load", () => {
      heroImage.classList.add("is-loaded");
    });
    heroImage.addEventListener("error", () => {
      heroImage.classList.add("is-loaded");
      imageCaption.textContent = "This project photo could not be loaded.";
    });
    closeButton.addEventListener("click", closeViewer);
    previousButton.addEventListener("click", () => moveImage(-1));
    nextButton.addEventListener("click", () => moveImage(1));
    navigation.addEventListener("click", (event) => {
      const button = event.target.closest("[data-scroll-target]");
      if (!button) return;
      navigation
        .querySelectorAll(".project-detail-tab")
        .forEach((tab) => tab.classList.toggle("is-active", tab === button));
      const targetId =
        button.dataset.scrollTarget === "overview"
          ? overview.id
          : photosSection.id;
      document.getElementById(targetId)?.scrollIntoView({
        behavior: closeDuration ? "smooth" : "auto",
        block: "start",
      });
    });
    inquireLink.addEventListener("click", (event) => {
      event.preventDefault();
      closeViewer();
      window.setTimeout(() => {
        history.replaceState(null, "", "#contact");
        document.querySelector("#contact")?.scrollIntoView({
          behavior: closeDuration ? "smooth" : "auto",
        });
      }, closeDuration + 20);
    });
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeViewer();
    });
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) closeViewer();
    });
    dialog.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        moveImage(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        moveImage(1);
      }
    });
    dialog.addEventListener("close", () => {
      window.clearTimeout(closeTimer);
      isClosing = false;
      opener?.focus({ preventScroll: true });
      opener = null;
    });

    return function openProjectDetails(link) {
      if (dialog.open || !populateViewer(link)) return;
      opener = link;
      scrollArea.scrollTop = 0;
      dialog.showModal();
      window.requestAnimationFrame(() => dialog.classList.add("is-visible"));
      closeButton.focus({ preventScroll: true });
    };
  }

  function initProjectDetailViewer() {
    const grid = document.querySelector(
      "#finished-projects [data-shared-portfolio-projects]",
    );
    if (!grid) return;

    const openProjectDetails = createProjectDetailViewer();
    grid.addEventListener("click", (event) => {
      const link = event.target.closest(".build-gallery-item");
      if (!link || !grid.contains(link)) return;
      event.preventDefault();
      openProjectDetails(link);
    });
  }

  function extractCardMeta(card) {
    const dataset = card.dataset || {};

    const kickerCategory = normalizeText(
      card.querySelector(".build-kicker-line span:first-child")?.textContent,
    );

    const metaCells = Array.from(
      card.querySelectorAll(".build-meta-grid .meta-cell"),
    );
    const metaMap = {};

    metaCells.forEach((cell) => {
      const label = normalizeText(
        cell.querySelector("span")?.textContent,
      ).toLowerCase();
      const val = normalizeText(cell.querySelector("strong")?.textContent);
      if (label && val) {
        metaMap[label] = val;
      }
    });

    const category = normalizeText(
      dataset.category || kickerCategory || "Uncategorized",
    );
    const location = normalizeText(
      dataset.location || metaMap["location"] || "",
    );
    const budget = normalizeText(dataset.budget || metaMap["budget"] || "");
    const finishedText = normalizeText(
      dataset.finished || metaMap["finished"] || "",
    );

    const yearMatch = (dataset.year || finishedText).match(/\b(19|20)\d{2}\b/);
    const year = normalizeText(dataset.year || (yearMatch ? yearMatch[0] : ""));

    const rawScope = normalizeText(dataset.scope || metaMap["scope"] || "");
    const scopeItems = rawScope
      .split(/[·,|/]+/)
      .map((item) => normalizeText(item))
      .filter(Boolean);

    const searchableText = normalizeText(card.textContent).toLowerCase();

    return {
      element: card,
      category,
      location,
      budget,
      year,
      scopeItems,
      searchableText,
    };
  }

  function createSelectControl({
    id,
    labelText,
    options,
    defaultLabel = "All",
  }) {
    const wrapper = document.createElement("div");
    wrapper.className = "filter-field";

    const label = document.createElement("label");
    label.setAttribute("for", id);
    label.textContent = labelText;

    const select = document.createElement("select");
    select.id = id;
    select.className = "filter-select";

    const allOpt = document.createElement("option");
    allOpt.value = "ALL";
    allOpt.textContent = `${defaultLabel} ${labelText}`;
    select.appendChild(allOpt);

    options.forEach((optValue) => {
      const option = document.createElement("option");
      option.value = optValue;
      option.textContent = optValue;
      select.appendChild(option);
    });

    wrapper.appendChild(label);
    wrapper.appendChild(select);

    return { wrapper, select };
  }

  function initRecentProjectsFilter() {
    const section = document.querySelector("#finished-projects");
    const grid = section?.querySelector(".builds-grid");
    if (!section || !grid) return;

    const cards = Array.from(grid.querySelectorAll(".build-card"));
    if (!cards.length) return;

    const records = cards.map(extractCardMeta);

    const uniqueCategories = Array.from(
      new Set(records.map((r) => r.category).filter(Boolean)),
    );

    const uniqueLocations = Array.from(
      new Set(records.map((r) => r.location).filter(Boolean)),
    ).sort((a, b) => a.localeCompare(b));

    const uniqueBudgets = Array.from(
      new Set(records.map((r) => r.budget).filter(Boolean)),
    );

    const uniqueYears = Array.from(
      new Set(records.map((r) => r.year).filter(Boolean)),
    ).sort((a, b) => Number(b) - Number(a));

    const uniqueScopes = Array.from(
      new Set(records.flatMap((r) => r.scopeItems).filter(Boolean)),
    ).sort((a, b) => a.localeCompare(b));

    // Prevent duplicate toolbar creation if re-initialized
    if (section.querySelector(".projects-toolbar")) return;

    const toolbar = document.createElement("div");
    toolbar.className = "projects-toolbar";
    toolbar.setAttribute("aria-label", "Filter recent projects");

    const topRow = document.createElement("div");
    topRow.className = "projects-filter-row";

    const categoryCtrl = createSelectControl({
      id: "filter-project-category",
      labelText: "Type",
      options: uniqueCategories,
    });

    const locationCtrl = createSelectControl({
      id: "filter-project-location",
      labelText: "Location",
      options: uniqueLocations,
    });

    const budgetCtrl = createSelectControl({
      id: "filter-project-budget",
      labelText: "Budget",
      options: uniqueBudgets,
    });

    const scopeCtrl = createSelectControl({
      id: "filter-project-scope",
      labelText: "Scope",
      options: uniqueScopes,
    });

    const yearCtrl = createSelectControl({
      id: "filter-project-year",
      labelText: "Year",
      options: uniqueYears,
    });

    const searchField = document.createElement("div");
    searchField.className = "filter-field filter-search-field";
    const searchLabel = document.createElement("label");
    searchLabel.setAttribute("for", "filter-project-search");
    searchLabel.textContent = "Search";
    const searchInput = document.createElement("input");
    searchInput.type = "search";
    searchInput.id = "filter-project-search";
    searchInput.className = "filter-input";
    searchInput.placeholder = "Project name, city, scope...";
    searchField.appendChild(searchLabel);
    searchField.appendChild(searchInput);

    topRow.appendChild(categoryCtrl.wrapper);
    topRow.appendChild(locationCtrl.wrapper);
    topRow.appendChild(budgetCtrl.wrapper);
    topRow.appendChild(scopeCtrl.wrapper);
    topRow.appendChild(yearCtrl.wrapper);
    topRow.appendChild(searchField);

    const pillsRow = document.createElement("div");
    pillsRow.className = "filter-pills-row";
    pillsRow.setAttribute("role", "group");
    pillsRow.setAttribute("aria-label", "Quick category filters");

    const pillButtons = [];
    const makePill = (labelText, value) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "filter-pill";
      btn.dataset.categoryValue = value;
      btn.textContent = labelText;
      if (value === "ALL") btn.classList.add("is-active");
      pillButtons.push(btn);
      pillsRow.appendChild(btn);
      return btn;
    };

    makePill("All Projects", "ALL");
    uniqueCategories.forEach((cat) => makePill(cat, cat));

    const metaBar = document.createElement("div");
    metaBar.className = "filter-meta-bar";

    const statusText = document.createElement("p");
    statusText.className = "filter-status-text";

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "filter-reset-btn";
    resetBtn.innerHTML = `<i class="fa-solid fa-rotate-left" aria-hidden="true"></i> Reset Filters`;
    resetBtn.hidden = true;

    metaBar.appendChild(statusText);
    metaBar.appendChild(resetBtn);

    toolbar.appendChild(topRow);
    toolbar.appendChild(pillsRow);
    toolbar.appendChild(metaBar);

    const emptyState = document.createElement("div");
    emptyState.className = "projects-empty-state";
    emptyState.hidden = true;
    emptyState.innerHTML = `
      <i class="fa-solid fa-folder-open" aria-hidden="true"></i>
      <h3>No matching projects found</h3>
      <p>Try clearing one or more filters to view other completed engineering builds.</p>
    `;

    const viewAllBar = document.createElement("div");
    viewAllBar.className = "projects-view-all-bar";

    const viewAllBtn = document.createElement("button");
    viewAllBtn.type = "button";
    viewAllBtn.className = "btn-view-all-projects";
    viewAllBtn.setAttribute("aria-expanded", "false");

    viewAllBar.appendChild(viewAllBtn);

    grid.parentNode.insertBefore(toolbar, grid);
    grid.parentNode.insertBefore(emptyState, grid.nextSibling);
    grid.parentNode.insertBefore(viewAllBar, emptyState.nextSibling);

    let showAllProjects = false;

    function hasActiveFilters() {
      return (
        categoryCtrl.select.value !== "ALL" ||
        locationCtrl.select.value !== "ALL" ||
        budgetCtrl.select.value !== "ALL" ||
        scopeCtrl.select.value !== "ALL" ||
        yearCtrl.select.value !== "ALL" ||
        normalizeText(searchInput.value).length > 0
      );
    }

    function syncCategoryPills() {
      const activeCat = categoryCtrl.select.value;
      pillButtons.forEach((btn) => {
        btn.classList.toggle(
          "is-active",
          btn.dataset.categoryValue === activeCat,
        );
      });
    }

    function render() {
      const selectedCategory = categoryCtrl.select.value;
      const selectedLocation = locationCtrl.select.value;
      const selectedBudget = budgetCtrl.select.value;
      const selectedScope = scopeCtrl.select.value;
      const selectedYear = yearCtrl.select.value;
      const query = normalizeText(searchInput.value).toLowerCase();

      const matchingRecords = records.filter((rec) => {
        if (selectedCategory !== "ALL" && rec.category !== selectedCategory) {
          return false;
        }
        if (selectedLocation !== "ALL" && rec.location !== selectedLocation) {
          return false;
        }
        if (selectedBudget !== "ALL" && rec.budget !== selectedBudget) {
          return false;
        }
        if (selectedYear !== "ALL" && rec.year !== selectedYear) {
          return false;
        }
        if (
          selectedScope !== "ALL" &&
          !rec.scopeItems.some(
            (item) => item.toLowerCase() === selectedScope.toLowerCase(),
          )
        ) {
          return false;
        }
        if (query && !rec.searchableText.includes(query)) {
          return false;
        }
        return true;
      });

      const filtersActive = hasActiveFilters();
      resetBtn.hidden = !filtersActive;
      syncCategoryPills();

      const shouldShowAll = showAllProjects || filtersActive;
      const visibleSet = new Set(
        shouldShowAll
          ? matchingRecords
          : matchingRecords.slice(0, INITIAL_VISIBLE_COUNT),
      );

      records.forEach((rec) => {
        rec.element.hidden = !visibleSet.has(rec);
      });

      const matchCount = matchingRecords.length;
      const shownCount = visibleSet.size;

      emptyState.hidden = matchCount > 0;
      grid.hidden = matchCount === 0;

      if (matchCount === 0) {
        statusText.textContent = `Showing 0 of ${records.length} projects`;
      } else if (filtersActive) {
        statusText.textContent = `Showing ${shownCount} of ${matchCount} matching project${
          matchCount === 1 ? "" : "s"
        }`;
      } else {
        statusText.textContent = `Showing ${shownCount} of ${records.length} recent projects`;
      }

      if (!filtersActive && matchCount > INITIAL_VISIBLE_COUNT) {
        viewAllBar.hidden = false;
        if (showAllProjects) {
          viewAllBtn.setAttribute("aria-expanded", "true");
          viewAllBtn.innerHTML = `
            Show Fewer Projects (${INITIAL_VISIBLE_COUNT})
            <i class="fa-solid fa-chevron-up" aria-hidden="true"></i>
          `;
        } else {
          viewAllBtn.setAttribute("aria-expanded", "false");
          viewAllBtn.innerHTML = `
            View All Projects (${matchCount})
            <i class="fa-solid fa-arrow-down" aria-hidden="true"></i>
          `;
        }
      } else {
        viewAllBar.hidden = true;
      }
    }

    [
      categoryCtrl.select,
      locationCtrl.select,
      budgetCtrl.select,
      scopeCtrl.select,
      yearCtrl.select,
    ].forEach((select) => {
      select.addEventListener("change", render);
    });

    searchInput.addEventListener("input", render);

    pillButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        categoryCtrl.select.value = btn.dataset.categoryValue || "ALL";
        render();
      });
    });

    resetBtn.addEventListener("click", () => {
      categoryCtrl.select.value = "ALL";
      locationCtrl.select.value = "ALL";
      budgetCtrl.select.value = "ALL";
      scopeCtrl.select.value = "ALL";
      yearCtrl.select.value = "ALL";
      searchInput.value = "";
      showAllProjects = false;
      render();
    });

    viewAllBtn.addEventListener("click", () => {
      showAllProjects = !showAllProjects;
      render();

      if (!showAllProjects) {
        section.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });

    render();
  }

  async function initializeRecentProjects() {
    await loadSharedProjects();
    initProjectDetailViewer();
    initRecentProjectsFilter();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeRecentProjects);
  } else {
    initializeRecentProjects();
  }
})();
