// The "Save as web page" file: one self-contained .html with a game's viewer
// (src/games/<game>/share, built into dist/electron/share/<game> by vite.share.config.js)
// and the page data inlined, so it opens offline in any browser.
// Plain Node: scripts/share-html.mjs uses it too.
const fs = require('fs')
const path = require('path')

// keep data and code from closing their <script>/<style> element early
const safeJson = obj => JSON.stringify(obj).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')
const safeScript = s => s.replace(/<\/script/gi, '<\\/script')
const safeStyle = s => s.replace(/<\/style/gi, '<\\/style')
const escHtml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')

// page: { uid, account: { lang, ... }, i18n: { ui: { share: { heading } } }, ... }, read by share/main.js
function shareHtml(viewerDir, page) {
  let js, css
  try {
    js = fs.readFileSync(path.join(viewerDir, 'viewer.js'), 'utf8')
    css = fs.readFileSync(path.join(viewerDir, 'style.css'), 'utf8')
  } catch (e) {
    throw new Error(`viewer not built (yarn build:share): ${e.message}`)
  }
  page = { ...page, generated: page.generated || Date.now() }
  const lang = String(page.account?.lang || 'zh-cn').slice(0, 2)
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escHtml(page.i18n.ui.share.heading)}</title>
<style>${safeStyle(css)}</style>
</head>
<body>
<div id="app"></div>
<script>window.__GACHA_SHARE__ = ${safeJson(page)}</script>
<script>${safeScript(js)}</script>
</body>
</html>
`
}

const pad = n => `${n}`.padStart(2, '0')
const dateString = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`

module.exports = { shareHtml, dateString }
