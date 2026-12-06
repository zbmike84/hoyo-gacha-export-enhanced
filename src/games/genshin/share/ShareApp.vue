<template>
  <div class="page">
    <header class="mb-4">
      <h1>{{ text.heading }}</h1>
      <p class="sub">{{ fmt(text.meta, { uid: maskUid(data.uid), t: new Date(data.time).toLocaleString() }) }}</p>
    </header>
    <div v-if="analysis" class="flex flex-col gap-4">
      <status-tiles :analysis="analysis" :typeMap="typeMap" :text="aText"></status-tiles>
      <luck-summary :analysis="analysis" :typeMap="typeMap" :text="aText"></luck-summary>
      <collection-grid v-if="analysis.collection?.length" :items="analysis.collection" :icons="data.icons" :text="aText" readonly></collection-grid>
      <pity-ledger :analysis="analysis" :typeMap="typeMap" :text="aText" :icons="data.icons" readonly></pity-ledger>
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <pity-distribution :analysis="analysis" :typeMap="typeMap" :text="aText"></pity-distribution>
        <luck-panel :analysis="analysis" :text="aText"></luck-panel>
      </div>
      <version-chart :analysis="analysis" :typeMap="typeMap" :text="aText" :icons="data.icons"></version-chart>
      <details class="panel">
        <summary>{{ aText.classic.title }}</summary>
        <div class="gap-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 2xl:grid-cols-4 mt-2">
          <div v-for="(item, i) of detail" :key="i" :class="{ hidden: data.hideNovice && item[0] === '100' }">
            <p class="text-center text-gray-600 my-2">{{ typeMap.get(item[0]) }}</p>
            <gacha-detail :i18n="data.i18n" :data="item" :typeMap="typeMap"></gacha-detail>
          </div>
        </div>
      </details>
    </div>
    <footer class="sub mt-6">{{ fmt(text.footer, { t: new Date(data.generated).toLocaleString() }) }}</footer>
  </div>
</template>

<script setup>
import StatusTiles from '../renderer/components/StatusTiles.vue'
import LuckSummary from '../renderer/components/LuckSummary.vue'
import PityLedger from '../renderer/components/PityLedger.vue'
import PityDistribution from '../renderer/components/PityDistribution.vue'
import LuckPanel from '../renderer/components/LuckPanel.vue'
import VersionChart from '../renderer/components/VersionChart.vue'
import CollectionGrid from '../renderer/components/CollectionGrid.vue'
import GachaDetail from '../renderer/components/GachaDetail.vue'
import { analyse } from '../renderer/analysis.js'
import { fmt } from '../renderer/analysisUi'
import gachaDetail from '../renderer/gachaDetail'

const props = defineProps({ data: Object })
const { data } = props
const account = { ...data.account, result: new Map(data.account.result) }
const typeMap = new Map(data.typeMap)
const aText = data.i18n.ui.analysis
const text = data.i18n.ui.share
// same analysis as the app, run again here from the embedded records
let analysis = null
try {
  analysis = analyse(account, data.banners, { extras: data.extras, signatures: data.signatures })
} catch (e) {
  console.error(e)
}
const detail = gachaDetail(account.result)
const maskUid = uid => `${uid}`.replace(/(.{3})(.+)(.{3})$/, '$1***$3')
document.title = `${text.heading} · ${maskUid(data.uid)}`
</script>

<style>
body { margin: 0; background: #f5f7fa; color: #303133; font-family: system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif }
.page { max-width: 1280px; margin: 0 auto; padding: 24px 16px 32px }
.page h1 { margin: 0; font-size: 20px; font-weight: 600 }
.page .sub { margin: 2px 0 0; font-size: 12px; color: #909399 }
.page details.panel { padding: 12px 18px; border: 1px solid #e4e7ed; border-radius: 8px; background: #fff }
.page details.panel summary { cursor: pointer; font-size: 14px; color: #303133 }
</style>
