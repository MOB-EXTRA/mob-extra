const CONTACT_EMAIL = "mob.extra.contact@gmail.com";

const createContactMailto = (subject = "") =>
  `mailto:${CONTACT_EMAIL}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`;

window.MOB_EXTRA_SITE_CONFIG = Object.freeze({
  contactEmail: CONTACT_EMAIL,
  mailto: createContactMailto,
  viewCounter: Object.freeze({
    endpoint:
      "https://api.counterapi.dev/v2/mob-extra-site-views/mob-extra-site-views/up",
    baseOffset: 16420,
    label: "Total Website Views",
  }),
});

document.querySelectorAll("[data-site-email], .config-email-text").forEach((element) => {
  element.textContent = CONTACT_EMAIL;
});

document.querySelectorAll("[data-site-email-link], a.config-link-email").forEach((link) => {
  link.href = createContactMailto(link.dataset.siteEmailSubject || "");
});

document
  .querySelectorAll('script[type="application/ld+json"][data-site-email-schema]')
  .forEach((schemaScript) => {
    const schema = JSON.parse(schemaScript.textContent);
    const entities = Array.isArray(schema) ? schema : [schema];

    entities.forEach((entity) => {
      if (entity && typeof entity === "object") {
        entity.email = CONTACT_EMAIL;
      }
    });

    schemaScript.textContent = JSON.stringify(schema);
  });

(function initGlobalViewCounter() {
  const portfolioOwner = document
    .querySelector('meta[name="mob-extra-portfolio"]')
    ?.content.trim()
    .toLowerCase();
  if (portfolioOwner === "marc" || portfolioOwner === "carl") return;

  if (window.MOB_EXTRA_VIEW_COUNTER_INITIALIZED) return;
  window.MOB_EXTRA_VIEW_COUNTER_INITIALIZED = true;

  const { endpoint, baseOffset, label } =
    window.MOB_EXTRA_SITE_CONFIG.viewCounter;
  const showCounterSkeleton = !document.querySelector(
    'meta[name="mob-extra-portfolio"]',
  );

  function injectCounterStyles() {
    if (document.getElementById("auto-view-counter-styles")) return;
    const style = document.createElement("style");
    style.id = "auto-view-counter-styles";
    style.textContent = `
      .auto-footer-views-container {
        display: flex;
        justify-content: center;
        padding: 12px 16px;
        margin: 0 auto;
      }
      .auto-footer-views-container .views-meta {
        display: flex;
        align-items: center;
        gap: 6px;
        line-height: 1;
      }
      .auto-footer-views-container .views-label {
        font-size: 0.68rem;
        font-weight: 700;
        color: var(--text-muted, var(--muted, #94a3b8));
        text-transform: uppercase;
        letter-spacing: 0.6px;
      }
      .auto-footer-views-container .views-number {
        font-size: 0.75rem;
        font-weight: 800;
        color: var(--accent-primary, var(--lime, #38bdf8));
        font-family: var(--font-mono, monospace), monospace;
        letter-spacing: 0.2px;
      }
    `;
    document.head.appendChild(style);
  }

  function injectCounterHTML() {
    if (!document.querySelector(".auto-footer-views-container")) {
      const widget = document.createElement("div");
      widget.className = "auto-footer-views-container";
      widget.innerHTML = `
        <div class="views-meta">
          <span class="views-label"></span>
          <span class="views-number config-page-views-count${showCounterSkeleton ? " data-counter-loading" : ""}" aria-label="Loading site views">Loading...</span>
        </div>
      `;
      widget.querySelector(".views-label").textContent = label;

      const footer = document.querySelector("footer.site-footer");
      const footerBottom = footer?.querySelector(".footer-bottom");
      if (footerBottom) {
        footer.insertBefore(widget, footerBottom);
      } else if (footer) {
        footer.appendChild(widget);
      } else {
        document.body.appendChild(widget);
      }
    }

    return document.querySelectorAll(".config-page-views-count");
  }

  function fetchAndRenderViews(targets) {
    fetch(endpoint)
      .then((response) => {
        if (!response.ok) throw new Error("API response not OK");
        return response.json();
      })
      .then((data) => {
        const count = data.data?.up_count ?? data.up_count ?? data.count;
        if (typeof count !== "number") {
          throw new Error("Invalid count response");
        }

        const totalViews = baseOffset + count;
        targets.forEach((element) => {
          element.textContent = totalViews.toLocaleString();
          element.classList.remove("data-counter-loading");
          element.removeAttribute("aria-label");
        });
      })
      .catch((error) => {
        console.warn("View counter fallback active:", error);
        targets.forEach((element) => {
          element.textContent = baseOffset.toLocaleString();
          element.classList.remove("data-counter-loading");
          element.removeAttribute("aria-label");
        });
      });
  }

  function renderCounter() {
    injectCounterStyles();
    fetchAndRenderViews(injectCounterHTML());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderCounter, { once: true });
  } else {
    renderCounter();
  }
})();
