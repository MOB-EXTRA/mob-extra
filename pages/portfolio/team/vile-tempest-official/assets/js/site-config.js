/* ==========================================================================
   Vile Tempest Official — Site Configuration & Global Links Data
   ========================================================================== */

// Suppress local browser/vendor console noise (e.g. WebGPU adapter warnings)
(function () {
  const originalWarn = console.warn;
  console.warn = function (...args) {
    if (
      typeof args[0] === "string" &&
      args[0].includes("powerPreference option is currently ignored")
    ) {
      return;
    }
    originalWarn.apply(console, args);
  };
})();

const MOB_EXTRA_ROOT = new URL("../../../../../../", document.currentScript.src);
const sharedContactConfig = window.MOB_EXTRA_SITE_CONFIG;
if (!sharedContactConfig) {
  throw new Error("The shared MOB EXTRA site config must load before the Vile Tempest site config.");
}

const SITE_CONFIG = {
  brandName: "Vile Tempest Official",
  brandAccent: "Vile Tempest",
  brandSuffix: "Official",
  alias: "MOB EXTRA",

  // Official Channel & Contact Links
  links: {
    youtubeChannel: "https://www.youtube.com/channel/UCbDtYZS08VvB6luAcyn08bQ",
    youtubeVideos:
      "https://www.youtube.com/channel/UCbDtYZS08VvB6luAcyn08bQ/videos",
    youtubeCommunity:
      "https://www.youtube.com/channel/UCbDtYZS08VvB6luAcyn08bQ/community",
    mobExtraToolsHub: new URL("pages/gaming/codm/ign-formatter/", MOB_EXTRA_ROOT).href,
    emailAddress: sharedContactConfig.contactEmail,
    emailComposeUrl: sharedContactConfig.mailto(
      "Inquiry / Commission Request — Vile Tempest Official",
    ),
    facebook: "https://facebook.com/vile.tempest.extra",
    tiktok: "https://tiktok.com/@vile.tempest.extr",
    twitter: "https://x.com/VileTempestExtr",
  },

  // ==========================================================================
  // Versioning & Dynamic Years Configuration
  // ==========================================================================
  // Version Structure Explanation: MAJOR . MINOR . PATCH (Semantic Versioning - SemVer)
  // - "2" (MAJOR): Indicates a complete platform overhaul or rebuild from scratch.
  // - "2" (MINOR): Represents feature additions (e.g., adding dynamic filtering, YouTube scroll engine, generalized share handler).
  // - "1" (PATCH): Represents minor bug fixes, layout tweaks, or text adjustments (e.g., locking legal TOC, CSS fixes).
  //
  // Why v2.2.1 is believable for this site:
  // - Major 2: Site transitioned to modular JavaScript architecture and automated DOM filtering.
  // - Minor 2: Added full search indexing, dynamic quick ticker bar, and universal share handler.
  // - Patch 1: Fixed legal page TOC sidebar scrolling bug and text overflow issue.
  version: "v2.2.1",

  // Base year for automated copyright range calculations (e.g., "2026" or "2026 - 2027")
  startYear: 2026,
};

// Automatically render configuration details and dynamic dates when DOM is fully loaded
document.addEventListener("DOMContentLoaded", () => {
  renderDynamicSiteData();
});

function renderDynamicSiteData() {
  const currentYear = new Date().getFullYear();
  const yearDisplay =
    currentYear > SITE_CONFIG.startYear
      ? `${SITE_CONFIG.startYear} - ${currentYear}`
      : `${SITE_CONFIG.startYear}`;

  // 1. Populate dynamic copyright year elements
  const yearElements = document.querySelectorAll(
    ".current-year, .config-copyright-year",
  );
  yearElements.forEach((el) => {
    el.textContent = el.classList.contains("config-copyright-year")
      ? yearDisplay
      : currentYear;
  });

  // 2. Populate dynamic effective dates in legal or hero cards
  const effectiveDateElements = document.querySelectorAll(
    ".config-effective-date",
  );
  effectiveDateElements.forEach((el) => {
    const months = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];
    el.textContent = `${months[new Date().getMonth()]} ${currentYear}`;
  });

  // 3. Populate dynamic branding elements across all pages
  const footerBrandNameElements =
    document.querySelectorAll(".config-brand-name");
  footerBrandNameElements.forEach(
    (el) => (el.textContent = SITE_CONFIG.brandName),
  );

  // 4. Dynamic Link Bindings for YouTube Channel
  const ytLinks = document.querySelectorAll("a.config-link-yt");
  ytLinks.forEach((link) => {
    link.href = SITE_CONFIG.links.youtubeChannel;
  });

  // 5. Dynamic Link Bindings for MOB EXTRA Tools
  const mobExtraToolsLinks = document.querySelectorAll(
    "a.config-link-mob-extra-tools",
  );
  mobExtraToolsLinks.forEach((link) => {
    link.href = SITE_CONFIG.links.mobExtraToolsHub;
  });

  // 6. Dynamic Email Web Compose Links
  const emailLinks = document.querySelectorAll("a.config-link-email");
  emailLinks.forEach((link) => {
    link.href = SITE_CONFIG.links.emailComposeUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  });

  // 7. Dynamic Visible Email Text Elements (.config-email-text)
  const emailTextElements = document.querySelectorAll(".config-email-text");
  emailTextElements.forEach((el) => {
    el.textContent = SITE_CONFIG.links.emailAddress;
  });

  // 8. Dynamic Email Copy Button Handlers (.config-copy-email-btn)
  const emailCopyButtons = document.querySelectorAll(".config-copy-email-btn");
  emailCopyButtons.forEach((btn) => {
    btn.setAttribute(
      "onclick",
      `copyEmailAddress('${SITE_CONFIG.links.emailAddress}')`,
    );
  });

  // 9. Dynamic Site Version Synchronization
  const versionElements = document.querySelectorAll(".config-site-version");
  versionElements.forEach((el) => {
    el.textContent = SITE_CONFIG.version;
  });
}

// Universal Copy Helper for Email Support Badge
function copyEmailAddress(email) {
  navigator.clipboard.writeText(email).then(() => {
    let toast = document.getElementById("global-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "global-toast";
      toast.style.cssText = `
        position: fixed;
        bottom: 80px;
        left: 50%;
        transform: translateX(-50%) translateY(20px);
        background-color: var(--accent-primary, #38bdf8);
        color: #0b0f17;
        padding: 10px 20px;
        border-radius: 9999px;
        font-size: 13px;
        font-weight: 700;
        z-index: 9999;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        opacity: 0;
        transition: all 0.3s ease;
      `;
      document.body.appendChild(toast);
    }
    toast.textContent = "Email address copied to clipboard!";
    toast.style.opacity = "1";
    toast.style.transform = "translateX(-50%) translateY(0)";

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateX(-50%) translateY(20px)";
    }, 2500);
  });
}

