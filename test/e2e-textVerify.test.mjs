import assert from 'assert'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-textVerify: WText、WTextInt之輸入檢測接線(規則帳本七), 真瀏覽器真鍵盤滑鼠
//  值檢測之全部type與輸入組合由unit-verifyInputValue涵蓋; 本檔驗兩個呼叫站點(WTextCore、WTextIntCore)確實接上,
//  事件之參數(值、值之型別、錯誤訊息)與畫面上輸入框之內容
//  '判定變嚴'者為與改前(wsemi之verifyValue)刻意不同之案


let NAME = 'e2e-textVerify'


describe(NAME, function() {
    this.timeout(180000)

    let bundle = ''
    before(async function() {
        this.timeout(600000)
        //E2E_SRC_DIR: 分辨力驗證用, 改由修前副本或變異副本之src打包(不改動工作區)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-textVerify.mjs', { srcDir: process.env.E2E_SRC_DIR || undefined })
    })
    after(function() {
        removeBundle(NAME)
    })

    let browser = null
    let logsList = []
    beforeEach(async function() {
        this.timeout(600000) //首次啟動時可能下載瀏覽器
        logsList = []
        browser = await launchBrowser()
    })
    afterEach(async function() {
        if (browser) {
            await browser.close()
        }
        browser = null
    })

    //openCase, 開頁並以指定之掛載函數掛載元件
    let openCase = async (fun, cfg) => {
        let { page, logs } = await openPage(browser, bundle)
        logsList.push(logs)
        await page.evaluate(([f, c]) => window[f](c), [fun, cfg])
        return page
    }

    //paste, 點進輸入框全選後一次插入整段文字(如貼上)
    let paste = async (page, selector, text) => {
        await page.locator(`${selector} input`).click()
        await page.keyboard.press('Control+a')
        await page.keyboard.insertText(text)
    }

    //waitEvents, 等父層收到n個指定名稱之事件, 回傳該名稱之全部事件
    let waitEvents = async (page, name, n) => {
        await page.waitForFunction(([nm, k]) => window.events.filter((e) => e.name === nm).length >= k, [name, n], { timeout: 10000 })
        return await page.evaluate((nm) => window.events.filter((e) => e.name === nm), name)
    }

    //settle, 元件之事件與畫面更新皆經Vue之nextTick(microtask), 一個macrotask屏障即排在其後, 與機器負載無關
    let settle = async (page) => {
        await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 0)))
    }

    let boxValue = async (page, selector) => {
        return await page.locator(`${selector} input`).inputValue()
    }

    //noErrors, 頁面無未捕捉例外與console.error
    let noErrors = () => {
        for (let logs of logsList) {
            assert.deepStrictEqual(logs.pageerror, [])
            assert.deepStrictEqual(logs.error, [])
        }
    }

    //pasteText, 掛載WText、貼上text, 回傳第一個input事件與輸入框內容
    let pasteText = async (cfg, text) => {
        let page = await openCase('mountText', cfg)
        await paste(page, '#t', text)
        let evs = await waitEvents(page, 'input', 1)
        await settle(page)
        return { page, ev: evs[0], box: await boxValue(page, '#t') }
    }

    it(`WText預設type: 文字原樣發出、錯誤訊息為空, funVerify不被使用`, async function() {
        let { ev, box } = await pasteText({ custom: true }, 'abc')
        assert.deepStrictEqual(ev, { name: 'input', value: 'abc', kind: 'string', err: '' })
        assert.strictEqual(box, 'abc')
        noErrors()
    })

    it(`WText type='isnum': 有效數字字串仍以字串發出`, async function() {
        let { ev, box } = await pasteText({ type: 'isnum' }, '12.50')
        assert.deepStrictEqual(ev, { name: 'input', value: '12.50', kind: 'string', err: '' })
        assert.strictEqual(box, '12.50')
        noErrors()
    })

    it(`WText type='isnum': 無效輸入改為0並帶錯誤訊息, 其後之blur事件帶同一值與訊息`, async function() {
        let { page, ev, box } = await pasteText({ type: 'isnum' }, 'abc')
        assert.deepStrictEqual(ev, { name: 'input', value: 0, kind: 'number', err: '需要為數字' })
        assert.strictEqual(box, '0')
        await page.locator('#other').click()
        let blurs = await waitEvents(page, 'blur', 1)
        assert.deepStrictEqual(blurs[0], { name: 'blur', value: 0, kind: 'number', err: '需要為數字' })
        noErrors()
    })

    it(`WText type='isp0int': 逐字鍵入時每一鍵各發一次字串值`, async function() {
        let page = await openCase('mountText', { type: 'isp0int' })
        await page.locator('#t input').click()
        await page.keyboard.type('120')
        let evs = await waitEvents(page, 'input', 3)
        assert.deepStrictEqual(evs.map((e) => [e.value, e.kind, e.err]), [['1', 'string', ''], ['12', 'string', ''], ['120', 'string', '']])
        noErrors()
    })

    it(`WText type='isnum' 判定變嚴: 貼上'0x10'改為0並帶錯誤訊息`, async function() {
        let { ev, box } = await pasteText({ type: 'isnum' }, '0x10')
        assert.deepStrictEqual(ev, { name: 'input', value: 0, kind: 'number', err: '需要為數字' })
        assert.strictEqual(box, '0')
        noErrors()
    })

    it(`WText type='isint' 判定變嚴: 超出安全整數之字串改為0並帶錯誤訊息`, async function() {
        let { ev, box } = await pasteText({ type: 'isint' }, '9007199254740993')
        assert.deepStrictEqual(ev, { name: 'input', value: 0, kind: 'number', err: '需要為整數' })
        assert.strictEqual(box, '0')
        noErrors()
    })

    it(`WText type='custom': 值與錯誤訊息取自funVerify`, async function() {
        let r = await pasteText({ type: 'custom', custom: true }, 'ok')
        assert.deepStrictEqual(r.ev, { name: 'input', value: 'OK', kind: 'string', err: '' })
        assert.strictEqual(r.box, 'OK')
        await paste(r.page, '#t', 'bad')
        let evs = await waitEvents(r.page, 'input', 2)
        assert.deepStrictEqual(evs[1], { name: 'input', value: 'x', kind: 'string', err: 'custom-bad' })
        noErrors()
    })

    it(`WText未列之type: 值為null並帶需要指定驗證類型`, async function() {
        let { ev, box } = await pasteText({ type: 'xxx' }, '1')
        assert.deepStrictEqual(ev, { name: 'input', value: null, kind: 'null', err: '需要指定驗證類型' })
        assert.strictEqual(box, '')
        noErrors()
    })

    //intCase, 掛載WTextInt、貼上text, 等事件靜止後回傳全部事件與輸入框內容
    let intCase = async (cfg, text, name, n) => {
        let page = await openCase('mountInt', cfg)
        await paste(page, '#n', text)
        await waitEvents(page, name, n)
        await settle(page)
        return { page, events: await page.evaluate(() => window.events), box: await boxValue(page, '#n') }
    }

    let rejected = { name: 'error', err: '需要為含0正整數' }

    it(`WTextInt: 貼上整數字串發出number`, async function() {
        let { events, box } = await intCase({ value: 3 }, '25', 'input', 1)
        assert.deepStrictEqual(events, [{ name: 'input', value: 25, kind: 'number', err: '' }])
        assert.strictEqual(box, '25')
        noErrors()
    })

    it(`WTextInt: 超過valueMax者取valueMax`, async function() {
        let { events, box } = await intCase({ value: 3, valueMax: 100 }, '500', 'input', 1)
        assert.deepStrictEqual(events, [{ name: 'input', value: 100, kind: 'number', err: '' }])
        assert.strictEqual(box, '100')
        noErrors()
    })

    //inputInfo, 取內部input之屬性(value為執行期之值, 不列入)
    let inputInfo = async (page) => {
        return await page.evaluate(() => {
            let ele = document.querySelector('#t input')
            let r = {}
            for (let a of ele.attributes) {
                r[a.name] = a.value
            }
            return r
        })
    }

    it(`WText inputAttrs: 未給、null與空物件時內部input之屬性與未有此屬性時相同`, async function() {
        let page = await openCase('mountText', { placeholder: 'ph' })
        let base = await inputInfo(page)
        assert.deepStrictEqual(Object.keys(base).filter((k) => !/^data-v-/.test(k)).sort(), ['placeholder', 'style', 'type'])
        assert.deepStrictEqual([base.type, base.placeholder], ['text', 'ph'])
        for (let v of [null, {}]) {
            await page.evaluate((x) => window.setAttrs({ inputAttrs: x }), v)
            assert.deepStrictEqual(await inputInfo(page), base, JSON.stringify(v))
        }
        noErrors()
    })

    it(`WText inputAttrs: 給aria-label、maxlength時出現於內部input且不出現於外層, 元件已設之type、placeholder不被覆寫`, async function() {
        let page = await openCase('mountText', { placeholder: 'ph', inputAttrs: { 'aria-label': 'name', 'maxlength': '3', 'type': 'number', 'placeholder': 'zz' } })
        let r = await inputInfo(page)
        assert.deepStrictEqual([r['aria-label'], r.maxlength, r.type, r.placeholder], ['name', '3', 'text', 'ph'])
        assert.strictEqual(await page.evaluate(() => document.querySelectorAll('#t[aria-label], #t :not(input)[aria-label], #t[inputattrs]').length), 0)
        await page.locator('#t input').click()
        await page.keyboard.type('12345')
        let evs = await waitEvents(page, 'input', 3)
        await settle(page)
        assert.deepStrictEqual(evs.map((e) => e.value), ['1', '12', '123'])
        assert.strictEqual(await boxValue(page, '#t'), '123')
        noErrors()
    })

    it(`WText inputAttrs: 元件自身設定之屬性不分大小寫皆不採用, 其餘照傳`, async function() {
        let page = await openCase('mountText', { placeholder: 'ph', editable: false })
        let base = await inputInfo(page)
        assert.strictEqual('readonly' in base, true)
        for (let f of [(k) => k, (k) => k.toUpperCase(), (k) => k[0].toUpperCase() + k.slice(1), (k) => (k === 'readonly' ? 'readOnly' : k)]) {
            let own = { type: 'number', style: 'color:red;', readonly: false, placeholder: 'zz', value: 'vv', class: 'cc' }
            let inputAttrs = Object.fromEntries(Object.keys(own).map((k) => [f(k), own[k]]))
            await page.evaluate((x) => window.setAttrs({ inputAttrs: x }), { ...inputAttrs, 'data-x': '1' })
            assert.deepStrictEqual(await inputInfo(page), { ...base, 'data-x': '1' }, JSON.stringify(inputAttrs))
            assert.strictEqual(await boxValue(page, '#t'), '')
        }
        await page.locator('#t input').click({ force: true })
        await page.keyboard.type('abc')
        await settle(page)
        assert.strictEqual(await boxValue(page, '#t'), '')
        await page.evaluate(() => window.setAttrs({ editable: true, inputAttrs: { readonly: true, readOnly: true, READONLY: true } }))
        assert.strictEqual('readonly' in await inputInfo(page), false)
        await page.locator('#t input').click()
        await page.keyboard.type('abc')
        await waitEvents(page, 'input', 3)
        await settle(page)
        assert.strictEqual(await boxValue(page, '#t'), 'abc')
        noErrors()
    })

    it(`WText inputAttrs: 執行中改變時更新, 拿掉之屬性移除, 已輸入之值不變`, async function() {
        let page = await openCase('mountText', { inputAttrs: { 'aria-label': 'a', 'data-x': '1' } })
        await paste(page, '#t', 'abc')
        await waitEvents(page, 'input', 1)
        await page.evaluate(() => window.setAttrs({ inputAttrs: { 'aria-label': 'b' } }))
        let r = await inputInfo(page)
        assert.deepStrictEqual([r['aria-label'], 'data-x' in r], ['b', false])
        await page.evaluate(() => window.setAttrs({ inputAttrs: {} }))
        r = await inputInfo(page)
        assert.strictEqual('aria-label' in r, false)
        assert.strictEqual(await boxValue(page, '#t'), 'abc')
        assert.strictEqual((await page.evaluate(() => window.events.length)), 1)
        noErrors()
    })

    it(`WText inputAttrs: 非物件(字串、數字、陣列)視同未給`, async function() {
        let page = await openCase('mountText', {})
        let base = await inputInfo(page)
        for (let v of ['abc', 5, ['a']]) {
            await page.evaluate((x) => window.setAttrs({ inputAttrs: x }), v)
            assert.deepStrictEqual(await inputInfo(page), base, JSON.stringify(v))
        }
    })

    it(`WTextInt: 無效輸入歸零, 發input(0)與error`, async function() {
        let { events, box } = await intCase({ value: 3 }, 'abc', 'error', 1)
        assert.deepStrictEqual(events, [{ name: 'input', value: 0, kind: 'number', err: '' }, rejected])
        assert.strictEqual(box, '0')
        noErrors()
    })

    it(`WTextInt: 原值為0時之無效輸入只發error, 輸入框回到0`, async function() {
        let { events, box } = await intCase({ value: 0 }, '-5', 'error', 1)
        assert.deepStrictEqual(events, [rejected])
        assert.strictEqual(box, '0')
        noErrors()
    })

    it(`WTextInt: 加減鈕發出number`, async function() {
        let page = await openCase('mountInt', { value: 3 })
        await page.locator('#n [shellellipse="rightIcon"]').click()
        await waitEvents(page, 'input', 1)
        await page.locator('#n [shellellipse="leftIcon"]').click()
        let evs = await waitEvents(page, 'input', 2)
        assert.deepStrictEqual(evs.map((e) => [e.value, e.kind]), [[4, 'number'], [3, 'number']])
        assert.strictEqual(await boxValue(page, '#n'), '3')
        noErrors()
    })

    it(`WTextInt 判定變嚴: 貼上'0x10'歸零並發error`, async function() {
        let { events, box } = await intCase({ value: 3 }, '0x10', 'input', 1)
        assert.deepStrictEqual(events, [{ name: 'input', value: 0, kind: 'number', err: '' }, rejected])
        assert.strictEqual(box, '0')
        noErrors()
    })

    it(`WTextInt 判定變嚴: 超出安全整數之字串歸零並發error, 不再取valueMax`, async function() {
        let { events, box } = await intCase({ value: 3, valueMax: 100 }, '9007199254740993', 'input', 1)
        assert.deepStrictEqual(events, [{ name: 'input', value: 0, kind: 'number', err: '' }, rejected])
        assert.strictEqual(box, '0')
        noErrors()
    })

})
