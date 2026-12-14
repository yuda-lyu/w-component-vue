import Vue from 'vue'
import WPanelScrollyCore from '@src/components/WPanelScrollyCore.vue'


//e2e-entry-scrollyCoreOverlap: e2e-scrollyCoreOverlap.test.mjs之測試頁(@src為待測之src資料夾, 預設工作區之src), 以window.mountCase(cfg)掛載單一WPanelScrollyCore情境
//  cfg.initTop: 初始scrollTop(.sync)值; cfg.afterMount: 掛載後(父層mounted之$nextTick內)父層將scrollTop改為之值, undefined為不改; cfg.contentH: 內容高度(px), 預設1000
//  cfg.noEcho: 為true時父層收到update:scrollTop不回寫scrollTop(單向prop, 如未用.sync之使用端), 預設false(.sync回寫)
//  window.vm: 根實例, vm.scrollTop為父層之scrollTop值; window.emitted: 元件發出之update:scrollTop值(依序)
//  window.lastChangeAt: 最近一次畫面捲動或元件發出update:scrollTop之時刻(performance.now), 供測試以「一段時間無變動」判定已靜止
//  window.setTop(v): 由父層設定scrollTop; window.setTwoTicks(a, b): 由父層設定a, 待下一個$nextTick後再設定b(兩次更新分屬不同tick); window.setBar(v): 設定divBar之scrollTop(代替拖曳捲軸之效果, headless無原生捲軸)
//  window.hostCenter(): 面板中心座標(供真滑鼠滾輪); window.readView(): 以內容區相對面板頂端之位移讀得實際捲動量(使用者可觀察之畫面事實)
//  以下供閘控案使用(此時waitFun被替身取代, 見test/tools/e2e-stub-waitFun.mjs, 呼叫序號自0起):
//  window.prepareGates(list): 於掛載前為list內之呼叫序號各建一道閘門; window.gate(k, 'resolve'|'reject'): 放行或拒絕第k次呼叫; window.waitInfo(): 讀得替身之呼叫與放行紀錄
//  window.resizeCore(w): 改變元件根元素之寬度以觸發元件之尺寸偵測(resizePanel與resizeShell); window.resizeCounts(): 元件發出之resize事件累計(依from分panel與shell)
//  window.resized: 元件發出之resize事件之from值(依序), 其發出於該次尺寸偵測決定是否發出update:scrollTop之後
//  window.timeline: update:scrollTop與resize事件之合併時序('u:<值>'、's:<值>'、'r:<from>'); 's'為於捲動事件處理中發出者, 'u'為其餘(尺寸偵測、補發、外部改值之回寫等);
//                   尺寸偵測之處理函數於同一同步呼叫內先發出update:scrollTop(若不被遮蔽)再發出resize, 故某筆'r:*'之前一筆為'u:*'即表示該次尺寸偵測發出了update:scrollTop,
//                   而不緊接'r:*'之'u:*'即非由尺寸偵測所發出(補發), 供逐處理函數辨識是否被遮蔽與辨識補發


window.emitted = []
window.resized = []
window.timeline = []
window.lastChangeAt = 0

//是否正於捲動事件之處理中: 捕獲階段(先於目標之處理)設為true, 目標元素上較晚註冊之監聽(見mountCase)於元件之捲動處理之後設為false
let inScroll = false

//任何元素之捲動(捕獲階段, scroll事件不冒泡)皆記為變動
document.addEventListener('scroll', () => {
    inScroll = true
    window.lastChangeAt = performance.now()
}, true)

window.mountCase = function(cfg) {
    let el = document.createElement('div')
    document.body.appendChild(el)
    let contentH = cfg.contentH || 1000
    window.vm = new Vue({
        components: { WPanelScrollyCore },
        data: {
            scrollTop: cfg.initTop,
        },
        methods: {
            onScrollTop: function(v) {
                window.emitted.push(v)
                window.timeline.push(`${inScroll ? 's' : 'u'}:${v}`)
                window.lastChangeAt = performance.now()
                if (!cfg.noEcho) {
                    this.scrollTop = v
                }
            },
            onResize: function(msg) {
                window.resized.push(msg.from)
                window.timeline.push(`r:${msg.from}`)
                window.lastChangeAt = performance.now()
            },
        },
        mounted: function() {
            if (cfg.afterMount !== undefined) {
                this.$nextTick(() => {
                    this.scrollTop = cfg.afterMount
                })
            }
        },
        template: `
            <div id="host" style="width:300px; height:200px;">
                <WPanelScrollyCore ref="core" :scrollTop="scrollTop" @update:scrollTop="onScrollTop" @resize="onResize" style="width:300px; height:200px;">
                    <div id="tall" style="height:${contentH}px; background:linear-gradient(#fff,#888);">tall</div>
                </WPanelScrollyCore>
            </div>
        `,
    }).$mount(el)
    //於divShell與divBar上註冊(晚於元件之監聽, 同一目標依註冊序執行), 元件之捲動處理完成後結束「捲動事件處理中」
    let core = window.vm.$refs.core
    let endScroll = () => {
        inScroll = false
    }
    core.$refs.divShell.addEventListener('scroll', endScroll)
    core.$refs.divBar.addEventListener('scroll', endScroll)
    window.lastChangeAt = performance.now()
}

window.setTop = function(v) {
    window.vm.scrollTop = v
    window.lastChangeAt = performance.now()
}

window.setTwoTicks = async function(a, b) {
    window.vm.scrollTop = a
    await window.vm.$nextTick()
    window.vm.scrollTop = b
    window.lastChangeAt = performance.now()
}

window.setBar = function(v) {
    window.vm.$refs.core.$refs.divBar.scrollTop = v
    window.lastChangeAt = performance.now()
}

window.prepareGates = function(list) {
    window.__waitGates__ = {}
    list.forEach((k) => {
        let g = {}
        g.promise = new Promise((resolve, reject) => {
            g.resolve = resolve
            g.reject = reject
        })
        g.promise.catch(() => {}) //拒絕早於替身等候時不致成為未處理之拒絕
        window.__waitGates__[k] = g
    })
}

window.gate = function(k, mode) {
    let g = window.__waitGates__[k]
    if (mode === 'reject') {
        g.reject(new Error('gate rejected'))
    }
    else {
        g.resolve()
    }
}

window.waitInfo = function() {
    return {
        calls: window.__waitCalls__ || 0,
        done: (window.__waitDone__ || []).slice(),
        failed: (window.__waitFailed__ || []).slice(),
    }
}

window.resizeCore = function(w) {
    window.vm.$refs.core.$el.style.width = `${w}px`
    window.lastChangeAt = performance.now()
}

window.readTimeline = function() {
    return window.timeline.slice()
}

window.resizeCounts = function() {
    return {
        panel: window.resized.filter((v) => v === 'panel').length,
        shell: window.resized.filter((v) => v === 'shell').length,
    }
}

window.hostCenter = function() {
    let r = document.querySelector('#host').getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
}

window.readView = function() {
    let host = document.querySelector('#host').getBoundingClientRect()
    let tall = document.querySelector('#tall').getBoundingClientRect()
    return {
        offset: Math.round(host.top - tall.top), //內容區相對面板頂端之位移, 即實際捲動量
        vmTop: window.vm.scrollTop,
        emitted: window.emitted.slice(),
        timeline: window.timeline.slice(),
    }
}
