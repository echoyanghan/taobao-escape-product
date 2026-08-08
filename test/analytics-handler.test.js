import assert from "node:assert/strict";
import test from "node:test";
import { handler } from "../analytics-fc/fc_handler.mjs";

const githubOrigin = "https://echoyanghan.github.io";
const validPayload = {
  event_name: "recognition_completed",
  visitor_id: "v_test",
  session_id: "s_test",
  timestamp: "2026-08-08T12:00:00.000Z",
  app_version: "20260808a",
  path: "/taobao-escape-product/",
  referrer: "https://example.com",
  device_class: "mobile",
  data: { item_count: 4 }
};

test("analytics FC accepts a whitelisted anonymous event with Pages CORS", async () => {
  const logs = [];
  const originalLog = console.log;
  console.log = (line) => logs.push(line);
  try {
    const response = await handler({
      requestContext: { http: { method: "POST" } },
      headers: { origin: githubOrigin },
      body: JSON.stringify({ ...validPayload, product_title: "must-not-be-logged" })
    });
    assert.equal(response.statusCode, 202);
    assert.equal(response.headers["Access-Control-Allow-Origin"], githubOrigin);
    assert.deepEqual(JSON.parse(response.body), { ok: true });
    const logged = JSON.parse(logs[0]);
    assert.equal(logged.event_name, "recognition_completed");
    assert.equal("product_title" in logged, false);
  } finally {
    console.log = originalLog;
  }
});

test("analytics FC accepts preflight for the future custom domain", async () => {
  const response = await handler({
    requestContext: { http: { method: "OPTIONS" } },
    headers: { origin: "https://taobye.cn" },
    body: ""
  });
  assert.equal(response.statusCode, 204);
  assert.equal(response.headers["Access-Control-Allow-Origin"], "https://taobye.cn");
});

test("analytics FC accepts the raw HTTP body provided by an HTTP trigger", async () => {
  const logs = [];
  const originalLog = console.log;
  console.log = (line) => logs.push(line);
  try {
    const response = await handler(JSON.stringify(validPayload));
    assert.equal(response.statusCode, 202);
    assert.equal(JSON.parse(logs[0]).visitor_id, "v_test");
  } finally {
    console.log = originalLog;
  }
});

test("analytics FC accepts an already parsed HTTP request body", async () => {
  const response = await handler({
    requestContext: { http: { method: "POST" } },
    headers: { origin: githubOrigin },
    body: validPayload
  });
  assert.equal(response.statusCode, 202);
});

test("analytics FC rejects non-whitelisted events and origins", async () => {
  const eventResponse = await handler({
    requestContext: { http: { method: "POST" } },
    headers: { origin: githubOrigin },
    body: JSON.stringify({ ...validPayload, event_name: "cart_contents" })
  });
  const originResponse = await handler({
    requestContext: { http: { method: "POST" } },
    headers: { origin: "https://untrusted.example" },
    body: JSON.stringify(validPayload)
  });
  assert.equal(eventResponse.statusCode, 400);
  assert.equal(originResponse.statusCode, 403);
  assert.equal(originResponse.headers["Access-Control-Allow-Origin"], undefined);
});
