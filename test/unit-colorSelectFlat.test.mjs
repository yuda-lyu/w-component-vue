import path from 'path'
import fs from 'fs'
import assert from 'assert/strict'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'
import { VIEW, ALL_COLORS, settle, mount, openPanel, closePanel, clickConfirm } from './tools/colorSelectPlain.mjs'
import { V, SIZE, mountFlat, openFlat, look, logOf, sliderOf, inputOf, radioOf, iconOf, away, typeInto } from './tools/colorSelectFlat.mjs'
import calcFlatLayout from '../src/js/colorSelectLayout.mjs'
import { light, dark, flatLight } from '../src/js/colorSelectColors.mjs'


//unit-colorSelectFlat: WColorSelect直式版面(panelMode為'flat')之元件層測試: 各props確有作用、配色與給予之判斷、無效值之取值
//  真瀏覽器(headless)掛載, 見test/tools/e2e-entry-colorSelect.mjs; 操作見test/tools/colorSelectFlat.mjs
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(改動前副本、變異副本)


let NAME = 'unit-colorSelectFlat'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null
let FIXTURE = JSON.parse(fs.readFileSync('test/tools/fixture-colorSelectPlain.json', 'utf8'))


//DEFS, 直式版面於兩配色之預設顏色
let DEFS = { light: { ...light, ...flatLight }, dark }


//BADS, 非有效數字
let BADS = [null, undefined, '', ' ', true, NaN, Infinity, 'abc', -1, {}]


describe(NAME, function() {
    this.timeout(60000)

    let bundle = null
    let browser = null
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-colorSelect.mjs', { srcDir: SRC })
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
        page.setDefaultTimeout(10000) //找不到停點時即早失敗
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
            //給予型別不合之值時, Vue開發版之型別檢查訊息不計
            assert.deepEqual({ ...l, error: l.error.filter((c) => !c.includes('Invalid prop')) }, { warn: [], error: [], pageerror: [], external: [] })
        }
    })


    let setProps = async (o) => {
        await page.evaluate((p) => window.setProps(0, p), o)
        await settle(page)
    }

    let unsetProps = async (keys) => {
        await page.evaluate((ks) => window.unsetProps(0, ks), keys)
        await settle(page)
    }

    //css, 元素之計算後樣式, border為最近一層有框線者之框色
    let css = (loc, ...props) => loc.evaluate((e, ps) => {
        let c = window.getComputedStyle(e)
        return ps.map((p) => {
            if (p !== 'border') {
                return c[p]
            }
            let q = e
            while (window.getComputedStyle(q).borderTopStyle === 'none' || window.getComputedStyle(q).borderTopWidth === '0px') {
                q = q.parentElement
            }
            return window.getComputedStyle(q).borderTopColor
        })
    }, props)

    let core = () => page.locator('.WColorSelectFlatCore')
    let itemOf = (name) => page.locator('.WColorSelectFlatCoreItem').filter({ has: page.locator(`input[aria-label="${name}"]`) })
    let eyeOf = () => page.locator('.WColorSelectFlatCoreEyeDropper')
    let blocksOf = () => core().locator('> div').first().locator('> div').last()

    //boxOf, 內容容器之外寬與高, 以及各列與工具列末項之右緣是否超出內容寬
    let boxOf = () => page.evaluate(() => {
        let ct = window.ctOf(0)
        let root = ct.querySelector('.WColorSelectFlatCore')
        let q = ct.getBoundingClientRect()
        let [tool, middle] = root.children //工具列, 中段(其第一列為色域或色票; 中段含左右內距, 故不以其寬為內容寬)
        let tools = Array.from(tool.children).map((e) => e.getBoundingClientRect())
        return { w: q.width, h: q.height, contentWidth: middle.children[0].getBoundingClientRect().width, overflow: ct.scrollWidth - ct.clientWidth, toolOver: Math.max(...tools.map((t) => t.right)) - tool.getBoundingClientRect().right }
    })


    describe('各props確有作用', function() {

        it('全部顏色各給互異之值, 皆呈現於對應處(平時、滑鼠移入、選取、聚焦)', async function() {
            let C = { ...ALL_COLORS, panelBorderColor: '#a00039', btnBorderColor: '#a00036', btnBorderColorHover: '#a00037', btnBorderColorActive: '#a00038' }
            let rgb = (key) => {
                let n = parseInt(C[key].slice(1), 16)
                return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`
            }
            await openFlat(page, C)

            let c0 = await page.evaluate(() => window.colorsOf(0))
            assert.deepEqual([c0.popup, c0.panel, c0.blockBorder, c0.text], [rgb('panelBackgroundColor'), 'rgba(0, 0, 0, 0)', rgb('colorBlockBorderColor'), rgb('colorTextColor')])
            assert.deepEqual(await css(core().locator('xpath=..'), 'borderTopColor'), [rgb('panelBorderColor')])
            assert.deepEqual(await css(blocksOf(), 'borderTopColor'), [rgb('colorBlockBorderColor')])
            for (let i of [0, 1]) {
                assert.deepEqual(await css(page.locator('.WColorSelectFlatCoreGroup').nth(i), 'borderTopColor', 'backgroundColor'), [rgb('borderColor'), rgb('menuBackgroundColor')])
            }

            //切換群組: 圖示與文字各一
            let groups = [
                [itemOf('Color field'), itemOf('Palette'), 'menuIconColor'],
                [radioOf(page, 'RGBA'), radioOf(page, 'HSVA'), 'menuTextColor'],
            ]
            for (let [on, off, key] of groups) {
                assert.deepEqual(await css(on, 'color', 'backgroundColor', 'boxShadow'), [rgb(`${key}Active`), rgb('menuBackgroundColorActive'), `${rgb(`${key}Active`)} 0px -2px 0px 0px inset`])
                assert.deepEqual(await css(off, 'color', 'backgroundColor', 'boxShadow'), [rgb(key), 'rgba(0, 0, 0, 0)', 'none'])
                await off.hover()
                await settle(page)
                assert.deepEqual(await css(off, 'color', 'backgroundColor'), [rgb(`${key}Hover`), rgb('menuBackgroundColorHover')])
                await on.hover()
                await settle(page)
                assert.deepEqual(await css(on, 'color', 'backgroundColor'), [rgb(`${key}Active`), rgb('menuBackgroundColorActive')])
            }
            await away(page)
            assert.deepEqual(await css(itemOf('Palette').locator('path').first(), 'fill'), [rgb('menuIconColor')])

            //取色鈕
            assert.deepEqual([...await css(eyeOf(), 'color'), ...await css(eyeOf().locator('path').first(), 'fill')], [rgb('menuIconColor'), rgb('menuIconColor')])
            await eyeOf().hover()
            await settle(page)
            assert.deepEqual(await css(eyeOf(), 'color'), [rgb('menuIconColorHover')])
            await away(page)

            //輸入框: 數值框與HEX框
            let bgOf = (name) => inputOf(page, name).evaluate((e) => {
                let q = e
                while (window.getComputedStyle(q).backgroundColor === 'rgba(0, 0, 0, 0)') {
                    q = q.parentElement
                }
                return window.getComputedStyle(q).backgroundColor
            })
            for (let name of ['R', 'HEX']) {
                assert.deepEqual([...await css(inputOf(page, name), 'color', 'border'), await bgOf(name)], [rgb('inputTextColor'), rgb('inputBorderColor'), rgb('inputBackgroundColor')], name)
                await inputOf(page, name).hover()
                await settle(page)
                assert.deepEqual([...await css(inputOf(page, name), 'border'), await bgOf(name)], [rgb('inputBorderColorHover'), rgb('inputBackgroundColorHover')], `${name} hover`)
                await inputOf(page, name).click()
                await away(page)
                assert.deepEqual([...await css(inputOf(page, name), 'border'), await bgOf(name)], [rgb('inputBorderColorActive'), rgb('inputBackgroundColorActive')], `${name} focus`)
            }

            //通道標籤與球(移入色見e2e-colorSelectFlat)
            assert.deepEqual(await css(core().getByText('G', { exact: true }), 'color'), [rgb('inputLabelColor')])
            assert.deepEqual(await css(page.locator('.WColorSelectFlatCoreBall').first(), 'backgroundColor'), [rgb('barSliderBackgroundColor')])

            //確認鈕
            let btn = (await page.evaluate(() => window.innerProps(0))).btn
            for (let key of Object.keys(C).filter((k) => k.startsWith('btn'))) {
                assert.equal(btn[key.slice(3, 4).toLowerCase() + key.slice(4)], C[key], key)
            }
        })

        it('尺寸、圖示、文字、圓角與確認鈕設定皆生效', async function() {
            await openFlat(page, {
                size: 200,
                space: 14,
                colorBlockSize: 30,
                colorBlockBorderWidth: 3,
                menuIconHsva: 'M0 0h10v10z',
                menuIconLump: 'M0 0h11v11z',
                menuIconEyeDropper: 'M0 0h12v12z',
                menuIconSize: 24,
                menuBorderRadius: 7,
                menuTextFontSize: '10px',
                inputBorderRadius: 9,
                inputTextFontSize: '11px',
                inputLabelFontSize: '9px',
                panelBorderRadius: 11,
                popupPlacementDist: 23,
                labelContent: 'cs-label',
                cmpZIndex: 4321,
                btnText: 'Pick',
                btnPaddingStyle: { v: 6, h: 20 },
                btnTextFontSize: '13px',
                btnBorderRadius: 12,
                btnShadow: false,
            })
            let box = await boxOf()
            let q = calcFlatLayout({ size: 200, space: 14, colorBlockSize: 30, colorBlockBorderWidth: 3, menuIconSize: 24 })
            assert.deepEqual([box.w, box.contentWidth, q.iconSize, q.blockSize, q.toolHeight], [230, 200, 24, 30, 36])
            assert.deepEqual(await css(blocksOf(), 'width', 'height', 'borderTopWidth'), ['60px', '30px', '3px'])
            let icons = (await page.evaluate(() => window.innerProps(0))).icons
            assert.deepEqual(icons.map((c) => [c.icon, c.size]), [['M0 0h10v10z', 24], ['M0 0h11v11z', 24], ['M0 0h12v12z', 24]])
            assert.deepEqual(await css(page.locator('.WColorSelectFlatCoreGroup').first(), 'borderTopLeftRadius'), ['7px'])
            assert.deepEqual(await css(itemOf('Color field'), 'borderTopLeftRadius', 'width', 'height'), ['5px', '32px', '26px'])
            assert.deepEqual(await css(radioOf(page, 'RGBA'), 'fontSize'), ['10px'])
            assert.deepEqual(await css(inputOf(page, 'R'), 'fontSize'), ['11px'])
            assert.equal(await inputOf(page, 'R').evaluate((e) => {
                let p = e
                while (window.getComputedStyle(p).borderTopWidth === '0px') {
                    p = p.parentElement
                }
                return window.getComputedStyle(p).borderTopLeftRadius
            }), '9px')
            assert.deepEqual(await css(core().getByText('G', { exact: true }), 'fontSize'), ['9px'])
            let pop = await page.evaluate(() => {
                let p = window.panelOf(0)
                let ct = window.ctOf(0)
                let t = document.querySelector('#cs0 .WTooltipTrigger').getBoundingClientRect()
                return {
                    radius: [window.getComputedStyle(ct).borderTopLeftRadius, window.getComputedStyle(ct.parentElement).borderTopLeftRadius],
                    gap: ct.getBoundingClientRect().top - t.bottom,
                    label: p.outerHTML.includes('cs-label'),
                    z: Number(window.getComputedStyle(p).zIndex),
                }
            })
            assert.deepEqual([pop.radius, Math.round(pop.gap), pop.label, pop.z >= 4321 && pop.z < 4400], [['11px', '11px'], 23, true, true], JSON.stringify(pop))
            let btn = (await page.evaluate(() => window.innerProps(0))).btn
            assert.deepEqual([btn.text, btn.paddingStyle, btn.textFontSize, btn.borderRadius, btn.shadow], ['Pick', { v: 6, h: 20 }, '13px', 12, false])
        })

        it('只用於分區版面之props於直式版面無作用: HTML相同', async function() {
            let html = async (props) => {
                await openFlat(page, props)
                //單選群組之name每實例唯一
                return await page.evaluate(() => window.htmlPanel(0).replace(/ name="[^"]*"/g, ''))
            }
            let r0 = await html({})
            assert.ok(r0.includes('WColorSelectFlatCore'))
            assert.equal(await html({ toolBackgroundColor: '#a00001', borderColorHover: '#a00002', borderColorActive: '#a00003', barProgColor: '#a00004', barProgBackgroundColor: '#a00005', barProgHeight: 9, barSliderSize: 19, inputTextWidth: 60, inputTextHeight: 33, inputLabelWidth: 40 }), r0)
        })

        it('圖示、色塊與內容寬於極端值時夾限: 工具列不超出內容寬, 無水平溢出', async function() {
            for (let props of [{ size: 1 }, { size: 60 }, { size: 160 }, { size: 160, colorBlockSize: 200 }, { size: 160, menuIconSize: 200 }, { size: 160, menuIconSize: 200, colorBlockSize: 200, colorBlockBorderWidth: 50 }, { menuIconSize: 60 }]) {
                await openFlat(page, props)
                let box = await boxOf()
                let msg = JSON.stringify([props, box])
                assert.equal(box.contentWidth, calcFlatLayout({ ...SIZE, ...props }).contentWidth, msg)
                assert.ok(box.toolOver <= 0.01 && box.overflow === 0, msg)
                assert.equal(box.w, box.contentWidth + 26, msg)
            }
        })

        for (let theme of ['light', 'dark']) {
            it(`半透明底色: ${theme}時只由彈窗上色一層`, async function() {
                await openFlat(page, { theme, panelBackgroundColor: 'rgba(10,20,30,0.5)' })
                assert.deepEqual(await page.evaluate(() => {
                    let rs = []
                    for (let e = document.querySelector('.WColorSelectFlatCore'); e !== document.body; e = e.parentElement) {
                        let c = window.getComputedStyle(e).backgroundColor
                        if (c !== 'rgba(0, 0, 0, 0)') {
                            rs.push(c)
                        }
                    }
                    return rs
                }), ['rgba(10, 20, 30, 0.5)'])
            })
        }

    })


    describe('配色與顏色之給予', function() {

        let KEYS = Object.keys(light)
        let colorsNow = () => page.evaluate(() => window.innerProps(0).flat.colors)
        let converted = (o) => Object.fromEntries(KEYS.map((k) => [k, o[k] === 'transparent' ? 'rgba(0,0,0,0)' : o[k]]))

        it('執行中依序: 不給、dark、light; 各顏色給值(含恰為預設者)、null、空字串、不給, 每步立即為預期色', async function() {
            await openFlat(page)
            assert.deepEqual(await colorsNow(), converted(DEFS.light))
            await setProps({ theme: 'dark' })
            assert.deepEqual(await colorsNow(), converted(DEFS.dark))
            let given = Object.fromEntries(KEYS.map((k) => [k, light[k]]))
            await setProps(given)
            assert.deepEqual(await colorsNow(), converted(light))
            for (let bad of [null, '']) {
                await setProps(Object.fromEntries(KEYS.map((k) => [k, bad])))
                assert.deepEqual(await colorsNow(), converted(DEFS.dark), JSON.stringify(bad))
                await setProps(given)
                assert.deepEqual(await colorsNow(), converted(light))
            }
            await unsetProps(KEYS)
            assert.deepEqual(await colorsNow(), converted(DEFS.dark))
            await setProps({ theme: 'light' })
            assert.deepEqual(await colorsNow(), converted(DEFS.light))
            assert.deepEqual(await logOf(page), [])
        })

        it('顏色名稱經轉換後使用', async function() {
            await openFlat(page, { panelBackgroundColor: 'blue darken-2', outlineColorFocus: '#ff00aa' })
            assert.equal((await colorsNow()).panelBackgroundColor, '#1976d2')
            assert.equal(await page.evaluate(() => window.colorsOf(0).popup), 'rgb(25, 118, 210)')
        })

    })


    describe('無效值', function() {

        it('panelMode只認flat, 其他值(初始即給)之HTML與未給時逐字相同', async function() {
            await page.setViewportSize(VIEW)
            for (let panelMode of [null, undefined, '', 'Flat', 'flat ', 1, {}]) {
                await mount(page, { list: [{ value: 'rgba(121, 51, 255, 0.53)', panelMode }] })
                await openPanel(page)
                assert.equal(await page.evaluate(() => window.htmlTrigger(0) + window.htmlPanel(0)), FIXTURE.html[0].open, `${panelMode}`)
            }
        })

        it('尺寸類初始即無效者同未給, 執行中由有效改為無效即回到預設', async function() {
            let DEF = { size: 200, space: 10, colorBlockSize: 20, colorBlockBorderWidth: 1, menuIconSize: 20, panelBorderRadius: 4 }
            let keys = Object.keys(DEF)
            let GOOD = { size: 230, space: 12, colorBlockSize: 24, colorBlockBorderWidth: 2, menuIconSize: 22, panelBorderRadius: 9 }
            let view = async () => {
                let ct = core().locator('xpath=..')
                return [await boxOf(), await css(blocksOf(), 'width', 'height', 'borderTopWidth'), await css(itemOf('Palette'), 'width'), await css(ct, 'borderTopLeftRadius')]
            }
            await mount(page, { list: [{ value: V, panelMode: 'flat' }] })
            await openPanel(page)
            let r0 = await view()
            assert.deepEqual(r0, [{ w: 222, h: 446, contentWidth: 200, overflow: 0, toolOver: 0 }, ['40px', '20px', '1px'], ['28px'], ['4px']])
            await setProps(GOOD)
            let r1 = await view()
            assert.deepEqual(r1.slice(1), [['48px', '24px', '2px'], ['30px'], ['9px']])
            for (let bad of BADS) {
                let props = Object.fromEntries(keys.map((k) => [k, bad]))
                await setProps(props)
                assert.deepEqual(await view(), r0, `${bad}`)
                assert.equal(/NaN|undefined|null/.test(await page.evaluate(() => window.htmlPanel(0))), false, `${bad}`)
                await setProps(GOOD)
                assert.deepEqual(await view(), r1, `after ${bad}`)
                await mount(page, { list: [{ value: V, panelMode: 'flat', ...props }] })
                await openPanel(page)
                assert.deepEqual(await view(), r0, `initial ${bad}`)
            }
        })

        it('type只認LUMP, 其他值(初始即給)為色域, 不發出事件', async function() {
            for (let type of [null, '', 'hsva', 1]) {
                await openFlat(page, { type })
                assert.deepEqual([(await look(page)).checked[0], await sliderOf(page, 'Color field').count(), await logOf(page)], ['Color field', 1, []], `${type}`)
            }
        })

        //VALUES, [value, 起始色之HEX, 未改即確認所發出者]
        let VALUES = [
            [null, '#FFFFFF', '#FFFFFF'],
            ['', '#FFFFFF', '#FFFFFF'],
            ['abc', '#FFFFFF', '#FFFFFF'],
            [123, '#FFFFFF', '#FFFFFF'],
            ['#FFF8', '#FFFFFF', '#FFFFFF'],
            ['hsl(120deg,50%,50%)', '#FFFFFF', '#FFFFFF'],
            ['rgb(0 0 0 / 50%)', '#FFFFFF', '#FFFFFF'],
            ['#12', '#121212', '#12'],
            ['rgb(1,2)', '#010200', 'rgb(1,2)'],
            ['rgb', '#000000', 'rgb'],
            ['transparent', '#00000000', 'rgba(0,0,0,0)'],
        ]

        VALUES.forEach(([value, hex, out]) => {

            it(`value為${JSON.stringify(value)}: 面板由${hex}起始, 未改即確認發出一次`, async function() {
                await openFlat(page, { value })
                let r = await look(page)
                assert.deepEqual([r.inputs.HEX, r.blocks[0]], [hex, r.blocks[1]])
                if (['#12', 'rgb(1,2)', 'rgb'].includes(value)) {
                    assert.equal(await page.evaluate(() => window.colorsOf(0).block), r.blocks[0]) //可辨識而非CSS顏色者, 觸發區色塊與彈窗之原色塊同色
                }
                assert.equal(/NaN|undefined|null/.test(await page.evaluate(() => window.htmlPanel(0))), false)
                assert.deepEqual(await logOf(page), [])
                await clickConfirm(page)
                assert.deepEqual(await logOf(page), [{ k: 0, name: 'input', v: out }])
            })

        })

        it('value無效時開啟、改色、點彈窗外, 再開啟仍為白色; 開啟中改為有效值時立即使用', async function() {
            await openFlat(page, { value: 'abc' })
            await typeInto(page, 'R', '9')
            assert.equal((await look(page)).inputs.HEX, '#09FFFF')
            await closePanel(page)
            await openPanel(page)
            assert.equal((await look(page)).inputs.HEX, '#FFFFFF')
            await setProps({ value: '#1565c0' })
            let r = await look(page)
            assert.deepEqual([r.inputs.HEX, r.blocks], ['#1565C0', ['rgb(21, 101, 192)', 'rgb(21, 101, 192)']])
            await setProps({ value: null })
            assert.equal((await look(page)).inputs.HEX, '#FFFFFF')
            assert.deepEqual(await logOf(page), [])
        })

    })


    it('收合時不留內容, 再開啟之停點仍為同一組', async function() {
        await mountFlat(page)
        assert.equal(await core().count(), 0)
        await openPanel(page)
        assert.deepEqual([await core().count(), await iconOf(page, 'Color field').count()], [1, 1])
        await closePanel(page)
        assert.equal(await core().count(), 0)
    })

})
