// The shared HTML page's viewer (src/games/starrail/share), built as one IIFE script plus
// style.css into dist/electron/share/starrail; main/share.js inlines both into the saved file.
const { join } = require("path")
const vuePlugin = require("@vitejs/plugin-vue")
const { defineConfig } = require("vite")

function resolve(dir) {
    return join(__dirname, '..', dir)
}

module.exports = defineConfig({
    mode: 'production',
    configFile: false,
    // a lib build leaves these in, and the page has no process object
    define: { 'process.env.NODE_ENV': '"production"' },
    build: {
        outDir: resolve('dist/electron/share/starrail'),
        emptyOutDir: true,
        cssCodeSplit: false,
        lib: {
            entry: resolve('src/games/starrail/share/main.js'),
            name: 'GachaShare',
            formats: ['iife'],
            fileName: () => 'viewer.js',
        },
    },
    plugins: [vuePlugin()],
})
