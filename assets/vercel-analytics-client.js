const analyticsScriptSrc = "/_vercel/insights/script.js";

function initQueue() {
  if (window.va) return;
  window.va = (...params) => {
    window.vaq = window.vaq || [];
    window.vaq.push(params);
  };
}

function inject() {
  initQueue();
  if (document.head.querySelector(`script[src*="${analyticsScriptSrc}"]`)) return;

  const script = document.createElement("script");
  script.src = analyticsScriptSrc;
  script.defer = true;
  script.dataset.sdkn = "@vercel/analytics";
  script.dataset.sdkv = "2.0.1";
  document.head.appendChild(script);
}

export function track(name, data) {
  if (!data || Object.keys(data).length === 0) {
    window.va?.("event", { name });
    return;
  }
  window.va?.("event", { name, data });
}

inject();
