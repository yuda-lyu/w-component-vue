import Vue from 'vue'
import WListHorizontal from '@src/components/WListHorizontal.vue'


//e2e-entry-listHorizontal: 供unit-listHorizontal.test.mjs打包, 在真瀏覽器掛載WListHorizontal(@src為待測之src資料夾, 預設工作區之src)
//  window.mountCase(cfg): 清空頁面後掛載, cfg鍵:
//    items: 項目陣列; props: 其他props; sync: update:itemActive是否回寫至itemActive(同.sync), 預設true; hidden: 是否以display:none隱藏外層
//    tree: true時項目改為未經響應式處理之循環節點[{ text:'parent', children }, { text:'child', parent }], 作用項目為後者
//    slotKey: 有給時以slot item呈現項目, 只讀該欄位
//  window.vm: 根實例(items、props、hidden、alive、tree、other可改寫); #other為同頁另一元件, 呈現other
//  window.log: 元件事件[{ name, v }]
//  window.line(): 底線之{ left, width, same }, 取自行內樣式(過場之終值); same為是否仍為掛載時之同一元素, 無底線元素時為null
//  window.itemsAt(): 各項目之{ text, left, width }, 相對於清單左緣之實際範圍


window.log = []


//genTree, 產生循環節點
let genTree = () => {
    let p = { text: 'parent' }
    let c = { text: 'child', parent: p }
    p.children = [c]
    return [p, c]
}


let Other = {
    props: ['text'],
    template: '<div id="other">{{text}}</div>',
}


window.mountCase = (cfg) => {
    if (window.vm) {
        window.vm.$destroy()
    }
    document.body.innerHTML = '<div id="app"></div>'
    window.log = []

    window.vm = new Vue({
        el: '#app',
        components: { WListHorizontal, Other },
        data: {
            items: cfg.items || [],
            tree: !!cfg.tree,
            slotKey: cfg.slotKey || '',
            other: 'x',
            props: cfg.props || {},
            hidden: !!cfg.hidden,
            alive: true,
        },
        computed: {
            //useTree, 於computed內產生, 故不經響應式處理
            useTree: function() {
                return this.tree ? genTree() : null
            },
            binds: function() {
                return this.useTree ? { ...this.props, items: this.useTree, itemActive: this.useTree[1] } : { ...this.props, items: this.items }
            },
        },
        methods: {
            onEvent: function(name, v) {
                window.log.push({ name, v })
                if (name === 'update:itemActive' && cfg.sync !== false) {
                    this.props = { ...this.props, itemActive: v }
                }
            },
        },
        template: `
            <div style="padding:20px;">
                <div id="host" :style="hidden?'display:none;':''">
                    <WListHorizontal
                        ref="list"
                        v-if="alive"
                        v-bind="binds"
                        @click="(v)=>{onEvent('click',v)}"
                        @update:itemActive="(v)=>{onEvent('update:itemActive',v)}"
                    >
                        <template v-if="slotKey" v-slot:item="q"><b>{{ q.item[slotKey] }}</b></template>
                    </WListHorizontal>
                </div>
                <Other :text="other"></Other>
            </div>
        `,
    })
    window.first = lineEl()
}


let lineEl = () => document.querySelector('#host [style*="border-bottom"]')


window.line = () => {
    let e = lineEl()
    if (!e) {
        return null
    }
    return { left: parseFloat(e.style.left), width: parseFloat(e.style.paddingLeft), same: e === window.first }
}


window.itemsAt = () => {
    let box = document.querySelector('#host').firstElementChild.firstElementChild
    let x0 = box.getBoundingClientRect().left
    return Array.from(box.children).filter((e) => e !== lineEl()).map((e) => {
        let q = e.getBoundingClientRect()
        return { text: e.textContent.trim(), left: q.left - x0, width: q.width }
    })
}


window.snapAll = () => (document.querySelector('#host') ? document.querySelector('#host').innerHTML : '')
