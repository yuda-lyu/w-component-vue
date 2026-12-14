import Vue from 'vue'
import WTree from '@src/components/WTree.vue'
import WJsonView from '@src/components/WJsonView.vue'


//e2e-entry-treeDataOverlap: e2e-treeDataOverlap.test.mjs之測試頁(@src為待測之src資料夾, 預設工作區之src), 以window.mountCase(cfg)掛載單一WTree或WJsonView情境
//  cfg.comp: 'tree'或'json'; cfg.first: 初始data之種類; cfg.afterMount: 掛載後(父層mounted之$nextTick內)父層將data改為之種類, undefined為不改; 種類為'big'(大量節點, 轉換較久)或'small'(單一節點, 轉換很快)
//  window.setKind(kind): 由父層將data改為指定種類
//  window.installWkCounter(): 計數Web Worker之建立與其回傳之第一個message, 須於mountCase之前呼叫; window.wk為{ created(建立數), answered(已回傳第一個結果之數), lastAt(最近一次建立或訊息之時刻), events(時序紀錄,供除錯) }, 供測試以「每個Worker皆已回傳且一段時間無新動靜」判定資料處理已靜止
//  window.readText(): 面板目前顯示之文字(使用者可觀察之畫面事實)


window.wk = { created: 0, answered: 0, lastAt: 0, events: [] }
window.installWkCounter = function() {
    let W = window.Worker
    let t0 = performance.now()
    window.Worker = class extends W {
        constructor(...args) {
            super(...args)
            let id = window.wk.created++
            let first = true
            window.wk.lastAt = performance.now()
            window.wk.events.push(`${Math.round(performance.now() - t0)} new#${id}`)
            this.addEventListener('message', () => {
                window.wk.lastAt = performance.now()
                window.wk.events.push(`${Math.round(performance.now() - t0)} msg#${id}`)
                if (first) {
                    first = false
                    window.wk.answered++
                }
            })
        }

        postMessage(...args) {
            window.wk.lastAt = performance.now()
            window.wk.events.push(`${Math.round(performance.now() - t0)} post#${window.wk.created - 1}`)
            return super.postMessage(...args)
        }
    }
}

//大量資料之筆數, 使其經Worker轉換之時間明顯長於單一節點之資料
let N = 1500

let build = (comp, kind) => {
    if (comp === 'tree') {
        if (kind === 'small') {
            return [{ id: 'only', text: 'only' }]
        }
        let ds = []
        for (let i = 0; i < N; i++) {
            ds.push({ id: `n${i}`, text: `n${i}`, children: [{ id: `n${i}a`, text: `a${i}` }, { id: `n${i}b`, text: `b${i}` }] })
        }
        return ds
    }
    if (kind === 'small') {
        return { only: 1 }
    }
    let d = {}
    for (let i = 0; i < N; i++) {
        d[`k${i}`] = { a: i, b: [i, i + 1, { c: `x${i}` }] }
    }
    return d
}

let templates = {
    tree: `
        <div id="host" style="width:400px; height:300px;">
            <WTree :data="data" :viewHeightMax="300"></WTree>
        </div>
    `,
    json: `
        <div id="host" style="width:400px; height:300px;">
            <WJsonView :data="data" :viewHeightMax="300"></WJsonView>
        </div>
    `,
}

window.mountCase = function(cfg) {
    let el = document.createElement('div')
    document.body.appendChild(el)
    let comp = cfg.comp
    window.vm = new Vue({
        components: { WTree, WJsonView },
        data: {
            data: build(comp, cfg.first),
        },
        mounted: function() {
            if (cfg.afterMount !== undefined) {
                this.$nextTick(() => {
                    this.data = build(comp, cfg.afterMount)
                })
            }
        },
        template: templates[comp],
    }).$mount(el)
}

window.setKind = function(comp, kind) {
    window.vm.data = build(comp, kind)
}

window.readText = function() {
    return document.querySelector('#host').innerText
}

//getHost, 受測元件(tree為WTree本身, json為WJsonView本身, 其內之WTree為$refs.wt)
let getHost = () => window.vm.$children[0]

//refKey, 各元件setData對面板元件之寫入對象: WTree寫入其內之wdl(setRows), WJsonView寫入其內之wt(setData)
let refKey = (comp) => comp === 'tree' ? 'wdl' : 'wt'

//sizeOf, 物件圖內之物件數(粗略比較資料量之大小, 不依賴資料之結構)
let sizeOf = (v) => {
    let seen = new Set()
    let walk = (x) => {
        if (x === null || typeof x !== 'object' || seen.has(x)) {
            return
        }
        seen.add(x)
        Object.keys(x).forEach((k) => walk(x[k]))
    }
    walk(v)
    return seen.size
}

//window.readRowsCount(comp): 元件內部目前保存之rows筆數(getRows), WJsonView讀其內WTree者
window.readRowsCount = function(comp) {
    let host = getHost()
    let t = comp === 'tree' ? host : host.$refs.wt
    let rows = t.getRows()
    return Array.isArray(rows) ? rows.length : -1
}

//window.spy: installSpy之記錄, calls為對面板各次寫入之資料量(sizeOf), follow為寫入完成後之後續處理(WTree為defaultToggleItems, WJsonView為getLineNumberWidth)之呼叫次數
window.spy = { calls: [], follow: 0 }

//window.installSpy(comp, opt): 包裝對面板之寫入與其後續處理以計次; opt.triggerOnFirstWrite為資料種類時, 於第一次寫入(較早之設定)進行當下同步把data改為該種類(使較晚之設定確定發生於較早者寫入期間)
window.installSpy = function(comp, opt = {}) {
    let host = getHost()
    window.spy = { calls: [], follow: 0 }
    let target = host.$refs[refKey(comp)]
    let write = comp === 'tree' ? 'setRows' : 'setData'
    let writeOrg = target[write]
    target[write] = function(arg) {
        window.spy.calls.push(sizeOf(arg))
        let r = writeOrg.apply(this, arguments)
        if (opt.triggerOnFirstWrite !== undefined && window.spy.calls.length === 1) {
            window.setKind(comp, opt.triggerOnFirstWrite)
        }
        return r
    }
    let follow = comp === 'tree' ? 'defaultToggleItems' : 'getLineNumberWidth'
    let followOrg = host[follow]
    host[follow] = function() {
        window.spy.follow++
        return followOrg.apply(this, arguments)
    }
}

//window.holdPanel(comp)與window.releasePanel(comp): 暫時拿掉元件之面板元件參照($refs.wdl或$refs.wt), 使setData於等待面板元件(waitFun)處持續輪詢; release放回後各等待者才繼續
window.holdPanel = function(comp) {
    let host = getHost()
    let key = refKey(comp)
    window.heldPanel = host.$refs[key]
    delete host.$refs[key]
}
window.releasePanel = function(comp) {
    let host = getHost()
    host.$refs[refKey(comp)] = window.heldPanel
}

//window.startLockRec與window.getLockRec: 每個畫面更新時記錄WJsonView之lockFromSetData、Worker計數(建立數, 已回傳數)與對其內WTree之寫入次數(須先installSpy)
window.lockRec = []
window.startLockRec = function() {
    let host = getHost()
    window.lockRec = []
    let loop = () => {
        window.lockRec.push({ lock: host.lockFromSetData, created: window.wk.created, answered: window.wk.answered, writes: window.spy.calls.length })
        requestAnimationFrame(loop)
    }
    requestAnimationFrame(loop)
}
window.getLockRec = function() {
    return window.lockRec
}
