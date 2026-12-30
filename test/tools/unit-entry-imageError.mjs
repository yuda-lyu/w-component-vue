import Vue from 'vue'
import WImageLazy from '@src/components/WImageLazy.vue'
import WImageCascading from '@src/components/WImageCascading.vue'
import WImageViewer from '@src/components/WImageViewer.vue'
import WSegmentsVertical from '@src/components/WSegmentsVertical.vue'


//unit-entry-imageError: unit-imageError.test.mjs之測試頁(@src為待測之src資料夾), 以window.mountCase(cfg)掛載單一元件
//  cfg: { comp, props, width, listen, mod, slot, urlByItem, act, actAt }
//    comp: 'WImageLazy'、'WImageCascading'、'WImageViewer'或'WSegmentsVertical'; props原樣傳入; width為外框寬度px
//    listen: 父層是否監聽error; mod: 以模板之@error.<mod>監聽(如'once'、'capture'、'once.passive'), 此時不看listen
//    slot: 父層是否給slot[error], 其內容為slot props之JSON
//    urlByItem: WSegmentsVertical之funSegmentBackgroundImage取各項之url, 無url之項拋錯
//    act: 父層於第actAt次(1起算, 預設1)error之處理函數內所做之事: { remove: true }以v-if移除, { destroy: true }直接銷毀, { props }改寫屬性
//  window.setProps(o)改寫屬性; window.remove()以v-if移除元件; window.destroy()直接銷毀元件
//  window.errors: 父層收到之error事件; window.clicks: 父層收到之click事件
//  window.outs: 主控台之全部輸出(各引數展開為文字), 不含瀏覽器自身對404之訊息
//  window.timers(): 尚未觸發亦未清除之計時(ms); window.renderErrors: Vue繪製與處理函數之錯誤
//  window.watchNative(): 於目前全部img另掛原生監聽, 其後之load與error依序記入window.natives, 供證明原生事件確已發生
//  window.stateLazy(): WImageLazy之畫面; window.cards(): WImageCascading顯示之圖片網址; window.hiddens(): 供量測之隱藏容器數


Vue.config.productionTip = false
Vue.config.devtools = false //不於主控台提示安裝開發工具
window.renderErrors = []
Vue.config.errorHandler = (err) => {
    window.renderErrors.push(String(err && err.message))
}


//outs, 錯誤物件取訊息與堆疊, 其他物件逐鍵展開一層, 使網址藏於物件內者亦看得到
let toText = (v) => {
    if (v instanceof Error) {
        return `${v.message} ${v.stack}`
    }
    if (v !== null && typeof v === 'object') {
        return Object.keys(v).map((k) => `${k}=${String(v[k])}`).join(' ')
    }
    return String(v)
}
window.outs = []
for (let type of ['log', 'info', 'warn', 'error', 'debug']) {
    console[type] = (...args) => {
        window.outs.push([type, ...args.map(toText)])
    }
}


//timers, 包裝計時器以得知尚未觸發者; 假時鐘已於載入本檔之前安裝, 故包裝在其外
let timers = new Map()
let setTimer = window.setTimeout
let clearTimer = window.clearTimeout
window.setTimeout = (f, ms, ...args) => {
    let id = setTimer(() => {
        timers.delete(id)
        f(...args)
    }, ms)
    timers.set(id, ms)
    return id
}
window.clearTimeout = (id) => {
    timers.delete(id)
    clearTimer(id)
}
window.timers = () => [...timers.values()]


window.errors = []
window.clicks = []
window.natives = []


window.mountCase = (cfg) => {
    let el = document.createElement('div')
    document.body.appendChild(el)
    window.vm = new Vue({
        components: { WImageLazy, WImageCascading, WImageViewer, WSegmentsVertical },
        data: {
            comp: cfg.comp,
            props: cfg.props,
            width: cfg.width || 415,
            slot: cfg.slot === true,
            show: true,
        },
        computed: {
            useProps: function() {
                if (cfg.urlByItem !== true) {
                    return this.props
                }
                return {
                    ...this.props,
                    funSegmentBackgroundImage: (item) => {
                        if (item.url === undefined) {
                            throw new Error('no url')
                        }
                        return item.url
                    },
                }
            },
            listeners: function() {
                let r = { click: this.onClick }
                if (cfg.listen === true) {
                    r.error = this.onError
                }
                return r
            },
        },
        methods: {
            onClick: function(msg) {
                window.clicks.push({ ...msg, ele: msg.ele && msg.ele.tagName })
            },
            onError: function(...args) {
                let [err, info] = args
                window.errors.push({ n: args.length, isError: err instanceof Error, message: String(err && err.message), info })
                if (cfg.act && window.errors.length === (cfg.actAt || 1)) {
                    if (cfg.act.remove) {
                        window.remove()
                    }
                    if (cfg.act.destroy) {
                        window.destroy()
                    }
                    if (cfg.act.props) {
                        window.setProps(cfg.act.props)
                    }
                }
            },
        },
        template: `
            <div :style="{ width: width + 'px' }">
                <component :is="comp" v-if="show" ref="cmp" v-bind="useProps" v-on="listeners" ${cfg.mod ? `@error.${cfg.mod}="onError"` : ''}>
                    <template v-slot:error="p" v-if="slot">{{ JSON.stringify(p) }}</template>
                </component>
            </div>
        `,
    }).$mount(el)
}


window.setProps = (o) => {
    window.vm.props = { ...window.vm.props, ...o }
}
window.setPropsNow = async (o) => { //改寫屬性並等該次重繪完成, 回傳其時之隱藏容器數
    window.setProps(o)
    await window.vm.$nextTick()
    return window.hiddens()
}
window.remove = () => {
    window.vm.show = false
}
window.destroy = () => {
    window.vm.$refs.cmp.$destroy()
}


window.watchNative = () => {
    document.querySelectorAll('img').forEach((img) => {
        for (let type of ['load', 'error']) {
            img.addEventListener(type, () => window.natives.push(type))
        }
    })
}


//stateLazy, img: null為無圖片元素, 'hide'為載入中而未顯示, 'show'為已顯示
window.stateLazy = () => {
    let root = window.vm.$refs.cmp.$el
    let img = root.querySelector('img')
    return {
        icon: root.querySelector('[cmp="loading"]') !== null,
        img: img === null ? null : (window.getComputedStyle(img).opacity === '1' ? 'show' : 'hide'),
        text: root.textContent.trim(),
        size: [root.offsetWidth, root.offsetHeight],
    }
}


window.imgs = () => [...document.querySelectorAll('.WImageViewerItem img')].map((img) => img.src)
window.cards = () => [...document.querySelectorAll('.WImageCascadingCard')].map((card) => card.querySelector('img').src)
window.cardWidth = () => {
    let card = document.querySelector('.WImageCascadingCard')
    return card ? card.offsetWidth : 0
}
window.hiddens = () => document.querySelectorAll('body > [id^="img-g"]').length
