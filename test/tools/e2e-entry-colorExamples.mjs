import Vue from 'vue'
import AppZoneWColorSelect from '@src/AppZoneWColorSelect.vue'
import AppZoneWTooltip from '@src/AppZoneWTooltip.vue'
import AppZoneWPopup from '@src/AppZoneWPopup.vue'


//e2e-entry-colorExamples: 供e2e-colorExamples.test.mjs打包, 掛載範例頁(使用者實際操作之畫面)
//  window.mountExample(name): 清空頁面後掛載指定之範例頁, name為WColorSelect、WTooltip或WPopup


let pages = {
    WColorSelect: AppZoneWColorSelect,
    WTooltip: AppZoneWTooltip,
    WPopup: AppZoneWPopup,
}


window.mountExample = (name) => {
    if (window.vm) {
        window.vm.$destroy()
    }
    document.body.innerHTML = '<div id="app"></div>'
    window.scrollTo(0, 0)
    window.vm = new Vue({
        el: '#app',
        render: (h) => h(pages[name]),
    })
}
