import Vue from 'vue'
import WDrawer from '@src/components/WDrawer.vue'
import WPanelDivideMulti from '@src/components/WPanelDivideMulti.vue'
import WPickSurface from '@src/components/WPickSurface.vue'
import WPopup from '@src/components/WPopup.vue'
import WSlider from '@src/components/WSlider.vue'


//e2e-entry-multiPointer: e2e-multiPointer.test.mjs之測試頁(@src為待測之src資料夾)
//  window.mountPick(props, adopt): 掛載單一WPickSurface於#pick, adopt為false時父層不採用其回報之位置
//  window.mountPopup(props, delay): 掛載單一WPopup, 觸發區為#trig, 彈窗內容為#ct(200×160), 其內#stop攔截mousedown與mouseup之傳遞; delay為父層延後回寫顯隱之毫秒, 預設立即
//  window.mountDrag(comp, props): 掛載單一可拖曳之元件於#drag(左上角(50,50), 寬220、高120), 其回報之值由父層採用; 可改寫window.vm.props
//  window.log: 事件[名稱, 值]


window.log = []
window.renderErrors = []
Vue.config.errorHandler = (err) => {
    window.renderErrors.push(String(err && err.message))
}


let mount = (o) => {
    let el = document.createElement('div')
    document.body.style.margin = '0'
    document.body.appendChild(el)
    window.vm = new Vue(o).$mount(el)
}


window.mountPick = (props, adopt = true) => {
    mount({
        components: { WPickSurface },
        data: () => ({ props, locLeft: 0, locTop: 0, shift: 0 }),
        methods: {
            onPick: function(msg) {
                window.log.push(['pick', msg])
                if (adopt) {
                    this.locLeft = msg.left
                    this.locTop = msg.top
                }
            },
            onLoc: function(name, v) {
                window.log.push([name, v])
            },
            onEnd: function(...args) {
                window.log.push(['pick-end', args.length])
            },
        },
        template: `
            <div :style="{ paddingTop: (50 + shift) + 'px', paddingLeft: '50px' }">
                <WPickSurface
                    id="pick"
                    v-bind="props"
                    :locLeft="locLeft"
                    :locTop="locTop"
                    @pick="onPick"
                    @update:locLeft="(v)=>onLoc('update:locLeft',v)"
                    @update:locTop="(v)=>onLoc('update:locTop',v)"
                    @pick-end="onEnd"
                ></WPickSurface>
            </div>
        `,
    })
}


window.mountPopup = (props, delay = null) => {
    mount({
        components: { WPopup },
        data: () => ({ props, show: false }),
        watch: {
            show: function(v) {
                window.log.push(['show', v])
            },
        },
        methods: {
            onInput: function(v) {
                if (delay === null) {
                    this.show = v
                    return
                }
                window.log.push(['input', v])
                setTimeout(() => {
                    this.show = v
                }, delay)
            },
            stop: function(ev) {
                ev.stopPropagation()
            },
        },
        template: `
            <div style="padding:50px;">
                <WPopup :value="show" v-bind="props" @input="onInput">
                    <template v-slot:trigger>
                        <div id="trig" style="width:120px; height:30px; background:#cde;"></div>
                    </template>
                    <template v-slot:content>
                        <div id="ct" style="width:200px; height:160px; background:#eee; touch-action:none;">
                            <div id="stop" style="width:200px; height:30px; background:#ddd;" @mousedown="stop" @mouseup="stop"></div>
                        </div>
                    </template>
                </WPopup>
            </div>
        `,
    })
}


//DRAGS, 各可拖曳元件之回報事件與其寫回之屬性
let DRAGS = {
    WSlider: { input: 'value' },
    WPickSurface: { 'update:locLeft': 'locLeft' },
    WPanelDivideMulti: { 'update:ratiosX': 'ratiosX' },
    WDrawer: { 'update:drawerWidth': 'drawerWidth' },
}
window.mountDrag = (comp, props) => {
    let cmp = { WSlider, WPickSurface, WPanelDivideMulti, WDrawer }[comp]
    mount({
        data: () => ({ props }),
        render: function(h) {
            let on = {}
            Object.keys(DRAGS[comp]).forEach((name) => {
                on[name] = (v) => {
                    window.log.push([name, v])
                    this.props = { ...this.props, [DRAGS[comp][name]]: v }
                }
            })
            for (let name of ['pick-end', 'drag-end']) {
                on[name] = () => window.log.push([name])
            }
            return h('div', { style: { padding: '50px' } }, [
                h('div', { attrs: { id: 'drag' }, style: { width: '220px', height: '120px' } }, [
                    h(cmp, { ref: 'cmp', style: { width: '220px', height: '120px' }, props: this.props, on, scopedSlots: { drawer: () => h('div', 'drawer'), content: () => h('div', 'content') } }),
                ]),
            ])
        },
    })
}


//windowEvents, 記錄送達window之滑鼠事件種類, 供確認瀏覽器確有補發
window.mouseLog = []
for (let type of ['mousedown', 'mouseup']) {
    window.addEventListener(type, () => window.mouseLog.push(type), true)
}
