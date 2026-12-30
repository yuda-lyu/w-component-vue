import path from 'path'
import assert from 'assert/strict'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'
import settlePage from './tools/settlePage.mjs'


//unit-controlBehavior: 下拉、整數輸入、點擊漣漪、色條背景圖與選色確認之元件行為(真瀏覽器掛載, 真滑鼠與真鍵盤)
//
//行為表:
//  C1 WTextSelect之showPanel: 給true即顯示清單(含掛載時即為true), 改回false即收起; editable為false者不顯示; 與WTextSuggest相同
//  C2 多個WTextSelect共用同一份showPanel時, 事件次數有限, 不互相觸發
//  C3 WTextInt加減後不超出安全整數上限; 已在上限再加者值不變亦不發出事件, 以鍵盤連按加鈕者亦同
//  C4 點擊漣漪以點擊當下之顏色與時長顯示; 掛載時未給設定、其後才給者第一次點擊即有; 仍未給者不顯示
//  C5 WSegmentsVertical之背景圖網址原樣取用, 含引號、反斜線、換行、括號與分號者亦同, 不影響其他樣式
//  C6 WColorSelect以滑鼠按確認後, 不論是否改變顏色, 焦點皆交回觸發區; 父層已將焦點移往他處者不搶
//  C7 掛載後立即移除之元件不再等待其畫面元素, 不留計時器, 亦不於主控台輸出錯誤
//  頁面: test/tools/e2e-entry-mountTemplate.mjs; 環境變數W_SRC_DIR可改由他處之src資料夾打包(改動前副本、變異副本)


let NAME = 'unit-controlBehavior'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null
let MAX = Number.MAX_SAFE_INTEGER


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

    let mount = async (cfg) => {
        await page.evaluate((c) => window.mountCase(c), cfg)
        await settlePage(page)
    }
    let setData = (o) => page.evaluate((o) => Object.assign(window.vm, o), o)
    let logOf = (name) => page.evaluate((n) => window.log.filter((v) => v.name === n).map((v) => v.args[0]), name)
    let assertNoError = async () => {
        assert.deepEqual(await page.evaluate(() => window.vueErrors), [])
        assert.deepEqual(logs.error, [])
        assert.deepEqual(logs.pageerror, [])
    }


    describe('showPanel', function() {

        //opened, 已展開之彈窗數; closed, 全部收合
        let waitOpened = (n) => page.waitForFunction((n) => [...document.querySelectorAll('.WPopperFix')].filter((e) => e.getAttribute('state') === 'opened').length === n, n, { timeout: 10000 })
        let waitHidden = () => page.waitForFunction(() => [...document.querySelectorAll('.WPopperFix')].every((e) => e.getAttribute('state') === 'hidden'), null, { timeout: 10000 })

        for (let name of ['WTextSelect', 'WTextSuggest']) {

            let tpl = `<div style="padding:20px; width:200px;"><${name} :items="['aaa','bbb']" value="aaa" :showPanel.sync="b" :editable="e" @update:showPanel="x=>{rec('panel',x)}"/></div>`

            it(`${name}: 掛載時即為true者顯示清單`, async function() { //C1
                await mount({ template: tpl, data: { b: true, e: true } })
                await waitOpened(1)
                assert.ok(await page.locator('.WPopperFix').getByText('aaa', { exact: true }).isVisible())
                await assertNoError()
            })

            it(`${name}: 由false改為true顯示, 再改為false收起; 收起後仍可由使用者點開`, async function() { //C1
                await mount({ template: tpl, data: { b: false, e: true } })
                await waitHidden()
                await setData({ b: true })
                await waitOpened(1)
                await setData({ b: false })
                await waitHidden()
                await (name === 'WTextSelect' ? page.getByText('aaa', { exact: true }).first() : page.locator('input')).click()
                await waitOpened(1)
                await page.waitForFunction(() => window.vm.b === true)
                await assertNoError()
            })

            it(`${name}: editable為false者不顯示`, async function() { //C1
                await mount({ template: tpl, data: { b: true, e: false } })
                await waitHidden()
                assert.equal(await page.locator('.WPopperFix').getByText('aaa', { exact: true }).isVisible(), false)
            })

        }

        it('三個WTextSelect共用同一份showPanel: 展開與收起後事件不再增加', async function() { //C2
            await mount({
                template: `<div style="padding:20px; display:flex;"><div v-for="k in 3" :key="k" style="width:200px;"><WTextSelect :items="['aaa','bbb']" value="aaa" :showPanel.sync="b" @update:showPanel="x=>{rec('panel',x)}"/></div></div>`,
                data: { b: true },
            })
            await waitOpened(3)
            await setData({ b: false })
            await waitHidden()
            await settlePage(page)
            let n = (await logOf('panel')).length
            assert.ok(n <= 12, `事件${n}次`)
            await new Promise((resolve) => setTimeout(resolve, 500)) //否定斷言之觀察窗
            assert.equal((await logOf('panel')).length, n)
        })

    })


    describe('掛載後立即移除', function() {

        for (let [name, tpl] of [
            ['WPanelScrolly', '<WPanelScrolly v-if="b" style="height:100px;"><div style="height:500px;">x</div></WPanelScrolly>'],
            ['WTextarea', '<WTextarea v-if="b" value="a"/>'],
        ]) {

            it(`${name}: 不再等待畫面元素, 計時器隨即清除`, async function() { //C7
                await page.evaluate((t) => {
                    window.installTimers()
                    window.mountCase({ template: `<div style="width:300px;">${t}</div>`, data: { b: true } })
                    window.vm.b = false
                }, tpl)
                await page.waitForFunction(() => window.timersMade() > 0 && window.timers() === 0, null, { timeout: 3500 }) //改前最短等待4秒; 建立數大於0為曾開始等待之前提
                await assertNoError()
            })

        }

    })


    describe('掛載後立即移除: 色相條', function() {

        it('WColorPickHue: 不再繪製底圖, 不起等待畫布之計時器, 主控台無錯誤', async function() { //C7
            let outs = []
            page.on('console', (m) => outs.push(m.text()))
            assert.equal(await page.evaluate(async () => {
                window.installTimers()
                window.mountCase({ template: '<div><WColorPickHue v-if="b"/></div>', data: { b: true } })
                window.vm.b = false
                await new Promise((resolve) => setTimeout(resolve, 100))
                console.log('done')
                return window.timers()
            }), 0)
            assert.ok(outs.includes('done'), '前提: 收得到主控台輸出')
            assert.deepEqual(outs.filter((v) => v.includes('Error')), [])
            await assertNoError()
        })

        it('WColorPickHue: 掛載時畫布已存在, 不起計時器即繪出底圖', async function() { //C7
            let r = await page.evaluate(async () => {
                window.installTimers()
                window.mountCase({ template: '<div><WColorPickHue/></div>', data: {} })
                await new Promise((resolve) => setTimeout(resolve, 0))
                let canvas = document.querySelector('canvas')
                return { made: window.timersMade(), color: [...canvas.getContext('2d').getImageData(0, 5, 1, 1).data], size: [canvas.width, canvas.height] }
            })
            assert.deepEqual(r, { made: 0, color: [255, 0, 0, 255], size: [200, 20] })
        })

    })


    describe('WTextInt之上限', function() {

        let tpl = `<div style="padding:40px; width:300px;"><WTextInt v-model="v" @input="x=>{rec('input',x)}" @error="x=>{rec('error',x)}"/></div>`
        let btn = (k) => page.locator('.WShellEllipseIcon').nth(k)

        it('由上限減1連按三次加鈕: 停在上限, 只發出一次, 不報錯; 再按減鈕回到前一值', async function() { //C3
            await mount({ template: tpl, data: { v: MAX - 1 } })
            for (let i = 0; i < 3; i++) {
                await btn(1).click()
            }
            await settlePage(page)
            assert.deepEqual(await logOf('input'), [MAX])
            await btn(0).click()
            await settlePage(page)
            assert.deepEqual(await logOf('input'), [MAX, MAX - 1])
            assert.deepEqual(await logOf('error'), [])
            assert.equal(await page.locator('input').inputValue(), String(MAX - 1))
            await assertNoError()
        })

        it('由上限減3以鍵盤於加鈕連按空白鍵: 逐次加至上限後不再發出事件', async function() { //C3
            await mount({ template: tpl, data: { v: MAX - 3 } })
            await page.locator('input').click()
            for (let i = 0; i < 6; i++) {
                await page.keyboard.press('Tab') //每次啟動後焦點回到輸入框
                await page.keyboard.press(' ')
                await settlePage(page)
            }
            assert.deepEqual(await logOf('input'), [MAX - 2, MAX - 1, MAX])
            assert.deepEqual(await logOf('error'), [])
        })

    })


    describe('點擊漣漪', function() {

        //watchRipple, 記錄其後出現之漣漪元素; ripples, 各漣漪之底色與時長
        let watchRipple = () => page.evaluate(() => {
            window.rps = []
            new MutationObserver((ms) => {
                ms.forEach((m) => m.addedNodes.forEach((e) => {
                    if (e.style && e.style.borderRadius === '50%' && e.style.transition.includes('linear')) {
                        window.rps.push([e.style.backgroundColor, e.style.transition.match(/([\d.]+)(ms|s)/)[0]])
                    }
                }))
            }).observe(document.body, { childList: true, subtree: true })
        })
        let ripples = () => page.evaluate(() => window.rps)

        it('WButtonChip由載入中改為可用後, 第一次點擊即有漣漪', async function() { //C4
            await mount({ template: `<div style="padding:40px;"><WButtonChip text="xxx" rippleColor="rgb(255, 0, 0)" :loading="b"/></div>`, data: { b: true } })
            await watchRipple()
            await setData({ b: false })
            await settlePage(page)
            await page.getByText('xxx', { exact: true }).click()
            assert.deepEqual((await ripples()).map((v) => v[0]), ['rgb(255, 0, 0)'])
        })

        it('WButtonChip於點擊時由父層轉為載入中: 該次點擊仍有漣漪, 載入中點擊者沒有', async function() { //C4
            await mount({ template: `<div style="padding:40px;"><WButtonChip text="xxx" rippleColor="rgb(255, 0, 0)" :loading="b" @click="b=true"/></div>`, data: { b: false } })
            await watchRipple()
            await page.getByText('xxx', { exact: true }).click()
            await page.waitForFunction(() => window.vm.b === true)
            assert.equal((await ripples()).length, 1)
            await page.locator('.WButtonChipBtn').click({ force: true })
            assert.equal((await ripples()).length, 1)
        })

        it('WListItem之漣漪顏色改變後, 下一次點擊用新色; 未給顏色者不顯示, 再給者恢復', async function() { //C4
            await mount({ template: `<div style="padding:40px;"><WListItem text="xxx" :rippleColor="c"/></div>`, data: { c: 'rgb(255, 0, 0)' } })
            await watchRipple()
            let click = () => page.getByText('xxx', { exact: true }).click()
            await click()
            await setData({ c: 'rgb(0, 0, 255)' })
            await settlePage(page)
            await click()
            await setData({ c: '' })
            await settlePage(page)
            await click()
            await setData({ c: 'rgb(0, 255, 0)' })
            await settlePage(page)
            await click()
            assert.deepEqual((await ripples()).map((v) => v[0]), ['rgb(255, 0, 0)', 'rgb(0, 0, 255)', 'rgb(0, 255, 0)'])
        })

        it('WListItem未給漣漪時長: 歷時1000毫秒', async function() { //C4
            await mount({ template: `<div style="padding:40px;"><WListItem text="xxx" rippleColor="rgb(255, 0, 0)"/></div>`, data: {} })
            await watchRipple()
            await page.getByText('xxx', { exact: true }).click()
            assert.deepEqual(await ripples(), [['rgb(255, 0, 0)', '1s']])
        })

    })


    describe('WSegmentsVertical之背景圖', function() {

        let tpl = `<div style="height:200px;"><WSegmentsVertical style="height:200px;" :items="[{valueStart:0,valueEnd:1,text:'a'}]" segmentBackgroundType="image" :segmentBackgroundImage="s"/></div>`
        //images, 各元素計算後之背景圖網址, 還原CSS跳脫
        let images = () => page.evaluate(() => {
            return [...document.querySelectorAll('div')]
                .map((e) => getComputedStyle(e).backgroundImage)
                .filter((t) => t.startsWith('url("'))
                .map((t) => t.slice(5, -2).replace(/\\([0-9a-f]{1,6}) ?|\\(.)/gi, (m, h, c) => h ? String.fromCodePoint(parseInt(h, 16)) : c))
        })

        for (let [name, tail] of [['一般檔名', 'a.png'], ['單引號', `O'Brien.png`], ['雙引號', 'a%20"b".png'], ['括號與空白', 'a (1).png'], ['分號', 'a;b.png'], ['查詢參數', 'a.png?x=1&y=(2)']]) {

            it(`網址含${name}: 向該網址取圖`, async function() { //C5
                let url = `http://img.example/${tail}`
                await mount({ template: tpl, data: { s: url } })
                assert.deepEqual([...new Set(logs.external)], [new URL(url).href])
                assert.deepEqual([...new Set(await images())], [new URL(url).href])
            })

        }

        it('內嵌之svg含引號、括號、分號與換行: 內容完整', async function() { //C5
            let s = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" fill="rgb(1,2,3)"><style>a{b:c;d:e}</style></svg>`
            await mount({ template: tpl, data: { s } })
            assert.deepEqual([...new Set(await images())], [s])
        })

        it('圖片尺寸: 未給者為75%, 給予者依所給', async function() { //C5
            let sizes = () => page.evaluate(() => [...new Set([...document.querySelectorAll('div')].map((e) => getComputedStyle(e)).filter((c) => c.backgroundImage !== 'none').map((c) => c.backgroundSize))])
            await mount({ template: tpl, data: { s: 'data:image/svg+xml;utf8,<svg/>' } })
            assert.deepEqual(await sizes(), ['75% auto'])
            await mount({ template: `<div style="height:200px;"><WSegmentsVertical style="height:200px;" :items="[{valueStart:0,valueEnd:1,text:'a'}]" segmentBackgroundType="image" segmentBackgroundImage="data:image/svg+xml;utf8,<svg/>" segmentBackgroundImageSize="12px 34px"/></div>`, data: {} })
            assert.deepEqual(await sizes(), ['75% auto', '12px 34px'])
        })

        it('網址含可結束字串之內容: 只作為網址, 不新增其他樣式', async function() { //C5
            await mount({ template: tpl, data: { s: 'http://img.example/a.png"); outline:7px solid red; background:url("b' } })
            assert.equal(await page.evaluate(() => [...document.querySelectorAll('div')].filter((e) => e.style.outline !== '').length), 0)
            assert.equal(new Set(logs.external).size, 1)
        })

    })


    describe('WColorSelect以滑鼠按確認', function() {

        let tpl = `<div style="padding:20px;"><input ref="other"><WColorSelect v-model="v" :panelMode="m" @input="x=>{rec('input',x);if(go){$refs.other.focus()}}"/></div>`
        //stateIs, 等彈窗展開或全部收合(收合後內容即移除)
        let stateIs = (s) => page.waitForFunction((s) => {
            let es = [...document.querySelectorAll('.WPopperFix')]
            return s === 'opened' ? es.some((e) => e.querySelector('.WButtonChipBtn') && e.getAttribute('state') === s) : es.every((e) => e.getAttribute('state') === s)
        }, s, { timeout: 10000 })
        //where, 焦點所在: 觸發區、另一輸入框或其他
        let where = () => page.evaluate(() => {
            let ae = document.activeElement
            return ae.closest('.WTooltipTrigger') ? 'trigger' : (ae === window.vm.$refs.other ? 'other' : ae.tagName)
        })
        let open = async () => {
            await page.locator('.WTooltipTrigger').first().click()
            await stateIs('opened')
            await settlePage(page)
        }
        let confirm = async () => {
            await page.locator('.WPopperFix .WButtonChipBtn').last().click()
            await stateIs('hidden')
            await settlePage(page)
        }

        for (let m of ['boxed', 'flat']) {

            it(`${m}: 未改變顏色即確認, 焦點交回觸發區`, async function() { //C6
                await mount({ template: tpl, data: { v: 'rgba(51, 102, 204, 0.4)', m, go: false } })
                await open()
                await confirm()
                assert.equal(await where(), 'trigger')
                await assertNoError()
            })

            it(`${m}: 改變顏色後確認, 焦點交回觸發區; 再以Enter可重新展開`, async function() { //C6
                await mount({ template: tpl, data: { v: 'rgba(51, 102, 204, 0.4)', m, go: false } })
                await open()
                let q = await page.locator('.WPopperFix [style*="touch-action: none"]').first().boundingBox()
                await page.mouse.click(q.x + q.width * 0.8, q.y + q.height * 0.3)
                await settlePage(page)
                await confirm()
                assert.notEqual(await page.evaluate(() => window.vm.v), 'rgba(51, 102, 204, 0.4)')
                assert.equal(await where(), 'trigger')
                await page.keyboard.press('Enter')
                await stateIs('opened')
                await assertNoError()
            })

            it(`${m}: 父層收到顏色時已將焦點移往他處者, 不搶回`, async function() { //C6
                await mount({ template: tpl, data: { v: 'rgba(51, 102, 204, 0.4)', m, go: true } })
                await open()
                await confirm()
                assert.equal(await where(), 'other')
                await assertNoError()
            })

        }

    })

})
