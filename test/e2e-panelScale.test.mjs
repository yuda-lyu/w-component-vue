import assert from 'assert'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//WPanelScale之真瀏覽器測試: 以版面尺寸斷言(不使用標準圖); 頁面由tools/e2e-entry-panelScale.mjs打包
//  預期值出處: JSDoc([scale=1]輸入放大比率數字)、範例註記(內容以自身寬度排版後再縮放, 縮放時文字不會重新換行)、CSS transform scale之定義


let poll = async (fn, expected, msg) => {
    let t = Date.now()
    while (true) {
        let last = await fn()
        try {
            assert.deepStrictEqual(last, expected, ...(msg ? [msg] : []))
            return
        }
        catch (err) {
            if (Date.now() - t > 5000) {
                throw err
            }
        }
        await new Promise((resolve) => setTimeout(resolve, 50))
    }
}


describe('e2e-panelScale', function() {

    let bundle = ''
    let browser = null
    let ctx = null
    let page = null
    let logs = null

    before(async function() {
        this.timeout(180000)
        bundle = await bundleEntry('e2e-panelScale', 'test/tools/e2e-entry-panelScale.mjs')
        browser = await launchBrowser()
    })

    after(async function() {
        if (browser) {
            await browser.close()
        }
        removeBundle('e2e-panelScale')
    })

    afterEach(async function() {
        if (ctx) {
            await ctx.close()
            ctx = null
        }
    })

    let open = async (cfg = {}) => {
        if (ctx) {
            await ctx.close()
            ctx = null
        }
        let o = await openPage(browser, bundle)
        ctx = o.ctx
        page = o.page
        logs = o.logs
        await page.evaluate((c) => window.mountCase(c), cfg)
    }

    let assertNoError = () => {
        assert.deepStrictEqual(logs.pageerror, [])
        assert.deepStrictEqual(logs.error, [])
    }

    //rect, 元素之版面矩形(含transform), 值四捨五入至整數
    let rect = (sel) => page.evaluate((s) => {
        let r = document.querySelector(s).getBoundingClientRect()
        return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
    }, sel)

    let BOX = '[data-testid="box"]'
    let ROOT = '[ev-mutation]' //組件根元素
    let AFTER = '[data-testid="after"]'

    //layout, 內容視覺矩形、組件佔位矩形, 與後方元素距組件底之距
    let layout = async () => {
        let box = await rect(BOX)
        let root = await rect(ROOT)
        let after = await rect(AFTER)
        return { box, root, gap: after.y - (root.y + root.h) }
    }

    it('P01 預設scale=1: 內容原尺寸, 組件佔位等於內容', async function() {
        await open()
        await poll(async () => (await layout()).box, { x: 20, y: 20, w: 200, h: 100 })
        assert.deepStrictEqual((await layout()).root, { x: 20, y: 20, w: 200, h: 100 })
        assertNoError()
    })

    it('P02 scale 0.5與2: 內容自左上角縮放, 組件佔位與後方元素隨縮放後尺寸', async function() {
        await open()
        await poll(async () => (await layout()).root, { x: 20, y: 20, w: 200, h: 100 })
        let gap = (await layout()).gap
        for (let [scale, w, h] of [[0.5, 100, 50], [2, 400, 200]]) {
            await open({ scale })
            await poll(async () => (await layout()).box, { x: 20, y: 20, w, h }, `scale ${scale}`)
            await poll(layout, { box: { x: 20, y: 20, w, h }, root: { x: 20, y: 20, w, h }, gap }, `scale ${scale}`)
            assertNoError()
        }
    })

    it('P03 scale非數字: 不縮放, 佔位等於內容', async function() {
        await open({ scale: 'abc' })
        await poll(async () => (await layout()).box, { x: 20, y: 20, w: 200, h: 100 })
        assert.deepStrictEqual((await layout()).root, { x: 20, y: 20, w: 200, h: 100 })
        assert.deepStrictEqual(logs.pageerror, [])
        //型別不符由Vue之prop檢查告知
        assert.strictEqual(logs.error.every((e) => e.includes('scale')), true, logs.error.join('\n'))
    })

    it('P04 scale為0: 內容與佔位皆為0', async function() {
        await open({ scale: 0 })
        await poll(async () => {
            let l = await layout()
            return [l.box.w, l.box.h, l.root.w, l.root.h]
        }, [0, 0, 0, 0])
        assertNoError()
    })

    it('P05 內容尺寸改變(高、寬): 組件重新配合縮放後尺寸', async function() {
        await open({ scale: 2 })
        await poll(async () => (await layout()).root, { x: 20, y: 20, w: 400, h: 200 })
        await page.evaluate(() => window.setProps({ boxHeight: 150 }))
        await poll(async () => (await layout()).root, { x: 20, y: 20, w: 400, h: 300 })
        await page.evaluate(() => window.setProps({ boxWidth: 260 }))
        await poll(async () => (await layout()).root, { x: 20, y: 20, w: 520, h: 300 })
        await page.evaluate(() => window.setProps({ boxWidth: 100, boxHeight: 60 }))
        await poll(async () => (await layout()).root, { x: 20, y: 20, w: 200, h: 120 })
        assertNoError()
    })

    it('P06 執行期改scale: 內容與佔位隨之改變', async function() {
        await open({ scale: 1 })
        await poll(async () => (await layout()).root, { x: 20, y: 20, w: 200, h: 100 })
        for (let [scale, w, h] of [[2, 400, 200], [0.5, 100, 50], [1.5, 300, 150]]) {
            await page.evaluate((v) => window.setProps({ scale: v }), scale)
            await poll(async () => {
                let l = await layout()
                return [l.box.w, l.box.h, l.root.w, l.root.h]
            }, [w, h, w, h], `scale ${scale}`)
        }
        assertNoError()
    })

    it('P07 文字內容以自身寬度排版後再縮放: 各縮放率下換行相同', async function() {
        let TEXT = '[data-testid="text"]'
        let size = async () => {
            let r = await page.evaluate((s) => {
                let b = document.querySelector(s).getBoundingClientRect()
                return { w: b.width, h: b.height }
            }, TEXT)
            return r
        }
        await open({ content: 'text', scale: 1 })
        await page.evaluate(() => document.fonts.ready)
        let base = await size()
        for (let scale of [0.5, 2]) {
            await page.evaluate((v) => window.setProps({ scale: v }), scale)
            await poll(async () => {
                let s = await size()
                return [Math.abs(s.w - base.w * scale) <= 1, Math.abs(s.h - base.h * scale) <= 1]
            }, [true, true], `scale ${scale}, base ${JSON.stringify(base)}`)
        }
        assertNoError()
    })

    it('P09 內容於組件內無DOM變動下改變尺寸(如圖片載入, 此處以頁面樣式表模擬): 組件重新配合', async function() {
        await open({ scale: 2 })
        await poll(async () => (await layout()).root, { x: 20, y: 20, w: 400, h: 200 })
        await page.addStyleTag({ content: '[data-testid="box"] { height: 140px !important; width: 230px !important; }' })
        await poll(async () => (await layout()).root, { x: 20, y: 20, w: 460, h: 280 })
        assertNoError()
    })

    it('P10 縮小後組件只占縮放後之範圍: 其右側與下方不被組件之內層遮住', async function() {
        await open({ scale: 0.5 })
        await poll(async () => (await layout()).root, { x: 20, y: 20, w: 100, h: 50 })
        let inside = await page.evaluate((s) => {
            let root = document.querySelector(s)
            let r = root.getBoundingClientRect()
            let points = [[r.right + 5, r.top + 5], [r.right + 50, r.bottom - 5], [r.left + 5, r.bottom + 2], [r.right - 5, r.bottom + 40]]
            return points.map(([x, y]) => root.contains(document.elementFromPoint(x, y)))
        }, ROOT)
        assert.deepStrictEqual(inside, [false, false, false, false])
        assertNoError()
    })

    it('P08 縮放後內部按鈕於所見位置可點', async function() {
        for (let [scale, w, h] of [[0.5, 40, 15], [2, 160, 60]]) {
            await open({ scale })
            await poll(async () => {
                let r = await rect('[data-testid="inner"]')
                return [r.w, r.h]
            }, [w, h])
            let r = await rect('[data-testid="inner"]')
            await page.mouse.click(r.x + r.w - 3, r.y + r.h - 3)
            await poll(() => page.evaluate(() => window.clicks), 1)
            assertNoError()
        }
    })

})
