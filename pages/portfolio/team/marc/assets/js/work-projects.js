/* Fills local work cards and loads Marc's shared project photos. */
function configureLiveSitePreviewNavigation() {
  const preview = document.querySelector("[data-live-site-preview]");
  if (!preview) return;

  function setTopLevelLinkTargets() {
    const previewDocument = preview.contentDocument;
    if (!previewDocument?.head || !previewDocument.documentElement) {
      console.warn(
        "MOB EXTRA live preview navigation could not access the same-origin page.",
      );
      return;
    }

    previewDocument.documentElement.dataset.liveSitePreview = "true";

    const rootStyle = previewDocument.documentElement.style;
    const scrollBehavior = rootStyle.scrollBehavior;
    rootStyle.scrollBehavior = "auto";
    preview.contentWindow.scrollTo(0, 0);
    rootStyle.scrollBehavior = scrollBehavior;

    let base = previewDocument.head.querySelector("base");
    if (!base) {
      base = previewDocument.createElement("base");
      previewDocument.head.prepend(base);
    }
    base.target = "_top";

    if (previewDocument.documentElement.dataset.previewNavigationConfigured) return;
    previewDocument.documentElement.dataset.previewNavigationConfigured = "true";
    previewDocument.addEventListener(
      "click",
      (event) => {
        const link = event.target?.closest?.("a[href]");
        if (link && link.target.toLowerCase() !== "_blank") {
          link.target = "_top";
        }
      },
      true,
    );
  }

  preview.addEventListener("load", setTopLevelLinkTargets);
  if (preview.contentDocument?.readyState === "complete") {
    setTopLevelLinkTargets();
  }
}

configureLiveSitePreviewNavigation();

function sizeWorkActionButtons() {
  document.querySelectorAll(".work-card .round-link").forEach((button) => {
    const label = button.querySelector(".round-link-copy");
    const icon = button.querySelector(".round-link-icon");
    if (!label || !icon) return;

    const contentWidth = label.scrollWidth + icon.getBoundingClientRect().width + 43;
    button.style.setProperty("--expanded-width", `${Math.ceil(contentWidth)}px`);
  });
}

sizeWorkActionButtons();
window.addEventListener("resize", sizeWorkActionButtons, { passive: true });
document.fonts?.ready?.then(sizeWorkActionButtons).catch(() => {});

function setWorkThumbnail(thumbnail, thumbnailUrl) {
  const fallback = window.SITE_CONFIG?.assets?.portfolioLogo ||
    window.SITE_CONFIG?.assets?.portfolioIcon ||
    window.SITE_CONFIG?.assets?.fallbackSiteIcon;

  if (thumbnailUrl) {
    thumbnail.src = thumbnailUrl;
  } else if (fallback) {
    thumbnail.classList.add("is-favicon");
    thumbnail.src = window.getSiteAssetUrl?.(fallback) || fallback;
  } else {
    thumbnail.hidden = true;
  }
}

function setSharedProjectFields(card, project) {
  card.querySelectorAll("[data-shared-project-field]").forEach((field) => {
    const value = project[field.dataset.sharedProjectField];
    if (typeof value === "string" && value.trim()) {
      field.textContent = value.trim();
    }
  });
}

async function initializeWorkProjects() {
  try {
    const manifestResponse = await fetch("works/manifest.json");
    if (!manifestResponse.ok) throw new Error("Could not load the work manifest.");
    const manifest = await manifestResponse.json();

    const galleryDialog = document.querySelector(".work-gallery-dialog");
    const galleryTitle = galleryDialog?.querySelector("[data-gallery-title]");
    const galleryCount = galleryDialog?.querySelector("[data-gallery-count]");
    const galleryBody = galleryDialog?.querySelector("[data-gallery-body]");
    const galleryViewer = galleryDialog?.querySelector("[data-gallery-viewer]");
    const viewerImage = galleryViewer?.querySelector("[data-viewer-image]");
    const viewerCount = galleryViewer?.querySelector("[data-viewer-count]");
    const previousButton = galleryViewer?.querySelector("[data-viewer-prev]");
    const nextButton = galleryViewer?.querySelector("[data-viewer-next]");
    let activeGalleryImages = [];
    let activeGalleryProject = null;
    let activeImageIndex = 0;
    let activeGalleryThumbnail = null;
    function updateGalleryViewer() {
      const imagePath = activeGalleryImages[activeImageIndex];
      if (!imagePath || !viewerImage) return;
      const projectTitle = activeGalleryProject?.title || "Project";
      viewerImage.src = new URL(imagePath, document.baseURI).href;
      viewerImage.alt = `${projectTitle} screenshot ${activeImageIndex + 1}`;
      if (viewerCount) viewerCount.textContent = `${String(activeImageIndex + 1).padStart(2, "0")} / ${String(activeGalleryImages.length).padStart(2, "0")}`;
      if (previousButton) previousButton.disabled = activeImageIndex <= 0;
      if (nextButton) nextButton.disabled = activeImageIndex >= activeGalleryImages.length - 1;
    }

    function closeGalleryViewer() {
      if (galleryViewer) galleryViewer.hidden = true;
      if (viewerImage) viewerImage.removeAttribute("src");
      if (activeGalleryThumbnail?.isConnected) activeGalleryThumbnail.focus();
    }

    function openGalleryViewer(index) {
      if (!galleryViewer || !activeGalleryImages.length) return;
      activeImageIndex = Math.max(0, Math.min(index, activeGalleryImages.length - 1));
      updateGalleryViewer();
      galleryViewer.hidden = false;
      galleryViewer.focus();
    }

    function renderProjectGallery(project, images = []) {
      if (!galleryDialog || !galleryTitle || !galleryBody) return;
      galleryTitle.textContent = project.title || "Project screenshots";
      if (galleryCount) {
        galleryCount.textContent = `${String(images.length).padStart(2, "0")} ${images.length === 1 ? "IMAGE" : "IMAGES"}`;
      }
      galleryBody.replaceChildren();
      activeGalleryProject = project;
      activeGalleryImages = images;
      closeGalleryViewer();

      if (!images.length) {
        const emptyState = document.createElement("p");
        emptyState.className = "work-gallery-empty";
        emptyState.textContent = "Screenshots for this project will appear here when they are added.";
        galleryBody.append(emptyState);
      } else {
        const grid = document.createElement("div");
        grid.className = "work-gallery-grid";

        images.forEach((imagePath, index) => {
          const previewButton = document.createElement("button");
          previewButton.className = "work-gallery-item";
          previewButton.type = "button";
          previewButton.setAttribute("aria-label", `Zoom ${project.title || "project"} screenshot ${index + 1}`);
          const image = document.createElement("img");
          image.src = new URL(imagePath, document.baseURI).href;
          image.alt = `${project.title || "Project"} screenshot ${index + 1}`;
          image.loading = "lazy";
          image.addEventListener("error", () => previewButton.remove(), { once: true });
          const caption = document.createElement("span");
          caption.className = "work-gallery-caption";
          caption.textContent = `SCREENSHOT ${String(index + 1).padStart(2, "0")}`;
          previewButton.append(image, caption);
          previewButton.addEventListener("click", () => {
            activeGalleryThumbnail = previewButton;
            openGalleryViewer(index);
          });
          grid.append(previewButton);
        });

        galleryBody.append(grid);
        grid.addEventListener("error", () => {
          if (!grid.querySelector(".work-gallery-item")) {
            const emptyState = document.createElement("p");
            emptyState.className = "work-gallery-empty";
            emptyState.textContent = "Screenshots for this project will appear here when they are added.";
            galleryBody.replaceChildren(emptyState);
          }
        }, true);
      }

      if (!galleryDialog.open) galleryDialog.showModal();
    }

    galleryDialog?.querySelector("[data-gallery-close]")?.addEventListener("click", () => {
      galleryDialog.close();
    });
    galleryViewer?.querySelector("[data-viewer-close]")?.addEventListener("click", closeGalleryViewer);
    galleryViewer?.addEventListener("click", (event) => {
      if (event.target === galleryViewer) closeGalleryViewer();
    });
    previousButton?.addEventListener("click", () => {
      if (activeImageIndex > 0) {
        activeImageIndex -= 1;
        updateGalleryViewer();
      }
    });
    nextButton?.addEventListener("click", () => {
      if (activeImageIndex < activeGalleryImages.length - 1) {
        activeImageIndex += 1;
        updateGalleryViewer();
      }
    });
    galleryDialog?.addEventListener("keydown", (event) => {
      if (galleryViewer?.hidden) return;
      if (event.key === "ArrowLeft" && activeImageIndex > 0) {
        event.preventDefault();
        activeImageIndex -= 1;
        updateGalleryViewer();
      } else if (event.key === "ArrowRight" && activeImageIndex < activeGalleryImages.length - 1) {
        event.preventDefault();
        activeImageIndex += 1;
        updateGalleryViewer();
      } else if (event.key === "Escape") {
        event.stopPropagation();
        closeGalleryViewer();
      }
    });
    galleryDialog?.addEventListener("click", (event) => {
      if (event.target === galleryDialog) galleryDialog.close();
    });
    galleryDialog?.addEventListener("close", () => {
      activeGalleryThumbnail = null;
      closeGalleryViewer();
    });

    async function loadSharedProjectAssets() {
      const ownerId = document
        .querySelector('meta[name="shared-portfolio-owner"]')
        ?.content.trim();
      if (!ownerId) return;
      if (!window.MobExtraDataClient) {
        throw new Error("The shared data client is not loaded.");
      }

      const cardIdsBySlug = {
        "boq-excel-template": "boq-workflow-assistant",
        "vile-tempest-official-site": "vile-tempest-official-site",
      };
      const result =
        await window.MobExtraDataClient.loadPortfolioProjects(ownerId);

      result.projects.forEach(({ project, imageFiles, assetBaseUrl }) => {
        const cardId = cardIdsBySlug[project.slug];
        if (!cardId) return;
        const card = document.querySelector(
          `[data-project-id="${cardId}"]`,
        );
        if (!card) return;

        setSharedProjectFields(card, project);
        const availableImages = imageFiles.length ? imageFiles : project.images;
        const imageUrls = availableImages.map(
          (filename) => new URL(encodeURIComponent(filename), assetBaseUrl).href,
        );
        const coverStem = project.coverImage.replace(/\.[^.]+$/, "").toLowerCase();
        const coverImage =
          availableImages.find(
            (filename) => filename.toLowerCase() === project.coverImage.toLowerCase(),
          ) ||
          availableImages.find(
            (filename) =>
              filename.replace(/\.[^.]+$/, "").toLowerCase() === coverStem,
          ) ||
          availableImages[0];
        const thumbnail = card.querySelector("[data-work-thumbnail]");
        if (thumbnail) {
          thumbnail.addEventListener(
            "error",
            () => {
              const fallback = window.SITE_CONFIG?.assets?.portfolioLogo ||
                window.SITE_CONFIG?.assets?.portfolioIcon ||
                window.SITE_CONFIG?.assets?.fallbackSiteIcon;
              if (fallback && !thumbnail.classList.contains("is-favicon")) {
                thumbnail.classList.add("is-favicon");
                thumbnail.src =
                  window.getSiteAssetUrl?.(fallback) || fallback;
              } else {
                thumbnail.hidden = true;
              }
            },
            { once: true },
          );
          const thumbnailUrl =
            cardId === "boq-workflow-assistant" && coverImage
              ? new URL(encodeURIComponent(coverImage), assetBaseUrl).href
              : "";
          setWorkThumbnail(thumbnail, thumbnailUrl);
        }

        card.querySelectorAll("[data-work-gallery-trigger]").forEach((trigger) => {
          trigger.setAttribute("aria-label", `View ${project.title} screenshots`);
          trigger.hidden = !imageUrls.length;
          if (!imageUrls.length) return;
          trigger.addEventListener("click", () => {
            renderProjectGallery(project, imageUrls);
          });
        });
      });

      if (result.errors.length) {
        console.warn(
          "Some Marc portfolio projects could not be loaded from shared data.",
          result.errors,
        );
      }
    }

    await Promise.all(
      manifest.projects.map(async (metadataPath) => {
        try {
          const response = await fetch(metadataPath);
          if (!response.ok) throw new Error(`Could not load ${metadataPath} (${response.status}).`);
          const project = await response.json();
          const card = document.querySelector(`[data-project-id="${project.id}"]`);
          if (!card) return;

          card.querySelectorAll("[data-project-field]").forEach((field) => {
            const value = project[field.dataset.projectField];
            if (value) field.textContent = value;
          });

          const thumbnail = card.querySelector("[data-work-thumbnail]");
          if (thumbnail) {
            thumbnail.addEventListener("error", () => {
              const fallback = window.SITE_CONFIG?.assets?.portfolioLogo ||
                window.SITE_CONFIG?.assets?.portfolioIcon ||
                window.SITE_CONFIG?.assets?.fallbackSiteIcon;
              if (fallback && !thumbnail.classList.contains("is-favicon")) {
                thumbnail.classList.add("is-favicon");
                thumbnail.src = window.getSiteAssetUrl?.(fallback) || fallback;
              } else {
                thumbnail.hidden = true;
              }
            }, { once: true });
            const projectFolder = new URL(
              ".",
              new URL(metadataPath, document.baseURI),
            );
            const thumbnailUrl = project.thumbnail
              ? new URL(project.thumbnail, projectFolder).href
              : "";
            setWorkThumbnail(thumbnail, thumbnailUrl);
          }
        } catch (error) {
          console.warn(`Work project could not be initialized: ${metadataPath}`, error);
        }
      }),
    );
    await loadSharedProjectAssets();
  } catch (error) {
    console.error("Work project details could not be loaded:", error);
  }
}

if (document.documentElement.dataset.componentsReady === "true") {
  initializeWorkProjects();
} else {
  document.addEventListener("site:components-ready", initializeWorkProjects, { once: true });
}
