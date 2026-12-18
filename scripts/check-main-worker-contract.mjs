import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const sourceArg = process.env.TESTAGRAM_MAIN_WORKER_SOURCE;
assert.ok(
  sourceArg,
  "Set TESTAGRAM_MAIN_WORKER_SOURCE to the candidate Main worker/index.ts path.",
);
const workerPath = resolve(process.cwd(), sourceArg);
const worker = readFileSync(workerPath, "utf8");
const inventory = JSON.parse(
  readFileSync("contracts/route-inventory/backend-public-routes.json", "utf8"),
);
const openapi = readFileSync("contracts/openapi/testagram-v1.yaml", "utf8");
const contracted = inventory.routes.filter((route) => route.status === "contracted");
const paths = openapi
  .split("\n")
  .filter((line) => line.startsWith("  /") && line.endsWith(":"))
  .map((line) => line.slice(2, -1));

assert.equal(
  contracted.length,
  paths.length,
  "The route inventory and public OpenAPI must publish the same number of contracted paths.",
);
for (const path of paths) {
  assert.ok(
    contracted.some((route) => route.path === path),
    "OpenAPI route is absent from the contracted route inventory: " + path,
  );
}
for (const route of contracted) {
  const escaped = route.path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const routePattern = new RegExp(
    'if\\s*\\(\\s*p\\s*===\\s*["\\\']' + escaped + '["\\\']',
  );
  assert.match(
    worker,
    routePattern,
    "The candidate Main Worker does not implement contracted route " +
      route.method + " " + route.path,
  );
}
assert.ok(
  worker.includes("function platformBloggerBlogId") ||
    worker.includes("platformBloggerBlogId("),
  "Main must retain the explicit member-owned Blogger destination boundary.",
);
assert.ok(
  !worker.includes("/api/social/posts") && !worker.includes("/api/feed/home"),
  "The candidate Main Worker must not restore retired competing Backend API paths.",
);
console.log(
  "Main Worker contract consumer gate passed: " +
    contracted.length +
    " centrally contracted routes are implemented by " +
    workerPath,
);
