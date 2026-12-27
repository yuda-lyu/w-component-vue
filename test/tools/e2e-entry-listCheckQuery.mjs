import Vue from 'vue'
import WListCheck from '@src/components/WListCheck.vue'
import WListRadio from '@src/components/WListRadio.vue'


//e2e-entry-listCheckQuery: e2e-listCheckQuery.test.mjs之測試頁(@src為待測之src資料夾), 以window.mountCase(cfg)掛載單一WListCheck或WListRadio
//  cfg: { comp, items, value, query, props }; 父層以v-model回寫value, props為其他參數
//  window.log: 依序記錄click之訊息與input之值; window.rows(): 目前顯示之各列[文字, 核選圖標之路徑]


let comps = { WListCheck, WListRadio }


window.log = []


window.rows = () => [...document.querySelectorAll('.WCheckbox')].map((e) => {
    //由核選框往上至含有項目文字之層, 即該列
    let row = e.parentNode
    while (row && row.innerText.trim() === '') {
        row = row.parentNode
    }
    return [row.innerText.trim().replace(/\s+/g, ' '), e.querySelector('svg path').getAttribute('d')]
})


window.mountCase = (cfg) => {
    let el = document.createElement('div')
    document.body.appendChild(el)
    window.vm = new Vue({
        components: { cmp: comps[cfg.comp] },
        data: {
            items: cfg.items,
            value: cfg.value,
            query: cfg.query,
            more: cfg.props || {},
        },
        methods: {
            onClick: function(msg) {
                window.log.push(['click', JSON.parse(JSON.stringify(msg))])
            },
            onInput: function(v) {
                window.log.push(['input', JSON.parse(JSON.stringify(v))])
                this.value = v
            },
        },
        template: `
            <div style="width:300px; height:300px;">
                <cmp style="width:300px; height:300px;" :items="items" :value="value" :enableQuery="true" :query="query" v-bind="more" @click="onClick" @input="onInput"></cmp>
            </div>
        `,
    }).$mount(el)
}
