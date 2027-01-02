import Vue from 'vue'
import WDrawer from '@src/components/WDrawer.vue'


//e2e-entry-drawerAutoSwitch: e2e-drawerAutoSwitch.test.mjs之測試頁(@src為待測之src資料夾, 預設工作區之src), 以window.mountCase(cfg)掛載單一WDrawer情境
//  cfg.value: 初始v-model值, 預設true; cfg.afloat: 初始afloat值, 預設false; cfg.props: 傳給WDrawer之其餘屬性; 抽屜寬400, switchWidth為800, 皆可由cfg.props覆寫
//  cfg.bindAfloat: false時父層不回寫afloat(只記錄事件), 預設true; cfg.bindValue: false時父層不回寫value(只記錄事件), 預設true
//  cfg.rootStyle: WDrawer根元素之樣式, 預設寬高皆100%(容器寬為視窗寬, 高500)
//  cfg.layout: 'plain'(預設)、'nested'(置於另一WDrawer之內容區, 高取自外層slot之height, 首次渲染為0)、'keepalive'(置於keep-alive之分頁, 以vm.show切換啟用與停用)
//  容器: #frame(寬為視窗寬, 不由Vue管理, 測試可直接改其寬)內為#host(高500)
//  cfg.valueAtFirstSize: 父層於第一次resize事件內將v-model改為之值(模擬使用端第一次得知寬度即依之開關), undefined為不改
//  cfg.rawValue: 有此鍵時v-model之初始值直接取之(供給非布林值), 不依cfg.value
//  cfg.show: false時先隱藏(plain、nested為display:none, keepalive為尚未建立)
//  window.vm.exist: 改為false時以v-if移除WDrawer
//  window.vm: 根實例, vm.drawer、vm.afloat為父層之綁定值, vm.show、vm.props可於執行中改變
//  window.evs: WDrawer發出之input、update:afloat事件(依序), 'input:<值>'與'afloat:<值>'; window.sizes: 每次resize事件之內容; window.states: 根節點state屬性之全部經過值
//  window.evsBeforeMounted: 父層mounted時已收到之事件數; window.atOpened: 每次state成為opened當下, 抽屜本體自身進行中之transform過場數
//  #btnToggle: 置於內容區左上角之真按鈕, 點擊後父層將v-model反向; #btnClose: 置於抽屜內之真按鈕, 點擊後父層關閉抽屜


window.evs = []
window.sizes = []
window.states = []
window.evsBeforeMounted = null
window.atOpened = []
window.lastAct = performance.now() //最近一次有事件或狀態改變之時刻, 供判定已靜止
window.frames = []


let act = () => {
    window.lastAct = performance.now()
}


//tgt, 待測之WDrawer, 一律經$root取父層之值, 使其置於根實例或分頁元件內皆同
let tgt = (height) => `
    <WDrawer
        id="tgt"
        ref="tgt"
        v-if="$root.exist"
        :style="${height === null ? '$root.cfg.rootStyle || \'width:100%; height:100%;\'' : `'width:100%; height:' + ${height} + 'px;'`}"
        :value="$root.drawer"
        @input="$root.onInput"
        :afloat="$root.afloat"
        @update:afloat="$root.onAfloat"
        @resize="$root.onResize"
        v-bind="$root.useProps"
    >
        <template v-slot:content>
            <div id="content" style="height:100%; background:#dfe8f5;"><button id="btnToggle" style="width:60px; height:40px;" @click="$root.drawer=!$root.drawer">toggle</button></div>
        </template>
        <template v-slot:drawer>
            <div id="drawer" style="height:100%; background:#f5e6d3;"><button id="btnClose" style="width:60px; height:40px;" @click="$root.drawer=false">close</button></div>
        </template>
    </WDrawer>
`


let templates = {
    plain: `<div id="host" v-show="show" style="width:100%; height:500px;">${tgt(null)}</div>`,
    nested: `
        <div id="host" v-show="show" style="width:100%; height:500px;">
            <WDrawer :value="false" :mode="'from-right'" style="width:100%; height:100%;">
                <template v-slot:content="outer">${tgt('outer.height')}</template>
            </WDrawer>
        </div>
    `,
    keepalive: `
        <div id="host" style="width:100%; height:500px;">
            <keep-alive><component :is="show ? 'PageDrawer' : 'PageOther'"></component></keep-alive>
        </div>
    `,
}


let PageDrawer = {
    components: { WDrawer },
    template: `<div style="width:100%; height:100%;">${tgt(null)}</div>`,
}
let PageOther = {
    template: `<div>other</div>`,
}


window.mountCase = function(cfg) {
    let frame = document.createElement('div')
    frame.id = 'frame'
    frame.style.width = '100vw'
    let el = document.createElement('div')
    frame.appendChild(el)
    document.body.appendChild(frame)

    //states, 以舊值還原同一批內之全部經過值
    let push = (s) => {
        if (s !== null && s !== window.states[window.states.length - 1]) {
            window.states.push(s)
            act()
            if (s === 'opened') {
                window.atOpened.push(window.getDrawer().$refs.divDrawer.getAnimations({ subtree: false }).filter((a) => a.transitionProperty === 'transform').length)
            }
        }
    }
    let mo = new MutationObserver((list) => {
        for (let m of list) {
            if (m.type === 'attributes' && m.target.id === 'tgt') {
                push(m.oldValue)
            }
        }
        let e = document.querySelector('#tgt')
        push(e ? e.getAttribute('state') : null)
    })
    mo.observe(document, { attributes: true, attributeFilter: ['state'], attributeOldValue: true, subtree: true, childList: true })

    window.vm = new Vue({
        components: { WDrawer, PageDrawer, PageOther },
        data: {
            cfg,
            drawer: 'rawValue' in cfg ? cfg.rawValue : cfg.value !== false,
            exist: true,
            afloat: cfg.afloat === true,
            show: cfg.show !== false,
            props: cfg.props || {},
        },
        computed: {
            useProps: function() {
                return { drawerWidth: 400, switchWidth: 800, ...this.props }
            },
        },
        methods: {
            onInput: function(v) {
                window.evs.push(`input:${v}`)
                act()
                if (cfg.bindValue !== false) {
                    this.drawer = v
                }
            },
            onAfloat: function(v) {
                window.evs.push(`afloat:${v}`)
                act()
                if (cfg.bindAfloat !== false) {
                    this.afloat = v
                }
            },
            onResize: function(msg) {
                let wh = (s) => `${s.offsetWidth}x${s.offsetHeight}`
                window.sizes.push({
                    sold: wh(msg.sold),
                    snew: wh(msg.snew),
                    smode: `${msg.smode.width},${msg.smode.height}`,
                    from: msg.from,
                    win: `${msg.snew.windowWidth}x${msg.snew.windowHeight}`,
                })
                act()
                if (cfg.valueAtFirstSize !== undefined && window.sizes.length === 1) {
                    this.drawer = cfg.valueAtFirstSize
                }
            },
        },
        mounted: function() {
            window.evsBeforeMounted = window.evs.length
        },
        template: templates[cfg.layout || 'plain'],
    }).$mount(el)
}


//raceWidth, 重現「尺寸事件待送期間寬度又變, 其後改回所報之寬度」: 容器改為w1且偵測器已量得而事件待送時, 改回w0並送達該事件, 其後再改為w1
//  偵測器以setTimeout(f, 1)延後發出事件, 故暫代setTimeout扣住該事件, 於兩幀之間送達, 使先後固定而不靠時間差
//  back為'task'時於送達後之同一個同步區段內改為w1, 為'frame'時於下一幀之requestAnimationFrame內(晚於元件排定於該幀者, 早於該幀之尺寸偵測)才改; fn為改為w1之後同步執行之函數
//  回傳送達當下之容器寬與事件數
window.raceWidth = async function(w0, w1, back, fn = () => {}) {
    let frame = document.querySelector('#frame')
    let nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))
    let ori = window.setTimeout
    let held = []
    window.setTimeout = (f, ms, ...args) => ms === 1 ? held.push(f) : ori.call(window, f, ms, ...args)
    let n0 = window.sizes.length
    try {
        frame.style.width = `${w1}px`
        while (held.length === 0) {
            await nextFrame()
        }
        await new Promise((resolve) => ori.call(window, resolve, 0)) //該幀繪製之後
    }
    finally {
        window.setTimeout = ori
    }
    frame.style.width = `${w0}px`
    held.forEach((f) => f())
    let r = { width: frame.offsetWidth, sizes: window.sizes.slice(n0).map((s) => s.snew) }
    if (back === 'frame') {
        await nextFrame()
    }
    frame.style.width = `${w1}px`
    fn()
    return r
}


//raceZero, 重現「尺寸事件送達當下組件之高或寬暫為0, 於下一幀繪製前復原」: 容器改為w1且偵測器已量得而事件待送時, 使side(height或width)為0並送達該事件, 隨即復原
//  回傳送達期間之resize事件數
window.raceZero = async function(w1, side) {
    let frame = document.querySelector('#frame')
    let host = document.querySelector('#host')
    let nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))
    let ori = window.setTimeout
    let held = []
    window.setTimeout = (f, ms, ...args) => ms === 1 ? held.push(f) : ori.call(window, f, ms, ...args)
    try {
        frame.style.width = `${w1}px`
        while (held.length === 0) {
            await nextFrame()
        }
        await new Promise((resolve) => ori.call(window, resolve, 0)) //該幀繪製之後
    }
    finally {
        window.setTimeout = ori
    }
    let n0 = window.sizes.length
    let s0 = host.style[side]
    host.style[side] = '0px'
    held.forEach((f) => f())
    host.style[side] = s0
    return window.sizes.length - n0
}


//raceTwice, 重現「事件待送期間寬度來回改變兩次」: 同raceWidth之back為'task', 其後於元件再量之當下又暫為w0, 並於下一幀繪製前改回w1
//  元件於繪製後以setTimeout(f, 0)再量, 故暫代setTimeout扣住, 使先後固定而不靠時間差; 回傳扣住之再量次數
window.raceTwice = async function(w0, w1) {
    let frame = document.querySelector('#frame')
    let nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))
    let ori = window.setTimeout
    let held = []
    try {
        await window.raceWidth(w0, w1, 'task', () => {
            window.setTimeout = (f, ms, ...args) => ms === 0 ? held.push(f) : ori.call(window, f, ms, ...args)
        })
        while (held.length === 0) {
            await nextFrame()
        }
        await new Promise((resolve) => ori.call(window, resolve, 0)) //該幀繪製之後
    }
    finally {
        window.setTimeout = ori
    }
    frame.style.width = `${w0}px`
    held.forEach((f) => f())
    frame.style.width = `${w1}px`
    return held.length
}


//holdSize, 自此扣住尺寸偵測器延後發出之事件(其餘計時器照常), 使掛載階段停在第一次尺寸事件之前而可於其間以真滑鼠操作; window.held為已扣住者, window.releaseSize()送達並恢復
window.holdSize = function() {
    let ori = window.setTimeout
    window.held = []
    window.setTimeout = (f, ms, ...args) => ms === 1 && /\bpost\(/.test(String(f)) ? window.held.push(f) : ori.call(window, f, ms, ...args)
    window.releaseSize = () => {
        window.setTimeout = ori
        window.held.splice(0).forEach((f) => f())
    }
}


//getDrawer, 待測之WDrawer實例(只供讀取狀態與注入「訊號未到」之情形, 不用於操作)
window.getDrawer = function() {
    return document.querySelector('#tgt').__vue__
}


//geom, 使用者所見之版面: 內容區寬與左緣、抽屜左右緣、半透明層之不透明度(無該層為null)、抽屜有無投影、抽屜是否看得見
window.geom = function() {
    let r1 = document.querySelector('#content').getBoundingClientRect()
    let r2 = document.querySelector('#drawer').getBoundingClientRect()
    let layers = document.querySelector('#tgt').firstElementChild.children
    return {
        contentWidth: Math.round(r1.width),
        contentLeft: Math.round(r1.left),
        drawerLeft: Math.round(r2.left),
        drawerRight: Math.round(r2.right),
        overlay: layers.length === 3 ? Number(getComputedStyle(layers[1]).opacity) : null,
        shadow: getComputedStyle(window.getDrawer().$refs.divDrawer).boxShadow !== 'none',
        drawerSeen: document.querySelector('#drawer').checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && r2.height > 0 && r2.right > 0 && r2.left < window.innerWidth,
    }
}


//startFrames, 自此每個繪製幀取樣一次: requestAnimationFrame後以MessageChannel於該幀繪製後讀取; 只計內容區看得見(含不透明度)且高大於0之幀
window.startFrames = function() {
    window.frames = []
    let ch = new MessageChannel()
    ch.port1.onmessage = () => {
        let c = document.querySelector('#content')
        if (c && c.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && c.getBoundingClientRect().height > 0) {
            window.frames.push({ ...window.geom(), state: document.querySelector('#tgt').getAttribute('state') })
        }
    }
    let loop = () => {
        ch.port2.postMessage(1)
        requestAnimationFrame(loop)
    }
    requestAnimationFrame(loop)
}


//startLayers, 自此每個繪製幀記錄浮動時各層之相異值於window.layers: 抽屜本體有無投影、半透明層之不透明度、拖曳寬度分隔線之不透明度; 只計抽屜可見之幀
window.startLayers = function() {
    window.layers = new Set()
    let ch = new MessageChannel()
    ch.port1.onmessage = () => {
        let e = document.querySelector('#tgt')
        let refs = e && e.__vue__ ? e.__vue__.$refs : null
        if (refs && refs.divDrawer && window.geom().drawerRight > 0) {
            window.layers.add([getComputedStyle(refs.divDrawer).boxShadow !== 'none', window.geom().overlay, getComputedStyle(refs.divBar).opacity].join(','))
        }
    }
    let loop = () => {
        ch.port2.postMessage(1)
        requestAnimationFrame(loop)
    }
    requestAnimationFrame(loop)
}


//waitQuiet, 供waitForFunction: 狀態已落定且已ms毫秒無任何事件與狀態改變
window.isQuiet = function(ms) {
    let s = window.states[window.states.length - 1]
    return (s === 'opened' || s === 'hidden') && performance.now() - window.lastAct > ms
}
