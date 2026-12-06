const ipcNs = require('../../../main/ipc')('starrail')
// "Save as web page": see src/main/share-html.js
const { app, dialog } = require('electron')
const fs = require('fs-extra')
const path = require('path')
const i18n = require('./i18n')
const { shareHtml, dateString } = require('../../../main/share-html')

// main is bundled into dist/electron/main, in dev as well
const viewerDir = path.join(__dirname, '..', 'share', 'starrail')

// data: built by the renderer (App.vue saveHtml); returns the saved path, or null if cancelled
ipcNs.handle('SAVE_HTML', async (event, data) => {
  const html = shareHtml(viewerDir, data)
  const filePath = dialog.showSaveDialogSync({
    defaultPath: path.join(app.getPath('downloads'), `${i18n.excel.filePrefix}_${data.uid}_${dateString(new Date())}.html`),
    filters: [{ name: 'HTML', extensions: ['html'] }],
  })
  if (!filePath) return null
  await fs.outputFile(filePath, html)
  return filePath
})
