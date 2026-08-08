import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";

const source = fs.readFileSync(new URL("../analytics.js", import.meta.url), "utf8");

function storage() {
  const values = new Map();
  return {
    getItem(key) { return values.get(key) || null; },
    setItem(key, value) { values.set(key, value); }
  };
}

function runClient({ enabled, endpoint = "https://analytics.example/events" }) {
  const sent = [];
  const context = {
    AbortSignal,
    Blob,
    TextEncoder,
    URL,
    Date,
    Math,
    location: { pathname: "/taobao-escape-product/", hash: "" },
    document: { referrer: "https://source.example/article" },
    innerWidth: 390,
    localStorage: storage(),
    sessionStorage: storage(),
    navigator: { sendBeacon(url, body) { sent.push({ url, body }); return true; } },
    window: {
      TAOBAO_ESCAPE_ANALYTICS_ENABLED: enabled,
      TAOBAO_ESCAPE_ANALYTICS_ENDPOINT: endpoint
    }
  };
  context.globalThis = context;
  vm.runInNewContext(source, context);
  return { sent, window: context.window };
}

test("disabled analytics makes no request, including page open", () => {
  const { sent, window } = runClient({ enabled: false });
  window.TAOBAO_ESCAPE_TRACK("recognition_completed", { item_count: 3 });
  assert.equal(sent.length, 0);
});

test("enabled analytics sends an anonymous whitelisted event only", async () => {
  const { sent, window } = runClient({ enabled: true });
  window.TAOBAO_ESCAPE_TRACK("recognition_completed", {
    item_count: 3,
    product_title: "must not be sent",
    price: 99
  });
  assert.equal(sent.length, 2);
  const body = JSON.parse(await sent[1].body.text());
  assert.equal(body.event_name, "recognition_completed");
  assert.equal(body.device_class, "mobile");
  assert.equal(body.referrer, "https://source.example");
  assert.deepEqual(body.data, { item_count: 3 });
  assert.equal("product_title" in body, false);
  assert.equal("price" in body, false);
  assert.match(body.visitor_id, /^v_/);
  assert.match(body.session_id, /^s_/);
});
