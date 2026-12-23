import Vue from 'vue'
import WTimedayRange from '@src/components/WTimedayRange.vue'
import WTimeminute from '@src/components/WTimeminute.vue'
import WTimeminuteRange from '@src/components/WTimeminuteRange.vue'
import WTimedayRangeCore from '@src/components/WTimedayRangeCore.vue'
import WTimeminuteCore from '@src/components/WTimeminuteCore.vue'
import WTimeminuteRangeCore from '@src/components/WTimeminuteRangeCore.vue'


//e2e-entry-timeRange: e2e-timeRange.test.mjs之測試頁入口, 掛載三個時間組件之一(WTimedayRange、WTimeminute、WTimeminuteRange)或其Core組件
//  cfg = { kind, props, renderers, writeBack }
//    kind: 'timedayRange' | 'timeminute' | 'timeminuteRange', 加Core字尾者為單獨使用之Core組件
//    props: 原樣綁定至組件(未給之屬性用組件預設值)
//    renderers: true時給funRenderYear、funRenderMonth、funRenderDayOfWeek(函數無法由測試端傳入, 於頁面內建立)
//    writeBack: 預設true, 事件帶出之值回寫至props(比照v-model與.sync之使用端)
//  window.events記錄組件發出之每一事件[{name, value}], window.getValue讀回目前綁定值, window.setProps由使用端改值
//  可由data-testid='outside'之按鈕作為彈窗外之點擊處


let kinds = {
    timedayRange: {
        tag: 'w-timeday-range',
        component: WTimedayRange,
        events: ['update:dayStart', 'update:dayEnd', 'update:focused', 'click-left'],
        writes: { 'update:dayStart': 'dayStart', 'update:dayEnd': 'dayEnd' },
    },
    timeminute: {
        tag: 'w-timeminute',
        component: WTimeminute,
        events: ['input', 'update:focused', 'click-left'],
        writes: { 'input': 'value' },
    },
    timeminuteRange: {
        tag: 'w-timeminute-range',
        component: WTimeminuteRange,
        events: ['update:minuteStart', 'update:minuteEnd', 'update:focused', 'click-left'],
        writes: { 'update:minuteStart': 'minuteStart', 'update:minuteEnd': 'minuteEnd' },
    },
}

//Core組件與外層組件之屬性與值事件相同(無左側圖示, 故無click-left)
for (let [kind, component] of [['timedayRange', WTimedayRangeCore], ['timeminute', WTimeminuteCore], ['timeminuteRange', WTimeminuteRangeCore]]) {
    let outer = kinds[kind]
    kinds[`${kind}Core`] = { ...outer, tag: `${outer.tag}-core`, component, events: outer.events.filter((name) => name !== 'click-left') }
}

let renderers = {
    funRenderYear: (y) => `Y${y}`,
    funRenderMonth: (m) => `M${m}`,
    funRenderDayOfWeek: (d) => `D${d}`,
}

let vm = null

window.events = []

window.mountCase = async (cfg) => {
    let kind = kinds[cfg.kind]
    let writeBack = cfg.writeBack !== false
    window.events = []

    let props = { ...(cfg.props || {}) }
    if (cfg.renderers === true) {
        props = { ...props, ...renderers }
    }
    //未給之值屬性亦列出, 使回寫與setProps為響應式
    for (let key of Object.values(kind.writes)) {
        if (!(key in props)) {
            props[key] = ''
        }
    }

    let listeners = {}
    for (let name of kind.events) {
        listeners[name] = (value) => {
            window.events.push({ name, value: value === undefined ? null : value })
            let key = kind.writes[name]
            if (writeBack && key) {
                vm.$set(vm.p, key, value)
            }
        }
    }

    let elRoot = document.createElement('div')
    document.body.appendChild(elRoot)
    vm = new Vue({
        components: { [kind.tag]: kind.component },
        data() {
            return { p: props, listeners }
        },
        template: `
            <div style="padding:20px; font-family:sans-serif;">
                <${kind.tag} v-bind="p" v-on="listeners"></${kind.tag}>
                <button data-testid="outside" style="position:fixed; right:20px; bottom:20px; width:80px; height:30px;">outside</button>
            </div>
        `,
    }).$mount(elRoot)

    await Vue.nextTick()
    await Vue.nextTick()
}

window.getValue = (key) => vm.p[key]

window.setProps = async (props) => {
    for (let key of Object.keys(props)) {
        vm.$set(vm.p, key, props[key])
    }
    await Vue.nextTick()
    await Vue.nextTick()
}
