import Vue from 'vue'
import AppZoneWPanelScrolly from '@src/AppZoneWPanelScrolly.vue'


//e2e-entry-panelScrollyExamples: 供e2e-panelScrolly.test.mjs打包, 掛載範例頁src/AppZoneWPanelScrolly.vue(使用者實際操作之畫面)


let el = document.createElement('div')
document.body.appendChild(el)
window.vm = new Vue({
    render: (h) => h(AppZoneWPanelScrolly),
}).$mount(el)
