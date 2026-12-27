import Vue from 'vue'
import WImageCascading from '@src/components/WImageCascading.vue'
import WGroupChipCheck from '@src/components/WGroupChipCheck.vue'
import WTextSelect from '@src/components/WTextSelect.vue'
import WTextSuggest from '@src/components/WTextSuggest.vue'


//e2e-entry-resizeRace: e2e-resizeRace.test.mjs之測試頁(@src為待測之src資料夾), 以window.mountCase(key, v)掛載單一元件
//  key: 'imageCascading'、'groupChipScroll'(容器寬為v)、'groupChipRow'(容器寬固定, 各項目文字重複v次)、'textSelect'、'textSuggest'(元件高為v)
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
}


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
