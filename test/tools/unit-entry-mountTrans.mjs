import Vue from 'vue'
import WListHorizontal from '@src/components/WListHorizontal.vue'
import WPanelAvatar from '@src/components/WPanelAvatar.vue'
import WPanelBulge from '@src/components/WPanelBulge.vue'
import WTree from '@src/components/WTree.vue'


//unit-entry-mountTrans: 供unit-mountTrans.test.mjs打包, 在真瀏覽器掛載單一元件並自掛載前起於每個繪製幀取樣(@src為待測之src資料夾, 預設工作區之src)
//  window.mountCase({ name, props, hidden }): 掛載元件, hidden為true時外層先以display:none隱藏
//  window.vm: 根實例(props、hidden可改寫); window.comp(): 元件實例
//  window.rows: 各繪製幀之版面(JSON字串, 只計看得見之幀, 內容見snaps); window.runs: 定位所用元素之transitionrun, 形如「屬性」
//  window.rafOff: 為true時攔下requestAnimationFrame之回呼(取樣所用者除外), 改回false後補執行


Vue.config.productionTip = false
let comps = { WListHorizontal, WPanelAvatar, WPanelBulge, WTree }
let f = (x) => Math.round(x * 10) / 10

//raf, 取樣所用, 不受rafOff影響
let raf = window.requestAnimationFrame.bind(window)
window.rafOff = false
window.rafHeld = []
window.requestAnimationFrame = (fun) => {
    return raf((t) => {
        if (window.rafOff) {
            window.rafHeld.push(fun)
            return
        }
        fun(t)
    })
}
window.rafResume = () => {
    window.rafOff = false
    for (let fun of window.rafHeld.splice(0)) {
        window.requestAnimationFrame(fun)
    }
}

window.comp = () => window.vm.$refs.r
let top = (e, el) => f(e.getBoundingClientRect().top - el.getBoundingClientRect().top)
let arrowsOf = (el) => [...el.querySelectorAll('.WTreeIconToggleBtn > .cc > div')]

//placers, 各元件用以定位而有過場之元素
let placers = {
    WListHorizontal: (el) => [el.querySelector('[style*="border-bottom"][style*="left"]')],
    WPanelAvatar: (el) => [el.children[1], el.children[2].firstElementChild.firstElementChild],
    WPanelBulge: (el) => [el.children[1], el.querySelector('.slot-default').previousElementSibling],
    WTree: arrowsOf,
}

//snaps, 各元件之版面: 底線左緣與寬; 內容區與slot之上緣、標題左側所留寬、整體高; 內容區與slot之上緣、整體高; 看得見之節點文字與圖標角度
let snaps = {
    WListHorizontal: (el) => {
        let q = placers.WListHorizontal(el)[0].getBoundingClientRect()
        return [f(q.left - el.getBoundingClientRect().left), f(q.width)]
    },
    WPanelAvatar: (el) => [top(el.children[2], el), top(el.querySelector('.slot-default'), el), f(placers.WPanelAvatar(el)[1].getBoundingClientRect().width), f(el.getBoundingClientRect().height)],
    WPanelBulge: (el) => [top(el.children[1], el), top(el.querySelector('.slot-default'), el), f(el.getBoundingClientRect().height)],
    WTree: (el) => {
        let rs = arrowsOf(el).filter((e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true })).map((e) => {
            let m = new DOMMatrix(getComputedStyle(e).transform)
            return Math.round(Math.atan2(m.b, m.a) * 180 / Math.PI)
        })
        return rs.length > 0 ? [el.innerText.replace(/\s+/g, ' ').trim(), rs] : null
    },
}

window.rows = []
window.runs = []
window.addEventListener('transitionrun', (ev) => {
    let vo = window.comp()
    if (vo && placers[window.vm.name](vo.$el).includes(ev.target)) {
        window.runs.push(ev.propertyName)
    }
}, true)

//取樣, 於requestAnimationFrame排定巨任務, 使其於該幀繪製後執行
let ch = new MessageChannel()
ch.port1.onmessage = () => {
    let vo = window.vm && window.comp()
    if (!vo || !vo.$el || vo.$el.nodeType !== 1 || !vo.$el.checkVisibility()) { //無法渲染者之$el為註解節點
        return
    }
    let r = snaps[window.vm.name](vo.$el)
    if (r) {
        window.rows.push(JSON.stringify(r))
    }
}
let loop = () => {
    ch.port2.postMessage(1)
    raf(loop)
}
raf(loop)

window.mountCase = (cfg) => {
    let el = document.createElement('div')
    document.body.appendChild(el)
    window.vm = new Vue({
        data: { name: cfg.name, props: cfg.props, hidden: !!cfg.hidden },
        render: function(h) {
            return h('div', { style: { width: '600px', padding: '20px', display: this.hidden ? 'none' : 'block' } }, [
                h(comps[this.name], { ref: 'r', props: this.props, scopedSlots: this.name.startsWith('WPanel') ? { default: () => h('div', { class: 'slot-default', style: { height: '40px' } }, 'content') } : {} }),
            ])
        },
    }).$mount(el)
}

//arrows, 顯隱圖標按鈕; markArrows記錄目前之按鈕, sameArrows為目前之按鈕仍為所記者之數量
window.arrows = () => [...window.comp().$el.querySelectorAll('.WTreeIconToggleBtn')]
window.markArrows = () => {
    window.marked = window.arrows()
}
window.sameArrows = () => window.arrows().filter((e) => window.marked.includes(e)).length
