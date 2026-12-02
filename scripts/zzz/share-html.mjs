// Make the "Save as web page" file for a ZZZ UIGF v4 export without the app, e.g. for a
// friend's file: the same page App.vue saveHtml writes, with S-rank icons from Enka.
//
// usage: node scripts/zzz/share-html.mjs <uigf.json> <out.html> [--uid <uid>] [--lang zh-cn]
//                                        [--extra <item_id>=<n> ...] [--icons-cache <dir>]
//   --extra: copies from other sources (the collection tab's counter), e.g. a free agent
// Needs the viewer built first: yarn build:share
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { analyse } from '../../src/games/zzz/renderer/analysis.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const require = createRequire(import.meta.url)
const { shareHtml } = require('../../src/main/share-html.js')
const readJson = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'))

const args = process.argv.slice(2)
const opt = (name, dflt) => { const i = args.indexOf(name); return i < 0 ? dflt : args[i + 1] }
const [src, out] = args
if (!out || src.startsWith('--')) {
  console.error('usage: share-html.mjs <uigf.json> <out.html> [--uid <uid>] [--lang zh-cn] [--extra <item_id>=<n> ...] [--icons-cache <dir>]')
  process.exit(2)
}

const uigf = JSON.parse(fs.readFileSync(src, 'utf8'))
if (!/^v4\./.test(uigf.info?.version || '') || !Array.isArray(uigf.nap)) throw new Error('not a UIGF v4 file with ZZZ (nap) records')
const want = opt('--uid')
const acc = want ? uigf.nap.find(a => String(a.uid) === want) : uigf.nap[0]
if (!acc) throw new Error(`uid ${want} not in the file (has ${uigf.nap.map(a => a.uid).join(', ')})`)
if (!want && uigf.nap.length > 1) console.warn(`several accounts in the file; using ${acc.uid} (pick one with --uid)`)
const lang = opt('--lang', acc.lang || 'zh-cn')

// records per gacha type, oldest first, as the app stores them after an import
const result = new Map()
for (const r of [...acc.list].sort((a, b) => (BigInt(a.id) < BigInt(b.id) ? -1 : 1))) {
  if (!result.has(r.gacha_type)) result.set(r.gacha_type, [])
  result.get(r.gacha_type).push({ ...r, count: r.count ?? '1' })
}
const account = { uid: String(acc.uid), lang, region_time_zone: acc.timezone ?? 8, result }

const extras = {}
args.forEach((a, i) => {
  if (args[i - 1] !== '--extra') return
  const [id, n] = a.split('=')
  extras[id] = Number(n)
})

// i18n as src/games/zzz/main/i18n.js builds it: zh-cn <- en-us <- lang, dotted keys nested
const raw = { 'zh-cn': '简体中文', 'zh-tw': '繁體中文', 'en-us': 'English' }
const load = l => readJson(`src/games/zzz/i18n/${raw[l]}.json`)
const assign = (a, b) => { const t = { ...a }; for (const k in b) if (b[k]) t[k] = b[k]; return t }
const flat = lang === 'zh-tw' ? assign(load('zh-cn'), load('zh-tw'))
  : assign(load('zh-cn'), assign(load('en-us'), raw[lang] ? load(lang) : {}))
const i18n = {}
for (const [k, v] of Object.entries(flat)) {
  const parts = k.split('.')
  let o = i18n
  for (const p of parts.slice(0, -1)) o = o[p] ??= {}
  o[parts.at(-1)] = v
}

const bannerData = readJson('src/games/zzz/data/banners.json')
const idJson = readJson('src/games/zzz/idJson.json')
const types = new Map(readJson('src/games/zzz/gachaType.json'))
const typeMap = (types.get(lang) || types.get('zh-cn')).map(({ key, name }) => [key, name])

const a = analyse(account, bannerData, { extras, idJson })
if (a.issues.length) console.warn(`${a.issues.length} judge issue(s), e.g.`, a.issues.slice(0, 3))

// icons for every S-rank on the page, as src/games/zzz/main/icons.js fetches them
const cacheDir = opt('--icons-cache', path.join(os.tmpdir(), 'hoyo-share-icons-zzz'))
fs.mkdirSync(cacheDir, { recursive: true })
const ids = [...new Set([...Object.values(a.pools).flatMap(p => p.fives), ...a.collection].map(f => f.itemId).filter(Boolean))]
const sniff = b => b?.length > 12 && (b.readUInt32BE(0) === 0x89504e47 ? 'image/png'
  : b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP' ? 'image/webp'
    : b[0] === 0xff && b[1] === 0xd8 ? 'image/jpeg' : null)
let map = null
async function enkaMap() {
  if (map) return map
  const base = 'https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/zzz'
  const [av, wp] = await Promise.all(['avatars', 'weapons'].map(n => fetch(`${base}/${n}.json`).then(r => (r.ok ? r.json() : {}))))
  map = {}
  for (const [id, x] of Object.entries(av)) if (x.CircleIcon || x.Image) map[id] = x.CircleIcon || x.Image
  for (const [id, x] of Object.entries(wp)) if (x.ImagePath) map[id] = x.ImagePath
  return map
}
const icons = {}
for (const id of ids) {
  if (!/^\d{4,6}$/.test(id)) continue
  const file = path.join(cacheDir, `${id}.img`)
  let buf = fs.existsSync(file) ? fs.readFileSync(file) : null
  if (!buf) {
    const rel = (await enkaMap())[id]
    if (rel && /^\/ui\/zzz\/[\w.-]+$/.test(rel)) {
      const res = await fetch(`https://enka.network${rel}`).catch(() => null)
      buf = res?.ok ? Buffer.from(await res.arrayBuffer()) : null
      if (sniff(buf)) fs.writeFileSync(file, buf)
    }
  }
  const mime = sniff(buf)
  if (mime) icons[id] = `data:${mime};base64,${buf.toString('base64')}`
}
const noIcon = ids.filter(id => !icons[id])
if (noIcon.length) console.warn(`no icon for ${noIcon.length} item(s): ${noIcon.join(' ')}`)

const latest = Math.max(...acc.list.map(r => Number(String(r.id).slice(0, 10))))
const page = {
  uid: account.uid,
  // the newest record stands in for "records updated" (UIGF export time if present)
  time: (uigf.info.export_timestamp ?? latest) * 1000,
  account: { uid: account.uid, lang, region_time_zone: account.region_time_zone, result: [...result] },
  banners: bannerData,
  extras,
  idJson: { [lang]: idJson[lang] || idJson['en-us'] },
  typeMap,
  icons,
  i18n: { ui: { analysis: i18n.ui.analysis, data: i18n.ui.data, share: i18n.ui.share }, symbol: i18n.symbol, excel: { wish2: i18n.excel?.wish2 } },
}
fs.writeFileSync(out, shareHtml(path.join(root, 'dist/electron/share/zzz'), page))
console.log(`${out}: uid ${account.uid}, ${acc.list.length} records, ${Object.keys(icons).length}/${ids.length} icons, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`)
