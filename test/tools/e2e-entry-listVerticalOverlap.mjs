import Vue from 'vue'
import WListVertical from '@src/components/WListVertical.vue'


//e2e-entry-listVerticalOverlap: e2e-listVerticalOverlap.test.mjs之測試頁(@src為待測之src資料夾, 預設工作區之src), 以window.mountCase(cfg)掛載單一WListVertical情境
//  cfg.initQuery: 初始query; cfg.afterMount: 掛載後(父層mounted之$nextTick內)父層將query改為之值, undefined為不改
//  cfg.filterMode: 'async'為async之funFilter(每次呼叫回傳一個由測試手動決定何時、以何值解決之Promise, 不用計時器, 故完成之先後由測試完全決定), 'none'為不給funFilter(內建關鍵字過濾)
//  window.pending: 依序記錄每次funFilter呼叫之{ item, resolve }; window.answer(i, b): 以布林b解決第i次呼叫並排空微任務佇列, 回傳當下之呼叫總數
//  window.drain(from, rule): 自第from次呼叫起, 依rule(項目→布林)逐次解決, 直到不再有新呼叫
//  window.readItems(): 清單目前顯示之項目文字(依序)


window.pending = []

window.mountCase = function(cfg) {
    let el = document.createElement('div')
    document.body.appendChild(el)
    window.vm = new Vue({
        components: { WListVertical },
        data: {
            query: cfg.initQuery,
            items: ['apple', 'banana', 'xylophone'],
        },
        methods: {
            funFilter: function(v) {
                return new Promise((resolve) => {
                    window.pending.push({ item: v, resolve })
                })
            },
        },
        mounted: function() {
            if (cfg.afterMount !== undefined) {
                this.$nextTick(() => {
                    this.query = cfg.afterMount
                })
            }
        },
        computed: {
            useFun: function() {
                return cfg.filterMode === 'async' ? this.funFilter : null
            },
        },
        template: `
            <div id="host" style="width:300px; height:300px;">
                <WListVertical :items="items" :query="query" :funFilter="useFun" style="width:300px; height:300px;"></WListVertical>
            </div>
        `,
    }).$mount(el)
}

//排空微任務佇列(Vue之nextTick與await之接續皆為微任務)
let flush = async () => {
    for (let k = 0; k < 30; k++) {
        await Promise.resolve()
    }
}

window.answer = async function(i, b) {
    window.pending[i].resolve(b)
    await flush()
    return window.pending.length
}

window.drain = async function(from, rule) {
    let i = from
    while (i < window.pending.length) {
        await window.answer(i, rule[window.pending[i].item] === true)
        i++
    }
    return window.pending.length
}

window.readItems = function() {
    return document.querySelector('#host').innerText.split('\n').map((s) => s.trim()).filter((s) => s !== '')
}
