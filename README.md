# GlobalCorp 企业尽职调查生成器 (Enterprise Due-Diligence Tool)

A **pure client-side** web tool that turns *any* messy, multilingual input
(company name, LinkedIn bio, website copy, news snippets, mixed together with no
separators) into a **complete, well-formatted enterprise due-diligence report**
you can export as **HTML** or **PDF** — on iPhone, Android, or desktop.

Synthesized from a real working thread covering 奥普特 (OPT) / 宏英智能 /
Wisualarm 华消科技 / Truck's Market, into one reusable global standard:
executive summary · company & governance · financials · business model ·
global/overseas ecosystem · tech moat & IP · competitive landscape ·
employer lens · market-entry playbook · risk matrix · evidence grading &
sources (with links + dates + A/B/C/D confidence) · decision & 90-day plan.

## Why it fits your requirements

| Your requirement | How this tool meets it |
| :--- | :--- |
| Deploy in a private git folder | It's static — commit the folder, publish via any git-hosted Pages |
| Works on iPhone / Android / PC with internet | Single responsive web page, no install |
| Report generated **locally** on each device | Rendering + export happen in the browser; key stays local |
| Global scope, any mainstream language | The model identifies the subject from free-form multilingual input |
| No separators / any order / all recognized | You paste everything raw; the prompt extracts the entity + facts |
| Output HTML / PDF / mainstream formats | Download `.html`, print-to-`PDF`, and download `.md` |
| Only text/LinkedIn/website inputs | That's exactly the input box |

## Quick start

1. Open `index.html` (or your published URL).
2. **模型配置**: pick a provider preset, paste your API key + model.
   Supported: any OpenAI-compatible endpoint (OpenAI, DeepSeek, 通义千问/DashScope
   compatible-mode, Moonshot Kimi, OpenRouter, 自定义) and Anthropic.
   - Keys are stored **only** in this browser's `localStorage` and sent **only** to
     the base URL you enter. Use a scoped/revocable key; avoid shared devices.
3. Paste any input text → choose report lens & output language → **生成报告**.
4. **下载 HTML** / **导出 PDF** / **下载 Markdown** — generated on your device.

### No key yet?
Click **仅生成离线模板** to instantly produce the full 10+ chapter, fillable
skeleton (with source/evidence table) so you can write in facts by hand and still
export a professional document.

## CORS note
Direct browser→model calls need the provider to allow CORS. OpenAI-compatible
gateways (incl. 阿里云 DashScope compatible-mode, OpenRouter, DeepSeek) and
Anthropic (this tool sends `anthropic-dangerous-direct-browser-access: true`)
support it. If a provider blocks browser calls, front it with a small proxy.

## Deploy to a private git repo

```bash
git init
git add .
git commit -m "GlobalCorp DD tool"
git remote add origin <your-private-repo>
git push -u origin main
```
Then enable GitHub/GitLab Pages, or push to Cloudflare Pages / Vercel / Netlify.
On iPhone: open the URL in Safari → **Add to Home Screen** for an app-like icon.

## Files
- `index.html` — app shell
- `styles.css` — report theme + print/PDF rules
- `template.js` — report lenses, fidelity rules, prompt builder, offline skeleton
- `app.js` — streaming model calls, Markdown+Chart rendering, HTML/PDF/MD export
