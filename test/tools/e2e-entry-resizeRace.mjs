import Vue from 'vue'
import WImageCascading from '@src/components/WImageCascading.vue'
import WGroupChipCheck from '@src/components/WGroupChipCheck.vue'
import WTextSelect from '@src/components/WTextSelect.vue'
import WTextSuggest from '@src/components/WTextSuggest.vue'
import WBadge from '@src/components/WBadge.vue'
import WColorSelect from '@src/components/WColorSelect.vue'
import WDialog from '@src/components/WDialog.vue'
import WListExpand from '@src/components/WListExpand.vue'
import WListExpandItem from '@src/components/WListExpandItem.vue'
import WListHorizontal from '@src/components/WListHorizontal.vue'
import WListVertical from '@src/components/WListVertical.vue'
import WPanelScale from '@src/components/WPanelScale.vue'
import WPanelScrollyCore from '@src/components/WPanelScrollyCore.vue'
import WTextareaCore from '@src/components/WTextareaCore.vue'
import WSlider from '@src/components/WSlider.vue'
import WTooltip from '@src/components/WTooltip.vue'


//e2e-entry-resizeRace: e2e-resizeRace.test.mjs之測試頁(@src為待測之src資料夾), 以window.mountCase(key, v)掛載單一元件
//  key: 見cases; side為被改變之尺寸: 'width'為容器寬, 'height'為元件高, 'text'為各項目文字重複v次(容器寬固定),
//    'data'為資料v之值, 'css'為slot內.probe之樣式(經樣式表改變而無DOM變動, 同圖片或字型載入、媒體查詢所致者)
//  window.setSize(v): 改變該尺寸, 須等繪製者(改項目文字)回傳promise; window.settled(): 等偵測器量得並送達; window.race(v0, v1, back): 重現「事件待送期間尺寸又變, 其後改回所報之尺寸」
//  window.read(): 由畫面讀出依尺寸而定之結果(卡片寬、按鈕列為捲軸讓出之厚度、彈窗與元件之間距)


window.renderErrors = []
Vue.config.errorHandler = (err) => {
    window.renderErrors.push(String(err && err.message))
}


//svg, 以data網址提供圖片, 不發出請求
let svg = (h) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="${h}"><rect width="400" height="${h}" fill="#7a9"/></svg>`)}`
let items = ['alpha', 'bravo', 'charlie', 'delta', 'echo', 'foxtrot', 'golf', 'hotel']


let cases = {
    imageCascading: {
        side: 'width',
        components: { WImageCascading },
        data: { images: [200, 120, 160, 240].map((h) => svg(h)) },
        template: `<WImageCascading :images="images" :colNum="2"></WImageCascading>`,
        read: () => {
            let ele = document.querySelector('.WImageCascadingCard')
            return ele ? ele.offsetWidth : 0
        },
    },
    groupChipScroll: {
        side: 'width',
        components: { WGroupChipCheck },
        data: { items },
        template: `<WGroupChipCheck :items="items" :selects="[]" :scrollable="true"></WGroupChipCheck>`,
        read: () => {
            let ele = document.querySelector('.WGroupChipScroll')
            return Math.round(ele.parentNode.getBoundingClientRect().height)
        },
    },
    groupChipRow: {
        side: 'text',
        components: { WGroupChipCheck },
        data: { items },
        template: `<WGroupChipCheck :items="items" :selects="[]" :scrollable="true"></WGroupChipCheck>`,
        read: () => cases.groupChipScroll.read(),
    },
    textSelect: {
        side: 'height',
        components: { WTextSelect },
        data: { items },
        template: `<WTextSelect :items="items" value="alpha"></WTextSelect>`,
        read: () => window.gap(),
    },
    textSuggest: {
        side: 'height',
        components: { WTextSuggest },
        data: { items },
        template: `<WTextSuggest :items="items" value=""></WTextSuggest>`,
        read: () => window.gap(),
    },
    badge: { //徽章文字長 → 為徽章預留之寬
        side: 'data',
        components: { WBadge },
        data: { v: '' },
        template: `<WBadge :text="v"><div style="width:60px; height:30px;"></div></WBadge>`,
        read: () => round(window.vm.$el.offsetWidth),
    },
    colorSelect: { //彈窗內容高 → 放不下時之限高與捲動
        side: 'data',
        components: { WColorSelect },
        data: { v: 0 },
        template: `<WColorSelect value="#f26" :size="v"></WColorSelect>`,
        read: () => round(rect('.WPopperFix').height),
    },
    dialogHead: { //頁首右側插槽寬 → 標題之可用寬, 讀最右側按鈕超出彈窗之寬與插槽寬. 彈窗寬由內容撐至上限, 不隨頁首改變
        side: 'css',
        prop: 'width',
        components: { WDialog },
        data: {},
        template: `<WDialog :show="true" :maxWidth="600" :title="'title '.repeat(40)"><template v-slot:header-right><div class="probe" style="height:10px;"></div></template><template v-slot:content><div style="width:600px; height:50px;"></div></template></WDialog>`,
        read: () => {
            let p = document.querySelector('[state="opened"] .WDialogPanel')
            let bs = p ? [...p.querySelectorAll('[role="button"], button')] : []
            return bs.length > 0 ? `${round(Math.max(...bs.map((b) => b.getBoundingClientRect().right)) - p.getBoundingClientRect().right)}|${round(rect('.probe').width)}` : null
        },
    },
    dialogFooter: { //頁尾高 → 內容區最大高, 讀頁尾超出彈窗之高與頁尾高. 彈窗高於v0時未達上限, 於v1時達上限
        side: 'css',
        prop: 'height',
        components: { WDialog },
        data: {},
        template: `<WDialog :show="true" :maxWidth="600" title="t"><template v-slot:content><div style="height:500px;"></div></template><template v-slot:footer><div class="probe"></div></template></WDialog>`,
        read: () => {
            let p = document.querySelector('[state="opened"] .WDialogPanel')
            return p ? `${round(rect('.probe').bottom - p.getBoundingClientRect().bottom)}|${round(rect('.probe').height)}` : null
        },
    },
    listExpand: { //頁首高(隨清單寬換行) → 清單區高
        side: 'width',
        components: { WListExpand },
        data: { items },
        template: `<WListExpand style="height:300px;" :items="items"><template v-slot:header><div class="header">{{'header '.repeat(30)}}</div></template></WListExpand>`,
        read: () => round(rect('.header', 2).height + listOf('.header').offsetHeight),
    },
    listVertical: {
        side: 'width',
        components: { WListVertical },
        data: { items },
        template: `<WListVertical style="height:300px;" :items="items"><template v-slot:header><div class="header">{{'header '.repeat(30)}}</div></template></WListVertical>`,
        read: () => round(rect('.header', 2).height + listOf('.header').offsetHeight),
    },
    listExpandItem: { //展開內容高 → 展開區高
        side: 'css',
        prop: 'height',
        components: { WListExpandItem },
        data: {},
        template: `<WListExpandItem text="t" :active="true"><template v-slot:content><div class="probe"></div></template></WListExpandItem>`,
        read: () => round(rect('.ct').height),
    },
    listHorizontal: { //項目字型(同時改變高與寬) → 底線寬
        side: 'css',
        prop: 'font-size',
        components: { WListHorizontal },
        data: { items },
        template: `<WListHorizontal :items="items" itemActive="alpha"><template v-slot:item-content="props"><div class="probe">{{props.item}}</div></template></WListHorizontal>`,
        read: () => round(window.vm.$el.firstElementChild.firstElementChild.offsetWidth),
    },
    panelScale: { //內容寬 → 外框寬
        side: 'css',
        prop: 'width',
        components: { WPanelScale },
        data: {},
        template: `<WPanelScale :scale="0.5"><div class="probe" style="height:40px;"></div></WPanelScale>`,
        read: () => round(window.vm.$el.offsetWidth),
    },
    scrollyContent: { //內容高 → 面板高
        side: 'css',
        prop: 'height',
        components: { WPanelScrollyCore },
        data: {},
        template: `<WPanelScrollyCore :viewHeightMax="250"><div class="probe"></div></WPanelScrollyCore>`,
        read: () => round(window.vm.$el.offsetHeight),
    },
    scrollyBar: { //內容高(皆逾可視高) → 捲軸之可捲長
        side: 'css',
        prop: 'height',
        components: { WPanelScrollyCore },
        data: {},
        template: `<WPanelScrollyCore ref="w" :viewHeightMax="100"><div class="probe"></div></WPanelScrollyCore>`,
        read: () => {
            let ele = window.vm.$refs.w.$refs.divBar
            return round(ele.scrollHeight)
        },
    },
    scrollyBarX: { //面板寬(內容寬固定) → 水平捲軸之可捲長, 讀其與可視寬之差(即最大可捲量)及內容者
        side: 'width',
        components: { WPanelScrollyCore },
        data: {},
        template: `<WPanelScrollyCore ref="w" direction="x"><div style="width:1000px; height:50px;"></div></WPanelScrollyCore>`,
        read: () => {
            let { divBarX, divShell } = window.vm.$refs.w.$refs
            return `${divBarX.scrollWidth - divBarX.clientWidth}|${divShell.scrollWidth - divShell.clientWidth}`
        },
    },
    textarea: { //寬 → 自動高
        side: 'width',
        components: { WTextareaCore },
        data: {},
        template: `<WTextareaCore :value="'word '.repeat(60)"></WTextareaCore>`,
        read: () => round(rect('textarea').height),
    },
    slider: { //提示字型 → 提示位置
        side: 'data',
        components: { WSlider },
        data: { v: '' },
        template: `<div style="padding-top:200px;"><WSlider :value="50" :tooltipTextFontSize="v"></WSlider></div>`,
        read: () => place('.WPopperFix', '.ts'),
    },
    tooltip: { //彈窗內容寬 → 彈窗位置
        side: 'css',
        prop: 'width',
        components: { WTooltip },
        data: {},
        template: `<div style="margin-left:300px; width:60px;"><WTooltip mode="popup" :isolated="true"><template v-slot:trigger><div class="trigger" style="width:60px; height:20px;">t</div></template><template v-slot:content><div class="probe" style="height:20px;"></div></template></WTooltip></div>`,
        read: () => place('.WPopperFix[state="opened"]', '.trigger'),
    },
}


//round(取至0.1), rect(元素之範圍), listOf(頁首插槽內元素所屬區之下一區, 即清單區), place(浮層與基準之中心水平差、浮層底至基準頂之距, 未顯示時為null)
let round = (v) => Math.round(v * 10) / 10
let rect = (sel) => document.querySelector(sel).getBoundingClientRect()
let listOf = (sel) => document.querySelector(sel).parentNode.nextElementSibling
let place = (sel, base) => {
    let p = document.querySelector(sel)
    if (!p || p.offsetWidth === 0) {
        return null
    }
    let a = p.getBoundingClientRect()
    let b = rect(base)
    return `${Math.round((a.left + a.right - b.left - b.right) / 2)}|${Math.round(b.top - a.bottom)}`
}


//probe, slot內.probe之樣式, 以樣式表改變使元件之DOM變動偵測不觸發
let sheet = document.createElement('style')
sheet.textContent = '.probe { }'
document.head.appendChild(sheet)
let probe = sheet.sheet.cssRules[0].style


let cur = null
let ele = null


//gap, 彈窗與元件下緣之間距px, 未顯示時為null
window.gap = () => {
    let p = document.querySelector('.WPopperFix[state="opened"]')
    return p ? Math.round((p.getBoundingClientRect().top - ele.getBoundingClientRect().bottom) * 10) / 10 : null
}


window.read = () => cur.read()


window.setSize = (v) => {
    if (cur.side === 'text') {
        window.vm.items = items.map((t) => t.repeat(v))
        return window.vm.$nextTick()
    }
    if (cur.side === 'data') {
        window.vm.v = v
        return window.vm.$nextTick()
    }
    if (cur.side === 'css') {
        probe.setProperty(cur.prop, `${v}px`)
        return
    }
    ele.style[cur.side] = `${v}px`
}


window.mountCase = (key, v) => {
    cur = cases[key]
    let frame = document.createElement('div')
    frame.id = 'frame'
    frame.style.width = '300px'
    let el = document.createElement('div')
    frame.appendChild(el)
    document.body.appendChild(frame)
    window.vm = new Vue({
        components: cur.components,
        data: () => ({ ...cur.data }),
        template: cur.template,
    })
    if (cur.side === 'text') {
        frame.style.width = '900px'
    }
    if (cur.side === 'data' || cur.side === 'css') {
        frame.style.width = '800px'
    }
    ele = cur.side === 'height' ? null : frame
    if (ele) {
        window.setSize(v)
        window.vm.$mount(el)
        return
    }
    window.vm.$mount(el)
    ele = window.vm.$el
    window.setSize(v)
}


let ori = window.setTimeout.bind(window)
let nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))
let nextTask = (ms = 0) => new Promise((resolve) => ori(resolve, ms))


//settled, 偵測器於一幀內量得並以setTimeout(f, 1)送達, 故等兩幀後再等一個較晚到期之計時器
window.settled = async () => {
    await nextFrame()
    await nextFrame()
    await nextTask(20)
}


//race, 尺寸改為v1且偵測器已量得而事件待送時, 改回v0並送達該事件, 其後再改為v1
//  偵測器以setTimeout(f, 1)延後發出, 故暫代setTimeout扣住, 於兩幀之間送達, 使先後固定而不靠時間差
//  back為'task'時於送達後之同一個同步區段內改為v1, 為'frame'時於下一幀之尺寸偵測之前才改; 回傳扣住之事件數
window.race = async (v0, v1, back) => {
    let held = []
    let pre = window.setTimeout
    window.setTimeout = (f, ms, ...args) => ms === 1 ? held.push(f) : pre.call(window, f, ms, ...args)
    try {
        window.setSize(v1)
        while (held.length === 0) {
            await nextFrame()
        }
        await nextTask() //該幀繪製之後
    }
    finally {
        window.setTimeout = pre
    }
    let pm = window.setSize(v0)
    if (pm) {
        await pm
    }
    held.forEach((f) => f())
    if (back === 'frame') {
        await nextFrame()
    }
    window.setSize(v1)
    return held.length
}
