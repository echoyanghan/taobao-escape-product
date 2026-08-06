import assert from "node:assert/strict";
import test from "node:test";
import { handler } from "../fc/fc_handler.mjs";

const githubOrigin = "https://echoyanghan.github.io";

test("FC handler returns a controlled validation error with GitHub Pages CORS", async () => {
  const originalKey = process.env.DASHSCOPE_API_KEY;
  process.env.DASHSCOPE_API_KEY = "test-key";
  try {
    const response = await handler({
      requestContext: { http: { method: "POST" } },
      headers: { origin: githubOrigin },
      body: "{}"
    });
    assert.equal(response.statusCode, 400);
    assert.equal(response.headers["Access-Control-Allow-Origin"], githubOrigin);
    assert.deepEqual(JSON.parse(response.body), { error: "没有收到截图" });
  } finally {
    if (originalKey === undefined) delete process.env.DASHSCOPE_API_KEY;
    else process.env.DASHSCOPE_API_KEY = originalKey;
  }
});

test("FC handler accepts browser preflight without calling the model", async () => {
  const response = await handler({
    requestContext: { http: { method: "OPTIONS" } },
    headers: { origin: githubOrigin },
    body: ""
  });
  assert.equal(response.statusCode, 204);
  assert.equal(response.headers["Access-Control-Allow-Origin"], githubOrigin);
});
