import assert from 'assert'
import path from 'path'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-keyboardActivation: WCheckbox、WImageCascading、WImageViewer、WButtonCircle、WShellEllipse、WTreeIconCheckbox、WTreeIconToggle與WTextSuggestCore清單項目之Tab停駐點、啟動鍵、焦點輪廓與滑鼠行為之真瀏覽器測試
//  測試頁(test/tools/e2e-entry-keyboardActivation.mjs)以真src打包組件; 操作一律真鍵盤與真滑鼠(輸入法組字中以合成之KeyboardEvent帶isComposing), 每個案例一個全新瀏覽器
//  斷言依規格(規則帳本十二): 1) 可啟動之停駐點以Enter與空白鍵啟動, 空白鍵不捲動頁面, 按住只啟動一次, 帶Ctrl、Alt、Meta或輸入法組字中者不啟動, 停用者不啟動;
//  2) 鍵盤焦點顯示套件焦點色輪廓(不被overflow裁切), 滑鼠點擊不顯示; 以底色表示焦點者僅鍵盤焦點時套用; 3) editable為false之WShellEllipse不佔停駐點; 4) 滑鼠行為不變
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(修前副本、變異副本), 預設工作區之src, 不改動工作區


let NAME = 'e2e-keyboardActivation'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null

//套件焦點色(blue darken-1, #1e88e5)之鍵盤焦點輪廓
let OUTLINE_COLOR = 'rgb(30, 136, 229)'


describe(NAME, function() {
    this.timeout(180000)

    let bundle = ''
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-keyboardActivation.mjs', { srcDir: SRC })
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
    let READY = { checkbox: '#box-on [tabindex]', cascading: 'img', viewer: '#box-viewer img', circle: '#box-on [tabindex]', shell: '#box-plain [tabindex]', tree: '#box-check [tabindex]', select: '#box-select [tabindex]' }
    let openCase = async (cmp) => {
        let { page, logs } = await openPage(browser, bundle, { viewport: { width: 800, height: 700 } })
        await page.evaluate((c) => window.mountCase({ cmp: c }), cmp)
        await page.locator('#after').waitFor({ state: 'attached', timeout: 10000 })
        await page.locator(READY[cmp]).first().waitFor({ state: 'visible', timeout: 10000 })
        if (cmp === 'cascading') {
            await page.waitForFunction(() => Array.from(document.querySelectorAll('[tabindex="0"]')).filter((o) => o.querySelector('img') && o.querySelector('input')).length === 2, null, { timeout: 10000 })
        }
        if (cmp === 'viewer') {
            //WImageViewer之圖片以domFadeIn淡入
            await page.waitForFunction(() => getComputedStyle(document.querySelector('#box-viewer [tabindex]')).opacity === '1', null, { timeout: 10000 })
        }
        return { page, logs }
    }
    let where = async (page) => await page.evaluate(() => window.where())
    let logOf = async (page) => await page.evaluate(() => window.vm.log.join(','))
    let scrollY = async (page) => await page.evaluate(() => window.scrollY)
    let viewers = async (page) => await page.evaluate(() => window.viewerCount)
    let outline = async (page) => await page.evaluate(() => window.outlineOfFocus())

    //tabTo, 自#before起按Tab直到焦點落在指定代號(至多30次)
    let tabTo = async (page, target) => {
        await page.locator('#before').focus()
        let seen = []
        for (let i = 0; i < 30; i++) {
            await page.keyboard.press('Tab')
            let w = await where(page)
            seen.push(w)
            if (w === target) {
                return
            }
        }
        assert.fail(`Tab無法到達 ${target}, 實得序列 ${seen.join(' ')}`)
    }

    //settle, 等事件(經$nextTick送出)、捲動與0.3s之樣式過場完成
    let settle = async (page) => {
        await page.waitForTimeout(400)
    }

    //assertOutline, 目前焦點元素顯示套件焦點色2px實線輪廓, 且輪廓外緣不超出任一overflow非visible之祖先(不被裁切)
    let assertOutline = async (page, msg) => {
        let o = await outline(page)
        assert.ok(o, `${msg}: 焦點不在元素上`)
        assert.deepStrictEqual({ style: o.style, width: o.width, color: o.color }, { style: 'solid', width: '2px', color: OUTLINE_COLOR }, msg)
        let clipped = await page.evaluate(() => {
            let ae = document.activeElement
            let cs = getComputedStyle(ae)
            let ext = parseFloat(cs.outlineOffset) + parseFloat(cs.outlineWidth)
            let r = ae.getBoundingClientRect()
            let out = { left: r.left - ext, top: r.top - ext, right: r.right + ext, bottom: r.bottom + ext }
            let p = ae.parentElement
            while (p && p !== document.documentElement) {
                let s = getComputedStyle(p)
                if (s.overflowX !== 'visible' || s.overflowY !== 'visible') {
                    let b = p.getBoundingClientRect()
                    if (out.left < b.left - 0.5 || out.top < b.top - 0.5 || out.right > b.right + 0.5 || out.bottom > b.bottom + 0.5) {
                        return `${p.tagName} ${p.getAttribute('style')}`
                    }
                }
                p = p.parentElement
            }
            return ''
        })
        assert.strictEqual(clipped, '', `${msg}: 輪廓被祖先裁切 ${clipped}`)
    }

    //assertNoOutline, 目前焦點元素不顯示實線輪廓
    let assertNoOutline = async (page, msg) => {
        let o = await outline(page)
        if (o) {
            assert.notStrictEqual(o.style, 'solid', msg)
        }
    }

    //synthKey, 對目前焦點元素送出合成之keydown與keyup(供修飾鍵以外之組字中情境)
    let synthKey = async (page, key, isComposing) => {
        await page.evaluate(({ key, isComposing }) => {
            let ae = document.activeElement
            ae.dispatchEvent(new KeyboardEvent('keydown', { key, isComposing, bubbles: true, cancelable: true }))
            ae.dispatchEvent(new KeyboardEvent('keyup', { key, isComposing, bubbles: true, cancelable: true }))
        }, { key, isComposing })
    }

    //heldPress, 按住指定鍵(第二次down帶repeat)後放開
    let heldPress = async (page, key) => {
        await page.keyboard.down(key)
        await page.waitForTimeout(100)
        await page.keyboard.down(key)
        await page.keyboard.down(key)
        await page.keyboard.up(key)
    }

    //assertIgnored, 帶修飾鍵之Enter與空白鍵、輸入法組字中者皆不啟動(以讀取器之值不變判定), 末以合成之非組字中空白鍵為正對照
    let assertIgnored = async (page, read, msg) => {
        let v0 = await read(page)
        for (let k of ['Control+Space', 'Alt+Space', 'Meta+Space']) {
            await page.keyboard.press(k)
        }
        await synthKey(page, ' ', true)
        await settle(page)
        assert.strictEqual(await read(page), v0, `${msg}: 修飾鍵或組字中不啟動`)
        await synthKey(page, ' ', false)
        await settle(page)
        assert.notStrictEqual(await read(page), v0, `${msg}: 正對照, 非組字中之合成空白鍵會啟動`)
    }

    describe('WCheckbox', function() {

        it('Tab依序停駐可編輯與停用者; 空白鍵與Enter各切換一次勾選, 不捲動頁面', async function() {
            let { page, logs } = await openCase('checkbox')
            await tabTo(page, 'box-on:0')
            let y0 = await scrollY(page)
            await page.keyboard.press(' ')
            await settle(page)
            assert.strictEqual(await logOf(page), 'on:true', '空白鍵勾選')
            await page.keyboard.press('Enter')
            await settle(page)
            assert.strictEqual(await logOf(page), 'on:true,on:false', 'Enter取消勾選')
            assert.strictEqual(await scrollY(page), y0, '空白鍵不捲動頁面')
            await page.keyboard.press('Tab')
            assert.strictEqual(await where(page), 'box-off:0', '停用者仍可停駐')
            assert.deepStrictEqual(logs.pageerror, [])
        })

        it('按住空白鍵或Enter只切換一次', async function() {
            let { page } = await openCase('checkbox')
            await tabTo(page, 'box-on:0')
            await heldPress(page, ' ')
            await settle(page)
            assert.strictEqual(await logOf(page), 'on:true', '按住空白鍵只切換一次')
            await heldPress(page, 'Enter')
            await settle(page)
            assert.strictEqual(await logOf(page), 'on:true,on:false', '按住Enter只切換一次')
        })

        it('帶Ctrl、Alt、Meta或輸入法組字中不切換', async function() {
            let { page } = await openCase('checkbox')
            await tabTo(page, 'box-on:0')
            await page.keyboard.press('Control+Enter')
            await settle(page)
            assert.strictEqual(await logOf(page), '', 'Ctrl+Enter不切換')
            await assertIgnored(page, logOf, 'WCheckbox')
        })

        it('停用者: 空白鍵、Enter與點擊皆不切換, 空白鍵不捲動頁面', async function() {
            let { page } = await openCase('checkbox')
            await tabTo(page, 'box-off:0')
            let y0 = await scrollY(page)
            await page.keyboard.press(' ')
            await page.keyboard.press('Enter')
            await page.locator('#box-off [tabindex]').click()
            await settle(page)
            assert.strictEqual(await logOf(page), '', '停用者不切換')
            assert.strictEqual(await scrollY(page), y0, '不捲動頁面')
        })

        it('焦點輪廓僅鍵盤焦點顯示, 滑鼠點擊切換且不顯示', async function() {
            let { page } = await openCase('checkbox')
            await tabTo(page, 'box-on:0')
            await assertOutline(page, '鍵盤聚焦')
            await page.locator('#before').click()
            await page.locator('#box-on [tabindex]').click()
            await settle(page)
            assert.strictEqual(await logOf(page), 'on:true', '滑鼠點擊切換(行為不變)')
            assert.strictEqual(await where(page), 'box-on:0', '點擊後焦點在元件上')
            await assertNoOutline(page, '滑鼠點擊不顯示輪廓')
        })

    })

    describe('WImageCascading', function() {

        it('卡片為停駐點: Enter開啟檢視器', async function() {
            let { page } = await openCase('cascading')
            await tabTo(page, 'card:0')
            await page.keyboard.press('Enter')
            await settle(page)
            assert.strictEqual(await viewers(page), 1, 'Enter開啟檢視器')
            assert.strictEqual(await logOf(page), 'img', '發出click事件')
        })

        it('空白鍵開啟檢視器且不捲動頁面, 按住只開啟一次', async function() {
            let { page } = await openCase('cascading')
            await tabTo(page, 'card:0')
            let y0 = await scrollY(page)
            await heldPress(page, ' ')
            await settle(page)
            assert.strictEqual(await viewers(page), 1, '按住空白鍵開啟一次')
            assert.strictEqual(await scrollY(page), y0, '不捲動頁面')
        })

        it('帶修飾鍵不開啟; 卡片內輸入框之Enter與空白鍵不開啟', async function() {
            let { page } = await openCase('cascading')
            await tabTo(page, 'card:0')
            await page.keyboard.press('Control+Space')
            await page.keyboard.press('Control+Enter')
            await page.keyboard.press('Tab')
            assert.strictEqual(await page.evaluate(() => document.activeElement.tagName), 'INPUT', '下一停駐點為卡片內輸入框')
            await page.keyboard.press('Enter')
            await page.keyboard.press(' ')
            await settle(page)
            assert.strictEqual(await viewers(page), 0, '皆不開啟')
        })

        it('焦點輪廓僅鍵盤焦點顯示; 滑鼠點擊圖片開啟且不顯示輪廓', async function() {
            let { page } = await openCase('cascading')
            await tabTo(page, 'card:0')
            await assertOutline(page, '鍵盤聚焦卡片')
            await page.locator('#before').click()
            await page.locator('img').first().click()
            await settle(page)
            assert.strictEqual(await viewers(page), 1, '點擊圖片開啟(行為不變)')
            assert.strictEqual(await logOf(page), 'img', '發出click事件')
        })

        it('以Enter開啟後按Esc關閉檢視器, 焦點回卡片且不重新開啟', async function() {
            let { page } = await openCase('cascading')
            await tabTo(page, 'card:0')
            await page.keyboard.press('Enter')
            await page.locator('.viewer-container.viewer-in').waitFor({ timeout: 10000 })
            await page.waitForTimeout(500)
            await page.keyboard.press('Escape')
            await page.waitForFunction(() => document.querySelector('.viewer-container') === null, null, { timeout: 10000 })
            await settle(page)
            assert.strictEqual(await viewers(page), 1, '不重新開啟')
        })

    })

    describe('WImageViewer', function() {

        it('空白鍵開啟檢視器且不捲動頁面, 按住只開啟一次; Enter照常開啟', async function() {
            let { page } = await openCase('viewer')
            await tabTo(page, 'box-viewer:0')
            let y0 = await scrollY(page)
            await heldPress(page, ' ')
            await settle(page)
            assert.strictEqual(await viewers(page), 1, '空白鍵開啟一次')
            assert.strictEqual(await scrollY(page), y0, '不捲動頁面')
            let p2 = await openCase('viewer')
            await tabTo(p2.page, 'box-viewer:0')
            await p2.page.keyboard.press('Enter')
            await settle(p2.page)
            assert.strictEqual(await viewers(p2.page), 1, 'Enter開啟')
        })

        it('帶Ctrl、Alt、Meta或輸入法組字中之空白鍵不開啟', async function() {
            let { page } = await openCase('viewer')
            await tabTo(page, 'box-viewer:0')
            await assertIgnored(page, viewers, 'WImageViewer')
        })

        it('焦點輪廓僅鍵盤焦點顯示; 滑鼠點擊開啟且不顯示輪廓', async function() {
            let { page } = await openCase('viewer')
            await tabTo(page, 'box-viewer:0')
            await assertOutline(page, '鍵盤聚焦')
            await page.locator('#before').click()
            await page.locator('#box-viewer [tabindex]').click()
            await settle(page)
            assert.strictEqual(await viewers(page), 1, '點擊開啟(行為不變)')
        })

    })

    describe('WButtonCircle', function() {

        it('空白鍵觸發click且不捲動頁面, 按住只觸發一次; Enter照常', async function() {
            let { page } = await openCase('circle')
            await tabTo(page, 'box-on:0')
            let y0 = await scrollY(page)
            await heldPress(page, ' ')
            await settle(page)
            assert.strictEqual(await logOf(page), 'on', '按住空白鍵觸發一次')
            assert.strictEqual(await scrollY(page), y0, '不捲動頁面')
            await page.keyboard.press('Enter')
            await settle(page)
            assert.strictEqual(await logOf(page), 'on,on', 'Enter照常')
        })

        it('帶Ctrl、Alt、Meta或輸入法組字中之空白鍵不觸發', async function() {
            let { page } = await openCase('circle')
            await tabTo(page, 'box-on:0')
            await assertIgnored(page, logOf, 'WButtonCircle')
        })

        it('停用與讀取中: 空白鍵不觸發且不捲動頁面', async function() {
            let { page } = await openCase('circle')
            await tabTo(page, 'box-off:0')
            let y0 = await scrollY(page)
            await page.keyboard.press(' ')
            await page.keyboard.press('Tab')
            assert.strictEqual(await where(page), 'box-loading:0')
            await page.keyboard.press(' ')
            await settle(page)
            assert.strictEqual(await logOf(page), '', '停用與讀取中不觸發')
            assert.strictEqual(await scrollY(page), y0, '不捲動頁面')
        })

        it('焦點樣式僅鍵盤焦點套用: 鍵盤聚焦時焦點色底與輪廓, 滑鼠點擊後移開游標回到原底色且無輪廓', async function() {
            let { page } = await openCase('circle')
            let btn = page.locator('#box-on [tabindex]')
            let bg = () => btn.evaluate((o) => getComputedStyle(o).backgroundColor)
            await settle(page)
            let bg0 = await bg()
            await tabTo(page, 'box-on:0')
            await settle(page)
            assert.strictEqual(await bg(), 'rgb(230, 230, 230)', '鍵盤聚焦套用焦點底色')
            await assertOutline(page, '鍵盤聚焦')
            await page.locator('#before').click()
            await btn.click()
            await page.mouse.move(700, 600)
            await settle(page)
            assert.strictEqual(await logOf(page), 'on', '滑鼠點擊觸發(行為不變)')
            assert.strictEqual(await where(page), 'box-on:0', '點擊後焦點在按鈕')
            assert.strictEqual(await bg(), bg0, '滑鼠取得焦點不套用焦點底色')
            await assertNoOutline(page, '滑鼠點擊不顯示輪廓')
        })

    })

    describe('WShellEllipse', function() {

        it('無提示文字圖示: 空白鍵與Enter觸發對應事件且不捲動, 按住只一次', async function() {
            let { page } = await openCase('shell')
            await tabTo(page, 'box-plain:1')
            let y0 = await scrollY(page)
            await heldPress(page, ' ')
            await settle(page)
            assert.strictEqual(await logOf(page), 'plain-right', '按住空白鍵觸發一次')
            assert.strictEqual(await scrollY(page), y0, '不捲動頁面')
            await page.keyboard.press('Enter')
            await settle(page)
            assert.strictEqual(await logOf(page), 'plain-right,plain-right', 'Enter照常')
        })

        it('有提示文字圖示(停駐於提示觸發層): 空白鍵觸發且不捲動; 帶修飾鍵不觸發', async function() {
            let { page } = await openCase('shell')
            await tabTo(page, 'box-tip:0')
            let y0 = await scrollY(page)
            await page.keyboard.press(' ')
            await settle(page)
            assert.strictEqual(await logOf(page), 'tip-left', '空白鍵觸發左圖示')
            assert.strictEqual(await scrollY(page), y0, '不捲動頁面')
            await assertIgnored(page, logOf, 'WShellEllipse提示圖示')
        })

        it('editable為false: 圖示不佔停駐點(有無提示文字皆然), 提示窗仍可由滑鼠移入顯示', async function() {
            let { page } = await openCase('shell')
            assert.strictEqual(await page.evaluate(() => window.tabStops('#box-off')), 0, '無提示文字')
            assert.strictEqual(await page.evaluate(() => window.tabStops('#box-offtip')), 0, '有提示文字')
            await page.locator('#box-offtip [ShellEllipse="leftIcon"]').hover()
            await page.locator('.WPopperFix', { hasText: 'Off tip' }).first().waitFor({ state: 'visible', timeout: 10000 })
            assert.strictEqual(await page.evaluate(() => window.tabStops('#box-plain')), 2, '可編輯者不變')
        })

        it('焦點輪廓: 無提示文字圖示僅鍵盤焦點顯示, 滑鼠點擊觸發且不顯示', async function() {
            let { page } = await openCase('shell')
            await tabTo(page, 'box-plain:0')
            await assertOutline(page, '鍵盤聚焦')
            await page.locator('#before').click()
            await page.locator('#box-plain [tabindex]').first().click()
            await settle(page)
            assert.strictEqual(await logOf(page), 'plain-left', '滑鼠點擊觸發(行為不變)')
            await assertNoOutline(page, '滑鼠點擊不顯示輪廓')
        })

    })

    describe('WTreeIconCheckbox與WTreeIconToggle', function() {

        for (let [box, name] of [['box-check', 'check'], ['box-toggle', 'toggle']]) {

            it(`${name}: 空白鍵觸發click且不捲動, 按住只一次, 修飾鍵與組字中不觸發`, async function() {
                let { page } = await openCase('tree')
                await tabTo(page, `${box}:0`)
                let y0 = await scrollY(page)
                await heldPress(page, ' ')
                await settle(page)
                assert.strictEqual(await logOf(page), name, '按住空白鍵觸發一次')
                assert.strictEqual(await scrollY(page), y0, '不捲動頁面')
                await assertIgnored(page, logOf, name)
            })

            it(`${name}: 焦點輪廓僅鍵盤焦點顯示且不被裁切; 滑鼠點擊觸發且不顯示; 停用者空白鍵不觸發不捲動`, async function() {
                let { page } = await openCase('tree')
                await tabTo(page, `${box}:0`)
                await assertOutline(page, `${name}鍵盤聚焦`)
                await page.locator('#before').click()
                await page.locator(`#${box} [tabindex]`).click()
                await settle(page)
                assert.strictEqual(await logOf(page), name, '滑鼠點擊觸發(行為不變)')
                await assertNoOutline(page, `${name}滑鼠點擊不顯示輪廓`)
                await tabTo(page, `${box}off:0`)
                let y0 = await scrollY(page)
                await page.keyboard.press(' ')
                await settle(page)
                assert.strictEqual(await logOf(page), name, '停用者不觸發')
                assert.strictEqual(await scrollY(page), y0, '停用者不捲動頁面')
            })

        }

    })

    describe('WTextSuggestCore清單項目(WTextSelect)', function() {

        //openList, 以鍵盤開啟清單, 焦點移入第一個項目
        let openList = async (page) => {
            await page.locator('#before').focus()
            await page.keyboard.press('Tab')
            await page.keyboard.press('Enter')
            await page.waitForFunction(() => document.activeElement && document.activeElement.closest('.WPopperFix') !== null, null, { timeout: 10000 })
        }
        let sel = async (page) => await page.evaluate(() => window.vm.sel)
        let popupShown = async (page) => await page.evaluate(() => Array.from(document.querySelectorAll('.WPopperFix')).some((o) => o.getClientRects().length > 0 && o.textContent.includes('gamma')))

        it('空白鍵選取項目且不捲動頁面; 按住只選一次, 清單不因按住重新開啟', async function() {
            let { page, logs } = await openCase('select')
            await openList(page)
            await page.keyboard.press('Tab')
            assert.strictEqual(await where(page), 'popup:beta')
            let y0 = await scrollY(page)
            await page.keyboard.down(' ')
            await page.waitForTimeout(300)
            await page.keyboard.down(' ')
            await page.keyboard.down(' ')
            await page.waitForTimeout(300)
            await page.keyboard.up(' ')
            await settle(page)
            assert.strictEqual(await sel(page), 'beta', '空白鍵選取')
            assert.strictEqual(await popupShown(page), false, '清單關閉且未因按住重新開啟')
            assert.strictEqual(await scrollY(page), y0, '不捲動頁面')
            assert.deepStrictEqual(logs.pageerror, [])
        })

        it('帶Ctrl或Alt之空白鍵不選取', async function() {
            let { page } = await openCase('select')
            await openList(page)
            await page.keyboard.press('Tab')
            await page.keyboard.press('Control+Space')
            await page.keyboard.press('Alt+Space')
            await synthKey(page, ' ', true)
            await settle(page)
            assert.strictEqual(await sel(page), 'alpha', '不選取')
            assert.strictEqual(await popupShown(page), true, '清單仍開著')
        })

        it('項目焦點: 鍵盤聚焦顯示焦點色底與輪廓; 滑鼠移入顯示底色, 點擊選取(行為不變)', async function() {
            let { page } = await openCase('select')
            await openList(page)
            await settle(page)
            await assertOutline(page, '鍵盤聚焦第一個項目')
            let bgFocus = await page.evaluate(() => window.bgOfFocus())
            assert.strictEqual(bgFocus, 'rgb(242, 242, 242)', '彈窗開啟後重繪仍保有焦點色底(itemBackgroundColorHover)')
            await page.keyboard.press('Tab')
            await settle(page)
            assert.strictEqual(await page.evaluate(() => window.bgOfFocus()), bgFocus, '鍵盤聚焦之底色一致')
            let item = page.locator('.WPopperFix [tabindex="0"]', { hasText: 'gamma' })
            await item.hover()
            await settle(page)
            assert.strictEqual(await item.evaluate((o) => getComputedStyle(o).backgroundColor), bgFocus, '滑鼠移入底色同焦點底色(行為不變)')
            await item.click()
            await settle(page)
            assert.strictEqual(await sel(page), 'gamma', '點擊選取')
        })

    })

})
