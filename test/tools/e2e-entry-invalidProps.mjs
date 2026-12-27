import Vue from 'vue'
import WButtonChip from '@src/components/WButtonChip.vue'
import WButtonCircle from '@src/components/WButtonCircle.vue'
import WColorPickAlpha from '@src/components/WColorPickAlpha.vue'
import WColorPickHexagon from '@src/components/WColorPickHexagon.vue'
import WColorPickHexagonGray from '@src/components/WColorPickHexagonGray.vue'
import WColorPickHsv from '@src/components/WColorPickHsv.vue'
import WColorPickHue from '@src/components/WColorPickHue.vue'
import WColorPickStripe from '@src/components/WColorPickStripe.vue'
import WColorSelect from '@src/components/WColorSelect.vue'
import WColorSelectFlatCore from '@src/components/WColorSelectFlatCore.vue'
import WColorSelectInput from '@src/components/WColorSelectInput.vue'
import WColorSelectPanel from '@src/components/WColorSelectPanel.vue'
import WColorSelectPanelBlock from '@src/components/WColorSelectPanelBlock.vue'
import WColorSelectPanelHsva from '@src/components/WColorSelectPanelHsva.vue'
import WConfirm from '@src/components/WConfirm.vue'
import WDialog from '@src/components/WDialog.vue'
import WDrawer from '@src/components/WDrawer.vue'
import WDynamicList from '@src/components/WDynamicList.vue'
import WExplorer from '@src/components/WExplorer.vue'
import WGroupBaggage from '@src/components/WGroupBaggage.vue'
import WGroupChipCheck from '@src/components/WGroupChipCheck.vue'
import WGroupChipRadio from '@src/components/WGroupChipRadio.vue'
import WGroupTags from '@src/components/WGroupTags.vue'
import WImageCascading from '@src/components/WImageCascading.vue'
import WImageLazy from '@src/components/WImageLazy.vue'
import WInputCheckbox from '@src/components/WInputCheckbox.vue'
import WInputRadio from '@src/components/WInputRadio.vue'
import WJsonView from '@src/components/WJsonView.vue'
import WLevelGrade from '@src/components/WLevelGrade.vue'
import WListHorizontal from '@src/components/WListHorizontal.vue'
import WPanelAvatar from '@src/components/WPanelAvatar.vue'
import WPanelBulge from '@src/components/WPanelBulge.vue'
import WPanelDivideHorizontal from '@src/components/WPanelDivideHorizontal.vue'
import WPanelDivideHorizontalTriple from '@src/components/WPanelDivideHorizontalTriple.vue'
import WPanelDivideMulti from '@src/components/WPanelDivideMulti.vue'
import WPanelDivideVertical from '@src/components/WPanelDivideVertical.vue'
import WPanelDivideVerticalTriple from '@src/components/WPanelDivideVerticalTriple.vue'
import WPanelLabelItem from '@src/components/WPanelLabelItem.vue'
import WPanelScrolly from '@src/components/WPanelScrolly.vue'
import WPanelScrollyCore from '@src/components/WPanelScrollyCore.vue'
import WPickSurface from '@src/components/WPickSurface.vue'
import WPopup from '@src/components/WPopup.vue'
import WPopupEditText from '@src/components/WPopupEditText.vue'
import WProgressBar from '@src/components/WProgressBar.vue'
import WProgressCircle from '@src/components/WProgressCircle.vue'
import WSegmentsVertical from '@src/components/WSegmentsVertical.vue'
import WSlider from '@src/components/WSlider.vue'
import WSwitch from '@src/components/WSwitch.vue'
import WTextareaCore from '@src/components/WTextareaCore.vue'
import WTextCore from '@src/components/WTextCore.vue'
import WTextInt from '@src/components/WTextInt.vue'
import WTextIntCore from '@src/components/WTextIntCore.vue'
import WTextSelect from '@src/components/WTextSelect.vue'
import WTextSuggest from '@src/components/WTextSuggest.vue'
import WTextSuggestCore from '@src/components/WTextSuggestCore.vue'
import WTimeday from '@src/components/WTimeday.vue'
import WTimedayCore from '@src/components/WTimedayCore.vue'
import WTimedayRange from '@src/components/WTimedayRange.vue'
import WTimedayRangeCore from '@src/components/WTimedayRangeCore.vue'
import WTimeminute from '@src/components/WTimeminute.vue'
import WTimeminuteCore from '@src/components/WTimeminuteCore.vue'
import WTimeminuteRange from '@src/components/WTimeminuteRange.vue'
import WTimeminuteRangeCore from '@src/components/WTimeminuteRangeCore.vue'
import WTooltip from '@src/components/WTooltip.vue'
import WTree from '@src/components/WTree.vue'
import WTreeIconCheckbox from '@src/components/WTreeIconCheckbox.vue'
import WTreeIconToggle from '@src/components/WTreeIconToggle.vue'
import domRipple from '@src/js/domRipple.mjs'


//e2e-entry-invalidProps: 供unit-invalidProps.test.mjs打包, 在真瀏覽器掛載以數值或CSS長度為參數之元件(@src為待測之src資料夾)
//  window.mountCase(list): 清空頁面後掛載, 每項{ comp, props }: 第k個置於#n<k>; 外框尺寸與slot由SETUPS依元件給予
//  父層: update:xxx回寫至xxx(同.sync), input回寫至value(同v-model)
//  window.setProps(k, o): 改寫第k個實例之props; window.refOf(k): 元件實例; window.log: 元件事件[{ k, name, v }]
//  window.htmlOf(k): 正規化HTML; window.probeOf(k): 該元件之比對內容, 預設為正規化HTML, 內容須互動後才出現者改取其計算結果(見PROBES)
//  window.readyAll(): 須非同步載入之內容是否皆已載入; window.transOf(selector): 元素及其後代之計算後過場時間(秒)
//  window.delays: 掛載後所排之計時(ms); window.rippleOf(value): 以v-domripple之指令值value綁定一個元素並點擊, 回傳漣漪之過場樣式, 無漣漪為null


window.rippleOf = (value) => {
    let ele = document.createElement('div')
    document.body.appendChild(ele)
    let d = domRipple()
    d.bind(ele, { value })
    ele.dispatchEvent(new MouseEvent('click', { clientX: 1, clientY: 1 }))
    let r = ele.firstElementChild ? ele.firstElementChild.style.transition : null
    d.unbind(ele)
    ele.remove()
    return r
}


let comps = {
    WButtonChip,
    WButtonCircle,
    WColorPickAlpha,
    WColorPickHexagon,
    WColorPickHexagonGray,
    WColorPickHsv,
    WColorPickHue,
    WColorPickStripe,
    WColorSelect,
    WColorSelectFlatCore,
    WColorSelectInput,
    WColorSelectPanel,
    WColorSelectPanelBlock,
    WColorSelectPanelHsva,
    WConfirm,
    WDialog,
    WDrawer,
    WDynamicList,
    WExplorer,
    WGroupBaggage,
    WGroupChipCheck,
    WGroupChipRadio,
    WGroupTags,
    WImageCascading,
    WImageLazy,
    WInputCheckbox,
    WInputRadio,
    WJsonView,
    WLevelGrade,
    WListHorizontal,
    WPanelAvatar,
    WPanelBulge,
    WPanelDivideHorizontal,
    WPanelDivideHorizontalTriple,
    WPanelDivideMulti,
    WPanelDivideVertical,
    WPanelDivideVerticalTriple,
    WPanelLabelItem,
    WPanelScrolly,
    WPanelScrollyCore,
    WPickSurface,
    WPopup,
    WPopupEditText,
    WProgressBar,
    WProgressCircle,
    WSegmentsVertical,
    WSlider,
    WSwitch,
    WTextareaCore,
    WTextCore,
    WTextInt,
    WTextIntCore,
    WTextSelect,
    WTextSuggest,
    WTextSuggestCore,
    WTimeday,
    WTimedayCore,
    WTimedayRange,
    WTimedayRangeCore,
    WTimeminute,
    WTimeminuteCore,
    WTimeminuteRange,
    WTimeminuteRangeCore,
    WTooltip,
    WTree,
    WTreeIconCheckbox,
    WTreeIconToggle,
}


//delays, 記錄頁面所排之計時(ms), 供驗證時間參數
window.delays = []
for (let name of ['setTimeout', 'setInterval']) {
    let ori = window[name].bind(window)
    window[name] = (fun, ms, ...args) => {
        window.delays.push(ms)
        return ori(fun, ms, ...args)
    }
}


//SETUPS, 各元件外框之尺寸與slot
let divide = (h) => {
    let show = (msg) => h('span', `${msg.ratio}/${msg.width}/${msg.height}`)
    return { style: { width: '300px', height: '120px' }, scopedSlots: { left: show, right: show, top: show, bottom: show, center: show } }
}
let SETUPS = {
    WPanelDivideHorizontal: divide,
    WPanelDivideVertical: divide,
    WPanelDivideHorizontalTriple: divide,
    WPanelDivideVerticalTriple: divide,
    WPanelDivideMulti: () => ({ style: { width: '300px', height: '120px' } }),
    WDrawer: (h) => ({ style: { width: '400px', height: '100px' }, scopedSlots: { drawer: () => h('div', 'drawer'), content: () => h('div', 'content') } }),
    WDynamicList: (h) => ({ style: { width: '200px' }, scopedSlots: { default: (msg) => h('div', { style: { lineHeight: '24px' } }, String(msg.row)) } }),
    WPanelScrolly: (h, props) => SETUPS.WPanelScrollyCore(h, props),
    WPanelScrollyCore: (h, props) => ({ style: { width: '200px' }, scopedSlots: { default: () => h('div', { style: props.direction === 'x' ? { width: '600px' } : { height: '600px' } }, 'content') } }),
    WPanelBulge: (h) => ({ style: { width: '200px' }, scopedSlots: { default: () => h('div', 'content') } }),
    WPanelLabelItem: (h) => ({ style: { width: '300px' }, scopedSlots: { item: () => h('div', 'item') } }),
    WTooltip: (h) => ({ scopedSlots: { trigger: () => h('b', 'trigger'), content: () => h('div', 'content') } }),
    WPopup: (h) => ({ scopedSlots: { trigger: () => h('b', 'trigger'), content: () => h('div', 'content') } }),
    WDialog: (h) => ({ scopedSlots: { content: () => h('div', 'content') } }),
    WExplorer: () => ({ style: { width: '600px', height: '200px' } }),
    WImageCascading: () => ({ style: { width: '620px' } }),
    WGroupBaggage: () => ({ style: { width: '400px' } }),
    WSlider: () => ({ style: { width: '220px' } }),
    WProgressBar: () => ({ style: { width: '220px' } }),
    WTree: () => ({ style: { width: '300px' } }),
    WJsonView: () => ({ style: { width: '300px' } }),
    WGroupTags: () => ({ style: { width: '600px' } }),
    WListHorizontal: () => ({ style: { width: '400px' } }),
    WPanelAvatar: (h) => ({ style: { width: '400px' }, scopedSlots: { header: () => h('div', 'header'), content: () => h('div', 'content') } }),
}


//below, 元件vm之下(不含自身)以標籤名tag使用之全部元件實例, 供轉傳參數者取其下層元件之計算結果
let below = (vm, tag) => vm.$children.flatMap((c) => [...(c.$options._componentTag === tag ? [c] : []), ...below(c, tag)])
let probeBelow = (vm, tag) => below(vm, tag).map((c) => PROBES[tag](c)).join('/')


//PROBES, 內容須互動或顯示後才出現者, 取其計算結果
let treeOf = (vm) => {
    let [row] = vm.getRows() || [] //資料備妥前為空, 控制選單之高度依首列計算
    return `${JSON.stringify({ ...vm.getDgOpt(), group: '' })}|${row ? vm.getOperatePanelHeight({ row, index: 0 }) : ''}|${probeBelow(vm, 'WPopup')}`
}
let PROBES = {
    WColorSelect: () => [...document.querySelectorAll('.WPopperFix')].map((e) => e.outerHTML.replace(/ (data-v-[0-9a-f]+|ev-[a-z]+|name)(="[^"]*")?/g, '')).join('/'),
    WPanelScrolly: (vm, k) => PROBES.WPanelScrollyCore(below(vm, 'WPanelScrollyCore')[0], k),
    WPopupEditText: (vm) => probeBelow(vm, 'WPopup'),
    WSegmentsVertical: (vm, k) => `${probeBelow(vm, 'WPopup')}|${window.htmlOf(k)}`,
    WTextSelect: (vm) => probeBelow(vm, 'WTextSuggestCore'),
    WTextSuggest: (vm) => probeBelow(vm, 'WTextSuggestCore'),
    WTimeminute: (vm) => probeBelow(vm, 'WTimeminuteCore'),
    WTimeminuteRange: (vm) => probeBelow(vm, 'WTimeminuteCore'),
    WTimeminuteRangeCore: (vm) => probeBelow(vm, 'WTimeminuteCore'),
    WTooltip: (vm) => `${vm.useMinWidth}|${vm.useMaxWidth}|${vm.useBorderRadius}|${vm.useCmpZIndex}`,
    WPopup: (vm) => PROBES.WTooltip(vm.$refs.wtt),
    WSlider: (vm, k) => `${vm.useTooltipBorderRadius}|${vm.valueDig}|${window.htmlOf(k)}`,
    WDialog: (vm) => JSON.stringify([vm.useRatioHeight, vm.useDialogZIndex, vm.useWidth, vm.useHeaderHeight]),
    WConfirm: (vm) => String(vm.useMaxWidth),
    WTimeminuteCore: (vm) => JSON.stringify(vm.getUseMinutes),
    WExplorer: (vm, k) => `${vm.btnDisplayTreeInDrawerHeightMin}|${below(vm, 'WTree').map(treeOf)}|${window.htmlOf(k)}`,
    WColorSelectFlatCore: (vm) => `${vm.useGroupStyle}|${JSON.stringify(vm.layout)}`,
    WTextSuggestCore: (vm) => `${vm.useMaxHeight}|${vm.useDefItemHeight}`,
    WPanelScrollyCore: (vm, k) => `${vm.$refs.divShell.scrollTop}|${vm.$refs.divShell.scrollLeft}|${window.htmlOf(k)}`,
    WTree: (vm, k) => `${treeOf(vm)}|${window.htmlOf(k)}`,
}


//belowRect, 第k個實例之下以標籤名tag使用之第i個元件(tag為空者為實例自身)之根元素, 或其ref所指元素, 之位置
window.belowRect = (k, tag, i, ref) => {
    let vm = tag ? below(window.refOf(k), tag)[i] : window.refOf(k)
    let { left, top, right, bottom, width, height } = (ref ? vm.$refs[ref] : vm.$el).getBoundingClientRect()
    return { left, top, right, bottom, width, height }
}


//belowCount, 第k個實例之下以標籤名tag使用之元件數; belowGet, 其中第i個(tag為空者為實例自身)之key值
window.belowCount = (k, tag) => below(window.refOf(k), tag).length
window.belowGet = (k, tag, i, key) => (tag ? below(window.refOf(k), tag)[i] : window.refOf(k))[key]


let EVENTS = ['input', 'click-add', 'error', 'update:value', 'update:ratio', 'update:ratio1', 'update:ratio2', 'update:ratiosX', 'update:ratiosY', 'update:drawerWidth', 'update:afloat']


window.log = []
window.renderErrors = []
Vue.config.errorHandler = (err) => {
    window.renderErrors.push(String(err && err.message))
}


window.mountCase = (list) => {
    if (window.vm) {
        window.vm.$destroy()
    }
    document.body.innerHTML = '<div id="app"></div>'
    window.scrollTo(0, 0)
    window.log = []
    window.renderErrors = []
    window.delays.length = 0
    window.listRaw = list

    window.vm = new Vue({
        el: '#app',
        data: {
            list,
        },
        methods: {
            onEvent: function(k, name, v) {
                window.log.push({ k, name, v })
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
                let setup = SETUPS[c.comp] ? SETUPS[c.comp](h, c.props) : {}
                return h('div', { attrs: { id: `n${k}` }, style: { padding: '15px 0px' }, key: k }, [
                    h(comps[c.comp], { ref: `r${k}`, props: { ...c.props }, on, ...setup }),
                ])
            }))
        },
    })
}


//setProps, 由原陣列取用而不經window.vm.list: 對拍用之改前副本中, WColorPickHsv於渲染期間送出input, 此時讀取父層之響應式屬性會使子元件之計算屬性依賴父層清單, 回寫後即反覆重算(現行版不於渲染期間送出, 見規則帳本R-CS-HSVEMIT)
window.setProps = (k, o) => {
    let c = window.listRaw[k]
    window.listRaw.splice(k, 1, { ...c, props: { ...c.props, ...o } })
}


window.refOf = (k) => window.vm.$refs[`r${k}`]


//htmlOf, 移除scoped樣式之data-v, 並清空逐次隨機之偵測識別碼(ev-resize, ev-mutation, ev-visible, ev-ripple)與拖曳識別碼(draggroup, dragid)
window.htmlOf = (k) => document.getElementById(`n${k}`).innerHTML
    .replace(/ data-v-[0-9a-f]+(="")?/g, '')
    .replace(/ (ev-[a-z]+|draggroup|dragid)="[^"]*"/g, ' $1=""')


//READYS, 內容須非同步載入者, 判斷是否已載入完成
let READYS = {
    WImageCascading: (ele, props) => ele.querySelectorAll('img').length === props.images.length,
}
window.readyAll = () => window.vm.list.every((c, k) => !READYS[c.comp] || READYS[c.comp](document.getElementById(`n${k}`), c.props))


//transOf, 選擇器所指元素及其後代之計算後過場時間(秒, 去重)
window.transOf = (selector) => {
    let ele = document.querySelector(selector)
    return ele ? [...new Set([ele, ...ele.querySelectorAll('*')].map((e) => parseFloat(getComputedStyle(e).transitionDuration)))] : []
}


window.probeOf = (k) => {
    let fun = PROBES[window.vm.list[k].comp]
    return fun ? fun(window.refOf(k), k) : window.htmlOf(k)
}


window.snapAll = () => window.vm.list.map((c, k) => window.probeOf(k)).join('')
