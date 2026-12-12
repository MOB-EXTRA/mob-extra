const fs = require("node:fs");
const path = require("node:path");

const root = process.cwd();
const sitemapPath = path.join(root, "sitemap.xml");
const sitemap = fs.readFileSync(sitemapPath, "utf8");
const locations = [...sitemap.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/gi)].map(
  (match) => new URL(match[1].trim()),
);
const rootUrl = locations.find((url) => url.pathname.endsWith("/"));
if (!rootUrl) {
  throw new Error("The sitemap must include the website root URL.");
}

const sitePrefix = rootUrl.pathname;
const escapeHtml = (value) =>
  String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

function attributes(tag) {
  const result = {};
  for (const match of tag.matchAll(
    /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g,
  )) {
    result[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? "";
  }
  return result;
}

function readPageMetadata(html) {
  const meta = {};
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const values = attributes(match[0]);
    if (values.name && values.content !== undefined) {
      meta[values.name.toLowerCase()] = values.content.trim();
    }
  }
  return meta;
}

function decodeHtmlEntities(value) {
  const namedEntities = {
    amp: "&",
    apos: "'",
    bull: "•",
    copy: "©",
    hellip: "…",
    ldquo: "“",
    lsquo: "‘",
    mdash: "—",
    nbsp: " ",
    ndash: "–",
    quot: '"',
    rdquo: "”",
    reg: "®",
    rsquo: "’",
    trade: "™",
    times: "×",
  };
  return String(value || "").replace(
    /&(#x[\da-f]+|#\d+|[a-z][a-z0-9]+);/gi,
    (entity, value) => {
      if (value[0] !== "#") {
        return namedEntities[value.toLowerCase()] || entity;
      }
      const codePoint = value[1].toLowerCase() === "x"
        ? Number.parseInt(value.slice(2), 16)
        : Number.parseInt(value.slice(1), 10);
      return Number.isInteger(codePoint) && codePoint <= 0x10ffff
        ? String.fromCodePoint(codePoint)
        : entity;
    },
  );
}

function extractPageText(html) {
  const body = html.match(/<body\b[^>]*>([\s\S]*?)<\/body\s*>/i)?.[1] || html;
  const main = body.match(/<main\b[^>]*>([\s\S]*?)<\/main\s*>/i)?.[1] || body;
  return decodeHtmlEntities(
    main
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(
        /<(script|style|template|svg|noscript|header|footer|nav)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,
        " ",
      )
      .replace(/<[^>]*>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();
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

function routeFromHtmlPath(relativePath) {
  const route = relativePath.split(path.sep).join("/");
  if (route === "index.html") return "";
  return route.endsWith("/index.html")
    ? route.slice(0, -"index.html".length)
    : route;
}

function searchCategory(route, section) {
  const normalizedRoute = route.toLowerCase();
  if (/(^|\/)(legal|privacy|terms|editorial)(\.html)?\/?$/.test(normalizedRoute)) {
    return "Legal & policies";
  }
  if (normalizedRoute.startsWith("pages/portfolio/")) return "Portfolios";
  if (normalizedRoute.startsWith("pages/gaming/")) return "Gaming";
  if (
    section === "tools" ||
    normalizedRoute.startsWith("pages/tools/") ||
    normalizedRoute.startsWith("pages/web-dev/")
  ) {
    return "Tools & utilities";
  }
  return "Other pages";
}

function localPagePath(url) {
  if (!url.pathname.startsWith(sitePrefix)) {
    throw new Error(`Sitemap route is outside ${sitePrefix}: ${url.href}`);
  }
  const route = url.pathname.slice(sitePrefix.length);
  return path.posix.join(
    ...route.split("/").filter(Boolean),
    url.pathname.endsWith("/") || !path.posix.extname(route)
      ? "index.html"
      : "",
  );
}

function routeFromUrl(url) {
  return `${url.pathname.slice(sitePrefix.length)}${url.search}${url.hash}`;
}

function hrefFromPage(sourcePage, targetUrl) {
  const targetPage = localPagePath(targetUrl);
  const targetIsDirectory =
    targetUrl.pathname.endsWith("/") || !path.posix.extname(targetUrl.pathname);
  let relative = path.posix.relative(path.posix.dirname(sourcePage), targetPage);
  if (targetIsDirectory) {
    relative = path.posix.dirname(relative);
    if (relative === ".") relative = "";
    else relative += "/";
  }
  if (!relative) relative = "./";
  else if (!relative.startsWith(".")) relative = `./${relative}`;
  return `${relative}${targetUrl.search}${targetUrl.hash}`;
}

const pages = [];
for (const url of locations) {
  if (url.pathname === sitePrefix) continue;
  const localPath = localPagePath(url);
  const fullPath = path.join(root, ...localPath.split("/"));
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Sitemap route has no local HTML file: ${localPath}`);
  }
  const metadata = readPageMetadata(fs.readFileSync(fullPath, "utf8"));
  if (!metadata["nav-section"] || !metadata["nav-label"]) continue;
  const route = routeFromUrl(url);
  const routeSegments = route.split(/[?#]/, 1)[0].split("/").filter(Boolean);
  const firstPageSegment =
    routeSegments[0] === "pages" ? routeSegments[1] || "" : "";
  const parentFolder = path.posix.extname(firstPageSegment)
    ? ""
    : firstPageSegment;

  pages.push({
    section: metadata["nav-section"],
    label: metadata["nav-label"],
    parentFolder,
    homeCardTitle: metadata["home-card-title"] || "",
    reviewCategory: metadata["review-category"] || "",
    reviewFeature: metadata["review-feature"] || "",
    portfolioGroup: metadata["portfolio-group"] || "",
    description:
      metadata["nav-description"] || metadata.description || "",
    directoryTitle: metadata["directory-title"] || metadata["nav-label"],
    directoryKicker: metadata["directory-kicker"] || "PORTFOLIO",
    directoryCategory: metadata["directory-category"] || "",
    url: route,
    image: metadata["directory-image"] || "",
    imageWebp: metadata["directory-image-webp"] || "",
    imageAlt:
      metadata["directory-image-alt"] ||
      `${metadata["nav-label"]} preview`,
    imageFit: metadata["directory-image-fit"] || "",
    logo: metadata["directory-logo"] || "",
    logoAlt: metadata["directory-logo-alt"] || `${metadata["nav-label"]} logo`,
  });
}

const catalogPath = path.join(root, "assets", "data", "site-catalog.json");
fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
fs.writeFileSync(
  catalogPath,
  `${JSON.stringify({ version: 1, pages }, null, 2)}\n`,
);

const searchPages = [
  path.join(root, "index.html"),
  ...collectHtmlFiles(path.join(root, "pages")),
]
  .filter((filePath) => fs.existsSync(filePath))
  .map((filePath) => {
    const relativePath = path.relative(root, filePath);
    const route = routeFromHtmlPath(relativePath);
    const html = fs.readFileSync(filePath, "utf8");
    const metadata = readPageMetadata(html);
    const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i);
    const title = decodeHtmlEntities(
      metadata["nav-label"] ||
        titleMatch?.[1].replace(/<[^>]*>/g, " ") ||
        path.basename(filePath, ".html"),
    )
      .replace(/\s+/g, " ")
      .trim();
    const routeSegments = route.split("/").filter(Boolean);
    const firstPageSegment =
      routeSegments[0] === "pages" ? routeSegments[1] || "" : "";
    const parentFolder = path.posix.extname(firstPageSegment)
      ? ""
      : firstPageSegment;
    const section = metadata["nav-section"] || "";

    return {
      url: route,
      title,
      label: metadata["nav-label"] || title,
      description:
        metadata["nav-description"] || metadata.description || "",
      content: extractPageText(html),
      section,
      parentFolder,
      homeCardTitle: metadata["home-card-title"] || "",
      directoryTitle: metadata["directory-title"] || "",
      directoryCategory: metadata["directory-category"] || "",
      searchCategory: searchCategory(route, section),
    };
  })
  .sort((left, right) => left.url.localeCompare(right.url));

const searchIndexPath = path.join(root, "assets", "data", "search-index.json");
fs.writeFileSync(
  searchIndexPath,
  `${JSON.stringify({ version: 1, pages: searchPages }, null, 2)}\n`,
);

function cardMarkup(page, sourcePath, directoryCategory) {
  const targetUrl = new URL(page.url, rootUrl);
  const href = hrefFromPage(sourcePath, targetUrl);
  const searchable = `${page.label} ${page.description}`.toLocaleLowerCase();
  const toolCategories = {
    "gaming/codm": "CALL OF DUTY: MOBILE",
    "gaming/mlbb": "MOBILE LEGENDS: BANG BANG",
    "web-dev": "WEB DEVELOPMENT",
  };
  const toolCategory = directoryCategory === "tools"
    ? `<span class="directory-category">${escapeHtml(
        toolCategories[page.directoryCategory] ||
          (page.directoryCategory || page.parentFolder)
            .replace(/[-_/]+/g, " ")
            .toLocaleUpperCase(),
      )}</span>`
    : "";
  return `\n          <article class="tool-card directory-card" data-directory-card data-search="${escapeHtml(searchable)}">
            ${toolCategory}
            <h2>${escapeHtml(page.label)}</h2>
            <p>${escapeHtml(page.description)}</p>
            <a class="text-link" href="${escapeHtml(href)}">Explore <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
          </article>`;
}

function homeCardBrand(page, categoryParts) {
  const routeSegments = page.url
    .split(/[?#]/, 1)[0]
    .split("/")
    .filter(Boolean);
  if (page.parentFolder === "gaming") {
    const gameFolder = (routeSegments[2] || "").toLowerCase();
    const knownBrands = {
      codm: "CALL OF DUTY: MOBILE",
      mlbb: "MOBILE LEGENDS: BANG BANG",
    };
    return (
      knownBrands[gameFolder] ||
      gameFolder.replace(/[-_]+/g, " ").toLocaleUpperCase() ||
      "GAMING"
    );
  }
  if (page.parentFolder === "web-dev") return "WEB DEVELOPMENT";
  if (categoryParts[0] === "web-dev") return "WEB DEVELOPMENT";
  return (
    page.parentFolder.replace(/[-_]+/g, " ").toLocaleUpperCase() ||
    "MOB EXTRA"
  );
}

function homeCardMarkup(page, index, section) {
  const targetUrl = new URL(page.url, rootUrl);
  const href = hrefFromPage("index.html", targetUrl);
  const title = page.homeCardTitle || page.label;
  const description = page.description || "";
  const categoryParts = page.directoryCategory.split("/");
  const routeSegments = page.url
    .split(/[?#]/, 1)[0]
    .split("/")
    .filter(Boolean);
  const gameCode = page.parentFolder === "gaming"
    ? (routeSegments[2] || "GAMES").toLocaleUpperCase()
    : categoryParts[0] === "gaming"
      ? (categoryParts[1] || "GAME").toLocaleUpperCase()
      : "";
  const isTestServer = /test|advanced server/i.test(title);
  const isFormatter = /formatter|name/i.test(title);
  const isRedeem = /redeem|codes?/i.test(title);
  const theme =
    page.directoryCategory === "construction"
      ? "eng"
      : gameCode === "MLBB" || categoryParts[1] === "mlbb"
      ? "mlbb"
      : isTestServer
        ? "ptb"
        : "codm";
  const icon =
    section === "gaming"
      ? isTestServer
        ? "fa-flask"
        : isFormatter
          ? "fa-font"
          : isRedeem
            ? "fa-ticket"
            : "fa-gamepad"
      : page.directoryCategory === "construction"
        ? "fa-helmet-safety"
      : categoryParts[1] === "codm"
        ? "fa-font"
        : "fa-code";
  const cardKind =
    section === "gaming"
      ? isTestServer
        ? "TEST SERVER"
        : isFormatter
          ? "PLAYER TOOL"
          : isRedeem
            ? "REDEEM"
            : "GAME HUB"
      : page.directoryCategory === "construction"
        ? "WORKSPACE"
        : "UTILITY";
  const categoryLabel =
    gameCode === "CODM"
      ? "CALL OF DUTY: MOBILE"
      : gameCode === "MLBB"
        ? "MOBILE LEGENDS: BANG BANG"
        : page.directoryCategory === "construction"
          ? "CONSTRUCTION WORKSPACE"
        : section === "gaming"
          ? gameCode === "GAMES"
            ? "GAMING HUBS"
            : `${gameCode} GAME HUB`
          : categoryParts[0] === "web-dev"
            ? "WEB DEVELOPMENT"
            : `${gameCode || "MOB EXTRA"} UTILITY`;
  const artText =
    gameCode === "CODM"
      ? isTestServer
        ? "CODM<br/>TEST BUILD"
        : isFormatter
          ? "CODM<br/>IGN"
          : isRedeem
            ? "COD<br/>REWARDS"
            : "CODM<br/>GAME HUB"
      : gameCode === "MLBB"
        ? isTestServer
          ? "MLBB<br/>ADVANCED"
          : isRedeem
            ? "MLBB<br/>REWARDS"
            : "MLBB<br/>GAME HUB"
        : page.directoryCategory === "construction"
          ? "CONSTRUCTION<br/>TOOLS"
        : /px/i.test(title)
          ? "PX<br/>REM"
          : `${escapeHtml(gameCode || "WEB")}<br/>${section === "gaming" ? "GAMING" : "TOOLS"}`;
  const brand = homeCardBrand(page, categoryParts)
    .split(/\s+/)
    .map(escapeHtml)
    .join("<br/>");
  const decoration =
    theme === "eng"
      ? '<div class="art-blueprint"></div>'
      : theme === "mlbb"
      ? '<div class="art-sun"></div>'
      : theme === "ptb"
        ? '<div class="art-cross"></div>'
        : '<div class="art-ring"></div>';
  return `\n          <a class="hub-card card-${theme}" href="${escapeHtml(href)}" data-reveal>
            <div class="card-top">
              <span class="game-icon icon-${theme}"><i class="fa-solid ${icon}" aria-hidden="true"></i></span>
              <span class="card-number">${String(index + 1).padStart(2, "0")} / ${cardKind}</span>
              <span class="arrow-circle"><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></span>
            </div>
            <div class="card-art card-art-${theme}">
              ${decoration}
              <span class="card-art-watermark" aria-hidden="true">${brand}</span>
              <span>${artText}</span>
              <b>${String(index + 1).padStart(2, "0")}</b>
            </div>
            <div class="card-body">
              <span class="category-label">${escapeHtml(categoryLabel)}</span>
              <h3>${escapeHtml(title)}</h3>
              <p>${escapeHtml(description)}</p>
              <span class="text-link">Explore <b><i class="fa-solid fa-arrow-right" aria-hidden="true"></i></b></span>
            </div>
          </a>`;
}

const directoryFiles = [
  "pages/gaming/index.html",
  "pages/gaming/codm/index.html",
  "pages/gaming/mlbb/index.html",
  "pages/web-dev/index.html",
  "pages/tools/index.html",
  "pages/programming/index.html",
];
let generatedCards = 0;
for (const relativePath of directoryFiles) {
  const fullPath = path.join(root, ...relativePath.split("/"));
  let html = fs.readFileSync(fullPath, "utf8");
  const marker = /<!-- STATIC_DIRECTORY_BEGIN:([^ ]+) -->[\s\S]*?<!-- STATIC_DIRECTORY_END -->/;
  const current = html.match(marker);
  if (!current) {
    throw new Error(`Static directory markers are missing in ${relativePath}`);
  }
  const category = current[1];
  const directoryPages = pages.filter((page) =>
    category === "tools"
      ? page.section === "tools"
      : page.directoryCategory === category,
  );
  generatedCards += directoryPages.length;
  const content = directoryPages.length
    ? directoryPages
        .map((page) => cardMarkup(page, relativePath, category))
        .join("")
    : '\n          <p class="content-card directory-empty">More resources will be listed here as they become available.</p>';
  html = html.replace(
    marker,
    `<!-- STATIC_DIRECTORY_BEGIN:${category} -->${content}\n        <!-- STATIC_DIRECTORY_END -->`,
  );
  fs.writeFileSync(fullPath, html);
}

const homeDirectories = [
  {
    section: "home-gaming",
    category: (page) =>
      page.parentFolder === "gaming" &&
      !page.url.split(/[?#]/, 1)[0].endsWith("pages/gaming/"),
  },
  {
    section: "home-tools",
    category: (page) => page.section === "tools",
  },
];
let generatedHomeCards = 0;
const homePath = path.join(root, "index.html");
let homeHtml = fs.readFileSync(homePath, "utf8");
for (const directory of homeDirectories) {
  const marker = new RegExp(
    `<!-- AUTO-DIRECTORY:START section="${directory.section}" -->[\\s\\S]*?<!-- AUTO-DIRECTORY:END -->`,
  );
  const current = homeHtml.match(marker);
  if (!current) {
    throw new Error(`Home directory markers are missing for ${directory.section}`);
  }
  const directoryPages = pages.filter(directory.category);
  generatedHomeCards += directoryPages.length;
  const cards = directoryPages.length
    ? directoryPages
        .map((page, index) =>
          homeCardMarkup(
            page,
            index,
            directory.section === "home-gaming" ? "gaming" : "tools",
          ),
        )
        .join("")
    : '\n          <p class="content-card directory-empty">More resources will be listed here as they become available.</p>';
  homeHtml = homeHtml.replace(
    marker,
    `<!-- AUTO-DIRECTORY:START section="${directory.section}" -->${cards}\n          <!-- AUTO-DIRECTORY:END -->`,
  );
}
fs.writeFileSync(homePath, homeHtml);

console.log(
  `Synchronized ${pages.length} catalog pages, ${generatedCards} directory cards, and ${generatedHomeCards} home cards.`,
);
