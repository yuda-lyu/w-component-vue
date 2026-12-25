import path from 'path'
import fs from 'fs'
import assert from 'assert'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//unit-groupChipScroll: WGroupChipCheck與WGroupChipRadio之不換列橫向捲動模式(scrollable、scrollAlign), 以及未啟用時之行為不變
//  真瀏覽器(headless)掛載, 見test/tools/e2e-entry-groupChipScroll.mjs; 以佔版面之原生捲軸啟動(launchBrowser之showScrollbars), 供驗證原生捲軸被裁掉
//  同步: 量測值與元件HTML連續500ms不變(大於元件同步鎖之300ms與按鈕0.3s過場)判定靜止, 不以固定等待
//  未啟用之DOM基準test/tools/fixture-groupChipPlain.json由修改前之src打包紀錄(data-v屬性已移除)
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(修前副本、變異副本)


let NAME = 'unit-groupChipScroll'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null
let FIXTURE = JSON.parse(fs.readFileSync('test/tools/fixture-groupChipPlain.json', 'utf8'))


//陰影之外延px, 由元件預設陰影推得: 上16、下24、左右20(見getBoxShadowExtent)
let EXT = { top: 16, right: 20, bottom: 24, left: 20 }
let BAR = 8
let GROUP = { group: true, borderColor: '#aaa', borderColorHover: '#aaa', borderColorActive: 'orange lighten-2' }
let SCROLL = { ...GROUP, scrollable: true }


describe(NAME, function() {
    this.timeout(60000)

    let bundle = null
    let browser = null
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-groupChipScroll.mjs', { srcDir: SRC })
        browser = await launchBrowser({ showScrollbars: true })
    })
    after(async function() {
        this.timeout(600000)
        if (browser) {
            await browser.close()
        }
        removeBundle(NAME)
    })

    let ctx = null
    let page = null
    let logs = null
    let open = async (opt = {}) => {
        let r = await openPage(browser, bundle, { viewport: { width: 1400, height: 700 }, ...opt })
        ctx = r.ctx
        page = r.page
        logs = r.logs
    }
    beforeEach(async function() {
        await open()
    })
    afterEach(async function() {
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
            let v = JSON.stringify([window.geo(), window.html().length])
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
    let geo = () => page.evaluate(() => window.geo())
    //ev-ripple為漣漪指令逐次產生之隨機識別碼, 兩側皆清空
    let norm = (h) => h.replace(/ev-ripple="[^"]*"/g, 'ev-ripple=""')
    let html = async () => norm(await page.evaluate(() => window.html()))
    let set = async (key, v) => {
        await page.evaluate(({ key, v }) => {
            window.vm[key] = v
        }, { key, v })
        await settle()
    }
    let log = () => page.evaluate(() => window.log)
    let chipOf = (g, text) => g.chips[g.chipText.indexOf(text)]
    let clickText = async (text) => {
        let g = await geo()
        let c = chipOf(g, text)
        //點可見部分之中心
        let l = Math.max(c.left, g.outer ? g.outer.left : c.left)
        let r = Math.min(c.right, g.outer ? g.outer.right : c.right)
        await page.mouse.click((l + r) / 2, (c.top + c.bottom) / 2)
        await page.mouse.move(0, 0)
        await settle()
    }
    let scrollTo = async (sl) => {
        await page.evaluate((sl) => {
            let row = document.querySelector('.WGroupChipScroll .WButtonChip').parentElement
            row.parentElement.parentElement.scrollLeft = sl
        }, sl)
        await settle()
    }
    //visibleWithMargin, 作用中按鈕連同左右陰影範圍在可視區內
    let visibleWithMargin = async (text, ml = EXT.left, mr = EXT.right) => {
        let g = await geo()
        let c = chipOf(g, text)
        let okL = c.left - ml >= g.outer.left - 0.5
        let okR = c.right + mr <= g.outer.right + 0.5
        assert.ok(okL && okR, `${text}: chip[${c.left},${c.right}] margin[${ml},${mr}] outer[${g.outer.left},${g.outer.right}] sl=${g.sl}`)
    }
    //region, 比對兩張截圖之相同大小區域, 回傳差異像素數
    let shot = async () => (await page.screenshot({ type: 'png' })).toString('base64')
    //捲動容器內之文字改以灰階反鋸齒繪製(非捲動時為次像素反鋸齒), 與裁切無關, 故比對時略過按鈕本體(skip, 相對區域左上之矩形), 只比對按鈕外之陰影
    let diffRegion = (a, b, ra, rb, skip = []) => page.evaluate(async ({ a, b, ra, rb, skip }) => {
        let read = async (b64, r) => {
            let img = new Image()
            img.src = `data:image/png;base64,${b64}`
            await img.decode()
            let cv = document.createElement('canvas')
            cv.width = img.width
            cv.height = img.height
            let g = cv.getContext('2d', { willReadFrequently: true })
            g.drawImage(img, 0, 0)
            return g.getImageData(r.x, r.y, r.w, r.h).data
        }
        let da = await read(a, ra)
        let db = await read(b, rb)
        let n = 0
        let tinted = 0
        let max = 0
        let box = [Infinity, Infinity, -1, -1] //差異像素之左上與右下(相對區域左上)
        for (let i = 0; i < da.length; i += 4) {
            let x = (i / 4) % ra.w
            let y = Math.floor(i / 4 / ra.w)
            if (skip.some((s) => x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h)) {
                continue
            }
            let d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]))
            //圓角與陰影外緣於合成層重繪有至多4階之差, 被裁切時之差達數十階
            if (d > 4) {
                n++
                max = Math.max(max, d)
                box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)]
            }
            if (db[i] !== 255 || db[i + 1] !== 255 || db[i + 2] !== 255) {
                tinted++
            }
        }
        return { n, tinted, max, box }
    }, { a, b, ra, rb, skip })
    //bodyOf, 按鈕本體(內縮1px使本體邊緣之反鋸齒仍納入比對)於區域r內之相對矩形
    let bodyOf = (c, r) => ({ x: Math.ceil(c.left) + 1 - r.x, y: Math.ceil(c.top) + 1 - r.y, w: Math.floor(c.right - c.left) - 2, h: Math.floor(c.bottom - c.top) - 2 })
    let pixels = async (pts) => {
        let b64 = await shot()
        return page.evaluate(async ({ b64, pts }) => {
            let img = new Image()
            img.src = `data:image/png;base64,${b64}`
            await img.decode()
            let cv = document.createElement('canvas')
            cv.width = img.width
            cv.height = img.height
            let g = cv.getContext('2d', { willReadFrequently: true })
            g.drawImage(img, 0, 0)
            return pts.map(([x, y]) => Array.from(g.getImageData(Math.floor(x), Math.floor(y), 1, 1).data.slice(0, 3)))
        }, { b64, pts })
    }
    //cropOf, 按鈕連同陰影範圍之整數區域
    let cropOf = (c) => {
        let x = Math.floor(c.left - EXT.left)
        let y = Math.floor(c.top - EXT.top)
        return { x, y, w: Math.ceil(c.right + EXT.right) - x, h: Math.ceil(c.bottom + EXT.bottom) - y }
    }
    let spec = (s) => s.replace(/\s+/g, ' ')

    describe('未啟用: 渲染與行為同修改前', function() {

        FIXTURE.forEach((f) => {
            it(`DOM與修改前逐字相同: ${f.name}`, async function() {
                await mount(f.cfg)
                assert.strictEqual(await html(), norm(f.html))
                //明給scrollable=false亦同
                await mount({ ...f.cfg, bind: { ...f.cfg.bind, scrollable: false } })
                assert.strictEqual(await html(), norm(f.html))
            })
        })

        it('scrollable非布林值(字串)視為未啟用, 僅有Vue之型別提示', async function() {
            let f = FIXTURE[0]
            await mount({ ...f.cfg, bind: { ...f.cfg.bind, scrollable: 'true' } })
            assert.strictEqual(await html(), norm(f.html))
            assert.ok(logs.error.length > 0 && logs.error.every((v) => v.includes('Invalid prop') && v.includes('"scrollable"')), JSON.stringify(logs.error))
            logs.error.length = 0
        })

        it('props契約: 兩元件之scrollable為Boolean預設false, scrollAlign為String預設start', async function() {
            let info = await page.evaluate(() => window.propInfo())
            let expect = {
                scrollable: { isBoolean: true, def: false },
                scrollAlign: { isString: true, def: 'start' },
            }
            assert.deepStrictEqual(info, {
                check: expect,
                radio: expect,
                core: { shadows: [], actives: [], align: { isString: true, def: 'start' } },
            })
        })

        it('WGroupChipPlain為未啟用時原樣渲染slot之功能型元件: 有子節點回該陣列, 無子節點回空陣列', async function() {
            assert.deepStrictEqual(await page.evaluate(() => window.plainRender(true)), { isArray: true, length: 2, same: true })
            assert.deepStrictEqual(await page.evaluate(() => window.plainRender(false)), { isArray: true, length: 0, same: false })
        })

        it('點選之事件同修改前: 單選發input與click, 複選依序增減', async function() {
            await mount({ n: 4, value: '項1', bind: { ...GROUP } })
            await clickText('項3')
            assert.deepStrictEqual(await log(), [{ name: 'input', v: '項3' }, { name: 'click', v: ['項3', undefined] }])
            await mount({ kind: 'check', n: 4, value: ['項1'], bind: { ...GROUP } })
            await clickText('項3')
            await clickText('項1')
            assert.deepStrictEqual(await log(), [
                { name: 'input', v: ['項1', '項3'] },
                { name: 'click', v: ['項3', 'show'] },
                { name: 'input', v: ['項3'] },
                { name: 'click', v: ['項1', 'hide'] },
            ])
        })

    })

    describe('版面: 不換列、寬隨父層、高隨內容、佔位同未啟用', function() {

        it('放不下時成一列、按鈕寬與未啟用時相同, 捲軸緊貼按鈕下緣且按鈕可捲', async function() {
            await mount({ n: 12, value: '項1', width: 1200, hostStyle: 'padding-left:20px;', bind: { ...GROUP } })
            let ref = await geo()
            assert.strictEqual(new Set(ref.chips.map((c) => c.top)).size, 1)
            await mount({ n: 12, value: '項1', width: 600, bind: { ...SCROLL } })
            let g = await geo()
            assert.strictEqual(new Set(g.chips.map((c) => c.top)).size, 1)
            assert.deepStrictEqual(g.chips.map((c) => [c.width, c.height]), ref.chips.map((c) => [c.width, c.height]))
            assert.strictEqual(g.root.width, 600)
            assert.deepStrictEqual([g.barHeight, g.barTop - g.chips[0].bottom], [BAR, 0])
            assert.ok(g.sw > g.cw)
            //原生橫向捲軸已被裁掉: 捲軸帶以下之面板底緣在按鈕下方之預留區, 面板高=內容高
            assert.strictEqual(g.outer.height, g.chips[0].height + EXT.top + EXT.bottom)
        })

        it('版面佔位同未啟用: 放得下時高度與後續元素位置相同, 可捲時另讓出捲軸8px', async function() {
            await mount({ n: 3, value: '項1', bind: { ...GROUP } })
            let ref = await geo()
            await mount({ n: 3, value: '項1', bind: { ...SCROLL } })
            let g = await geo()
            assert.deepStrictEqual([g.root.height, g.after.top, g.chips[0].top], [ref.root.height, ref.after.top, ref.chips[0].top])
            assert.strictEqual(g.barHeight, 0)
            await mount({ n: 12, value: '項1', bind: { ...SCROLL } })
            let o = await geo()
            assert.deepStrictEqual([o.root.height, o.after.top, o.chips[0].top], [ref.root.height + BAR, ref.after.top + BAR, ref.chips[0].top])
        })

        it('非群組時按鈕外距保留, 高度同未啟用之單列', async function() {
            await mount({ n: 3, value: '項1', bind: {} })
            let ref = await geo()
            await mount({ n: 3, value: '項1', bind: { scrollable: true } })
            let g = await geo()
            assert.deepStrictEqual([g.root.height, g.chips[0].top, g.chips[1].left - g.chips[0].right], [ref.root.height, ref.chips[0].top, 10])
        })

        it('WGroupChipCheck亦適用, 可由scrollable切換且關閉後DOM同未啟用', async function() {
            let f = FIXTURE.find((v) => v.name === 'check-group-shadow')
            await mount({ ...f.cfg, width: 200, bind: { ...f.cfg.bind, scrollable: true } })
            let g = await geo()
            assert.strictEqual(new Set(g.chips.map((c) => c.top)).size, 1)
            assert.ok(g.sw > g.cw)
            await set('bind', { ...f.cfg.bind, scrollable: false })
            assert.strictEqual(await html(), norm(f.html))
            await set('bind', { ...f.cfg.bind, scrollable: true })
            await visibleWithMargin('項3', 20, 20)
        })

    })

    describe('陰影與焦點外框不被裁', function() {

        it('放得下時作用中光暈之像素與未啟用時相同(上下左右皆未裁)', async function() {
            await mount({ n: 3, value: '項1', hostStyle: 'padding-left:20px;', bind: { ...GROUP } })
            let ref = await geo()
            let a = await shot()
            await mount({ n: 3, value: '項1', bind: { ...SCROLL } })
            let g = await geo()
            let b = await shot()
            let r = cropOf(g.chips[0])
            r.w = Math.ceil(g.chips[2].right + EXT.right) - r.x
            assert.deepStrictEqual(cropOf(ref.chips[0]), cropOf(g.chips[0]))
            let d = await diffRegion(a, b, r, r, g.chips.map((c) => bodyOf(c, r)))
            assert.strictEqual(d.n, 0, JSON.stringify({ d, r }))
            assert.ok(d.tinted > 1000, `tinted=${d.tinted}`)
            //比對區確有光暈與按鈕之像素
            let [under] = await pixels([[g.chips[0].left + 20, g.chips[0].bottom + 5]])
            assert.ok(under[2] < under[0] - 5, `under=${under}`)
        })

        it('捲動後中段之作用中按鈕光暈與未啟用時相同', async function() {
            await mount({ n: 12, value: '項6', width: 1300, hostStyle: 'padding-left:20px;', bind: { ...GROUP } })
            let ref = await geo()
            let a = await shot()
            await mount({ n: 12, value: '項6', width: 300, bind: { ...SCROLL } })
            await page.addStyleTag({ content: '.sb{visibility:hidden}' })
            await settle()
            let g = await geo()
            assert.ok(g.sl > 0)
            let b = await shot()
            let rb = cropOf(g.chips[5])
            let skip = g.chips.filter((c) => c.right > rb.x && c.left < rb.x + rb.w).map((c) => bodyOf(c, rb))
            let d = await diffRegion(a, b, cropOf(ref.chips[5]), rb, skip)
            assert.strictEqual(d.n, 0, JSON.stringify({ d, ref: cropOf(ref.chips[5]), cur: rb }))
            assert.ok(d.tinted > 300, `tinted=${d.tinted}`)
        })

        it('預留邊距取自陰影設定, 不寫死: 自訂陰影之上下左右皆完整', async function() {
            let ring = '0 0 0 12px rgb(0,255,0)'
            await mount({ n: 3, value: '項1', bind: { ...SCROLL, shadowActiveStyle: ring } })
            let g = await geo()
            assert.strictEqual(spec(g.wrapStyle), 'margin: -12px 0px; pointer-events: none;')
            assert.ok(g.rowStyle.includes('padding: 0px 12px;'))
            let c = g.chips[0]
            let ymid = (c.top + c.bottom) / 2
            let px = await pixels([[c.left - 11, ymid], [c.left + 30, c.top - 11], [c.left + 30, c.bottom + 11]])
            assert.deepStrictEqual(px, [[0, 255, 0], [0, 255, 0], [0, 255, 0]])
            //陰影設定改變時重新推算
            await set('bind', { ...SCROLL, shadowActiveStyle: '0 0 0 5px rgb(0,255,0)' })
            assert.strictEqual(spec((await geo()).wrapStyle), 'margin: -5px 0px -8px; pointer-events: none;')
        })

        it('shadow與shadowActive取聯集, 長度單位由瀏覽器解析, inset不預留', async function() {
            await mount({ n: 3, value: '項1', bind: { ...SCROLL, shadow: true, shadowStyle: '0 0 0 14px red', shadowActiveStyle: '0 0 0 5px red' } })
            assert.ok((await geo()).rowStyle.includes('padding: 0px 14px;'))
            await mount({ n: 3, value: '項1', bind: { ...SCROLL, shadow: false, shadowStyle: '0 0 0 14px red', shadowActiveStyle: '0 0 0 0.75rem {backgroundColorActiveAlpha=0.3}' } })
            assert.ok((await geo()).rowStyle.includes('padding: 0px 12px;'))
            await mount({ n: 3, value: '項1', bind: { ...SCROLL, shadow: true, shadowStyle: 'inset 0 0 0 14px red', shadowActive: false, shadowActiveStyle: '0 0 0 30px red' } })
            let g = await geo()
            assert.ok(g.rowStyle.includes('padding: 0px 3px;'))
            assert.strictEqual(spec(g.wrapStyle), 'margin: -3px 0px -8px; pointer-events: none;')
        })

        it('全無陰影時仍容納鍵盤焦點外框', async function() {
            await mount({ n: 3, value: '項1', bind: { ...SCROLL, shadowActive: false } })
            let g = await geo()
            assert.ok(g.rowStyle.includes('padding: 0px 3px;'))
            //捲動容器不增加不可見之Tab停駐點, 第一次Tab即到首項按鈕
            await page.keyboard.press('Tab')
            await settle()
            assert.strictEqual(await page.evaluate(() => `${document.activeElement.className}|${document.activeElement.textContent.trim()}`), 'WButtonChipBtn|項1')
            let c = g.chips[0]
            let [left, top] = await pixels([[c.left - 2, (c.top + c.bottom) / 2], [c.left + 30, c.top - 2]])
            assert.deepStrictEqual([left, top], [[30, 136, 229], [30, 136, 229]])
        })

    })

    describe('作用中按鈕捲入可見範圍', function() {

        let cfg = { n: 12, width: 400, bind: { ...SCROLL } }

        it('初始值', async function() {
            await mount({ ...cfg, value: '項10' })
            await visibleWithMargin('項10')
            assert.ok((await geo()).sl > 0)
        })

        it('外部改值: 至首項、末項與中段', async function() {
            await mount({ ...cfg, value: '項10' })
            await set('value', '項1')
            assert.strictEqual((await geo()).sl, 0)
            await set('value', '項12')
            let g = await geo()
            assert.strictEqual(g.sl, g.sw - g.cw)
            await set('value', '項5')
            await visibleWithMargin('項5')
        })

        it('使用者點選僅部分可見之按鈕', async function() {
            await mount({ ...cfg, width: 440, value: '項1' })
            let g = await geo()
            //找右緣超出可視區之按鈕(其左緣仍在可視區內)
            let k = g.chips.findIndex((c) => c.left < g.outer.right - 30 && c.right > g.outer.right)
            assert.ok(k > 0, 'no partially visible chip')
            await clickText(g.chipText[k])
            await visibleWithMargin(g.chipText[k])
        })

        it('鍵盤Enter點選後捲入可見', async function() {
            await mount({ ...cfg, value: '項1' })
            let g = await geo()
            let k = g.chips.findIndex((c) => c.right + EXT.right > g.outer.right && c.left < g.outer.right - 30)
            await page.evaluate((k) => {
                document.querySelectorAll('.WButtonChipBtn')[k].focus({ preventScroll: true })
            }, k)
            await settle()
            await scrollTo(0)
            await page.keyboard.press('Enter')
            await settle()
            assert.deepStrictEqual(await log(), [{ name: 'input', v: g.chipText[k] }, { name: 'click', v: [g.chipText[k], undefined] }])
            await visibleWithMargin(g.chipText[k])
        })

        it('複選: 以最後變為作用中者為準', async function() {
            await mount({ kind: 'check', n: 12, width: 400, value: ['項11', '項2'], bind: { ...SCROLL } })
            await visibleWithMargin('項2')
            assert.strictEqual((await geo()).sl, 0)
            //同批新增兩項, 取value中最後者
            await set('value', ['項11', '項2', '項12', '項1'])
            assert.strictEqual((await geo()).sl, 0)
            //僅新增之一項即目標, 不論其他項之增刪
            await set('value', ['項2', '項1', '項9'])
            await visibleWithMargin('項9')
            //新增者排在value最前, 仍以新增者為目標而非value末項
            await set('value', ['項12', '項2', '項1', '項9'])
            await visibleWithMargin('項12')
        })

        it('複選: value內有不在items之值時不計入作用中, 其餘作用中者仍捲入', async function() {
            await mount({ kind: 'check', n: 12, width: 400, value: ['項12', '不存在項'], bind: { ...SCROLL } })
            await visibleWithMargin('項12')
            //其後新增者為項2與另一個不存在之值, 目標為項2而非value末項之不存在值
            await set('value', ['項12', '不存在項', '項2', '另一不存在項'])
            await visibleWithMargin('項2')
        })

        it('僅取消作用不捲動, 亦不因框線寬度改變而捲回其他作用中按鈕', async function() {
            await mount({ kind: 'check', n: 12, value: ['項2', '項11'], bind: { ...SCROLL } })
            await visibleWithMargin('項11')
            await scrollTo(0)
            await clickText('項2')
            assert.deepStrictEqual((await log())[0], { name: 'input', v: ['項11'] })
            assert.strictEqual((await geo()).sl, 0)
        })

        it('僅取消作用而放棄捲入目標後, 面板寬改變不捲回其他作用中按鈕(亦無錯誤輸出, 見afterEach)', async function() {
            await mount({ kind: 'check', n: 12, value: ['項2', '項11'], bind: { ...SCROLL } })
            await visibleWithMargin('項11')
            await scrollTo(0)
            await clickText('項2')
            assert.strictEqual((await geo()).sl, 0)
            await set('width', 500)
            assert.strictEqual((await geo()).sl, 0)
        })

        it('項目後到者仍捲到作用中按鈕; 內容相同之新陣列不捲動使用者位置', async function() {
            let items = Array.from({ length: 12 }, (v, i) => `項${i + 1}`)
            await mount({ items: [], value: '項10', width: 400, bind: { ...SCROLL } })
            await set('items', items)
            await visibleWithMargin('項10')
            await scrollTo(0)
            await set('items', [...items])
            assert.strictEqual((await geo()).sl, 0)
        })

        it('面板寬改變後作用中按鈕仍可見', async function() {
            await mount({ ...cfg, value: '項6', width: 1000 })
            assert.strictEqual((await geo()).sl, 0)
            await set('width', 300)
            await visibleWithMargin('項6')
        })

        it('面板寬改變而按鈕列寬不變(仍放不下)時, 作用中按鈕仍捲入可見', async function() {
            await mount({ ...cfg, value: '項10', width: 500 })
            await visibleWithMargin('項10')
            let g = await geo()
            await set('width', 380)
            let h = await geo()
            assert.ok(h.cw < g.cw && h.sw > h.cw && h.row.width === g.row.width, JSON.stringify([g.cw, h.cw, g.row.width, h.row.width]))
            await visibleWithMargin('項10')
        })

        it('無作用中按鈕時掛載與面板寬改變皆不捲動(亦無錯誤輸出, 見afterEach)', async function() {
            await mount({ n: 12, width: 400, bind: { ...SCROLL } })
            assert.strictEqual((await geo()).sl, 0)
            await set('width', 300)
            assert.strictEqual((await geo()).sl, 0)
        })

        it('陰影預留邊距於掛載當下(同一任務之微任務後, 首幀繪製前)即量得, 不先以最小邊距繪製', async function() {
            let style = await page.evaluate(async (c) => {
                window.mountCase(c)
                await Promise.resolve()
                await Promise.resolve()
                return window.geo().rowStyle
            }, { n: 12, value: '項1', width: 400, bind: { ...SCROLL } })
            assert.ok(style.includes('padding: 0px 20px;'), style)
        })

        it('陰影量測用之暫時元素量測後即移除, 不殘留於容器', async function() {
            await mount({ n: 12, value: '項1', width: 400, bind: { ...SCROLL } })
            let n = await page.evaluate(() => document.querySelector('.WGroupChipScroll').parentElement.children.length)
            assert.strictEqual(n, 1)
        })

        it('按鈕列寬改變(項目文字變長)後作用中按鈕仍可見', async function() {
            let items = Array.from({ length: 12 }, (v, i) => `項${i + 1}`)
            await mount({ items, value: '項10', width: 400, bind: { ...SCROLL } })
            await set('items', items.map((v) => (v === '項1' ? '項1很長很長很長很長很長很長很長' : v)))
            await visibleWithMargin('項10')
        })

        it('隱藏時不捲, 顯示後捲到作用中按鈕', async function() {
            await mount({ ...cfg, value: '項10', show: false })
            await set('show', true)
            await visibleWithMargin('項10')
        })

        it('掛載於未接上文件之節點, 接上後仍推算陰影並捲入', async function() {
            //未接上文件時量測函數無從取得元素, 故掛載後先等300ms再接上
            await page.evaluate((c) => window.mountCase(c), { ...cfg, value: '項10', detached: true })
            await page.waitForTimeout(300)
            await page.evaluate(() => window.attach())
            await settle()
            assert.ok((await geo()).rowStyle.includes('padding: 0px 20px;'))
            await visibleWithMargin('項10')
        })

    })

    describe('放得下時之對齊', function() {

        let gaps = async () => {
            let g = await geo()
            return [g.chips[0].left - g.outer.left, g.outer.right - g.chips[g.chips.length - 1].right]
        }

        it('預設靠起點, 其他值同start; center置中', async function() {
            await mount({ n: 3, value: '項2', bind: { ...SCROLL } })
            assert.strictEqual((await gaps())[0], EXT.left)
            await set('bind', { ...SCROLL, scrollAlign: 'abc' })
            assert.strictEqual((await gaps())[0], EXT.left)
            await set('bind', { ...SCROLL, scrollAlign: 'center' })
            let [l, r] = await gaps()
            assert.ok(Math.abs(l - r) <= 1 && l > 100, `gaps=${l},${r}`)
        })

        it('放不下時center亦由起點排列', async function() {
            await mount({ n: 12, value: '項1', bind: { ...SCROLL, scrollAlign: 'center' } })
            let g = await geo()
            assert.strictEqual(g.sl, 0)
            assert.strictEqual(g.chips[0].left - g.outer.left, EXT.left)
        })

    })

    describe('指標與手勢', function() {

        it('負外距抵銷之預留區不攔截相鄰元素之點擊', async function() {
            await mount({ n: 3, value: '項1', bind: { ...SCROLL } })
            let g = await geo()
            let c = g.chips[0]
            let pts = [[c.left + 60, c.top - 8], [c.left + 60, c.bottom + 12]]
            let ids = await page.evaluate((pts) => pts.map(([x, y]) => document.elementFromPoint(x, y).id), pts)
            assert.deepStrictEqual(ids, ['before', 'after'])
            await page.mouse.click(...pts[0])
            await page.mouse.click(...pts[1])
            assert.deepStrictEqual((await log()).map((e) => e.name), ['before', 'after'])
        })

        it('捲軸可拖曳, 滾輪與Shift滾輪於按鈕上可橫捲', async function() {
            await mount({ n: 12, value: '項1', bind: { ...SCROLL } })
            let g = await geo()
            let c = g.chips[1]
            await page.mouse.move((c.left + c.right) / 2, (c.top + c.bottom) / 2)
            await page.mouse.wheel(0, 60)
            await settle()
            assert.strictEqual((await geo()).sl, 60)
            await page.keyboard.down('Shift')
            await page.mouse.wheel(0, 40)
            await page.keyboard.up('Shift')
            await settle()
            assert.strictEqual((await geo()).sl, 100)
            await scrollTo(0)
            let y = g.barTop + BAR / 2
            await page.mouse.move(g.outer.left + 100, y)
            await page.mouse.down()
            await page.mouse.move(g.outer.left + 200, y, { steps: 8 })
            await page.mouse.up()
            await settle()
            assert.ok((await geo()).sl > 0)
        })

        it('觸控於按鈕上橫滑可橫捲', async function() {
            await ctx.close()
            await open({ hasTouch: true })
            await mount({ n: 12, value: '項1', bind: { ...SCROLL } })
            let g = await geo()
            let c = g.chips[3]
            let p = { x: Math.round((c.left + c.right) / 2), y: Math.round((c.top + c.bottom) / 2) }
            //以Input.dispatchTouchEvent產生真實觸控(本環境之synthesizeScrollGesture觸控模式不捲動, 見e2e-tooltipTouch)
            let cdp = await ctx.newCDPSession(page)
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p] })
            for (let i = 1; i <= 8; i++) {
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: p.x - i * 20, y: p.y }] })
                await page.waitForTimeout(30)
            }
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
            await settle()
            assert.ok((await geo()).sl > 50, `sl=${(await geo()).sl}`)
            //觸控捲動不視為點選
            assert.deepStrictEqual((await log()).filter((e) => e.name === 'input'), [])
        })

    })

})
