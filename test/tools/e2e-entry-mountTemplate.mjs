import Vue from 'vue'
import WButtonChip from '@src/components/WButtonChip.vue'
import WColorPickHue from '@src/components/WColorPickHue.vue'
import WColorSelect from '@src/components/WColorSelect.vue'
import WExplorer from '@src/components/WExplorer.vue'
import WGroupChipCheck from '@src/components/WGroupChipCheck.vue'
import WGroupChipRadio from '@src/components/WGroupChipRadio.vue'
import WGroupDragdrop from '@src/components/WGroupDragdrop.vue'
import WGroupIconCheck from '@src/components/WGroupIconCheck.vue'
import WGroupIconRadio from '@src/components/WGroupIconRadio.vue'
import WGroupTags from '@src/components/WGroupTags.vue'
import WInputCheckbox from '@src/components/WInputCheckbox.vue'
import WInputRadio from '@src/components/WInputRadio.vue'
import WJsonView from '@src/components/WJsonView.vue'
import WListCheck from '@src/components/WListCheck.vue'
import WListExpand from '@src/components/WListExpand.vue'
import WListItem from '@src/components/WListItem.vue'
import WListRadio from '@src/components/WListRadio.vue'
import WListVertical from '@src/components/WListVertical.vue'
import WPanelScrolly from '@src/components/WPanelScrolly.vue'
import WSegmentsVertical from '@src/components/WSegmentsVertical.vue'
import WShellEllipse from '@src/components/WShellEllipse.vue'
import WTextInt from '@src/components/WTextInt.vue'
import WTextSelect from '@src/components/WTextSelect.vue'
import WTextSuggest from '@src/components/WTextSuggest.vue'
import WTextarea from '@src/components/WTextarea.vue'
import WTree from '@src/components/WTree.vue'
import globalMemory from '@src/js/globalMemory.mjs'


//e2e-entry-mountTemplate: 以模板字串掛載元件之測試頁(@src為待測之src資料夾, 預設工作區之src)
//  window.mountCase({ template, data }): 掛載一個父元件; template之根為單一元素, 可用上列元件; data為父層資料
//  父層模板可用rec(name, ...args): 記錄事件至window.log, 每筆為{ name, args }
//  window.createCase(name, propsData): 以建構子建立元件而不掛載, 之後以window.mountCreated()掛載; window.vm為該元件本身
//  window.vm: 父元件; window.child(): 模板根元素內第一個子元件之實例
//  window.gmGet(key): 讀取全域記憶體(WTree之列資料, 鍵為其mmkey)
//  window.installTimers(): 計數setInterval; window.timers()回傳未清除之個數, window.timersMade()回傳已建立之總數
//  window.installWk(): 計數Web Worker, window.wk為{ created, ended, peak(同時存在之最大數), lastAt }


let comps = {
    WButtonChip,
    WColorPickHue,
    WColorSelect,
    WExplorer,
    WGroupChipCheck,
    WGroupChipRadio,
    WGroupDragdrop,
    WGroupIconCheck,
    WGroupIconRadio,
    WGroupTags,
    WInputCheckbox,
    WInputRadio,
    WJsonView,
    WListCheck,
    WListExpand,
    WListItem,
    WListRadio,
    WListVertical,
    WPanelScrolly,
    WSegmentsVertical,
    WShellEllipse,
    WTextInt,
    WTextSelect,
    WTextSuggest,
    WTextarea,
    WTree,
}


//copy, 事件引數轉為可傳回測試端之值, 不可序列化者以文字代之
let copy = (v) => {
    try {
        return v === undefined ? '[undefined]' : JSON.parse(JSON.stringify(v))
    }
    catch (err) {
        return '[object]'
    }
}


window.log = []
window.vueErrors = []
Vue.config.errorHandler = (err) => {
    window.vueErrors.push(String(err && err.message))
}


window.mountCase = (cfg) => {
    let el = document.createElement('div')
    document.body.appendChild(el)
    let data = { ...cfg.data }
    window.vm = new Vue({
        components: comps,
        data: () => data,
        methods: {
            rec: (name, ...args) => {
                window.log.push({ name, args: args.map(copy) })
            },
        },
        template: cfg.template,
    }).$mount(el)
}


window.createCase = (name, propsData) => {
    window.vm = new (Vue.extend(comps[name]))({ propsData })
}
window.mountCreated = () => {
    let el = document.createElement('div')
    document.body.appendChild(el)
    window.vm.$mount(el)
}


//snapAll, 供settlePage判定頁面靜止
window.snapAll = () => document.body.innerHTML


window.child = () => window.vm.$children[0]


let gm = globalMemory()
window.gmGet = (key) => gm.get(key)


window.installTimers = () => {
    let ids = new Set()
    let made = 0
    let set = window.setInterval
    let clear = window.clearInterval
    window.setInterval = (...args) => {
        let id = set(...args)
        ids.add(id)
        made++
        return id
    }
    window.clearInterval = (id) => {
        ids.delete(id)
        clear(id)
    }
    window.timers = () => ids.size
    window.timersMade = () => made
}


window.wk = { created: 0, ended: 0, peak: 0, lastAt: 0 }
window.installWk = () => {
    let W = window.Worker
    window.Worker = class extends W {
        constructor(...args) {
            super(...args)
            window.wk.created++
            window.wk.peak = Math.max(window.wk.peak, window.wk.created - window.wk.ended)
            window.wk.lastAt = performance.now()
        }

        terminate() {
            if (!this.done) {
                this.done = true
                window.wk.ended++
                window.wk.lastAt = performance.now()
            }
            return super.terminate()
        }
    }
}
