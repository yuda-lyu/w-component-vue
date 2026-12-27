import assert from 'assert'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//WAlert($alert)之真瀏覽器測試; 頁面由tools/e2e-entry-alert.mjs打包
//  預期值出處: WAlert即wsemi之domAlert, 其JSDoc記type、position、time、paddingStyle、各顏色與邊框、closeIconShift之預設與非預期輸入之處置


let poll = async (fn, expected, msg) => {
    let t = Date.now()
    while (true) {
        let last = await fn()
        try {
            assert.deepStrictEqual(last, expected, ...(msg ? [msg] : []))
            return
        }
        catch (err) {
            if (Date.now() - t > 5000) {
                throw err
            }
        }
        await new Promise((resolve) => setTimeout(resolve, 50))
    }
}


describe('e2e-alert', function() {

    let VIEW = { width: 800, height: 600 }
    let ALERT = 'body > div[id^="alt-"]' //訊息元素(body之直接子元素)

    let bundle = ''
    let browser = null
    let ctx = null
    let page = null
    let logs = null

    before(async function() {
        this.timeout(180000)
        bundle = await bundleEntry('e2e-alert', 'test/tools/e2e-entry-alert.mjs')
        browser = await launchBrowser()
    })

    after(async function() {
        if (browser) {
            await browser.close()
        }
        removeBundle('e2e-alert')
    })

    afterEach(async function() {
        if (ctx) {
            await ctx.close()
            ctx = null
        }
    })

    //open, clock為true時安裝假時鐘並暫停, 由runFor推進
    let open = async (opt = {}) => {
        if (ctx) {
            await ctx.close()
            ctx = null
        }
        let o = await openPage(browser, bundle, { viewport: VIEW, clock: opt.clock === true })
        ctx = o.ctx
        page = o.page
        logs = o.logs
        if (opt.clock) {
            await page.clock.pauseAt(await page.evaluate(() => Date.now()) + 1000)
        }
    }

    let call = (msg, opt) => page.evaluate(([m, o]) => window.callAlert(m, o), [msg, opt])

    let count = () => page.locator(ALERT).count()

    let resolved = () => page.evaluate(() => window.resolved)

    let assertNoError = () => {
        assert.deepStrictEqual(logs.pageerror, [])
        assert.deepStrictEqual(logs.error, [])
    }

    //rect, 第n個訊息元素之矩形(四捨五入), 含與視窗右緣、下緣之距
    let rect = (n = 0) => page.locator(ALERT).nth(n).evaluate((e) => {
        let r = e.getBoundingClientRect()
        return { x: Math.round(r.x), y: Math.round(r.y), right: Math.round(window.innerWidth - r.right), bottom: Math.round(window.innerHeight - r.bottom), h: Math.round(r.height) }
    })

    //corner, 依位置取對應之兩個邊距
    let corner = async (position, n = 0) => {
        let r = await rect(n)
        let [v, h] = position.split('-')
        return [v === 'top' ? r.y : r.bottom, h === 'left' ? r.x : r.right]
    }

    //box, 訊息框(外框層)與內寬層之實際樣式
    let style = () => page.locator(ALERT).first().evaluate((e) => {
        let box = e.firstElementChild
        let inner = box.firstElementChild
        let s = getComputedStyle(box)
        let si = getComputedStyle(inner)
        return {
            color: s.color,
            background: s.backgroundColor,
            border: `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`,
            radius: s.borderTopLeftRadius,
            shadow: s.boxShadow,
            padding: [si.paddingTop, si.paddingRight, si.paddingBottom, si.paddingLeft],
        }
    })

    //close, 關閉按鈕與內寬層之相對位置, 及其可見度
    let closeInfo = () => page.locator(ALERT).first().evaluate((e) => {
        let inner = e.firstElementChild.firstElementChild
        let wrap = inner.lastElementChild
        let btn = wrap.firstElementChild
        let a = inner.getBoundingClientRect()
        let b = btn.getBoundingClientRect()
        return {
            top: Math.round(b.top - a.top),
            right: Math.round(a.right - b.right),
            bottom: Math.round(a.bottom - b.bottom),
            left: Math.round(b.left - a.left),
            opacity: Number(getComputedStyle(btn).opacity),
        }
    })

    let closeButton = (n = 0) => page.locator(ALERT).nth(n).locator('[id^="alt-"]')

    //icon, 訊息圖示(內容層第一欄之svg)
    let icon = () => page.locator(ALERT).first().evaluate((e) => {
        let svg = e.firstElementChild.firstElementChild.firstElementChild.querySelector('svg')
        let path = svg.querySelector('path')
        return { markup: svg.outerHTML, fill: getComputedStyle(path).fill, width: Math.round(svg.getBoundingClientRect().width) }
    })

    let iconOf = async (opt) => {
        await open()
        await call('訊息', opt)
        return icon()
    }

    let rgb = (s) => s.match(/\d+/g).slice(0, 3).map(Number)

    it('A01 預設: 右上角顯示訊息與success圖示, msg以HTML呈現, 回傳Promise', async function() {
        await open()
        await call('<b>粗體</b>訊息')
        assert.strictEqual(await count(), 1)
        assert.strictEqual((await page.locator(ALERT).innerText()).trim(), '粗體訊息')
        assert.strictEqual(await page.locator(`${ALERT} b`).count(), 1)
        await poll(() => corner('top-right'), [16, 16])
        assert.strictEqual(await page.locator(ALERT).evaluate((e) => getComputedStyle(e).position), 'fixed')
        //覆蓋於頁面內容之上
        assert.strictEqual(await page.locator(ALERT).evaluate((e) => {
            let r = e.getBoundingClientRect()
            return e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        }), true)
        let [r, g, b] = rgb((await icon()).fill)
        assert.strictEqual(g > r && g > b, true, 'success為綠色系')
        assert.strictEqual(await page.evaluate(() => window.returnedPromise), true)
        assert.deepStrictEqual(await resolved(), [])
        assertNoError()
    })

    it('A02 type: 五種圖示相異且色系對應; 非內建值(含原型鏈名)同success', async function() {
        let ok = {
            success: ([r, g, b]) => g > r && g > b,
            error: ([r, g, b]) => r > g && r > b && g < 150,
            warning: ([r, g, b]) => r > 200 && g > 150 && b < 120,
            infor: ([r, g, b]) => b > r && g > r,
        }
        let got = {}
        for (let type of ['success', 'error', 'warning', 'infor', 'cancel']) {
            got[type] = await iconOf({ type })
            if (ok[type]) {
                assert.strictEqual(ok[type](rgb(got[type].fill)), true, `${type}: ${got[type].fill}`)
            }
        }
        assert.strictEqual(new Set(Object.values(got).map((v) => v.markup)).size, 5)
        assert.strictEqual(got.cancel.width, 12) //cancel為小叉號
        for (let type of ['xyz', 'toString', 123]) {
            assert.strictEqual((await iconOf({ type })).markup, got.success.markup, String(type))
        }
        assertNoError()
    })

    it('A03 position: 四個角落; 無法辨識者為右上', async function() {
        for (let [position, at] of [['top-left', 'top-left'], ['bottom-right', 'bottom-right'], ['bottom-left', 'bottom-left'], ['top-right', 'top-right'], ['middle', 'top-right']]) {
            await open()
            await call('訊息', { position })
            await poll(() => corner(at), [16, 16], position)
            assertNoError()
        }
    })

    it('A04 關閉按鈕: 滑鼠移入訊息才顯示、移出淡出; 點外側不關閉; 按下後移除並resolve', async function() {
        await open()
        await call('訊息', { time: 60000 })
        await poll(() => corner('top-right'), [16, 16])
        assert.strictEqual((await closeInfo()).opacity, 0)
        await page.locator(ALERT).hover()
        await poll(async () => (await closeInfo()).opacity, 1)
        await page.mouse.move(400, 500)
        await poll(async () => (await closeInfo()).opacity, 0)
        await page.mouse.click(400, 500)
        assert.strictEqual(await count(), 1)
        assert.deepStrictEqual(await resolved(), [])
        await page.locator(ALERT).hover()
        await closeButton().click()
        assert.strictEqual(await count(), 0)
        await poll(resolved, [1])
        assertNoError()
    })

    it('A05 堆疊: 同位置依序向下排列、異位置不互堆; 關閉上方者下方遞補', async function() {
        await open()
        await call('第一則', { time: 60000 })
        await call('第二則', { time: 60000 })
        await call('左側', { time: 60000, position: 'top-left' })
        await poll(() => corner('top-right', 0), [16, 16])
        let h = (await rect(0)).h
        await poll(() => corner('top-right', 1), [16 + h + 16, 16])
        await poll(() => corner('top-left', 2), [16, 16])
        await page.locator(ALERT).nth(0).hover()
        await closeButton(0).click()
        assert.strictEqual(await count(), 2)
        await poll(() => corner('top-right', 0), [16, 16])
        assert.strictEqual((await page.locator(ALERT).nth(0).innerText()).trim(), '第二則')
        await poll(resolved, [1])
        assertNoError()
    })

    it('A06 time: 未給為4000ms; 指定值; 0為下一次檢查即關閉; 到期前不resolve', async function() {
        for (let [time, keep] of [[undefined, 4000], [1000, 1000], ['2000', 2000]]) {
            await open({ clock: true })
            await call('訊息', time === undefined ? {} : { time })
            await page.clock.runFor(keep - 100)
            assert.strictEqual(await count(), 1, `${time}: 到期前仍在`)
            assert.deepStrictEqual(await resolved(), [])
            await page.clock.runFor(200)
            assert.strictEqual(await count(), 0, `${time}: 到期後移除`)
            await poll(resolved, [1])
            assertNoError()
        }
        await open({ clock: true })
        await call('訊息', { time: 0 })
        await page.clock.runFor(100)
        assert.strictEqual(await count(), 0)
        await poll(resolved, [1])
    })

    it('A07 樣式選項: 文字色、底色、邊框、圓角、陰影、內寬與自訂圖示', async function() {
        await open()
        await call('訊息', {
            textColor: 'rgb(1, 2, 3)',
            backgroundColor: '#ffff00',
            borderColor: 'blue',
            borderWidth: 3,
            borderRadius: '2',
            shadowStyle: '1px 1px 2px 0 rgb(9,9,9)',
            paddingStyle: { top: 1, right: 2, bottom: 3, left: 4 },
            icon: '<i data-testid="myicon">★</i>',
        })
        assert.deepStrictEqual(await style(), {
            color: 'rgb(1, 2, 3)',
            background: 'rgb(255, 255, 0)',
            border: '3px solid rgb(0, 0, 255)',
            radius: '2px',
            shadow: 'rgb(9, 9, 9) 1px 1px 2px 0px',
            padding: ['1px', '2px', '3px', '4px'],
        })
        assert.strictEqual(await page.locator(`${ALERT} [data-testid="myicon"]`).innerText(), '★')
        assert.strictEqual(await page.locator(`${ALERT} svg`).count(), 1) //僅剩關閉按鈕之叉號
        assertNoError()
    })

    let DEFAULT_STYLE = {
        color: 'rgb(0, 0, 0)',
        background: 'rgb(255, 255, 255)',
        border: '1px solid rgb(235, 238, 245)',
        radius: '8px',
        shadow: 'rgba(0, 0, 0, 0.1) 0px 2px 12px 0px',
        padding: ['14px', '26px', '14px', '14px'],
    }

    it('A08 樣式預設值; paddingStyle只給部分鍵者其餘保留預設', async function() {
        await open()
        await call('訊息')
        assert.deepStrictEqual(await style(), DEFAULT_STYLE)
        let c = await closeInfo()
        assert.deepStrictEqual([c.top, c.right], [10, 10])
        await open()
        await call('訊息', { paddingStyle: { left: 40 } })
        assert.deepStrictEqual((await style()).padding, ['14px', '26px', '14px', '40px'])
        assertNoError()
    })

    it('A09 空字串與0: 不要該樣式', async function() {
        await open()
        await call('訊息', { backgroundColor: '', shadowStyle: '', borderWidth: 0, borderRadius: 0, textColor: '' })
        let s = await style()
        assert.strictEqual(s.background, 'rgba(0, 0, 0, 0)')
        assert.strictEqual(s.shadow, 'none')
        assert.strictEqual(s.border.split(' ')[0], '0px')
        assert.strictEqual(s.radius, '0px')
        assertNoError()
    })

    it('A10 msg非非空字串: 不顯示, 回傳之Promise直接resolve', async function() {
        await open()
        let ids = []
        for (let msg of ['', 123, null, {}]) {
            ids.push(await call(msg))
        }
        await poll(resolved, ids)
        assert.strictEqual(await count(), 0)
        assert.strictEqual(await page.evaluate(() => window.returnedPromise), true)
        assertNoError()
    })

    it('A11 無效之選項值改用預設: opt非物件、負值、非數字、空icon', async function() {
        for (let opt of [null, 'abc', [1]]) {
            await open({ clock: true })
            await call('訊息', opt)
            assert.deepStrictEqual(await style(), DEFAULT_STYLE, JSON.stringify(opt))
            await page.clock.runFor(3900)
            assert.strictEqual(await count(), 1)
            await page.clock.runFor(200)
            assert.strictEqual(await count(), 0)
        }
        for (let time of [-1, 'abc']) {
            await open({ clock: true })
            await call('訊息', { time })
            await page.clock.runFor(3900)
            assert.strictEqual(await count(), 1, `time ${time}`)
            await page.clock.runFor(200)
            assert.strictEqual(await count(), 0, `time ${time}`)
        }
        await open()
        await call('訊息', { paddingStyle: { left: -5, top: 'abc' }, borderWidth: -1, borderRadius: -2, icon: '', closeIconShift: 'abc' })
        assert.deepStrictEqual(await style(), DEFAULT_STYLE)
        let c = await closeInfo()
        assert.deepStrictEqual([c.top, c.right], [10, 10])
        assert.strictEqual(await page.locator(`${ALERT} svg`).count(), 2) //依type之圖示與關閉叉號
        assertNoError()
    })

    it('A12 closeIconShift: 指定上右、下左、負值; 給下左時不套用上右之預設', async function() {
        await open()
        await call('訊息訊息訊息', { closeIconShift: { top: 4, right: 6 } })
        let a = await closeInfo()
        assert.deepStrictEqual([a.top, a.right], [4, 6])
        await open()
        await call('訊息訊息訊息', { closeIconShift: { bottom: 5, left: 7 } })
        let b = await closeInfo()
        assert.deepStrictEqual([b.bottom, b.left], [5, 7])
        await open()
        await call('訊息訊息訊息', { closeIconShift: { top: -8, right: -8 } })
        let c = await closeInfo()
        assert.deepStrictEqual([c.top, c.right], [-8, -8])
        assertNoError()
    })

    describe('鍵盤操作', function() {

        //規格: domAlert之JSDoc第5、5a點: 關閉按鈕為原生button(aria-label為'Close'), 可由Tab到達, 聚焦中按Enter或空白鍵即關閉; 取得焦點時顯示、離開時淡出; 顯示時不搶走焦點, 不提供Esc關閉, 聚焦不暫停倒數

        let active = () => page.evaluate(() => {
            let e = document.activeElement
            return { tag: e.tagName, id: e.id, label: e.getAttribute('aria-label') }
        })

        //addInput, 頁面內容放一個輸入框並聚焦(使用者正在輸入), 訊息元素附加於body末端, 故自輸入框按Tab即到第一則之關閉按鈕
        let addInput = async () => {
            await page.evaluate(() => {
                let e = document.createElement('input')
                e.id = 'inp'
                document.body.insertBefore(e, document.body.firstChild)
            })
            await page.locator('#inp').click()
        }

        for (let [name, key] of [['Enter', 'Enter'], ['空白鍵', 'Space']]) {

            it(`A13 Tab到達關閉按鈕即顯示, 按${name}移除訊息並resolve`, async function() {
                await open()
                await addInput()
                await call('訊息', { time: 60000 })
                await poll(() => corner('top-right'), [16, 16])
                assert.deepStrictEqual(await active(), { tag: 'INPUT', id: 'inp', label: null }, '顯示時不搶走焦點')
                assert.strictEqual((await closeInfo()).opacity, 0)
                await page.keyboard.press('Tab')
                assert.deepStrictEqual((({ tag, label }) => ({ tag, label }))(await active()), { tag: 'BUTTON', label: 'Close' })
                await poll(async () => (await closeInfo()).opacity, 1)
                assert.deepStrictEqual(await resolved(), [])
                await page.keyboard.press(key)
                assert.strictEqual(await count(), 0)
                await poll(resolved, [1])
                assertNoError()
            })

        }

        it('A14 焦點離開關閉按鈕後淡出且訊息仍在; 滑鼠仍在訊息內者不淡出', async function() {
            await open()
            await addInput()
            await call('訊息', { time: 60000 })
            await poll(() => corner('top-right'), [16, 16])
            await page.keyboard.press('Tab')
            await poll(async () => (await closeInfo()).opacity, 1)
            await page.keyboard.press('Shift+Tab')
            assert.strictEqual((await active()).id, 'inp')
            await poll(async () => (await closeInfo()).opacity, 0)
            assert.strictEqual(await count(), 1)
            await page.keyboard.press('Tab')
            await page.locator(ALERT).hover()
            await poll(async () => (await closeInfo()).opacity, 1)
            await page.keyboard.press('Shift+Tab')
            await page.waitForTimeout(600) //否定斷言之觀察窗, 長於淡出時間
            assert.strictEqual((await closeInfo()).opacity, 1)
            assert.deepStrictEqual(await resolved(), [])
            assertNoError()
        })

        it('A15 多則訊息: Tab依序到各則之關閉按鈕, 只關閉聚焦之該則', async function() {
            await open()
            await addInput()
            await call('第一則', { time: 60000 })
            await call('第二則', { time: 60000 })
            await poll(() => corner('top-right', 0), [16, 16])
            await page.keyboard.press('Tab')
            await page.keyboard.press('Tab')
            await page.keyboard.press('Enter')
            assert.strictEqual(await count(), 1)
            assert.strictEqual((await page.locator(ALERT).innerText()).trim(), '第一則')
            await poll(resolved, [2])
            assertNoError()
        })

        it('A16 Esc不關閉; 於頁面輸入框按Enter與空白鍵不影響訊息', async function() {
            await open()
            await addInput()
            await call('訊息', { time: 60000 })
            await page.keyboard.press('Enter')
            await page.keyboard.press('Space')
            await page.keyboard.press('Escape')
            await page.keyboard.press('Tab')
            await page.keyboard.press('Escape')
            await page.waitForTimeout(300) //否定斷言之觀察窗, 關閉為同步移除
            assert.strictEqual(await count(), 1)
            assert.strictEqual(await page.locator('#inp').inputValue(), ' ')
            assert.deepStrictEqual(await resolved(), [])
            //對照: 同一則按Enter確會關閉
            await page.keyboard.press('Enter')
            assert.strictEqual(await count(), 0)
            await poll(resolved, [1])
            assertNoError()
        })

        it('A17 聚焦於關閉按鈕不暫停倒數, 到期照常移除並只resolve一次', async function() {
            await open({ clock: true })
            await addInput()
            await call('訊息', { time: 2000 })
            await page.keyboard.press('Tab')
            assert.strictEqual((await active()).label, 'Close')
            await page.clock.runFor(1900)
            assert.strictEqual(await count(), 1)
            await page.clock.runFor(200)
            assert.strictEqual(await count(), 0)
            await poll(resolved, [1])
            await page.keyboard.press('Enter')
            await page.clock.runFor(1000)
            assert.deepStrictEqual(await resolved(), [1])
            assertNoError()
        })

    })

})
