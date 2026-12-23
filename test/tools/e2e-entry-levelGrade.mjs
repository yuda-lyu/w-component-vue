import Vue from 'vue'
import WLevelGrade from '@src/components/WLevelGrade.vue'


//e2e-entry-levelGrade: e2e-levelGrade.test.mjs之測試頁(@src為待測之src資料夾, 預設工作區之src)
//  window.mountCase(value, levels, props): 掛載WLevelGrade; JSON無法傳遞之值以代號傳入, 見VALUES
//  window.rowsWithArrow(): 顯示箭頭(svg)之列序陣列


let VALUES = { '#undefined': undefined, '#NaN': NaN, '#Infinity': Infinity, '#-Infinity': -Infinity }

let vm = null

//toVal, 將'#NaN'等代號轉為實際值, 供value與上下限共用
let toVal = (v) => typeof v === 'string' && v in VALUES ? VALUES[v] : v

Vue.config.silent = true //value給字串或布林時Vue開發版警告型別不符, 非本測試之對象

window.mountCase = async (value, levels, props = {}) => {
    if (vm) {
        vm.$destroy()
        vm.$el.remove()
    }
    let el = document.createElement('div')
    document.body.appendChild(el)
    vm = new Vue({
        components: { WLevelGrade },
        data: {
            p: {
                value: toVal(value),
                levels: levels.map((v) => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, toVal(x)]))),
                ...props,
            },
        },
        template: `<div id="host" style="padding:20px;"><WLevelGrade v-bind="p"></WLevelGrade></div>`,
    }).$mount(el)
    await Vue.nextTick()
}

window.rowsWithArrow = () => [...document.querySelectorAll('#host tr')].map((e, i) => e.querySelector('svg') ? i : -1).filter((i) => i >= 0)
