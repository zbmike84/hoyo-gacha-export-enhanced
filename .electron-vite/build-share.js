// Builds the share page viewers (yarn build:share; build.js runs it as a child process).
// Never in the same process as the renderer build: @vitejs/plugin-vue and the SFC compiler
// cache components per process, and the two builds have different roots, so they mix up each
// other's scope ids and the saved page loses its component styles.
process.env.NODE_ENV = 'production'
const fs = require('fs')
const path = require('path')
const { build } = require('vite')
const configs = require('./vite.share.config')

// the script and the stylesheet must agree on the scope ids, or the page shows up unstyled
function checkScopeIds(dir) {
    const ids = file => [...new Set(fs.readFileSync(path.join(dir, file), 'utf8').match(/data-v-[0-9a-f]{8}/g))].sort().join(' ')
    const js = ids('viewer.js'), css = ids('style.css')
    if (!js || js !== css) throw new Error(`${dir}: scope ids differ\n  viewer.js: ${js}\n  style.css: ${css}`)
}

(async () => {
    for (const config of configs) {
        await build(config)
        checkScopeIds(config.build.outDir)
    }
})().catch(err => {
    console.error(err)
    process.exit(1)
})
