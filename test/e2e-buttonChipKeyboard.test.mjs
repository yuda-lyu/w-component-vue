import assert from 'assert'
import path from 'path'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-buttonChipKeyboard: WButtonChip之Tab順序、Enter與空白鍵、焦點輪廓與滑鼠行為, 及WGroupTags(以WButtonChip組成)之拖曳排序與移除之真瀏覽器測試
//  測試頁(test/tools/e2e-entry-keyboardFocus.mjs)以真src打包組件; 操作一律真鍵盤、真滑鼠與CDP觸控, 每個案例一個全新瀏覽器
//  斷言依規格: 1) WButtonChip不帶正整數tabindex, 可點層與關閉鈕各一個停駐點且依頁面順序(editable為false者可點層與關閉鈕皆不佔停駐點), 2) 兩者皆可用Enter與空白鍵啟動(空白鍵不捲動頁面, 按住只觸發一次, 帶Ctrl、Alt者不觸發, 停用者不觸發),
//  3) 鍵盤聚焦顯示套件焦點色輪廓而滑鼠點擊不顯示, 4) 滑鼠點擊與關閉、WGroupTags之滑鼠與觸控拖曳排序行為不變
//  5) loading或prog中關閉鈕不觸發click-close(同可點層), slot內控制項之Enter與click不觸發chip之click(停用之套件控制項亦同), 可點層與關閉鈕之Enter帶修飾鍵或組字中(isComposing或keyCode 229)不觸發
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(修前副本、變異副本), 預設工作區之src, 不改動工作區


let NAME = 'e2e-buttonChipKeyboard'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null

//套件焦點色(blue darken-1, #1e88e5)之計算後輪廓(含外移1px)
let FOCUS_OUTLINE = { style: 'solid', width: '2px', color: 'rgb(30, 136, 229)', offset: '1px' }

//WButtonChip可點層與關閉鈕之結構選擇器(同測試頁之window.CHIP), 依DOM結構定位使改前副本亦可執行
let BTN = '.WTooltipTrigger > div[tabindex]'
let CLOSE = '.WTooltipTrigger > div > div > div > div:nth-child(2)'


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
        await page.locator('#after').waitFor({ state: 'attached', timeout: 10000 })
        await page.locator(cmp === 'tags' ? '.WGroupTags-Trans' : BTN).first().waitFor({ state: 'visible', timeout: 10000 })
        return { ctx, page, logs }
    }
    let where = async (page) => await page.evaluate(() => window.where())
    let logOf = async (page) => await page.evaluate(() => window.vm.log.join(','))
    let scrollY = async (page) => await page.evaluate(() => window.scrollY)
    let outline = async (page) => await page.evaluate(() => window.outlineOfFocus())
    let tags = async (page) => await page.evaluate(() => window.tagNames())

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

    //settle, 等點擊事件(經$nextTick送出)與捲動完成
    let settle = async (page) => {
        await page.waitForTimeout(300)
    }

    //clickCenter, 以真滑鼠點元素中心, 供停用與loading遮罩蓋住之元素(locator.click會等遮罩消失)
    let clickCenter = async (page, loc) => {
        let box = await loc.boundingBox()
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    }

    describe('Tab順序', function() {

        it('自頁首(未先聚焦任何元素)依頁面順序停駐: 不先落在chip, 可點層與關閉鈕各一次, 停用chip之可點層與關閉鈕皆不停駐', async function() {
            let { page } = await openCase('chips')
            let seq = []
            for (let i = 0; i < 5; i++) {
                await page.keyboard.press('Tab')
                seq.push(await where(page))
            }
            assert.deepStrictEqual(seq, ['before', 'chip-btn@box-a', 'chip-close@box-a', 'chip-btn@box-b', 'after'])
        })

        it('WButtonChip內沒有任何正整數tabindex, 框層不帶tabindex, 停用chip之可點層與關閉鈕不帶tabindex', async function() {
            let { page } = await openCase('chips')
            let list = await page.evaluate(() => [...document.querySelectorAll('[id^="box-"] [tabindex]')].map((e) => e.getAttribute('tabindex')))
            assert.deepStrictEqual(list, ['0', '0', '0'], 'a可點層與關閉鈕、b可點層')
        })

        it('停用chip以滑鼠點擊可點層與關閉鈕: 不觸發click與click-close(行為不變)', async function() {
            let { page } = await openCase('chips')
            await clickCenter(page, page.locator('#box-c').getByText('Gamma'))
            await clickCenter(page, page.locator(`#box-c ${CLOSE}`))
            await settle(page)
            assert.strictEqual(await logOf(page), '')
        })

        it('停用chip之關閉鈕直接送入空白鍵與Enter不觸發; editable改true即恢復停駐點與啟動', async function() {
            let { page } = await openCase('chips')
            assert.strictEqual(await page.locator(`#box-c ${CLOSE}`).getAttribute('tabindex'), null, '停用之關閉鈕不帶tabindex')
            await page.locator(`#box-c ${CLOSE}`).evaluate((e) => {
                for (let key of [' ', 'Enter']) {
                    for (let type of ['keydown', 'keyup']) {
                        e.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, cancelable: true }))
                    }
                }
            })
            await settle(page)
            assert.strictEqual(await logOf(page), '')
            await page.evaluate(() => {
                window.vm.chipOn = true
            })
            await settle(page)
            await tabTo(page, 'chip-close@box-c')
            await page.keyboard.press('Enter')
            await settle(page)
            assert.strictEqual(await logOf(page), 'c-close')
        })

    })

    describe('Enter與空白鍵', function() {

        for (let [key, label] of [['Enter', 'Enter'], ['Space', '空白鍵']]) {

            it(`可點層按${label}觸發click一次, 不觸發關閉, 不捲動頁面`, async function() {
                let { page } = await openCase('chips')
                await tabTo(page, 'chip-btn@box-a')
                await page.keyboard.press(key)
                await settle(page)
                assert.strictEqual(await logOf(page), 'a-click')
                assert.strictEqual(await scrollY(page), 0)
            })

            it(`關閉鈕按${label}只觸發click-close一次(不連帶click), 不捲動頁面`, async function() {
                let { page } = await openCase('chips')
                await tabTo(page, 'chip-close@box-a')
                await page.keyboard.press(key)
                await settle(page)
                assert.strictEqual(await logOf(page), 'a-close')
                assert.strictEqual(await scrollY(page), 0)
            })

        }

        it('按住空白鍵(重複keydown)只觸發一次且不捲動', async function() {
            let { page } = await openCase('chips')
            await tabTo(page, 'chip-btn@box-b')
            await page.keyboard.down(' ')
            await page.keyboard.down(' ')
            await page.keyboard.down(' ')
            await page.keyboard.up(' ')
            await settle(page)
            assert.strictEqual(await logOf(page), 'b-click')
            assert.strictEqual(await scrollY(page), 0)
        })

        it('帶Ctrl、Alt、Meta之空白鍵不觸發', async function() {
            let { page } = await openCase('chips')
            await tabTo(page, 'chip-btn@box-a')
            await page.keyboard.press('Control+Space')
            await page.keyboard.press('Alt+Space')
            await page.keyboard.press('Meta+Space')
            await settle(page)
            assert.strictEqual(await logOf(page), '')
        })

        it('輸入法組字中之空白鍵不觸發且不阻止預設行為', async function() {
            //真鍵盤無法重現輸入法組字, 故以合成之keydown(isComposing)送至可點層與關閉鈕, 同unit-buildPopperTrigger對WTooltip觸發層之作法
            let { page } = await openCase('chips')
            for (let target of ['chip-btn@box-a', 'chip-close@box-a']) {
                await tabTo(page, target)
                let ok = await page.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true, isComposing: true })))
                assert.strictEqual(ok, true, target)
            }
            await settle(page)
            assert.strictEqual(await logOf(page), '')
        })

        it('slot內輸入框之空白鍵照常輸入, 不觸發chip之click', async function() {
            let { page } = await openCase('chipSlot')
            await page.locator('#slot-input').focus()
            await page.keyboard.type('a b')
            await settle(page)
            assert.strictEqual(await page.locator('#slot-input').inputValue(), 'a b')
            assert.strictEqual(await logOf(page), '')
        })

    })

    describe('焦點輪廓', function() {

        it('鍵盤聚焦即顯示套件焦點色輪廓(可點層與關閉鈕), 無過渡中間值', async function() {
            let { page } = await openCase('chips')
            await tabTo(page, 'chip-btn@box-a')
            assert.deepStrictEqual(await outline(page), FOCUS_OUTLINE, '可點層')
            await page.keyboard.press('Tab')
            assert.strictEqual(await where(page), 'chip-close@box-a')
            assert.deepStrictEqual(await outline(page), FOCUS_OUTLINE, '關閉鈕')
            //關閉鈕位於有色之chip內, 另以白色內環襯托焦點色
            assert.strictEqual(await page.evaluate(() => getComputedStyle(document.activeElement).boxShadow), 'rgb(255, 255, 255) 0px 0px 0px 1px', '關閉鈕白色內環')
        })

        it('關閉鈕之焦點輪廓完整位於可點層內(可點層overflow:hidden不裁切)', async function() {
            let { page } = await openCase('chips')
            let r = await page.evaluate(() => {
                let btn = document.querySelector(`#box-a ${window.CHIP.btn}`).getBoundingClientRect()
                let cls = document.querySelector(`#box-a ${window.CHIP.close}`).getBoundingClientRect()
                //輪廓寬2px與外移1px, 故向外擴3px
                return { btn: [btn.left, btn.top, btn.right, btn.bottom], cls: [cls.left - 3, cls.top - 3, cls.right + 3, cls.bottom + 3] }
            })
            let [bl, bt, br, bb] = r.btn
            let [cl, ct, cr, cb] = r.cls
            assert.ok(cl >= bl && ct >= bt && cr <= br && cb <= bb, JSON.stringify(r))
        })

        it('滑鼠點擊可點層與關閉鈕不顯示輪廓', async function() {
            let { page } = await openCase('chips')
            await page.locator('#box-a').getByText('Alpha').click()
            await settle(page)
            assert.strictEqual((await outline(page)).style, 'none', '可點層')
            await page.locator(`#box-a ${CLOSE}`).click()
            await settle(page)
            assert.strictEqual(await where(page), 'chip-close@box-a')
            assert.strictEqual((await outline(page)).style, 'none', '關閉鈕')
        })

    })

    describe('滑鼠行為不變', function() {

        it('點擊可點層觸發click, 焦點落在可點層; 點擊關閉鈕只觸發click-close', async function() {
            let { page } = await openCase('chips')
            await page.locator('#box-a').getByText('Alpha').click()
            await settle(page)
            assert.strictEqual(await logOf(page), 'a-click')
            assert.strictEqual(await where(page), 'chip-btn@box-a')
            await page.locator(`#box-a ${CLOSE}`).click()
            await settle(page)
            assert.strictEqual(await logOf(page), 'a-click,a-close')
        })

    })

    describe('loading與prog中之關閉鈕', function() {

        for (let [box, name] of [['box-load', 'loading'], ['box-prog', 'prog']]) {

            it(`${name}中: 關閉鈕按Enter、空白鍵與滑鼠點擊皆不觸發click-close, 不捲動頁面`, async function() {
                let { page } = await openCase('chipBusy')
                await tabTo(page, `chip-close@${box}`)
                await page.keyboard.press('Enter')
                await page.keyboard.press('Space')
                await clickCenter(page, page.locator(`#${box} ${CLOSE}`))
                await settle(page)
                assert.strictEqual(await logOf(page), '')
                assert.strictEqual(await scrollY(page), 0)
            })

        }

        it('promiseUnlock等待中關閉鈕以鍵盤與滑鼠皆不觸發, resolve後照常', async function() {
            let { page } = await openCase('chipBusy')
            await page.locator('#box-pm').getByText('Promise').click()
            await settle(page)
            await tabTo(page, 'chip-close@box-pm')
            await page.keyboard.press('Enter')
            await page.keyboard.press('Space')
            await clickCenter(page, page.locator(`#box-pm ${CLOSE}`))
            await settle(page)
            assert.strictEqual(await logOf(page), 'pm-click', '等待中不觸發click-close')
            await page.evaluate(() => window.pm.resolve())
            await settle(page)
            await page.locator(`#box-pm ${CLOSE}`).click()
            await settle(page)
            assert.strictEqual(await logOf(page), 'pm-click,pm-close', '解鎖後照常')
        })

    })

    describe('slot內控制項與可點層之Enter守衛', function() {

        it('點擊slot內按鈕、輸入框、label與tabindex元素不觸發chip之click; 點擊slot內純文字與提示窗內容照常觸發(行為不變)', async function() {
            let { page } = await openCase('chipSlotCtl')
            for (let sel of ['#slot-btn', '#slot-input', '#slot-label', '#slot-custom']) {
                await page.locator(sel).click()
            }
            await settle(page)
            assert.strictEqual(await logOf(page), 'btn', '控制項之click不觸發chip')
            await page.locator('#slot-text').click()
            await settle(page)
            assert.strictEqual(await logOf(page), 'btn,s-click', '純文字照常')
            await page.locator('#slot-tip').click()
            await settle(page)
            assert.strictEqual(await logOf(page), 'btn,s-click,s-click', '提示窗僅為說明, 照常')
        })

        it('slot內控制項按Enter不觸發chip之click(按鈕自身之click照常)', async function() {
            let { page } = await openCase('chipSlotCtl')
            for (let sel of ['#slot-input', '#slot-check', '#slot-custom']) {
                await page.locator(sel).focus()
                await page.keyboard.press('Enter')
            }
            await settle(page)
            assert.strictEqual(await logOf(page), '', '不觸發chip')
            await page.locator('#slot-btn').focus()
            await page.keyboard.press('Enter')
            await settle(page)
            assert.strictEqual(await logOf(page), 'btn', '僅按鈕自身')
        })

        it('可點層與關閉鈕之Enter帶Ctrl、Alt、Meta或組字中(isComposing或keyCode 229)不觸發, 一般Enter照常', async function() {
            let { page } = await openCase('chips')
            for (let [target, out] of [['chip-btn@box-a', 'a-click'], ['chip-close@box-a', 'a-close']]) {
                await tabTo(page, target)
                await page.keyboard.press('Control+Enter')
                await page.keyboard.press('Alt+Enter')
                await page.keyboard.press('Meta+Enter')
                await page.evaluate(() => {
                    for (let init of [{ isComposing: true }, { keyCode: 229 }]) {
                        let ev = new KeyboardEvent('keyup', { key: 'Enter', isComposing: init.isComposing === true, bubbles: true, cancelable: true })
                        Object.defineProperty(ev, 'keyCode', { get: () => init.keyCode || 13 })
                        document.activeElement.dispatchEvent(ev)
                    }
                })
                await settle(page)
                assert.strictEqual(await logOf(page), '', target)
                await page.keyboard.press('Enter')
                await settle(page)
                assert.strictEqual(await logOf(page), out, target)
                await page.evaluate(() => {
                    window.vm.log = []
                })
            }
        })

        it('slot內停用之套件控制項(勾選框、圓鈕、樹之勾選與展開圖示)雖不帶tabindex, 點擊仍不視為點擊chip(行為不變)', async function() {
            let { page } = await openCase('chipSlotOff')
            for (let sel of ['#slot-check .WCheckbox', '#slot-circle .WButtonCircleBtn', '#slot-tc .WTreeIconCheckboxBtn', '#slot-tt .WTreeIconToggleBtn']) {
                await clickCenter(page, page.locator(sel))
            }
            await settle(page)
            assert.strictEqual(await logOf(page), '', '停用控制項之點擊不觸發chip亦不觸發控制項')
            await page.locator('#slot-text').click()
            await settle(page)
            assert.strictEqual(await logOf(page), 's-click', '正對照: 純文字照常觸發chip')
        })

        it('slot內巢狀之可操作WButtonChip與WShellEllipse圖示(含有提示者): 點擊只觸發自身, 不觸發外層chip', async function() {
            let { page } = await openCase('chipNested')
            await clickCenter(page, page.locator('#nest-on .WButtonChipBtn'))
            await settle(page)
            assert.strictEqual(await logOf(page), 'on', '巢狀chip只觸發自身')
            await clickCenter(page, page.locator('#ell-on .WShellEllipseIcon'))
            await settle(page)
            assert.strictEqual(await logOf(page), 'on,ell-on', '有提示文字之圖示只觸發自身')
        })

        it('slot內巢狀之停用或載入中WButtonChip(含關閉鈕位置)與停用WShellEllipse圖示: 點擊不觸發外層chip; 外層之文字、空白處與巢狀ellipse之文字仍觸發', async function() {
            let { page } = await openCase('chipNested')
            for (let sel of ['#nest-off .WButtonChipBtn', '#nest-off .WButtonChipClose', '#nest-busy .WButtonChipBtn', '#ell-off .WShellEllipseIcon']) {
                await clickCenter(page, page.locator(sel))
                await settle(page)
                assert.strictEqual(await logOf(page), '', `${sel}: 停用或載入中者之點擊不觸發任何事件`)
            }
            await page.locator('#slot-text').click()
            await settle(page)
            assert.strictEqual(await logOf(page), 'outer', '外層自身文字照常')
            let box = await page.locator('#box-slot > .WButtonChip .WButtonChipBtn').first().boundingBox()
            await page.mouse.click(box.x + 3, box.y + box.height / 2)
            await settle(page)
            assert.strictEqual(await logOf(page), 'outer,outer', '外層空白處照常')
            await page.locator('#ell-off-text').click()
            await settle(page)
            assert.strictEqual(await logOf(page), 'outer,outer,outer', '巢狀ellipse之文字為chip之內容, 照常')
        })

    })

    describe('WGroupTags(以WButtonChip組成)', function() {

        //dragPoints, 第i與第j個標籤之拖曳起迄點
        let dragPoints = async (page, i, j) => {
            let pt = async (k) => {
                let b = await page.locator('.WGroupTags-Trans').nth(k).boundingBox()
                return { x: b.x + b.width / 3, y: b.y + b.height / 2 }
            }
            return [await pt(i), await pt(j)]
        }

        it('滑鼠拖曳改變順序', async function() {
            let { page } = await openCase('tags')
            assert.strictEqual(await tags(page), 'aa,bb,cc,dd')
            let [a, b] = await dragPoints(page, 0, 2)
            await page.mouse.move(a.x, a.y)
            await page.mouse.down()
            await page.waitForTimeout(100)
            await page.mouse.move(b.x, b.y, { steps: 12 })
            await page.waitForTimeout(200)
            await page.mouse.up()
            await page.waitForFunction(() => window.tagNames() === 'bb,cc,aa,dd', null, { timeout: 5000 })
        })

        it('觸控拖曳改變順序', async function() {
            let { ctx, page } = await openCase('tags', { hasTouch: true })
            let cdp = await ctx.newCDPSession(page)
            let [a, b] = await dragPoints(page, 0, 2)
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] })
            await page.waitForTimeout(100)
            for (let k = 1; k <= 12; k++) {
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a.x + (b.x - a.x) * k / 12, y: a.y + (b.y - a.y) * k / 12 }] })
                await page.waitForTimeout(20)
            }
            await page.waitForTimeout(200)
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
            await page.waitForFunction(() => window.tagNames() === 'bb,cc,aa,dd', null, { timeout: 5000 })
        })

        it('滑鼠點擊關閉鈕移除該標籤', async function() {
            let { page } = await openCase('tags')
            await page.locator('.WGroupTags-Trans').nth(1).locator(CLOSE).click()
            await page.waitForFunction(() => window.tagNames() === 'aa,cc,dd', null, { timeout: 5000 })
        })

        for (let [key, label] of [['Enter', 'Enter'], ['Space', '空白鍵']]) {

            it(`鍵盤Tab至標籤之關閉鈕按${label}移除該標籤`, async function() {
                let { page } = await openCase('tags')
                await page.locator('#before').focus()
                await page.keyboard.press('Tab')
                await page.keyboard.press('Tab')
                assert.ok((await where(page)).startsWith('chip-close'), await where(page))
                await page.keyboard.press(key)
                await page.waitForFunction(() => window.tagNames() === 'bb,cc,dd', null, { timeout: 5000 })
                assert.strictEqual(await scrollY(page), 0)
            })

        }

    })

})
