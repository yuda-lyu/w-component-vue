import assert from 'assert/strict'
import path from 'path'
import { createRequire } from 'module'
import { bundleEntry, removeBundle } from './tools/e2e-setup.mjs'


//unit-drawerNoWindow: WDrawer於沒有window之環境(如伺服端渲染)建立實例並計算其渲染結果(規則帳本二十一, R-DA-6)
//  打包為node模組直接建立實例, 不掛載、不經瀏覽器; 掛載時即開啟者之初始狀態須於此即為終值, 且不起輪詢(沒有$el可等)
//  W_SRC_DIR環境變數可指向修前或變異副本之src(分辨力驗證用)


let NAME = 'unit-drawerNoWindow'


describe(NAME, function() {
    this.timeout(180000)

    let lib = null
    before(async function() {
        this.timeout(600000)
        let srcDir = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : undefined
        let fp = await bundleEntry(NAME, 'test/tools/unit-entry-drawer.mjs', { srcDir, node: true })
        lib = createRequire(import.meta.url)(fp)
    })
    after(function() {
        removeBundle(NAME)
    })

    //create, 建立實例並算出其虛擬節點, 回傳根節點之state、半透明層有無、偵測層是否顯示、抽屜之位移與其間所起之計時器數; 有警告或錯誤者一併回傳
    let create = (propsData) => {
        let logs = []
        let timers = 0
        let { Vue, WDrawer } = lib
        let ori = { warnHandler: Vue.config.warnHandler, errorHandler: Vue.config.errorHandler, setInterval: globalThis.setInterval }
        Vue.config.warnHandler = (m) => logs.push(String(m))
        Vue.config.errorHandler = (e) => logs.push(String(e && e.message))
        globalThis.setInterval = (...args) => {
            timers++
            let t = ori.setInterval(...args)
            t.unref()
            return t
        }
        let vm = null
        try {
            vm = new (Vue.extend(WDrawer))({ propsData })
            let vn = vm._render()
            let layers = vn.children[0].children.filter((c) => c.tag)
            let detect = layers[layers.length - 1]
            let drawer = detect.children.find((c) => c.tag).children.find((c) => c.tag)
            return {
                state: vn.data.attrs.state,
                layers: layers.length,
                detect: detect.data.directives.find((d) => d.name === 'show').value,
                translateX: /translateX\((-?\d+)%\)/.exec(drawer.data.style)[1],
                logs,
                get timers() {
                    return timers
                },
                wait: async () => {
                    await new Promise((resolve) => setTimeout(resolve, 20)) //否定斷言之觀察窗: 輪詢於微任務內即起算
                    globalThis.setInterval = ori.setInterval
                },
                vm,
            }
        }
        finally {
            Vue.config.warnHandler = ori.warnHandler
            Vue.config.errorHandler = ori.errorHandler
        }
    }

    it('前提: 執行環境沒有window與document', function() {
        assert.equal(typeof window, 'undefined')
        assert.equal(typeof document, 'undefined')
    })

    for (let afloat of [false, true]) {
        for (let afloatByFix of [false, true]) {
            it(`value為true(afloat=${afloat}, afloatByFix=${afloatByFix}): 不拋錯, 初始渲染即為已開啟, 不起輪詢`, async function() {
                //修前: 紅(初始為hidden, 且輪詢等待$el). R-DA-6
                let r = create({ value: true, afloat, afloatByFix, dragDrawerWidth: true, autoSwitchToHide: true, autoSwitchToFloat: true })
                await r.wait()
                assert.deepEqual([r.state, r.layers, r.detect, r.translateX], ['opened', 3, true, '0'])
                assert.deepEqual(r.logs, [])
                assert.equal(r.timers, 0)
                r.vm.$destroy()
            })

            it(`value為false(afloat=${afloat}, afloatByFix=${afloatByFix}): 不拋錯, 初始渲染為已收合`, async function() {
                //修前: 綠, 守門. R-DA-6
                let r = create({ value: false, afloat, afloatByFix })
                await r.wait()
                assert.deepEqual([r.state, r.layers, r.detect, r.translateX], ['hidden', 2, false, '-100'])
                assert.deepEqual(r.logs, [])
                assert.equal(r.timers, 0)
                r.vm.$destroy()
            })
        }
    }

})
