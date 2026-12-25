import path from 'path'
import assert from 'assert'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//unit-panelScrollyDirection: WPanelScrolly之水平與兩向捲動(direction為'x'、'xy'), 以及未給direction時之行為不變
//  真瀏覽器(headless)掛載, 見test/tools/e2e-entry-panelScrollyDirection.mjs; 預設以佔版面之原生捲軸啟動(launchBrowser之showScrollbars), 供驗證原生捲軸被裁掉
//  同步: 以元件尺寸、捲動量與事件數之快照連續500ms不變(大於元件同步鎖之300ms)判定靜止, 不以固定等待
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(修前副本、變異副本), 預設工作區之src, 不改動工作區


let NAME = 'unit-panelScrollyDirection'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null

//樣式字串之宣告集合(排序後以'; '相接): style屬性之序列化次序隨套用路徑而異(首次渲染依樣式字串之次序, 切換direction之更新依既有物件之次序), 故只比宣告之集合, 不比次序
let ns = (s) => s.split(';').map((x) => x.trim()).filter(Boolean).sort().join('; ')

//縱向版(未給direction)之外層樣式: 外層為overflow-x:clip(不可被捲動, Gitea #380; 修前為overflow-x:hidden), display:flow-root保留其區塊格式化脈絡
let OUTER_Y = ns('position: relative; width: 100%; overflow-x: clip; display: flow-root;')


describe(NAME, function() {
    this.timeout(180000)

    //bundleGate, 以替身waitFun打包之第二份測試頁, 供以閘門決定性地排定「捲動值待套用」期間
    let NAME_GATE = `${NAME}-gate`
    let bundle = null
    let bundleGate = null
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-panelScrollyDirection.mjs', { srcDir: SRC })
        bundleGate = await bundleEntry(NAME_GATE, 'test/tools/e2e-entry-panelScrollyDirection.mjs', {
            srcDir: SRC,
            alias: { 'wsemi/src/waitFun.mjs$': path.resolve('test/tools/e2e-stub-waitFun.mjs') },
        })
    })

    //browsers, 依捲軸顯示與否各共用一個瀏覽器, 每案另開context與頁面以隔離
    let browsers = {}
    after(async function() {
        this.timeout(600000)
        for (let b of Object.values(browsers)) {
            await b.close()
        }
        browsers = {}
        removeBundle(NAME)
        removeBundle(NAME_GATE)
    })

    let ctx = null
    let page = null
    let logs = null
    let open = async (opt = {}, useGate = false) => {
        let key = opt.showScrollbars === true ? 'bars' : 'overlay'
        if (!browsers[key]) {
            browsers[key] = await launchBrowser(opt)
        }
        let r = await openPage(browsers[key], useGate ? bundleGate : bundle)
        ctx = r.ctx
        page = r.page
        logs = r.logs
    }
    afterEach(async function() {
        this.timeout(600000)
        let l = logs
        logs = null
        if (ctx) {
            await ctx.close()
            ctx = null
        }
        if (l) {
            assert.deepStrictEqual(l, { warn: [], error: [], pageerror: [], external: [] })
        }
    })

    let settle = async () => {
        await page.evaluate(() => {
            window.__snap = null
        })
        await page.waitForFunction(() => {
            let v = JSON.stringify([window.vm.$refs.panel ? window.snap() : null, window.log.length])
            if (window.__snap !== v) {
                window.__snap = v
                window.__since = performance.now()
                return false
            }
            return performance.now() - window.__since >= 500
        }, null, { timeout: 20000, polling: 'raf' })
    }
    let mount = async (cfg) => {
        await page.evaluate((c) => window.mountCase(c), cfg)
        await settle()
    }
    let snap = () => page.evaluate(() => window.snap())
    let log = () => page.evaluate(() => window.log)
    let clearLog = () => page.evaluate(() => {
        window.log = []
    })
    let rectOf = (id) => page.evaluate((i) => {
        let q = document.getElementById(i).getBoundingClientRect()
        return { left: q.left, top: q.top, right: q.right, bottom: q.bottom, width: q.width, height: q.height }
    }, id)
    let set = async (key, v) => {
        await page.evaluate(({ key, v }) => {
            window.vm[key] = v
        }, { key, v })
        await settle()
    }
    let wheelAt = async (x, y, dx, dy) => {
        await page.mouse.move(x, y)
        await page.mouse.wheel(dx, dy)
        await settle()
    }
    let drag = async (x0, y0, x1, y1) => {
        await page.mouse.move(x0, y0)
        await page.mouse.down()
        await page.mouse.move(x1, y1, { steps: 8 })
        await page.mouse.up()
    }
    let pixels = async (pts) => {
        let buf = await page.screenshot({ type: 'png' })
        return await page.evaluate(async ({ b64, pts }) => {
            let img = new Image()
            img.src = `data:image/png;base64,${b64}`
            await img.decode()
            let cv = document.createElement('canvas')
            cv.width = img.width
            cv.height = img.height
            let g = cv.getContext('2d', { willReadFrequently: true })
            g.drawImage(img, 0, 0)
            return pts.map(([x, y]) => Array.from(g.getImageData(Math.floor(x), Math.floor(y), 1, 1).data.slice(0, 3)))
        }, { b64: buf.toString('base64'), pts })
    }
    let WHITE = [255, 255, 255]
    let RED = [255, 0, 0]
    let BLUE = [0, 0, 255]
    let emittedLeft = async () => (await log()).filter((e) => e.name === 'update:scrollLeft').map((e) => e.v)
    let emittedTop = async () => (await log()).filter((e) => e.name === 'update:scrollTop').map((e) => e.v)
    let scrollFrom = async () => (await log()).filter((e) => e.name === 'scroll').map((e) => e.v)
    let attrs = () => page.evaluate(() => {
        let core = window.core()
        let root = core.$el
        let shell = core.$refs.divShell
        return {
            panel: window.vm.$refs.panel.$el.getAttribute('style'),
            root: root.getAttribute('style'),
            hasTopAttr: root.hasAttribute('changescrolltop'),
            hasLeftAttr: root.hasAttribute('changescrollleft'),
            //外層之宣告集合(排序), 理由見檔首ns
            outer: shell.parentElement.getAttribute('style').split(';').map((x) => x.trim()).filter(Boolean).sort().join('; '),
            shell: shell.getAttribute('style'),
            content: core.$refs.divContent.getAttribute('style') || '',
            bars: root.querySelectorAll('.sb').length,
        }
    })


    describe('未給direction: 縱向版不變', function() {

        beforeEach(async function() {
            this.timeout(600000)
            await open({ showScrollbars: true })
        })

        it('根元素、外層、殼與內容之樣式同修前, 只有縱向捲軸, clipPadding不套用, 不發出update:scrollLeft', async function() {
            await mount({ rows: 5, height: 100, clipPadding: { top: 10, bottom: 14 } })
            let a = await attrs()
            assert.strictEqual(a.panel, 'height: 100px;')
            assert.strictEqual(a.root, 'box-sizing: content-box;')
            assert.strictEqual(a.hasTopAttr, true)
            assert.strictEqual(a.hasLeftAttr, false)
            assert.strictEqual(a.outer, OUTER_Y)
            let s = await snap()
            assert.strictEqual(a.shell, `position: relative; width: calc(100% + ${s.nativeW}px); height: 100px; box-sizing: content-box; overflow: hidden scroll;`)
            assert.strictEqual(a.content, '')
            assert.strictEqual(a.bars, 1)
            assert.strictEqual(s.barL, null)
            await set('scrollTop', 40)
            assert.strictEqual((await snap()).st, 40)
            assert.deepStrictEqual(await emittedLeft(), [])
            let infor = (await log()).filter((e) => e.name === 'change-infor')
            assert.ok(infor.length > 0)
            assert.strictEqual(infor.every((e) => e.v.cw === undefined && e.v.sli === undefined), true)
        })

        it('direction為未列之值者視為y', async function() {
            await mount({ rows: 5, height: 100, direction: 'X' })
            let a = await attrs()
            assert.strictEqual(a.outer, OUTER_Y)
            assert.strictEqual(a.bars, 1)
            assert.strictEqual(a.hasLeftAttr, false)
        })

        it('滾輪縱向捲動, 不轉橫捲', async function() {
            await mount({ rows: 5, height: 100 })
            let o = (await snap()).outer
            await wheelAt(o.left + 100, o.top + 30, 0, 60)
            let s = await snap()
            assert.deepStrictEqual([s.st, s.sl], [60, 0])
        })

        it('滑鼠拖縱向捲軸帶動內容並回寫, scroll事件來自bar', async function() {
            await mount({ rows: 5, height: 100 })
            let w = (await snap()).wrapY
            await clearLog()
            await drag(w.left + 4, w.top + 20, w.left + 4, w.top + 45)
            await settle()
            let s = await snap()
            assert.ok(s.st > 20, `st=${s.st}`)
            assert.deepStrictEqual([s.barT, s.vmTop], [s.st, s.st])
            assert.deepStrictEqual([...new Set(await scrollFrom())], ['bar'])
            assert.ok((await log()).filter((e) => e.name === 'scroll').every((e) => e.hasEv))
        })

        it('內容尺寸改變時不改寫捲軸之捲動量(同修前)', async function() {
            await mount({ rows: 5, height: 100 })
            //拖捲軸後300ms內之同步鎖在捲軸側(此處直接設定以免依賴時序), 其間內容端之捲動不帶動捲軸; 其後內容尺寸改變亦不對齊
            await page.evaluate(() => {
                window.core().mouseLoc = 'enter bar'
                window.core().$refs.divShell.scrollTop = 40
            })
            await settle()
            await set('rows', 6)
            let s = await snap()
            assert.deepStrictEqual([s.st, s.barT], [40, 0])
        })

        it('scrollToElement捲到子元素下緣貼可視區下緣, 不扣除不存在之水平捲軸', async function() {
            await mount({ rows: 5, height: 100 })
            await page.evaluate(() => window.vm.$refs.panel.scrollToElement(document.getElementById('item-4-1')))
            await settle()
            let c = await rectOf('item-4-1')
            assert.strictEqual(c.bottom, (await snap()).outer.bottom)
        })

    })


    describe('水平(direction=x)', function() {

        beforeEach(async function() {
            this.timeout(600000)
            await open({ showScrollbars: true })
        })

        it('原生水平捲軸被外層裁掉, 高度隨內容(不需給高度), 自訂水平捲軸之可捲範圍同內容', async function() {
            await mount({ direction: 'x', height: 0 })
            let s = await snap()
            //原生捲軸佔版面, 否則本案無從判定
            assert.ok(s.nativeH > 0, `nativeH=${s.nativeH}`)
            assert.strictEqual(s.shell.bottom - s.outer.bottom, s.nativeH)
            assert.strictEqual(s.outer.height, 40)
            assert.strictEqual(s.panel.height, 40)
            assert.strictEqual(s.panel.width, 300)
            assert.strictEqual(s.sw, 12 * 92)
            assert.deepStrictEqual([s.barSW - s.barCW, s.wrapX.height, s.wrapY], [s.sw - s.cw, 8, null])
            //外層下緣之下為原生捲軸所在處, 畫面上須為頁面底色
            let [p] = await pixels([[s.outer.left + 150, s.outer.bottom + 7]])
            assert.deepStrictEqual(p, WHITE)
        })

        it('滑鼠拖自訂捲軸帶動內容並回寫, 內容捲動帶動捲軸, scroll事件分barX與shell', async function() {
            await mount({ direction: 'x', height: 0 })
            let w = (await snap()).wrapX
            await clearLog()
            await drag(w.left + 30, w.top + 4, w.left + 90, w.top + 4)
            await settle()
            let s = await snap()
            assert.ok(s.sl > 100, `sl=${s.sl}`)
            assert.deepStrictEqual([s.barL, s.vmLeft], [s.sl, s.sl])
            assert.deepStrictEqual([...new Set(await scrollFrom())], ['barX'])
            assert.ok((await log()).filter((e) => e.name === 'scroll').every((e) => e.hasEv)) //scroll事件帶原生事件
            assert.deepStrictEqual(await emittedTop(), [])
            //內容端之捲動(觸控、觸控板)
            await clearLog()
            await page.evaluate(() => {
                window.core().$refs.divShell.scrollLeft = 60
            })
            await settle()
            s = await snap()
            assert.deepStrictEqual([s.sl, s.barL, s.vmLeft], [60, 60, 60])
            assert.deepStrictEqual(await scrollFrom(), ['shell'])
            assert.deepStrictEqual(await emittedLeft(), [60])
            let infor = (await log()).filter((e) => e.name === 'change-infor' && e.v.sln === 60)
            assert.ok(infor.length > 0)
            assert.deepStrictEqual([infor[0].v.cw, infor[0].v.cwe], [s.sw, s.sw - s.cw])
        })

        it('內容變寬時捲軸可捲範圍跟隨, 縮到放得下時捲軸收起且歸零', async function() {
            await mount({ direction: 'x', height: 0, n: 2 })
            let s = await snap()
            assert.deepStrictEqual([s.sw, s.wrapX.height], [s.cw, 0])
            await set('n', 20)
            s = await snap()
            assert.strictEqual(s.sw, 20 * 92)
            assert.deepStrictEqual([s.barSW - s.barCW, s.wrapX.height], [s.sw - s.cw, 8])
            await set('n', 12)
            s = await snap()
            assert.strictEqual(s.barSW, 12 * 92)
            await page.evaluate(() => {
                window.core().$refs.divShell.scrollLeft = 500
            })
            await settle()
            await set('n', 2)
            s = await snap()
            assert.deepStrictEqual([s.sl, s.barL, s.wrapX.height, s.vmLeft], [0, 0, 0, 0])
        })

        it('掛載時給定之scrollLeft套用於內容與捲軸且不回寫尚未套用之0, 其後改值亦套用', async function() {
            await mount({ direction: 'x', height: 0, scrollLeft: 200 })
            let s = await snap()
            assert.deepStrictEqual([s.sl, s.barL, s.vmLeft], [200, 200, 200])
            let e = await emittedLeft()
            assert.ok(e.length > 0 && e.every((v) => v === 200), JSON.stringify(e))
            await set('scrollLeft', 50)
            s = await snap()
            assert.deepStrictEqual([s.sl, s.barL, s.vmLeft], [50, 50, 50])
        })

        it('掛載後隨即改scrollLeft者以最後一次為準', async function() {
            await page.evaluate(() => {
                window.mountCase({ direction: 'x', height: 0, scrollLeft: 200 })
                window.vm.$nextTick(() => {
                    window.vm.scrollLeft = 30
                })
            })
            await settle()
            let s = await snap()
            assert.deepStrictEqual([s.sl, s.barL, s.vmLeft], [30, 30, 30])
        })

        it('單向之scrollLeft(父層不回寫)於使用者捲動後不被尺寸偵測拉回, 尺寸偵測照常回報目前值', async function() {
            await mount({ direction: 'x', height: 0, scrollLeft: 100, noEcho: true })
            await page.evaluate(() => {
                window.core().$refs.divShell.scrollLeft = 300
            })
            await settle()
            await clearLog()
            await page.evaluate(() => {
                document.getElementById('host').style.width = '280px'
            })
            await settle()
            let s = await snap()
            assert.deepStrictEqual([s.sl, s.barL, s.cw], [300, 300, 280])
            let e = await emittedLeft()
            assert.ok(e.length > 0 && e.every((v) => v === 300), JSON.stringify(e))
        })

        it('滾輪之縱向捲動轉為橫捲且不捲頁面, 達盡頭後由頁面接手', async function() {
            await mount({ direction: 'x', height: 0, pageTall: true })
            let o = (await snap()).outer
            await wheelAt(o.left + 100, o.top + 20, 0, 100)
            let s = await snap()
            assert.deepStrictEqual([s.sl, s.barL, s.vmLeft, s.pageY], [100, 100, 100, 0])
            await wheelAt(o.left + 100, o.top + 20, 0, 5000)
            s = await snap()
            assert.strictEqual(s.sl, s.sw - s.cw)
            await wheelAt(o.left + 100, o.top + 20, 0, 100)
            s = await snap()
            assert.strictEqual(s.sl, s.sw - s.cw)
            assert.ok(s.pageY > 0, `pageY=${s.pageY}`)
        })

        it('已在起點時向上滾輪由頁面接手, 無橫向可捲時滾輪亦不攔', async function() {
            await mount({ direction: 'x', height: 0, pageTall: true })
            await page.evaluate(() => window.scrollTo(0, 10))
            let o = (await snap()).outer
            await wheelAt(o.left + 100, o.top + 20, 0, -100)
            let s = await snap()
            assert.deepStrictEqual([s.sl, s.pageY], [0, 0])
            await mount({ direction: 'x', height: 0, pageTall: true, n: 2 })
            o = (await snap()).outer
            await wheelAt(o.left + 100, o.top + 20, 0, 100)
            s = await snap()
            assert.ok(s.pageY > 0, `pageY=${s.pageY}`)
            //距盡頭不足1px(高解析度縮放下scrollLeft可為非整數)者視為已到盡頭
            await mount({ direction: 'x', height: 0, pageTall: true })
            s = await snap()
            let end = s.sw - s.cw - 1
            await page.evaluate((v) => {
                window.core().$refs.divShell.scrollLeft = v
            }, end)
            await settle()
            await wheelAt(s.outer.left + 100, s.outer.top + 20, 0, 100)
            s = await snap()
            assert.strictEqual(s.sl, end)
            assert.ok(s.pageY > 0, `pageY=${s.pageY}`)
        })

        it('wheelToX為false時滾輪不攔, 改回true後恢復轉橫捲', async function() {
            await mount({ direction: 'x', height: 0, pageTall: true, wheelToX: false })
            let o = (await snap()).outer
            await wheelAt(o.left + 100, o.top + 20, 0, 100)
            let s = await snap()
            assert.strictEqual(s.sl, 0)
            assert.ok(s.pageY > 0, `pageY=${s.pageY}`)
            await page.evaluate(() => window.scrollTo(0, 0))
            await set('wheelToX', true)
            await wheelAt(o.left + 100, o.top + 20, 0, 100)
            s = await snap()
            assert.deepStrictEqual([s.sl, s.pageY], [100, 0])
        })

        it('滾輪之deltaMode換算為px; 有修飾鍵、已被內容攔截或橫向量不小於縱向量者不轉換', async function() {
            await mount({ direction: 'x', height: 0 })
            //fire, 於目標元素派送合成之wheel事件(不觸發原生捲動), 回傳是否被攔截(preventDefault)
            let fire = async (init, id) => {
                let r = await page.evaluate(({ init, id }) => {
                    let e = id ? document.getElementById(id) : window.core().$refs.divShell
                    let ev = new WheelEvent('wheel', { bubbles: true, cancelable: true, ...init })
                    e.dispatchEvent(ev)
                    return ev.defaultPrevented
                }, { init, id })
                await settle()
                return r
            }
            assert.strictEqual(await fire({ deltaY: 2, deltaMode: 1 }), true)
            assert.strictEqual((await snap()).sl, 80)
            assert.strictEqual(await fire({ deltaY: 1, deltaMode: 2 }), true)
            assert.strictEqual((await snap()).sl, 380)
            for (let k of ['ctrlKey', 'metaKey', 'altKey', 'shiftKey']) {
                assert.strictEqual(await fire({ deltaY: 100, [k]: true }), false, k)
            }
            assert.strictEqual(await fire({ deltaX: 50, deltaY: 50 }), false)
            assert.strictEqual((await snap()).sl, 380)
            await page.evaluate(() => {
                document.getElementById('item-1-5').addEventListener('wheel', (e) => e.preventDefault())
            })
            await fire({ deltaY: 100 }, 'item-1-5')
            assert.strictEqual((await snap()).sl, 380)
        })

        it('游標下之子元素不可縱捲(overflow為visible、內容未超出、已到該方向盡頭)時照常轉橫捲', async function() {
            for (let cfg of [{ tallOverflow: 'visible' }, { tallInner: 20 }]) {
                await mount({ direction: 'x', height: 0, tallChild: true, ...cfg })
                let t = await rectOf('tall')
                await wheelAt(t.left + 20, t.top + 20, 0, 60)
                assert.strictEqual((await snap()).sl, 60, JSON.stringify(cfg))
            }
            //子元素在頂端時向上滾輪轉給面板
            await mount({ direction: 'x', height: 0, tallChild: true })
            await page.evaluate(() => {
                window.core().$refs.divShell.scrollLeft = 60
            })
            await settle()
            //捲動60px後子元素僅右段仍在面板內
            let t = await rectOf('tall')
            await wheelAt(t.right - 10, t.top + 20, 0, -40)
            assert.deepStrictEqual([(await snap()).sl, await page.evaluate(() => document.getElementById('tall').scrollTop)], [20, 0])
        })

        it('子元素可縱捲時小數之deltaY(觸控板)亦留給子元素', async function() {
            await mount({ direction: 'x', height: 0, tallChild: true })
            let prevented = await page.evaluate(() => {
                let ev = new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: 0.5 })
                document.getElementById('tall').dispatchEvent(ev)
                return ev.defaultPrevented
            })
            assert.strictEqual(prevented, false)
        })

        it('捲軸透明度依barOpacity與barOpacityHover, 水平捲軸同縱向', async function() {
            await mount({ direction: 'x', height: 0 })
            let opacity = () => page.evaluate(() => window.getComputedStyle(window.core().$refs.divBarX).opacity)
            await page.mouse.move(700, 500)
            await page.waitForFunction(() => window.getComputedStyle(window.core().$refs.divBarX).opacity === '0.6')
            let o = (await snap()).outer
            await page.mouse.move(o.left + 100, o.top + 20)
            await page.waitForFunction(() => window.getComputedStyle(window.core().$refs.divBarX).opacity === '1')
            assert.strictEqual(await opacity(), '1')
        })

        it('掛載於隱藏中之面板顯示後依內容尺寸呈現捲軸, 隱藏中加寬之內容亦跟隨', async function() {
            await mount({ direction: 'x', height: 0, hostStyle: 'display:none;', n: 2 })
            await set('n', 12)
            await page.evaluate(() => {
                document.getElementById('host').style.display = ''
            })
            await settle()
            let s = await snap()
            assert.deepStrictEqual([s.sw, s.cw, s.wrapX.height, s.barSW, s.panel.height], [1104, 300, 8, 1104, 40])
            await clearLog()
            let r = await page.evaluate(() => {
                document.getElementById('host').style.display = 'none'
                return window.vm.$refs.panel.scrollToElement(document.getElementById('item-1-10'))
            })
            assert.strictEqual(r, false)
            //隱藏期間保留已量得之內容寬, 不以0寬更新(change-infor不回報cw為0)
            await settle()
            assert.strictEqual(await page.evaluate(() => window.core().contentWidth), 1104)
            assert.deepStrictEqual((await log()).filter((e) => e.name === 'change-infor' && e.v.cw === 0), [])
        })

        it('捲軸與內容差1px亦同步並回寫', async function() {
            await mount({ direction: 'x', height: 0 })
            await clearLog()
            await page.evaluate(() => {
                window.core().$refs.divBarX.scrollLeft = 1
            })
            await settle()
            let s = await snap()
            assert.deepStrictEqual([s.sl, s.barL, s.vmLeft], [1, 1, 1])
            assert.deepStrictEqual(await emittedLeft(), [1])
        })

        it('內容於無DOM變動下加寬(如字型或樣式載入)且同時捲到新盡頭時, 捲軸跟上', async function() {
            await mount({ direction: 'x', height: 0, noEcho: true })
            await page.evaluate(() => {
                let st = document.createElement('style')
                st.textContent = '#item-1-12 { width: 700px !important; }'
                document.head.appendChild(st)
                let e = window.core().$refs.divShell
                e.scrollLeft = e.scrollWidth - e.clientWidth
            })
            await settle()
            let s = await snap()
            assert.strictEqual(s.sw, 1104 + 620)
            assert.deepStrictEqual([s.sl, s.barL, s.barSW], [s.sw - s.cw, s.sw - s.cw, s.sw])
        })

        it('面板加寬到與內容同寬時捲軸收起', async function() {
            await mount({ direction: 'x', height: 0 })
            assert.strictEqual((await snap()).wrapX.height, 8)
            await page.evaluate(() => {
                document.getElementById('host').style.width = '1104px'
            })
            await settle()
            let s = await snap()
            assert.deepStrictEqual([s.sw, s.cw, s.wrapX.height], [1104, 1104, 0])
        })

        it('內容高不足捲軸厚度時捲軸貼面板頂, 內容清空時原生捲軸仍裁掉', async function() {
            await mount({ direction: 'x', height: 0, itemH: 4 })
            let s = await snap()
            assert.deepStrictEqual([s.outer.height, s.wrapX.top - s.outer.top], [4, 0])
            await mount({ direction: 'x', height: 0 })
            await set('n', 0)
            s = await snap()
            assert.ok(s.shell.bottom - s.nativeH >= s.outer.bottom, JSON.stringify([s.shell, s.outer, s.nativeH]))
        })

        it('Shift加滾輪與橫向滾輪為原生橫捲, 不重複換算', async function() {
            await mount({ direction: 'x', height: 0 })
            let o = (await snap()).outer
            await page.keyboard.down('Shift')
            await wheelAt(o.left + 100, o.top + 20, 0, 100)
            await page.keyboard.up('Shift')
            assert.strictEqual((await snap()).sl, 100)
            await wheelAt(o.left + 100, o.top + 20, 100, 10)
            assert.strictEqual((await snap()).sl, 200)
        })

        it('游標下之子元素可縱捲時滾輪留給子元素, 子元素到底後轉為橫捲', async function() {
            await mount({ direction: 'x', height: 0, tallChild: true })
            let t = await rectOf('tall')
            await wheelAt(t.left + 20, t.top + 20, 0, 60)
            assert.strictEqual(await page.evaluate(() => document.getElementById('tall').scrollTop), 60)
            assert.strictEqual((await snap()).sl, 0)
            await page.evaluate(() => {
                let e = document.getElementById('tall')
                e.scrollTop = e.scrollHeight - e.clientHeight - 1 //距底不足1px視為已到底
            })
            await wheelAt(t.left + 20, t.top + 20, 0, 60)
            assert.strictEqual((await snap()).sl, 60)
        })

        it('滾輪於自訂水平捲軸上亦橫捲; 拖捲軸後立即滾輪時捲軸仍跟上', async function() {
            await mount({ direction: 'x', height: 0 })
            let w = (await snap()).wrapX
            await wheelAt(w.left + 150, w.top + 4, 0, 70)
            let s = await snap()
            assert.deepStrictEqual([s.sl, s.barL], [70, 70])
            w = s.wrapX
            await drag(w.left + 50, w.top + 4, w.left + 70, w.top + 4)
            let o = s.outer
            await page.mouse.move(o.left + 100, o.top + 20)
            await page.mouse.wheel(0, 40)
            await settle()
            s = await snap()
            assert.deepStrictEqual([s.barL, s.vmLeft], [s.sl, s.sl])
        })

        it('clipPadding使子元素上下之陰影可見, 未給時被裁掉', async function() {
            await mount({ direction: 'x', height: 0 })
            let c = await rectOf('item-1-2')
            let x = c.left + 40
            assert.deepStrictEqual(await pixels([[x, c.top - 3], [x, c.bottom + 9]]), [WHITE, WHITE])
            await mount({ direction: 'x', height: 0, clipPadding: { top: 10, bottom: 14 } })
            c = await rectOf('item-1-2')
            let s = await snap()
            assert.deepStrictEqual([c.top - s.panel.top, s.panel.bottom - c.bottom, s.panel.height], [10, 14, 64])
            assert.deepStrictEqual(await pixels([[x, c.top - 3], [x, c.bottom + 9]]), [BLUE, RED])
        })

        it('clipPadding之非有限非負數值視為0, 數字字串可用', async function() {
            await mount({ direction: 'x', height: 0, clipPadding: { top: -5, bottom: 'abc' } })
            assert.strictEqual((await snap()).panel.height, 40)
            await set('clipPadding', { top: '6', bottom: '14' })
            assert.strictEqual((await snap()).panel.height, 60)
            await set('clipPadding', null)
            assert.strictEqual((await snap()).panel.height, 40)
        })

        it('barAt為content時捲軸緊貼內容下緣並疊在陰影上, 為panel時置於面板最底, 預留不足8px時貼面板底', async function() {
            let pad = { top: 10, bottom: 14 }
            await mount({ direction: 'x', height: 0, clipPadding: pad })
            let s = await snap()
            let c = await rectOf('item-1-1')
            assert.strictEqual(s.wrapX.top - c.bottom, 0)
            //捲軸滑塊(起點側)之下仍可見陰影之紅, 而紅被半透明滑塊壓暗
            let [p] = await pixels([[s.wrapX.left + 40, s.wrapX.top + 4]])
            assert.ok(p[0] > 100 && p[0] < 240 && p[1] < 60 && p[2] < 60, JSON.stringify(p))
            await set('barAt', 'panel')
            s = await snap()
            assert.strictEqual(s.panel.bottom - s.wrapX.bottom, 0)
            assert.strictEqual(s.wrapX.top - c.bottom, 6)
            await set('barAt', 'abc')
            assert.strictEqual((await snap()).wrapX.top, c.bottom)
            await mount({ direction: 'x', height: 0, clipPadding: { top: 0, bottom: 4 } })
            s = await snap()
            assert.strictEqual(s.panel.bottom - s.wrapX.bottom, 0)
        })

        it('scrollToElement將範圍外之子元素捲到最近可見位置並同步與回寫, 已可見者不動, 非內容之元素回傳false', async function() {
            await mount({ direction: 'x', height: 0 })
            let go = (id) => page.evaluate((id) => window.vm.$refs.panel.scrollToElement(document.getElementById(id)), id)
            assert.strictEqual(await go('item-1-10'), true)
            await settle()
            let s = await snap()
            let c = await rectOf('item-1-10')
            //第10項之版面區間[834,914], 可視寬300
            assert.deepStrictEqual([s.sl, s.barL, s.vmLeft], [614, 614, 614])
            assert.strictEqual(c.right, s.outer.right)
            assert.strictEqual(await go('item-1-2'), true)
            await settle()
            s = await snap()
            assert.deepStrictEqual([s.sl, s.barL, s.vmLeft], [98, 98, 98])
            await clearLog()
            assert.strictEqual(await go('item-1-3'), true)
            await settle()
            assert.strictEqual((await snap()).sl, 98)
            assert.deepStrictEqual(await scrollFrom(), [])
            let bad = await page.evaluate(() => {
                let p = window.vm.$refs.panel
                return [p.scrollToElement(document.body), p.scrollToElement(null), p.scrollToElement(window.core().$refs.divContent)]
            })
            assert.deepStrictEqual(bad, [false, false, false])
            await set('show', false)
        })

        it('scrollToElement之opt.margin使目標連同預留距離捲入可見, 非有限非負數之邊視為0', async function() {
            await mount({ direction: 'x', height: 0 })
            let go = (id, margin) => page.evaluate(({ id, margin }) => window.vm.$refs.panel.scrollToElement(document.getElementById(id), { margin }), { id, margin })
            //第10項之版面區間[834,914], 可視寬300: 右側另留20px故捲到634; 左側給值不影響右緣
            assert.strictEqual(await go('item-1-10', { left: 30, right: 20 }), true)
            await settle()
            assert.strictEqual((await snap()).sl, 634)
            //第2項之左緣98, 左側另留30px故捲到68
            assert.strictEqual(await go('item-1-2', { left: 30, right: 20 }), true)
            await settle()
            assert.strictEqual((await snap()).sl, 68)
            //無效值視為0: 同未給margin
            assert.strictEqual(await go('item-1-10', { left: 'x', right: -5 }), true)
            await settle()
            assert.strictEqual((await snap()).sl, 614)
        })

        it('scrollToElement之opt.margin於兩向時上下亦適用', async function() {
            await mount({ direction: 'xy', rows: 5, height: 100 })
            await page.evaluate(() => window.vm.$refs.panel.scrollToElement(document.getElementById('item-4-10'), { margin: { bottom: 10, right: 10 } }))
            await settle()
            let s = await snap()
            //第4列之版面區間[120,160]加下10, 可視高100扣8; 第10項[834,914]加右10, 可視寬300扣8
            assert.deepStrictEqual([s.sl, s.st], [632, 78])
            await page.evaluate(() => window.vm.$refs.panel.scrollToElement(document.getElementById('item-1-1'), { margin: { top: 10, left: 10 } }))
            await settle()
            s = await snap()
            assert.deepStrictEqual([s.sl, s.st], [0, 0])
        })

        it('scrollToElement之opt.margin於目標在可視區上方時, 上緣多留top之距離', async function() {
            await mount({ direction: 'xy', rows: 5, height: 100 })
            await page.evaluate(() => window.vm.$refs.panel.scrollToElement(document.getElementById('item-4-10'), { margin: { bottom: 10, right: 10 } }))
            await settle()
            assert.deepStrictEqual([(await snap()).sl, (await snap()).st], [632, 78])
            //第2列之版面區間[40,80]在可視區(78起)上方: 未給top捲到40, 另留10px捲到30; 第10項仍在可視寬內故sl不變
            await page.evaluate(() => window.vm.$refs.panel.scrollToElement(document.getElementById('item-2-10')))
            await settle()
            assert.deepStrictEqual([(await snap()).sl, (await snap()).st], [632, 40])
            await page.evaluate(() => window.vm.$refs.panel.scrollToElement(document.getElementById('item-4-10'), { margin: { bottom: 10, right: 10 } }))
            await settle()
            await page.evaluate(() => window.vm.$refs.panel.scrollToElement(document.getElementById('item-2-10'), { margin: { top: 10 } }))
            await settle()
            assert.deepStrictEqual([(await snap()).sl, (await snap()).st], [632, 30])
        })

        it('scrollToElement呼叫時尚有待套用之scrollLeft者, 以本次呼叫為準', async function() {
            let r = await page.evaluate(() => {
                window.mountCase({ direction: 'x', height: 0, scrollLeft: 500 })
                return window.vm.$refs.panel.scrollToElement(document.getElementById('item-1-2'))
            })
            assert.strictEqual(r, true)
            await settle()
            let s = await snap()
            assert.deepStrictEqual([s.sl, s.barL, s.vmLeft], [98, 98, 98])
        })

        it('祖先以transform縮放時scrollToElement仍依版面座標捲動', async function() {
            await mount({ direction: 'x', height: 0, hostStyle: 'transform:scale(0.5); transform-origin:0 0;' })
            await page.evaluate(() => window.vm.$refs.panel.scrollToElement(document.getElementById('item-1-10')))
            await settle()
            let s = await snap()
            assert.ok(Math.abs(s.sl - 614) <= 1, `sl=${s.sl}`)
        })

        it('flex容器中面板寬仍隨容器, 不被內容撐寬', async function() {
            await mount({ direction: 'x', height: 0, hostStyle: 'display:flex;' })
            let s = await snap()
            assert.deepStrictEqual([s.panel.width, s.cw], [300, 300])
            assert.ok(s.sw > s.cw)
        })

    })


    describe('兩向(direction=xy)', function() {

        beforeEach(async function() {
            this.timeout(600000)
            await open({ showScrollbars: true })
        })

        it('兩原生捲軸皆裁掉, 兩自訂捲軸讓出右下角而不重疊, 可捲範圍各同內容', async function() {
            await mount({ direction: 'xy', rows: 5, height: 100 })
            let s = await snap()
            assert.deepStrictEqual([s.shell.right - s.outer.right, s.shell.bottom - s.outer.bottom], [s.nativeW, s.nativeH])
            assert.deepStrictEqual([s.outer.width, s.outer.height, s.panel.height], [300, 100, 100])
            assert.deepStrictEqual([s.wrapY.width, s.wrapY.height, s.wrapX.height, s.wrapX.width], [8, 92, 8, 292])
            assert.deepStrictEqual([s.wrapY.right, s.wrapX.bottom], [s.outer.right, s.outer.bottom])
            assert.deepStrictEqual([s.barSH - s.barCH, s.barSW - s.barCW], [s.sh - s.ch, s.sw - s.cw])
        })

        it('掛載時給定之scrollTop與scrollLeft皆套用且不回寫尚未套用之值', async function() {
            await mount({ direction: 'xy', rows: 5, height: 100, scrollLeft: 100, scrollTop: 60 })
            let s = await snap()
            assert.deepStrictEqual([s.sl, s.st, s.barL, s.barT, s.vmLeft, s.vmTop], [100, 60, 100, 60, 100, 60])
            let l = await emittedLeft()
            let t = await emittedTop()
            assert.ok(l.length > 0 && l.every((v) => v === 100), JSON.stringify(l))
            assert.ok(t.length > 0 && t.every((v) => v === 60), JSON.stringify(t))
        })

        it('拖各自訂捲軸只帶動對應軸並回寫, 拖水平後立即拖縱向亦生效', async function() {
            await mount({ direction: 'xy', rows: 5, height: 100 })
            let s = await snap()
            await drag(s.wrapX.left + 30, s.wrapX.top + 4, s.wrapX.left + 90, s.wrapX.top + 4)
            await drag(s.wrapY.left + 4, s.wrapY.top + 20, s.wrapY.left + 4, s.wrapY.top + 40)
            await settle()
            let e = await snap()
            assert.ok(e.sl > 100 && e.st > 20, `sl=${e.sl} st=${e.st}`)
            assert.deepStrictEqual([e.barL, e.barT, e.vmLeft, e.vmTop], [e.sl, e.st, e.sl, e.st])
            let f = [...new Set(await scrollFrom())]
            assert.deepStrictEqual(f.sort(), ['bar', 'barX'])
        })

        it('某軸不超出時該軸捲軸收起, 另一軸不讓角', async function() {
            await mount({ direction: 'xy', rows: 1, height: 100 })
            let s = await snap()
            //面板高(元件本身為給定之100)以內容高40封頂
            assert.deepStrictEqual([s.wrapY.width, s.wrapX.width, s.wrapX.height, s.outer.height], [0, 300, 8, 40])
            await mount({ direction: 'xy', rows: 5, n: 2, height: 100 })
            s = await snap()
            assert.deepStrictEqual([s.wrapX.height, s.wrapY.width, s.wrapY.height, s.sw], [0, 8, 100, s.cw])
            assert.strictEqual(s.barSH - s.barCH, s.sh - s.ch)
        })

        it('scrollToElement兩軸皆捲入且不被自訂捲軸遮住', async function() {
            await mount({ direction: 'xy', rows: 5, height: 100 })
            await page.evaluate(() => window.vm.$refs.panel.scrollToElement(document.getElementById('item-4-10')))
            await settle()
            let s = await snap()
            let c = await rectOf('item-4-10')
            //第4列之版面區間[120,160], 可視高100扣8; 第10項[834,914], 可視寬300扣8
            assert.deepStrictEqual([s.sl, s.st, s.barL, s.barT], [622, 68, 622, 68])
            assert.deepStrictEqual([s.wrapY.left - c.right, s.wrapX.top - c.bottom], [0, 0])
        })

        it('滾輪縱捲, Shift加滾輪橫捲', async function() {
            await mount({ direction: 'xy', rows: 5, height: 100 })
            let o = (await snap()).outer
            await wheelAt(o.left + 100, o.top + 30, 0, 60)
            let s = await snap()
            assert.deepStrictEqual([s.st, s.sl, s.barT], [60, 0, 60])
            await page.keyboard.down('Shift')
            await wheelAt(o.left + 100, o.top + 30, 0, 50)
            await page.keyboard.up('Shift')
            s = await snap()
            assert.deepStrictEqual([s.st, s.sl, s.barL], [60, 50, 50])
        })

        it('clipPadding於兩向時計入內容高度', async function() {
            await mount({ direction: 'xy', rows: 1, height: 100, clipPadding: { top: 10, bottom: 14 } })
            let s = await snap()
            let c = await rectOf('item-1-1')
            assert.deepStrictEqual([s.outer.height, c.top - s.outer.top, s.wrapX.top - c.bottom], [64, 10, 0])
        })

        it('某軸僅超出1px時該軸捲軸仍呈現', async function() {
            await mount({ direction: 'xy', rows: 3, n: 3, width: 275, height: 119 })
            let s = await snap()
            assert.deepStrictEqual([s.sw - s.cw, s.sh - s.ch, s.wrapX.height, s.wrapY.width], [1, 1, 8, 8])
        })

        it('scrollToElement只扣除實際呈現之另一軸捲軸', async function() {
            //橫向不超出: 目標下緣貼可視區下緣
            await mount({ direction: 'xy', rows: 5, n: 2, height: 100 })
            await page.evaluate(() => window.vm.$refs.panel.scrollToElement(document.getElementById('item-4-1')))
            await settle()
            let c = await rectOf('item-4-1')
            assert.strictEqual(c.bottom, (await snap()).outer.bottom)
            //縱向不超出: 目標右緣貼可視區右緣
            await mount({ direction: 'xy', rows: 1, height: 100 })
            await page.evaluate(() => window.vm.$refs.panel.scrollToElement(document.getElementById('item-1-12')))
            await settle()
            c = await rectOf('item-1-12')
            assert.strictEqual(c.right, (await snap()).outer.right)
        })

        it('內容之z-index不蓋過自訂捲軸', async function() {
            await mount({ direction: 'xy', rows: 5, height: 100, itemZ: 999 })
            let r = await page.evaluate(() => {
                let c = window.core()
                return [c.$refs.divBar, c.$refs.divBarX].map((b) => {
                    let q = b.parentElement.getBoundingClientRect()
                    return b.parentElement.contains(document.elementFromPoint(q.left + 4, q.top + 4))
                })
            })
            assert.deepStrictEqual(r, [true, true])
        })

    })


    describe('切換direction', function() {

        beforeEach(async function() {
            this.timeout(600000)
            await open({ showScrollbars: true })
        })

        it('y、x、xy、y依序切換: 捲軸隨之增減, 非作用軸之捲動量歸零', async function() {
            await mount({ rows: 5, height: 100 })
            await set('direction', 'x')
            let a = await attrs()
            let s = await snap()
            assert.deepStrictEqual([a.bars, a.hasLeftAttr, s.barT, s.wrapX.height], [1, true, null, 8])
            await page.evaluate(() => {
                window.core().$refs.divShell.scrollLeft = 120
            })
            await settle()
            await set('direction', 'xy')
            s = await snap()
            assert.strictEqual((await attrs()).bars, 2)
            assert.deepStrictEqual([s.sl, s.barL, s.wrapX.width], [120, 120, 292])
            await page.evaluate(() => {
                window.core().$refs.divShell.scrollTop = 40
            })
            await settle()
            await set('direction', 'x')
            s = await snap()
            assert.deepStrictEqual([s.st, s.sl], [0, 120])
            await set('direction', 'y')
            a = await attrs()
            s = await snap()
            assert.deepStrictEqual([a.bars, s.sl, a.outer, a.content], [1, 0, OUTER_Y, ''])
        })

    })


    describe('原生捲軸不佔版面(覆蓋式捲軸, 如手機)', function() {

        beforeEach(async function() {
            this.timeout(600000)
            await open()
        })

        it('自訂捲軸置於面板外裁掉, 內容仍可原生橫捲並回寫', async function() {
            await mount({ direction: 'xy', rows: 5, height: 100 })
            let s = await snap()
            assert.deepStrictEqual([s.nativeW, s.nativeH], [0, 0])
            assert.strictEqual(s.wrapX.top, s.outer.bottom)
            assert.strictEqual(s.wrapY.left, s.outer.right)
            assert.deepStrictEqual([s.wrapX.width, s.wrapY.height], [300, 100])
            await page.evaluate(() => {
                window.core().$refs.divShell.scrollLeft = 100
            })
            await settle()
            s = await snap()
            assert.deepStrictEqual([s.sl, s.barL, s.vmLeft], [100, 100, 100])
        })

        it('scrollToElement於面板寬或高為0(未繪製)時回傳false, 1px即視為已繪製', async function() {
            let call = () => page.evaluate(() => window.vm.$refs.panel.scrollToElement(document.getElementById('item-1-1')))
            await mount({ direction: 'xy', rows: 5, height: 100 })
            for (let [w, want] of [['0px', false], ['1px', true]]) {
                await page.evaluate((v) => {
                    document.getElementById('host').style.width = v
                }, w)
                await settle()
                assert.strictEqual(await call(), want, `width=${w}`)
            }
            //高度: 先掛載出尺寸使原生捲軸厚度量得, 再縮至0與1(自始為0者尺寸偵測不回報)
            await mount({ core: true, direction: 'xy', rows: 5, height: 0, viewHeightMax: 100 })
            for (let [h, want] of [[0, false], [1, true]]) {
                await set('viewHeightMax', h)
                assert.strictEqual(await call(), want, `viewHeightMax=${h}`)
            }
        })

    })


    describe('捲軸顏色(barColor、barColorHover)', function() {

        beforeEach(async function() {
            await open({ showScrollbars: true })
        })

        //bars, 各自訂捲軸之行內樣式、計算後scrollbar-color(瀏覽器之標準屬性)、滑塊底色(不支援該標準屬性之瀏覽器所用)與透明度(過場終值), nested為是否屬內層捲動面板
        let bars = () => page.evaluate(() => Array.from(document.querySelectorAll('.sb')).map((b) => ({
            nested: !!b.closest('#nested'),
            style: b.getAttribute('style'),
            color: getComputedStyle(b).scrollbarColor,
            thumb: getComputedStyle(b, '::-webkit-scrollbar-thumb').backgroundColor,
            opacity: b.style.opacity,
        })))
        let colors = async () => (await bars()).map((b) => b.color)
        let DEF = 'rgba(0, 0, 0, 0.3) rgba(0, 0, 0, 0)'

        //hover, 滑鼠移入內容(自內容殼中央)或移出
        let hover = async (b) => {
            let s = await snap()
            await page.mouse.move(b ? (s.shell.left + s.shell.right) / 2 : 790, b ? (s.shell.top + s.shell.bottom) / 2 : 590)
            await settle()
        }

        let STYLE = ns('width: 8px; height: 200px; box-sizing: content-box; overflow: hidden auto; opacity: 0.6;')

        for (let [name, cfg] of [['未給', {}], ['給預設色(空白不同)', { barColor: 'rgba(0, 0, 0, 0.3)' }], ['null與空字串', { barColor: null, barColorHover: '' }]]) {
            it(`${name}: 行內樣式不含變數而與未提供此prop時相同, 顏色為預設色`, async function() {
                await mount({ rows: 10, ...cfg })
                let r = await bars()
                assert.strictEqual(r.length, 1)
                assert.strictEqual(ns(r[0].style), STYLE)
                assert.deepStrictEqual([r[0].color, r[0].thumb], [DEF, 'rgba(0, 0, 0, 0.3)'])
                await hover(true)
                r = await bars()
                assert.deepStrictEqual([r[0].color, r[0].opacity], [DEF, '1'])
                assert.doesNotMatch(r[0].style, /--/)
            })
        }

        it('給barColor: 縱橫捲軸同色(含顏色名稱), 移入時未給barColorHover者仍同色', async function() {
            await mount({ rows: 10, direction: 'xy', barColor: 'blue darken-2' })
            assert.deepStrictEqual(await colors(), ['rgb(25, 118, 210) rgba(0, 0, 0, 0)', 'rgb(25, 118, 210) rgba(0, 0, 0, 0)'])
            assert.deepStrictEqual((await bars()).map((b) => b.thumb), ['rgb(25, 118, 210)', 'rgb(25, 118, 210)'])
            await hover(true)
            assert.deepStrictEqual(await colors(), ['rgb(25, 118, 210) rgba(0, 0, 0, 0)', 'rgb(25, 118, 210) rgba(0, 0, 0, 0)'])
        })

        it('單獨橫向(direction為x)亦套用, 移入時改用barColorHover', async function() {
            await mount({ rows: 1, direction: 'x', barColor: '#ff6600', barColorHover: '#00aa00' })
            let r = await bars()
            assert.deepStrictEqual(r.map((b) => [b.color, b.thumb]), [['rgb(255, 102, 0) rgba(0, 0, 0, 0)', 'rgb(255, 102, 0)']])
            assert.match(ns(r[0].style), /overflow: ?auto hidden/)
            await hover(true)
            assert.deepStrictEqual(await colors(), ['rgb(0, 170, 0) rgba(0, 0, 0, 0)'])
        })

        it('給barColorHover: 只於滑鼠移入時改用, 移出復原; 只給barColorHover者平時為預設色', async function() {
            await mount({ rows: 10, barColor: '#ff6600', barColorHover: '#00aa00' })
            assert.deepStrictEqual(await colors(), ['rgb(255, 102, 0) rgba(0, 0, 0, 0)'])
            await hover(true)
            assert.deepStrictEqual(await colors(), ['rgb(0, 170, 0) rgba(0, 0, 0, 0)'])
            await hover(false)
            assert.deepStrictEqual(await colors(), ['rgb(255, 102, 0) rgba(0, 0, 0, 0)'])
            await set('barColor', undefined)
            assert.deepStrictEqual(await colors(), [DEF])
            await hover(true)
            assert.deepStrictEqual(await colors(), ['rgb(0, 170, 0) rgba(0, 0, 0, 0)'])
        })

        it('直接使用WPanelScrollyCore亦同', async function() {
            await mount({ rows: 10, core: true, height: 0, viewHeightMax: 200, barColor: '#ff6600', barColorHover: '#00aa00' })
            assert.deepStrictEqual(await colors(), ['rgb(255, 102, 0) rgba(0, 0, 0, 0)'])
            await hover(true)
            assert.deepStrictEqual(await colors(), ['rgb(0, 170, 0) rgba(0, 0, 0, 0)'])
        })

        it('巢狀而未給者仍為預設色', async function() {
            await mount({ rows: 10, nest: true, barColor: '#ff6600' })
            let r = await bars()
            assert.deepStrictEqual(r.map((b) => [b.nested, b.color]).sort(), [[false, 'rgb(255, 102, 0) rgba(0, 0, 0, 0)'], [true, DEF]])
        })

        it('同頁兩個實例各給不同顏色, 各用各的; 執行中只改其一時另一不變', async function() {
            await mount({ rows: 10, nest: true, barColor: '#ff6600', nestBarColor: '#0000ff' })
            let look = async () => (await bars()).map((b) => [b.nested, b.color]).sort()
            assert.deepStrictEqual(await look(), [[false, 'rgb(255, 102, 0) rgba(0, 0, 0, 0)'], [true, 'rgb(0, 0, 255) rgba(0, 0, 0, 0)']])
            await set('barColor', undefined)
            assert.deepStrictEqual(await look(), [[false, DEF], [true, 'rgb(0, 0, 255) rgba(0, 0, 0, 0)']])
        })

        it('執行中變更: 有效改null、空字串、數字、物件皆回預設色且不留變數, 再改回即生效', async function() {
            await mount({ rows: 10, barColor: '#ff6600' })
            for (let v of [null, '', 123, { a: 1 }]) {
                await set('barColor', v)
                let r = await bars()
                assert.strictEqual(r[0].color, DEF, JSON.stringify(v))
                assert.strictEqual(ns(r[0].style), STYLE, JSON.stringify(v))
                await set('barColor', '#ff6600')
                assert.deepStrictEqual(await colors(), ['rgb(255, 102, 0) rgba(0, 0, 0, 0)'])
            }
            //型別不符(數字、物件)之開發期警告為Vue所發, 每次傳入由外層元件與內層元件各一
            let e = logs.error
            logs.error = []
            assert.ok(e.length > 0 && e.every((t) => /Invalid prop: type check failed for prop "barColor"/.test(t)), e.join('\n'))
        })

    })


    describe('直接掛載WPanelScrollyCore之預設', function() {

        beforeEach(async function() {
            this.timeout(600000)
            await open({ showScrollbars: true })
        })

        it('flex容器中寬仍隨容器, clipPadding預設0, 滾輪轉橫捲', async function() {
            await mount({ core: true, direction: 'x', height: 0, hostStyle: 'display:flex;' })
            let s = await snap()
            assert.deepStrictEqual([s.panel.width, s.cw], [300, 300])
            assert.ok((await attrs()).content.includes('padding-top: 0px; padding-bottom: 0px;'), (await attrs()).content)
            await wheelAt(s.outer.left + 100, s.outer.top + 20, 0, 60)
            assert.strictEqual((await snap()).sl, 60)
        })

        it('偵測原生捲軸寬之隱藏元素不在Tab順序, 第一次Tab即到內容', async function() {
            await mount({ rows: 1, height: 100 })
            await page.evaluate(() => document.getElementById('item-1-1').setAttribute('tabindex', '0'))
            await page.keyboard.press('Tab')
            assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'item-1-1')
        })

    })


    //Gitea #380: 自訂捲軸不為Tab停點(R-SCR-BAR-TAB), 外層裁切殼不可被捲動(R-SCR-OUTER-CLIP)
    //  兩種原生捲軸寬各驗: 佔版面(寬15, launchBrowser之showScrollbars)與覆蓋式(寬0, Playwright預設之--hide-scrollbars)
    let DIRS = [
        { key: 'y', cfg: { rows: 8, n: 2, height: 100 }, bars: 1, X: false, Y: true },
        { key: 'x', cfg: { direction: 'x', rows: 1, n: 12, height: 0 }, bars: 1, X: true, Y: false },
        { key: 'xy', cfg: { direction: 'xy', rows: 8, n: 4, itemW: 200, height: 100 }, bars: 2, X: true, Y: true },
    ]
    //自內容前後各置一個按鈕, 從前者起依序Tab; 回傳全部.sb與其tabindex
    let addButtons = () => page.evaluate(() => {
        let a = document.createElement('button')
        a.id = 'btn-before'
        document.body.insertBefore(a, document.body.firstChild)
        let b = document.createElement('button')
        b.id = 'btn-after'
        document.body.appendChild(b)
        a.focus()
    })
    let stopName = () => page.evaluate(() => {
        let a = document.activeElement
        if (a === window.core().$refs.divShell) {
            return 'shell'
        }
        if (a && a.classList && a.classList.contains('sb')) {
            return 'sb'
        }
        return a ? (a.id || a.tagName) : 'none'
    })
    let tabUntil = async (key, stopId) => {
        let stops = []
        for (let i = 0; i < 80; i++) {
            await page.keyboard.press(key)
            let s = await stopName()
            stops.push(s)
            if (s === stopId) {
                break
            }
        }
        return stops
    }
    //外層、捲軸外殼與根元素(殼與捲軸本身除外)被捲動者, 空陣列為皆未被捲動
    let shiftedEles = () => page.evaluate(() => {
        let core = window.core()
        let list = {
            root: core.$el,
            outer: core.$refs.divShell.parentElement,
            wrapY: core.$refs.divBar ? core.$refs.divBar.parentElement : null,
            wrapX: core.$refs.divBarX ? core.$refs.divBarX.parentElement : null,
        }
        return Object.keys(list).filter((k) => list[k] && (list[k].scrollTop !== 0 || list[k].scrollLeft !== 0)).map((k) => `${k}(${list[k].scrollTop},${list[k].scrollLeft})`)
    })
    let resetPos = () => page.evaluate(() => {
        let core = window.core()
        let shell = core.$refs.divShell
        for (let e of [core.$el, shell.parentElement, shell, core.$refs.divBar ? core.$refs.divBar.parentElement : null, core.$refs.divBarX ? core.$refs.divBarX.parentElement : null]) {
            if (e) {
                e.scrollTop = 0
                e.scrollLeft = 0
            }
        }
        window.scrollTo(0, 0)
        if (document.activeElement && document.activeElement.blur) {
            document.activeElement.blur()
        }
    })
    let itemIds = () => page.evaluate(() => [...document.querySelectorAll('[id^="item-"]')].map((e) => e.id))
    let makeFocusable = () => page.evaluate(() => document.querySelectorAll('[id^="item-"]').forEach((e) => e.setAttribute('tabindex', '0')))
    //目標元素之矩形是否落在外層之可視矩形內(容差1px)
    let insideOuter = (id) => page.evaluate((i) => {
        let o = window.core().$refs.divShell.parentElement.getBoundingClientRect()
        let q = document.getElementById(i).getBoundingClientRect()
        return q.left >= o.left - 1 && q.right <= o.right + 1 && q.top >= o.top - 1 && q.bottom <= o.bottom + 1
    }, id)

    //目標元素是否至少部分落在外層之可視矩形內(兩軸皆有交集)
    let touchesOuter = (id) => page.evaluate((i) => {
        let o = window.core().$refs.divShell.parentElement.getBoundingClientRect()
        let q = document.getElementById(i).getBoundingClientRect()
        return Math.min(q.right, o.right) - Math.max(q.left, o.left) > 0 && Math.min(q.bottom, o.bottom) - Math.max(q.top, o.top) > 0
    }, id)
    //對照組: 同內容(複製內容殼之內容)、同可視尺寸之原生overflow:auto純div, 另置一個按鈕於其前; 回傳其內可聚焦項數
    //  瀏覽器對聚焦元素之捲動不一定把整個元素捲入(僅部分可見者, 原生亦不再捲), 故以原生捲動區之聚焦捲動位置為判準, 不假設末項整個可見
    let mountNativeRef = () => page.evaluate(() => {
        let shell = window.core().$refs.divShell
        let box = document.createElement('div')
        box.id = 'ref-box'
        box.style.cssText = `position:fixed;left:0;top:0;z-index:-1;width:${shell.offsetWidth}px;height:${shell.offsetHeight}px;overflow:auto`
        let clone = shell.firstElementChild.cloneNode(true)
        clone.removeAttribute('id')
        clone.querySelectorAll('[id]').forEach((e) => {
            e.id = `ref-${e.id}`
        })
        box.appendChild(clone)
        let b = document.createElement('button')
        b.id = 'ref-before'
        document.body.appendChild(b)
        document.body.appendChild(box)
        return box.querySelectorAll('[id^="ref-item-"]').length
    })
    let nativeRefPos = () => page.evaluate(() => {
        let b = document.getElementById('ref-box')
        return [b.scrollTop, b.scrollLeft]
    })
    let nativeRefFocusLast = () => page.evaluate(() => {
        let b = document.getElementById('ref-box')
        b.scrollTop = 0
        b.scrollLeft = 0
        let all = b.querySelectorAll('[id^="ref-item-"]')
        all[all.length - 1].focus()
        return [b.scrollTop, b.scrollLeft]
    })

    for (let [modeName, openOpt] of [['原生捲軸佔版面(寬15)', { showScrollbars: true }], ['覆蓋式捲軸(寬0)', {}]]) {

        describe(`自訂捲軸不為Tab停點、外層裁切殼不被捲動(Gitea #380): ${modeName}`, function() {

            beforeEach(async function() {
                this.timeout(600000)
                await open(openOpt)
            })

            for (let d of DIRS) {

                it(`direction=${d.key}: 自訂捲軸帶tabindex=-1; 內容無可聚焦元素時Tab只停在內容殼, Shift+Tab亦然`, async function() {
                    await mount(d.cfg)
                    let s = await snap()
                    assert.strictEqual(s.nativeW, openOpt.showScrollbars ? 15 : 0, '原生捲軸寬')
                    assert.deepStrictEqual(await page.evaluate(() => [...document.querySelectorAll('.sb')].map((e) => e.getAttribute('tabindex'))), Array(d.bars).fill('-1'))
                    await addButtons()
                    assert.deepStrictEqual(await tabUntil('Tab', 'btn-after'), ['shell', 'btn-after'])
                    assert.deepStrictEqual(await shiftedEles(), [], '前進後')
                    assert.deepStrictEqual(await tabUntil('Shift+Tab', 'btn-before'), ['shell', 'btn-before'])
                    assert.deepStrictEqual(await shiftedEles(), [], '後退後')
                })

                it(`direction=${d.key}: 內容有可聚焦元素時Tab只依序停在內容項, 不停在自訂捲軸, 外層不被捲動`, async function() {
                    await mount(d.cfg)
                    await makeFocusable()
                    let ids = await itemIds()
                    await addButtons()
                    assert.deepStrictEqual(await tabUntil('Tab', 'btn-after'), [...ids, 'btn-after'])
                    assert.deepStrictEqual(await shiftedEles(), [], '前進後')
                    assert.deepStrictEqual(await tabUntil('Shift+Tab', 'btn-before'), [...ids.slice().reverse(), 'btn-before'])
                    assert.deepStrictEqual(await shiftedEles(), [], '後退後')
                })

                it(`direction=${d.key}: 程式聚焦自訂捲軸、各種對齊之scrollIntoView與網址錨點導向皆不捲動外層, 目標由內容殼捲入可見`, async function() {
                    await mount(d.cfg)
                    let ids = await itemIds()
                    let pick = [ids[0], ids[Math.floor(ids.length / 2)], ids[ids.length - 1]]
                    for (let i = 0; i < d.bars; i++) {
                        await resetPos()
                        await page.evaluate((k) => document.querySelectorAll('.sb')[k].focus(), i)
                        assert.deepStrictEqual(await shiftedEles(), [], `聚焦.sb[${i}]`)
                    }
                    for (let [name, opt] of [['default', undefined], ['start', { block: 'start', inline: 'start' }], ['center', { block: 'center', inline: 'center' }], ['end', { block: 'end', inline: 'end' }], ['nearest', { block: 'nearest', inline: 'nearest' }]]) {
                        for (let id of pick) {
                            await resetPos()
                            await page.evaluate(({ id, opt }) => document.getElementById(id).scrollIntoView(opt), { id, opt })
                            assert.deepStrictEqual(await shiftedEles(), [], `scrollIntoView[${name}] ${id}`)
                            assert.strictEqual(await insideOuter(id), true, `scrollIntoView[${name}] ${id}之目標可見`)
                        }
                    }
                    await resetPos()
                    await page.evaluate((id) => {
                        location.hash = ''
                        location.hash = `#${id}`
                    }, ids[ids.length - 1])
                    assert.deepStrictEqual(await shiftedEles(), [], '網址錨點導向')
                    let s = await snap()
                    assert.ok(s.st > 0 || s.sl > 0, `錨點導向由內容殼捲動(對照): ${s.st},${s.sl}`)
                    assert.strictEqual(await insideOuter(ids[ids.length - 1]), true, '錨點目標可見')
                })

                it(`direction=${d.key}: 鍵盤捲動仍可行: 內容殼為停點, 方向鍵與PageDown捲動內容並帶動捲軸, 外層不被捲動`, async function() {
                    await mount(d.cfg)
                    await addButtons()
                    assert.deepStrictEqual(await tabUntil('Tab', 'shell'), ['shell'])
                    let a = await snap()
                    assert.deepStrictEqual([a.st, a.sl], [0, 0])
                    if (d.Y) {
                        await page.keyboard.press('ArrowDown')
                        await page.keyboard.press('ArrowDown')
                        await settle()
                        let b = await snap()
                        assert.ok(b.st > 0, `ArrowDown: ${b.st}`)
                        assert.strictEqual(b.barT, b.st, '縱向捲軸跟上')
                        await page.keyboard.press('PageDown')
                        await settle()
                        let c = await snap()
                        assert.ok(c.st > b.st, `PageDown: ${b.st} -> ${c.st}`)
                        assert.strictEqual(c.barT, c.st)
                    }
                    if (d.X) {
                        await page.keyboard.press('ArrowRight')
                        await page.keyboard.press('ArrowRight')
                        await settle()
                        let b = await snap()
                        assert.ok(b.sl > 0, `ArrowRight: ${b.sl}`)
                        assert.strictEqual(b.barL, b.sl, '水平捲軸跟上')
                    }
                    assert.deepStrictEqual(await shiftedEles(), [])
                    assert.strictEqual(await stopName(), 'shell', '焦點仍在內容殼')
                })

                it(`direction=${d.key}: 內容有可聚焦元素時聚焦末個可聚焦元素(Tab或focus())即由內容殼捲動、位置同原生捲動區之聚焦捲動, 外層不被捲動`, async function() {
                    await mount(d.cfg)
                    await makeFocusable()
                    let ids = await itemIds()
                    let last = ids[ids.length - 1]
                    await addButtons()
                    let stops = await tabUntil('Tab', last)
                    assert.strictEqual(stops.length, ids.length, 'Tab次數')
                    await settle()
                    let s = await snap()
                    assert.ok(d.X ? s.sl > 0 : s.sl === 0, `sl=${s.sl}`)
                    assert.ok(d.Y ? s.st > 0 : s.st === 0, `st=${s.st}`)
                    assert.strictEqual(await touchesOuter(last), true, 'Tab至末項後至少部分可見')
                    assert.deepStrictEqual(await shiftedEles(), [])
                    //對照: 原生純div自其前之按鈕起同樣Tab至末項, 捲動位置須相同
                    let n = await mountNativeRef()
                    assert.strictEqual(n, ids.length, '對照組之可聚焦項數')
                    await page.evaluate(() => document.getElementById('ref-before').focus())
                    for (let i = 0; i < n; i++) {
                        await page.keyboard.press('Tab')
                    }
                    await settle()
                    assert.deepStrictEqual([s.st, s.sl], await nativeRefPos(), 'Tab至末項: 內容殼捲動位置同原生')
                    //focus(): 先歸零使末項完全不可見(正對照), 聚焦後捲動位置同原生
                    await resetPos()
                    await settle()
                    assert.strictEqual(await insideOuter(last), false, '歸零後末項不可見(對照)')
                    await page.evaluate((id) => document.getElementById(id).focus(), last)
                    await settle()
                    let f = await snap()
                    assert.deepStrictEqual([f.st, f.sl], await nativeRefFocusLast(), 'focus()末項: 內容殼捲動位置同原生')
                    assert.ok(f.st > 0 || f.sl > 0, '聚焦後確實捲動')
                    assert.strictEqual(await touchesOuter(last), true, 'focus()末項後至少部分可見')
                    assert.deepStrictEqual(await shiftedEles(), [])
                })

            }

        })

    }


    describe('外層裁切殼之樣式與退回(Gitea #380)', function() {

        beforeEach(async function() {
            this.timeout(600000)
            await open()
        })

        let outerCss = () => page.evaluate(() => {
            let cs = getComputedStyle(window.core().$refs.divShell.parentElement)
            return { ox: cs.overflowX, oy: cs.overflowY, display: cs.display }
        })
        let layout = () => page.evaluate(() => {
            let s = window.snap()
            return { panel: s.panel, outer: s.outer, shell: s.shell, content: s.content, wrapY: s.wrapY, wrapX: s.wrapX, cw: s.cw, ch: s.ch }
        })
        let addFloat = async () => {
            await page.evaluate(() => {
                let f = document.createElement('div')
                f.id = 'float'
                f.style.cssText = 'float:left; width:100px; height:30px;'
                document.getElementById('host').insertBefore(f, document.getElementById('host').firstChild)
            })
            await settle()
        }
        //外層之樣式字串: 縱向版無高度, 水平與兩向版高度為面板高(量得之外層高)
        let outerStr = async (key, kind) => {
            if (key === 'y') {
                return kind === 'clip' ? OUTER_Y : ns('position: relative; width: 100%; overflow-x: hidden;')
            }
            let h = (await snap()).outer.height
            return ns(`position: relative; z-index: 0; width: 100%; height: ${h}px; ${kind === 'clip' ? 'overflow: clip; display: flow-root;' : 'overflow: hidden;'}`)
        }

        it('支援overflow:clip時外層為clip(不可捲動之容器)並仍為區塊格式化脈絡(flow-root), 三種direction', async function() {
            for (let d of DIRS) {
                await mount(d.cfg)
                assert.strictEqual((await attrs()).outer, await outerStr(d.key, 'clip'), d.key)
                let cs = await outerCss()
                assert.deepStrictEqual(cs, { ox: 'clip', oy: d.key === 'y' ? 'visible' : 'clip', display: 'flow-root' }, d.key)
            }
        })

        it('瀏覽器不支援overflow:clip時(CSS.supports為假、非函式、無CSS)退回hidden, 樣式同修前', async function() {
            let stubs = [
                ['CSS.supports回false', () => {
                    window.CSS.supports = () => false
                }],
                ['CSS.supports非函式', () => {
                    window.CSS.supports = undefined
                }],
                ['無CSS', () => {
                    delete window.CSS
                }],
            ]
            for (let [name, stub] of stubs) {
                await page.evaluate(stub)
                for (let d of DIRS) {
                    await mount(d.cfg)
                    assert.strictEqual((await attrs()).outer, await outerStr(d.key, 'hidden'), `${name} ${d.key}`)
                    let cs = await outerCss()
                    assert.deepStrictEqual(cs, { ox: 'hidden', oy: d.key === 'y' ? 'auto' : 'hidden', display: 'block' }, `${name} ${d.key}`)
                }
            }
        })

        it('只支援overflow:clip一項時才採用clip(詢問之屬性與值為overflow與clip)', async function() {
            await page.evaluate(() => {
                window.CSS.supports = (p, v) => p === 'overflow' && v === 'clip'
            })
            await mount(DIRS[0].cfg)
            assert.strictEqual((await attrs()).outer, OUTER_Y, '只回答overflow:clip為真')
            await page.evaluate(() => {
                window.CSS.supports = (p, v) => !(p === 'overflow' && v === 'clip')
            })
            await mount(DIRS[0].cfg)
            assert.strictEqual((await attrs()).outer, await outerStr('y', 'hidden'), '只回答overflow:clip為假')
        })

        for (let withFloat of [false, true]) {

            it(`clip與hidden之版面完全相同(三種direction${withFloat ? ', 左側有浮動元素' : ''}): 面板、外層、殼、內容與捲軸外殼之矩形一致`, async function() {
                await page.evaluate(() => {
                    window.__supportsOrig = window.CSS.supports
                })
                for (let d of DIRS) {
                    await mount(d.cfg)
                    if (withFloat) {
                        await addFloat()
                    }
                    let a = await layout()
                    assert.strictEqual((await outerCss()).ox, 'clip', `${d.key}: 支援時為clip`)
                    if (withFloat) {
                        //區塊格式化脈絡不與浮動元素重疊: 寬度放不下於浮動旁時移到其下(同hidden); 單純clip則會與浮動元素重疊
                        let f = await page.evaluate(() => document.getElementById('float').getBoundingClientRect().bottom)
                        assert.ok(a.outer.top >= f - 0.5, `${d.key}: 外層頂 ${a.outer.top} 應在浮動元素下緣 ${f} 之下`)
                    }
                    await page.evaluate(() => {
                        window.CSS.supports = () => false
                    })
                    await mount(d.cfg)
                    if (withFloat) {
                        await addFloat()
                    }
                    assert.strictEqual((await outerCss()).ox, 'hidden', `${d.key}: 退回時為hidden`)
                    let b = await layout()
                    assert.deepStrictEqual(a, b, `${d.key}: clip與hidden之版面`)
                    await page.evaluate(() => {
                        window.CSS.supports = window.__supportsOrig
                    })
                }
            })

        }

    })


    describe('捲動值待套用期間(替身waitFun之閘門)', function() {

        beforeEach(async function() {
            this.timeout(600000)
            await open({ showScrollbars: true }, true)
        })

        //pendingMount, 掛載時第0次waitFun呼叫(水平軸之首次更新)被閘門擋住, 其間之尺寸偵測遮蔽回寫
        let pendingMount = async (cfg) => {
            await page.evaluate((c) => {
                window.prepareGates([0])
                window.mountCase(c)
            }, { direction: 'x', height: 0, ...cfg })
            await settle()
            assert.strictEqual(await page.evaluate(() => window.core().___scrollLeftHeld___), true)
        }
        let release = async (mode) => {
            await page.evaluate((m) => window.gate(0, m), mode)
            await settle()
        }

        it('套用後因不可捲而被夾限時補發目前值一次, 使父層一致', async function() {
            await pendingMount({ n: 2, scrollLeft: 300 })
            assert.deepStrictEqual(await emittedLeft(), [])
            await release('resolve')
            assert.deepStrictEqual(await emittedLeft(), [0])
            assert.strictEqual((await snap()).vmLeft, 0)
        })

        it('套用後捲動值有改變者只由捲動事件回寫一次', async function() {
            await pendingMount({ scrollLeft: 5000 })
            await release('resolve')
            assert.deepStrictEqual(await emittedLeft(), [804])
            assert.strictEqual((await snap()).sl, 804)
        })

        it('未被遮蔽之更新不補發', async function() {
            await mount({ direction: 'x', height: 0, n: 2 })
            await clearLog()
            await set('scrollLeft', 50)
            assert.deepStrictEqual(await emittedLeft(), [])
            let s = await snap()
            assert.deepStrictEqual([s.sl, s.vmLeft], [0, 50])
        })

        it('等待失敗時不再持有待套用值, 並補發目前值一次', async function() {
            await pendingMount({ scrollLeft: 300 })
            await release('reject')
            assert.deepStrictEqual(await emittedLeft(), [0])
            assert.strictEqual((await snap()).vmLeft, 0)
        })

        it('等待失敗而目前值已等於給定值時不補發', async function() {
            await pendingMount({ scrollLeft: 300 })
            await page.evaluate(() => {
                window.core().$refs.divShell.scrollLeft = 300
            })
            await settle()
            assert.deepStrictEqual(await emittedLeft(), [300])
            await release('reject')
            assert.deepStrictEqual(await emittedLeft(), [300])
        })

    })

})
