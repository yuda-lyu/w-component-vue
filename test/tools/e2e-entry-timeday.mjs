import Vue from 'vue'
import WTimeday from '@src/components/WTimeday.vue'


//e2e-entry-timeday: e2e-timeday.test.mjs之測試頁(@src為待測之src資料夾, 預設工作區之src), 以window.mountCase(cfg)掛載WTimeday
//  cfg.value: 初始value
//  window.setValue(v): 父層改變value, 等Vue重繪完成
//  window.inputs: 元件發出之input事件值(依序)
//  window.focused: 元件發出之update:focused事件值(依序)
//  window.readPanel(): 讀取彈窗(日檢視)之標頭、星期列、日格; 彈窗未開啟或非日檢視時回傳null


window.inputs = []
window.focused = []


window.mountCase = function(cfg) {
    let el = document.createElement('div')
    document.body.appendChild(el)
    window.vm = new Vue({
        components: {
            WTimeday,
        },
        el,
        template: `
            <div style="padding:20px;">
                <w-timeday
                    :value="value"
                    labelContentForDay="tdpanel"
                    @input="onInput"
                    @update:focused="onFocused"
                ></w-timeday>
            </div>
        `,
        data: function() {
            return {
                value: cfg.value,
            }
        },
        methods: {
            onInput: function(v) {
                window.inputs.push(v)
                this.value = v
            },
            onFocused: function(b) {
                window.focused.push(b)
            },
        },
    })
}


window.setValue = async function(v) {
    window.vm.value = v
    await Vue.nextTick()
    await Vue.nextTick()
}


function panel() {
    return document.querySelector('.WPopperFix[wtlp="tdpanel"]')
}


window.readPanel = function() {
    let pop = panel()
    if (!pop) {
        return null
    }
    let divs = Array.from(pop.querySelectorAll('div'))
    let grids = divs.filter((d) => d.style.gridTemplateColumns === 'repeat(7, 1fr)')
    let prev = divs.find((d) => d.children.length === 0 && d.textContent.trim() === '‹')
    if (grids.length !== 2 || !prev) {
        return null
    }
    let cells = Array.from(grids[1].children)
    let selected = []
    let days = cells.map((c) => {
        let inner = c.firstElementChild
        if (!inner) {
            return ''
        }
        let t = inner.textContent.trim()
        if (inner.style.backgroundColor !== '') {
            selected.push(t)
        }
        return t
    })
    return {
        header: prev.nextElementSibling.textContent.trim(),
        weekdays: Array.from(grids[0].children).map((c) => c.textContent.trim()),
        days,
        selected,
    }
}


//點日檢視標頭之上月(‹)或下月(›)
window.clickArrow = async function(ch) {
    let pop = panel()
    let a = Array.from(pop.querySelectorAll('div')).find((d) => d.children.length === 0 && d.textContent.trim() === ch)
    a.click()
    await Vue.nextTick()
}


window.triggerText = function() {
    return document.querySelector('[timedaycore="day"]').textContent.trim()
}
