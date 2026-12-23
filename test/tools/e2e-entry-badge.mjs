import Vue from 'vue'
import WBadge from '@src/components/WBadge.vue'


//e2e-entry-badge: e2e-badge.test.mjs之測試頁入口, 掛載WBadge, 插槽內容為固定尺寸100x40之區塊(data-testid='content'), 使幾何可由尺寸推算
//  window.mountCase({ props }), window.setProps(props); window.resizeCount記錄resize事件次數, window.lastResize記錄最後一次事件所附尺寸[寬,高]


let vm = null

window.resizeCount = 0

window.mountCase = async (cfg = {}) => {
    window.resizeCount = 0
    let elRoot = document.createElement('div')
    document.body.appendChild(elRoot)
    vm = new Vue({
        components: { 'w-badge': WBadge },
        data() {
            return { p: { ...(cfg.props || {}) } }
        },
        methods: {
            onResize(msg) {
                window.resizeCount += 1
                window.lastResize = msg && msg.snew ? [msg.snew.width, msg.snew.height] : null
            },
        },
        template: `
            <div style="padding:60px; font-family:sans-serif;">
                <w-badge v-bind="p" @resize="onResize">
                    <div data-testid="content" style="width:100px; height:40px; background:#eee;"></div>
                </w-badge>
            </div>
        `,
    }).$mount(elRoot)
    await Vue.nextTick()
    await Vue.nextTick()
}

window.setProps = async (props) => {
    for (let key of Object.keys(props)) {
        vm.$set(vm.p, key, props[key])
    }
    await Vue.nextTick()
    await Vue.nextTick()
}
