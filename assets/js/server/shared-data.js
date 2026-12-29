(() => {
  "use strict";

  const REPOSITORY_BASE =
    "https://mob-extra.github.io/MOBEXTRA.github.shared-data-repo.";
  const REPOSITORY_NUMBERS = [1, 2, 3];
  const REQUEST_TIMEOUT_MS = 6000;
  const PORTFOLIO_PROJECT_INDEX_URL = new URL(
    "../../data/shared-portfolio-project-index.json",
    document.currentScript.src,
  ).href;
  const REDEEM_CODE_GAMES = {
    codm: "codm-redeem-code",
    mlbb: "mlbb-redeem-code",
  };
  const DATA_FILES = {
    redeemCodes: (game) =>
      `/${REDEEM_CODE_GAMES[game]}/redeem-codes.js`,
    testServer: "/codm-test-server/codm-config.js",
    garenaTestServer: "/codm-test-server/garena-download-links.js",
  };

  function stripComments(source) {
    let output = "";
    let quote = "";
    let escaped = false;
    let lineComment = false;
    let blockComment = false;

    for (let index = 0; index < source.length; index += 1) {
      const character = source[index];
      const next = source[index + 1];

      if (lineComment) {
        if (character === "\n") {
          lineComment = false;
          output += character;
        }
        continue;
      }
      if (blockComment) {
        if (character === "*" && next === "/") {
          blockComment = false;
          index += 1;
        } else if (character === "\n") {
          output += character;
        }
        continue;
      }
      if (quote) {
        output += character;
        if (escaped) {
          escaped = false;
        } else if (character === "\\") {
          escaped = true;
        } else if (character === quote) {
          quote = "";
        }
        continue;
      }
      if (character === "/" && next === "/") {
        lineComment = true;
        index += 1;
      } else if (character === "/" && next === "*") {
        blockComment = true;
        index += 1;
      } else {
        output += character;
        if (character === '"' || character === "'") quote = character;
      }
    }

    return output;
  }

  function readAssignmentObject(source, name) {
    const assignment = new RegExp(
      `\\b(?:const|let|var)\\s+${name}\\s*=\\s*`,
    ).exec(source);
    if (!assignment) {
      throw new Error(`The shared source does not define ${name}.`);
    }

    const start = source.indexOf("{", assignment.index + assignment[0].length);
    if (start < 0) {
      throw new Error(`The shared source has an invalid ${name} object.`);
    }

    let depth = 0;
    let quote = "";
    let escaped = false;
    let lineComment = false;
    let blockComment = false;
    let end = -1;

    for (let index = start; index < source.length; index += 1) {
      const character = source[index];
      const next = source[index + 1];

      if (lineComment) {
        if (character === "\n") lineComment = false;
        continue;
      }
      if (blockComment) {
        if (character === "*" && next === "/") {
          blockComment = false;
          index += 1;
        }
        continue;
      }
      if (quote) {
        if (escaped) {
          escaped = false;
        } else if (character === "\\") {
          escaped = true;
        } else if (character === quote) {
          quote = "";
        }
        continue;
      }
      if (character === "/" && next === "/") {
        lineComment = true;
        index += 1;
        continue;
      }
      if (character === "/" && next === "*") {
        blockComment = true;
        index += 1;
        continue;
      }
      if (character === '"' || character === "'") {
        quote = character;
        continue;
      }
      if (character === "{") depth += 1;
      if (character === "}") {
        depth -= 1;
        if (depth === 0) {
          end = index + 1;
          break;
        }
      }
    }

    if (end < 0) {
      throw new Error(`The shared source has an unterminated ${name} object.`);
    }

    let json = stripComments(source.slice(start, end));
    json = json.replace(/(^|[,{]\s*)([A-Za-z_$][\w$]*)\s*:/gm, '$1"$2":');
    json = json.replace(/,\s*([}\]])/g, "$1");

    try {
      return JSON.parse(json);
    } catch (error) {
      throw new Error(`The shared source has invalid ${name} data: ${error.message}`);
    }
  }

  function parseRedeemCodes(source) {
    const match = source.match(
      /\b(?:const|let|var)\s+redeemCodesData\s*=\s*(\[[\s\S]*?\])\s*;/,
    );
    if (!match) {
      throw new Error("The shared source contains no redeem-code data.");
    }

    let entries;
    try {
      entries = JSON.parse(match[1]);
    } catch (error) {
      throw new Error(`The shared redeem-code data is invalid: ${error.message}`);
    }

    if (
      !Array.isArray(entries) ||
      !entries.every(
        (entry) =>
          entry &&
          typeof entry["r-code"] === "string" &&
          typeof entry.description === "string" &&
          typeof entry.version === "string" &&
          typeof entry["data-added"] === "string",
      )
    ) {
      throw new Error("The shared redeem-code data has an invalid entry.");
    }

    return entries;
  }

  function parseTestServer(source) {
    const testServerData = readAssignmentObject(source, "testServerData");
    const notARobot = readAssignmentObject(source, "notARobot");
    if (
      !testServerData ||
      typeof testServerData !== "object" ||
      Array.isArray(testServerData) ||
      !Array.isArray(testServerData.links)
    ) {
      throw new Error("The shared source contains invalid test-server data.");
    }
    return { testServerData, notARobot };
  }

  function parseGarenaTestServer(source) {
    const garenaDownloadLinks = readAssignmentObject(
      source,
      "garenaDownloadLinks",
    );
    if (
      !garenaDownloadLinks ||
      typeof garenaDownloadLinks !== "object" ||
      garenaDownloadLinks.region !== "Garena" ||
      !Array.isArray(garenaDownloadLinks.links)
    ) {
      throw new Error("The shared Garena source has invalid download data.");
    }
    if (
      !garenaDownloadLinks.links.every(
        (link) =>
          typeof link.device === "string" &&
          /^https:\/\/dl\.codm\.cdn\.garenanow\.com\//.test(link.url),
      )
    ) {
      throw new Error(
        "The shared Garena source contains invalid download links.",
      );
    }
    return garenaDownloadLinks;
  }

  function parsePortfolioProject(source) {
    let project;
    try {
      project = JSON.parse(source);
    } catch (error) {
      throw new Error(`The shared project data is invalid JSON: ${error.message}`);
    }

    const isText = (value) => typeof value === "string" && value.trim();
    const isAreaValue = (value) =>
      Number.isFinite(value) ||
      (typeof value === "string" && value.trim().toUpperCase() === "NA");
    const isImageName = (value) =>
      isText(value) && !value.includes("/") && !value.includes("\\");
    if (
      !project ||
      typeof project !== "object" ||
      !isText(project.slug) ||
      !isText(project.type) ||
      !isText(project.title) ||
      !isText(project.description) ||
      !isText(project.status) ||
      !isAreaValue(project.area?.value) ||
      !isText(project.area?.unit) ||
      !isText(project.location) ||
      !isText(project.budget?.display) ||
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(project.completed || "") ||
      !Array.isArray(project.scope) ||
      !project.scope.length ||
      !project.scope.every(isText) ||
      !isText(project.qualityAssurance) ||
      !isImageName(project.coverImage) ||
      !Array.isArray(project.images) ||
      !project.images.length ||
      !project.images.every(isImageName) ||
      !project.images.includes(project.coverImage)
    ) {
      throw new Error("The shared project data is missing required fields.");
    }
    return project;
  }

  async function loadFromRepositories(path, parse) {
    const failures = [];
    for (const number of REPOSITORY_NUMBERS) {
      const url = `${REPOSITORY_BASE}${number}${path}`;
      const controller = new AbortController();
      const timeout = window.setTimeout(
        () => controller.abort(),
        REQUEST_TIMEOUT_MS,
      );

      try {
        const response = await fetch(url, {
          cache: "no-store",
          credentials: "omit",
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const source = await response.text();
        if (!source.trim()) {
          throw new Error("The shared source returned an empty file.");
        }

        return {
          data: parse(source),
          repository: `Repository ${number}`,
          repositoryNumber: number,
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        failures.push(`Repository ${number}: ${message}`);
        console.warn(`[Shared Data] ${failures[failures.length - 1]}`);
      } finally {
        window.clearTimeout(timeout);
      }
    }

    throw new Error(
      `All shared data repositories failed. ${failures.join("; ")}`,
    );
  }

  function isPortfolioProjectFolderName(name) {
    return (
      typeof name === "string" &&
      name.trim() &&
      name !== "." &&
      name !== ".." &&
      !name.includes("/") &&
      !name.includes("\\")
    );
  }

  function isPortfolioProjectImageName(name) {
    return (
      isPortfolioProjectFolderName(name) &&
      /\.(?:avif|gif|jpe?g|png|webp)$/i.test(name)
    );
  }

  function portfolioProjectCacheKey(ownerId) {
    return `mob-extra:portfolio-project-folders:${ownerId}`;
  }

  function readPortfolioProjectCache(ownerId) {
    try {
      const saved = window.localStorage.getItem(
        portfolioProjectCacheKey(ownerId),
      );
      if (!saved) return null;

      const cache = JSON.parse(saved);
      const imageFilesByFolder = cache?.imageFilesByFolder || {};
      if (
        !cache ||
        !Array.isArray(cache.folders) ||
        !REPOSITORY_NUMBERS.includes(cache.repositoryNumber) ||
        !Number.isFinite(cache.cachedAt) ||
        cache.cachedAt > Date.now() ||
        !cache.folders.every(isPortfolioProjectFolderName) ||
        typeof imageFilesByFolder !== "object" ||
        Array.isArray(imageFilesByFolder) ||
        Object.entries(imageFilesByFolder).some(
          ([folder, files]) =>
            !cache.folders.includes(folder) ||
            !Array.isArray(files) ||
            !files.every(isPortfolioProjectImageName),
        )
      ) {
        console.warn(
          `[Shared Data] Cached project folders for "${ownerId}" are invalid.`,
        );
        return null;
      }

      return {
        folders: cache.folders,
        repositoryNumber: cache.repositoryNumber,
        imageFilesByFolder,
        cachedAt: cache.cachedAt,
      };
    } catch (error) {
      console.warn(
        `[Shared Data] Could not read cached project folders for "${ownerId}".`,
        error,
      );
      return null;
    }
  }

  function writePortfolioProjectCache(
    ownerId,
    folders,
    repositoryNumber,
    imageFilesByFolder,
  ) {
    try {
      window.localStorage.setItem(
        portfolioProjectCacheKey(ownerId),
        JSON.stringify({
          folders,
          repositoryNumber,
          imageFilesByFolder,
          cachedAt: Date.now(),
        }),
      );
    } catch (error) {
      console.warn(
        `[Shared Data] Could not cache project folders for "${ownerId}".`,
        error,
      );
    }
  }

  async function listPortfolioProjectFolders(ownerId) {
    const cached = readPortfolioProjectCache(ownerId);
    const controller = new AbortController();
    const timeout = window.setTimeout(
      () => controller.abort(),
      REQUEST_TIMEOUT_MS,
    );

    try {
      const response = await fetch(PORTFOLIO_PROJECT_INDEX_URL, {
        cache: "no-store",
        credentials: "same-origin",
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const index = await response.json();
      if (
        !index ||
        index.version !== 1 ||
        !index.owners ||
        typeof index.owners !== "object" ||
        Array.isArray(index.owners)
      ) {
        throw new Error("The shared portfolio project index is invalid.");
      }

      const owner = Object.prototype.hasOwnProperty.call(index.owners, ownerId)
        ? index.owners[ownerId]
        : null;
      if (
        owner &&
        (!Array.isArray(owner.folders) ||
          !REPOSITORY_NUMBERS.includes(owner.repositoryNumber) ||
          !owner.folders.every(isPortfolioProjectFolderName))
      ) {
        throw new Error(
          `The shared project index entry for "${ownerId}" is invalid.`,
        );
      }
      const imageFilesByFolder = owner?.imageFilesByFolder || {};
      if (
        !imageFilesByFolder ||
        typeof imageFilesByFolder !== "object" ||
        Array.isArray(imageFilesByFolder) ||
        Object.entries(imageFilesByFolder).some(
          ([folder, files]) =>
            !owner.folders.includes(folder) ||
            !Array.isArray(files) ||
            !files.every(isPortfolioProjectImageName),
        )
      ) {
        throw new Error(
          `The shared project image index entry for "${ownerId}" is invalid.`,
        );
      }

      const result = {
        folders: owner ? owner.folders : [],
        repositoryNumber: owner ? owner.repositoryNumber : REPOSITORY_NUMBERS[0],
        imageFilesByFolder,
      };
      writePortfolioProjectCache(
        ownerId,
        result.folders,
        result.repositoryNumber,
        result.imageFilesByFolder,
      );
      return result;
    } catch (error) {
      if (cached) {
        console.warn(
          `[Shared Data] Could not load the project index for "${ownerId}"; using the cached list.`,
          error,
        );
        return cached;
      }
      throw new Error(
        `Could not load the shared portfolio project index. ${error.message}`,
      );
    } finally {
      window.clearTimeout(timeout);
    }
  }

  function loadRedeemCodes(game) {
    const key = String(game || "").toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(REDEEM_CODE_GAMES, key)) {
      return Promise.reject(new Error(`Unknown redeem-code game: ${game}`));
    }
    return loadFromRepositories(DATA_FILES.redeemCodes(key), parseRedeemCodes);
  }

  function loadTestServer() {
    return loadFromRepositories(DATA_FILES.testServer, parseTestServer);
  }

  async function loadGarenaTestServer() {
    const garenaResult = await loadFromRepositories(
      DATA_FILES.garenaTestServer,
      parseGarenaTestServer,
    );
    const globalResult = await loadFromRepositories(
      DATA_FILES.testServer,
      parseTestServer,
    );
    return {
      data: {
        garenaDownloadLinks: garenaResult.data,
        testServerData: globalResult.data.testServerData,
        verification: globalResult.data.notARobot,
      },
      garenaRepository: garenaResult.repositoryNumber,
      verificationRepository: globalResult.repositoryNumber,
    };
  }

  async function loadPortfolioProjects(ownerId) {
    const owner = String(ownerId || "").trim();
    if (!/^[a-z0-9][a-z0-9-]*$/i.test(owner)) {
      throw new Error("A valid shared portfolio owner ID is required.");
    }

    const directory = await listPortfolioProjectFolders(owner);
    const projectResults = await Promise.all(
      directory.folders.map(async (folder) => {
        const projectPath = `/portfolio/${owner}/project/${encodeURIComponent(folder)}`;
        try {
          const result = await loadFromRepositories(
            `${projectPath}/project.json`,
            parsePortfolioProject,
          );
          return {
            project: result.data,
            folder,
            imageFiles: directory.imageFilesByFolder[folder] || [],
            repositoryNumber: result.repositoryNumber,
            assetBaseUrl: `${REPOSITORY_BASE}${result.repositoryNumber}${projectPath}/`,
          };
        } catch (error) {
          console.warn(
            `[Shared Data] Portfolio project "${folder}" could not be loaded.`,
            error,
          );
          return { folder, error };
        }
      }),
    );
    const projects = projectResults.filter((result) => result.project);
    const errors = projectResults.filter((result) => result.error);
    if (directory.folders.length && !projects.length) {
      throw new Error("The portfolio folders were found, but no project data could be loaded.");
    }

    projects.sort((first, second) => {
      const byDate = second.project.completed.localeCompare(
        first.project.completed,
      );
      return byDate || first.project.title.localeCompare(second.project.title);
    });

    return {
      projects,
      errors,
      repositoryNumber: directory.repositoryNumber,
    };
  }

  window.MobExtraDataClient = Object.freeze({
    loadRedeemCodes,
    loadTestServer,
    loadGarenaTestServer,
    loadPortfolioProjects,
  });
})();
