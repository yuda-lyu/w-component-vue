import Vue from 'vue'
import WColorPickHexagon from '@src/components/WColorPickHexagon.vue'
import WColorPickHexagonGray from '@src/components/WColorPickHexagonGray.vue'
import WColorPickHsv from '@src/components/WColorPickHsv.vue'
import WColorPickHue from '@src/components/WColorPickHue.vue'
import WColorPickStripe from '@src/components/WColorPickStripe.vue'
import WColorSelect from '@src/components/WColorSelect.vue'
import WColorSelectPanel from '@src/components/WColorSelectPanel.vue'
import WColorSelectPanelBlock from '@src/components/WColorSelectPanelBlock.vue'
import WColorSelectPanelHsva from '@src/components/WColorSelectPanelHsva.vue'


//e2e-entry-colorPickHsvEmit: e2e-colorPickHsvEmit.test.mjs與e2e-colorInvalid.test.mjs之測試頁(@src為待測之src資料夾)
//  window.mountCase({ comp, props, n, mode }): 掛載n個實例, 第k個置於#n<k>, 各實例之value為props.value(陣列時取第k個)
//  mode為父層對input之處理: 'model'只回寫該實例之值; 'none'不回寫; 'list'讀出全部實例所共用之清單後整份換新
//  window.log: 依序記錄[實例序號, input之值]; window.setProps(o): 改寫全部實例之props; window.cursorOf(k): 第k個實例之WPickSurface之游標位置


let comps = { WColorPickHsv, WColorSelect, WColorSelectPanel, WColorSelectPanelHsva, WColorPickHue, WColorPickHexagon, WColorPickHexagonGray, WColorPickStripe, WColorSelectPanelBlock }


let below = (vm, tag) => vm.$children.flatMap((c) => [...(c.$options._componentTag === tag ? [c] : []), ...below(c, tag)])


window.log = []


window.mountCase = ({ comp, props, n, mode }) => {
    if (window.vm) {
        window.vm.$destroy()
    }
    document.body.innerHTML = '<div id="app"></div>'
    window.log = []
    let { value, ...rest } = props
    window.vm = new Vue({
        el: '#app',
        data: {
            values: Array.from({ length: n }, (v, k) => (Array.isArray(value) ? value[k % value.length] : value)),
            rest,
        },
        methods: {
            onInput: function(k, v) {
                window.log.push([k, v])
                if (mode === 'model') {
                    window.raw.splice(k, 1, v)
                }
                else if (mode === 'list') {
                    this.values = this.values.map((u, i) => (i === k ? v : u))
                }
            },
        },
        created: function() {
            //raw, 不經響應式讀取而改寫, 使'model'之處理函數不讀父層之響應式資料
            window.raw = this.values
        },
        render: function(h) {
            let vo = this
            return h('div', vo.values.map((v, k) => h('div', { key: k, attrs: { id: `n${k}` }, style: { display: 'inline-block', margin: '10px' } }, [
                h(comps[comp], { ref: `r${k}`, props: { ...vo.rest, value: v }, on: { input: (c) => vo.onInput(k, c) } }),
            ])))
        },
    })
}


window.setProps = (o) => {
    let { value, ...rest } = o
    if (value !== undefined) {
        window.vm.values = window.vm.values.map(() => value)
        window.raw = window.vm.values
    }
    window.vm.rest = { ...window.vm.rest, ...rest }
}


//surfacesOf, 第k個實例之下(彈窗內者亦計)之WPickSurface
let surfacesOf = (k) => below(window.vm.$refs[`r${k}`], 'WPickSurface')
window.cursorOf = (k, i = 0) => {
    let c = surfacesOf(k)[i]
    return [c.curLocLeft, c.curLocTop]
}
window.surfaceRect = (k, i = 0) => {
    let { left, top, width, height } = surfacesOf(k)[i].$refs.divSurface.getBoundingClientRect()
    return { left, top, width, height }
}
window.surfaceEle = (k, i = 0) => surfacesOf(k)[i].$refs.divSurface


//stateOf, 第k個實例(含自身)之WColorPickHsv之游標比例, 與WColorSelectPanelHsva之各色及是否上鎖
window.stateOf = (k) => {
    let vm = window.vm.$refs[`r${k}`]
    let find = (tag) => (vm.$options._componentTag === tag || window.vm.$options.name === tag ? [vm] : below(vm, tag))
    let hsv = [vm, ...find('WColorPickHsv')].find((c) => c.curRatioLeft !== undefined)
    let hsva = [vm, ...find('WColorSelectPanelHsva')].find((c) => c.colorPure !== undefined)
    return {
        ratio: hsv ? [hsv.curRatioLeft, hsv.curRatioTop] : null,
        hsva: hsva ? [hsva.lock, hsva.colorHue, hsva.colorPure, hsva.colorAlpha] : null,
    }
}
