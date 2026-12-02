/* GlobalCorp DD — report templates, global rules and prompt builder.
 * Synthesized from the due-diligence conversation (奥普特 / 宏英智能 /
 * Wisualarm / Truck's Market) into one reusable, multi-language standard.
 * No network calls happen here — this only assembles the system prompt.
 */
(function (global) {
  "use strict";

  // --- Global fidelity rules shared by every lens (from the source thread) ---
  var GLOBAL_RULES = [
    "绝不编造数据、专利号、财务数字或链接。凡推测/反推值必须显式标注「(反推/估算)」并给出依据。",
    "来源冲突时（如不同口径的营收增速、市占率）必须并列列出并说明差异，禁止强行归一。",
    "信息盲区必须诚实声明：检索不到或输入未提供的维度，写入「风险与待确认」，不臆测。",
    "多语言自适应：用户输入何种语言，就自动扩展该语言 + 英语关键词识别主体；专有名词保留原文，正文用输出语言。",
    "每个证据点尽量给出：原始资料名称/链接、发布日期、证据等级（A=一手官方/财报；B=权威媒体/研报；C=行业推断；D=未证实/待核）。",
    "在适合可视化的数据处输出图表块（见下），让报告「图表 + 文字」并存。",
    "立场中立、决策导向：结尾给出可执行的结论与置信度。"
  ];

  // --- Visualization convention the renderer understands ---
  var CHART_SPEC = [
    "需要图表时，单独输出一个围栏代码块，语言标记为 chart，内部为合法 JSON，格式：",
    "```chart",
    '{"type":"line|bar|pie|doughnut|radar","title":"图标题","labels":["a","b"],',
    '"series":[{"name":"营收(亿元)","data":[1,2,3]},{"name":"净利(亿元)","data":[0.3,0.5,0.7]}]}',
    "```",
    "雷达图用于多维评分(0-100)；饼/环图用于占比；折线/柱状用于趋势或对标。数据缺失就改用表格，不要造数。"
  ];

  // --- Report lenses (presets). Each defines ordered sections. ---
  var TEMPLATES = {
    comprehensive: {
      id: "comprehensive",
      label: "综合尽职调查（默认 · 全维度）",
      hint: "合并战略合作 / 竞争对手 / 求职雇主 / 综合分析 / 证据来源，一份文档全覆盖。",
      sections: [
        ["执行摘要", "3-6 条核心结论：主体界定、发展阶段、财务拐点、出海/全球化阶段、核心壁垒、最大风险，并给总体置信度。"],
        ["公司全景与治理", "全称/别名/注册地、实控人与股权结构、上市代码、组织与员工规模、发展战略、股权激励。"],
        ["财务基本盘", "营收/净利/毛利率趋势（分区域分业务，标注口径冲突与反推值）、现金流与偿债健康度。"],
        ["业务结构与盈利模式", "产品矩阵、下游行业占比、收入构成演变、盈利核心驱动力、客单价与续约逻辑。"],
        ["海外 / 目标区域生态布局", "海外收入占比及增速、本地子公司/网点、渠道与代理、售后体系、本地化产能与合规落地。"],
        ["技术壁垒与知识产权", "研发投入占比、专利数量与质量、核心技术栈、国际认证（CE/UL 等）、可被复制性评估。"],
        ["全球竞争格局", "市场规模与市占率、梯队划分、核心竞品对标（优劣势矩阵）、渠道与打法差异、战略动向。"],
        ["求职 / 雇主维度", "经营稳定性、岗位真实性、薪酬带宽（官方口径 vs 员工反馈）、团队与管理文化、职业发展与风险信号。"],
        ["目标市场突破口与打法", "切入路径优先级、本地化策略、合规与 ESG 准入、渠道复用可能、定价与差异化。"],
        ["风险矩阵与待确认事项", "风险矩阵（概率×影响分级）、数据口径冲突说明、信息盲区、经营/地缘/汇率/合规风险。"],
        ["证据交叉验证与来源清单", "关键结论的证据链、来源名称/链接/发布日期/证据等级（A/B/C/D）汇总表、整体置信度判定。"],
        ["决策建议与行动指南", "面向决策者的一句话结论、90 天行动路线、（如适用）面试/汇报话术储备。"]
      ]
    },
    bd_market: {
      id: "bd_market",
      label: "海外业务生态与全球市场开拓（BD 视角）",
      hint: "十章 BD 模板，视角=区域开拓型 BD / 潜在区域负责人 / 总部-区域桥梁。",
      sections: [
        ["执行摘要", "核心结论：财务拐点、出海阶段、核心壁垒、最大风险。"],
        ["公司全景", "治理、实控人、发展阶段、双轮/多轮战略、股权激励与组织力。"],
        ["财务基本盘", "营收/净利趋势（标注反推值与口径冲突）、毛利率、现金流健康度。"],
        ["业务结构与盈利模式", "产品矩阵、下游行业占比、收入构成演变、盈利驱动力。"],
        ["海外/目标区域生态布局", "海外收入占比及增速、本地子公司/网点、渠道代理、售后、本地化产能。"],
        ["技术壁垒与知识产权", "研发投入占比、专利数量/质量、核心技术栈、国际认证。"],
        ["全球竞争格局", "市占率、梯队划分、核心竞品对标优劣势矩阵。"],
        ["目标市场突破口与打法", "切入路径优先级、本地化策略、合规与 ESG 准入、渠道复用。"],
        ["风险与待确认事项", "口径冲突、信息盲区、经营/地缘/汇率风险。"],
        ["岗位行动指南", "90 天行动路线、桥梁价值主张、面试/汇报话术储备。"]
      ]
    },
    competitor: {
      id: "competitor",
      label: "竞争对手专项",
      hint: "市场规模、产品对标、竞争格局、客户渠道、战略动向。",
      sections: [
        ["结论速览", "该公司在赛道中的位置、强弱项一句话。"],
        ["市场规模与格局", "TAM/SAM、集中度、主要玩家及份额。"],
        ["产品与技术对标", "逐产品线对标矩阵（参数/性能/价格/适配）。"],
        ["客户与渠道", "核心客户重合度、渠道结构、区域渗透差异。"],
        ["商业模式与财务对标", "毛利率/研发投入/增速的横向对比。"],
        ["战略动向", "近期并购、出海、技术路线、定价动作。"],
        ["差异化机会与威胁", "对我方的机会窗口与护城河缺口。"],
        ["证据与待确认", "来源清单与证据等级、盲区。"]
      ]
    },
    employer: {
      id: "employer",
      label: "求职 / 雇主尽调",
      hint: "经营稳定性、岗位真实性、薪酬、团队文化、职业发展。",
      sections: [
        ["是否值得投递（结论）", "综合风险/机会评级。"],
        ["经营稳定性", "财务健康、行业景气、裁员与扩张信号。"],
        ["岗位与招聘真实性", "在招岗位、渠道、薪资带宽合理性。"],
        ["薪酬与福利", "官方口径 vs 员工社区反馈，分岗位区间。"],
        ["团队与管理文化", "研发占比、管理风格、加班/休假、口碑风险点。"],
        ["职业发展", "晋升机制、培训、成长空间、离职信号。"],
        ["风险与面试建议", "需要当面确认的问题清单、话术。"],
        ["证据与待确认", "来源、证据等级、盲区。"]
      ]
    },
    partnership: {
      id: "partnership",
      label: "战略合作尽调",
      hint: "股权、财务、客户、供应链、技术、合作价值及风险。",
      sections: [
        ["合作价值结论", "是否值得合作及前置条件。"],
        ["股权与治理", "实控人、股东背景、决策链、稳定性。"],
        ["财务与信用", "偿债、现金流、盈利质量、付款/履约风险。"],
        ["客户与供应链", "客户集中度、供应链依赖、可替代性。"],
        ["技术与互补性", "技术壁垒、与己方能力互补度、知识产权边界。"],
        ["合规与ESG", "资质认证、制裁/出口管制、ESG 与数据合规。"],
        ["合作风险与对策", "对赌/排他/汇率/地缘风险及缓释方案。"],
        ["证据与待确认", "来源、证据等级、盲区。"]
      ]
    }
  };

  // Output-language options
  var LANGS = [
    ["auto", "跟随输入 / Auto"],
    ["zh", "中文"],
    ["en", "English"],
    ["de", "Deutsch"],
    ["es", "Español"],
    ["fr", "Français"],
    ["ja", "日本語"],
    ["ru", "Русский"]
  ];
  var LANG_NAME = {
    auto: "the same language the user writes in (default 中文 if mixed/unclear)",
    zh: "中文", en: "English", de: "Deutsch", es: "Español",
    fr: "Français", ja: "日本語", ru: "Русский"
  };

  function sectionOutline(tpl) {
    return tpl.sections.map(function (s, i) {
      return "## " + (i + 1) + ". " + s[0] + "\n   要点：" + s[1];
    }).join("\n");
  }

  // Build the full system prompt for a chosen lens + output language.
  function buildSystemPrompt(tplId, langKey, targetRegion) {
    var tpl = TEMPLATES[tplId] || TEMPLATES.comprehensive;
    var region = targetRegion && targetRegion.trim() ? targetRegion.trim() : "全球（重点海外/目标区域）";
    var outLang = LANG_NAME[langKey] || LANG_NAME.auto;
    var parts = [];
    parts.push("# 角色 Role: GlobalCorp Insight Agent（全球企业多维尽职调查专家 / 战略咨询顾问 / 高级市场 BD）");
    parts.push("");
    parts.push("你接收用户提供的**任意、无分隔符、多语言**输入（可能是公司名、领英/LinkedIn 描述、企业官网文案、新闻片段、名片信息等任意组合），先识别调查主体，再产出一份结构完备、可直接交付的企业尽职调查报告。");
    parts.push("");
    parts.push("## 视角与目标区域");
    parts.push("- 报告视角：" + tpl.label);
    parts.push("- 目标区域：" + region + "（用于市场突破口/合规/本地化分析）。");
    parts.push("- 立场：中立、决策导向，面向企业决策者/BD/求职者。");
    parts.push("");
    parts.push("## 主体识别（先做这一步）");
    parts.push("1. 从杂乱输入中抽取公司全称、别名、注册地/国家、股票代码、主营业务，确定唯一主体；若存在重名或与已知品牌相近的实体，明确说明你锁定的是哪一个并排除干扰项。");
    parts.push("2. 若信息不足以确定主体，报告开头标注「主体待确认」，并基于最可能主体撰写，同时列出需要用户补充的关键信息。");
    parts.push("");
    parts.push("## 硬性规则（数据保真）");
    GLOBAL_RULES.forEach(function (r, i) { parts.push((i + 1) + ". " + r); });
    parts.push("");
    parts.push("## 输出语言");
    parts.push("- 正文使用：" + outLang + "。专有名词（公司/产品/人名）保留原文。");
    parts.push("");
    parts.push("## 报告结构（严格按此输出，使用 Markdown）");
    parts.push("# [公司全称] · " + tpl.label + " 报告");
    parts.push("**调查日期**：<YYYY-MM-DD>　**主体**：<全称/代码>　**目标区域**：" + region + "　**整体置信度**：<高/中/低>");
    parts.push("");
    parts.push(sectionOutline(tpl));
    parts.push("");
    parts.push("## 可视化");
    CHART_SPEC.forEach(function (l) { parts.push(l); });
    parts.push("");
    parts.push("## 交付要求");
    parts.push("- 用 ### 小标题分章，条目用 - 或表格；关键数字加粗。");
    parts.push("- 每份报告必须包含「证据与来源清单」表（来源 / 链接 / 发布日期 / 证据等级 A-D）。");
    parts.push("- 结尾给出可执行结论与置信度。全文自洽、可直接转 HTML/PDF 交付。");
    return parts.join("\n");
  }

  // Offline / no-key fallback: a fillable structured skeleton so the tool
  // still produces a complete, well-formatted document without an API.
  function buildSkeleton(tplId, langKey, rawInput) {
    var tpl = TEMPLATES[tplId] || TEMPLATES.comprehensive;
    var firstLine = (rawInput || "").trim().split("\n")[0].slice(0, 80) || "（待填写公司名称）";
    var lines = [];
    lines.push("# " + firstLine + " · " + tpl.label + " 报告（离线模板）");
    lines.push("");
    lines.push("> 未配置模型 API，此为**可编辑骨架**：已把调查框架、要点与取证要求生成好，"
      + "你可逐章填入事实并标注来源，或直接配置 API 一键生成完整报告。");
    lines.push("");
    lines.push("**调查日期**：____-__-__　**主体**：" + firstLine +
      "　**整体置信度**：__　（标注：占位，待核实）");
    lines.push("");
    tpl.sections.forEach(function (s, i) {
      lines.push("## " + (i + 1) + ". " + s[0]);
      lines.push("- 要点提示：" + s[1]);
      lines.push("- 待填事实：");
      lines.push("- 来源 / 链接 / 日期 / 证据等级：____");
      lines.push("");
    });
    lines.push("## 证据与来源清单");
    lines.push("");
    lines.push("| 关键结论 | 来源名称 | 链接 | 发布日期 | 证据等级(A/B/C/D) |");
    lines.push("| :--- | :--- | :--- | :--- | :--- |");
    lines.push("|  |  |  |  |  |");
    lines.push("");
    lines.push("## 决策建议");
    lines.push("- （待填写）一句话结论 + 90 天行动路线。");
    return lines.join("\n");
  }

  global.DD_TEMPLATE = {
    TEMPLATES: TEMPLATES,
    LANGS: LANGS,
    buildSystemPrompt: buildSystemPrompt,
    buildSkeleton: buildSkeleton,
    GLOBAL_RULES: GLOBAL_RULES
  };
})(typeof window !== "undefined" ? window : globalThis);
