import Vue from 'vue'
import WPanelScale from '@src/components/WPanelScale.vue'


//e2e-entry-panelScale: e2e-panelScale.test.mjs之測試頁入口, 掛載WPanelScale
//  內容為區塊(data-testid='box'), 尺寸由data.boxWidth、data.boxHeight決定(預設200x100, flow-root使子元素外距不穿出); 內含按鈕(data-testid='inner', 80x30)供驗證縮放後可點擊
//  cfg.content='text'時改為量測換行用之長文字(data-testid='text')
//  data-testid='after'為緊接於組件之後之區塊, 用以驗證組件於版面所佔之尺寸
//  window.mountCase({ scale, content }), window.setProps({ scale, boxWidth, boxHeight }); window.clicks記錄內部按鈕點擊次數


let vm = null

window.clicks = 0

window.mountCase = async (cfg = {}) => {
    window.clicks = 0
    let data = {
        giveScale: cfg.scale !== undefined,
        scale: cfg.scale,
        boxWidth: 200,
        boxHeight: 100,
        content: cfg.content || 'box',
        longText: Array.from({ length: 60 }, (_, i) => `word${i}`).join(' '),
    }
    let elRoot = document.createElement('div')
    document.body.appendChild(elRoot)
    vm = new Vue({
        components: { 'w-panel-scale': WPanelScale },
        data() {
            return data
        },
        methods: {
            onClick() {
                window.clicks += 1
            },
        },
        computed: {
            attrs() {
                return this.giveScale ? { scale: this.scale } : {}
            },
        },
        template: `
            <div style="padding:20px; font-family:sans-serif;">
                <w-panel-scale v-bind="attrs">
                    <div v-if="content==='box'" data-testid="box" :style="'display:flow-root; width:' + boxWidth + 'px; height:' + boxHeight + 'px; background:#eee;'">
                        <button data-testid="inner" style="display:block; width:80px; height:30px; margin:10px;" @click="onClick">inner</button>
                    </div>
                    <div v-else data-testid="text">{{longText}}</div>
                </w-panel-scale>
                <div data-testid="after" style="height:10px; background:#000;"></div>
            </div>
        `,
    }).$mount(elRoot)
    await Vue.nextTick()
    await Vue.nextTick()
}

window.setProps = async (props) => {
    for (let key of Object.keys(props)) {
        vm.$set(vm, key, props[key])
    }
    await Vue.nextTick()
    await Vue.nextTick()
}
