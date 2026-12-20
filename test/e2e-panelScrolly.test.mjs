import fs from 'fs'
import path from 'path'
import assert from 'assert'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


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
            assert.deepStrictEqual(l, { warn: [], error: [], pageerror: [] })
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

    let drag = async (x0, y0, x1, y1) => {
        await page.mouse.move(x0, y0)
        await page.mouse.down()
        await page.mouse.move(x1, y1, { steps: 8 })
        await page.mouse.up()
    }

    //capture, 移開滑鼠(捲軸回到未移入之透明度)後取連續兩次相同之截圖
    let capture = async (casename) => {
        await page.mouse.move(790, 590)
        await settle(casename)
        let clip = (await info(casename)).box
        let prev = await page.screenshot({ clip })
        for (let i = 0; i < 30; i++) {
            await page.waitForTimeout(200)
            let cur = await page.screenshot({ clip })
            if (cur.equals(prev)) {
                return cur
            }
            prev = cur
        }
        throw new Error('screenshot not stable')
    }

    //compare, 於頁面內解碼兩張PNG並逐像素比較, 回傳差異像素數與差異圖
    let compare = async (a, b) => {
        return await page.evaluate(async ({ a, b }) => {
            let load = async (s) => {
                let img = new Image()
                img.src = `data:image/png;base64,${s}`
                await img.decode()
                return img
            }
            let ia = await load(a)
            let ib = await load(b)
            if (ia.width !== ib.width || ia.height !== ib.height) {
                return { n: -1, diff: null, size: [ia.width, ia.height, ib.width, ib.height] }
            }
            let cv = document.createElement('canvas')
            cv.width = ia.width
            cv.height = ia.height
            let g = cv.getContext('2d', { willReadFrequently: true })
            g.drawImage(ia, 0, 0)
            let da = g.getImageData(0, 0, cv.width, cv.height)
            g.clearRect(0, 0, cv.width, cv.height)
            g.drawImage(ib, 0, 0)
            let db = g.getImageData(0, 0, cv.width, cv.height)
            let out = g.createImageData(cv.width, cv.height)
            let n = 0
            for (let i = 0; i < da.data.length; i += 4) {
                let d = Math.max(Math.abs(da.data[i] - db.data[i]), Math.abs(da.data[i + 1] - db.data[i + 1]), Math.abs(da.data[i + 2] - db.data[i + 2]))
                let bad = d > 25
                if (bad) {
                    n++
                }
                out.data.set(bad ? [255, 0, 255, 255] : [db.data[i], db.data[i + 1], db.data[i + 2], 60], i)
            }
            g.putImageData(out, 0, 0)
            return { n, diff: cv.toDataURL('image/png').split(',')[1] }
        }, { a: a.toString('base64'), b: b.toString('base64') })
    }

    let assertBaseline = async (buf, name) => {
        let fp = path.join(fdPics, `${name}.png`)
        if (regen) {
            fs.mkdirSync(fdPics, { recursive: true })
            fs.writeFileSync(fp, buf)
            return
        }
        if (process.platform !== 'win32') {
            return
        }
        assert.ok(fs.existsSync(fp), `缺標準圖: ${fp}`)
        let base = fs.readFileSync(fp)
        let r = await compare(buf, base)
        if (r.n >= 0 && r.n <= 100) {
            return
        }
        let dir = path.resolve('testPending')
        fs.mkdirSync(dir, { recursive: true })
        let stamp = `${name}-${Date.now()}`
        fs.writeFileSync(path.join(dir, `${stamp}-capture.png`), buf)
        fs.writeFileSync(path.join(dir, `${stamp}-baseline.png`), base)
        if (r.diff) {
            fs.writeFileSync(path.join(dir, `${stamp}-diff.png`), Buffer.from(r.diff, 'base64'))
        }
        assert.fail(`${name}: 與標準圖不符, 差異像素${r.n}${r.size ? ` 尺寸${r.size}` : ''}, 證據見testPending/${stamp}-*`)
    }


    it('水平捲軸範例: 卡片陰影完整, 拖水平捲軸帶動內容並回寫scrollLeft', async function() {
        let c = 'direction x & clipPadding'
        await block(c).scrollIntoViewIfNeeded()
        await settle(c)
        let a = await info(c)
        assert.strictEqual(a.bars.length, 1)
        assert.ok(a.text.indexOf('scrollLeft: 0') >= 0, a.text)
        await assertBaseline(await capture(c), 'panel-scrolly-x-01-initial')
        await drag(a.barX.left + 30, a.barX.top + 4, a.barX.left + 80, a.barX.top + 4)
        await settle(c)
        let b = await info(c)
        assert.ok(b.sl > 50, `sl=${b.sl}`)
        assert.ok(b.text.indexOf(`scrollLeft: ${b.sl}`) >= 0, b.text)
        await assertBaseline(await capture(c), 'panel-scrolly-x-02-dragged')
    })

    it('兩向捲軸範例: 拖水平與縱向捲軸各帶動對應軸', async function() {
        let c = 'direction xy'
        await block(c).scrollIntoViewIfNeeded()
        await settle(c)
        let a = await info(c)
        assert.strictEqual(a.bars.length, 2)
        await assertBaseline(await capture(c), 'panel-scrolly-xy-01-initial')
        await drag(a.barX.left + 30, a.barX.top + 4, a.barX.left + 80, a.barX.top + 4)
        await drag(a.barY.left + 4, a.barY.top + 30, a.barY.left + 4, a.barY.top + 80)
        await settle(c)
        let b = await info(c)
        assert.ok(b.sl > 50 && b.st > 50, `sl=${b.sl} st=${b.st}`)
        await assertBaseline(await capture(c), 'panel-scrolly-xy-02-dragged')
    })

})
