import assert from 'assert'
import path from 'path'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-listVerticalOverlap: WListVertical以async之funFilter過濾, 多次過濾重疊時以最後一次為準之真瀏覽器測試(規則帳本九之同類站點)
//  成因: updateUseItems於await過濾結果之後才把結果寫入useItems; query連續改變時, 較早一次之過濾較晚完成(如後端回應較慢)即覆寫較晚一次之結果, 清單與目前query不符
//  測試頁(test/tools/e2e-entry-listVerticalOverlap.mjs)以真src打包; funFilter回傳之Promise由測試手動決定何時、以何值解決(不用計時器), 故兩次過濾完成之先後完全由測試決定, 以頁面之清單文字為斷言
//  先後順序正常(較早者先完成)與單次過濾之回歸案於修前亦須為綠, 證明修正只改變「較早者後到」時之結果
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(修前副本、變異副本), 預設工作區之src, 不改動工作區


let NAME = 'e2e-listVerticalOverlap'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null
//等條件成立之上限(ms), 只影響失敗多久才報
let WAIT_MS = Number(process.env.W_WAIT_MS) > 0 ? Number(process.env.W_WAIT_MS) : 15000

//兩輪過濾各自對各項目之判定: 第一輪(query='x')與第二輪(query='b')之結果不同, 以分辨最後留下的是哪一輪
let RULE_X = { apple: true, banana: true, xylophone: false } //第一輪之結果: apple、banana
let RULE_B = { apple: false, banana: true, xylophone: false } //第二輪之結果: banana


describe(NAME, function() {
    this.timeout(180000)

    let bundle = ''
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-listVerticalOverlap.mjs', { srcDir: SRC })
    })
    after(function() {
        removeBundle(NAME)
    })

    let browser = null
    beforeEach(async function() {
        this.timeout(600000) //首次啟動時可能下載瀏覽器
        browser = await launchBrowser()
    })
    afterEach(async function() {
        if (browser) {
            await browser.close()
        }
        browser = null
    })

    //checkLogs, 頁面不得有未捕捉例外、console錯誤與警告
    let curLogs = null
    let checkLogs = () => {
        assert.deepStrictEqual(curLogs.pageerror, [])
        assert.deepStrictEqual(curLogs.error, [])
        assert.deepStrictEqual(curLogs.warn, [])
    }

    //mount, 開頁並掛載情境
    let mount = async (cfg) => {
        let { page, logs } = await openPage(browser, bundle, { viewport: { width: 800, height: 600 } })
        curLogs = logs
        await page.evaluate((c) => window.mountCase(c), cfg)
        return page
    }

    //waitCalls, 等funFilter累計被呼叫至少n次(事件: 各輪過濾已各自發出其第一次呼叫)
    let waitCalls = async (page, n) => {
        await page.waitForFunction((k) => window.pending.length >= k, n, { timeout: WAIT_MS, polling: 'raf' })
    }

    //readItems, 清單顯示之項目(等Vue重繪後讀取)
    let readItems = async (page) => {
        return await page.evaluate(async () => {
            await new Promise((resolve) => requestAnimationFrame(() => resolve()))
            return window.readItems()
        })
    }

    describe('多次過濾重疊: 以最後一次為準', function() {

        it('query由x改為b, 較早一次(x)之過濾較晚完成: 清單為b之結果, 遲到之x不得覆寫, 且不再為x發出後續過濾呼叫', async function() {
            let page = await mount({ filterMode: 'async', initQuery: 'x', afterMount: 'b' })
            await waitCalls(page, 2) //第一輪(x)與第二輪(b)各發出第一次funFilter呼叫: pending[0]屬第一輪, pending[1]屬第二輪

            //第二輪(b)先完成: 依序解決其三次呼叫(apple、banana、xylophone)
            await page.evaluate(() => window.answer(1, false)) //第二輪之apple
            await waitCalls(page, 3)
            await page.evaluate(() => window.answer(2, true)) //第二輪之banana
            await waitCalls(page, 4)
            await page.evaluate(() => window.answer(3, false)) //第二輪之xylophone
            assert.deepStrictEqual(await readItems(page), ['banana'], '第二輪(b)完成後清單為banana')

            //第一輪(x)較晚完成: 解決其第一次呼叫(apple)
            let n = await page.evaluate(() => window.answer(0, true))
            //後續: 修前第一輪會接續對banana、xylophone發出呼叫並覆寫清單; 修後第一輪已被取代, 不再發出呼叫(pending維持4筆)
            await page.evaluate((rule) => window.drain(4, rule), RULE_X)
            let items = await readItems(page)
            assert.deepStrictEqual(items, ['banana'], `清單=${JSON.stringify(items)}, 解決第一輪第一次呼叫後funFilter累計呼叫數=${n}`)
            assert.strictEqual(n, 4, '被取代之第一輪不得再發出funFilter呼叫')
            checkLogs()
        })

        it('query由x改為b, 較早一次(x)先完成、較晚一次(b)後完成: 清單為b之結果(順序正常)', async function() {
            let page = await mount({ filterMode: 'async', initQuery: 'x', afterMount: 'b' })
            await waitCalls(page, 2)

            //第一輪(x)先完成(被取代後仍可完成者: 修前會續跑並先寫入, 修後放棄), 之後第二輪(b)完成
            await page.evaluate(() => window.answer(0, true)) //第一輪之apple
            await page.evaluate((rule) => window.drain(2, rule), RULE_X) //第一輪之其餘呼叫(修前才有)
            await page.evaluate(() => window.answer(1, false)) //第二輪之apple
            await page.evaluate((rule) => window.drain(2, rule), RULE_B) //第二輪之其餘呼叫(含修前可能已被第一輪占用之序號, 以未解決者為準)
            let items = await readItems(page)
            assert.deepStrictEqual(items, ['banana'], `清單=${JSON.stringify(items)}`)
            checkLogs()
        })

    })

    describe('單次過濾(回歸: 修正不改變單次過濾之結果)', function() {

        it('async之funFilter, 只有一輪(query=b): 清單為b之結果', async function() {
            let page = await mount({ filterMode: 'async', initQuery: 'b' })
            await waitCalls(page, 1)
            await page.evaluate((rule) => window.drain(0, rule), RULE_B)
            assert.deepStrictEqual(await readItems(page), ['banana'])
            assert.strictEqual(await page.evaluate(() => window.pending.length), 3, '單一輪依序對三個項目各呼叫一次')
            checkLogs()
        })

        it('內建關鍵字過濾(不給funFilter): query=an時清單為banana', async function() {
            let page = await mount({ filterMode: 'none', initQuery: 'an' })
            await page.waitForFunction(() => window.readItems().length > 0, null, { timeout: WAIT_MS, polling: 'raf' })
            assert.deepStrictEqual(await readItems(page), ['banana'])
            checkLogs()
        })

        it('內建關鍵字過濾: query連續改為an、再改為ap, 清單為apple', async function() {
            let page = await mount({ filterMode: 'none', initQuery: 'an', afterMount: 'ap' })
            await page.waitForFunction(() => window.readItems().length > 0 && window.readItems()[0] === 'apple', null, { timeout: WAIT_MS, polling: 'raf' })
            assert.deepStrictEqual(await readItems(page), ['apple'])
            checkLogs()
        })

    })

})
