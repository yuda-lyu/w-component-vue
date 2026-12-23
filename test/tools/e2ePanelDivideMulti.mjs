import assert from 'assert'
import path from 'path'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './e2e-setup.mjs'


//e2ePanelDivideMulti: e2e-panelDivideMulti*.test.mjs共用之開頁、量測與操作
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(修前副本、變異副本), 預設工作區之src, 不改動工作區; W_WAIT_MS可縮短等待上限


let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null
let WAIT_MS = Number(process.env.W_WAIT_MS) > 0 ? Number(process.env.W_WAIT_MS) : 8000


//near, 數值或巢狀陣列之近似相等; 型別不同(例如null與[])視為不等
let near = (a, b, tol = 0.06) => Array.isArray(a) || Array.isArray(b) ? Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => near(v, b[i], tol)) : typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= tol


let assertNear = (a, b, tol) => {
    assert.ok(near(a, b, tol), `${JSON.stringify(a)} != ${JSON.stringify(b)}`)
}


//setupPanel, 須於describe內呼叫: 打包測試頁, 每案一個新瀏覽器
function setupPanel(NAME) {
    let bundle = ''
    let browser = null
    let curLogs = null
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-panelDivideMulti.mjs', { srcDir: SRC })
    })
    after(function() {
        removeBundle(NAME)
    })
    beforeEach(async function() {
        this.timeout(600000) //首次啟動時可能下載瀏覽器
        browser = await launchBrowser({ showScrollbars: true })
    })
    afterEach(async function() {
        if (browser) {
            await browser.close()
        }
        browser = null
    })

    let probe = (page) => page.evaluate(() => window.probe())

    //until, 等幾何符合條件且連續兩次相同(舊版各層逐層量測, 須數輪才落定)
    let until = async (page, ok) => {
        let t0 = Date.now()
        let prev = ''
        while (Date.now() - t0 < WAIT_MS) {
            let r = await probe(page)
            let s = JSON.stringify(r)
            if (s === prev && ok(r)) {
                return r
            }
            prev = s
            await page.waitForTimeout(40)
        }
        throw new Error(`未達條件: ${prev}`)
    }

    //mount, 開頁並掛載情境; opt.noWait為true時不等各格取得尺寸
    let mount = async (cfg, opt = {}) => {
        let { ctx, page, logs } = await openPage(browser, bundle, { viewport: { width: 1000, height: 700 }, ...opt })
        curLogs = logs
        await page.evaluate((c) => window.mountCase(c), cfg)
        if (opt.noWait !== true) {
            await until(page, (r) => r.panes.length > 0 && r.panes.every((p) => p.v[3] > 0))
        }
        return Object.assign(page, { ctx })
    }

    let set = async (page, kp) => {
        await page.evaluate((o) => {
            Object.keys(o).forEach((k) => window.vm.$set(window.vm.p, k, o[k]))
        }, kp)
    }

    let evs = (page, name) => page.evaluate((n) => window.vm.evs.filter((e) => e[0] === n).map((e) => e[1]), name)

    //drag, 自組件內座標(x,y)按下拖至(x2,y2)放開
    let drag = async (page, [x, y], [x2, y2]) => {
        await page.mouse.move(x, y)
        await page.mouse.down()
        await page.mouse.move((x + x2) / 2, (y + y2) / 2)
        await page.mouse.move(x2, y2)
        await page.mouse.up()
    }

    let noErr = () => {
        assert.deepStrictEqual([...curLogs.pageerror, ...curLogs.error], [])
    }

    let logs = () => curLogs

    //clearEvs, 清空已收得之事件
    let clearEvs = (page) => page.evaluate(() => {
        window.vm.evs.splice(0)
    })

    return { mount, probe, until, set, evs, clearEvs, drag, noErr, logs }
}


export {
    near,
    assertNear,
    setupPanel
}
