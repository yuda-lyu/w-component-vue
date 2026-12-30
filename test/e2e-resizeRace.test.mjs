import path from 'path'
import assert from 'assert/strict'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-resizeRace: 依尺寸事件更新版面之元件, 於「事件待送期間尺寸又變, 下一幀之前改回所報之尺寸」時之結果(規則帳本二十一: R-DA-9同類站點)
//  偵測器此後不再發出事件(尺寸與上次所報相同), 故元件於事件內讀取當下之尺寸者會停在中間之尺寸; 應以事件所報之尺寸為準
//  WDrawer之同類案在e2e-drawerAutoSwitch
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(改動前副本、變異副本)


let NAME = 'e2e-resizeRace'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null


describe(NAME, function() {
    this.timeout(60000)

    let bundle = null
    let browser = null
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-resizeRace.mjs', { srcDir: SRC })
        browser = await launchBrowser()
    })
    after(async function() {
        this.timeout(600000)
        if (browser) {
            await browser.close()
        }
        removeBundle(NAME)
    })

    let ctxs = []
    afterEach(async function() {
        for (let ctx of ctxs) {
            await ctx.close()
        }
        ctxs = []
    })

    //open, 開新頁以尺寸v掛載, 等偵測器首次送達
    let open = async (key, v) => {
        let { ctx, page, logs } = await openPage(browser, bundle, { viewport: { width: 900, height: 700 } })
        ctxs.push(ctx)
        await page.evaluate(([k, s]) => window.mountCase(k, s), [key, v])
        await page.evaluate(() => window.settled())
        return { page, logs }
    }

    //show, 有彈窗者以真滑鼠點開
    let show = async (page, sel) => {
        if (sel) {
            await page.locator(sel).first().click()
            await page.locator('.WPopperFix[state="opened"]').waitFor({ state: 'attached', timeout: 15000 })
        }
    }

    let read = (page) => page.evaluate(() => window.read())

    //stable, 讀值連續相同且非空之值
    let stable = async (page) => {
        let pre = null
        let n = 0
        for (let k = 0; k < 200; k++) {
            let v = await read(page)
            n = v !== null && v !== 0 && v === pre ? n + 1 : 0
            pre = v
            if (n >= 5) {
                return v
            }
            await page.waitForTimeout(30)
        }
        throw new Error(`讀值未穩定: ${pre}`)
    }

    //until, 等讀值成為v; 元件更新版面有去抖動(WImageCascading為0.3秒), 其間讀到之舊值亦連續相同, 不可以stable之結果判定
    let until = async (page, v) => {
        await page.waitForFunction((v) => window.read() === v, v, { timeout: 15000 }).catch(() => {})
        return await stable(page)
    }

    let cases = [
        { key: 'imageCascading', name: 'WImageCascading: 圖片寬', v0: 300, v1: 600, sel: null },
        { key: 'groupChipScroll', name: 'WGroupChipCheck之scrollable: 由放得下變為須捲動', v0: 900, v1: 200, sel: null },
        { key: 'groupChipScroll', name: 'WGroupChipCheck之scrollable: 由須捲動變為放得下', v0: 200, v1: 900, sel: null },
        { key: 'groupChipRow', name: 'WGroupChipCheck之scrollable: 容器寬不變而項目文字變長, 由放得下變為須捲動', v0: 1, v1: 4, sel: null },
        { key: 'groupChipRow', name: 'WGroupChipCheck之scrollable: 容器寬不變而項目文字變短, 由須捲動變為放得下', v0: 4, v1: 1, sel: null },
        { key: 'textSelect', name: 'WTextSelect: 彈窗與元件之間距', v0: 34, v1: 74, sel: '#frame [tabindex="0"]' },
        { key: 'textSuggest', name: 'WTextSuggest: 彈窗與元件之間距', v0: 34, v1: 74, sel: '#frame input' },
    ]

    for (let { key, name, v0, v1, sel } of cases) {
        for (let back of ['task', 'frame']) {
            it(`${name}, 事件送達時尺寸暫為前值而${back === 'task' ? '隨即' : '於下一幀偵測前'}改回者, 以所報之尺寸為準`, async function() {

                //expected, 直接以v1與v0掛載之結果
                let e1 = await open(key, v1)
                await show(e1.page, sel)
                let r1 = await stable(e1.page)
                let e0 = await open(key, v0)
                await show(e0.page, sel)
                let r0 = await stable(e0.page)
                assert.notEqual(r0, r1, '前提: 兩種尺寸之結果不同')

                let { page, logs } = await open(key, v0)
                let n = await page.evaluate(([a, b, c]) => window.race(a, b, c), [v0, v1, back])
                assert.ok(n > 0, '前提: 有事件待送')
                await page.evaluate(() => window.settled())
                await show(page, sel)
                assert.equal(await until(page, r1), r1)

                assert.deepEqual(logs.pageerror, [])
                assert.deepEqual(logs.error, [])
                assert.deepEqual(await page.evaluate(() => window.renderErrors), [])
            })
        }
    }

})
