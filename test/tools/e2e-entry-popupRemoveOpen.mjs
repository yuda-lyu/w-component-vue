import Vue from 'vue'
import WPopup from '@src/components/WPopup.vue'
import WTooltip from '@src/components/WTooltip.vue'


//e2e-entry-popupRemoveOpen: e2e-popupRemoveOpen.test.mjs之測試頁(@src為待測之src資料夾, 預設工作區之src)
//  window.mountCase(cfg): 掛載單一情境
//    cfg.comp: 'WPopup'(預設)或'WTooltip'
//    cfg.props: 給予受測元件之屬性
//    cfg.bind: 'model'(預設, 以v-model綁定shown)、'fixed'(value固定為true而不接收回報)、'none'(不給value, 用於isolated)
//    cfg.nest: true時受測元件置於外層彈窗(#outTrig, #outCt)之內容內
//  window.vm: shown(外部值)、outShown(外層之外部值)、alive(false時以v-if移除受測元件)
//  window.alive(): 目前仍掛於window與visualViewport之監聽數, 依事件型別計數(登記與移除皆於載入時改寫原型以計數, 內容不變)
//  window.log: 事件[名稱, 值]


let lives = []
let captureOf = (o) => (o === true || (o !== null && typeof o === 'object' && o.capture === true))
let add = EventTarget.prototype.addEventListener
let remove = EventTarget.prototype.removeEventListener
let find = (t, type, f, o) => lives.findIndex((v) => v.t === t && v.type === type && v.f === f && v.c === captureOf(o))
EventTarget.prototype.addEventListener = function(type, f, o) {
    let t = this || window
    if ((t === window || t === window.visualViewport) && f && find(t, type, f, o) < 0) {
        lives.push({ t, type, f, c: captureOf(o) })
    }
    return add.call(t, type, f, o)
}
EventTarget.prototype.removeEventListener = function(type, f, o) {
    let t = this || window
    let i = find(t, type, f, o)
    if (i >= 0) {
        lives.splice(i, 1)
    }
    return remove.call(t, type, f, o)
}

window.alive = () => {
    let r = {}
    for (let v of lives) {
        r[v.type] = (r[v.type] || 0) + 1
    }
    return r
}
window.log = []
window.errors = []
Vue.config.errorHandler = (err) => {
    window.errors.push(String(err && err.message))
}

window.mountCase = (cfg = {}) => {
    let el = document.createElement('div')
    document.body.appendChild(el)
    window.vm = new Vue({
        components: { WPopup, WTooltip },
        data: {
            comp: cfg.comp || 'WPopup',
            bind: cfg.bind || 'model',
            nest: cfg.nest === true,
            props: cfg.props || {},
            shown: false,
            outShown: false,
            alive: true,
        },
        computed: {
            binds: function() {
                if (this.bind === 'none') {
                    return this.props
                }
                return { ...this.props, value: this.bind === 'fixed' ? true : this.shown }
            },
        },
        methods: {
            onInput: function(v) {
                window.log.push(['input', v])
                if (this.bind === 'model') {
                    this.shown = v
                }
            },
            onEv: function(name) {
                window.log.push([name])
            },
        },
        template: `
            <div style="padding:20px;">
                <WPopup v-if="nest" v-model="outShown">
                    <template v-slot:trigger><div id="outTrig" style="width:120px; height:30px; background:#cde;">outer</div></template>
                    <template v-slot:content>
                        <div id="outCt" style="width:300px; height:200px; padding:10px; background:#eee;">
                            <component :is="comp" v-if="alive" v-bind="binds" @input="onInput" @show="onEv('show')" @hide="onEv('hide')">
                                <template v-slot:trigger><div id="trig" style="width:100px; height:30px; background:#fc9;">inner</div></template>
                                <template v-slot:content="props"><div id="ct" style="width:120px; height:60px; background:#ddd;"><button id="hide" @click="props.funHide()">hide</button></div></template>
                            </component>
                        </div>
                    </template>
                </WPopup>
                <component :is="comp" v-else-if="alive" v-bind="binds" @input="onInput" @show="onEv('show')" @hide="onEv('hide')">
                    <template v-slot:trigger><div id="trig" style="width:100px; height:30px; background:#fc9;">trigger</div></template>
                    <template v-slot:content="props"><div id="ct" style="width:120px; height:60px; background:#ddd;"><button id="hide" @click="props.funHide()">hide</button></div></template>
                </component>
            </div>
        `,
    }).$mount(el)
}
