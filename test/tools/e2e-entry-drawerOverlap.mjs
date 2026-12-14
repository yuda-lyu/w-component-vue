import Vue from 'vue'
import WDrawer from '@src/components/WDrawer.vue'


//e2e-entry-drawerOverlap: e2e-drawerOverlap.test.mjs之測試頁(@src為待測之src資料夾, 預設工作區之src), 以window.mountCase(cfg)掛載單一WDrawer情境
//  cfg.initValue: 初始v-model值; cfg.afloat: 是否浮動(浮動時有遮罩層); cfg.autoSwitchToHide、cfg.autoSwitchToShow: 傳給WDrawer
//  cfg.afterMount: 掛載後(父層mounted之$nextTick內)父層將v-model改為之值, undefined為不改(模擬使用端掛載後第一次量得寬度即依之決定初始顯示)
//  window.vm: 根實例, vm.drawer為父層之v-model值; window.inputs: WDrawer發出之input事件值(依序)
//  window.startRec()/window.getRec(): 記錄WDrawer根節點state屬性之每次改變(連續重複去除), 須於mountCase之前呼叫(MutationObserver掛於document, 涵蓋首次渲染)
//  #btnToggle: 頁面上之真按鈕(右下角固定), 點擊後父層將v-model反向


window.inputs = []

let rec = null
window.startRec = function() {
    let t0 = performance.now()
    let readState = () => {
        let e = document.querySelector('#host [state]')
        return e ? e.getAttribute('state') : null
    }
    let r = { events: [], mo: null }
    let push = () => {
        let s = readState()
        if (s === null) {
            return
        }
        let last = r.events[r.events.length - 1]
        if (last && last.state === s) {
            return
        }
        r.events.push({ t: Math.round(performance.now() - t0), state: s })
    }
    r.mo = new MutationObserver(push)
    r.mo.observe(document, { attributes: true, attributeFilter: ['state'], subtree: true, childList: true })
    rec = r
    push()
}
window.getRec = function() {
    return rec.events.map((e) => e.state)
}

window.mountCase = function(cfg) {
    let el = document.createElement('div')
    document.body.appendChild(el)
    window.vm = new Vue({
        components: { WDrawer },
        data: {
            cfg,
            drawer: cfg.initValue,
        },
        methods: {
            onInput: function(v) {
                window.inputs.push(v)
                this.drawer = v
            },
        },
        mounted: function() {
            if (cfg.afterMount !== undefined) {
                this.$nextTick(() => {
                    this.drawer = cfg.afterMount
                })
            }
        },
        template: `
            <div id="host" style="width:100%; height:600px;">
                <WDrawer
                    :value="drawer"
                    @input="onInput"
                    :afloat="cfg.afloat === true"
                    :autoSwitchToHide="cfg.autoSwitchToHide === true"
                    :autoSwitchToShow="cfg.autoSwitchToShow === true"
                    style="width:100%; height:100%;"
                >
                    <template v-slot:content>
                        <div id="contentProbe" style="width:100%; height:100%; background:#dfe8f5;">content</div>
                    </template>
                    <template v-slot:drawer>
                        <div id="drawerProbe" style="height:100%; background:#f5e6d3;">drawer</div>
                    </template>
                </WDrawer>
                <button id="btnToggle" style="position:fixed; right:10px; bottom:10px; z-index:1;" @click="drawer=!drawer">toggle</button>
            </div>
        `,
    }).$mount(el)
}
