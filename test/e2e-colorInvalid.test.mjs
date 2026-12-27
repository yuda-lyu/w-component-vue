import path from 'path'
import assert from 'assert/strict'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-colorInvalid: 單獨使用之色彩元件之顏色參數不可辨識時(規則帳本: R-CS-VALUE)
//  以宣告之預設顯示(畫面與直接給預設者逐字相同), 不報錯、不自行送出input、不改父層之值; 改為可辨識後與一開始即給該值者相同
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(改動前副本、變異副本)


let NAME = 'e2e-colorInvalid'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null


//CASES, [元件, 其他props, value之預設, 有效值, 另有之顏色參數與其預設]
let CASES = [
    ['WColorPickHue', {}, '#FF0000', '#00FF00', {}],
    ['WColorPickHsv', { color: '#FF0000' }, '#FFFFFF', '#C04040', {}],
    ['WColorPickHexagon', {}, '#FFFFFF', '#C04040', {}],
    ['WColorPickHexagonGray', {}, '#FFFFFF', '#C04040', {}],
    ['WColorPickStripe', {}, '#FFFFFF', '#C04040', { colorLeft: '#FFFFFF', colorRight: '#000000' }],
    ['WColorSelectPanelBlock', {}, '#FFFFFF', 'rgba(192, 64, 64, 0.5)', {}],
    ['WColorSelectPanelHsva', {}, '#FFFFFF', 'rgba(192, 64, 64, 0.5)', {}],
    ['WColorSelectPanel', { type: 'LUMP' }, '#FFFFFF', 'rgba(192, 64, 64, 0.5)', {}],
    ['WColorSelectPanel', { type: 'HSVA' }, '#FFFFFF', 'rgba(192, 64, 64, 0.5)', {}],
]


describe(NAME, function() {
    this.timeout(60000)

    let bundle = null
    let browser = null
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-colorPickHsvEmit.mjs', { srcDir: SRC })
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
        let r = await openPage(browser, bundle, { viewport: { width: 1200, height: 900 } })
        ctx = r.ctx
        page = r.page
        logs = r.logs
    })
    afterEach(async function() {
        if (ctx) {
            await ctx.close()
            ctx = null
        }
    })

    //see, 等更新完成後取出畫面之HTML、父層之值與其間所送出者
    let see = async () => page.evaluate(async () => {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 0))))
        let log = window.log
        window.log = []
        return { html: document.querySelector('#n0').innerHTML, value: window.vm.values[0], log }
    })
    let mount = async (comp, props) => {
        await page.evaluate((c) => window.mountCase(c), { comp, props, n: 1, mode: 'list' })
        return await see()
    }
    let set = async (o) => {
        await page.evaluate((q) => window.setProps(q), o)
        return await see()
    }

    for (let [comp, rest, def, good, others] of CASES) {
        for (let bad of ['', 'zz']) {
            it(`${comp}${rest.type ? `(${rest.type})` : ''}: value為${JSON.stringify(bad)}時同預設${def}之畫面, 不送出不報錯; 改為有效值後同一開始即給該值者`, async function() {
                let wantDef = await mount(comp, { value: def, ...rest })
                let wantGood = await mount(comp, { value: good, ...rest })
                assert.ok(wantDef.html.length > 100 && wantDef.html !== wantGood.html, '對照: 兩值之畫面不同')
                let r = await mount(comp, { value: bad, ...rest })
                assert.deepEqual([r.value, r.log], [bad, []], '掛載')
                assert.equal(r.html, wantDef.html, '掛載')
                r = await set({ value: good })
                assert.equal(r.html, wantGood.html, '改為有效值')
                assert.equal(r.value, comp === 'WColorPickHsv' ? '#C04040' : good, '改為有效值')
                r = await set({ value: bad })
                assert.deepEqual([r.value, r.log], [bad, []], '再改為不可辨識')
                assert.equal(r.html, wantDef.html, '再改為不可辨識')
                assert.deepEqual(logs, { warn: [], error: [], pageerror: [], external: [] })
            })
        }
        for (let [k, d] of Object.entries(others)) {
            it(`${comp}: ${k}不可辨識時同預設${d}之畫面`, async function() {
                let want = await mount(comp, { value: good, ...rest, [k]: d })
                let r = await mount(comp, { value: good, ...rest, [k]: '' })
                assert.deepEqual([r.html, r.value, r.log], [want.html, good, []])
                assert.deepEqual(logs, { warn: [], error: [], pageerror: [], external: [] })
            })
        }
    }

})
