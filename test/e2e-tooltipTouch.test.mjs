import assert from 'assert'
import path from 'path'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-tooltipTouch: WTooltip與WPopup觸發層之觸控處理(觸控點擊與捲動不顯示提示窗、可選之觸控長按顯示)與滑鼠照舊之真瀏覽器測試
//  測試頁(test/tools/e2e-entry-tooltipTrigger.mjs)以真src打包組件; 觸控以hasTouch之瀏覽器環境, 點擊用touchscreen.tap, 按住與捲動用CDP之Input.dispatchTouchEvent(touchStart、touchMove、touchEnd, 皆產生真實之觸控指標事件,
//  Chromium於觸控點擊後另補發mouseenter、mousedown、mouseup、click等滑鼠相容事件, 修前提示窗即由補發之mouseenter顯示而殘留); 每個案例一個全新瀏覽器
//  斷言依規格: 觸控點擊不顯示提示窗、連結觸發區點擊導覽後無殘留提示窗、觸控點擊後觸控捲動不顯示該處列之提示窗、長按預設關閉與啟用後(按住約700ms顯示, 放開約1500ms、下一次pointerdown或捲動時隱藏, 按住期間暫停文字選取)、
//  滑鼠移入顯示與移出隱藏與滾輪捲動時游標下之提示窗顯示不變、彈窗仍以觸控點擊開啟與點擊外部關閉
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(修前副本、變異副本), 預設工作區之src, 不改動工作區


let NAME = 'e2e-tooltipTouch'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null

//等待區間, 提示窗過場200ms, 取其數倍; 否定斷言(提示窗不出現)於此觀察窗後判定
let SETTLE = 700


describe(NAME, function() {
    this.timeout(180000)

    let bundle = ''
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-tooltipTrigger.mjs', { srcDir: SRC })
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

    //openCase, 開觸控頁並掛載情境, 等受測元素出現
    let openCase = async (cfg) => {
        let { ctx, page, logs } = await openPage(browser, bundle, { viewport: { width: 800, height: 700 }, hasTouch: true })
        await page.evaluate((c) => window.mountCase(c), cfg)
        await page.locator(cfg.cmp === 'rows' ? '.row' : cfg.cmp === 'link' ? '#lnk' : cfg.cmp === 'inner' ? '#box-buttonCircle' : '#trg').first().waitFor({ state: 'visible', timeout: 10000 })
        let cdp = await ctx.newCDPSession(page)
        return { ctx, page, logs, cdp }
    }

    //center, 元素中心座標
    let center = async (page, sel) => {
        let b = await page.locator(sel).first().boundingBox()
        return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
    }

    //touchStart與touchEnd, 以CDP派發真實觸控(可控制按住時間)
    let touchStart = async (cdp, p) => {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y }] })
    }
    let touchEnd = async (cdp) => {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    }

    //touchScroll, 以真實觸控手勢向上滑動至少dist px(頁面向下捲動; 逐步touchMove, 開始捲動時瀏覽器對該觸控發出pointercancel)
    //  不用Input.synthesizeScrollGesture: 其touch模式於本環境(hasTouch之headless shell)實測不捲動頁面(scrollY維持0), 滑鼠模式則是滾輪而非觸控
    let touchScroll = async (cdp, p, dist) => {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y }] })
        let n = Math.ceil(dist / 20) + 3
        for (let i = 1; i <= n; i++) {
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: p.x, y: p.y - i * 20 }] })
            await new Promise((resolve) => setTimeout(resolve, 16))
        }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    }

    let tips = async (page) => {
        return await page.evaluate(() => window.visibleTips())
    }

    //expectNoTip, 觀察窗後仍無任何提示窗(否定斷言, 先等過場時間)
    let expectNoTip = async (page, when) => {
        await page.waitForTimeout(SETTLE)
        assert.deepStrictEqual(await tips(page), [], `${when}不應有提示窗`)
    }

    describe('觸控點擊與捲動: 不顯示提示窗', function() {

        it('觸控點擊文字觸發區: 不顯示提示窗(修前由補發之mouseenter顯示並殘留)', async function() {
            let { page } = await openCase({ cmp: 'tip' })
            let p = await center(page, '#trg')
            await page.touchscreen.tap(p.x, p.y)
            await expectNoTip(page, '觸控點擊後')
            //再點空白處(補發之mouseleave不應造成問題)後仍無
            await page.touchscreen.tap(600, 500)
            await expectNoTip(page, '再點空白處後')
        })

        it('觸控點擊連結觸發區: 導覽後無殘留提示窗', async function() {
            let { page } = await openCase({ cmp: 'link' })
            let p = await center(page, '#lnk')
            await page.touchscreen.tap(p.x, p.y)
            //連結之click已觸發(站內導覽)
            assert.strictEqual(await page.evaluate(() => window.vm.navs), 1, '連結被點擊並導覽')
            await expectNoTip(page, '導覽後')
        })

        it('觸控點擊WButtonCircle: 不顯示其提示窗', async function() {
            let { page } = await openCase({ cmp: 'inner' })
            let p = await center(page, '#box-buttonCircle [tabindex="0"]')
            await page.touchscreen.tap(p.x, p.y)
            await expectNoTip(page, 'WButtonCircle觸控點擊後')
        })

        it('觸控點擊某列後觸控捲動: 不顯示捲動後游標處(補發滑鼠座標)該列之提示窗', async function() {
            let { page, cdp } = await openCase({ cmp: 'rows' })
            let p = await center(page, '.row >> nth=4') //第5列
            await page.touchscreen.tap(p.x, p.y)
            await expectNoTip(page, '觸控點擊後')
            await touchScroll(cdp, { x: 600, y: 400 }, 130)
            await page.waitForTimeout(SETTLE)
            assert.ok((await page.evaluate(() => window.scrollY)) > 0, '頁面已捲動')
            assert.deepStrictEqual(await tips(page), [], '捲動後不應依游標座標顯示任何列之提示窗')
        })

        it('滑鼠移入某列顯示提示窗後改以觸控捲動: 捲動時隱藏已顯示者且不依游標座標改顯示他列(windowScroll之觸控分支)', async function() {
            let { page, cdp } = await openCase({ cmp: 'rows' })
            //以合成之滑鼠事件(同真滑鼠之順序: pointerover、pointerenter、mouseover、mouseenter、pointermove、mousemove)顯示第3列之提示窗, 並由window層之mousemove記下游標座標(捲動之重判依此座標)
            //  不用真滑鼠(page.mouse): 真滑鼠停在某列時, 瀏覽器於頁面捲動後會補發一次滑鼠移動以更新游標下之列(補發之時點隨負載而異, 負載下實測數百毫秒後才發生),
            //  其pointerType為mouse, 提示窗依滑鼠照常顯示他列, 與本案要斷言之「捲動之觸控分支不依游標座標重判」無關且使斷言不穩
            await page.evaluate(() => {
                let row = document.querySelectorAll('.row')[2]
                let trg = row.parentElement
                let r = row.getBoundingClientRect()
                let pos = { clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 }
                row.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse', ...pos }))
                trg.dispatchEvent(new PointerEvent('pointerenter', { bubbles: false, pointerType: 'mouse', ...pos }))
                row.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, ...pos }))
                trg.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false, ...pos }))
                row.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', ...pos }))
                row.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, ...pos }))
            })
            await page.locator('.WPopperFix', { hasText: 'Tip 3' }).waitFor({ state: 'visible', timeout: 5000 })
            //觸控落點在列清單外(觸發區外), 該提示窗非觸控長按所顯示(touchShown為false), 故只能由捲動之觸控分支隱藏
            await touchScroll(cdp, { x: 700, y: 600 }, 130)
            await page.waitForTimeout(SETTLE)
            assert.ok((await page.evaluate(() => window.scrollY)) > 0, '頁面已捲動')
            assert.deepStrictEqual(await tips(page), [], '觸控捲動後原列提示窗隱藏, 亦不依游標座標改顯示他列')
        })

        it('觸控點擊後改用滑鼠移入: 滑鼠恢復顯示提示窗', async function() {
            let { page } = await openCase({ cmp: 'tip' })
            let p = await center(page, '#trg')
            await page.touchscreen.tap(p.x, p.y)
            await expectNoTip(page, '觸控點擊後')
            await page.mouse.move(p.x - 200, p.y + 100)
            await page.mouse.move(p.x, p.y, { steps: 4 })
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'visible', timeout: 5000 })
        })

    })

    describe('觸控長按(touchLongPress)', function() {

        it('預設關閉: 按住觸發區1秒不顯示提示窗, 亦不暫停文字選取', async function() {
            let { page, cdp } = await openCase({ cmp: 'tip' })
            let p = await center(page, '#trg')
            await touchStart(cdp, p)
            await page.waitForTimeout(1000)
            assert.deepStrictEqual(await tips(page), [], '按住期間')
            assert.notStrictEqual(await page.evaluate(() => getComputedStyle(document.querySelector('#trg').parentElement).userSelect), 'none')
            await touchEnd(cdp)
            await expectNoTip(page, '放開後')
        })

        it('啟用: 按住約700ms顯示, 按住期間暫停文字選取, 放開後仍顯示一段時間再隱藏', async function() {
            let { page, cdp } = await openCase({ cmp: 'tip', touchLongPress: true })
            let p = await center(page, '#trg')
            await touchStart(cdp, p)
            assert.strictEqual(await page.evaluate(() => getComputedStyle(document.querySelector('#trg').parentElement).userSelect), 'none', '按住即暫停文字選取')
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'visible', timeout: 5000 })
            await touchEnd(cdp)
            assert.notStrictEqual(await page.evaluate(() => getComputedStyle(document.querySelector('#trg').parentElement).userSelect), 'none', '放開後還原文字選取')
            //放開後約1500ms才隱藏: 放開後300ms仍顯示, 其後(時限內)隱藏
            await page.waitForTimeout(300)
            assert.deepStrictEqual(await tips(page), ['Tip text'], '放開後300ms仍顯示')
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'hidden', timeout: 5000 })
        })

        it('啟用: 未達700ms之短按(點擊)不顯示', async function() {
            let { page } = await openCase({ cmp: 'tip', touchLongPress: true })
            let p = await center(page, '#trg')
            await page.touchscreen.tap(p.x, p.y)
            await expectNoTip(page, '短按後')
            assert.notStrictEqual(await page.evaluate(() => getComputedStyle(document.querySelector('#trg').parentElement).userSelect), 'none')
        })

        it('啟用: 可調整時間(touchLongPressTime、touchHideTime)', async function() {
            let { page, cdp } = await openCase({ cmp: 'tip', touchLongPress: true, touchLongPressTime: 150, touchHideTime: 100 })
            let p = await center(page, '#trg')
            await touchStart(cdp, p)
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'visible', timeout: 5000 })
            await touchEnd(cdp)
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'hidden', timeout: 1200 })
        })

        it('啟用: 顯示後(已放開)點擊其他處, 立即隱藏而不等放開後計時', async function() {
            let { page, cdp } = await openCase({ cmp: 'tip', touchLongPress: true })
            let p = await center(page, '#trg')
            await touchStart(cdp, p)
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'visible', timeout: 5000 })
            await touchEnd(cdp)
            await page.touchscreen.tap(600, 500)
            //放開後計時為1500ms, 於其前即須隱藏
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'hidden', timeout: 900 })
        })

        //此案自長按顯示(touchShown)後起捲, 觸控之pointerdown即經windowPointerdown隱藏, 不涉windowScroll之觸控分支(該分支見上方「滑鼠移入某列…改以觸控捲動」案)
        it('啟用: 顯示後觸控捲動, 立即隱藏', async function() {
            let { page, cdp } = await openCase({ cmp: 'tip', touchLongPress: true })
            let p = await center(page, '#trg')
            await touchStart(cdp, p)
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'visible', timeout: 5000 })
            await touchEnd(cdp)
            await touchScroll(cdp, { x: 600, y: 500 }, 200)
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'hidden', timeout: 900 })
            assert.ok((await page.evaluate(() => window.scrollY)) > 0, '頁面已捲動')
        })

        it('啟用: 列清單中長按某列顯示該列之提示窗, 且只該列', async function() {
            let { page, cdp } = await openCase({ cmp: 'rows', touchLongPress: true })
            let p = await center(page, '.row >> nth=2')
            await touchStart(cdp, p)
            await page.locator('.WPopperFix', { hasText: 'Tip 3' }).waitFor({ state: 'visible', timeout: 5000 })
            assert.deepStrictEqual(await tips(page), ['Tip 3'])
            await touchEnd(cdp)
        })

    })

    describe('滑鼠照舊(同一觸控裝置)', function() {

        it('移入顯示, 移出隱藏', async function() {
            let { page } = await openCase({ cmp: 'tip' })
            let p = await center(page, '#trg')
            await page.mouse.move(p.x - 200, p.y + 100)
            await page.mouse.move(p.x, p.y, { steps: 4 })
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'visible', timeout: 5000 })
            await page.mouse.move(p.x - 200, p.y + 100, { steps: 4 })
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'hidden', timeout: 5000 })
        })

        it('滑鼠滾輪捲動使游標下之列改變: 原列之提示窗隱藏, 新列之提示窗顯示', async function() {
            let { page } = await openCase({ cmp: 'rows' })
            let p = await center(page, '.row >> nth=2')
            await page.mouse.move(p.x - 300, p.y)
            await page.mouse.move(p.x, p.y, { steps: 4 })
            await page.locator('.WPopperFix', { hasText: 'Tip 3' }).waitFor({ state: 'visible', timeout: 5000 })
            await page.mouse.wheel(0, 40) //捲動一列高度, 游標下改為第4列
            await page.locator('.WPopperFix', { hasText: 'Tip 4' }).waitFor({ state: 'visible', timeout: 5000 })
            await page.locator('.WPopperFix', { hasText: 'Tip 3' }).waitFor({ state: 'hidden', timeout: 5000 })
        })

    })

    describe('彈窗仍以觸控點擊開啟並於點擊外部關閉', function() {

        it('觸控點擊觸發區開啟, 觸控點擊外部關閉', async function() {
            let { page } = await openCase({ cmp: 'popup' })
            let p = await center(page, '#trg')
            await page.touchscreen.tap(p.x, p.y)
            await page.locator('#in-btn').waitFor({ state: 'visible', timeout: 5000 })
            assert.strictEqual(await page.evaluate(() => window.vm.shows), 1, '開啟一次')
            await page.touchscreen.tap(600, 500)
            await page.locator('#in-btn').waitFor({ state: 'hidden', timeout: 5000 })
            assert.strictEqual(await page.evaluate(() => window.vm.hides), 1, '關閉一次')
        })

    })

    //真實滑鼠移入移出同時產生pointer與mouse兩組事件, 兩條綁定互相掩蓋; 以合成事件逐一釘住觸發層上之各個綁定
    describe('觸發層之事件綁定(合成事件逐一釘住)', function() {

        //fire, 於觸發層(#trg之父層)派發不冒泡之事件(同enter與leave類事件之性質)
        let fire = async (page, type, init = {}) => {
            await page.evaluate(([t, i]) => {
                let el = document.querySelector('#trg').parentElement
                let Cls = t.startsWith('pointer') ? PointerEvent : MouseEvent
                el.dispatchEvent(new Cls(t, { bubbles: false, ...i }))
            }, [type, init])
        }
        let tipShown = (page) => page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'visible', timeout: 5000 })
        let tipHidden = (page) => page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'hidden', timeout: 5000 })

        it('pointerenter與pointerleave(滑鼠類型)顯示與隱藏, 不需mouseenter與mouseleave', async function() {
            let { page } = await openCase({ cmp: 'tip' })
            await fire(page, 'pointerenter', { pointerType: 'mouse' })
            await tipShown(page)
            await fire(page, 'pointerleave', { pointerType: 'mouse' })
            await tipHidden(page)
        })

        it('mouseenter與mouseleave(無pointerType之相容事件)顯示與隱藏, 不需pointer事件', async function() {
            let { page } = await openCase({ cmp: 'tip' })
            await fire(page, 'mouseenter')
            await tipShown(page)
            await fire(page, 'mouseleave')
            await tipHidden(page)
        })

        it('pointerenter與pointerleave(觸控類型)不顯示也不隱藏', async function() {
            let { page } = await openCase({ cmp: 'tip' })
            await fire(page, 'pointerenter', { pointerType: 'touch' })
            await expectNoTip(page, '觸控類型pointerenter後')
            await fire(page, 'pointerenter', { pointerType: 'mouse' }) //改為滑鼠類型顯示後, 觸控類型之pointerleave不隱藏
            await tipShown(page)
            await fire(page, 'pointerleave', { pointerType: 'touch' })
            await page.waitForTimeout(SETTLE)
            assert.deepStrictEqual(await tips(page), ['Tip text'], '觸控類型pointerleave不隱藏')
        })

        it('啟用長按: 按住後開始觸控捲動(瀏覽器發出pointercancel)即取消計時, 捲動結束後不顯示', async function() {
            let { page, cdp } = await openCase({ cmp: 'rows', touchLongPress: true })
            let p = await center(page, '.row >> nth=2')
            await touchScroll(cdp, p, 130) //自某列起滑, 全程遠短於700ms
            await page.waitForTimeout(1200) //超過長按判定時間
            assert.ok((await page.evaluate(() => window.scrollY)) > 0, '頁面已捲動')
            assert.deepStrictEqual(await tips(page), [], 'pointercancel應取消長按計時')
        })

    })

})
