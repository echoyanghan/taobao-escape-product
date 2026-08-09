(function () {
  "use strict";

  const eventLabels = {
    page_open: "打开页面",
    screenshot_upload_started: "开始上传",
    recognition_completed: "识别完成",
    recognition_failed: "识别失败",
    mock_checkout_completed: "模拟下单",
    next_day_review_completed: "次日确认"
  };
  const config = window.TAOBAO_ESCAPE_DASHBOARD_CONFIG || {};
  const state = { data: config.snapshot || null, mode: config.summaryEndpoint ? "loading" : "snapshot" };

  function formatTime(iso) {
    if (!iso) return "未连接";
    return new Intl.DateTimeFormat("zh-CN", {
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    }).format(new Date(iso));
  }

  function rate(numerator, denominator) {
    if (!denominator) return "-";
    return `${Math.round((numerator / denominator) * 100)}%`;
  }

  function render() {
    const data = state.data;
    document.querySelector("#dashboard-status").textContent = state.mode === "live" ? "实时汇总" : state.mode === "snapshot" ? "本地快照" : "暂未连接";
    document.querySelector("#dashboard-time").textContent = data ? `更新于 ${formatTime(data.generatedAt)} · ${data.rangeLabel}` : "等待汇总服务返回数据";

    if (!data) return;
    const events = data.events || {};
    const visits = events.page_open || 0;
    const uploads = events.screenshot_upload_started || 0;
    const recognized = events.recognition_completed || 0;
    const checkouts = events.mock_checkout_completed || 0;
    const reviews = events.next_day_review_completed || 0;

    document.querySelector("#unique-visitors").textContent = data.uniqueVisitors || 0;
    document.querySelector("#total-events").textContent = data.totalEvents || 0;
    document.querySelector("#recognition-rate").textContent = rate(recognized, uploads);
    document.querySelector("#checkout-rate").textContent = rate(checkouts, recognized);

    const funnel = [
      ["打开页面", visits, visits],
      ["开始上传", uploads, visits],
      ["识别完成", recognized, uploads],
      ["模拟下单", checkouts, recognized],
      ["次日确认", reviews, checkouts]
    ];
    document.querySelector("#funnel").innerHTML = funnel.map(([label, value, base]) => `
      <li>
        <div class="funnel-copy"><span>${label}</span><strong>${value}</strong><small>${rate(value, base)}</small></div>
        <i style="width:${Math.max(value && visits ? (value / visits) * 100 : 0, 2)}%"></i>
      </li>`).join("");

    const orderedEvents = Object.keys(eventLabels);
    const max = Math.max(...orderedEvents.map((name) => events[name] || 0), 1);
    document.querySelector("#event-list").innerHTML = orderedEvents.map((name) => `
      <li><span>${eventLabels[name]}</span><i style="width:${((events[name] || 0) / max) * 100}%"></i><strong>${events[name] || 0}</strong></li>`).join("");
  }

  async function loadLiveSummary() {
    if (!config.summaryEndpoint) return render();
    try {
      const response = await fetch(config.summaryEndpoint, { cache: "no-store", signal: AbortSignal.timeout?.(5000) });
      if (!response.ok) throw new Error("summary_unavailable");
      state.data = await response.json();
      state.mode = "live";
    } catch {
      state.mode = state.data ? "snapshot" : "offline";
    }
    render();
  }

  document.querySelector("#refresh").addEventListener("click", loadLiveSummary);
  render();
  loadLiveSummary();
})();
