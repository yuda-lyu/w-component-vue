import path from 'path'
import assert from 'assert'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'
import { shotStable, assertBaseline } from './tools/e2eShots.mjs'


//e2e-panelScrolly: 範例頁之「水平捲軸」與「兩向捲軸」二例, 以真滑鼠拖自訂捲軸, 驗畫面與回寫, 並比對標準圖
//  頁面為src/AppZoneWPanelScrolly.vue(見test/tools/e2e-entry-panelScrollyExamples.mjs), 以佔版面之原生捲軸啟動(桌面瀏覽器之外觀)
//  標準圖: test/pics/panel-scrolly/; 只於win32比對像素(字型與捲軸外觀隨平台而異), 其他平台只作語意斷言
//    產製: 環境變數E2E_REGEN=1改為寫檔; E2E_PICS_DIR改寫入或讀取之資料夾
//    比對: 同尺寸, 任一色版差大於25之像素數不得超過100; 失敗時於./testPending/留存capture、baseline與diff


let NAME = 'e2e-panelScrolly'
let fdPics = path.resolve(process.env.E2E_PICS_DIR || 'test/pics/panel-scrolly')
let regen = process.env.E2E_REGEN === '1'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null


describe(NAME, function() {
    this.timeout(180000)

    let bundle = null
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-panelScrollyExamples.mjs', { srcDir: SRC })
    })
    after(function() {
        removeBundle(NAME)
    })

    let browser = null
    let page = null
    let logs = null
    beforeEach(async function() {
        this.timeout(600000)
        browser = await launchBrowser({ showScrollbars: true })
        let r = await openPage(browser, bundle)
        page = r.page
        logs = r.logs
    })
    afterEach(async function() {
        this.timeout(600000)
        let l = logs
        logs = null
        if (browser) {
            await browser.close()
            browser = null
        }
        if (l) {
            assert.deepStrictEqual(l, { warn: [], error: [], pageerror: [], external: [] })
        }
    })

    //block, 取得範例區塊(依demolink顯示之casename)
    let block = (casename) => page.locator('.bk', { has: page.getByText(casename, { exact: true }) })

    //info, 範例區塊內殼與自訂捲軸之位置與捲動量
    let info = (casename) => block(casename).evaluate((bk) => {
        let detect = bk.querySelector('div[style*="overflow: scroll"]')
        let shell = detect.closest('div[style*="box-sizing: content-box"]').querySelector('div[style*="content-box"][style*="scroll"]')
        let bars = Array.from(bk.querySelectorAll('.sb')).map((b) => {
            let q = b.getBoundingClientRect()
            return { axis: b.style.overflowX === 'auto' ? 'x' : 'y', left: q.left, top: q.top, width: q.width, height: q.height }
        })
        let q = bk.getBoundingClientRect()
        return {
            sl: shell.scrollLeft,
            st: shell.scrollTop,
            bars,
            barX: bk.querySelector('.sb') ? bars.find((b) => b.axis === 'x') : null,
            barY: bars.find((b) => b.axis === 'y') || null,
            box: { x: q.left, y: q.top, width: 320, height: q.height },
            text: bk.textContent,
        }
    })

    let settle = async (casename) => {
        let prev = null
        for (let i = 0; i < 100; i++) {
            let cur = JSON.stringify(await info(casename))
            if (cur === prev) {
                return
            }
            prev = cur
            await page.waitForTimeout(400)
        }
        throw new Error('not settled')
    }

    //drag, 移至起點、按下與分8步之每一步後各待兩個影格才走下一步
    //  一次送出多步再放開時, 高負載下最後幾步未套用即放開, 捲動量少一截; 按下後不待影格時, 起算點偶差1px
    let frames = () => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    let drag = async (x0, y0, x1, y1) => {
        await page.mouse.move(x0, y0)
        await frames()
        await page.mouse.down()
        await frames()
        for (let i = 1; i <= 8; i++) {
            await page.mouse.move(x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8)
            await frames()
        }
        await page.mouse.up()
    }

    //capture, 移開滑鼠(捲軸回到未移入之透明度)後取連續兩次相同之截圖
    let capture = async (casename) => {
        await page.mouse.move(790, 590)
        await settle(casename)
        return shotStable(page, (await info(casename)).box)
    }

    let assertPic = (buf, name) => assertBaseline(page, buf, name, { fdPics, regen })


    it('水平捲軸範例: 卡片陰影完整, 拖水平捲軸帶動內容並回寫scrollLeft', async function() {
        let c = 'direction x & clipPadding'
        await block(c).scrollIntoViewIfNeeded()
        await settle(c)
        let a = await info(c)
        assert.strictEqual(a.bars.length, 1)
        assert.ok(a.text.indexOf('scrollLeft: 0') >= 0, a.text)
        await assertPic(await capture(c), 'panel-scrolly-x-01-initial')
        await drag(a.barX.left + 30, a.barX.top + 4, a.barX.left + 80, a.barX.top + 4)
        await settle(c)
        let b = await info(c)
        assert.ok(b.sl > 50, `sl=${b.sl}`)
        assert.ok(b.text.indexOf(`scrollLeft: ${b.sl}`) >= 0, b.text)
        await assertPic(await capture(c), 'panel-scrolly-x-02-dragged')
    })

    it('捲軸顏色範例: 深色底之捲軸為所給之色, 滑鼠移入時改為移入色, 移出復原; 他例之捲軸仍為預設色', async function() {
        let c = 'barColor & barColorHover'
        let color = (casename) => block(casename).evaluate((bk) => getComputedStyle(bk.querySelector('.sb')).scrollbarColor)
        await block(c).scrollIntoViewIfNeeded()
        await settle(c)
        assert.strictEqual(await color(c), 'rgba(255, 255, 255, 0.6) rgba(0, 0, 0, 0)')
        assert.strictEqual(await color('default'), 'rgba(0, 0, 0, 0.3) rgba(0, 0, 0, 0)')
        let q = (await info(c)).barY
        await page.mouse.move(q.left - 60, q.top + 50)
        await settle(c)
        assert.strictEqual(await color(c), 'rgba(255, 255, 255, 0.9) rgba(0, 0, 0, 0)')
        await page.mouse.move(790, 590)
        await settle(c)
        assert.strictEqual(await color(c), 'rgba(255, 255, 255, 0.6) rgba(0, 0, 0, 0)')
    })

    it('兩向捲軸範例: 拖水平與縱向捲軸各帶動對應軸', async function() {
        let c = 'direction xy'
        await block(c).scrollIntoViewIfNeeded()
        await settle(c)
        let a = await info(c)
        assert.strictEqual(a.bars.length, 2)
        await assertPic(await capture(c), 'panel-scrolly-xy-01-initial')
        await drag(a.barX.left + 30, a.barX.top + 4, a.barX.left + 80, a.barX.top + 4)
        await drag(a.barY.left + 4, a.barY.top + 30, a.barY.left + 4, a.barY.top + 80)
        await settle(c)
        let b = await info(c)
        assert.ok(b.sl > 50 && b.st > 50, `sl=${b.sl} st=${b.st}`)
        await assertPic(await capture(c), 'panel-scrolly-xy-02-dragged')
    })

})
