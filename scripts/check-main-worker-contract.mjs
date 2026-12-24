import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const sourceArg = process.env.TESTAGRAM_MAIN_WORKER_SOURCE;
assert.ok(
  sourceArg,
  "Set TESTAGRAM_MAIN_WORKER_SOURCE to the candidate Main worker/index.ts path.",
);
const workerPath = resolve(process.cwd(), sourceArg);
const worker = readFileSync(workerPath, "utf8");
const federationWorkerPath = resolve(dirname(workerPath), "federation.ts");
const federationWorker = readFileSync(federationWorkerPath, "utf8");
const emailAuthWorkerPath = resolve(dirname(workerPath), "email-auth.ts");
const emailAuthWorker = readFileSync(emailAuthWorkerPath, "utf8");
const inventory = JSON.parse(
  readFileSync("contracts/route-inventory/backend-public-routes.json", "utf8"),
);
const openapi = readFileSync("contracts/openapi/testagram-v1.yaml", "utf8");
const contracted = inventory.routes.filter((route) => route.status === "contracted");
const paths = openapi
  .split("\n")
  .filter((line) => line.startsWith("  /") && line.endsWith(":"))
  .map((line) => line.slice(2, -1));

const contractedPaths = new Set(contracted.map((route) => route.path));
assert.equal(
  contractedPaths.size,
  paths.length,
  "Every public OpenAPI path must be represented by contracted route operations.",
);
for (const path of paths) {
  assert.ok(
    contracted.some((route) => route.path === path),
    "OpenAPI route is absent from the contracted route inventory: " + path,
  );
}
for (const route of contracted) {
  const token = 'p==="' + route.path + '"';
  const spacedToken = 'p === "' + route.path + '"';
  const emailAuthRoute = route.path.startsWith("/api/auth/") &&
    (emailAuthWorker.includes('case "' + route.path + '":') ||
      (route.method === "GET" && emailAuthWorker.includes('path === "' + route.path + '"')));
  assert.ok(
    worker.includes(token) || worker.includes(spacedToken) || emailAuthRoute,
    "The candidate Main Worker does not implement contracted route " +
      route.method + " " + route.path,
  );
}
const messageSendGate = inventory.routes.find(
  (route) => route.method === "POST" && route.path === "/api/messages",
);
assert.ok(messageSendGate, "The message-send gate must remain explicit in the route inventory.");
assert.equal(
  messageSendGate.status,
  "registered-only",
  "Message sending must not become a public API before client-side E2EE is ready.",
);
assert.ok(
  messageSendGate.reason.includes("E2EE_NOT_READY") &&
    worker.includes("E2EE_NOT_READY"),
  "Main must fail closed with E2EE_NOT_READY until verified device keys and client-side encryption are implemented.",
);
const messagesPathStart = openapi.indexOf("  /api/messages:");
assert.notEqual(messagesPathStart, -1, "The metadata-only GET messages route must remain contracted.");
const nextMessagesPath = openapi.indexOf("\n  /", messagesPathStart + 1);
const messagesPathBlock = openapi.slice(
  messagesPathStart,
  nextMessagesPath === -1 ? openapi.length : nextMessagesPath,
);
assert.ok(
  !/^\s+post:/m.test(messagesPathBlock),
  "POST /api/messages must not be published in OpenAPI while E2EE_NOT_READY is active.",
);
assert.ok(
  worker.includes("function platformBloggerBlogId") ||
    worker.includes("platformBloggerBlogId("),
  "Main must retain the explicit member-owned Blogger destination boundary.",
);
assert.ok(
  !worker.includes("/api/social/posts") && !worker.includes("/api/feed/home"),
  "The candidate Main Worker must not restore retired competing Backend API paths.",
);
const activityPub = readFileSync(
  "contracts/protocols/activitypub-main-worker-v1.yaml",
  "utf8",
);
const activityPubPaths = activityPub
  .split("\n")
  .filter((line) => line.startsWith("  /") && line.endsWith(":"))
  .map((line) => line.slice(2, -1));
assert.ok(activityPubPaths.length >= 20, "The active ActivityPub contract must include the Main protocol surface.");
for (const path of activityPubPaths) {
  if (path.includes("{actor_id}")) {
    assert.ok(
      federationWorker.includes(String.raw`const actorMatch = /^\/ap\/actors\/`),
      "Main Worker actor collection route is missing for " + path,
    );
  } else if (path === "/inbox") {
    assert.ok(federationWorker.includes('path === "/inbox"'), "Main Worker default inbox route is missing.");
  } else {
    assert.ok(
      federationWorker.includes('path === "' + path + '"'),
      "Main Worker does not implement the active ActivityPub route " + path,
    );
  }
}
console.log(
  "Main Worker contract consumer gate passed: " +
    contracted.length +
    " centrally contracted routes are implemented by " +
    workerPath,
);
