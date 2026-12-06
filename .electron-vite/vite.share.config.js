// The shared HTML page's viewer per game (src/games/<game>/share), each built as one IIFE
// script plus style.css into dist/electron/share/<game>; src/main/share-html.js inlines both
// into the saved file.
const { join } = require("path")
const vuePlugin = require("@vitejs/plugin-vue")
const { defineConfig } = require("vite")

function resolve(dir) {
    return join(__dirname, '..', dir)
}

const GAMES = ['starrail', 'zzz', 'genshin']

module.exports = GAMES.map(game => defineConfig({
    mode: 'production',
    configFile: false,
    // a lib build leaves these in, and the page has no process object
    define: { 'process.env.NODE_ENV': '"production"' },
    build: {
        outDir: resolve(`dist/electron/share/${game}`),
        emptyOutDir: true,
        cssCodeSplit: false,
        lib: {
            entry: resolve(`src/games/${game}/share/main.js`),
            name: 'GachaShare',
            formats: ['iife'],
            fileName: () => 'viewer.js',
        },
    },
    plugins: [vuePlugin()],
}))
