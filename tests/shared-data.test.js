const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const source = fs.readFileSync(
  path.join(__dirname, "..", "assets", "js", "server", "shared-data.js"),
  "utf8",
);
const redeemCodesSource = "const redeemCodesData = `r-code: test-code`;";
const projectData = JSON.stringify({
  slug: "test-project",
  type: "residential",
  title: "Test Project",
  description: "A test project.",
  status: "Completed",
  area: { value: 100, unit: "sqm" },
  location: "Test location",
  budget: { display: "PHP 1000" },
  completed: "2026-01",
  scope: ["Test scope"],
  qualityAssurance: "Test QA",
  coverImage: "cover.png",
  images: ["cover.png"],
});

function createClient(resolveResponse) {
  const requests = [];
  const storage = new Map();
  const window = {
    setTimeout,
    clearTimeout,
    localStorage: {
      getItem: (key) => storage.get(key) || null,
      setItem: (key, value) => storage.set(key, value),
    },
  };
  const fetch = async (url, options) => {
    requests.push({ url, cache: options.cache });
    return resolveResponse(url);
  };

  vm.runInNewContext(source, {
    AbortController,
    URL,
    document: {
      currentScript: {
        src: "https://mob-extra.github.io/mob-extra/assets/js/server/shared-data.js",
      },
    },
    fetch,
    console: { warn() {}, error() {} },
    window,
  });

  return { client: window.MobExtraDataClient, requests };
}

function response(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? "OK" : "Unavailable",
    text: async () => body,
    json: async () => JSON.parse(body),
  };
}

function repositoryNumber(url) {
  return Number(url.match(/shared-data-repo\.(\d)/)?.[1]);
}

test("uses repository 1 alone and requests fresh data", async () => {
  const { client, requests } = createClient(() =>
    response(redeemCodesSource),
  );

  const result = await client.loadRedeemCodes("codm");

  assert.equal(result.repositoryNumber, 1);
  assert.deepEqual(requests.map(({ url }) => repositoryNumber(url)), [1]);
  assert.equal(requests[0].cache, "no-store");
});

test("re-fetches repository 1 for each data load", async () => {
  let version = 0;
  const { client, requests } = createClient(() => {
    version += 1;
    return response(
      "const redeemCodesData = `r-code: version-" + version + "`;",
    );
  });

  const first = await client.loadRedeemCodes("codm");
  const second = await client.loadRedeemCodes("codm");

  assert.equal(first.data, "r-code: version-1");
  assert.equal(second.data, "r-code: version-2");
  assert.deepEqual(requests.map(({ url }) => repositoryNumber(url)), [1, 1]);
});

test("falls back to repository 2 only after repository 1 fails", async () => {
  const { client, requests } = createClient((url) =>
    repositoryNumber(url) === 1
      ? response("", 503)
      : response(redeemCodesSource),
  );

  const result = await client.loadRedeemCodes("codm");

  assert.equal(result.repositoryNumber, 2);
  assert.deepEqual(requests.map(({ url }) => repositoryNumber(url)), [1, 2]);
});

test("falls back when repository 1 returns data that fails validation", async () => {
  const { client, requests } = createClient((url) =>
    repositoryNumber(url) === 1
      ? response("not a redeem-code source")
      : response(redeemCodesSource),
  );

  const result = await client.loadRedeemCodes("codm");

  assert.equal(result.repositoryNumber, 2);
  assert.deepEqual(requests.map(({ url }) => repositoryNumber(url)), [1, 2]);
});

test("continues in order to repository 3 after repositories 1 and 2 fail", async () => {
  const { client, requests } = createClient((url) =>
    repositoryNumber(url) === 3
      ? response(redeemCodesSource)
      : response("", 503),
  );

  const result = await client.loadRedeemCodes("codm");

  assert.equal(result.repositoryNumber, 3);
  assert.deepEqual(requests.map(({ url }) => repositoryNumber(url)), [1, 2, 3]);
});

test("portfolio records also start at repository 1 regardless of index metadata", async () => {
  const index = JSON.stringify({
    version: 1,
    owners: {
      example: {
        folders: ["project"],
        imageFilesByFolder: { project: ["cover.png"] },
        repositoryNumber: 3,
      },
    },
  });
  const { client, requests } = createClient((url) =>
    url.includes("shared-data-repo.")
      ? response(projectData)
      : response(index),
  );

  const result = await client.loadPortfolioProjects("example");

  assert.equal(result.projects.length, 1);
  assert.equal(result.projects[0].repositoryNumber, 1);
  assert.deepEqual(
    requests
      .filter(({ url }) => url.includes("shared-data-repo."))
      .map(({ url }) => repositoryNumber(url)),
    [1],
  );
  assert.ok(requests.every(({ cache }) => cache === "no-store"));
});
