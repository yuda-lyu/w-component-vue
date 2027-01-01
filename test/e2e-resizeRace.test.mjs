import path from 'path'
import assert from 'assert/strict'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-resizeRace: 依尺寸事件更新版面之元件, 於「事件待送期間尺寸又變, 下一幀之前改回所報之尺寸」時之結果(規則帳本二十一: R-DA-9同類站點)
//  偵測器此後不再發出事件(尺寸與上次所報相同), 故元件於事件內讀取當下之尺寸者會停在中間之尺寸; 應以事件所報之尺寸為準
//  規則帳本二十五: R-SIZE-REPORTED、R-SIZE-PAIR、R-SIZE-RECHECK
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

    //show, 有彈窗者以真滑鼠點開, 有提示者以真滑鼠移入(act為'hover'); wait為已顯示之選擇器. 滑桿之滑塊上有接收事件之疊層, 故force
    let show = async (page, { sel, act = 'click', wait = '.WPopperFix[state="opened"]' }) => {
        if (sel) {
            await page.locator(sel).first()[act]({ force: act === 'hover' })
            await page.locator(wait).waitFor({ state: 'attached', timeout: 15000 })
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

    //same, 讀值為與基準之相對位置或總高, 正確時不隨尺寸而異者; 其分辨力由修前版為紅證明
    let same = ['listExpand', 'listVertical', 'slider', 'tooltip']

    //until, 等讀值成為v; 元件更新版面有去抖動(WImageCascading為0.3秒), 其間讀到之舊值亦連續相同, 不可以stable之結果判定
    let until = async (page, v) => {
        await page.waitForFunction((v) => window.read() === v, v, { timeout: 15000 }).catch(() => {})
        return await stable(page)
    }

    //cases, early為true者於尺寸改變前即已顯示彈窗, 其預期為顯示後由v0改為v1而無競態之結果(選色器彈窗之高於開啟當下與開啟後之限制不同)
    let OPENED = '.WPopperFix[state="opened"]'
    let cases = [
        { key: 'imageCascading', name: 'WImageCascading: 圖片寬', v0: 300, v1: 600, sel: null },
        { key: 'groupChipScroll', name: 'WGroupChipCheck之scrollable: 由放得下變為須捲動', v0: 900, v1: 200, sel: null },
        { key: 'groupChipScroll', name: 'WGroupChipCheck之scrollable: 由須捲動變為放得下', v0: 200, v1: 900, sel: null },
        { key: 'groupChipRow', name: 'WGroupChipCheck之scrollable: 容器寬不變而項目文字變長, 由放得下變為須捲動', v0: 1, v1: 4, sel: null },
        { key: 'groupChipRow', name: 'WGroupChipCheck之scrollable: 容器寬不變而項目文字變短, 由須捲動變為放得下', v0: 4, v1: 1, sel: null },
        { key: 'textSelect', name: 'WTextSelect: 彈窗與元件之間距', v0: 34, v1: 74, sel: '#frame [tabindex="0"]' },
        { key: 'textSuggest', name: 'WTextSuggest: 彈窗與元件之間距', v0: 34, v1: 74, sel: '#frame input' },
        { key: 'badge', name: 'WBadge: 為徽章預留之寬', v0: 'ab', v1: 'abcdefghijklmnop' },
        { key: 'colorSelect', name: 'WColorSelect: 放不下時之彈窗高', v0: 120, v1: 420, sel: '#frame [tabindex="0"]', wait: OPENED, early: true },
        { key: 'dialogHead', name: 'WDialog: 頁首變寬時標題讓出之寬', v0: 20, v1: 220, early: true },
        { key: 'dialogFooter', name: 'WDialog: 頁尾變高時內容區讓出之高', v0: 20, v1: 120, early: true },
        { key: 'listExpand', name: 'WListExpand: 頁首換行時清單區之高', v0: 600, v1: 200 },
        { key: 'listVertical', name: 'WListVertical: 頁首換行時清單區之高', v0: 600, v1: 200 },
        { key: 'listExpandItem', name: 'WListExpandItem: 展開區之高', v0: 40, v1: 160 },
        { key: 'listHorizontal', name: 'WListHorizontal: 底線之寬', v0: 12, v1: 30 },
        { key: 'panelScale', name: 'WPanelScale: 外框之寬', v0: 60, v1: 200 },
        { key: 'scrollyContent', name: 'WPanelScrollyCore: 隨內容之面板高', v0: 50, v1: 150 },
        { key: 'scrollyBar', name: 'WPanelScrollyCore: 縱向捲軸之可捲長', v0: 300, v1: 900 },
        { key: 'scrollyBarX', name: 'WPanelScrollyCore: 水平捲軸之可捲長', v0: 300, v1: 600 },
        { key: 'textarea', name: 'WTextareaCore: 自動高', v0: 600, v1: 250 },
        { key: 'slider', name: 'WSlider: 提示位置', v0: '0.8rem', v1: '2.4rem', sel: '.ts', act: 'hover', wait: '.WPopperFix', early: true },
        { key: 'tooltip', name: 'WTooltip: 彈窗位置', v0: 60, v1: 260, sel: '.trigger', wait: OPENED, early: true },
    ]

    for (let c of cases) {
        let { key, name, v0, v1 } = c
        for (let back of ['task', 'frame']) {
            it(`${name}, 事件送達時尺寸暫為前值而${back === 'task' ? '隨即' : '於下一幀偵測前'}改回者, 以所報之尺寸為準`, async function() {

                //expected, 直接以v1與v0掛載之結果, early者之r1為顯示後由v0改為v1之結果
                let expect = async (from, to) => {
                    let { page } = await open(key, from)
                    await show(page, c)
                    let r = await stable(page)
                    if (from !== to) {
                        await page.evaluate((v) => window.setSize(v), to)
                        await page.evaluate(() => window.settled())
                        r = await stable(page)
                    }
                    return r
                }
                let [r1, r0] = await Promise.all([expect(c.early ? v0 : v1, v1), expect(v0, v0)])
                if (!same.includes(key)) {
                    assert.notEqual(r0, r1, '前提: 兩種尺寸之結果不同')
                }

                let { page, logs } = await open(key, v0)
                if (c.early) {
                    await show(page, c)
                    await stable(page)
                }
                let n = await page.evaluate(([a, b, c]) => window.race(a, b, c), [v0, v1, back])
                assert.ok(n > 0, '前提: 有事件待送')
                await page.evaluate(() => window.settled())
                if (!c.early) {
                    await show(page, c)
                }
                assert.equal(await until(page, r1), r1)

                assert.deepEqual(logs.pageerror, [])
                assert.deepEqual(logs.error, [])
                assert.deepEqual(await page.evaluate(() => window.renderErrors), [])
            })
        }
    }

})
