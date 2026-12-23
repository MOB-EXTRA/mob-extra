const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const sitemapPath = path.join(root, "sitemap.xml");
const sitemap = fs.readFileSync(sitemapPath, "utf8");
const sitemapUrls = [...sitemap.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/gi)].map(
  (match) => new URL(match[1].trim()),
);
const baseUrl = sitemapUrls[0];
const basePath = baseUrl.pathname;
const socialImage = new URL("assets/img/social-preview.jpg", baseUrl).href;

const pageOverrides = {
  "index.html": {
    description:
      "Discover MOB EXTRA: browser tools, converters, mobile game hubs, practical guides, and digital resources for desktop and mobile.",
  },
  "pages/gaming/index.html": {
    description:
      "Browse MOB EXTRA game hubs for Call of Duty: Mobile and Mobile Legends: Bang Bang, with redeem code updates, test-server guidance, and player resources.",
  },
  "pages/gaming/codm/redeem-codes/index.html": {
    description:
      "Track Call of Duty: Mobile redeem codes for Global and Garena, with UID lookup, redemption steps, eligibility details, FAQs, and troubleshooting.",
  },
  "pages/gaming/codm/ptb-hub/index.html": {
    title: "Global CODM Public Test Build Hub | MOB EXTRA",
    description:
      "Global CODM public test build guide: understand availability, Android and iOS requirements, installation steps, and how MOB EXTRA sources community links.",
  },
  "pages/gaming/codm/garena-ptb-hub/index.html": {
    title: "Garena CODM Test Server Downloads | MOB EXTRA",
    description:
      "Find Garena CODM test-server download links for Android, with 32-bit and 64-bit package details, shared verification, and installation safety guidance.",
  },
  "pages/gaming/mlbb/ptb-hub/index.html": {
    title: "MLBB Advanced Server Guide | MOB EXTRA",
    description:
      "Learn how to access the MLBB Advanced Server, check eligibility, find TapTap beta availability, and understand Vanguard Coins and common questions.",
  },
  "pages/mob-extra-eng/index.html": {
    description:
      "Explore MOB EXTRA ENG, a construction workspace for BOQ estimating, schedules of values, progress billing, tool inventory, and petty-cash ledgers.",
  },
  "pages/portfolio/team/carl/index.html": {
    description:
      "Meet civil engineer Carl Vincent Cagatin, with 7+ years of experience in construction operations, site coordination, safety, and structural engineering.",
  },
  "pages/portfolio/team/marc/index.html": {
    title: "Marc Johnford | Freelance Developer & Designer",
    description:
      "Marc Johnford, known as Vile Tempest, builds websites and construction tools, and offers programming, CAD drafting, and technical services.",
  },
  "pages/portfolio/team/vile-tempest-official/index.html": {
    title: "Vile Tempest Official | CODM Guides & Web Tools",
    description:
      "Vile Tempest Official shares CODM test-server and redeem-code guides, web utilities, and freelance web, programming, and technical services.",
  },
  "pages/portfolio/team/vile-tempest-official/legal.html": {
    title: "Terms & Privacy | Vile Tempest Official",
    description:
      "Read Vile Tempest Official's terms, privacy policy, service terms, and commission agreements for MOB EXTRA tools and services.",
  },
  "pages/portfolio/team/vile-tempest-official/pages/codm-ptb-download/index.html": {
    title: "CODM Public Test Server Hub | Vile Tempest",
  },
  "pages/portfolio/team/vile-tempest-official/pages/codm-ptb-download/legal.html": {
    title: "Terms & Privacy | CODM Test Server Hub",
    description:
      "Terms, privacy information, and disclaimers for the Call of Duty: Mobile public test build resources on Vile Tempest Official.",
  },
  "pages/portfolio/team/vile-tempest-official/pages/codm-redeem-codes/index.html": {
    title: "CODM Redeem Codes: Global & Garena | Vile Tempest",
    description:
      "Check CODM redeem codes for Global and Garena, with redemption details, eligibility notes, and community updates from Vile Tempest Official.",
  },
  "pages/portfolio/team/vile-tempest-official/pages/codm-redeem-codes/legal.html": {
    title: "Terms & Privacy | CODM Redeem Codes",
    description:
      "Terms, privacy information, and disclaimers for the CODM redeem code listings and related resources on Vile Tempest Official.",
  },
  "pages/programming/index.html": {
    description:
      "Explore MOB EXTRA programming resources, coding guides, and practical development utilities for learning and building software.",
  },
};

const decodeEntities = (value) =>
  value.replace(/&(#x[\da-f]+|#\d+|amp|apos|gt|lt|mdash|nbsp|ndash|quot);/gi, (entity, code) => {
    if (code[0] !== "#") {
      return {
        amp: "&",
        apos: "'",
        gt: ">",
        lt: "<",
        mdash: "—",
        nbsp: " ",
        ndash: "–",
        quot: '"',
      }[code.toLowerCase()];
    }
    const point = code[1].toLowerCase() === "x"
      ? Number.parseInt(code.slice(2), 16)
      : Number.parseInt(code.slice(1), 10);
    return Number.isInteger(point) && point <= 0x10ffff
      ? String.fromCodePoint(point)
      : entity;
  });

const escapeAttribute = (value) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const appendHeadTag = (head, tag) => `${head.trimEnd()}\n    ${tag}\n  `;

function readAttributes(tag) {
  const attributes = {};
  for (const match of tag.matchAll(
    /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g,
  )) {
    attributes[match[1].toLowerCase()] =
      match[2] ?? match[3] ?? match[4] ?? "";
  }
  return attributes;
}

function collectHtmlFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return collectHtmlFiles(entryPath);
    return entry.isFile() && path.extname(entry.name).toLowerCase() === ".html"
      ? [entryPath]
      : [];
  });
}

function getCanonical(relativePath) {
  const route = relativePath.split(path.sep).join("/");
  if (route === "404.html") return "";
  const suffix =
    route === "index.html"
      ? ""
      : route.endsWith("/index.html")
        ? route.slice(0, -"index.html".length)
        : route;
  return new URL(suffix, baseUrl).href;
}

function getDescription(head, override, relativePath) {
  if (override.description) return override.description;
  const existing = [...head.matchAll(/<meta\b[^>]*>/gi)]
    .map((match) => readAttributes(match[0]))
    .find((attributes) => attributes.name?.toLowerCase() === "description")
    ?.content;
  if (existing) return decodeEntities(existing.trim());
  throw new Error(`Missing meta description for ${relativePath}`);
}

function createSocialMetadata(title, description, canonical) {
  const escapedTitle = escapeAttribute(title);
  const escapedDescription = escapeAttribute(description);
  const escapedImage = escapeAttribute(socialImage);
  const escapedCanonical = escapeAttribute(canonical);
  const imageAlt = escapeAttribute("MOB EXTRA logo on a dark blue background");
  return [
    `<link rel="canonical" href="${escapedCanonical}" />`,
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="MOB EXTRA" />',
    `<meta property="og:title" content="${escapedTitle}" />`,
    `<meta property="og:description" content="${escapedDescription}" />`,
    `<meta property="og:url" content="${escapedCanonical}" />`,
    `<meta property="og:image" content="${escapedImage}" />`,
    `<meta property="og:image:secure_url" content="${escapedImage}" />`,
    '<meta property="og:image:type" content="image/jpeg" />',
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    `<meta property="og:image:alt" content="${imageAlt}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${escapedTitle}" />`,
    `<meta name="twitter:description" content="${escapedDescription}" />`,
    `<meta name="twitter:image" content="${escapedImage}" />`,
    `<meta name="twitter:image:alt" content="${imageAlt}" />`,
  ].join("\n    ");
}

function updatePage(file) {
  const relativePath = path.relative(root, file).split(path.sep).join("/");
  if (relativePath === "404.html") return;
  let html = fs.readFileSync(file, "utf8");
  const headMatch = html.match(/<head\b[^>]*>([\s\S]*?)<\/head\s*>/i);
  if (!headMatch) throw new Error(`Missing head element for ${relativePath}`);

  let head = headMatch[1];
  const override = pageOverrides[relativePath] || {};
  const titleMatch = head.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i);
  if (!titleMatch) throw new Error(`Missing title for ${relativePath}`);
  const title = override.title || decodeEntities(
    titleMatch[1].replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(),
  );
  const description = getDescription(head, override, relativePath);
  if (title.length > 60) {
    throw new Error(`SEO title exceeds 60 characters for ${relativePath}`);
  }
  if (description.length < 70 || description.length > 160) {
    throw new Error(`SEO description must be 70–160 characters for ${relativePath}`);
  }

  head = head.replace(
    /<title\b[^>]*>[\s\S]*?<\/title\s*>/i,
    `<title>${escapeAttribute(title)}</title>`,
  );
  const descriptionTag = `<meta name="description" content="${escapeAttribute(description)}" />`;
  if (/<meta\b[^>]*\bname=["']description["'][^>]*>/i.test(head)) {
    head = head.replace(
      /<meta\b[^>]*\bname=["']description["'][^>]*>/i,
      descriptionTag,
    );
  } else {
    head = appendHeadTag(head, descriptionTag);
  }

  head = head.replace(/<meta\b[^>]*>/gi, (tag) => {
    const attributes = readAttributes(tag);
    const property = (attributes.property || attributes.name || "").toLowerCase();
    return property.startsWith("og:") || property.startsWith("twitter:")
      ? ""
      : tag;
  });
  head = head.replace(/<link\b[^>]*>/gi, (tag) =>
    /\brel\s*=\s*["'][^"']*\bcanonical\b/i.test(tag) ? "" : tag,
  );

  const canonical = getCanonical(relativePath);
  const socialMetadata = createSocialMetadata(title, description, canonical);
  head = head.replace(descriptionTag, `${descriptionTag}\n    ${socialMetadata}`);
  const robotsTag = [...head.matchAll(/<meta\b[^>]*>/gi)].find((match) =>
    readAttributes(match[0]).name?.toLowerCase() === "robots",
  );
  const robots = robotsTag
    ? readAttributes(robotsTag[0]).content
    : "index, follow";
  const previewDirectives = [
    "max-image-preview:large",
    "max-snippet:-1",
    "max-video-preview:-1",
  ];
  const robotsContent = [
    robots,
    ...previewDirectives.filter((directive) => !robots.includes(directive)),
  ].join(", ");
  const updatedRobotsTag =
    `<meta name="robots" content="${escapeAttribute(robotsContent)}" />`;
  if (robotsTag) {
    head = head.replace(robotsTag[0], updatedRobotsTag);
  } else {
    head = appendHeadTag(head, updatedRobotsTag);
  }
  head = head.replace(/[ \t]*\r?\n(?:[ \t]*\r?\n){2,}/g, "\n");
  html = html.replace(headMatch[0], headMatch[0].replace(headMatch[1], head));
  fs.writeFileSync(file, html);
}

function verifySitemap() {
  if (!baseUrl.pathname.endsWith("/")) {
    throw new Error("The first sitemap URL must be the site root with a trailing slash.");
  }
  for (const url of sitemapUrls) {
    if (!url.href.startsWith(baseUrl.href)) {
      throw new Error(`Sitemap URL is outside the site root: ${url.href}`);
    }
    const route = url.pathname.slice(basePath.length);
    const localPath = route.endsWith("/") || !path.posix.extname(route)
      ? path.join(root, ...route.split("/").filter(Boolean), "index.html")
      : path.join(root, ...route.split("/"));
    if (!fs.existsSync(localPath)) {
      throw new Error(`Sitemap URL has no local page: ${url.href}`);
    }
  }
}

verifySitemap();
for (const file of collectHtmlFiles(root)) updatePage(file);
console.log(`Updated SEO metadata for ${collectHtmlFiles(root).length - 1} pages.`);
