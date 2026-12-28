import assert from 'assert/strict'
import path from 'path'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-popupRemoveOpen: 顯示中之彈窗與提示窗被移除(v-if轉false、父元件銷毀)時之清理, 與內容插槽之funHide(規則帳本: 點外側之判定 R-OUT-4、R-OUT-5)
//  操作為真滑鼠與真鍵盤, 每案一個全新瀏覽器; 移除元件為使用端之程式行為, 以改寫window.vm進行
//  斷言依規格: 1) 移除後window與visualViewport之監聽回到開啟前之數目, 重複進行不累積
//              2) 內層於顯示中被移除者, 外層照常可點外側與按Esc關閉
//              3) funHide收起時一併回報input為false, 使以v-model綁定者之值同步; 未綁定者亦收起; 已收起者不重複回報
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(修前副本、變異副本), 預設工作區之src, 不改動工作區


let NAME = 'e2e-popupRemoveOpen'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null


describe(NAME, function() {
    this.timeout(180000)

    let bundle = ''
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-popupRemoveOpen.mjs', { srcDir: SRC })
    })
    after(function() {
        removeBundle(NAME)
    })

    let browser = null
    beforeEach(async function() {
        this.timeout(600000)
        browser = await launchBrowser()
    })
    afterEach(async function() {
        if (browser) {
            await browser.close()
        }
        browser = null
    })

    let openCase = async (cfg) => {
        let { page } = await openPage(browser, bundle, { viewport: { width: 800, height: 600 } })
        await page.evaluate((c) => window.mountCase(c), cfg)
        return page
    }
    let set = async (page, o) => await page.evaluate((v) => Object.assign(window.vm, v), o)
    let get = async (page, key) => await page.evaluate((k) => window.vm[k], key)
    let logs = async (page, name) => await page.evaluate((n) => window.log.filter((v) => v[0] === n), name)

    //settle, 移除之後續動作(下一次更新與20毫秒後之移出顯示清單)皆已完成
    let settle = async (page) => {
        await page.evaluate(() => new Promise((resolve) => setTimeout(() => requestAnimationFrame(() => setTimeout(resolve, 60)), 0)))
    }

    let KINDS = [
        { name: 'WPopup以v-model綁定', cfg: {} },
        { name: 'WPopup為isolated', cfg: { bind: 'none', props: { isolated: true } } },
        { name: 'WPopup之value固定為true', cfg: { bind: 'fixed' } },
        { name: 'WTooltip以v-model綁定', cfg: { comp: 'WTooltip' } },
    ]
    for (let { name, cfg } of KINDS) {
        it(`[R-OUT-4] 顯示中被移除者不留監聽: ${name}, 連續3次`, async function() {
            let page = await openCase(cfg)
            await set(page, { alive: false })
            await settle(page)
            let base = await page.evaluate(() => window.alive())

            for (let i = 0; i < 3; i++) {
                await set(page, { alive: true, shown: false })
                if (cfg.bind !== 'fixed') {
                    await page.locator('#trig').hover()
                    if (cfg.comp !== 'WTooltip') {
                        await page.locator('#trig').click()
                    }
                }
                await page.locator('#ct').waitFor({ state: 'visible', timeout: 5000 })

                //前提: 顯示中確有較多監聽, 否則下列比較不具意義
                let open = await page.evaluate(() => window.alive())
                assert.ok((open.resize || 0) > (base.resize || 0), JSON.stringify({ base, open }))

                await set(page, { alive: false })
                await settle(page)
                assert.equal(await page.locator('#ct').count(), 0)
                assert.deepEqual(await page.evaluate(() => window.alive()), base)
            }
            assert.deepEqual(await page.evaluate(() => window.errors), [])
        })
    }

    it('[R-OUT-4] 要求開啟後於同一工作內即被移除者不再開啟, 不留監聽', async function() {
        let page = await openCase({})
        await set(page, { alive: false })
        await settle(page)
        let base = await page.evaluate(() => window.alive())
        await set(page, { alive: true })
        await page.locator('#trig').waitFor({ state: 'visible' })
        await page.evaluate(() => {
            window.log.length = 0
            window.vm.$children[0].$refs.wtt.updateValue(true, 'test')
            window.vm.$destroy()
        })
        await settle(page)
        assert.deepEqual(await page.evaluate(() => window.alive()), base)
        assert.deepEqual(await logs(page, 'show'), [])
        assert.deepEqual(await page.evaluate(() => window.errors), [])
    })

    for (let how of ['點外側', '按Esc']) {
        it(`[R-OUT-4] 內層彈窗於顯示中被移除後, 外層仍可關閉: ${how}`, async function() {
            let page = await openCase({ nest: true })
            await page.locator('#outTrig').click()
            await page.locator('#trig').click()
            await page.locator('#ct').waitFor({ state: 'visible', timeout: 5000 })
            await set(page, { alive: false })
            await settle(page)
            assert.equal(await get(page, 'outShown'), true)

            if (how === '點外側') {
                await page.mouse.click(700, 500)
            }
            else {
                await page.keyboard.press('Escape')
            }
            await settle(page)
            assert.equal(await get(page, 'outShown'), false)
            assert.equal(await page.locator('#outCt').count(), 0)
        })
    }

    it('[R-OUT-5] funHide收起時回報一次input為false: 以v-model綁定者之值同步, 其後點擊觸發區照常開啟', async function() {
        let page = await openCase({})
        for (let i = 0; i < 2; i++) {
            await page.evaluate(() => {
                window.log.length = 0
            })
            await page.locator('#trig').click()
            await page.locator('#ct').waitFor({ state: 'visible', timeout: 5000 })
            assert.equal(await get(page, 'shown'), true)
            await page.waitForFunction(() => document.querySelector('.WPopperFix').getAttribute('state') === 'opened')
            await page.locator('#hide').click()
            await settle(page)
            assert.equal(await get(page, 'shown'), false)
            assert.equal(await page.locator('#ct').count(), 0)
            assert.deepEqual(await logs(page, 'input'), [['input', true], ['input', false]])
            assert.deepEqual(await logs(page, 'hide'), [['hide']])
        }
    })

    for (let { name, cfg } of KINDS.slice(1, 3)) {
        it(`[R-OUT-5] funHide: ${name}者亦收起並回報一次, 不因此重新開啟; 已收起後再呼叫不動作`, async function() {
            let page = await openCase(cfg)
            if (cfg.bind !== 'fixed') {
                await page.locator('#trig').click()
            }
            await page.locator('#ct').waitFor({ state: 'visible', timeout: 5000 })
            await page.waitForFunction(() => document.querySelector('.WPopperFix').getAttribute('state') === 'opened')
            await page.evaluate(() => {
                window.log.length = 0
                let btn = document.querySelector('#hide')
                btn.click()
                btn.click() //同一工作內再呼叫一次, 內容尚未移除
            })
            await settle(page)
            assert.equal(await page.locator('#ct').count(), 0)
            assert.deepEqual(await logs(page, 'input'), [['input', false]])
            assert.deepEqual(await logs(page, 'hide'), [['hide']])
        })
    }
})
