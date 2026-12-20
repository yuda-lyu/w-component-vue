import Vue from 'vue'
import AppZoneWGroupChipRadio from '@src/AppZoneWGroupChipRadio.vue'
import AppZoneWGroupChipCheck from '@src/AppZoneWGroupChipCheck.vue'


//e2e-entry-groupChipScrollExamples: 供e2e-groupChipScroll.test.mjs打包, 掛載範例頁src/AppZoneWGroupChipRadio.vue與src/AppZoneWGroupChipCheck.vue(使用者實際操作之畫面)
//  兩頁依序掛載, 各以#radio、#check包住


let el = document.createElement('div')
document.body.appendChild(el)
window.vm = new Vue({
    render: (h) => h('div', [
        h('div', { attrs: { id: 'radio' } }, [h(AppZoneWGroupChipRadio)]),
        h('div', { attrs: { id: 'check' } }, [h(AppZoneWGroupChipCheck)]),
    ]),
}).$mount(el)
