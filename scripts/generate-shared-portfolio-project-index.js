const fs = require("node:fs");
const path = require("node:path");

const listingPaths = process.argv.slice(2);
if (listingPaths.length !== 3) {
  throw new Error(
    "Pass one git ls-tree file listing for each shared-data repository.",
  );
}

function isValidOwnerId(value) {
  return /^[a-z0-9][a-z0-9-]*$/i.test(value);
}

function isValidFolderName(value) {
  return (
    value.trim() &&
    value !== "." &&
    value !== ".." &&
    !value.includes("/") &&
    !value.includes("\\")
  );
}

function isImageFileName(value) {
  return (
    isValidFolderName(value) &&
    /\.(?:avif|gif|jpe?g|png|webp)$/i.test(value)
  );
}

const owners = new Map();
for (const [repositoryIndex, listingPath] of listingPaths.entries()) {
  const repositoryNumber = repositoryIndex + 1;
  const files = fs.readFileSync(listingPath, "utf8").split(/\r?\n/);

  for (const file of files) {
    const segments = file.split("/");
    if (
      segments.length < 5 ||
      segments[0] !== "portfolio" ||
      segments[2] !== "project" ||
      !isValidOwnerId(segments[1]) ||
      !isValidFolderName(segments[3])
    ) {
      continue;
    }

    const ownerId = segments[1];
    if (!owners.has(ownerId)) {
      owners.set(ownerId, {
        folders: new Set(),
        imageFilesByFolder: new Map(),
        repositoryNumber,
      });
    }
    const owner = owners.get(ownerId);
    owner.folders.add(segments[3]);
    if (
      repositoryNumber === owner.repositoryNumber &&
      segments.length === 5 &&
      isImageFileName(segments[4])
    ) {
      if (!owner.imageFilesByFolder.has(segments[3])) {
        owner.imageFilesByFolder.set(segments[3], new Set());
      }
      owner.imageFilesByFolder.get(segments[3]).add(segments[4]);
    }
  }
}

const index = {
  version: 1,
  owners: Object.fromEntries(
    [...owners.entries()]
      .sort(([first], [second]) => first.localeCompare(second))
      .map(([ownerId, owner]) => [
        ownerId,
        {
          folders: [...owner.folders].sort((first, second) =>
            first.localeCompare(second),
          ),
          imageFilesByFolder: Object.fromEntries(
            [...owner.imageFilesByFolder.entries()]
              .sort(([first], [second]) => first.localeCompare(second))
              .map(([folder, imageFiles]) => [
                folder,
                [...imageFiles].sort((first, second) =>
                  first.localeCompare(second, undefined, { numeric: true }),
                ),
              ]),
          ),
          repositoryNumber: owner.repositoryNumber,
        },
      ]),
  ),
};

const outputPath = path.join(
  process.cwd(),
  "assets",
  "data",
  "shared-portfolio-project-index.json",
);
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(index, null, 2)}\n`);
console.log(
  `Generated project index for ${owners.size} portfolio owner(s) at ${outputPath}.`,
);
