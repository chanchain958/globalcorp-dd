/* GlobalCorp DD Tool — browser app. All report generation runs locally in the
 * page: build prompt -> call the user's own LLM endpoint -> render Markdown ->
 * export HTML / print-to-PDF. The API key never leaves the browser except to
 * the endpoint the user configured. */
(function () {
  "use strict";

  var LS_KEY = "globalcorp_dd_v1";

  var PRESETS = {
    openai:    { name: "OpenAI",        format: "openai",     base: "https://api.openai.com/v1",        model: "gpt-4o-mini" },
    deepseek:  { name: "DeepSeek",      format: "openai",     base: "https://api.deepseek.com/v1",       model: "deepseek-chat" },
    qwen:      { name: "通义千问 Qwen",  format: "openai",     base: "https://dashscope.aliyuncs.com/compatible-mode/v1", model: "qwen-plus" },
    moonshot:  { name: "Moonshot Kimi",  format: "openai",     base: "https://api.moonshot.cn/v1",        model: "kimi-k2-0711-preview" },
    openrouter:{ name: "OpenRouter",     format: "openai",     base: "https://openrouter.ai/api/v1",      model: "openai/gpt-4o-mini" },
    anthropic: { name: "Anthropic",      format: "anthropic",  base: "https://api.anthropic.com",         model: "claude-3-5-sonnet-latest" },
    custom:    { name: "自定义",          format: "openai",     base: "",                                  model: "" }
  };

  var state = load();

  // ---------- tiny helpers ----------
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function load() {
    try { return Object.assign(defaults(), JSON.parse(localStorage.getItem(LS_KEY) || "{}")); }
    catch (e) { return defaults(); }
  }
  function defaults() {
    return { preset: "openai", format: "openai", base: PRESETS.openai.base, key: "", model: PRESETS.openai.model,
             template: "comprehensive", lang: "auto", region: "", grounding: true,
             title: "", body: "", reportMd: "" };
  }
  function save() {
    var keep = Object.assign({}, state);
    try { localStorage.setItem(LS_KEY, JSON.stringify(keep)); } catch (e) {}
  }

  // ---------- compact Markdown renderer (self-contained) ----------
  function inlineMd(t) {
    t = esc(t);
    t = t.replace(/`([^`]+)`/g, function (_, c) { return "<code>" + c + "</code>"; });
    t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    t = t.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
    t = t.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g,
      function (_, txt, url) { return '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + txt + "</a>"; });
    return t;
  }

  function renderMarkdown(md) {
    var lines = String(md || "").replace(/\r\n/g, "\n").split("\n");
    var out = [], i = 0;
    function isBlank(s) { return /^\s*$/.test(s); }
    while (i < lines.length) {
      var line = lines[i];

      // fenced code
      var fence = line.match(/^```(\w*)\s*$/);
      if (fence) {
        var lang = fence[1]; var buf = []; i++;
        while (i < lines.length && !/^```\s*$/.test(lines[i])) { buf.push(lines[i]); i++; }
        i++; // skip closing
        if (lang === "chart") {
          var spec = null;
          try { spec = JSON.parse(buf.join("\n")); } catch (e) { spec = null; }
          if (spec && spec.series) out.push(chartHtml(spec));
          else out.push("<pre><code>" + esc(buf.join("\n")) + "</code></pre>");
        } else {
          out.push("<pre><code>" + esc(buf.join("\n")) + "</code></pre>");
        }
        continue;
      }

      // table
      if (/\|/.test(line) && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i + 1])) {
        var head = splitRow(line);
        var align = splitRow(lines[i + 1]).map(function (c) {
          var l = /^:/.test(c), r = /:$/.test(c);
          return r && l ? "center" : r ? "right" : l ? "left" : "";
        });
        i += 2; var rows = [];
        while (i < lines.length && /\|/.test(lines[i]) && !isBlank(lines[i])) { rows.push(splitRow(lines[i])); i++; }
        out.push(tableHtml(head, align, rows));
        continue;
      }

      // headings
      var h = line.match(/^(#{1,6})\s+(.*)$/);
      if (h) { var lv = h[1].length; out.push("<h" + lv + ">" + inlineMd(h[2]) + "</h" + lv + ">"); i++; continue; }

      // horizontal rule
      if (/^\s*([-*_])\1{2,}\s*$/.test(line)) { out.push("<hr>"); i++; continue; }

      // blockquote
      if (/^\s*>\s?/.test(line)) {
        var bq = []; while (i < lines.length && /^\s*>\s?/.test(lines[i])) { bq.push(lines[i].replace(/^\s*>\s?/, "")); i++; }
        out.push("<blockquote>" + inlineMd(bq.join(" ")) + "</blockquote>"); continue;
      }

      // ordered list
      if (/^\s*\d+\.\s+/.test(line)) {
        var ol = []; while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) { ol.push(lines[i].replace(/^\s*\d+\.\s+/, "")); i++; }
        out.push("<ol>" + ol.map(function (x) { return "<li>" + inlineMd(x) + "</li>"; }).join("") + "</ol>"); continue;
      }

      // unordered list
      if (/^\s*[-*+]\s+/.test(line)) {
        var ul = []; while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) { ul.push(lines[i].replace(/^\s*[-*+]\s+/, "")); i++; }
        out.push("<ul>" + ul.map(function (x) { return "<li>" + inlineMd(x) + "</li>"; }).join("") + "</ul>"); continue;
      }

      // paragraph
      if (isBlank(line)) { i++; continue; }
      var para = []; while (i < lines.length && !isBlank(lines[i]) && !/^```/.test(lines[i]) &&
        !/^(#{1,6})\s/.test(lines[i]) && !/^\s*[-*+]\s+/.test(lines[i]) && !/^\s*\d+\.\s+/.test(lines[i]) &&
        !/^\s*>/.test(lines[i])) { para.push(lines[i]); i++; }
      out.push("<p>" + inlineMd(para.join(" ")) + "</p>");
    }
    return out.join("\n");
  }

  function splitRow(line) {
    return line.replace(/^\s*\|/, "").replace(/\|\s*$/, "").split("|").map(function (c) { return c.trim(); });
  }
  function tableHtml(head, align, rows) {
    function cells(arr) {
      return arr.map(function (c, k) {
        var a = align[k] ? ' style="text-align:' + align[k] + '"' : "";
        return "<td" + a + ">" + inlineMd(c) + "</td>";
      }).join("");
    }
    var th = head.map(function (c, k) { var a = align[k] ? ' style="text-align:' + align[k] + '"' : ""; return "<th" + a + ">" + inlineMd(c) + "</th>"; }).join("");
    return "<table><thead><tr>" + th + "</tr></thead><tbody>" +
      rows.map(function (r) { return "<tr>" + cells(r) + "</tr>"; }).join("") + "</tbody></table>";
  }

  var chartSeq = 0;
  function chartHtml(spec) {
    var id = "chart_" + (++chartSeq);
    return '<div class="chart-wrap"><div class="ct">' + esc(spec.title || "") + "</div>" +
      '<canvas id="' + id + '"></canvas>' +
      '<script type="application/json" data-chart="' + id + '">' + esc(JSON.stringify(spec)) + "<\/script></div>";
  }

  // ---------- Chart.js (lazy load only when needed) ----------
  var chartLibLoading = null;
  function ensureChartJs() {
    if (window.Chart) return Promise.resolve();
    if (chartLibLoading) return chartLibLoading;
    chartLibLoading = new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js";
      s.onload = res; s.onerror = function () { rej(new Error("Chart.js load failed")); };
      document.head.appendChild(s);
    });
    return chartLibLoading;
  }
  function mountCharts(container) {
    var nodes = container.querySelectorAll("script[data-chart]");
    if (!nodes.length) return;
    ensureChartJs().then(function () {
      var palette = ["#f08a24", "#2f6db5", "#37b67e", "#e0596b", "#7c8cf0", "#e0b341", "#48c9d6"];
      nodes.forEach(function (node) {
        var spec; try { spec = JSON.parse(node.textContent); } catch (e) { return; }
        var cv = document.getElementById(node.getAttribute("data-chart"));
        if (!cv || cv.__done) return; cv.__done = true;
        var isFill = spec.type === "pie" || spec.type === "doughnut";
        var series = spec.series || [];
        var ds = series.map(function (s, k) {
          var base = { label: s.name || ("系列" + (k + 1)), data: s.data || [] };
          if (isFill) { base.backgroundColor = palette; }
          else if (spec.type === "radar") { base.borderColor = palette[k % palette.length]; base.backgroundColor = palette[k % palette.length] + "33"; }
          else if (spec.type === "line") { base.borderColor = palette[k % palette.length]; base.backgroundColor = palette[k % palette.length] + "44"; base.tension = .3; base.fill = true; }
          else { base.backgroundColor = isFill ? palette : palette[k % palette.length]; }
          return base;
        });
        new window.Chart(cv, {
          type: spec.type || "bar",
          data: { labels: spec.labels || [], datasets: ds },
          options: { responsive: true, plugins: { legend: { labels: { color: "#9fb2ca" } } },
            scales: (isFill || spec.type === "radar") ? { r: { ticks: { color: "#9fb2ca" }, grid: { color: "#2b476b" }, pointLabels: { color: "#c9d6e6" } } }
              : { x: { ticks: { color: "#9fb2ca" }, grid: { color: "#213a57" } }, y: { ticks: { color: "#9fb2ca" }, grid: { color: "#213a57" } } } }
        });
      });
    }).catch(function (e) { console.warn(e); });
  }

  // ---------- rendering pipeline ----------
  var reportBox;
  function paint(md, finalize) {
    reportBox.innerHTML = renderMarkdown(md);
    if (finalize) { mountCharts(reportBox); }
  }

  var rafPending = false, streamBuf = "";
  function livePaint() {
    if (rafPending) return; rafPending = true;
    requestAnimationFrame(function () { rafPending = false; reportBox.innerHTML = renderMarkdown(streamBuf); });
  }

  // ---------- LLM call (streaming) ----------
  function buildUserMessage() {
    var t = state.title.trim();
    var body = state.body.trim();
    var msg = "";
    if (t) msg += "【调查主体（可能不完整）】\n" + t + "\n\n";
    msg += "【原始输入 · 多语言/无分隔符，请自行抽取主体与事实】\n" + (body || "(无正文，请仅凭主体名检索生成)") + "\n";
    if (state.grounding) msg += "\n请尽量结合最新公开信息（财报/官网/新闻/专利/行业研报）。若你具备联网/检索能力请调用；否则基于已提供材料与可靠知识撰写，并把无法核实处标注为待确认。\n";
    return msg;
  }

  async function callModel(onDelta, signal) {
    var sys = DD_TEMPLATE.buildSystemPrompt(state.template, state.lang, state.region);
    var user = buildUserMessage();
    if (state.format === "anthropic") {
      var r = await fetch(state.base.replace(/\/+$/, "") + "/v1/messages", {
        method: "POST", signal: signal,
        headers: {
          "content-type": "application/json",
          "x-api-key": state.key,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true"
        },
        body: JSON.stringify({ model: state.model, max_tokens: 4000, temperature: 0.4,
          stream: true, system: sys, messages: [{ role: "user", content: user }] })
      });
      if (!r.ok) throw new Error(await errText(r));
      await readSSE(r, function (obj) {
        if (obj.type === "content_block_delta" && obj.delta && obj.delta.text) onDelta(obj.delta.text);
      });
    } else {
      var r2 = await fetch(state.base.replace(/\/+$/, "") + "/chat/completions", {
        method: "POST", signal: signal,
        headers: { "content-type": "application/json", "authorization": "Bearer " + state.key },
        body: JSON.stringify({ model: state.model, temperature: 0.4, stream: true,
          messages: [{ role: "system", content: sys }, { role: "user", content: user }] })
      });
      if (!r2.ok) throw new Error(await errText(r2));
      await readSSE(r2, function (obj) {
        var d = obj.choices && obj.choices[0] && obj.choices[0].delta;
        if (d && d.content) onDelta(d.content);
      });
    }
  }

  function readSSE(resp, onData) {
    var reader = resp.body.getReader();
    var dec = new TextDecoder("utf-8");
    var buf = "";
    return (function loop() {
      return reader.read().then(function (res) {
        if (res.done) return;
        buf += dec.decode(res.value, { stream: true });
        var idx;
        while ((idx = buf.indexOf("\n")) >= 0) {
          var line = buf.slice(0, idx).trim(); buf = buf.slice(idx + 1);
          if (!line || line.indexOf("data:") !== 0) continue;
          var data = line.slice(5).trim();
          if (data === "[DONE]") return;
          try { onData(JSON.parse(data)); } catch (e) {}
        }
        return loop();
      });
    })();
  }
  async function errText(r) {
    try { var j = await r.json(); return (j.error && (j.error.message || j.error.type)) || (j.message) || ("HTTP " + r.status); }
    catch (e) { return "HTTP " + r.status + " " + r.statusText; }
  }

  // ---------- UI wiring ----------
  var abortCtrl = null;

  function applyStateToForm() {
    $("preset").value = state.preset;
    $("format").value = state.format;
    $("base").value = state.base;
    $("key").value = state.key;
    $("model").value = state.model;
    $("template").value = state.template;
    $("lang").value = state.lang;
    $("region").value = state.region;
    $("grounding").checked = state.grounding;
    $("title").value = state.title;
    $("body").value = state.body;
    renderTemplateHint();
  }

  function renderTemplateHint() {
    var t = DD_TEMPLATE.TEMPLATES[state.template];
    $("tplHint").textContent = t ? t.hint : "";
  }

  function setStatus(msg, cls) {
    var el = $("status"); el.textContent = msg || ""; el.className = "status" + (cls ? " " + cls : "");
  }

  function syncFromForm() {
    state.preset = $("preset").value;
    state.format = $("format").value;
    state.base = $("base").value.trim();
    state.key = $("key").value.trim();
    state.model = $("model").value.trim();
    state.template = $("template").value;
    state.lang = $("lang").value;
    state.region = $("region").value.trim();
    state.grounding = $("grounding").checked;
    state.title = $("title").value;
    state.body = $("body").value;
  }

  function onPreset() {
    var p = PRESETS[$("preset").value];
    if (!p) return;
    state.format = p.format; $("format").value = p.format;
    if ($("preset").value !== "custom") { $("base").value = p.base; $("model").value = p.model; }
    save();
  }

  async function generate() {
    syncFromForm();
    var hasInput = state.body.trim() || state.title.trim();
    if (!hasInput) { setStatus("请先粘贴任意输入：公司名 / 领英描述 / 官网文案等（可混排、多语言、无分隔符）。", "err"); return; }
    // no key -> offline skeleton
    if (!state.key || !state.base) { renderSkeleton(); setStatus("未配置 API Key，已生成可编辑的离线模板骨架（填好后可导出）。", "ok"); return; }
    if (!hasKeyFormat()) { setStatus("请检查 API Base / Key / Model。", "err"); return; }

    var btn = $("gen"); btn.disabled = true; btn.innerHTML = '<span class="spin"></span> 生成中…';
    $("cancel").style.display = "inline-flex";
    reportBox.innerHTML = ""; streamBuf = ""; setStatus("正在调用模型生成报告…");
    abortCtrl = new AbortController();
    var err = null;
    try {
      await callModel(function (d) { streamBuf += d; livePaint(); }, abortCtrl.signal);
    } catch (e) { err = e; }
    btn.disabled = false; btn.innerHTML = "生成报告"; $("cancel").style.display = "none";

    if (err) {
      if (err.name === "AbortError") { finalizePartial(); setStatus("已停止，保留已生成部分。", "ok"); return; }
      setStatus("调用失败：" + err.message, "err"); return;
    }
    if (!streamBuf.trim()) { setStatus("模型未返回内容，请检查额度/模型名或重试。", "err"); return; }
    state.reportMd = streamBuf; save(); finalizePartial();
    setStatus("报告已生成，可导出 HTML / PDF。", "ok");
  }

  function hasKeyFormat() { return state.model && state.base && state.key; }

  function finalizePartial() {
    state.reportMd = streamBuf; save(); paint(streamBuf, true);
  }

  function renderSkeleton() {
    var md = DD_TEMPLATE.buildSkeleton(state.template, state.lang, (state.title + "\n" + state.body));
    streamBuf = md; state.reportMd = md; save(); paint(md, true);
  }

  // ---------- export ----------
  function docTitle() {
    var name = (state.title || state.body || "企业").trim().split("\n")[0].slice(0, 40) || "企业尽调";
    var stamp = new Date().toISOString().slice(0, 10);
    return name + "-尽职调查报告-" + stamp;
  }

  function standaloneHtml() {
    var css = EXPORT_CSS; // embedded light print/read theme
    var bodyHtml = reportBox.innerHTML || renderMarkdown(state.reportMd || "");
    return "<!doctype html><html lang=\"zh\"><head><meta charset=\"utf-8\">" +
      "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">" +
      "<title>" + esc(docTitle()) + "</title><style>" + css + "</style></head>" +
      "<body><div class=\"doc\">" + bodyHtml + "</div>" +
      "<script src=\"https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js\"></script>" +
      "<script>document.querySelectorAll('script[data-chart]').forEach(function(n){try{var s=JSON.parse(n.textContent);" +
      "var c=document.getElementById(n.getAttribute('data-chart'));if(!c)return;var isF=s.type==='pie'||s.type==='doughnut';" +
      "var pal=['#f08a24','#2f6db5','#37b67e','#e0596b','#7c8cf0','#e0b341','#48c9d6'];" +
      "new Chart(c,{type:s.type||'bar',data:{labels:s.labels||[],datasets:(s.series||[]).map(function(x,k){var b={label:x.name,data:x.data};" +
      "if(isF)b.backgroundColor=pal;else if(s.type==='line'){b.borderColor=pal[k%7];b.fill=true;b.tension=.3;}else b.backgroundColor=pal[k%7];return b;})},options:{plugins:{legend:{labels:{color:'#444'}}}}});}catch(e){}});</script>" +
      "</body></html>";
  }

  function downloadHtml() {
    if (!state.reportMd) { setStatus("还没有报告可导出，请先生成。", "err"); return; }
    var blob = new Blob([standaloneHtml()], { type: "text/html;charset=utf-8" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = docTitle() + ".html"; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
    setStatus("已下载 HTML 文件。", "ok");
  }

  function downloadMd() {
    if (!state.reportMd) { setStatus("还没有报告可导出，请先生成。", "err"); return; }
    var blob = new Blob([state.reportMd], { type: "text/markdown;charset=utf-8" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = docTitle() + ".md"; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
  }

  function exportPdf() {
    if (!state.reportMd) { setStatus("还没有报告，请先生成再导出 PDF。", "err"); return; }
    var root = $("printRoot");
    // re-render so chart canvas ids are fresh & unique (avoid clashing with live view)
    root.innerHTML = '<div class="doc">' + renderMarkdown(state.reportMd) + "</div>";
    mountCharts(root);
    setTimeout(function () { window.print(); }, 450);
  }

  // ---------- boot ----------
  function buildLangOptions() {
    var sel = $("lang");
    DD_TEMPLATE.LANGS.forEach(function (l) {
      var o = document.createElement("option"); o.value = l[0]; o.textContent = l[1]; sel.appendChild(o);
    });
  }
  function buildTemplateOptions() {
    var sel = $("template");
    Object.keys(DD_TEMPLATE.TEMPLATES).forEach(function (k) {
      var t = DD_TEMPLATE.TEMPLATES[k]; var o = document.createElement("option");
      o.value = k; o.textContent = t.label; sel.appendChild(o);
    });
  }
  function buildPresetOptions() {
    var sel = $("preset");
    Object.keys(PRESETS).forEach(function (k) {
      var o = document.createElement("option"); o.value = k; o.textContent = PRESETS[k].name; sel.appendChild(o);
    });
  }

  function boot() {
    reportBox = $("report");
    buildPresetOptions(); buildTemplateOptions(); buildLangOptions();
    applyStateToForm();
    if (state.reportMd) paint(state.reportMd, true);
    else reportBox.innerHTML = '<div class="empty">粘贴任意企业线索（名称 / LinkedIn / 官网文案，可多语言混排、无分隔符），点「生成报告」。<br>未配置 Key 时先生成离线模板骨架。</div>';

    $("preset").addEventListener("change", function () { onPreset(); save(); });
    $("format").addEventListener("change", function () { state.format = this.value; save(); });
    ["base", "key", "model", "region", "title", "body"].forEach(function (id) {
      $(id).addEventListener("change", function () { syncFromForm(); save(); });
    });
    $("template").addEventListener("change", function () { state.template = this.value; renderTemplateHint(); save(); });
    $("lang").addEventListener("change", function () { state.lang = this.value; save(); });
    $("grounding").addEventListener("change", function () { state.grounding = this.checked; save(); });
    $("gen").addEventListener("click", generate);
    $("cancel").addEventListener("click", function () { if (abortCtrl) abortCtrl.abort(); });
    $("skeleton").addEventListener("click", function () { syncFromForm(); renderSkeleton(); setStatus("已生成离线模板骨架。", "ok"); });
    $("clear").addEventListener("click", function () {
      state.title = ""; state.body = ""; state.reportMd = ""; save();
      $("title").value = ""; $("body").value = ""; streamBuf = "";
      reportBox.innerHTML = '<div class="empty">已清空。</div>'; setStatus("");
    });
    $("expHtml").addEventListener("click", downloadHtml);
    $("expPdf").addEventListener("click", exportPdf);
    $("expMd").addEventListener("click", downloadMd);

    // security note once
    if (!state.key) $("keyWarn").style.display = "block";
    $("key").addEventListener("input", function () { $("keyWarn").style.display = this.value ? "block" : "none"; });
  }

  // Light theme CSS embedded in exported HTML for clean reading/PDF.
  var EXPORT_CSS = [
    ":root{--accent:#f08a24;--brand:#1b4c86;}",
    "*{box-sizing:border-box}body{margin:0;background:#fff;color:#1a2230;font:15px/1.7 -apple-system,Segoe UI,'PingFang SC',Roboto,Arial,sans-serif;}",
    ".doc{max-width:900px;margin:0 auto;padding:32px 24px;}",
    "h1{font-size:26px;border-bottom:3px solid var(--accent);padding-bottom:10px;}",
    "h2{font-size:20px;color:var(--brand);margin:28px 0 10px;}h3{font-size:16px;margin:18px 0 8px;}",
    "a{color:var(--brand);word-break:break-all;}table{border-collapse:collapse;width:100%;margin:14px 0;font-size:14px;}",
    "th,td{border:1px solid #cfd8e3;padding:8px 10px;text-align:left;vertical-align:top;background:#fff;}",
    "th{background:#eef3f9;}code{background:#f2f5f9;padding:1px 6px;border-radius:5px;}",
    "pre{background:#f6f8fa;padding:12px;border-radius:8px;overflow:auto;}blockquote{border-left:4px solid var(--accent);background:#fff7ee;color:#5a4a33;margin:12px 0;padding:10px 14px;}",
    ".chart-wrap{border:1px solid #e2e8f0;border-radius:10px;padding:14px;margin:16px 0;text-align:center;}.chart-wrap canvas{max-height:340px;}",
    "@media print{a{color:#1a2230;text-decoration:none}.chart-wrap,table,tr,blockquote{break-inside:avoid}h2{break-after:avoid}@page{margin:14mm}}"
  ].join("");

  // expose pure render fns for headless tests (harmless in browser)
  if (typeof globalThis !== "undefined") globalThis.__DD_TEST__ = { renderMarkdown: renderMarkdown, chartHtml: chartHtml };

  document.addEventListener("DOMContentLoaded", boot);
})();
