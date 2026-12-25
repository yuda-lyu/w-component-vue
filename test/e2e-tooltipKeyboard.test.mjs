import assert from 'assert'
import path from 'path'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-tooltipKeyboard: WTooltip與WPopup觸發層之tabindex選項、鍵盤開啟彈窗、鍵盤焦點顯示提示窗、Esc關閉與焦點輪廓之真瀏覽器測試
//  測試頁(test/tools/e2e-entry-tooltipTrigger.mjs)以真src打包組件與內部組件; 操作一律真鍵盤(Tab、Enter、空白鍵、Esc)與真滑鼠, 每個案例一個全新瀏覽器
//  斷言依規格: 1) triggerTabindex預設0、給null不帶tabindex、其他整數照用、非整數退回0, WPopup轉傳; 內部組件之Tab停駐點不重複(WButtonCircle、WButtonChip、WShellEllipse、WTextSuggest之suggest模式),
//  2) 彈窗於觸發層本身取得焦點時按Enter或空白鍵開啟(空白鍵不捲動頁面), 觸發層內按鈕按Enter只開啟一次, 3) 提示窗於鍵盤聚焦顯示、Tab離開隱藏、Esc關閉,
//  4) Esc關閉彈窗且焦點在彈窗內時交回觸發層, 5) 鍵盤聚焦顯示輪廓(套件焦點色)而滑鼠點擊取得焦點不顯示輪廓, 6) WTextSelect與WPopupEditText以鍵盤開啟、Esc關閉,
//  7) editable為false時觸發層不帶tabindex(不佔Tab停駐點; 提示窗、彈窗與內部組件皆然, 無提示文字之WShellEllipse圖示改由其容器為停駐點), 轉為false時收回顯示中之提示窗與彈窗(含v-model同步), 轉回true恢復停駐點且不自動顯示
//  8) outlineColorFocus決定觸發層與彈窗內容容器之輪廓顏色, 未給或等於預設時DOM不變, 巢狀而未給者仍為預設
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(修前副本、變異副本), 預設工作區之src, 不改動工作區


let NAME = 'e2e-tooltipKeyboard'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null

//套件焦點色(blue darken-1, #1e88e5)之計算後輪廓(含外移1px)
let FOCUS_OUTLINE = { style: 'solid', width: '2px', color: 'rgb(30, 136, 229)', offset: '1px' }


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

    let FIRST = { tip: '#trg', link: '#lnk', popup: '#trg', popupBtn: '#inner-btn', tabindex: '#box-tip-default', inner: '#box-buttonCircle', select: '#box-select', editText: '#box-edit', tipModel: '#trg', popupModel: '#trg', tabindexOff: '#box-tip-on', innerOff: '#box-circleNoTip', outline: '#box-nest' }

    //openCase, 開頁並掛載情境, 等受測元素出現
    let openCase = async (cfg) => {
        let { page, logs } = await openPage(browser, bundle, { viewport: { width: 800, height: 700 } })
        await page.evaluate((c) => window.mountCase(c), cfg)
        await page.locator(FIRST[cfg.cmp]).first().waitFor({ state: 'visible', timeout: 10000 })
        return { page, logs }
    }

    //tab, 自#before起按n次Tab
    let tabFromStart = async (page, n = 1) => {
        await page.locator('#before').focus()
        for (let i = 0; i < n; i++) {
            await page.keyboard.press('Tab')
        }
    }

    //onTrigger, 焦點是否在#trg之觸發層(提示窗與彈窗根元素之第一個子元素)
    let onTrigger = async (page) => {
        return await page.evaluate(() => document.activeElement === document.querySelector('#trg').parentElement)
    }

    let tips = async (page) => {
        return await page.evaluate(() => window.visibleTips())
    }

    let triggerOutline = async (page) => {
        return await page.evaluate(() => {
            let st = getComputedStyle(document.querySelector('#trg').parentElement)
            return { style: st.outlineStyle, width: st.outlineWidth, color: st.outlineColor, offset: st.outlineOffset }
        })
    }

    describe('tabindex選項(triggerTabindex)', function() {

        it('提示窗: 預設0、null不帶tabindex、整數照用、非整數退回0', async function() {
            let { page } = await openCase({ cmp: 'tabindex' })
            let get = async (box) => await page.evaluate((s) => window.triggerAttr(s), box)
            assert.strictEqual(await get('#box-tip-default'), '0', '預設0')
            assert.strictEqual(await get('#box-tip-null'), null, 'null不帶tabindex')
            assert.strictEqual(await get('#box-tip-minus1'), '-1', '-1照用')
            assert.strictEqual(await get('#box-tip-3'), '3', '3照用')
            assert.strictEqual(await get('#box-tip-bad'), '0', '非整數退回0')
        })

        it('彈窗(WPopup轉傳): 預設0、null不帶tabindex、整數照用', async function() {
            let { page } = await openCase({ cmp: 'tabindex' })
            let get = async (box) => await page.evaluate((s) => window.triggerAttr(s), box)
            assert.strictEqual(await get('#box-pop-default'), '0')
            assert.strictEqual(await get('#box-pop-null'), null)
            assert.strictEqual(await get('#box-pop-minus1'), '-1')
            assert.strictEqual(await get('#box-pop-2'), '2')
        })

        it('Tab可達性: 0與正整數可由Tab到達, -1只能程式聚焦, null不可聚焦', async function() {
            let { page } = await openCase({ cmp: 'tabindex' })
            let ti = async (box) => await page.evaluate((s) => window.triggerLayer(s).tabIndex, box)
            assert.strictEqual(await ti('#box-tip-default'), 0)
            assert.strictEqual(await ti('#box-tip-null'), -1, '無tabindex之div其tabIndex為-1且不可聚焦')
            assert.strictEqual(await ti('#box-tip-minus1'), -1)
            assert.strictEqual(await page.evaluate(() => {
                let t = window.triggerLayer('#box-tip-minus1')
                t.focus()
                return document.activeElement === t
            }), true, '-1可程式聚焦')
            assert.strictEqual(await page.evaluate(() => {
                let t = window.triggerLayer('#box-tip-null')
                t.focus()
                return document.activeElement === t
            }), false, 'null不可聚焦')
        })

    })

    describe('內部組件之Tab停駐點(避免同一控制項兩個停駐點)', function() {

        it('各組件可由Tab到達之元素: WButtonCircle 1、WButtonChip 1(可點層)、WShellEllipse 2(兩圖示各1)、WTextSelect 1、WTextSuggest 1、WPopupEditText 1、WColorSelect 1、WProgressCircle 1', async function() {
            let { page } = await openCase({ cmp: 'inner' })
            let stops = async (box) => await page.evaluate((s) => window.stops(s), box)
            assert.deepStrictEqual(await stops('#box-buttonCircle'), ['div[tabindex=0]'], '按鈕本身為停駐點, 提示窗觸發層不帶tabindex')
            assert.deepStrictEqual(await stops('#box-buttonChip'), ['div[tabindex=0]'], '按鈕本身為停駐點(此情境無關閉鈕), 提示窗觸發層不帶tabindex')
            assert.deepStrictEqual(await stops('#box-shellEllipse'), ['div[tabindex=0]', 'div[tabindex=0]'], '兩個圖示各一個停駐點(提示窗觸發層), 外包層不再重複')
            assert.deepStrictEqual(await stops('#box-textSelect'), ['div[tabindex=0]'], 'select模式以觸發層為停駐點')
            assert.deepStrictEqual(await stops('#box-textSuggest'), ['input[tabindex=null]'], 'suggest模式以輸入框為停駐點, 觸發層不帶tabindex')
            assert.deepStrictEqual(await stops('#box-popupEditText'), ['div[tabindex=0]'], '觸發層為停駐點')
            assert.deepStrictEqual(await stops('#box-colorSelect'), ['div[tabindex=0]'], '觸發層為停駐點')
            assert.deepStrictEqual(await stops('#box-progressCircle'), ['div[tabindex=0]'], '觸發層為停駐點')
        })

        it('真鍵盤Tab: 自#before起連按Tab, 各組件依停駐點數各佔一次(WButtonCircle 1、WButtonChip 1、WShellEllipse 2、WTextSelect 1)', async function() {
            let { page } = await openCase({ cmp: 'inner' })
            //記錄各次落點所屬之容器
            let seq = []
            await page.locator('#before').focus()
            for (let i = 0; i < 5; i++) {
                await page.keyboard.press('Tab')
                seq.push(await page.evaluate(() => {
                    let a = document.activeElement
                    let box = a.closest('[id^="box-"]')
                    return box ? box.id : a.id
                }))
            }
            assert.deepStrictEqual(seq, ['box-buttonCircle', 'box-buttonChip', 'box-shellEllipse', 'box-shellEllipse', 'box-textSelect'])
        })

    })

    describe('鍵盤開啟彈窗(觸發層本身取得焦點時按Enter或空白鍵)', function() {

        it('Tab聚焦觸發層後按Enter開啟一次, Esc關閉, 焦點仍在觸發層', async function() {
            let { page } = await openCase({ cmp: 'popup' })
            await tabFromStart(page)
            assert.strictEqual(await onTrigger(page), true, 'Tab聚焦觸發層')
            await page.keyboard.press('Enter')
            await page.locator('#in-btn').waitFor({ state: 'visible', timeout: 5000 })
            assert.strictEqual(await page.evaluate(() => window.vm.shows), 1, '開啟一次')
            await page.keyboard.press('Escape')
            await page.locator('#in-btn').waitFor({ state: 'hidden', timeout: 5000 })
            assert.strictEqual(await page.evaluate(() => window.vm.hides), 1, '關閉一次')
            assert.strictEqual(await onTrigger(page), true, '焦點仍在觸發層')
        })

        it('空白鍵開啟, 且不捲動頁面', async function() {
            let { page } = await openCase({ cmp: 'popup' })
            await tabFromStart(page)
            await page.keyboard.press('Space')
            await page.locator('#in-btn').waitFor({ state: 'visible', timeout: 5000 })
            assert.strictEqual(await page.evaluate(() => window.vm.shows), 1)
            assert.strictEqual(await page.evaluate(() => window.scrollY), 0, '空白鍵預設為捲動頁面, 已阻止')
        })

        it('觸發層內為按鈕: 按鈕上按Enter與空白鍵各僅開啟一次(經click冒泡, 不重複)', async function() {
            let { page } = await openCase({ cmp: 'popupBtn' })
            await page.locator('#inner-btn').focus()
            await page.keyboard.press('Enter')
            await page.getByText('panel').waitFor({ state: 'visible', timeout: 5000 })
            assert.strictEqual(await page.evaluate(() => window.vm.shows), 1, 'Enter開啟一次')
            assert.strictEqual(await page.evaluate(() => window.scrollY), 0)
            await page.keyboard.press('Escape')
            await page.getByText('panel').waitFor({ state: 'hidden', timeout: 5000 })
            await page.keyboard.press('Space')
            await page.getByText('panel').waitFor({ state: 'visible', timeout: 5000 })
            assert.strictEqual(await page.evaluate(() => window.vm.shows), 2, '空白鍵再開啟一次')
        })

        it('焦點在彈窗內容內按Esc: 關閉並將焦點交回觸發層', async function() {
            let { page } = await openCase({ cmp: 'popup' })
            await tabFromStart(page)
            await page.keyboard.press('Enter')
            await page.locator('#in-input').waitFor({ state: 'visible', timeout: 5000 })
            await page.locator('#in-input').focus()
            await page.keyboard.press('Escape')
            await page.locator('#in-btn').waitFor({ state: 'hidden', timeout: 5000 })
            assert.strictEqual(await onTrigger(page), true, '焦點交回觸發層')
        })

        it('滑鼠點擊開啟與點擊外部關閉不變', async function() {
            let { page } = await openCase({ cmp: 'popup' })
            await page.locator('#trg').click()
            await page.locator('#in-btn').waitFor({ state: 'visible', timeout: 5000 })
            await page.mouse.click(600, 500)
            await page.locator('#in-btn').waitFor({ state: 'hidden', timeout: 5000 })
            assert.strictEqual(await page.evaluate(() => [window.vm.shows, window.vm.hides]).then((a) => a.join(',')), '1,1')
        })

    })

    describe('鍵盤焦點顯示提示窗與焦點輪廓', function() {

        it('Tab聚焦顯示提示窗與輪廓(套件焦點色), Tab離開隱藏', async function() {
            let { page } = await openCase({ cmp: 'tip' })
            assert.strictEqual((await triggerOutline(page)).style, 'none', '未聚焦無輪廓')
            await tabFromStart(page)
            assert.strictEqual(await onTrigger(page), true)
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'visible', timeout: 5000 })
            assert.deepStrictEqual(await triggerOutline(page), FOCUS_OUTLINE, '鍵盤聚焦顯示輪廓')
            await page.keyboard.press('Tab')
            assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'after')
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'hidden', timeout: 5000 })
            assert.strictEqual((await triggerOutline(page)).style, 'none', '離開後無輪廓')
        })

        it('Esc關閉提示窗, 焦點與輪廓仍在', async function() {
            let { page } = await openCase({ cmp: 'tip' })
            await tabFromStart(page)
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'visible', timeout: 5000 })
            await page.keyboard.press('Escape')
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'hidden', timeout: 5000 })
            assert.strictEqual(await onTrigger(page), true, '焦點不移動')
            assert.deepStrictEqual(await triggerOutline(page), FOCUS_OUTLINE)
            await page.waitForTimeout(600)
            assert.deepStrictEqual(await tips(page), [], 'Esc後同一焦點期間不再顯示')
        })

        it('滑鼠點擊取得焦點: 無輪廓, 游標移出後提示窗隨即隱藏(不因焦點仍在而殘留)', async function() {
            let { page } = await openCase({ cmp: 'tip' })
            await page.locator('#trg').click()
            assert.strictEqual(await onTrigger(page), true, '點擊後觸發層取得焦點')
            assert.strictEqual((await triggerOutline(page)).style, 'none', '滑鼠點擊取得焦點不顯示輪廓')
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'visible', timeout: 5000 })
            await page.mouse.move(600, 500, { steps: 4 })
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'hidden', timeout: 5000 })
            assert.strictEqual(await onTrigger(page), true, '焦點仍在')
            assert.strictEqual((await triggerOutline(page)).style, 'none')
        })

        it('triggerTabindex為null: 觸發層不可聚焦, 不顯示輪廓, 滑鼠移入移出照舊', async function() {
            let { page } = await openCase({ cmp: 'tip', triggerTabindex: null })
            await tabFromStart(page)
            assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'after', '無停駐點')
            let b = await page.locator('#trg').boundingBox()
            await page.mouse.move(b.x - 100, b.y + 100)
            await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 })
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'visible', timeout: 5000 })
            await page.mouse.move(600, 500, { steps: 4 })
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'hidden', timeout: 5000 })
        })

        it('彈窗觸發層鍵盤聚焦顯示輪廓, 滑鼠點擊開啟不顯示輪廓', async function() {
            let { page } = await openCase({ cmp: 'popup' })
            await tabFromStart(page)
            assert.deepStrictEqual(await triggerOutline(page), FOCUS_OUTLINE, '鍵盤聚焦')
            await page.close()
            let o2 = await openCase({ cmp: 'popup' })
            await o2.page.locator('#trg').click()
            assert.strictEqual((await triggerOutline(o2.page)).style, 'none', '滑鼠點擊')
        })

    })

    describe('焦點輪廓顏色(outlineColorFocus)', function() {

        //layer, 觸發層之HTML(去除scoped樣式之data-v)與計算後輪廓
        let layer = async (page, id) => {
            return await page.evaluate((s) => {
                let e = window.triggerLayer(s)
                let st = getComputedStyle(e)
                return {
                    html: e.outerHTML.replace(/ data-v-[0-9a-f]+(="")?/g, ''),
                    outline: { style: st.outlineStyle, width: st.outlineWidth, color: st.outlineColor, offset: st.outlineOffset },
                }
            }, `#box-${id}`)
        }

        //focusLayer, 以真鍵盤Tab移至指定觸發層
        let focusLayer = async (page, id) => {
            for (let i = 0; i < 30; i++) {
                if (await page.evaluate((s) => document.activeElement === window.triggerLayer(s), `#box-${id}`)) {
                    return
                }
                await page.keyboard.press('Tab')
            }
            throw new Error(`${id} not focused`)
        }

        //contentBox, 承接焦點之彈窗內容容器之輪廓
        let contentBox = async (page, id) => {
            await page.waitForFunction((s) => document.activeElement.classList.contains('WPopupContentFocus') && document.activeElement.contains(document.querySelector(s)), `#content-${id}`, { timeout: 5000 })
            return await page.evaluate(() => {
                let st = getComputedStyle(document.activeElement)
                return { style: st.outlineStyle, width: st.outlineWidth, color: st.outlineColor, offset: st.outlineOffset }
            })
        }

        //panelStyle, 彈窗本體(.WPopperFix)之行內樣式; 未顯示時內容不在DOM內, 故由元件實例取得
        let panelStyle = async (page, id) => await page.evaluate((s) => {
            let vm = window.triggerLayer(s).parentElement.__vue__
            vm = vm.$refs.wtt || vm //WPopup之內層為WTooltip
            return vm.$refs.divContent.getAttribute('style')
        }, `#box-${id}`)

        for (let comp of ['WTooltip', 'WPopup']) {
            it(`${comp}: 未給、null、空字串與等於預設色(含大寫與顏色名稱)者, 觸發層與彈窗本體之DOM皆不變, 輪廓為預設色`, async function() {
                let { page } = await openCase({
                    cmp: 'outline',
                    outlines: [
                        { id: 'none', comp, props: {} },
                        { id: 'same', comp, props: { outlineColorFocus: '#1e88e5' } },
                        { id: 'upper', comp, props: { outlineColorFocus: ' #1E88E5 ' } },
                        { id: 'name', comp, props: { outlineColorFocus: 'blue darken-1' } },
                        { id: 'null', comp, props: { outlineColorFocus: null } },
                        { id: 'empty', comp, props: { outlineColorFocus: '' } },
                    ],
                })
                await page.locator('#before').focus()
                for (let id of ['none', 'same', 'upper', 'name', 'null', 'empty']) {
                    assert.strictEqual((await layer(page, id)).html, '<div tabindex="0" class="WTooltipTrigger"><span>a</span></div>', id)
                    assert.match(await panelStyle(page, id), /^z-index: \d+; display: none;$/, id)
                    await focusLayer(page, id)
                    assert.deepStrictEqual((await layer(page, id)).outline, FOCUS_OUTLINE, id)
                }
            })
        }

        it('給色(色碼與顏色名稱): 只改輪廓顏色, 各實例互不影響, 滑鼠點擊仍無輪廓', async function() {
            let { page } = await openCase({
                cmp: 'outline',
                outlines: [
                    { id: 'tipHex', comp: 'WTooltip', props: { outlineColorFocus: '#ff6600' } },
                    { id: 'tipName', comp: 'WTooltip', props: { outlineColorFocus: 'blue darken-2' } },
                    { id: 'tipNone', comp: 'WTooltip', props: {} },
                    { id: 'popName', comp: 'WPopup', props: { outlineColorFocus: 'green lighten-1' } },
                ],
            })
            await page.locator('#before').focus()
            let want = { tipHex: 'rgb(255, 102, 0)', tipName: 'rgb(25, 118, 210)', tipNone: 'rgb(30, 136, 229)', popName: 'rgb(102, 187, 106)' }
            for (let id of Object.keys(want)) {
                await focusLayer(page, id)
                assert.deepStrictEqual((await layer(page, id)).outline, { ...FOCUS_OUTLINE, color: want[id] }, id)
            }
            await page.locator('#box-tipHex span').click()
            assert.strictEqual(await page.evaluate(() => document.activeElement === window.triggerLayer('#box-tipHex')), true)
            assert.strictEqual((await layer(page, 'tipHex')).outline.style, 'none')
        })

        it('彈窗內容容器承接焦點時同色; 未給者為預設色', async function() {
            let { page } = await openCase({
                cmp: 'outline',
                outlines: [
                    { id: 'popHex', comp: 'WPopup', props: { outlineColorFocus: '#ff6600' } },
                    { id: 'popNone', comp: 'WPopup', props: {} },
                ],
            })
            await page.locator('#before').focus()
            await focusLayer(page, 'popHex')
            await page.keyboard.press('Enter')
            assert.deepStrictEqual(await contentBox(page, 'popHex'), { ...FOCUS_OUTLINE, color: 'rgb(255, 102, 0)' })
            await page.keyboard.press('Escape')
            await focusLayer(page, 'popNone')
            await page.keyboard.press('Enter')
            assert.deepStrictEqual(await contentBox(page, 'popNone'), FOCUS_OUTLINE)
        })

        it('巢狀: 給色者之觸發區內與彈窗內容內之未給者仍為預設色', async function() {
            let { page } = await openCase({ cmp: 'outline' })
            await page.locator('#before').focus()
            await focusLayer(page, 'nest')
            assert.deepStrictEqual((await layer(page, 'nest')).outline, { ...FOCUS_OUTLINE, color: 'rgb(255, 102, 0)' })
            await focusLayer(page, 'nestIn')
            assert.deepStrictEqual((await layer(page, 'nestIn')).outline, FOCUS_OUTLINE)
            await focusLayer(page, 'nestPop')
            await page.keyboard.press('Enter')
            await page.waitForFunction(() => document.activeElement === window.triggerLayer('#box-nestPopIn'), null, { timeout: 5000 })
            assert.deepStrictEqual((await layer(page, 'nestPopIn')).outline, FOCUS_OUTLINE)
            await page.keyboard.press('Enter')
            assert.deepStrictEqual(await contentBox(page, 'nestPopIn'), FOCUS_OUTLINE)
        })

        it('執行中變更: 有效改null、空字串、數字、物件皆回預設色且class復原, 再改回即生效; 無效顏色字串不致使輪廓消失', async function() {
            let { page } = await openCase({ cmp: 'outline', outlines: [{ id: 'run', comp: 'WPopup', props: { outlineColorFocus: '#ff6600' } }] })
            let set = async (v) => await page.evaluate(async (c) => {
                window.vm.outlines = [{ ...window.vm.outlines[0], props: { outlineColorFocus: c } }]
                await window.vm.$nextTick()
            }, v)
            let orange = { ...FOCUS_OUTLINE, color: 'rgb(255, 102, 0)' }
            await page.locator('#before').focus()
            await focusLayer(page, 'run')
            assert.deepStrictEqual((await layer(page, 'run')).outline, orange)
            for (let v of [null, '', 123, { a: 1 }]) {
                await set(v)
                let r = await layer(page, 'run')
                assert.deepStrictEqual(r.outline, FOCUS_OUTLINE, JSON.stringify(v))
                assert.match(r.html, /class="WTooltipTrigger"/, JSON.stringify(v))
                assert.doesNotMatch(await panelStyle(page, 'run'), /--/, JSON.stringify(v))
                await set('#ff6600')
                assert.deepStrictEqual((await layer(page, 'run')).outline, orange)
            }
            await set('no-such-color')
            let o = (await layer(page, 'run')).outline
            assert.deepStrictEqual([o.style, o.width, o.offset], ['solid', '2px', '1px'])
        })

    })

    describe('內部組件以鍵盤操作', function() {

        it('WTextSelect: Tab聚焦觸發層, Enter開啟選單, Esc關閉(焦點交回觸發層); 空白鍵亦可開啟', async function() {
            let { page } = await openCase({ cmp: 'select' })
            await tabFromStart(page)
            assert.strictEqual(await page.evaluate(() => !!document.activeElement.closest('#box-select')), true)
            await page.keyboard.press('Enter')
            await page.locator('.WPopperFix', { hasText: 'gamma' }).waitFor({ state: 'visible', timeout: 5000 })
            await page.keyboard.press('Escape')
            await page.locator('.WPopperFix', { hasText: 'gamma' }).waitFor({ state: 'hidden', timeout: 5000 })
            assert.strictEqual(await page.evaluate(() => !!document.activeElement.closest('#box-select')), true, '焦點仍在WTextSelect')
            await page.keyboard.press('Space')
            await page.locator('.WPopperFix', { hasText: 'gamma' }).waitFor({ state: 'visible', timeout: 5000 })
            assert.strictEqual(await page.evaluate(() => window.scrollY), 0)
        })

        it('WPopupEditText: Tab聚焦觸發層, Enter開啟編輯窗, Esc關閉', async function() {
            let { page } = await openCase({ cmp: 'editText' })
            await tabFromStart(page)
            assert.strictEqual(await page.evaluate(() => !!document.activeElement.closest('#box-edit')), true)
            await page.keyboard.press('Enter')
            await page.locator('.WPopperFix input').first().waitFor({ state: 'visible', timeout: 5000 })
            await page.keyboard.press('Escape')
            await page.locator('.WPopperFix input').first().waitFor({ state: 'hidden', timeout: 5000 })
        })

    })

    describe('editable為false時觸發層不佔Tab停駐點(提示窗與彈窗), 轉為false時收回顯示中者', function() {

        //規格(第2輪): useTriggerTabindex於editable為false時不帶tabindex(提示窗、彈窗皆然, 不論triggerTabindex), 為true時照現行規則;
        //  焦點停在觸發層時editable由true轉false: 不得留下顯示中之提示窗或彈窗(發出hide與input(false)), 轉true時恢復停點且不自動顯示

        let setEditable = async (page, b) => {
            await page.evaluate((v) => {
                window.vm.editable = v
            }, b)
        }

        //waitTabindex, 等觸發層(#trg之父層)之tabindex屬性成為指定值(null為無屬性)
        let waitTabindex = async (page, expected) => {
            await page.waitForFunction((e) => document.querySelector('#trg').parentElement.getAttribute('tabindex') === e, expected, { timeout: 5000 })
        }

        let waitNoTips = async (page) => {
            await page.waitForFunction(() => window.visibleTips().length === 0, null, { timeout: 5000 })
        }

        let counts = async (page) => {
            return await page.evaluate(() => ({ shows: window.vm.shows, hides: window.vm.hides }))
        }

        let activeId = async (page) => {
            return await page.evaluate(() => document.activeElement.id)
        }

        it('tabindex屬性: editable為false一律不帶(預設、整數、-1、null皆然), 不可聚焦; 為true者照現行規則', async function() {
            let { page } = await openCase({ cmp: 'tabindexOff' })
            let get = async (box) => await page.evaluate((s) => window.triggerAttr(s), box)
            assert.strictEqual(await get('#box-tip-on'), '0', 'editable為true: 提示窗預設0')
            assert.strictEqual(await get('#box-pop-on'), '0', 'editable為true: 彈窗預設0')
            for (let box of ['#box-tip-off', '#box-tip-off-3', '#box-tip-off-minus1', '#box-tip-off-null', '#box-pop-off', '#box-pop-off-2', '#box-pop-off-null']) {
                assert.strictEqual(await get(box), null, `${box}: editable為false不帶tabindex`)
                assert.strictEqual(await page.evaluate((s) => {
                    let t = window.triggerLayer(s)
                    t.focus()
                    return document.activeElement === t
                }, box), false, `${box}: 不可聚焦`)
            }
        })

        for (let cmp of ['tip', 'popup']) {

            it(`${cmp === 'tip' ? '提示窗' : '彈窗'}之Tab序: editable為false時自#before按Tab直接到#after, 轉true恢復停駐於觸發層, 再轉false又跳過`, async function() {
                let { page } = await openCase({ cmp, editable: false })
                assert.strictEqual(await page.evaluate(() => document.querySelector('#trg').parentElement.getAttribute('tabindex')), null, '起始無tabindex')
                await tabFromStart(page)
                assert.strictEqual(await activeId(page), 'after', '起始為false: 跳過觸發層')
                await setEditable(page, true)
                await waitTabindex(page, '0')
                await tabFromStart(page)
                assert.strictEqual(await onTrigger(page), true, '轉true: 停駐於觸發層')
                await setEditable(page, false)
                await waitTabindex(page, null)
                await tabFromStart(page)
                assert.strictEqual(await activeId(page), 'after', '再轉false: 又跳過')
            })

        }

        it('提示窗: 焦點停在觸發層(已鍵盤顯示)時轉false即收回且不殘留, 轉true恢復停點、不自動顯示, 重新聚焦才顯示, 滑鼠移入移出照常', async function() {
            let { page } = await openCase({ cmp: 'tip' })
            await tabFromStart(page)
            assert.strictEqual(await onTrigger(page), true)
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'visible', timeout: 5000 })
            assert.deepStrictEqual(await counts(page), { shows: 1, hides: 0 })
            await setEditable(page, false)
            await waitNoTips(page)
            await waitTabindex(page, null)
            await page.waitForTimeout(600)
            assert.deepStrictEqual(await tips(page), [], '轉false後不殘留')
            assert.deepStrictEqual(await counts(page), { shows: 1, hides: 1 }, '收回發出一次hide')
            await setEditable(page, true)
            await waitTabindex(page, '0')
            await page.waitForTimeout(600)
            assert.deepStrictEqual(await tips(page), [], '轉true不自動顯示')
            //滑鼠移入移出: 鍵盤焦點狀態已隨之清除, 游標離開即隱藏(不因殘留之焦點狀態而停留)
            let b = await page.locator('#trg').boundingBox()
            await page.mouse.move(b.x - 100, b.y + 100)
            await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 })
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'visible', timeout: 5000 })
            await page.mouse.move(600, 500, { steps: 4 })
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'hidden', timeout: 5000 })
            //重新聚焦才顯示
            await tabFromStart(page)
            assert.strictEqual(await onTrigger(page), true, '恢復停點')
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'visible', timeout: 5000 })
        })

        it('提示窗: 鍵盤顯示後按Esc(抑制再顯示)再轉false與true, 重新聚焦仍顯示(Esc之抑制不殘留至下一次聚焦)', async function() {
            let { page } = await openCase({ cmp: 'tip' })
            await tabFromStart(page)
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'visible', timeout: 5000 })
            await page.keyboard.press('Escape')
            await waitNoTips(page)
            await setEditable(page, false)
            await waitTabindex(page, null)
            await setEditable(page, true)
            await waitTabindex(page, '0')
            await tabFromStart(page)
            assert.strictEqual(await onTrigger(page), true)
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'visible', timeout: 5000 })
        })

        it('提示窗: 游標停在觸發層(已顯示)時轉false即收回, 轉true不自動顯示, 游標移出再移入才顯示', async function() {
            let { page } = await openCase({ cmp: 'tip' })
            let b = await page.locator('#trg').boundingBox()
            await page.mouse.move(b.x - 100, b.y + 100)
            await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 })
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'visible', timeout: 5000 })
            await setEditable(page, false)
            await waitNoTips(page)
            assert.deepStrictEqual(await counts(page), { shows: 1, hides: 1 })
            await setEditable(page, true)
            await page.waitForTimeout(600)
            assert.deepStrictEqual(await tips(page), [], '轉true時游標仍在觸發層內: 不自動顯示')
            await page.mouse.move(600, 500, { steps: 4 })
            await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 })
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'visible', timeout: 5000 })
        })

        it('彈窗: 焦點停在觸發層(已鍵盤開啟)時轉false即收回且不殘留, 轉true恢復停點, 重新聚焦按Enter可再開啟', async function() {
            let { page } = await openCase({ cmp: 'popup' })
            await tabFromStart(page)
            await page.keyboard.press('Enter')
            await page.locator('#in-btn').waitFor({ state: 'visible', timeout: 5000 })
            assert.deepStrictEqual(await counts(page), { shows: 1, hides: 0 })
            await setEditable(page, false)
            await page.locator('#in-btn').waitFor({ state: 'hidden', timeout: 5000 })
            await waitTabindex(page, null)
            await page.waitForTimeout(600)
            assert.strictEqual(await page.locator('#in-btn').isVisible(), false, '轉false後不殘留')
            assert.deepStrictEqual(await counts(page), { shows: 1, hides: 1 }, '收回發出一次hide')
            await setEditable(page, true)
            await waitTabindex(page, '0')
            await page.waitForTimeout(600)
            assert.strictEqual(await page.locator('#in-btn').isVisible(), false, '轉true不自動開啟')
            await tabFromStart(page)
            assert.strictEqual(await onTrigger(page), true, '恢復停點')
            await page.keyboard.press('Enter')
            await page.locator('#in-btn').waitFor({ state: 'visible', timeout: 5000 })
            assert.deepStrictEqual(await counts(page), { shows: 2, hides: 1 })
        })

        it('彈窗(滑鼠點擊開啟): 轉false即收回, 點擊外部之關閉與Esc不再有可收回者, 轉true後滑鼠點擊可再開啟', async function() {
            let { page } = await openCase({ cmp: 'popup' })
            await page.locator('#trg').click()
            await page.locator('#in-btn').waitFor({ state: 'visible', timeout: 5000 })
            await setEditable(page, false)
            await page.locator('#in-btn').waitFor({ state: 'hidden', timeout: 5000 })
            await page.mouse.click(600, 500)
            await page.keyboard.press('Escape')
            await page.waitForTimeout(300)
            assert.deepStrictEqual(await counts(page), { shows: 1, hides: 1 }, '之後不再有hide')
            await page.locator('#trg').click({ force: true })
            await page.waitForTimeout(300)
            assert.strictEqual(await page.locator('#in-btn').isVisible(), false, 'editable為false時點擊不開啟')
            await setEditable(page, true)
            await waitTabindex(page, '0')
            await page.locator('#trg').click()
            await page.locator('#in-btn').waitFor({ state: 'visible', timeout: 5000 })
            assert.deepStrictEqual(await counts(page), { shows: 2, hides: 1 })
        })

        it('非isolated(v-model)提示窗: 轉false收回時外部值同步為false, 轉true後重新聚焦可再顯示', async function() {
            let { page } = await openCase({ cmp: 'tipModel' })
            let model = async () => await page.locator('#model-state').innerText()
            await tabFromStart(page)
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'visible', timeout: 5000 })
            assert.strictEqual(await model(), 'true', '外部值隨顯示為true')
            await setEditable(page, false)
            await waitNoTips(page)
            await page.waitForFunction(() => document.querySelector('#model-state').innerText === 'false', null, { timeout: 5000 })
            await setEditable(page, true)
            await waitTabindex(page, '0')
            await tabFromStart(page)
            assert.strictEqual(await onTrigger(page), true)
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'visible', timeout: 5000 })
            assert.strictEqual(await model(), 'true', '再顯示時外部值為true')
        })

        it('非isolated(v-model)彈窗: 轉false收回時外部值同步為false, 轉true後可再鍵盤開啟', async function() {
            let { page } = await openCase({ cmp: 'popupModel' })
            let model = async () => await page.locator('#model-state').innerText()
            await tabFromStart(page)
            await page.keyboard.press('Enter')
            await page.getByText('panel').waitFor({ state: 'visible', timeout: 5000 })
            assert.strictEqual(await model(), 'true')
            await setEditable(page, false)
            await page.getByText('panel').waitFor({ state: 'hidden', timeout: 5000 })
            await page.waitForFunction(() => document.querySelector('#model-state').innerText === 'false', null, { timeout: 5000 })
            await setEditable(page, true)
            await waitTabindex(page, '0')
            await tabFromStart(page)
            await page.keyboard.press('Enter')
            await page.getByText('panel').waitFor({ state: 'visible', timeout: 5000 })
            assert.strictEqual(await model(), 'true')
        })

        it('editable一直為true: 鍵盤顯示與Tab離開隱藏照舊, 只發出一次show與一次hide(無多餘事件)', async function() {
            let { page } = await openCase({ cmp: 'tip' })
            await tabFromStart(page)
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'visible', timeout: 5000 })
            await page.keyboard.press('Tab')
            await page.locator('.WPopperFix', { hasText: 'Tip text' }).waitFor({ state: 'hidden', timeout: 5000 })
            assert.deepStrictEqual(await counts(page), { shows: 1, hides: 1 })
        })

    })

    describe('內部組件於無提示文字或不可編輯時之Tab停駐點', function() {

        //規格(第2輪): 無提示文字(內部以editable控制提示窗)之組件, 提示窗之觸發層不佔停駐點; 圖示可點之WShellEllipse於無提示文字時仍有停駐點(外包層), 保持鍵盤可操作;
        //  不可編輯之WTextSelect與WColorSelect不佔停駐點

        it('各組件可由Tab到達之元素', async function() {
            let { page } = await openCase({ cmp: 'innerOff' })
            let stops = async (box) => await page.evaluate((s) => window.stopInfo(s), box)
            assert.deepStrictEqual(await stops('#box-circleNoTip'), [{ tag: 'div', tabindex: '0', trigger: false }], 'WButtonCircle無提示文字: 按鈕本身為停駐點(同有提示文字者)')
            assert.deepStrictEqual(await stops('#box-shellNoTip'), [{ tag: 'div', tabindex: '0', trigger: false }, { tag: 'div', tabindex: '0', trigger: false }], 'WShellEllipse圖示皆無提示文字: 兩個圖示各一個停駐點(外包層, 非提示窗觸發層)')
            assert.deepStrictEqual(await stops('#box-shellMixed'), [{ tag: 'div', tabindex: '0', trigger: true }, { tag: 'div', tabindex: '0', trigger: false }], 'WShellEllipse左圖示有提示文字(觸發層為停駐點)、右圖示無(外包層為停駐點), 各一個')
            assert.deepStrictEqual(await stops('#box-progressNoTip'), [], 'WProgressCircle無提示文字: 無停駐點')
            assert.deepStrictEqual(await stops('#box-progressTip'), [{ tag: 'div', tabindex: '0', trigger: true }], 'WProgressCircle有提示文字: 觸發層為停駐點')
            assert.deepStrictEqual(await stops('#box-selectOff'), [], 'WTextSelect不可編輯: 無停駐點')
            assert.deepStrictEqual(await stops('#box-colorOff'), [], 'WColorSelect不可編輯: 無停駐點')
        })

        it('WShellEllipse圖示無提示文字: Tab逐一停駐, Enter觸發各自之click事件(鍵盤可操作不受影響)', async function() {
            let { page } = await openCase({ cmp: 'innerOff' })
            await page.locator('#before').focus()
            await page.keyboard.press('Tab')
            assert.strictEqual(await page.evaluate(() => !!document.activeElement.closest('#box-circleNoTip')), true, '第1停點: WButtonCircle')
            await page.keyboard.press('Tab')
            assert.strictEqual(await page.evaluate(() => !!document.activeElement.closest('#box-shellNoTip')), true, '第2停點: 左圖示')
            await page.keyboard.press('Enter')
            await page.keyboard.press('Tab')
            assert.strictEqual(await page.evaluate(() => !!document.activeElement.closest('#box-shellNoTip')), true, '第3停點: 右圖示')
            await page.keyboard.press('Enter')
            await page.waitForFunction(() => window.vm.shellClicks.length === 2, null, { timeout: 5000 })
            assert.deepStrictEqual(await page.evaluate(() => window.vm.shellClicks), ['left', 'right'])
        })

    })

})
