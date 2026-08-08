(function () {
  "use strict";

  const EVENT_NAMES = new Set([
    "page_open",
    "screenshot_upload_started",
    "recognition_completed",
    "recognition_failed",
    "mock_checkout_completed",
    "next_day_review_completed"
  ]);
  const MAX_PAYLOAD_BYTES = 2048;
  const STORAGE_KEY = "taobao-escape-analytics-visitor-id";
  const SESSION_KEY = "taobao-escape-analytics-session-id";

  function randomId(prefix) {
    const source = globalThis.crypto?.randomUUID?.();
    return `${prefix}_${source || `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`}`;
  }

  function storedId(storage, key, prefix) {
    try {
      const existing = storage.getItem(key);
      if (existing) return existing;
      const created = randomId(prefix);
      storage.setItem(key, created);
      return created;
    } catch {
      return randomId(prefix);
    }
  }

  function normalizedData(data) {
    const result = {};
    if (Number.isInteger(data?.item_count) && data.item_count >= 0 && data.item_count <= 99) {
      result.item_count = data.item_count;
    }
    if (typeof data?.coupon_used === "boolean") result.coupon_used = data.coupon_used;
    if (typeof data?.error_code === "string" && /^[a-z_]{1,40}$/.test(data.error_code)) {
      result.error_code = data.error_code;
    }
    return result;
  }

  function send(payload) {
    const endpoint = window.TAOBAO_ESCAPE_ANALYTICS_ENDPOINT;
    if (!window.TAOBAO_ESCAPE_ANALYTICS_ENABLED || !endpoint) return;

    const body = JSON.stringify(payload);
    if (new TextEncoder().encode(body).length > MAX_PAYLOAD_BYTES) return;

    try {
      const blob = new Blob([body], { type: "text/plain;charset=UTF-8" });
      if (navigator.sendBeacon?.(endpoint, blob)) return;
      fetch(endpoint, {
        method: "POST",
        body,
        headers: { "Content-Type": "text/plain;charset=UTF-8" },
        keepalive: true,
        signal: AbortSignal.timeout?.(1500)
      }).catch(() => {});
    } catch {
      // Analytics must never change the product flow.
    }
  }

  window.TAOBAO_ESCAPE_TRACK = function track(name, data = {}) {
    if (!EVENT_NAMES.has(name)) return;
    send({
      event_name: name,
      visitor_id: storedId(localStorage, STORAGE_KEY, "v"),
      session_id: storedId(sessionStorage, SESSION_KEY, "s"),
      timestamp: new Date().toISOString(),
      app_version: "20260808a",
      path: `${location.pathname}${location.hash}`.slice(0, 160),
      referrer: referrerOrigin(),
      device_class: innerWidth < 768 ? "mobile" : "desktop",
      data: normalizedData(data)
    });
  };

  function referrerOrigin() {
    try {
      return document.referrer ? new URL(document.referrer).origin : "";
    } catch {
      return "";
    }
  }

  window.TAOBAO_ESCAPE_TRACK("page_open");
})();
