const ALLOWED_EVENTS = new Set([
  "page_open",
  "screenshot_upload_started",
  "recognition_completed",
  "recognition_failed",
  "mock_checkout_completed",
  "next_day_review_completed"
]);

const ALLOWED_ORIGINS = new Set([
  "https://echoyanghan.github.io",
  "https://taobye.cn",
  "https://www.taobye.cn"
]);

function response(statusCode, body = "") {
  return {
    statusCode,
    headers: { "Content-Type": "application/json; charset=utf-8" },
    isBase64Encoded: false,
    body: body ? JSON.stringify(body) : ""
  };
}

function withCors(output, origin) {
  if (ALLOWED_ORIGINS.has(origin)) output.headers["Access-Control-Allow-Origin"] = origin;
  output.headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
  output.headers["Access-Control-Allow-Headers"] = "Content-Type";
  output.headers["Vary"] = "Origin";
  return output;
}

function parseEvent(event) {
  const source = Buffer.isBuffer(event) ? event.toString("utf8") : event;
  return typeof source === "string" ? JSON.parse(source || "{}") : source || {};
}

function safeString(value, maxLength) {
  return typeof value === "string" && value.length <= maxLength ? value : null;
}

function normalizeData(data) {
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

function normalizePayload(payload) {
  if (!ALLOWED_EVENTS.has(payload?.event_name)) return null;
  const visitorId = safeString(payload.visitor_id, 100);
  const sessionId = safeString(payload.session_id, 100);
  const timestamp = safeString(payload.timestamp, 40);
  if (!visitorId || !sessionId || !timestamp) return null;

  return {
    type: "taobao_escape_analytics",
    event_name: payload.event_name,
    visitor_id: visitorId,
    session_id: sessionId,
    timestamp,
    app_version: safeString(payload.app_version, 40) || "unknown",
    path: safeString(payload.path, 160) || "",
    referrer: safeString(payload.referrer, 200) || "",
    device_class: ["mobile", "desktop"].includes(payload.device_class) ? payload.device_class : "unknown",
    data: normalizeData(payload.data)
  };
}

export const handler = async (event) => {
  let request;
  try {
    request = parseEvent(event);
  } catch {
    return response(400, { error: "invalid_request" });
  }

  const isHttpEnvelope = Boolean(request.requestContext?.http || Object.hasOwn(request, "body"));
  const method = request.requestContext?.http?.method || "POST";
  const origin = request.headers?.origin || request.headers?.Origin || "";
  if (method === "OPTIONS") return withCors(response(204), origin);
  if (method !== "POST") return withCors(response(405, { error: "method_not_allowed" }), origin);
  if (origin && !ALLOWED_ORIGINS.has(origin)) return withCors(response(403, { error: "origin_not_allowed" }), origin);

  try {
    const rawBody = isHttpEnvelope
      ? request.isBase64Encoded
        ? Buffer.from(request.body || "", "base64").toString("utf8")
        : request.body || ""
      : JSON.stringify(request);
    const encodedPayload = typeof rawBody === "string" ? rawBody : JSON.stringify(rawBody);
    if (Buffer.byteLength(encodedPayload, "utf8") > 2048) return withCors(response(413, { error: "payload_too_large" }), origin);
    const parsedPayload = typeof rawBody === "string" ? JSON.parse(rawBody) : rawBody;
    const normalized = normalizePayload(parsedPayload);
    if (!normalized) return withCors(response(400, { error: "invalid_event" }), origin);

    console.log(JSON.stringify(normalized));
    return withCors(response(202, { ok: true }), origin);
  } catch {
    return withCors(response(400, { error: "invalid_request" }), origin);
  }
};
