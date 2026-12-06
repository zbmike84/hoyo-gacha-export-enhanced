<template>
  <section class="collection">
    <div class="bar">
      <div>
        <h2>{{ text.collection.tab }}</h2>
        <p class="sub">{{ fmt(text.collection.summary, { n: owned.length, f: owned.filter(e => e.cons === 6).length, p: totalPulls.toLocaleString() }) }}
          · {{ fmt(text.collection.sigSummary, { s: owned.filter(e => e.refine).length, m: items.filter(e => e.cons === 6 && e.refine === 5).length }) }}</p>
      </div>
      <div class="tools">
        <el-select v-if="!readonly" v-model="adding" size="small" filterable clearable :placeholder="text.collection.add" class="add" @change="add">
          <el-option v-for="c of addable" :key="c.id" :label="c.name" :value="c.id"></el-option>
        </el-select>
        <el-radio-group v-model="sort" size="small">
          <el-radio-button label="recent">{{ text.collection.sortRecent }}</el-radio-button>
          <el-radio-button label="cons">{{ text.collection.sortCons }}</el-radio-button>
          <el-radio-button label="pulls">{{ text.collection.sortPulls }}</el-radio-button>
        </el-radio-group>
      </div>
    </div>
    <p v-if="!readonly" class="sub hint">{{ text.collection.hint }}</p>
    <div class="grid">
      <div v-for="e of sorted" :key="e.itemId || e.name" class="card">
        <div class="top">
          <img v-if="icons[e.itemId]" class="av" :src="icons[e.itemId]" alt="">
          <span v-else class="av"></span>
          <div class="who">
            <div class="name">{{ e.name }}</div>
            <div class="cons">
              <span class="pips" :aria-label="e.cons === null ? text.collection.notOwned : fmt(text.collection.cons, { n: e.cons })">
                <!-- one pip per constellation level 1-6; owning the character at all is level 0 -->
                <i v-for="k in 6" :key="k" :class="{ on: k <= e.cons }"></i>
              </span>
              <b>{{ e.cons === null ? text.collection.notOwned : fmt(text.collection.cons, { n: e.cons }) }}</b>
              <span v-if="e.extra" class="extra">{{ fmt(text.collection.extra, { n: e.extra }) }}</span>
            </div>
            <div class="cons">
              <span class="pips sig" :aria-label="fmt(text.collection.refine, { n: e.refine })">
                <!-- one pip per signature copy (refinement 1-5) -->
                <i v-for="k in 5" :key="k" :class="{ on: k <= e.refine }"></i>
              </span>
              <b :class="{ m: !e.refine }">{{ e.refine ? fmt(text.collection.refine, { n: e.refine }) : text.collection.noSig }}</b>
              <span v-if="e.refineExtra" class="extra">{{ fmt(text.collection.extra, { n: e.refineExtra }) }}</span>
            </div>
          </div>
          <div class="xyc">
            <span class="xy" :class="{ max: e.cons === 6 && e.refine === 5 }" :title="e.sig ? e.sig.name : ''">{{ e.cons === null ? '—' : e.cons }}+{{ e.refine }}</span>
            <span v-if="total(e)" class="tot" :title="text.collection.totalTip">{{ fmt(text.collection.total, { n: total(e).toLocaleString() }) }}</span>
          </div>
        </div>
        <div class="line">
          <template v-if="e.upCopies">
            <b>{{ e.pulls.toLocaleString() }}</b> {{ fmt(text.collection.pulls, { u: e.upCopies }) }}
            <span class="m">· {{ fmt(text.collection.avg, { a: e.avg.toFixed(1) }) }}</span>
          </template>
          <span v-else-if="e.otherCopies" class="m">{{ text.collection.noPulls }}</span>
          <span v-else-if="e.copies" class="m">{{ text.collection.onlyExtra }}</span>
          <span v-else class="m">{{ text.collection.weaponOnly }}</span>
        </div>
        <div v-if="e.sig" class="line sigline">
          <img v-if="icons[e.sig.itemId]" class="wi" :src="icons[e.sig.itemId]" alt="">
          <span class="wn">{{ e.sig.name }}</span>
          <span v-if="e.sig.upCopies" class="m">· {{ fmt(text.collection.sigPulls, { n: e.sig.pulls.toLocaleString(), u: e.sig.upCopies }) }}</span>
        </div>
        <div v-if="e.otherCopies && e.upCopies" class="line m">{{ fmt(text.collection.other, { k: e.otherCopies }) }}</div>
        <div v-if="e.first" class="line m date">{{ e.first.slice(0, 10) }}<template v-if="e.last.slice(0, 10) !== e.first.slice(0, 10)"> – {{ e.last.slice(0, 10) }}</template></div>
        <div v-if="readonly" class="gift set" v-show="e.extraCopies">
          <span>{{ text.collection.extraLabel }}</span>
          <b>{{ e.extraCopies }}</b>
        </div>
        <div v-else class="gift" :class="{ set: e.extraCopies }">
          <span>{{ text.collection.extraLabel }}</span>
          <button type="button" :disabled="!e.extraCopies" :aria-label="`${text.collection.extraLabel} −1`" @click="set(e, e.extraCopies - 1)">−</button>
          <b>{{ e.extraCopies }}</b>
          <button type="button" :aria-label="`${text.collection.extraLabel} +1`" @click="set(e, e.extraCopies + 1)">＋</button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed } from 'vue'
import { fmt } from '../analysisUi'

// readonly: the shared HTML page, where there is nowhere to store copies from other sources
const props = defineProps({ items: Array, icons: Object, text: Object, characters: Array, readonly: Boolean })
const emit = defineEmits(['set-extra'])
const sort = ref('recent')
const adding = ref('')
// characters with copies; a signature light cone pulled without its character still gets a card
const owned = computed(() => props.items.filter(e => e.copies))
// character + signature light cone pulls; the "pulls" sort uses the same total
const total = e => e.pulls + (e.sig?.pulls || 0)
const totalPulls = computed(() => props.items.reduce((s, e) => s + total(e), 0))
const sorted = computed(() => {
  const list = [...props.items]
  const last = e => e.last || ''
  if (sort.value === 'cons') return list.sort((a, b) => b.copies + b.refine - a.copies - a.refine || b.copies - a.copies || last(b).localeCompare(last(a)))
  if (sort.value === 'pulls') return list.sort((a, b) => total(b) - total(a) || b.copies - a.copies)
  return list.sort((a, b) => last(b).localeCompare(last(a)))
})
// characters not listed yet (e.g. a standard 5★ from an anniversary selector)
const addable = computed(() => {
  const have = new Set(owned.value.map(e => e.itemId))
  return (props.characters || []).filter(c => !have.has(c.id)).sort((a, b) => a.name.localeCompare(b.name))
})
const set = (e, n) => emit('set-extra', e.itemId, Math.max(0, n))
const add = id => { if (id) emit('set-extra', id, 1); adding.value = '' }
</script>

<style scoped>
.collection { padding: 16px 18px; border: 1px solid #e4e7ed; border-radius: 8px; background: #fff }
h2 { margin: 0; font-size: 16px; font-weight: 600; color: #303133 }
.bar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px 16px }
.tools { display: flex; flex-wrap: wrap; gap: 8px; align-items: center }
.add { width: 190px }
.sub { margin: 0; font-size: 12px; color: #909399 }
.hint { margin: 6px 0 12px }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 10px }
.card { display: flex; flex-direction: column; gap: 4px; padding: 10px 12px 8px; border: 1px solid #ebeef5; border-radius: 8px; min-width: 0 }
.top { display: flex; gap: 10px; align-items: center; margin-bottom: 2px }
.av { width: 44px; height: 44px; border-radius: 8px; background: #f0f2f5; flex: none; object-fit: contain }
.who { min-width: 0; flex: 1 }
.xyc { display: flex; flex-direction: column; align-items: flex-end; gap: 3px; align-self: flex-start }
.tot { font-size: 11px; color: #606266; font-weight: 600; white-space: nowrap; font-variant-numeric: tabular-nums }
.xy { padding: 2px 8px; border-radius: 6px; font-size: 18px; font-weight: 700; line-height: 1.3; color: #606266; background: #f4f4f5; font-variant-numeric: tabular-nums; white-space: nowrap }
.xy.max { color: #fff; background: linear-gradient(135deg, #e6b422, #d4842c) }
.name { font-weight: 600; color: #303133; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.cons { display: flex; align-items: center; gap: 6px; font-size: 12px; color: #303133; white-space: nowrap }
.cons .pips { flex: none }
.pips { display: inline-flex; gap: 3px }
.pips i { width: 7px; height: 7px; border-radius: 50%; border: 1px solid #c0c4cc; background: #fff }
.pips i.on { border-color: #d4a72c; background: #e6b422 }
.pips.sig { gap: 4px; margin-right: 7px }
.pips.sig i { border-radius: 2px; transform: rotate(45deg) scale(0.85) }
.pips.sig i.on { border-color: #4f7fd4; background: #6d9ae6 }
.sigline { display: flex; align-items: center; gap: 6px; min-width: 0 }
.wi { width: 20px; height: 20px; border-radius: 4px; background: #f0f2f5; flex: none; object-fit: contain }
.wn { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #303133 }
.sigline .m { flex: none; white-space: nowrap }
.extra { color: #b88230; font-weight: 600 }
.line { font-size: 12px; color: #606266; font-variant-numeric: tabular-nums }
.line b { color: #303133; font-size: 14px }
.m { color: #909399 }
.date { font-size: 11px }
.gift { display: flex; align-items: center; gap: 6px; margin-top: auto; padding-top: 6px; border-top: 1px dashed #ebeef5; font-size: 11px; color: #c0c4cc }
.gift.set { color: #b88230 }
.gift span { margin-right: auto }
.gift b { min-width: 1.2em; text-align: center; font-variant-numeric: tabular-nums }
.gift button { width: 20px; height: 20px; padding: 0; border: 1px solid #dcdfe6; border-radius: 4px; background: #fff; color: #606266; font-size: 13px; line-height: 1; cursor: pointer }
.gift button:hover:not(:disabled) { border-color: #409eff; color: #409eff }
.gift button:disabled { opacity: 0.4; cursor: default }
.gift button:focus-visible { outline: 2px solid #409eff; outline-offset: 1px }
</style>
