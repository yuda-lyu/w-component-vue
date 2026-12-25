import path from 'path'
import assert from 'assert/strict'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-colorExamples: 範例頁之配色與焦點外框顏色範例, 以真滑鼠與真鍵盤操作, 驗範例所示之顏色確實生效、同頁他例仍為預設, 且無主控台錯誤
//  頁面為src/AppZoneWColorSelect.vue、src/AppZoneWTooltip.vue、src/AppZoneWPopup.vue(見test/tools/e2e-entry-colorExamples.mjs)
//  各顏色之預期值取自範例所給之值與規則帳本之預設色
//  範例標題旁有會開啟外部網頁之按鈕(其外層亦為觸發層, 但不可聚焦), 故觸發層一律限定標題以外而可聚焦者; 外部請求由openPage攔下, 有任何一筆即失敗


let NAME = 'e2e-colorExamples'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null


describe(NAME, function() {
    this.timeout(60000)

    let bundle = null
    let browser = null
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-colorExamples.mjs', { srcDir: SRC })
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
        let l = logs
        logs = null
        if (ctx) {
            await ctx.close()
            ctx = null
        }
        if (l) {
            assert.deepEqual(l, { warn: [], error: [], pageerror: [], external: [] })
        }
    })


    //block, 指定範例標題所在之區塊
    let block = (casename) => page.locator('.bk').filter({ has: page.locator('.item > div', { hasText: new RegExp(`^\\s*${casename}\\s*$`) }) })


    //triggerOf, 指定範例之觸發層(不含標題旁按鈕之觸發層)
    let triggerOf = (casename) => block(casename).locator('.WTooltipTrigger[tabindex="0"]')


    //openExample, 掛載範例頁、捲至指定範例並以真滑鼠點觸發層, 等彈窗過場結束, 回傳彈窗之定位器
    let openExample = async (name, casename) => {
        await page.evaluate((n) => window.mountExample(n), name)
        let trg = triggerOf(casename)
        assert.equal(await trg.count(), 1)
        await trg.scrollIntoViewIfNeeded()
        await trg.click()
        let panel = page.locator('.WPopperFix[state="opened"]')
        await panel.waitFor({ timeout: 10000 })
        assert.equal(await panel.count(), 1)
        return panel
    }


    //look, 選色器彈窗之底色、配色宣告與第一個數值框之文字色
    let look = (panel) => panel.evaluate((e) => {
        let ct = e.querySelector('[style*="min-height"]')
        return {
            panel: getComputedStyle(ct.parentElement).backgroundColor,
            scheme: getComputedStyle(ct).colorScheme,
            input: getComputedStyle(e.querySelector('input')).color,
        }
    })


    describe('WColorSelect', function() {

        it('theme dark: 面板為深色且宣告深色配色', async function() {
            let r = await look(await openExample('WColorSelect', 'theme dark'))
            assert.deepEqual(r, { panel: 'rgb(38, 39, 42)', scheme: 'dark', input: 'rgb(236, 236, 238)' })
        })

        it('default: 面板仍為白色', async function() {
            let r = await look(await openExample('WColorSelect', 'default'))
            assert.equal(r.panel, 'rgb(255, 255, 255)')
            assert.equal(r.scheme, 'normal')
        })

        it('theme dark & panelBackgroundColor & inputTextColor: 所給之兩色優先, 其餘仍為深色', async function() {
            let r = await look(await openExample('WColorSelect', 'theme dark & panelBackgroundColor & inputTextColor'))
            assert.deepEqual(r, { panel: 'rgb(13, 27, 42)', scheme: 'dark', input: 'rgb(144, 202, 249)' })
        })

        it('btnBorderColor 三態: 確認鈕之邊框色隨滑鼠移入與按下改變', async function() {
            let panel = await openExample('WColorSelect', 'btnBorderColor & btnBorderColorHover & btnBorderColorActive')
            let btn = panel.locator('.WButtonChipBtn').last()
            //border, 鈕自身與其子孫中帶邊框者之邊框色(過場結束後)
            let border = async (want) => {
                await page.waitForFunction((w) => {
                    let b = Array.from(document.querySelectorAll('.WPopperFix[state="opened"] .WButtonChipBtn')).pop()
                    let e = [b, ...b.querySelectorAll('*')].find((v) => v.style.borderStyle === 'solid')
                    return getComputedStyle(e).borderTopColor === w
                }, want, { timeout: 10000 })
            }
            await page.mouse.move(5, 5)
            await border('rgb(170, 170, 170)')
            await btn.hover()
            await border('rgb(30, 136, 229)')
            await page.mouse.down()
            await border('rgb(13, 71, 161)')
            await page.mouse.up()
        })

        //FLATS, 直式版面之範例: [標題, 色域寬, 底色, 確認文字]
        let FLATS = [
            ['panelMode flat', 224, 'rgb(255, 255, 255)', 'Confirm'],
            ['panelMode flat & theme dark', 224, 'rgb(38, 39, 42)', 'Confirm'],
            ['panelMode flat & type LUMP', null, 'rgb(255, 255, 255)', 'Confirm'],
            ['panelMode flat & size & space', 300, 'rgb(255, 255, 255)', 'Confirm'],
            ['panelMode flat & panelBorderColor & panelBorderRadius & outlineColorFocus', 224, 'rgb(255, 255, 255)', 'Confirm'],
            ['panelMode flat & btnText & menuIconHsvaTooltip & menuIconLumpTooltip & menuIconEyeDropperTooltip & hueTooltip & alphaTooltip & colorBlockOriTooltip & colorBlockNewTooltip', 224, 'rgb(255, 255, 255)', 'Apply'],
            ['panelMode flat & theme dark & showColorText & colorBlockSize', 224, 'rgb(38, 39, 42)', 'Confirm'],
        ]

        FLATS.forEach(([casename, width, bg, btnText]) => {

            it(`${casename}: 為直式版面, 內容寬與底色如所示, 打入HEX後確認即更新觸發區`, async function() {
                let panel = await openExample('WColorSelect', casename)
                let r = await panel.evaluate((e) => {
                    let root = e.querySelector('.WColorSelectFlatCore')
                    let field = root.querySelector('[aria-valuetext]')
                    return {
                        width: field ? field.getBoundingClientRect().width : null,
                        bg: getComputedStyle(root.parentElement.parentElement).backgroundColor,
                        btnText: root.querySelector('.WButtonChipBtn').textContent.trim(),
                    }
                })
                assert.deepEqual(r, { width, bg, btnText })
                await panel.locator('input[aria-label="HEX"]').click()
                await page.keyboard.press('Control+a')
                await page.keyboard.type('#1565C0FF')
                await panel.locator('.WButtonChipBtn').click()
                await panel.waitFor({ state: 'detached', timeout: 10000 })
                let trg = triggerOf(casename)
                assert.equal(await trg.locator('[style*="background"]').first().evaluate((e) => getComputedStyle(e).backgroundColor), 'rgb(21, 101, 192)')
            })

        })

        it('switch panelMode & theme: 切換後開啟即為所選之版面與配色', async function() {
            await page.evaluate((n) => window.mountExample(n), 'WColorSelect')
            let casename = 'switch panelMode & theme'
            for (let [mode, theme, bg, flat] of [['boxed', 'light', 'rgb(255, 255, 255)', 0], ['boxed', 'dark', 'rgb(38, 39, 42)', 0], ['flat', 'dark', 'rgb(38, 39, 42)', 1]]) {
                await block(casename).scrollIntoViewIfNeeded()
                await block(casename).getByText(mode, { exact: true }).click()
                await block(casename).getByText(theme, { exact: true }).click()
                await triggerOf(casename).click()
                let panel = page.locator('.WPopperFix[state="opened"]')
                await panel.waitFor({ timeout: 10000 })
                assert.deepEqual([(await look(panel)).panel, await panel.locator('.WColorSelectFlatCore').count()], [bg, flat])
                await page.keyboard.press('Escape')
                await panel.waitFor({ state: 'detached', timeout: 10000 })
            }
        })

    })


    describe('焦點外框顏色', function() {

        for (let name of ['WTooltip', 'WPopup']) {

            it(`${name}: 以Tab聚焦時, outlineColorFocus範例之外框為所給之色, 其前一例仍為預設色`, async function() {
                await page.evaluate((n) => window.mountExample(n), name)
                //focusByTab, 聚焦於觸發層之前一個停點後按Tab, 使觸發層以鍵盤取得焦點
                let outline = async (casename) => {
                    let trg = triggerOf(casename)
                    assert.equal(await trg.count(), 1)
                    await trg.scrollIntoViewIfNeeded()
                    await trg.focus()
                    await page.keyboard.press('Shift+Tab')
                    await page.keyboard.press('Tab')
                    return await trg.evaluate((e) => {
                        let c = getComputedStyle(e)
                        return { focused: document.activeElement === e, style: c.outlineStyle, color: c.outlineColor }
                    })
                }
                assert.deepEqual(await outline('outlineColorFocus'), { focused: true, style: 'solid', color: 'rgb(255, 179, 0)' })
                assert.deepEqual(await outline('slot for table & maxWidth'), { focused: true, style: 'solid', color: 'rgb(30, 136, 229)' })
            })

        }

    })


})
