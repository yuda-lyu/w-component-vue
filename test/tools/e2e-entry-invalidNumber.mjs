import Vue from 'vue'
import WProgressBar from '@src/components/WProgressBar.vue'
import WProgressCircle from '@src/components/WProgressCircle.vue'
import WSlider from '@src/components/WSlider.vue'
import WColorPickAlpha from '@src/components/WColorPickAlpha.vue'
import WPickSurface from '@src/components/WPickSurface.vue'
import WPanelDivideHorizontal from '@src/components/WPanelDivideHorizontal.vue'
import WPanelDivideVertical from '@src/components/WPanelDivideVertical.vue'
import WPanelDivideHorizontalTriple from '@src/components/WPanelDivideHorizontalTriple.vue'
import WPanelDivideVerticalTriple from '@src/components/WPanelDivideVerticalTriple.vue'
import WSegmentsVertical from '@src/components/WSegmentsVertical.vue'


//e2e-entry-invalidNumber: 供unit-invalidNumber.test.mjs與genPlainFixtures.mjs打包, 在真瀏覽器掛載收數值參數之10個元件(@src為待測之src資料夾)
//  window.mountCase(list): 清空頁面後掛載, 每項{ comp, props, fun }: comp為元件名, props只含欲給之props; 第k個置於#n<k>
//    fun為true時WSegmentsVertical另給取項目自身鍵值(color, border)之三個fun*函數, 並以text-slot標示所收到之項目與索引
//  父層: update:xxx回寫至xxx(同.sync), input回寫至value(同v-model)
//  window.setProps(k, o)、window.unsetProps(k, keys): 改寫或移除第k個實例之props
//  window.log: 元件事件[{ k, name, v }]; window.htmlOf(k): 正規化HTML; window.refOf(k): 元件實例


let comps = {
    WProgressBar,
    WProgressCircle,
    WSlider,
    WColorPickAlpha,
    WPickSurface,
    WPanelDivideHorizontal,
    WPanelDivideVertical,
    WPanelDivideHorizontalTriple,
    WPanelDivideVerticalTriple,
    WSegmentsVertical,
}


//EVENTS, 記錄之事件; resize帶元素而不記
let EVENTS = ['input', 'pick', 'click', 'update:value', 'update:ratio', 'update:ratio1', 'update:ratio2', 'update:locLeft', 'update:locTop', 'click-text', 'click-segment']


window.log = []


window.mountCase = (list) => {
    if (window.vm) {
        window.vm.$destroy()
    }
    document.body.innerHTML = '<div id="app"></div>'
    window.scrollTo(0, 0)
    window.log = []

    window.vm = new Vue({
        el: '#app',
        data: {
            list,
        },
        methods: {
            onEvent: function(k, name, v) {
                window.log.push({ k, name, v: name.startsWith('click-') ? v.item : v })
                if (name === 'input') {
                    window.setProps(k, { value: v })
                }
                else if (name.startsWith('update:')) {
                    window.setProps(k, { [name.slice(7)]: v })
                }
            },
        },
        render: function(h) {
            let vo = this
            return h('div', { style: { padding: '20px' } }, vo.list.map((c, k) => {
                let on = {}
                EVENTS.forEach((name) => {
                    on[name] = (v) => vo.onEvent(k, name, v)
                })
                let props = { ...c.props }
                let scopedSlots = {}
                let style = {}
                if (c.comp.startsWith('WPanelDivide')) {
                    style = { width: '300px', height: '120px' }
                    let show = (msg) => h('span', `${msg.ratio}/${msg.width}/${msg.height}`)
                    scopedSlots = { left: show, right: show, top: show, bottom: show, center: show }
                }
                else if (c.comp === 'WSlider' || c.comp === 'WProgressBar') {
                    style = { width: '220px' }
                }
                if (c.fun) {
                    props.funSegmentBackgroundColor = (item) => item.color
                    props.funSegmentBorderColor = (item) => item.border
                    scopedSlots.text = (msg) => h('b', `${msg.index}:${msg.item.text}`)
                    scopedSlots['support-right'] = (msg) => h('i', String(msg.convertValueToY(5)))
                }
                return h('div', { attrs: { id: `n${k}` }, style: { padding: '15px 0px' }, key: k }, [
                    h(comps[c.comp], { ref: `r${k}`, props, on, style, scopedSlots }),
                ])
            }))
        },
    })
}


window.setProps = (k, o) => {
    let c = window.vm.list[k]
    window.vm.$set(window.vm.list, k, { ...c, props: { ...c.props, ...o } })
}


window.unsetProps = (k, keys) => {
    let c = window.vm.list[k]
    let props = { ...c.props }
    keys.forEach((key) => {
        delete props[key]
    })
    window.vm.$set(window.vm.list, k, { ...c, props })
}


window.refOf = (k) => window.vm.$refs[`r${k}`]


//htmlOf, 移除scoped樣式之data-v, 並清空逐次隨機之尺寸偵測識別碼
window.htmlOf = (k) => document.getElementById(`n${k}`).innerHTML
    .replace(/ data-v-[0-9a-f]+(="")?/g, '')
    .replace(/ ev-resize="[^"]*"/g, ' ev-resize=""')


window.snapAll = () => window.vm.list.map((c, k) => window.htmlOf(k)).join('')
