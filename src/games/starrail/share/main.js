// The shared HTML page: a read-only copy of the analysis view, built as one script
// (yarn build:share) that main/share.js inlines into the saved file with the data.
import { createApp } from 'vue'
import { ElRadio } from 'element-plus'
import 'element-plus/theme-chalk/base.css'
import 'element-plus/theme-chalk/el-radio-group.css'
import 'element-plus/theme-chalk/el-radio-button.css'
import '../../../renderer/index.css'
import ShareApp from './ShareApp.vue'

const app = createApp(ShareApp, { data: window.__GACHA_SHARE__ })
// ElRadio's installer registers el-radio-group and el-radio-button too (theirs are no-ops)
app.use(ElRadio)
app.mount('#app')
