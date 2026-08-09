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
  const state = { data: config.snapshot || null, mode: config.summaryEndpoint ? "loading" : "snapshot", range: "all" };
  const preset = document.querySelector("#range-preset");
  const fromInput = document.querySelector("#date-from");
  const toInput = document.querySelector("#date-to");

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

  function localDate(date) {
    const offset = date.getTimezoneOffset() * 60_000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 10);
  }

  function rangeForSelection() {
    const today = new Date();
    const todayText = localDate(today);
    if (preset.value === "today") return { from: todayText, to: todayText, label: "今天" };
    if (preset.value === "yesterday") {
      const yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);
      const text = localDate(yesterday);
      return { from: text, to: text, label: "昨天" };
    }
    if (preset.value === "last7") {
      const firstDay = new Date(today);
      firstDay.setDate(today.getDate() - 6);
      return { from: localDate(firstDay), to: todayText, label: "近 7 天" };
    }
    if (preset.value === "custom") {
      return { from: fromInput.value, to: toInput.value, label: `${fromInput.value} 至 ${toInput.value}` };
    }
    return { from: "", to: "", label: "上线至今" };
  }

  function updateCustomDateVisibility() {
    document.querySelector("#range-form").classList.toggle("is-custom", preset.value === "custom");
  }

  function render() {
    const data = state.data;
    document.querySelector("#dashboard-status").textContent = state.mode === "live" ? "实时汇总" : state.mode === "snapshot" ? "本地快照" : "暂未连接";
    document.querySelector("#dashboard-time").textContent = data ? `更新于 ${formatTime(data.generatedAt)} · ${data.rangeLabel || rangeForSelection().label}` : "该范围等待汇总服务返回数据";

    if (!data) {
      document.querySelectorAll(".metric strong").forEach((element) => { element.textContent = "-"; });
      document.querySelector("#funnel").innerHTML = "";
      document.querySelector("#event-list").innerHTML = "";
      return;
    }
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
    const range = rangeForSelection();
    if (preset.value === "custom" && (!range.from || !range.to || range.from > range.to)) {
      state.data = null;
      state.mode = "offline";
      return render();
    }
    state.range = preset.value;
    if (!config.summaryEndpoint) {
      state.data = preset.value === "all" ? config.snapshot || null : null;
      state.mode = "snapshot";
      return render();
    }
    try {
      const params = new URLSearchParams();
      if (range.from) params.set("from", range.from);
      if (range.to) params.set("to", range.to);
      const separator = config.summaryEndpoint.includes("?") ? "&" : "?";
      const response = await fetch(`${config.summaryEndpoint}${params.size ? separator + params : ""}`, { cache: "no-store", signal: AbortSignal.timeout?.(5000) });
      if (!response.ok) throw new Error("summary_unavailable");
      state.data = await response.json();
      state.data.rangeLabel = state.data.rangeLabel || range.label;
      state.mode = "live";
    } catch {
      state.data = preset.value === "all" ? config.snapshot || null : null;
      state.mode = state.data ? "snapshot" : "offline";
    }
    render();
  }

  document.querySelector("#refresh").addEventListener("click", loadLiveSummary);
  document.querySelector("#range-form").addEventListener("submit", (event) => { event.preventDefault(); loadLiveSummary(); });
  preset.addEventListener("change", updateCustomDateVisibility);
  const todayText = localDate(new Date());
  fromInput.value = todayText;
  toInput.value = todayText;
  updateCustomDateVisibility();
  render();
  loadLiveSummary();
})();
