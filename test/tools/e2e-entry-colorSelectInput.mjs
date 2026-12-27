import Vue from 'vue'
import WColorSelectInput from '@src/components/WColorSelectInput.vue'


//e2e-entry-colorSelectInput: 供unit-colorSelectInput.test.mjs打包, 在真瀏覽器單獨掛載WColorSelectInput(@src為待測之src資料夾, 預設工作區之src)
//  window.mountCase(cfg): 清空頁面後掛載, cfg鍵:
//    props: 只含欲給之props, 未列者不傳入
//    mode: 父層對input事件之處置, 'sync'立即回寫value(同v-model, 預設), 'fixed'不採用, 'delay'待window.adopt()時才回寫最後一次之值, 'late'於30ms後回寫該次之值, 'rewrite'立即以cfg.to取代, 'once'只立即回寫下一次之值其後不採用(執行中可改window.vm.mode)
//    to: mode為'rewrite'時所回寫之值
//  window.setProps(o): 改寫props; window.log: input事件之值
//  window.putAll([[i, text], ...]): 於同一個同步區段內依序改寫第i個數值框之文字並派發input事件, 使元件於同一輪內連續改變
//  window.look(): 數值框之文字(前4個為RGBA, 後4個為HSVA)、滑桿之球位置比例、焦點所在之數值框
//  window.boxes(): 各數值框{ width, over }, width為其外框寬, over為文字超出可視寬之px


window.log = []


window.mountCase = (cfg = {}) => {
    if (window.vm) {
        window.vm.$destroy()
    }
    document.body.innerHTML = '<div id="app"></div>'
    window.log = []
    window.last = undefined
    window.vm = new Vue({
        el: '#app',
        components: { WColorSelectInput },
        data: {
            props: cfg.props || {},
            mode: cfg.mode || 'sync',
            to: cfg.to,
        },
        methods: {
            onInput: function(v) {
                window.log.push(v)
                window.last = v
                if (this.mode === 'sync') {
                    window.setProps({ value: v })
                }
                else if (this.mode === 'late') {
                    setTimeout(() => window.setProps({ value: v }), 30)
                }
                else if (this.mode === 'once') {
                    window.setProps({ value: v })
                    this.mode = 'fixed'
                }
                else if (this.mode === 'rewrite') {
                    window.setProps({ value: this.to })
                }
            },
        },
        template: `
            <div id="host" style="padding:20px;">
                <WColorSelectInput v-bind="props" @input="onInput"></WColorSelectInput>
            </div>
        `,
    })
}


window.setProps = (o) => {
    window.vm.props = { ...window.vm.props, ...o }
}


window.adopt = () => window.setProps({ value: window.last })


let inputs = () => Array.from(document.querySelectorAll('#host input'))


window.putAll = (list) => {
    for (let [i, text] of list) {
        let e = inputs()[i]
        e.value = text
        e.dispatchEvent(new Event('input', { bubbles: true }))
    }
}


//snapAll, 整個元件之HTML與各框文字; 提示框顯示過後其箭頭會留下空的style屬性, 與無此屬性相同故去除
window.snapAll = () => document.getElementById('host').outerHTML.replaceAll(' style=""', '') + inputs().map((e) => e.value).join()


window.look = () => ({
    texts: inputs().map((e) => e.value),
    focus: inputs().indexOf(document.activeElement),
})


window.boxes = () => inputs().filter((e) => e.offsetWidth > 0).map((e) => {
    let box = e.closest('[changefocused]')
    return { text: e.value, width: box.getBoundingClientRect().width, over: e.scrollWidth - e.clientWidth }
})


//modeAt, 數值模式切換鈕之中心
window.modeAt = (name) => {
    let e = Array.from(document.querySelectorAll('#host .WButtonChipBtn')).find((v) => v.textContent.trim() === name)
    let q = e.getBoundingClientRect()
    return [q.left + q.width / 2, q.top + q.height / 2]
}


//barAt, 第i條滑桿(顯示中者)之範圍與其球之中心x
window.barAt = (i) => {
    let e = Array.from(document.querySelectorAll('#host [style*="touch-action: none"]')).filter((v) => v.offsetWidth > 0)[i]
    let q = e.getBoundingClientRect()
    return { x: q.left, y: q.top, w: q.width, h: q.height }
}
