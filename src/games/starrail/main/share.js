const ipcNs = require('../../../main/ipc')('starrail')
// "Save as web page": one self-contained .html with the records, banner data, icons and the
// viewer (src/games/starrail/share, built into dist/electron/share/starrail) inlined, so it
// opens offline in any browser.
const { app, dialog } = require('electron')
const fs = require('fs-extra')
const path = require('path')
const i18n = require('./i18n')

// main is bundled into dist/electron/main, in dev as well
const viewerDir = path.join(__dirname, '..', 'share', 'starrail')

const pad = n => `${n}`.padStart(2, '0')
const dateString = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`

// keep data and code from closing their <script>/<style> element early
const safeJson = obj => JSON.stringify(obj).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')
const safeScript = s => s.replace(/<\/script/gi, '<\\/script')
const safeStyle = s => s.replace(/<\/style/gi, '<\\/style')

// data: built by the renderer (App.vue saveHtml); returns the saved path, or null if cancelled
ipcNs.handle('SAVE_HTML', async (event, data) => {
  let js, css
  try {
    js = await fs.readFile(path.join(viewerDir, 'viewer.js'), 'utf8')
    css = await fs.readFile(path.join(viewerDir, 'style.css'), 'utf8')
  } catch (e) {
    throw new Error(`viewer not built (yarn build:share): ${e.message}`)
  }
  const page = { ...data, generated: Date.now() }
  const lang = String(page.account?.lang || 'zh-cn').slice(0, 2)
  const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${page.i18n.ui.share.heading}</title>
<style>${safeStyle(css)}</style>
</head>
<body>
<div id="app"></div>
<script>window.__GACHA_SHARE__ = ${safeJson(page)}</script>
<script>${safeScript(js)}</script>
</body>
</html>
`
  const filePath = dialog.showSaveDialogSync({
    defaultPath: path.join(app.getPath('downloads'), `${i18n.excel.filePrefix}_${page.uid}_${dateString(new Date())}.html`),
    filters: [{ name: 'HTML', extensions: ['html'] }],
  })
  if (!filePath) return null
  await fs.outputFile(filePath, html)
  return filePath
})
