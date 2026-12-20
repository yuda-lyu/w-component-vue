import Vue from 'vue'
import WGroupChipCheck from '@src/components/WGroupChipCheck.vue'
import WGroupChipRadio from '@src/components/WGroupChipRadio.vue'


//e2e-entry-groupChipScroll: 供unit-groupChipScroll.test.mjs打包, 在真瀏覽器掛載WGroupChipRadio與WGroupChipCheck
//  window.mountCase(cfg): 清空頁面後掛載, cfg鍵:
//    kind: 'radio'(預設)|'check'; n: 項目數; items: 直接給項目陣列(取代n); value: 初始值(未給: radio為null, check為[])
//    width: 外層寬px; hostStyle: 外層附加樣式; show: 外層v-show初值; bind: 傳給元件之其他props物件(未給即不傳)
//    detached: true時先掛載於未接上文件之節點, 由window.attach()接上
//  window.vm: 根實例(data含items、value、width、hostStyle、show、bind, 改值即改元件)
//  window.log: 元件事件與頁面點擊紀錄[{ name, v }]
//  window.geo(): 量測值; window.html(): 元件根元素之正規化outerHTML


window.log = []


window.mountCase = (cfg = {}) => {
    document.body.innerHTML = '<div id="app"></div>'
    window.scrollTo(0, 0)
    window.log = []

    let kind = cfg.kind || 'radio'
    let items = cfg.items
    if (!items) {
        items = []
        for (let i = 0; i < (cfg.n === undefined ? 12 : cfg.n); i++) {
            items.push(`項${i + 1}`)
        }
    }
    let value = cfg.value !== undefined ? cfg.value : (kind === 'check' ? [] : null)

    let opt = {
        components: { WGroupChipCheck, WGroupChipRadio },
        data: () => ({
            items,
            value,
            width: cfg.width === undefined ? 600 : cfg.width,
            hostStyle: cfg.hostStyle || '',
            show: cfg.show !== false,
            bind: cfg.bind || {},
            cmp: kind === 'check' ? 'WGroupChipCheck' : 'WGroupChipRadio',
        }),
        methods: {
            add: function(name, v) {
                window.log.push({ name, v })
            },
        },
        template: `
            <div style="padding:40px;">
                <div id="before" style="height:14px; padding-bottom:26px; font-size:12px;" @click="add('before', 1)">before content</div>
                <div id="host" :style="'width:' + width + 'px; ' + hostStyle" v-show="show">
                    <component
                        :is="cmp"
                        :items="items"
                        :value="value"
                        v-bind="bind"
                        @input="add('input', $event);value=$event"
                        @click="(a, b) => add('click', [a, b])"
                    ></component>
                </div>
                <div id="after" style="height:30px; padding-top:34px; font-size:12px;" @click="add('after', 1)">after content</div>
            </div>
        `,
    }

    if (cfg.detached) {
        let holder = document.createElement('div')
        window.vm = new Vue(opt).$mount()
        holder.appendChild(window.vm.$el)
        window.attach = () => {
            document.getElementById('app').appendChild(holder)
        }
        return
    }
    window.vm = new Vue({ el: '#app', ...opt })
}


let rect = (e) => {
    let q = e.getBoundingClientRect()
    return { left: q.left, top: q.top, right: q.right, bottom: q.bottom, width: q.width, height: q.height }
}


window.geo = () => {
    let host = document.getElementById('host')
    let root = host.firstElementChild
    let wrap = host.querySelector('.WGroupChipScroll')
    let chipsEle = Array.from(host.querySelectorAll('.WButtonChip'))
    let r = {
        host: rect(host),
        root: rect(root),
        before: rect(document.getElementById('before')),
        after: rect(document.getElementById('after')),
        chips: chipsEle.map((c) => rect(c)),
        chipText: chipsEle.map((c) => c.textContent.trim()),
        wrapStyle: null,
        rowStyle: null,
        wrap: null,
        outer: null,
        row: null,
        sl: null,
        sw: null,
        cw: null,
        barHeight: null,
        barTop: null,
    }
    if (wrap) {
        let row = chipsEle.length ? chipsEle[0].parentElement : wrap.querySelector('[style*="justify-content"]')
        let content = row.parentElement
        let shell = content.parentElement
        let outer = shell.parentElement
        let barX = outer.lastElementChild
        r.wrap = rect(wrap)
        r.wrapStyle = wrap.getAttribute('style')
        r.row = rect(row)
        r.rowStyle = row.getAttribute('style')
        r.outer = rect(outer)
        r.sl = shell.scrollLeft
        r.sw = shell.scrollWidth
        r.cw = shell.clientWidth
        r.barHeight = barX.getBoundingClientRect().height
        r.barTop = barX.getBoundingClientRect().top
    }
    return r
}


window.html = () => {
    let root = document.getElementById('host').firstElementChild
    return root.outerHTML.replace(/ data-v-[0-9a-f]+(="")?/g, '')
}


//window.propInfo(): 兩元件之scrollable與scrollAlign之型別與預設值(元件對外之props契約), 回傳可序列化之摘要
window.propInfo = () => {
    let r = {}
    let comps = [['check', WGroupChipCheck], ['radio', WGroupChipRadio]]
    comps.forEach(([k, c]) => {
        let p = c.props
        r[k] = {
            scrollable: { isBoolean: p.scrollable.type === Boolean, def: p.scrollable.default },
            scrollAlign: { isString: p.scrollAlign.type === String, def: p.scrollAlign.default },
        }
    })
    //內部元件WGroupChipScrollCore之props(預設值為工廠函式)
    let cp = WGroupChipCheck.components.WGroupChipScrollCore.props
    r.core = {
        shadows: cp.shadows.default(),
        actives: cp.actives.default(),
        align: { isString: cp.align.type === String, def: cp.align.default },
    }
    return r
}


//window.plainRender(hasChildren): 未啟用捲動時原樣渲染slot之功能型元件WGroupChipPlain, 其render於有子節點時回傳該子節點陣列, 無子節點(undefined)時回空陣列
window.plainRender = (hasChildren) => {
    let render = WGroupChipCheck.components.WGroupChipPlain.render
    let kids = ['a', 'b']
    let r = render(null, { children: hasChildren ? kids : undefined })
    return { isArray: Array.isArray(r), length: Array.isArray(r) ? r.length : -1, same: r === kids }
}
