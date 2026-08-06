import recognizeCart from "./recognize-cart.js";

function parseEvent(event) {
  const source = Buffer.isBuffer(event) ? event.toString("utf8") : event;
  return typeof source === "string" ? JSON.parse(source || "{}") : source || {};
}

function normalizeHeaders(headers = {}) {
  return Object.fromEntries(Object.entries(headers).map(([key, value]) => [key.toLowerCase(), value]));
}

function createResponse() {
  const output = {
    statusCode: 200,
    headers: { "Content-Type": "application/json; charset=utf-8" },
    isBase64Encoded: false,
    body: ""
  };
  return {
    output,
    setHeader(name, value) {
      output.headers[name] = value;
    },
    status(statusCode) {
      output.statusCode = statusCode;
      return this;
    },
    json(body) {
      output.body = JSON.stringify(body);
      return this;
    },
    end(body = "") {
      output.body = String(body);
      return this;
    }
  };
}

export const handler = async (event) => {
  const payload = parseEvent(event);
  const headers = normalizeHeaders(payload.headers);
  const encodedBody = payload.isBase64Encoded
    ? Buffer.from(payload.body || "", "base64").toString("utf8")
    : payload.body;
  const request = {
    method: payload.requestContext?.http?.method || "POST",
    headers,
    body: encodedBody
  };
  const response = createResponse();
  await recognizeCart(request, response);
  return response.output;
};
