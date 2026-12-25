import Vue from 'vue'
import WPanelScrolly from '@src/components/WPanelScrolly.vue'
import WPanelScrollyCore from '@src/components/WPanelScrollyCore.vue'


//e2e-entry-panelScrollyDirection: 供unit-panelScrollyDirection.test.mjs打包, 在真瀏覽器掛載WPanelScrolly之水平與兩向捲動案例
//  window.mountCase(cfg): 清空頁面後掛載, cfg鍵:
//    direction、clipPadding、barAt、wheelToX: 原樣傳給元件(undefined即不給)
//    width: 外層寬px; height: 元件高px(0為不設高度); hostStyle: 外層附加樣式; panelStyle: 元件附加樣式
//    n: 每列項目數; rows: 列數; itemW: 項目寬px; tallChild: true時第1項內含子元素(高40px, overflow-y為tallOverflow, 其內容高tallInner px)
//    itemH: 項目高px; itemZ: 給值時項目為position:relative且取該z-index
//    scrollLeft、scrollTop: 初始值; noEcho: true時父層不回寫(單向prop)
//    pageTall: true時頁面可捲(供滾輪接手案)
//    core: true時直接掛載WPanelScrollyCore(只給direction與捲動值, 有給viewHeightMax者另傳, 其餘用元件預設)
//    barColor、barColorHover: 原樣傳給元件(undefined即不給); nest: true時內容內另有一個未給捲軸顏色之WPanelScrolly(#nested)
//  window.vm: 根實例(data含上列設定鍵, 改值即改元件)
//  window.log: 元件事件[{ name, v }], name為'update:scrollTop'、'update:scrollLeft'、'scroll'(另記hasEv為是否帶原生事件)、'change-infor'
//  window.core(): WPanelScrollyCore實例
//  window.snap(): 目前之尺寸與捲動量(量測用)
//  以下供閘控案使用(此時waitFun被替身取代, 見test/tools/e2e-stub-waitFun.mjs, 呼叫序號自0起):
//  window.prepareGates(list): 於掛載前為list內之呼叫序號各建一道閘門; window.gate(k, 'resolve'|'reject'): 放行或拒絕第k次呼叫; window.waitInfo(): 讀得替身之呼叫與放行紀錄


window.log = []


window.prepareGates = (list) => {
    window.__waitGates__ = {}
    list.forEach((k) => {
        let g = {}
        g.promise = new Promise((resolve, reject) => {
            g.resolve = resolve
            g.reject = reject
        })
        window.__waitGates__[k] = g
    })
}


window.gate = (k, mode) => {
    let g = window.__waitGates__[k]
    if (mode === 'reject') {
        g.reject(new Error('gate rejected'))
    }
    else {
        g.resolve()
    }
}


window.waitInfo = () => ({
    calls: window.__waitCalls__ || 0,
    done: (window.__waitDone__ || []).slice(),
    failed: (window.__waitFailed__ || []).slice(),
})


window.mountCase = (cfg = {}) => {
    document.body.innerHTML = ''
    window.scrollTo(0, 0)
    window.log = []

    let c = {
        width: 300,
        height: 200,
        hostStyle: '',
        panelStyle: '',
        n: 12,
        rows: 1,
        itemW: 80,
        itemH: 40,
        itemZ: null,
        core: false,
        viewHeightMax: undefined,
        tallChild: false,
        tallOverflow: 'auto',
        tallInner: 200,
        scrollLeft: 0,
        scrollTop: 0,
        noEcho: false,
        pageTall: false,
        direction: undefined,
        clipPadding: undefined,
        barAt: undefined,
        wheelToX: undefined,
        barColor: undefined,
        barColorHover: undefined,
        nestBarColor: undefined,
        nest: false,
        show: true,
        ...cfg,
    }

    let host = document.createElement('div')
    host.id = 'host'
    host.style.cssText = `width:${c.width}px; margin:20px; ${c.hostStyle}`
    let el = document.createElement('div')
    host.appendChild(el)
    document.body.appendChild(host)
    if (c.pageTall) {
        let filler = document.createElement('div')
        filler.style.height = '2000px'
        document.body.appendChild(filler)
    }

    window.vm = new Vue({
        el,
        components: { WPanelScrolly, WPanelScrollyCore },
        data: () => ({ ...c }),
        computed: {
            stylePanel() {
                return `${this.height > 0 ? `height:${this.height}px; ` : ''}${this.panelStyle}`
            },
            binds() {
                let base = { direction: this.direction, scrollLeft: this.scrollLeft, scrollTop: this.scrollTop, barColor: this.barColor, barColorHover: this.barColorHover }
                if (this.core) {
                    return this.viewHeightMax === undefined ? base : { ...base, viewHeightMax: this.viewHeightMax }
                }
                return { ...base, clipPadding: this.clipPadding, barAt: this.barAt, wheelToX: this.wheelToX }
            },
        },
        methods: {
            onTop(v) {
                window.log.push({ name: 'update:scrollTop', v })
                if (!this.noEcho) {
                    this.scrollTop = v
                }
            },
            onLeft(v) {
                window.log.push({ name: 'update:scrollLeft', v })
                if (!this.noEcho) {
                    this.scrollLeft = v
                }
            },
            onScroll(msg) {
                window.log.push({ name: 'scroll', v: msg.from, hasEv: msg.ev instanceof Event })
            },
            onInfor(msg) {
                window.log.push({ name: 'change-infor', v: { sli: msg.sli, sln: msg.sln, cw: msg.cw, cwe: msg.cwe, sti: msg.sti, stn: msg.stn } })
            },
        },
        template: `
            <component
                :is="core ? 'WPanelScrollyCore' : 'WPanelScrolly'"
                v-if="show"
                ref="panel"
                v-bind="binds"
                :style="stylePanel"
                @update:scrollTop="onTop"
                @update:scrollLeft="onLeft"
                @scroll="onScroll"
                @change-infor="onInfor"
            >
                <WPanelScrolly v-if="nest" id="nested" :barColor="nestBarColor" style="width:150px; height:60px;"><div style="height:200px;">nested</div></WPanelScrolly>
                <div v-for="r in rows" :key="r" style="white-space:nowrap; font-size:0;">
                    <div
                        v-for="i in n"
                        :key="i"
                        :id="'item-' + r + '-' + i"
                        :style="'display:inline-block; vertical-align:top; width:' + itemW + 'px; height:' + itemH + 'px; margin:0 6px; background:rgb(220,220,220); box-shadow:0 10px 0 0 rgb(255,0,0), 0 -6px 0 0 rgb(0,0,255); font-size:12px;' + (itemZ === null ? '' : ' position:relative; z-index:' + itemZ + ';')"
                    >
                        <div v-if="tallChild && r === 1 && i === 1" id="tall" :style="'height:40px; overflow-y:' + tallOverflow + ';'"><div :style="'height:' + tallInner + 'px;'">tall</div></div>
                        <template v-else>{{ r }}-{{ i }}</template>
                    </div>
                </div>
            </component>
        `,
    })

}


//以子組件取得, 不依賴元件內部之ref名稱, 使同一測試可打包修前版作紅燈對照; 直接掛載Core者即其本身
window.core = () => {
    let p = window.vm.$refs.panel
    return p.$refs.divShell ? p : p.$children.find((c) => c.$refs.divShell)
}


window.snap = () => {
    let core = window.core()
    let s = core.$refs.divShell
    let b = core.$refs.divBar
    let bx = core.$refs.divBarX
    let detect = core.$refs.divDetect
    let rect = (e) => {
        if (!e) {
            return null
        }
        let q = e.getBoundingClientRect()
        return { left: q.left, top: q.top, right: q.right, bottom: q.bottom, width: q.width, height: q.height }
    }
    return {
        nativeW: detect.offsetWidth - detect.clientWidth,
        nativeH: detect.offsetHeight - detect.clientHeight,
        sl: s.scrollLeft,
        st: s.scrollTop,
        sw: s.scrollWidth,
        cw: s.clientWidth,
        sh: s.scrollHeight,
        ch: s.clientHeight,
        barL: bx ? bx.scrollLeft : null,
        barSW: bx ? bx.scrollWidth : null,
        barCW: bx ? bx.clientWidth : null,
        barT: b ? b.scrollTop : null,
        barSH: b ? b.scrollHeight : null,
        barCH: b ? b.clientHeight : null,
        panel: rect(window.vm.$refs.panel ? window.vm.$refs.panel.$el : null),
        outer: rect(s.parentElement),
        shell: rect(s),
        content: rect(core.$refs.divContent),
        wrapY: rect(b ? b.parentElement : null),
        wrapX: rect(bx ? bx.parentElement : null),
        vmLeft: window.vm.scrollLeft,
        vmTop: window.vm.scrollTop,
        pageY: window.scrollY,
    }
}
