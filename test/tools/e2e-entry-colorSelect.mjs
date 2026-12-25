import Vue from 'vue'
import WColorSelect from '@src/components/WColorSelect.vue'
import WDialog from '@src/components/WDialog.vue'


//e2e-entry-colorSelect: 供unit-colorSelect.test.mjs與e2e-colorSelect.test.mjs打包, 在真瀏覽器掛載WColorSelect(@src為待測之src資料夾, 預設工作區之src)
//  window.mountCase(cfg): 清空頁面後掛載, cfg鍵:
//    list: 各實例之props物件陣列(只含欲給之props, 未列者不傳入), 預設[{}](單一實例); 第k個置於#cs<k>
//    eyeDropper: 是否放置螢幕取色替身, 預設true; false時移除window.EyeDropper
//    hostStyle: 外層附加樣式; itemStyle: 各實例外框附加樣式
//    dialog: 是否置於WDialog內, 預設false; window.vm.dialog為其開關
//  父層: input事件之值回寫至該實例之value(同v-model), update:type回寫至type(同.sync)
//  window.vm: 根實例(vm.list為各實例之props); window.setProps(k, o)、window.unsetProps(k, keys): 改寫或移除第k個實例之props
//  window.log: 元件事件[{ k, name, v }]
//  window.keys: 冒泡至window之按鍵['<鍵>:<是否已preventDefault>']
//  window.tips(): 顯示中之提示窗文字(彈窗本體除外); window.stopOf(): 焦點所在之'<角色或類型>:<名稱>'
//  window.eyes: 螢幕取色替身之各次啟動[{ signal, resolve, reject }]; window.eyeState(): 各次是否帶signal與是否已中止
//  window.panelOf(k): 第k個實例之彈窗本體(.WPopperFix); window.htmlTrigger(k)、window.htmlPanel(k): 觸發區與彈窗之正規化HTML(彈窗未顯示時內容為空殼)
//  window.colorsOf(k): 觸發區與彈窗各部位之計算後顏色; window.innerProps(k): 彈窗內各內層元件所收到之props(兩者之彈窗部分限分區版面)
//  window.areaOf(k): 分區版面之選擇區(色域版)之現況{ color, at }, color為其自身之顏色, at為色域、色相、透明度三游標位置之比例
//  window.flatOf(k): 直式版面(panelMode為'flat')之現況, 彈窗未顯示或非直式版面時為null


window.log = []
window.eyes = []
window.keys = []
window.addEventListener('keydown', (ev) => window.keys.push(`${ev.key}:${ev.defaultPrevented}`))


//EyeDropperStub, 螢幕取色替身: open()回傳之promise由測試以window.eyes[i].resolve或reject放行, 不自行結束(signal中止亦不自動拒絕, 供驗證遲到之回傳)
function EyeDropperStub() {
    this.open = (opt) => {
        return new Promise((resolve, reject) => {
            window.eyes.push({ signal: opt ? opt.signal : undefined, resolve, reject })
        })
    }
}


window.eyeState = () => window.eyes.map((e) => ({ hasSignal: !!e.signal, aborted: !!(e.signal && e.signal.aborted) }))


window.mountCase = (cfg = {}) => {
    if (window.vm) {
        window.vm.$destroy()
    }
    document.body.innerHTML = '<div id="app"></div>'
    window.scrollTo(0, 0)
    window.log = []
    window.eyes = []
    window.keys = []
    if (cfg.eyeDropper === false) {
        delete window.EyeDropper
    }
    else {
        window.EyeDropper = EyeDropperStub
    }

    window.vm = new Vue({
        el: '#app',
        components: { WColorSelect, WDialog },
        data: {
            list: cfg.list || [{}],
            hostStyle: cfg.hostStyle || '',
            itemStyle: cfg.itemStyle || '',
            alive: true,
            useDialog: cfg.dialog === true,
            dialog: cfg.dialog === true,
        },
        methods: {
            onInput: function(k, v) {
                window.log.push({ k, name: 'input', v })
                window.setProps(k, { value: v })
            },
            onType: function(k, v) {
                window.log.push({ k, name: 'update:type', v })
                window.setProps(k, { type: v })
            },
        },
        template: `
            <div :style="'padding:20px; display:flex; ' + hostStyle">
                <WDialog :show.sync="dialog" :title="'Dialog'" v-if="useDialog">
                    <template v-slot:content>
                        <div v-for="(c,k) in list" :key="k" :id="'cs'+k" style="padding:20px;">
                            <WColorSelect
                                ref="cs"
                                v-bind="c"
                                @input="(v)=>{onInput(k,v)}"
                                @update:type="(v)=>{onType(k,v)}"
                            ></WColorSelect>
                        </div>
                    </template>
                </WDialog>
                <template v-else>
                    <div v-for="(c,k) in list" :key="k" :id="'cs'+k" :style="'padding-right:200px; ' + itemStyle">
                        <WColorSelect
                            ref="cs"
                            v-if="alive"
                            v-bind="c"
                            @input="(v)=>{onInput(k,v)}"
                            @update:type="(v)=>{onType(k,v)}"
                        ></WColorSelect>
                    </div>
                </template>
            </div>
        `,
    })
}


window.setProps = (k, o) => {
    window.vm.$set(window.vm.list, k, { ...window.vm.list[k], ...o })
}


window.unsetProps = (k, keys) => {
    let c = { ...window.vm.list[k] }
    keys.forEach((key) => {
        delete c[key]
    })
    window.vm.$set(window.vm.list, k, c)
}


//findAll, 取元件vm之子孫中由檔名name.vue而來者
let findAll = (vm, name) => {
    let r = []
    vm.$children.forEach((c) => {
        let f = c.$options.__file || ''
        if (f.endsWith(`/${name}.vue`)) {
            r.push(c)
        }
        r = r.concat(findAll(c, name))
    })
    return r
}


window.panelOf = (k) => findAll(window.vm.$refs.cs[k], 'WTooltip')[0].$refs.divContent


//norm, 移除逐次產生或與元件輸出無關之屬性: scoped樣式之data-v、漣漪識別碼ev-ripple, 以及原誤寫於樣板而無作用之_borderColor*三屬性; 尺寸偵測指令之識別碼ev-resize亦為逐次隨機, 只清空其值
let norm = (h) => h
    .replace(/ data-v-[0-9a-f]+(="")?/g, '')
    .replace(/ ev-ripple="[^"]*"/g, '')
    .replace(/ ev-resize="[^"]*"/g, ' ev-resize=""')
    .replace(/ _bordercolor(hover|active)?="[^"]*"/gi, '')


window.htmlTrigger = (k) => norm(document.getElementById(`cs${k}`).firstElementChild.outerHTML)


window.htmlPanel = (k) => norm(window.panelOf(k).outerHTML)


window.tips = () => Array.from(document.querySelectorAll('.WPopperFix'))
    .filter((e) => !window.vm.list.some((c, k) => window.panelOf(k) === e) && window.getComputedStyle(e).display !== 'none')
    .map((e) => e.textContent.trim())


window.stopOf = () => {
    let e = document.activeElement
    if (e === document.body) {
        return 'body'
    }
    if (e.closest('.WTooltipTrigger') === e) {
        return 'trigger'
    }
    let kind = e.getAttribute('role') || (e.type && e.tagName === 'INPUT' ? e.type : e.tagName.toLowerCase())
    let name = e.getAttribute('aria-label') || (e.type === 'radio' ? e.parentElement : e).textContent.trim()
    return `${kind}:${name}`
}


//snapAll, 全部實例之觸發區與彈窗, 供settlePage判定靜止
window.snapAll = () => window.vm.list.map((c, k) => ((window.vm.$refs.cs || [])[k] ? window.htmlTrigger(k) + window.htmlPanel(k) : '')).join('')


//ctOf, 彈窗內容容器(含最小高度樣式者)
let ctOf = (k) => window.panelOf(k).querySelector('[style*="min-height"]')


window.ctOf = ctOf


window.colorsOf = (k) => {
    let css = (e, p) => window.getComputedStyle(e)[p]
    let r = {}

    //觸發區: 色塊與文字
    let trg = document.getElementById(`cs${k}`).querySelector('.WTooltipTrigger')
    let row = trg.querySelector('[style*="align-items"]')
    r.blockBorder = css(row.children[0], 'borderTopColor')
    r.blockSize = `${css(row.children[0], 'width')}/${css(row.children[0], 'height')}`
    r.block = css(row.children[0], 'backgroundColor')
    r.text = row.children[2] ? css(row.children[2], 'color') : null
    r.outline = css(trg, 'outlineColor')

    //彈窗
    let ct = ctOf(k)
    if (!ct) {
        return r
    }
    let tool = ct.children[0]
    r.popup = css(ct.parentElement, 'backgroundColor')
    r.panel = css(ct, 'backgroundColor')
    r.scheme = css(ct, 'colorScheme')
    r.tool = css(tool, 'backgroundColor')
    r.toolPadding = css(tool, 'paddingLeft')
    r.toolBorder = css(tool, 'borderBottomColor')
    r.icons = Array.from(tool.querySelectorAll('svg')).map((e) => css(e.querySelector('path') || e, 'fill'))
    let blocks = tool.lastElementChild.firstElementChild
    r.panelBlockBorder = css(blocks, 'borderTopColor')
    r.panelBlocks = Array.from(blocks.children).map((e) => css(e, 'backgroundColor'))
    r.panelBlockSize = css(blocks.children[0], 'width')
    return r
}


window.areaOf = (k) => {
    let vm = findAll(window.vm.$refs.cs[k], 'WColorSelectPanelHsva')[0]
    return {
        color: vm.valueTrans,
        at: findAll(vm, 'WPickSurface').map((c) => [c.locLeft / (c.width - 1), c.locTop / (c.height - 1)].map((v) => Number(v.toFixed(2)))),
    }
}


//flatOf, 直式版面之現況: 滑桿(含色域)、輸入框、單選項目、原色與新色、取色鈕、焦點所在停點
window.flatOf = (k) => {
    let ct = ctOf(k)
    let root = ct ? ct.querySelector('.WColorSelectFlatCore') : null
    if (!root) {
        return null
    }
    let css = (e, p) => window.getComputedStyle(e)[p]
    let attr = (e, n) => e.getAttribute(`aria-${n}`)
    let nameOf = (e) => attr(e, 'label') || (e.type === 'radio' ? e.parentElement.textContent.trim() : e.textContent.trim())
    let r = { sliders: {}, inputs: {}, radios: {}, checked: [] }
    root.querySelectorAll('[role="slider"]').forEach((e) => {
        r.sliders[nameOf(e)] = Number(attr(e, 'valuenow'))
    })
    root.querySelectorAll('input:not([type="radio"])').forEach((e) => {
        r.inputs[nameOf(e)] = e.value + (attr(e, 'invalid') === 'true' ? ' (invalid)' : '')
    })
    root.querySelectorAll('input[type="radio"]').forEach((e) => {
        r.radios[nameOf(e)] = e.checked
        if (e.checked) {
            r.checked.push(nameOf(e))
        }
    })
    //原色與新色: 工具列末項之兩層底色中之第一層
    r.blocks = Array.from(root.firstElementChild.lastElementChild.querySelectorAll('.WTooltipTrigger > div')).map((e) => css(e, 'backgroundImage').match(/rgba?\([^)]*\)/)[0])
    let field = root.querySelector('[aria-valuetext]')
    r.valuetext = field ? attr(field, 'valuetext') : null
    let eye = root.querySelector('button')
    r.eye = eye ? { busy: attr(eye, 'busy'), disabled: attr(eye, 'disabled') } : null
    let act = document.activeElement
    r.focus = root.contains(act) ? nameOf(act) : (act === document.body ? 'body' : 'outside')
    return r
}


//innerProps, 彈窗內數值區(WColorSelectInput)、確認鈕(WButtonChip)、選色區(WColorSelectPanel)、直式版面(WColorSelectFlatCore)與工具列圖示(WIcon)所收到之props
window.innerProps = (k) => {
    let vm = window.vm.$refs.cs[k]
    let pick = (c) => (c ? JSON.parse(JSON.stringify(c.$props)) : null)
    let btns = findAll(vm, 'WButtonChip')
    return {
        input: pick(findAll(vm, 'WColorSelectInput')[0]),
        panel: pick(findAll(vm, 'WColorSelectPanel')[0]),
        flat: pick(findAll(vm, 'WColorSelectFlatCore')[0]),
        btn: pick(btns[btns.length - 1]),
        icons: findAll(vm, 'WIcon').slice(0, 3).map(pick),
        popup: pick(findAll(vm, 'WPopup')[0]),
    }
}
