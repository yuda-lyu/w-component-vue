import Vue from 'vue'
import WDrawer from '@src/components/WDrawer.vue'


//e2e-entry-drawerOverlap: e2e-drawerOverlap.test.mjs之測試頁(@src為待測之src資料夾, 預設工作區之src), 以window.mountCase(cfg)掛載單一WDrawer情境
//  cfg.initValue: 初始v-model值; cfg.afloat: 是否浮動(浮動時有遮罩層); cfg.autoSwitchToHide、cfg.autoSwitchToShow: 傳給WDrawer
//  cfg.afterMount: 掛載後(父層mounted之$nextTick內)父層將v-model改為之值, undefined為不改(模擬使用端掛載後第一次量得寬度即依之決定初始顯示)
//  window.vm: 根實例, vm.drawer為父層之v-model值; window.inputs: WDrawer發出之input事件值(依序)
//  window.startRec()/window.getRec(): 記錄WDrawer根節點state屬性之每次改變(連續重複去除), 須於mountCase之前呼叫(MutationObserver掛於document, 涵蓋首次渲染)
//  #btnToggle: 頁面上之真按鈕(右下角固定), 點擊後父層將v-model反向
//  e2e-drawerPressInside.test.mjs共用本頁: cfg.rich為true時抽屜內為可選取之文字(#drawerText)、輸入區(#drawerTa)、攔截pointerdown、mousedown傳遞之區塊(#drawerStop)與超出抽屜範圍之絕對定位區塊(#drawerOverflow, 如下拉清單)
//  cfg.mode、cfg.dragDrawerWidth: 傳給WDrawer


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

//isMounted, 掛載階段(開關不過場, 規則帳本R-DA-6)是否已結束: 已收到第一次尺寸事件且暫停過場已解除; 供測試於其後才操作, 否則緊接掛載之開關不經過場
window.isMounted = function() {
    let d = window.vm.$children[0]
    return d.panelWidth > 0 && !d.noTrans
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
                    :mode="cfg.mode || 'from-left'"
                    :dragDrawerWidth="cfg.dragDrawerWidth === true"
                    style="width:100%; height:100%;"
                >
                    <template v-slot:content>
                        <div id="contentProbe" style="width:100%; height:100%; background:#dfe8f5;">content</div>
                    </template>
                    <template v-slot:drawer>
                        <div v-if="cfg.rich === true" id="drawerProbe" style="position:relative; height:100%; padding:20px; box-sizing:border-box; background:#f5e6d3;">
                            <div id="drawerOverflow" style="position:absolute; left:220px; top:350px; width:80px; height:40px; background:#ddd;">overflow</div>
                            <p id="drawerText" style="margin:0 0 10px 0;">Select this sentence by dragging</p>
                            <textarea id="drawerTa" style="display:block; width:150px; height:60px; margin:0 0 10px 0;">Textarea content to select</textarea>
                            <div id="drawerStop" style="padding:8px 0;" @pointerdown.stop @mousedown.stop>Zone that stops propagation</div>
                        </div>
                        <div v-else id="drawerProbe" style="height:100%; background:#f5e6d3;">drawer</div>
                    </template>
                </WDrawer>
                <button id="btnToggle" style="position:fixed; right:10px; bottom:10px; z-index:1;" @click="drawer=!drawer">toggle</button>
            </div>
        `,
    }).$mount(el)
}
