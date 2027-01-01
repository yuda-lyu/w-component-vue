import path from 'path'
import assert from 'assert/strict'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'
import settlePage from './tools/settlePage.mjs'


//e2e-listClickIndex: 點擊項目時事件之第二個參數為該項目於items內之序號, 過濾後亦同(規則帳本二十二: R-LST-REALIND)
//  WListVertical之click, WTextSuggest與WTextSelect之input與click-item(皆由WTextSuggestCore發出); 以真滑鼠點擊
//  WListCheck與WListRadio之同一規則見e2e-listCheckQuery
//  頁面: test/tools/e2e-entry-mountTemplate.mjs; 環境變數W_SRC_DIR可改由他處之src資料夾打包(改動前副本、變異副本)


let NAME = 'e2e-listClickIndex'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null

let TEXTS = ['apple', 'banana', 'cherry', 'cherry pie']
let OBJS = TEXTS.map((text, k) => ({ id: `id-${k}`, text }))


describe(NAME, function() {
    this.timeout(60000)

    let bundle = null
    let browser = null
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-mountTemplate.mjs', { srcDir: SRC })
        browser = await launchBrowser()
    })
    after(async function() {
        this.timeout(600000)
        if (browser) {
            await browser.close()
        }
        removeBundle(NAME)
    })

    let ctx = null
    let page = null
    let logs = null
    beforeEach(async function() {
        let r = await openPage(browser, bundle)
        ctx = r.ctx
        page = r.page
        logs = r.logs
    })
    afterEach(async function() {
        await ctx.close()
    })

    let mount = async (template, data) => {
        await page.evaluate((c) => window.mountCase(c), { template, data })
        await settlePage(page)
    }

    //clickText, 以真滑鼠點第n個文字恰為text者, 回傳該次點擊所發名稱為name之事件之引數
    let clickText = async (text, name, n = 0) => {
        await page.evaluate(() => {
            window.log = []
        })
        await page.getByText(text, { exact: true }).nth(n).click()
        await page.waitForFunction((s) => window.log.some((v) => v.name === s), name, { timeout: 5000 })
        let r = await page.evaluate((s) => window.log.filter((v) => v.name === s).map((v) => v.args), name)
        assert.equal(r.length, 1)
        return r[0]
    }

    let setData = async (o) => {
        await page.evaluate((o) => Object.assign(window.vm, o), o)
        await settlePage(page)
    }

    let TPL_V = `<div style="width:300px;"><WListVertical style="height:260px;" :items="items" :query="query" :funFilter="async===null?null:filter" @click="(...a)=>rec('click',...a)"/></div>`

    for (let [name, items] of [['字串', TEXTS], ['物件', OBJS]]) {
        it(`WListVertical: ${name}項目, 未過濾與過濾後點擊, 第二個參數皆為items內之序號`, async function() {
            await mount(TPL_V.replace(':funFilter="async===null?null:filter" ', ''), { items, query: '' })
            assert.deepEqual(await clickText('cherry', 'click'), [items[2], 2])
            await setData({ query: 'an' })
            assert.deepEqual(await clickText('banana', 'click'), [items[1], 1])
            await setData({ query: 'cherry' })
            assert.deepEqual(await clickText('cherry', 'click'), [items[2], 2])
            assert.deepEqual(await clickText('cherry pie', 'click'), [items[3], 3])
            //清除關鍵字後恢復
            await setData({ query: '' })
            assert.deepEqual(await clickText('banana', 'click'), [items[1], 1])
            assert.deepEqual(logs.pageerror, [])
        })
    }

    it('WListVertical: 內容重複之項目, 過濾後點擊第二筆所得為第二筆之序號', async function() {
        await mount(TPL_V.replace(':funFilter="async===null?null:filter" ', ''), { items: ['x', 'dup', 'y', 'dup'], query: 'dup' })
        assert.deepEqual(await clickText('dup', 'click', 1), ['dup', 3])
        assert.deepEqual(await clickText('dup', 'click', 0), ['dup', 1])
    })

    it('WListVertical: 過濾中更換items, 序號依新之items', async function() {
        await mount(TPL_V.replace(':funFilter="async===null?null:filter" ', ''), { items: TEXTS, query: 'cherry' })
        await setData({ items: ['cherry', ...TEXTS.slice(0, 2), 'cherry tart'] })
        assert.deepEqual(await clickText('cherry tart', 'click'), ['cherry tart', 3])
        assert.deepEqual(await clickText('cherry', 'click'), ['cherry', 0])
    })

    for (let async of [false, true]) {
        it(`WListVertical: 以${async ? '非同步' : '同步'}之funFilter過濾後點擊, 第二個參數為items內之序號`, async function() {
            await page.evaluate(([template, items, async]) => {
                window.mountCase({
                    template,
                    data: { items, query: 'q', async, filter: (v, k) => (async ? Promise.resolve(k >= 2) : k >= 2) },
                })
            }, [TPL_V, TEXTS, async])
            await settlePage(page)
            assert.deepEqual(await clickText('cherry', 'click'), ['cherry', 2])
            assert.deepEqual(await clickText('cherry pie', 'click'), ['cherry pie', 3])
        })
    }

    for (let [name, items] of [['字串', TEXTS], ['物件', OBJS]]) {
        it(`WTextSuggest: ${name}項目, 輸入關鍵字過濾後點擊, input與click-item之第二個參數皆為items內之序號`, async function() {
            await mount(`<div style="padding:20px; width:200px;"><WTextSuggest :items="items" value="" @input="(...a)=>rec('input',...a)" @click-item="(...a)=>rec('click-item',...a)"/></div>`, { items })
            await page.locator('input').click()
            await page.keyboard.type('cherry')
            await page.waitForFunction(() => {
                let p = document.querySelector('.WPopperFix[state="opened"]')
                return p && !p.innerText.includes('apple') && p.innerText.includes('cherry pie')
            }, null, { timeout: 10000 })
            await settlePage(page)
            assert.deepEqual(await clickText('cherry pie', 'click-item'), [items[3], 3])
            let inputs = await page.evaluate(() => window.log.filter((v) => v.name === 'input').map((v) => v.args))
            assert.deepEqual(inputs, [[items[3], 3]])
        })
    }

    it('WTextSelect: 點擊項目, input與click-item之第二個參數皆為items內之序號', async function() {
        await mount(`<div style="padding:20px; width:200px;"><WTextSelect :items="items" :value="items[0]" @input="(...a)=>rec('input',...a)" @click-item="(...a)=>rec('click-item',...a)"/></div>`, { items: OBJS })
        await page.getByText('apple', { exact: true }).first().click()
        await page.locator('.WPopperFix[state="opened"]').waitFor({ state: 'attached', timeout: 10000 })
        await settlePage(page)
        assert.deepEqual(await clickText('cherry', 'click-item'), [OBJS[2], 2])
        let inputs = await page.evaluate(() => window.log.filter((v) => v.name === 'input').map((v) => v.args))
        assert.deepEqual(inputs, [[OBJS[2], 2]])
    })

})
