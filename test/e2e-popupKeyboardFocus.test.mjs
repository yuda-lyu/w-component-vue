import assert from 'assert'
import path from 'path'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-popupKeyboardFocus: WPopup以鍵盤開啟時之焦點移入、Tab循環、關閉交回觸發層, 及滑鼠、觸控、程式開啟行為不變之真瀏覽器測試
//  測試頁(test/tools/e2e-entry-keyboardFocus.mjs)以真src打包組件; 操作一律真鍵盤、真滑鼠與觸控, 每個案例一個全新瀏覽器
//  斷言依規格: 1) 僅觸發層內以Enter、空白鍵開啟者, 焦點移入內容第一個可聚焦元素(無則內容容器)且啟動鍵放開前不移, 2) Tab與Shift+Tab於內容內循環,
//  3) Esc、內容按鈕與點擊外部空白處關閉時焦點交回觸發層; 使用者已移往他處者不搶, 4) 滑鼠、觸控與程式開啟者焦點與Tab順序不變
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(修前副本、變異副本), 預設工作區之src, 不改動工作區


let NAME = 'e2e-popupKeyboardFocus'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null

//套件焦點色(blue darken-1, #1e88e5)之計算後輪廓(含外移1px)
let FOCUS_OUTLINE = { style: 'solid', width: '2px', color: 'rgb(30, 136, 229)', offset: '1px' }


describe(NAME, function() {
    this.timeout(180000)

    let bundle = ''
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-keyboardFocus.mjs', { srcDir: SRC })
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

    //openCase, 開頁並掛載情境, 等受測元素出現
    let openCase = async (cmp, opt = {}) => {
        let { ctx, page, logs } = await openPage(browser, bundle, { viewport: { width: 800, height: 700 }, hasTouch: opt.hasTouch })
        await page.evaluate((c) => window.mountCase({ cmp: c }), cmp)
        await page.locator('.WTooltipTrigger').first().waitFor({ state: 'visible', timeout: 10000 })
        return { ctx, page, logs }
    }
    let where = async (page) => await page.evaluate(() => window.where())
    let outline = async (page) => await page.evaluate(() => window.outlineOfFocus())
    let vm = async (page, key) => await page.evaluate((k) => window.vm[k], key)
    let scrollY = async (page) => await page.evaluate(() => window.scrollY)

    //waitShown, 等顯示中之彈窗數
    let waitShown = async (page, n) => {
        await page.waitForFunction((k) => window.popupTexts().length === k, n, { timeout: 5000 })
    }

    //waitWhere, 等焦點落在指定代號(移焦發生於啟動鍵放開後之下一個macrotask)
    let waitWhere = async (page, target) => {
        await page.waitForFunction((t) => window.where() === t, target, { timeout: 5000 }).catch(async () => {
            assert.fail(`焦點應在 ${target}, 實際在 ${await where(page)}`)
        })
    }

    //tabTo, 自#before起按Tab直到焦點落在指定代號(至多20次)
    let tabTo = async (page, target) => {
        await page.locator('#before').focus()
        for (let i = 0; i < 20; i++) {
            await page.keyboard.press('Tab')
            if (await where(page) === target) {
                return
            }
        }
        assert.fail(`Tab無法到達 ${target}`)
    }

    //tabs, 連按n次Tab(shift時為Shift+Tab)並記錄各次落點
    let tabs = async (page, n, shift = false) => {
        let seq = []
        for (let i = 0; i < n; i++) {
            await page.keyboard.press(shift ? 'Shift+Tab' : 'Tab')
            seq.push(await where(page))
        }
        return seq
    }

    //openByKey, Tab至觸發層按啟動鍵開啟, 等焦點移入指定處
    let openByKey = async (page, key, target, trigger = 'trigger') => {
        await tabTo(page, trigger)
        await page.keyboard.press(key)
        await waitShown(page, 1)
        await waitWhere(page, target)
    }

    describe('鍵盤開啟: 焦點移入', function() {

        for (let [key, label] of [['Enter', 'Enter'], ['Space', '空白鍵']]) {

            it(`觸發層按${label}開啟: 焦點移入內容第一個可聚焦元素, 不捲動頁面, 只開啟一次`, async function() {
                let { page } = await openCase('popup')
                await openByKey(page, key, 'in-btn@popup')
                assert.strictEqual(await scrollY(page), 0)
                assert.strictEqual(await vm(page, 'shows'), 1)
            })

            it(`啟動鍵(${label})按住期間焦點不移, 放開後才移入且不觸發內容元素`, async function() {
                let { page } = await openCase('popupItem')
                await tabTo(page, 'trigger')
                await page.keyboard.down(key === 'Space' ? ' ' : key)
                await waitShown(page, 1)
                await page.waitForTimeout(600)
                assert.strictEqual(await where(page), 'trigger', '按住期間')
                await page.keyboard.up(key === 'Space' ? ' ' : key)
                await waitWhere(page, 'item@popup')
                assert.strictEqual(await vm(page, 'items'), 0, '啟動鍵之keyup不落在內容元素上')
            })

        }

        it('觸發區內為按鈕: 按Enter與空白鍵開啟後焦點皆移入內容', async function() {
            let { page } = await openCase('popupBtn')
            for (let [i, key] of ['Enter', 'Space'].entries()) {
                await page.locator('#inner-btn').focus()
                await page.keyboard.press(key)
                await waitShown(page, 1)
                await waitWhere(page, 'in-btn@popup')
                assert.strictEqual(await vm(page, 'shows'), i + 1, `${key}只開啟一次`)
                await page.keyboard.press('Escape')
                await waitShown(page, 0)
                await waitWhere(page, 'trigger')
            }
        })

        for (let [key, label] of [['Enter', 'Enter'], ['Space', '空白鍵']]) {

            it(`觸發區為WButtonChip(v-model): 按${label}開啟後焦點移入內容, Esc交回觸發層`, async function() {
                let { page } = await openCase('chipInPopup')
                await openByKey(page, key, 'in-btn@popup', 'chip-btn')
                await page.keyboard.press('Escape')
                await waitShown(page, 0)
                await waitWhere(page, 'trigger')
            })

        }

        it('輔助技術之啟動(無keydown之可信click, detail為0)開啟: 焦點移入內容', async function() {
            let { ctx, page } = await openCase('popupBtn')
            let cdp = await ctx.newCDPSession(page)
            await tabTo(page, 'inner-btn')
            //以字元事件啟動焦點所在之按鈕: 瀏覽器送出可信之click而不送keydown, 同螢幕閱讀器之虛擬點擊
            await cdp.send('Input.dispatchKeyEvent', { type: 'char', text: '\r' })
            await waitShown(page, 1)
            await waitWhere(page, 'in-btn@popup')
        })

        it('啟動鍵未開啟彈窗後隨即以滑鼠右鍵開啟(不產生click): 焦點不移入內容', async function() {
            let { page } = await openCase('popupInnerStop')
            await tabTo(page, 'stop')
            await page.keyboard.press('Enter')
            assert.strictEqual(await vm(page, 'shows'), 0)
            await page.locator('#stop').click({ button: 'right' })
            await waitShown(page, 1)
            await page.waitForTimeout(400) //移焦為延後執行, 等過後讀取
            assert.strictEqual(await where(page), 'stop')
        })

        it('v-model彈窗之觸發層按Enter開啟: 焦點移入內容', async function() {
            let { page } = await openCase('popupModel')
            await openByKey(page, 'Enter', 'in-btn@popup')
        })

        it('內容無可聚焦元素: 焦點移至內容容器(顯示焦點輪廓), Tab與Shift+Tab停在原處, Esc交回觸發層', async function() {
            let { page } = await openCase('popupText')
            await openByKey(page, 'Enter', 'popup-content')
            assert.deepStrictEqual(await outline(page), FOCUS_OUTLINE)
            assert.deepStrictEqual(await tabs(page, 2), ['popup-content', 'popup-content'])
            assert.deepStrictEqual(await tabs(page, 2, true), ['popup-content', 'popup-content'])
            await page.keyboard.press('Escape')
            await waitShown(page, 0)
            await waitWhere(page, 'trigger')
        })

    })

    describe('Tab循環與關閉', function() {

        it('Tab與Shift+Tab於內容內循環', async function() {
            let { page } = await openCase('popup')
            await openByKey(page, 'Enter', 'in-btn@popup')
            assert.deepStrictEqual(await tabs(page, 4), ['in-input@popup', 'in-close@popup', 'in-btn@popup', 'in-input@popup'])
            assert.deepStrictEqual(await tabs(page, 4, true), ['in-btn@popup', 'in-close@popup', 'in-input@popup', 'in-btn@popup'])
        })

        it('Esc關閉: 焦點交回觸發層, 之後Tab依頁面順序離開', async function() {
            let { page } = await openCase('popup')
            await openByKey(page, 'Enter', 'in-btn@popup')
            await page.keyboard.press('Escape')
            await waitShown(page, 0)
            await waitWhere(page, 'trigger')
            assert.deepStrictEqual(await tabs(page, 1), ['after'])
        })

        it('以內容按鈕關閉: 焦點交回觸發層', async function() {
            let { page } = await openCase('popup')
            await openByKey(page, 'Enter', 'in-btn@popup')
            await page.locator('#in-close').focus()
            await page.keyboard.press('Enter')
            await waitShown(page, 0)
            await waitWhere(page, 'trigger')
        })

        it('點擊外部空白處關閉: 焦點交回觸發層且不捲動', async function() {
            let { page } = await openCase('popup')
            await openByKey(page, 'Enter', 'in-btn@popup')
            await page.mouse.click(600, 500)
            await waitShown(page, 0)
            await waitWhere(page, 'trigger')
            assert.strictEqual(await scrollY(page), 0)
        })

        it('點擊外部可聚焦元素關閉: 焦點留在該元素, 不搶回', async function() {
            let { page } = await openCase('popup')
            await openByKey(page, 'Enter', 'in-btn@popup')
            await page.locator('#before').click()
            await waitShown(page, 0)
            await page.waitForTimeout(400)
            assert.strictEqual(await where(page), 'before')
        })

        it('巢狀彈窗: 內層開啟焦點移入內層且循環, Esc逐層交回各自之觸發層', async function() {
            let { page } = await openCase('nested')
            await openByKey(page, 'Enter', 'trigger@popup')
            await page.keyboard.press('Enter')
            await waitShown(page, 2)
            await waitWhere(page, 'in2@popup')
            assert.deepStrictEqual(await tabs(page, 2), ['in2@popup', 'in2@popup'])
            await page.keyboard.press('Escape')
            await waitShown(page, 1)
            await waitWhere(page, 'trigger@popup')
            //內層收合之過渡期間(約200ms)彈窗層級尚未更新, 此時按下之Esc無人處理(滑鼠開啟之巢狀彈窗於改前亦同), 故等其收合完成
            await page.waitForTimeout(600)
            await page.keyboard.press('Escape')
            await waitShown(page, 0)
            await waitWhere(page, 'trigger')
        })

    })

    describe('以WPopup組成之組件', function() {

        it('WTextSelect: 鍵盤開啟焦點移至第一個項目(不因開啟鍵而選取), Tab循環, Enter選取後交回觸發層', async function() {
            let { page } = await openCase('select')
            await openByKey(page, 'Enter', 'div:alpha@popup', 'trigger@box-select')
            assert.strictEqual(await vm(page, 'sel'), 'alpha')
            assert.deepStrictEqual(await tabs(page, 3), ['div:beta@popup', 'div:gamma@popup', 'div:alpha@popup'])
            assert.deepStrictEqual(await tabs(page, 1), ['div:beta@popup'])
            await page.keyboard.press('Enter')
            await page.waitForFunction(() => window.vm.sel === 'beta', null, { timeout: 5000 })
            await waitShown(page, 0)
            await waitWhere(page, 'trigger@box-select')
        })

        it('WTextSelect: 無項目時點擊與按Enter皆不開啟、不發事件; 項目到齊後不自行開啟, 再點一次即開啟, 點外部關閉', async function() {
            let { page } = await openCase('select')
            let log = () => page.evaluate(() => window.vm.log.slice())
            //settle, 等組件之計時器(20ms)與重繪皆已執行
            let settle = () => page.evaluate(() => new Promise((resolve) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(resolve)), 100)))
            let list = await page.evaluate(() => {
                let r = window.vm.list
                window.vm.list = []
                return r
            })
            await page.locator('#box-select .WTooltipTrigger').click()
            await settle()
            await tabTo(page, 'trigger@box-select')
            await page.keyboard.press('Enter')
            await settle()
            assert.deepStrictEqual(await log(), [])
            await page.evaluate((v) => {
                window.vm.list = v
            }, list)
            await settle()
            await waitShown(page, 0)
            assert.deepStrictEqual(await log(), [])
            await page.locator('#box-select .WTooltipTrigger').click()
            await waitShown(page, 1)
            await page.mouse.click(780, 680)
            await waitShown(page, 0)
            await page.waitForFunction(() => window.vm.log.length >= 4, null, { timeout: 5000 })
            assert.deepStrictEqual((await log()).sort(), ['focused-false', 'focused-true', 'panel-false', 'panel-true'])
        })

        it('WPopupEditText: 鍵盤開啟焦點移至輸入框, Tab至儲存鈕按Enter後交回觸發層', async function() {
            let { page } = await openCase('editText')
            await openByKey(page, 'Enter', 'input:@popup', 'trigger@box-edit')
            await page.keyboard.press('End')
            await page.keyboard.type('!')
            assert.deepStrictEqual(await tabs(page, 1), ['chip-btn@popup'])
            await page.keyboard.press('Enter')
            await page.waitForFunction(() => window.vm.edit === 'Edit me!', null, { timeout: 5000 })
            await waitShown(page, 0)
            await waitWhere(page, 'trigger@box-edit')
        })

        it('WTextSuggest: 於觸發層之輸入框打字開啟清單及按Enter時, 焦點留在輸入框', async function() {
            let { page } = await openCase('suggest')
            await tabTo(page, 'input:')
            await page.keyboard.type('al')
            await waitShown(page, 1)
            await page.keyboard.press('Enter')
            await page.waitForTimeout(300) //移焦為延後執行, 等過後讀取
            assert.strictEqual(await where(page), 'input:')
            assert.strictEqual(await vm(page, 'word'), 'al')
        })

    })

    describe('瀏覽器原生Tab順序與邊界攔截不一致之內容', function() {

        it('同組radio: 鍵盤開啟後Tab不離開內容', async function() {
            let { page } = await openCase('popupRadio')
            await openByKey(page, 'Enter', 'in-btn@popup')
            assert.deepStrictEqual(await tabs(page, 3), ['r1@popup', 'in-btn@popup', 'r1@popup'])
            assert.deepStrictEqual(await tabs(page, 2, true), ['in-btn@popup', 'r1@popup'])
        })

        it('內容僅一組radio: Tab與Shift+Tab皆停在組內', async function() {
            let { page } = await openCase('popupRadioOnly')
            await openByKey(page, 'Enter', 'r1@popup')
            assert.deepStrictEqual(await tabs(page, 2), ['r1@popup', 'r1@popup'])
            assert.deepStrictEqual(await tabs(page, 2, true), ['r1@popup', 'r1@popup'])
        })

        it('內容含正整數tabindex: Tab於內容內依序循環', async function() {
            let { page } = await openCase('popupPositive')
            await openByKey(page, 'Enter', 'pos@popup')
            assert.deepStrictEqual(await tabs(page, 4), ['pa@popup', 'pb@popup', 'pos@popup', 'pa@popup'])
            assert.deepStrictEqual(await tabs(page, 2, true), ['pos@popup', 'pb@popup'])
        })

        it('內容組件掛載時自行聚焦: 保留其焦點, Tab仍循環, Esc交回觸發層', async function() {
            let { page } = await openCase('popupAutofocus')
            await tabTo(page, 'trigger')
            await page.keyboard.press('Enter')
            await waitShown(page, 1)
            await waitWhere(page, 'auto@popup')
            assert.deepStrictEqual(await tabs(page, 3), ['in-btn@popup', 'auto@popup', 'in-btn@popup'])
            await page.keyboard.press('Escape')
            await waitShown(page, 0)
            await waitWhere(page, 'trigger')
        })

    })

    describe('非鍵盤開啟: 行為不變', function() {

        it('滑鼠開啟: 焦點留在觸發層且無輪廓, Tab依頁面順序離開(不循環), 點擊外部關閉後焦點在body', async function() {
            let { page } = await openCase('popup')
            await page.locator('#trg').click()
            await waitShown(page, 1)
            await page.waitForTimeout(600)
            assert.strictEqual(await where(page), 'trigger')
            assert.strictEqual((await outline(page)).style, 'none')
            assert.deepStrictEqual(await tabs(page, 1), ['after'])
            await page.mouse.click(600, 500)
            await waitShown(page, 0)
            await page.waitForTimeout(400)
            assert.strictEqual(await where(page), 'body')
        })

        it('觸控開啟: 焦點不移入內容, 點擊外部關閉', async function() {
            let { page } = await openCase('popup', { hasTouch: true })
            await page.locator('#trg').tap()
            await waitShown(page, 1)
            await page.waitForTimeout(600)
            assert.strictEqual(await where(page), 'trigger')
            await page.touchscreen.tap(600, 500)
            await waitShown(page, 0)
        })

        it('程式開啟(外部按鈕以滑鼠或鍵盤改v-model): 焦點留在外部按鈕', async function() {
            let { page } = await openCase('popupModel')
            await page.locator('#ext').click()
            await waitShown(page, 1)
            await page.waitForTimeout(600)
            assert.strictEqual(await where(page), 'ext', '滑鼠')
            await page.locator('#after').focus()
            await page.mouse.click(600, 500)
            await waitShown(page, 0)
            await tabTo(page, 'ext')
            await page.keyboard.press('Enter')
            await waitShown(page, 1)
            await page.waitForTimeout(600)
            assert.strictEqual(await where(page), 'ext', '鍵盤')
        })

    })

})
