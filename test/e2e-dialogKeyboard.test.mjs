import assert from 'assert'
import path from 'path'
import { mdiClose } from '@mdi/js'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-dialogKeyboard: WDialog(及以其組成之WConfirm)之鍵盤操作與焦點之真瀏覽器測試
//  測試頁(test/tools/e2e-entry-dialogKeyboard.mjs)以真src打包組件; 操作一律真鍵盤與真滑鼠, 每個案例一個全新瀏覽器
//  斷言依規格(規則帳本十二, WAI-ARIA APG之dialog範式): 1) 開啟後焦點移入彈窗(第一個可由Tab到達者, 無則內容容器; 內容已自行取得焦點者保留), 不論開啟方式;
//  2) Tab與Shift+Tab於彈窗內循環; 3) Esc關閉可關閉者(有內建關閉鈕者同按下關閉鈕, 非強制者同點擊外部), 強制且無關閉鈕者不動作; 上層之提示窗、彈窗與內層彈窗先關;
//  4) 關閉時焦點交回開啟者, 且使開啟者不因按鍵放開而再次啟動; 開啟時按住之鍵亦不啟動彈窗內元件; 5) 滑鼠行為(點擊外部、關閉鈕、選取文字)不變
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(修前副本、變異副本), 預設工作區之src, 不改動工作區


let NAME = 'e2e-dialogKeyboard'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null


describe(NAME, function() {
    this.timeout(180000)

    let bundle = ''
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-dialogKeyboard.mjs', { srcDir: SRC })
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

    let openCase = async (cmp, attrs, opt = {}) => {
        let { page, logs } = await openPage(browser, bundle, { viewport: { width: 900, height: 700 }, hasTouch: opt.hasTouch })
        await page.evaluate(({ cmp, attrs, more }) => window.mountCase({ cmp, attrs, ...more }), { cmp, attrs, more: opt.cfg || {} })
        await page.locator('#after').waitFor({ state: 'attached', timeout: 10000 })
        await page.locator(cmp.startsWith('circle') ? '#box-opener [tabindex]' : '#open').waitFor({ state: 'visible', timeout: 10000 })
        return { page, logs }
    }
    let where = async (page) => await page.evaluate(() => window.where())
    let logOf = async (page) => await page.evaluate(() => window.vm.log.join(','))
    let states = async (page) => await page.evaluate(() => window.dialogState().join(','))
    let outline = async (page) => await page.evaluate(() => window.outlineOfFocus())

    //settle, 等過場(開啟200+100ms)、事件($nextTick)與焦點移動完成
    let settle = async (page) => {
        await page.waitForTimeout(500)
    }

    //waitOpened, 等最後一個彈窗開啟完成
    let waitOpened = async (page, n = 1) => {
        await page.waitForFunction((n) => window.dialogState().filter((s) => s === 'opened').length === n, n, { timeout: 10000 })
        await settle(page)
    }

    //waitClosed, 等全部彈窗關閉
    let waitClosed = async (page) => {
        await page.waitForFunction(() => window.dialogState().every((s) => s === 'hidden'), null, { timeout: 10000 })
        await settle(page)
    }

    //openBy, 以指定方式開啟彈窗('enter'、'space'或'click')
    let openBy = async (page, how, opener = '#open') => {
        if (how === 'click') {
            await page.locator(opener).click()
        }
        else {
            await page.locator(opener).focus()
            await page.keyboard.press(how === 'enter' ? 'Enter' : ' ')
        }
        await waitOpened(page)
    }

    let tooltipShown = async (page, text) => await page.evaluate((t) => Array.from(document.querySelectorAll('.WPopperFix')).some((o) => o.getClientRects().length > 0 && o.textContent.trim() === t), text)

    describe('開啟時移焦', function() {

        for (let how of ['enter', 'space', 'click']) {

            it(`以${how}開啟: 焦點移入第一個可Tab元素(儲存鈕), 開啟之按鍵不觸發儲存`, async function() {
                let { page, logs } = await openCase('basic')
                await openBy(page, how)
                assert.strictEqual(await where(page), 'hd:save', '焦點在第一個可Tab元素')
                assert.strictEqual(await logOf(page), 'opener', '未觸發儲存或關閉')
                assert.strictEqual(await states(page), 'opened', '彈窗仍開啟')
                assert.deepStrictEqual(await page.evaluate(() => {
                    let p = document.querySelector('[role="dialog"]')
                    return [p.getAttribute('aria-modal'), p.getAttribute('aria-label'), p.contains(document.activeElement)]
                }), ['true', 'Dialog', true], '本體帶role、aria-modal與以title為名之aria-label')
                assert.deepStrictEqual(logs.pageerror, [])
            })

        }

        it('滑鼠開啟者移焦不顯示焦點輪廓、焦點底色與提示窗', async function() {
            let { page } = await openCase('basic')
            await openBy(page, 'click')
            assert.strictEqual(await where(page), 'hd:save')
            let o = await outline(page)
            assert.notStrictEqual(o.style, 'solid', '無輪廓')
            assert.strictEqual(await page.evaluate(() => getComputedStyle(document.activeElement).backgroundColor), 'rgba(0, 0, 0, 0)', '無焦點底色')
            assert.strictEqual(await tooltipShown(page, 'Save'), false, '不顯示提示窗')
        })

        it('按住Enter開啟(含自動重複): 彈窗內元件不因按住或放開而啟動', async function() {
            let { page } = await openCase('basic')
            await page.locator('#open').focus()
            await page.keyboard.down('Enter')
            await waitOpened(page)
            await page.keyboard.down('Enter')
            await page.keyboard.down('Enter')
            await page.keyboard.up('Enter')
            await settle(page)
            assert.strictEqual(await where(page), 'hd:save')
            assert.strictEqual(await logOf(page), 'opener', '未觸發儲存')
            await page.keyboard.press('Enter')
            await settle(page)
            assert.strictEqual(await logOf(page), 'opener,save', '放開後再按才觸發')
        })

        it('v-if掛載且show為true者以Enter開啟: 移焦且開啟鍵不觸發儲存', async function() {
            let { page } = await openCase('vif')
            await page.locator('#open').focus()
            await page.keyboard.down('Enter')
            await waitOpened(page)
            await page.keyboard.up('Enter')
            await settle(page)
            assert.strictEqual(await where(page), 'hd:save')
            assert.strictEqual(await logOf(page), 'opener', '未觸發儲存')
        })

        it('未經任何互動即顯示者: 焦點移至內容容器且不顯示輪廓與提示窗, 其後Tab至第一個按鈕顯示輪廓與提示窗', async function() {
            let { page, logs } = await openCase('onload')
            await waitOpened(page)
            assert.strictEqual(await page.evaluate(() => document.activeElement.getAttribute('role')), 'dialog', '焦點在內容容器')
            assert.notStrictEqual((await outline(page)).style, 'solid', '無輪廓')
            assert.strictEqual(await tooltipShown(page, 'Save'), false, '不顯示提示窗')
            await page.keyboard.press('Tab')
            assert.strictEqual(await where(page), 'hd:save', 'Tab至第一個按鈕')
            await page.waitForFunction(() => Array.from(document.querySelectorAll('.WPopperFix')).some((o) => o.getClientRects().length > 0 && o.textContent.trim() === 'Save'), null, { timeout: 5000 })
            await page.keyboard.press('Enter')
            await settle(page)
            assert.strictEqual(await logOf(page), 'save')
            assert.deepStrictEqual(logs.pageerror, [])
        })

        it('按住空白鍵開啟(含自動重複), 第一個可Tab元素為原生按鈕: 放開不啟動該按鈕', async function() {
            let { page } = await openCase('circleNative')
            await page.locator('#box-opener [tabindex]').focus()
            await page.keyboard.down(' ')
            await waitOpened(page)
            assert.strictEqual(await where(page), '#native')
            await page.keyboard.down(' ')
            await page.keyboard.up(' ')
            await settle(page)
            assert.strictEqual(await logOf(page), 'opener', '未啟動原生按鈕')
            await page.keyboard.press(' ')
            await settle(page)
            assert.strictEqual(await logOf(page), 'opener,native', '放開後再按才啟動')
        })

        it('內容組件自行聚焦者保留其焦點', async function() {
            let { page } = await openCase('autofocus')
            await openBy(page, 'click')
            assert.strictEqual(await where(page), '#auto')
        })

        it('無可聚焦元素者焦點移至內容容器, 鍵盤開啟時顯示輪廓, Tab不離開', async function() {
            let { page } = await openCase('empty')
            await openBy(page, 'enter')
            assert.strictEqual(await page.evaluate(() => document.activeElement.getAttribute('role')), 'dialog', '焦點在內容容器')
            assert.strictEqual((await outline(page)).style, 'solid', '鍵盤開啟時容器顯示輪廓')
            await page.keyboard.press('Tab')
            await page.keyboard.press('Shift+Tab')
            assert.strictEqual(await page.evaluate(() => document.activeElement.getAttribute('role')), 'dialog', 'Tab不離開')
            await page.keyboard.press('Escape')
            await waitClosed(page)
            assert.strictEqual(await where(page), '#open', '關閉後交回開啟者')
        })

    })

    describe('第一個可Tab元素不在可視範圍內', function() {

        let onPanel = async (page) => await page.evaluate(() => document.activeElement.getAttribute('role') === 'dialog')

        //onContent, 焦點位於內容捲動區(非彈窗本體)
        let onContent = async (page) => await page.evaluate(() => document.activeElement.classList.contains('WDialogContent'))

        //inPanel,#bottom之中心點位於彈窗本體與內容捲動容器之可視範圍內
        let bottomInView = async (page) => await page.evaluate(() => {
            let r = document.querySelector('#bottom').getBoundingClientRect()
            let y = r.top + r.height / 2
            let b = document.querySelector('[role="dialog"]').getBoundingClientRect()
            return y >= b.top && y <= b.bottom && y <= window.innerHeight
        })

        //scrolled, 各捲動容器之捲動量總和
        let scrolled = async (page) => await page.evaluate(() => Array.from(document.querySelectorAll('[role="dialog"] *')).reduce((n, el) => n + el.scrollTop + el.scrollLeft, 0))

        for (let [name, attrs] of [['非全螢幕', { maxWidth: 500 }], ['全螢幕', {}]]) {

            it(`鍵盤開啟長內容(${name}): 焦點在內容容器並顯示輪廓, 不捲動, Enter不啟動按鈕, Tab移至第一個按鈕`, async function() {
                let { page } = await openCase('long', attrs)
                //記錄開啟至內容區取得焦點之時間: 須立即(開啟過場約300ms結束前), 免開啟後之按鍵仍作用於開啟者
                await page.evaluate(() => {
                    let t0 = 0
                    document.querySelector('#open').addEventListener('click', () => {
                        t0 = performance.now()
                    })
                    document.addEventListener('focusin', (e) => {
                        if (e.target.classList.contains('WDialogContent') && window.tPanel === undefined) {
                            window.tPanel = performance.now() - t0
                        }
                    })
                })
                await openBy(page, 'enter')
                assert.strictEqual(await onContent(page), true, '焦點在內容容器')
                assert.ok(await page.evaluate(() => window.tPanel < 250), '開啟即移焦至內容區')
                assert.strictEqual((await outline(page)).style, 'solid', '鍵盤開啟顯示輪廓')
                assert.strictEqual(await scrolled(page), 0, '畫面不捲動')
                await page.keyboard.press('Enter')
                await settle(page)
                assert.strictEqual(await logOf(page), 'opener', 'Enter不啟動任何按鈕')
                await page.keyboard.press('ArrowDown')
                await page.waitForFunction(() => document.querySelector('.WDialogContent').scrollTop > 0, null, { timeout: 5000 })
                assert.strictEqual(await onContent(page), true, '方向鍵捲動內容而焦點不動')
                await page.keyboard.press('Tab')
                assert.strictEqual(await where(page), '#bottom', 'Tab移至第一個按鈕')
                assert.strictEqual(await bottomInView(page), true, '按鈕捲入可視範圍')
                await page.keyboard.press('Enter')
                await settle(page)
                assert.strictEqual(await logOf(page), 'opener,bottom')
            })

        }

        it('滑鼠開啟長內容: 焦點在內容容器且不顯示輪廓, 畫面不捲動', async function() {
            let { page } = await openCase('long', { maxWidth: 500 })
            await openBy(page, 'click')
            assert.strictEqual(await onContent(page), true)
            assert.notStrictEqual((await outline(page)).style, 'solid', '無輪廓')
            assert.strictEqual(await scrolled(page), 0, '畫面不捲動')
        })

        it('短內容: 焦點移至第一個可Tab元素', async function() {
            let { page } = await openCase('long', { maxWidth: 500 }, { cfg: { spacer: 0 } })
            await openBy(page, 'enter')
            assert.strictEqual(await where(page), '#bottom')
        })

        it('標題列有按鈕之長內容: 焦點移至儲存鈕', async function() {
            let { page } = await openCase('longTitled')
            await openBy(page, 'click')
            assert.strictEqual(await where(page), 'hd:save')
        })

        //定位區塊200x100, 按鈕80x40; 依按鈕中心點是否位於各層裁切容器內判定
        for (let [label, cfg, expected] of [
            ['中心在區塊內', { x: 60, y: 30 }, '#bottom'],
            ['下緣超出而中心在內', { x: 60, y: 70 }, '#bottom'],
            ['中心超出下緣', { x: 60, y: 90 }, 'panel'],
            ['上緣超出而中心在內', { x: 60, y: -10 }, '#bottom'],
            ['上緣大半超出而中心略在內', { x: 60, y: -16 }, '#bottom'],
            ['中心略超出下緣', { x: 60, y: 84 }, 'panel'],
            ['中心超出上緣', { x: 60, y: -30 }, 'panel'],
            ['右緣超出而中心在內', { x: 140, y: 30 }, '#bottom'],
            ['中心超出右緣', { x: 170, y: 30 }, 'panel'],
            ['左緣超出而中心在內', { x: -30, y: 30 }, '#bottom'],
            ['中心超出左緣', { x: -50, y: 30 }, 'panel'],
            ['超出不裁切(overflow:visible)之區塊', { x: 60, y: 90, boxStyle: '' }, '#bottom'],
            ['僅水平裁切之區塊右外', { x: 170, y: 30, boxStyle: 'overflow-x:clip;' }, 'panel'],
            ['僅垂直裁切之區塊下外', { x: 60, y: 90, boxStyle: 'overflow-y:clip;' }, 'panel'],
        ]) {

            it(`按鈕${label}: ${expected === 'panel' ? '焦點在內容容器' : '焦點移至按鈕'}`, async function() {
                let { page } = await openCase('placed', {}, { cfg })
                await openBy(page, 'click')
                if (expected === 'panel') {
                    assert.strictEqual(await onContent(page), true)
                }
                else {
                    assert.strictEqual(await where(page), expected)
                }
                assert.deepStrictEqual(await page.evaluate(() => [document.querySelector('#box').scrollLeft, document.querySelector('#box').scrollTop]), [0, 0], '移焦不捲動裁切區塊')
            })

        }

        //彈窗寬於視窗(minWidth大於視窗寬且不自動全螢幕)時, 本體內但視窗外者不算可視
        for (let [label, x, expected] of [['視窗右外', 1100, 'panel'], ['視窗內', 300, '#bottom']]) {

            it(`彈窗寬於視窗而按鈕位於${label}: ${expected === 'panel' ? '焦點在內容容器' : '焦點移至按鈕'}`, async function() {
                let { page } = await openCase('placed', { minWidth: 1400, maxWidth: 1400, autoFullscreenWhenNarrow: false }, { cfg: { x, y: 30, boxStyle: '' } })
                await openBy(page, 'click')
                if (expected === 'panel') {
                    assert.strictEqual(await onContent(page), true)
                }
                else {
                    assert.strictEqual(await where(page), expected)
                }
            })

        }

        it('彈窗寬於視窗而標題列按鈕在視窗外: 焦點移至彈窗本體', async function() {
            let { page } = await openCase('longTitled', { minWidth: 1400, maxWidth: 1400, autoFullscreenWhenNarrow: false })
            await openBy(page, 'click')
            assert.strictEqual(await onPanel(page), true)
        })

        //過場落定時之覆核無縮放, 中心恰在裁切邊上者視為在內; 聚焦當下以焦點事件移動按鈕
        for (let [side, to] of [['left', { x: -40 }], ['right', { x: 160 }], ['top', { y: -20 }], ['bottom', { y: 80 }]]) {

            it(`開啟過場結束時按鈕中心恰在區塊邊上(${side}): 焦點留在按鈕`, async function() {
                let { page } = await openCase('placed', {}, { cfg: { x: 60, y: 30 } })
                await page.evaluate((to) => {
                    document.addEventListener('focusin', (e) => {
                        if (e.target.id === 'bottom') {
                            Object.assign(window.vm.cfg, to)
                        }
                    })
                }, to)
                await openBy(page, 'click')
                let gap = await page.evaluate((side) => {
                    let b = document.querySelector('#bottom').getBoundingClientRect()
                    let o = document.querySelector('#box').getBoundingClientRect()
                    let x = b.left + b.width / 2
                    let y = b.top + b.height / 2
                    return { left: x - o.left, right: x - o.right, top: y - o.top, bottom: y - o.bottom }[side]
                }, side)
                assert.strictEqual(gap, 0, '中心恰在邊上')
                assert.strictEqual(await where(page), '#bottom')
            })

        }

        it('開啟後版面變化使自動聚焦之按鈕移出可視範圍: 開啟完成時改聚焦內容容器', async function() {
            let { page } = await openCase('late')
            await openBy(page, 'click')
            assert.strictEqual(await onContent(page), true)
            assert.strictEqual(await scrolled(page), 0, '畫面不捲動')
        })

        it('開啟完成前焦點已移往他處者不改', async function() {
            let { page } = await openCase('late')
            await page.evaluate(() => {
                document.addEventListener('focusin', (e) => {
                    if (e.target.id === 'first') {
                        document.querySelector('#second').focus({ preventScroll: true })
                    }
                })
            })
            await openBy(page, 'click')
            assert.strictEqual(await where(page), '#second')
        })

        it('僅覆核開啟當次: 其後尺寸改變使按鈕移出可視範圍不移焦', async function() {
            let { page } = await openCase('long', { maxWidth: 500 }, { cfg: { spacer: 0 } })
            await openBy(page, 'click')
            assert.strictEqual(await where(page), '#bottom')
            await page.evaluate(() => {
                window.vm.cfg.spacer = 2000
            })
            await page.waitForFunction(() => document.querySelector('#bottom').getBoundingClientRect().top > window.innerHeight, null, { timeout: 10000 })
            await settle(page)
            assert.strictEqual(await where(page), '#bottom')
        })

        it('內容尚未出現可聚焦元素即關閉後重開: 仍移至其後出現之元素', async function() {
            let { page } = await openCase('delayed')
            //以開啟者開啟(無開啟者且未操作鍵盤者移至本體, 不等待內容)
            await page.evaluate(async () => {
                document.querySelector('#open').focus()
                window.vm.show = true
                await new Promise((resolve) => setTimeout(resolve, 60))
                window.vm.show = false
                await new Promise((resolve) => setTimeout(resolve, 500))
                window.vm.show = true
            })
            await waitOpened(page)
            assert.strictEqual(await where(page), '#delayed')
        })

    })

    describe('Tab循環', function() {

        it('Tab與Shift+Tab於彈窗內循環, 不到達頁面元素', async function() {
            let { page } = await openCase('basic')
            await openBy(page, 'click')
            let seq = [await where(page)]
            for (let i = 0; i < 5; i++) {
                await page.keyboard.press('Tab')
                seq.push(await where(page))
            }
            assert.deepStrictEqual(seq, ['hd:save', 'hd:close', '#in-input', '#in-close', 'hd:save', 'hd:close'])
            await page.keyboard.press('Shift+Tab')
            await page.keyboard.press('Shift+Tab')
            assert.strictEqual(await where(page), '#in-close', 'Shift+Tab自第一個繞回最後')
        })

        it('彈窗內元素失焦(焦點落至body)後按Tab仍回到彈窗內第一個', async function() {
            let { page } = await openCase('basic')
            await openBy(page, 'click')
            await page.locator('#in-close').focus()
            await page.evaluate(() => document.activeElement.blur())
            await page.keyboard.press('Tab')
            assert.strictEqual(await where(page), 'hd:save')
        })

        it('點擊遮罩(強制模式)或內容空白處後按Tab仍回到彈窗內', async function() {
            let { page } = await openCase('basic', { maxWidth: 500 })
            await openBy(page, 'click')
            await page.mouse.click(10, 650)
            await settle(page)
            assert.strictEqual(await states(page), 'opened', '強制模式點擊外部不關閉(行為不變)')
            await page.keyboard.press('Tab')
            assert.strictEqual(await where(page), 'hd:save', '自遮罩Tab進入彈窗第一個')
        })

    })

    describe('Esc', function() {

        it('滑鼠開啟者一次Esc關閉(同按下關閉鈕: click-close與update:show), 焦點交回開啟者', async function() {
            let { page } = await openCase('basic')
            await openBy(page, 'click')
            await page.keyboard.press('Escape')
            await waitClosed(page)
            assert.strictEqual(await logOf(page), 'opener,upd:false,click-close')
            assert.strictEqual(await where(page), '#open')
        })

        it('鍵盤開啟者: 第一次Esc只關閉焦點鈕之提示窗, 第二次關閉彈窗', async function() {
            let { page } = await openCase('basic')
            await openBy(page, 'enter')
            await page.waitForFunction(() => Array.from(document.querySelectorAll('.WPopperFix')).some((o) => o.getClientRects().length > 0 && o.textContent.trim() === 'Save'), null, { timeout: 10000 })
            await page.keyboard.press('Escape')
            await settle(page)
            assert.strictEqual(await tooltipShown(page, 'Save'), false, '提示窗關閉')
            assert.strictEqual(await states(page), 'opened', '彈窗仍開啟')
            await page.keyboard.press('Escape')
            await waitClosed(page)
            assert.strictEqual(await where(page), '#open')
        })

        it('強制模式且無關閉鈕: Esc不動作', async function() {
            let { page } = await openCase('attrs', { hasCloseBtn: false, hasSaveBtn: false })
            await openBy(page, 'click')
            assert.strictEqual(await where(page), '#in-input', '焦點移入內容')
            await page.keyboard.press('Escape')
            await settle(page)
            assert.strictEqual(await states(page), 'opened')
            assert.strictEqual(await logOf(page), 'opener')
        })

        it('非強制模式且無關閉鈕: Esc同點擊外部關閉(update:show, 無click-close)', async function() {
            let { page } = await openCase('attrs', { hasCloseBtn: false, hasSaveBtn: false, isModal: false })
            await openBy(page, 'click')
            await page.keyboard.press('Escape')
            await waitClosed(page)
            assert.strictEqual(await logOf(page), 'opener,upd:false')
            assert.strictEqual(await where(page), '#open')
        })

        it('closeWithInterceptor: Esc只送出一次click-close(按住不重送), resolve後關閉並交回焦點', async function() {
            let { page } = await openCase('attrs', { closeWithInterceptor: true, hasSaveBtn: false })
            await openBy(page, 'click')
            await page.keyboard.down('Escape')
            await page.keyboard.down('Escape')
            await page.keyboard.down('Escape')
            await page.keyboard.up('Escape')
            await settle(page)
            assert.strictEqual(await logOf(page), 'opener,click-close', '只送一次')
            assert.strictEqual(await states(page), 'opened', '攔截中仍開啟')
            await page.evaluate(() => window.vm.pm.resolve())
            await waitClosed(page)
            assert.strictEqual(await logOf(page), 'opener,click-close,upd:false')
            assert.strictEqual(await where(page), '#open')
        })

        it('內容之彈窗(上層)先關: 第一次Esc關彈窗並交回其觸發層, 第二次關彈窗視窗', async function() {
            let { page } = await openCase('popupIn')
            await openBy(page, 'click')
            await page.keyboard.press('Tab')
            assert.strictEqual(await where(page), '#trg')
            await page.keyboard.press('Enter')
            await page.waitForFunction(() => document.activeElement && document.activeElement.id === 'pop-btn', null, { timeout: 10000 })
            await page.keyboard.press('Escape')
            await settle(page)
            assert.strictEqual(await states(page), 'opened', '彈窗視窗仍開啟')
            assert.strictEqual(await where(page), '#trg', '焦點交回彈窗觸發層')
            await page.keyboard.press('Escape')
            await waitClosed(page)
            assert.strictEqual(await where(page), '#open')
        })

        it('巢狀: Esc只關內層並交回內層開啟者, 內層Tab循環; 再按Esc關外層', async function() {
            let { page } = await openCase('nested')
            await openBy(page, 'click')
            assert.strictEqual(await where(page), 'hd:close', '外層焦點移入')
            await page.locator('#open2').click()
            await waitOpened(page, 2)
            assert.strictEqual(await where(page), 'hd:close', '內層焦點移入')
            let seq = []
            for (let i = 0; i < 3; i++) {
                await page.keyboard.press('Tab')
                seq.push(await where(page))
            }
            assert.deepStrictEqual(seq, ['#in2', 'hd:close', '#in2'], '內層循環')
            await page.keyboard.press('Escape')
            await settle(page)
            assert.strictEqual(await states(page), 'opened,hidden', '只關內層')
            assert.strictEqual(await where(page), '#open2', '交回內層開啟者')
            await page.keyboard.press('Escape')
            await waitClosed(page)
            assert.strictEqual(await where(page), '#open')
        })

        it('圖片檢視器開啟中之Esc只關檢視器', async function() {
            let { page } = await openCase('viewerIn')
            await openBy(page, 'click')
            await page.locator('#box-viewer [tabindex]').focus()
            await page.keyboard.press('Enter')
            await page.locator('.viewer-container.viewer-in').waitFor({ timeout: 10000 })
            await page.waitForTimeout(500)
            await page.keyboard.press('Escape')
            await page.waitForFunction(() => document.querySelector('.viewer-container') === null, null, { timeout: 10000 })
            await settle(page)
            assert.strictEqual(await states(page), 'opened', '彈窗仍開啟')
            await page.keyboard.press('Escape')
            await waitClosed(page)
        })

    })

    describe('Esc不處理之情形', function() {

        it('無顯示中之提示窗、彈窗與對話框時按Esc: 不作用且無頁面錯誤', async function() {
            let { page, logs } = await openCase('circleOpener')
            await page.keyboard.press('Escape')
            await settle(page)
            assert.strictEqual(await logOf(page), '')
            assert.deepStrictEqual(logs.pageerror, [])
        })

        it('位於隱藏祖層內之對話框(如切換至他分頁): Esc不處理', async function() {
            let { page } = await openCase('attrs', { isModal: false, hasCloseBtn: false, hasSaveBtn: false })
            await openBy(page, 'click')
            await page.evaluate(() => {
                document.querySelector('[role="dialog"]').closest('div[state]').style.display = 'none'
            })
            await page.keyboard.press('Escape')
            await settle(page)
            assert.strictEqual(await logOf(page), 'opener', '未發出update:show')
        })

    })

    describe('關閉時交回焦點', function() {

        for (let [how, name] of [['click', '滑鼠'], ['enter', 'Enter'], ['space', '空白鍵']]) {

            it(`以內容按鈕(${name})關閉: 焦點交回開啟者且不因按鍵再次開啟`, async function() {
                let { page } = await openCase('basic')
                await openBy(page, 'click')
                if (how === 'click') {
                    await page.locator('#in-close').click()
                }
                else {
                    await page.locator('#in-close').focus()
                    await page.keyboard.press(how === 'enter' ? 'Enter' : ' ')
                }
                await waitClosed(page)
                assert.strictEqual(await where(page), '#open')
                assert.strictEqual(await logOf(page), 'opener', '未再次開啟')
            })

        }

        for (let key of ['Enter', ' ']) {

            it(`開啟者為WButtonCircle, 以內容按鈕按住${key === ' ' ? '空白鍵' : key}關閉: 放開後交回焦點且不再次開啟`, async function() {
                let { page } = await openCase('circleOpener')
                await openBy(page, 'click', '#box-opener [tabindex]')
                await page.locator('#in-close').focus()
                await page.keyboard.down(key)
                await page.waitForTimeout(800)
                if (key === 'Enter') {
                    await waitClosed(page)
                    assert.strictEqual(await page.evaluate(() => !!document.activeElement.closest('#box-opener')), false, '放開前焦點不交回')
                }
                await page.keyboard.up(key)
                await waitClosed(page)
                assert.strictEqual(await page.evaluate(() => !!document.activeElement.closest('#box-opener')), true, '焦點在開啟者')
                assert.strictEqual(await logOf(page), 'opener', '未再次開啟')
            })

        }

        it('開啟鍵仍按住時按Esc關閉: 放開前不交回焦點, 按住之重複事件不再次開啟, 放開後交回', async function() {
            let { page } = await openCase('basic')
            await page.locator('#open').focus()
            await page.keyboard.down('Enter')
            await waitOpened(page)
            await page.keyboard.press('Escape')
            await page.waitForTimeout(300)
            if (await states(page) !== 'hidden') {
                //首次Esc僅關閉焦點鈕之提示窗
                await page.keyboard.press('Escape')
            }
            await waitClosed(page)
            assert.notStrictEqual(await where(page), '#open', '放開前焦點不交回')
            await page.keyboard.down('Enter')
            await settle(page)
            assert.strictEqual(await states(page), 'hidden', '重複事件不再次開啟')
            await page.keyboard.up('Enter')
            await settle(page)
            assert.strictEqual(await where(page), '#open', '放開後交回')
            assert.strictEqual(await logOf(page), 'opener,upd:false,click-close', '只開啟一次')
        })

        it('Enter與空白鍵同時按住而關閉: 兩者皆放開後才交回焦點', async function() {
            let { page } = await openCase('basic')
            await openBy(page, 'click')
            await page.locator('#in-close').focus()
            await page.keyboard.down('Enter')
            await waitClosed(page)
            await page.keyboard.down(' ')
            await page.keyboard.up(' ')
            await settle(page)
            assert.notStrictEqual(await where(page), '#open', 'Enter仍按住時不交回')
            await page.keyboard.up('Enter')
            await settle(page)
            assert.strictEqual(await where(page), '#open', '放開後交回')
            assert.strictEqual(await logOf(page), 'opener', '未再次開啟')
        })

        it('開啟者為WButtonCircle, 按住空白鍵開啟後按Esc關閉: 放開前不交回焦點', async function() {
            let { page } = await openCase('circleOpener')
            await page.locator('#box-opener [tabindex]').focus()
            await page.keyboard.down(' ')
            await waitOpened(page)
            await page.keyboard.press('Escape')
            await page.waitForTimeout(300)
            if (await states(page) !== 'hidden') {
                //首次Esc僅關閉焦點鈕之提示窗
                await page.keyboard.press('Escape')
            }
            await waitClosed(page)
            let inOpener = () => page.evaluate(() => !!document.activeElement.closest('#box-opener'))
            assert.strictEqual(await inOpener(), false, '放開前焦點不交回')
            await page.keyboard.up(' ')
            await settle(page)
            assert.strictEqual(await inOpener(), true, '放開後交回')
            assert.strictEqual(await logOf(page), 'opener,upd:false,click-close', '只開啟一次')
        })

        it('顯示中以v-if拆除: 焦點交回開啟者, 其後Tab不被攔', async function() {
            let { page, logs } = await openCase('vif')
            await openBy(page, 'enter')
            await page.locator('#destroy').click()
            await settle(page)
            assert.strictEqual(await where(page), '#open', '交回開啟者')
            await page.keyboard.press('Tab')
            assert.strictEqual(await where(page), '#after', 'Tab依頁面順序')
            assert.deepStrictEqual(logs.pageerror, [])
        })

        it('啟動鍵按住中視窗失焦(其後收不到放開事件): 即交回焦點', async function() {
            let { page } = await openCase('basic')
            await openBy(page, 'click')
            await page.locator('#in-close').focus()
            await page.keyboard.down('Enter')
            await waitClosed(page)
            assert.notStrictEqual(await where(page), '#open', '按住時不交回')
            await page.evaluate(() => window.dispatchEvent(new Event('blur')))
            await settle(page)
            assert.strictEqual(await where(page), '#open')
            await page.keyboard.up('Enter')
        })

        for (let [cmp, how] of [['chain', 'enter'], ['chain', 'click'], ['chainRev', 'enter'], ['chainRev', 'click']]) {

            it(`內容按鈕(${how})關閉彈窗並同時開啟另一彈窗${cmp === 'chainRev' ? '(新彈窗組件先建立)' : ''}: 焦點移入新彈窗, 其關閉後交回原開啟者`, async function() {
                let { page } = await openCase(cmp)
                await openBy(page, 'click')
                if (how === 'click') {
                    await page.locator('#to-b').click()
                }
                else {
                    await page.locator('#to-b').focus()
                    await page.keyboard.press('Enter')
                }
                //dialogState依文件順序: chain為A(關)、B(開)、C, chainRev為C、B(開)、A(關); B皆居中
                await page.waitForFunction(() => window.dialogState().join(',') === 'hidden,opened,hidden', null, { timeout: 10000 })
                await settle(page)
                assert.strictEqual(await where(page), 'hd:save', '焦點在新彈窗內')
                await page.keyboard.press('Escape')
                await page.waitForTimeout(300)
                if (await states(page) !== 'hidden,hidden,hidden') {
                    //首次Esc僅關閉焦點鈕之提示窗
                    await page.keyboard.press('Escape')
                }
                await waitClosed(page)
                assert.strictEqual(await where(page), '#open', '交回原開啟者')
            })

        }

        for (let [cmp, sAB, sBC] of [['chain', 'hidden,opened,hidden', 'hidden,hidden,opened'], ['chainRev', 'hidden,opened,hidden', 'opened,hidden,hidden']]) {

            it(`連續換開至第三個彈窗${cmp === 'chainRev' ? '(組件建立順序與開啟順序相反)' : ''}: 最後關閉時交回最初之開啟者`, async function() {
                let { page } = await openCase(cmp)
                await openBy(page, 'click')
                await page.locator('#to-b').click()
                await page.waitForFunction((s) => window.dialogState().join(',') === s, sAB, { timeout: 10000 })
                await settle(page)
                await page.locator('#to-c').click()
                await page.waitForFunction((s) => window.dialogState().join(',') === s, sBC, { timeout: 10000 })
                await settle(page)
                await page.keyboard.press('Escape')
                await page.waitForTimeout(300)
                if (await states(page) !== 'hidden,hidden,hidden') {
                    //首次Esc僅關閉焦點鈕之提示窗
                    await page.keyboard.press('Escape')
                }
                await waitClosed(page)
                assert.strictEqual(await where(page), '#open', '交回最初之開啟者')
            })

        }

        it('關閉交回後開啟者失焦, 其後視窗失焦不再次搶回焦點', async function() {
            let { page } = await openCase('basic')
            await openBy(page, 'click')
            await page.locator('#in-close').click()
            await waitClosed(page)
            assert.strictEqual(await where(page), '#open')
            await page.evaluate(() => {
                document.activeElement.blur()
                window.dispatchEvent(new Event('blur'))
            })
            await settle(page)
            assert.strictEqual(await where(page), 'body')
        })

        it('開啟中頁面已捲動者, 交回焦點不捲回開啟者處', async function() {
            let { page } = await openCase('scrollable')
            await openBy(page, 'click')
            await page.evaluate(() => window.scrollTo(0, 800))
            await page.keyboard.press('Escape')
            await waitClosed(page)
            assert.strictEqual(await where(page), '#open', '交回開啟者')
            assert.strictEqual(await page.evaluate(() => window.scrollY), 800, '頁面捲動位置不變')
        })

        it('虛擬鍵盤(事件不帶code)與組字中(key為Process)按住啟動鍵中關閉: 放開後才交回', async function() {
            let { page } = await openCase('basic')
            let cdp = await page.context().newCDPSession(page)
            let send = async (type, key, code, vk) => await cdp.send('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: vk })
            for (let [key, code, vk] of [['Enter', '', 13], [' ', '', 32], ['Process', 'Space', 229]]) {
                await openBy(page, 'click')
                await send('rawKeyDown', key, code, vk)
                await page.locator('#in-close').click()
                await waitClosed(page)
                assert.notStrictEqual(await where(page), '#open', `按住${key}時不交回`)
                await send('keyUp', key, code, vk)
                await settle(page)
                assert.strictEqual(await where(page), '#open', `放開${key}後交回`)
            }
        })

        it('以關閉鈕滑鼠關閉: 事件不變, 焦點交回開啟者且不顯示輪廓', async function() {
            let { page } = await openCase('basic')
            await openBy(page, 'click')
            await page.keyboard.press('Tab')
            //含關閉圖示之最內層停駐點(遮罩層亦含之, 依文件順序在前)
            await page.locator('[tabindex="0"]', { has: page.locator(`path[d="${mdiClose}"]`) }).last().click()
            await waitClosed(page)
            assert.strictEqual(await logOf(page), 'opener,upd:false,click-close')
            assert.strictEqual(await where(page), '#open')
        })

    })

    describe('觸控裝置與彈窗層級', function() {

        for (let [hasTouch, expected, label] of [[false, '#in-input', '滑鼠裝置移至輸入框'], [true, 'other:DIV', '觸控裝置移至彈窗本體而不彈出螢幕鍵盤']]) {

            it(`第一個可Tab元素為文字輸入框: ${label}`, async function() {
                let { page } = await openCase('inputFirst', {}, { hasTouch })
                await openBy(page, 'click')
                assert.strictEqual(await where(page), expected)
                if (hasTouch) {
                    assert.strictEqual(await page.evaluate(() => document.activeElement.getAttribute('role')), 'dialog')
                }
            })

        }

        it('彈窗開出之對話框位於上層: 第一次Esc只關對話框並交回彈窗內之開啟者, 第二次關彈窗', async function() {
            let { page } = await openCase('popupThenDialog')
            await page.locator('#before').focus()
            await page.keyboard.press('Tab')
            await page.keyboard.press('Enter')
            await page.waitForFunction(() => document.activeElement && document.activeElement.id === 'open-dlg', null, { timeout: 10000 })
            await page.keyboard.press('Enter')
            await waitOpened(page)
            assert.strictEqual(await tooltipShown(page, 'Save'), true, '鍵盤移焦至儲存鈕顯示提示窗')
            await page.keyboard.press('Escape') //先關提示窗(既有規則)
            await settle(page)
            await page.keyboard.press('Escape')
            await waitClosed(page)
            assert.strictEqual(await where(page), '#open-dlg', '彈窗仍開啟且焦點交回其內之開啟者')
            await page.keyboard.press('Escape')
            await settle(page)
            assert.strictEqual(await page.evaluate(() => Array.from(document.querySelectorAll('.WPopperFix')).some((o) => o.getClientRects().length > 0 && o.textContent.includes('open dialog'))), false, '彈窗關閉')
        })

    })

    describe('滑鼠行為不變', function() {

        it('非強制模式點擊外部關閉, 焦點交回開啟者', async function() {
            //maxWidth小於視窗寬900, 避免自動全螢幕而無外部可點
            let { page } = await openCase('attrs', { isModal: false, maxWidth: 500 })
            await openBy(page, 'click')
            await page.mouse.click(10, 650)
            await waitClosed(page)
            assert.strictEqual(await logOf(page), 'opener,upd:false')
            assert.strictEqual(await where(page), '#open')
        })

        it('彈窗內文字可雙擊選取', async function() {
            let { page } = await openCase('popupIn')
            await openBy(page, 'click')
            await page.locator('#trg').dblclick()
            assert.strictEqual((await page.evaluate(() => window.getSelection().toString())).trim(), 'menu')
        })

    })

    describe('WConfirm', function() {

        it('開啟後焦點移入第一個按鈕, Esc不動作(強制且無關閉鈕), 以Enter取消後交回焦點且不再次開啟', async function() {
            let { page } = await openCase('confirm')
            await openBy(page, 'enter')
            assert.strictEqual(await where(page), 'chip:Cancel')
            await page.keyboard.press('Escape')
            await settle(page)
            assert.strictEqual(await states(page), 'opened')
            await page.keyboard.press('Enter')
            await waitClosed(page)
            assert.strictEqual(await where(page), '#open')
            assert.ok((await logOf(page)).includes('confirm:no'), await logOf(page))
            assert.strictEqual((await logOf(page)).split(',').filter((s) => s === 'opener').length, 1, '未再次開啟')
        })

    })

})
