import Vue from 'vue'
import WImageCascading from '@src/components/WImageCascading.vue'


//e2e-entry-imageCascading: e2e-imageCascading.test.mjs之測試頁(@src為待測之src資料夾), 以window.mountCase(cfg)掛載單一WImageCascading
//  cfg: { images, width, props }: width為外框寬度px, 其餘props原樣傳入
//  window.vm: 可改寫images、width、show(false即以v-if移除元件)
//  window.cards(): 目前顯示之圖片名稱, 依欄分組; window.hiddens(): body內供量測之隱藏容器數
//  window.renderErrors: Vue繪製與監看時之錯誤


window.renderErrors = []
Vue.config.errorHandler = (err) => {
    window.renderErrors.push(String(err && err.message))
}


window.mountCase = (cfg) => {
    let el = document.createElement('div')
    document.body.appendChild(el)
    window.vm = new Vue({
        components: { WImageCascading },
        data: {
            images: cfg.images,
            width: cfg.width,
            props: cfg.props || {},
            show: true,
        },
        template: `
            <div :style="{ width: width + 'px' }">
                <WImageCascading v-if="show" ref="cmp" :images="images" v-bind="props"></WImageCascading>
            </div>
        `,
    }).$mount(el)
}


window.cards = () => {
    let gs = new Map()
    document.querySelectorAll('.WImageCascadingCard').forEach((card) => {
        let col = card.parentNode
        if (!gs.has(col)) {
            gs.set(col, [])
        }
        gs.get(col).push(card.querySelector('input').value)
    })
    return [...gs.values()]
}


//cardWidth, 卡片寬度px, 供判定新寬度已生效
window.cardWidth = () => {
    let card = document.querySelector('.WImageCascadingCard')
    return card ? card.offsetWidth : 0
}


window.hiddens = () => document.querySelectorAll('body > [id^="img-g"]').length
