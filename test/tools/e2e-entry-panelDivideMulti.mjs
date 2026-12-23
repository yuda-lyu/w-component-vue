import Vue from 'vue'
import WPanelDivideMulti from '@src/components/WPanelDivideMulti.vue'
import WDialog from '@src/components/WDialog.vue'
import WConfirm from '@src/components/WConfirm.vue'
import WDrawer from '@src/components/WDrawer.vue'


//e2e-entry-panelDivideMulti: e2e-panelDivideMulti*.test.mjs之測試頁(@src為待測之src資料夾, 預設工作區之src), 以window.mountCase(cfg)掛載單一WPanelDivideMulti情境
//  cfg.style: 外框樣式; cfg.boxStyle: 組件樣式; cfg.props: 組件屬性; cfg.sync: true時rows、cols、ratiosX、ratiosY以.sync雙向同步, 否則只單向傳入
//  cfg.slots: 'pane'(預設, 每格為輸入框與內捲區)、'pane-1'(另指定第1格)、'nopane'(不給pane)、'toolbar'(工具列左右各一)、'icon'(自訂下拉顯示)、'nest'(第0格內另放一個1x2之同組件)、'auto'(1:1, 內容自撐高度)、'plain'(每格為純色塊)、'high'(每格內有高z-index之元素)、'iframe'(每格為iframe)、'tall'(每格內容高450px, 其下有輸入框.bot-格序)
//  cfg.over: 第0格內放全螢幕層, 可為'WDialog'、'WConfirm'、'WDrawer'(afloatByFix)、'fixed'(position:fixed之元素, 其z-index為cfg.overZ, 預設10), 以window.vm.open開關, 內容區為#overBody; 其他格為鋪滿該格之按鈕.nb, 點擊次數記於window.vm.nb
//  window.vm.p: 目前屬性; window.vm.evs: 依序收得之事件[名稱, 內容]; window.vm.show: false時以v-show隱藏組件
//  window.probe(): 使用者可觀察之幾何: 各格之slot值與內容框之位置尺寸、各分隔線(可視線)之位置尺寸, 皆相對於組件左上角
//  window.ls(): 目前掛於window之指標事件監聽數; window.nSlot: 'plain'之slot內容累計重算次數


//listeners, 記錄掛於window之指標事件監聽, 供判定銷毀後是否殘留
let listeners = []
let addOrg = window.addEventListener.bind(window)
let removeOrg = window.removeEventListener.bind(window)
window.addEventListener = (type, fn, opt) => {
    if (type.startsWith('pointer')) {
        listeners.push({ type, fn })
    }
    return addOrg(type, fn, opt)
}
window.removeEventListener = (type, fn, opt) => {
    let i = listeners.findIndex((v) => v.type === type && v.fn === fn)
    if (i >= 0) {
        listeners.splice(i, 1)
    }
    return removeOrg(type, fn, opt)
}
window.ls = () => listeners.length


//PaneCont, 格內容: 記錄建立次數, 供判定是否重建; 含輸入框與自身捲動之區域, 供判定狀態是否保留
let nCreate = 0
let PaneCont = {
    props: ['p'],
    data: function() {
        return { text: '' }
    },
    created: function() {
        nCreate += 1
    },
    template: `<div class="cont" :data-v="JSON.stringify([p.index, p.row, p.col, p.width, p.height])" style="width:100%; height:100%; overflow:hidden;"><input :class="'ipt ipt-'+p.index" v-model="text" style="width:40px;" /><div :class="'sc sc-'+p.index" style="height:30px; overflow:auto;"><div style="height:200px;">x</div></div></div>`,
}
window.getCreate = function() {
    return nCreate
}


window.nSlot = 0


window.mountCase = function(cfg) {
    window.ls0 = listeners.length //掛載前之監聽數(打包之模組於載入時已掛者)
    let el = document.createElement('div')
    document.body.appendChild(el)
    window.vm = new Vue({
        components: { WPanelDivideMulti, WDialog, WConfirm, WDrawer, PaneCont },
        data: {
            p: cfg.props,
            style: cfg.style || 'width:800px; height:400px;',
            boxStyle: cfg.boxStyle || 'width:100%; height:100%;',
            slots: cfg.slots || [],
            evs: [],
            tick: 0,
            show: true,
            over: cfg.over || '',
            overZ: cfg.overZ || 10,
            open: false,
            nb: 0,
            literal: cfg.literal === true, //true時比例以模板內之陣列字面值傳入, 父層每次重繪皆為新陣列
        },
        methods: {
            on: function(name, v) {
                this.evs.push([name, JSON.parse(JSON.stringify(v))])
                if (cfg.sync && name.startsWith('update:')) {
                    this.$set(this.p, name.slice(7), v)
                }
            },
            onResize: function(msg) {
                this.evs.push(['resize', { w: msg.snew.offsetWidth, h: msg.snew.offsetHeight, from: msg.from, isRoot: msg.ele === this.$refs.cmp.$el, sold: [msg.sold.offsetWidth, msg.sold.offsetHeight], smode: [msg.smode.width, msg.smode.height] }])
            },
            has: function(k) {
                return this.slots.includes(k)
            },
            cnt: function() {
                window.nSlot += 1
                return null
            },
        },
        template: `
            <div id="host" :style="style">
                <WPanelDivideMulti
                    ref="cmp"
                    id="cmp"
                    :style="boxStyle"
                    :data-tick="tick"
                    v-show="show"
                    v-bind="literal?{...p, ratiosX:[0.25], ratiosY:[[0.5], [0.5]]}:p"
                    @update:rows="(v)=>{on('update:rows', v)}"
                    @update:cols="(v)=>{on('update:cols', v)}"
                    @update:ratiosX="(v)=>{on('update:ratiosX', v)}"
                    @update:ratiosY="(v)=>{on('update:ratiosY', v)}"
                    @change-layout="(v)=>{on('change-layout', v)}"
                    @drag-end="(v)=>{on('drag-end', v)}"
                    @resize="onResize"
                >
                    <template v-slot:pane="p" v-if="!has('nopane')">
                        <div v-if="over" class="cont" :data-v="JSON.stringify([p.index, p.row, p.col, p.width, p.height])" style="width:100%; height:100%;">
                            <button v-if="p.index>0" class="nb" style="width:100%; height:100%;" @click="nb+=1">n</button>
                            <WDialog v-else-if="over==='WDialog'" :show.sync="open" title="dlg" :maxWidth="600"><template v-slot:content><div id="overBody" style="width:100%; height:200px;"></div></template></WDialog>
                            <WConfirm v-else-if="over==='WConfirm'" :show.sync="open" title="dlg"><template v-slot:content><div id="overBody" style="width:100%; height:200px;"></div></template></WConfirm>
                            <WDrawer v-else-if="over==='WDrawer'" v-model="open" mode="from-left" :drawerWidth="600" :afloat="true" :afloatByFix="true" style="width:100%; height:100%;"><template v-slot:drawer><div id="overBody" style="width:600px; height:100%;"></div></template><template v-slot:content><div></div></template></WDrawer>
                            <div v-else-if="open" id="overBody" :style="'position:fixed; left:0; top:0; width:100vw; height:100vh; background:rgba(0,0,0,0.3); z-index:'+overZ"></div>
                        </div>
                        <div v-else-if="has('auto')" style="height:77px;" class="cont" :data-v="JSON.stringify([p.index, p.row, p.col, p.width, p.height])">auto</div>
                        <div v-else-if="has('plain')" class="cont" :data-cnt="cnt()" :data-v="JSON.stringify([p.index, p.row, p.col, p.width, p.height])" :style="{width:'100%', height:'100%', background:['#eef','#fee','#efe','#ffe'][p.index%4]}"></div>
                        <div v-else-if="has('high')" class="cont" :data-v="JSON.stringify([p.index, p.row, p.col, p.width, p.height])" style="position:relative; z-index:9999; width:100%; height:100%; background:#def;"></div>
                        <div v-else-if="has('iframe')" class="cont" :data-v="JSON.stringify([p.index, p.row, p.col, p.width, p.height])" style="width:100%; height:100%;"><iframe style="border:0; width:100%; height:100%;" srcdoc="<body style='background:#fec;'>in</body>"></iframe></div>
                        <div v-else-if="has('tall')" class="cont" :data-v="JSON.stringify([p.index, p.row, p.col, p.width, p.height])" style="width:100%; height:100%;"><div style="height:450px;"></div><input :class="'bot-'+p.index" /></div>
                        <WPanelDivideMulti id="inner" v-else-if="has('nest') && p.index===0" style="width:100%; height:100%;" :rows="1" :cols="2" @update:ratiosX="(v)=>{on('inner', v)}"></WPanelDivideMulti>
                        <PaneCont :p="p" v-else></PaneCont>
                    </template>
                    <template v-slot:pane-1="p" v-if="has('pane-1')"><div id="only1">{{p.index}}:{{Math.round(p.width)}}x{{Math.round(p.height)}}@{{p.row}},{{p.col}}</div></template>
                    <template v-slot:toolbar-left="t" v-if="has('toolbar')"><button id="btnL" @click="t.setLayout(3, 4)">{{t.rows}}x{{t.cols}}</button></template>
                    <template v-slot:toolbar-right="t" v-if="has('toolbar')"><span id="txtR" style="margin-left:auto; white-space:nowrap;">right side text</span><button id="btnSame" @click="t.setLayout(t.rows, t.cols)">s</button></template>
                    <template v-slot:select-text="o" v-if="has('icon')"><b id="selText">{{o.rows}} by {{o.cols}}</b></template>
                    <template v-slot:select-item="o" v-if="has('icon')"><i class="selItem" :data-active="o.active">{{o.rows}} by {{o.cols}}</i></template>
                </WPanelDivideMulti>
            </div>
        `,
    }).$mount(el)
}


window.probe = function() {
    let o = document.querySelector('#cmp').getBoundingClientRect()
    let rd = (v) => Math.round(v * 1000) / 1000
    let rect = (e) => {
        let r = e.getBoundingClientRect()
        return [rd(r.left - o.left), rd(r.top - o.top), rd(r.width), rd(r.height)]
    }
    let panes = [...document.querySelectorAll('#cmp .cont')].map((e) => {
        return { v: JSON.parse(e.getAttribute('data-v')).map(rd), r: rect(e) }
    })
    panes.sort((a, b) => a.v[0] - b.v[0])
    //可視線: 其父為分隔條(絕對定位, 游標為調整大小, 或帶data-panel-bar)
    let lines = [...document.querySelectorAll('#cmp div')].filter((e) => {
        return e.hasAttribute('data-panel-bar') || ['col-resize', 'row-resize'].includes(e.style.cursor)
    }).map((e) => {
        let c = getComputedStyle(e)
        return { r: rect(e.firstElementChild), bar: rect(e), cursor: c.cursor, color: getComputedStyle(e.firstElementChild).backgroundColor }
    })
    lines.sort((a, b) => a.r[0] - b.r[0] || a.r[1] - b.r[1])
    return { panes, lines }
}
