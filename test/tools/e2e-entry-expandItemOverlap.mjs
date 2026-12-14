import Vue from 'vue'
import WListExpandItem from '@src/components/WListExpandItem.vue'


//e2e-entry-expandItemOverlap: e2e-expandItemOverlap.test.mjs之測試頁(@src為待測之src資料夾, 預設工作區之src), 以window.mountCase(cfg)掛載單一WListExpandItem情境
//  cfg.initActive: 初始active(.sync)值
//  cfg.afterMount: 掛載後(父層mounted之$nextTick內)父層將active改為之值, undefined為不改(模擬使用端掛載後隨即依條件改變展開狀態)
//  window.vm: 根實例, vm.active為父層之active值
//  window.startRec()/window.getRec(): 記錄WListExpandItem根節點state屬性之每次改變(連續重複去除), 須於mountCase之前呼叫(MutationObserver掛於document, 涵蓋首次渲染)
//  #after: 緊接於WListExpandItem之下之元素, 供量測內容區收合後其下方元素是否上移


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
        components: { WListExpandItem },
        data: {
            active: cfg.initActive,
        },
        mounted: function() {
            if (cfg.afterMount !== undefined) {
                this.$nextTick(() => {
                    this.active = cfg.afterMount
                })
            }
        },
        template: `
            <div id="host" style="width:400px;">
                <WListExpandItem text="item" :active.sync="active">
                    <template v-slot:content>
                        <div id="contentProbe" style="height:120px; background:#dfe8f5;">content</div>
                    </template>
                </WListExpandItem>
                <div id="after" style="height:20px; background:#eee;">after</div>
            </div>
        `,
    }).$mount(el)
}
