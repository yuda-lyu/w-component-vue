import path from 'path'
import fs from 'fs'
import assert from 'assert/strict'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'
import { VIEW, ALL_COLORS, CASES, EVENT_CASES, settle, rectOf, mount, openPanel, closePanel, captureHtml, captureEvents, clickIcon, dragField, typeChannel, setNumMode, dragPanelBar, firePointers, clickConfirm, newColor } from './tools/colorSelectPlain.mjs'
import dragMouse from './tools/dragMouse.mjs'
import { light, dark } from '../src/js/colorSelectColors.mjs'


//unit-colorSelect: WColorSelect之元件層測試
//  真瀏覽器(headless)掛載, 見test/tools/e2e-entry-colorSelect.mjs; 守門情境與操作見test/tools/colorSelectPlain.mjs
//  基準test/tools/fixture-colorSelectPlain.json由改動前之src打包紀錄(test/tools/genPlainFixtures.mjs), 只排除逐次產生之屬性與原無作用之_borderColor*三屬性
//    夾具為改前版另套inputTextWidth預設48與觸發區色塊flex-shrink:0後產製, 其餘逐字相同
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(改動前副本、變異副本)


let NAME = 'unit-colorSelect'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null
let FIXTURE = JSON.parse(fs.readFileSync('test/tools/fixture-colorSelectPlain.json', 'utf8'))


//V, 守門情境之顏色
let V = 'rgba(121, 51, 255, 0.53)'


//KEYS, 分區版面使用之顏色props: 表列者扣除僅用於直式版面之panelBorderColor
let KEYS = Object.keys(light).filter((k) => k !== 'panelBorderColor')


//VIA, 各顏色props傳入內層元件之去處: [內層, 內層之prop]; 未列者(觸發區、容器、工具列)以計算後樣式驗
let VIA = {
    menuIconColor: ['icon1', 'color'],
    menuIconColorHover: ['icon1', 'colorHover'],
    menuIconColorActive: ['icon0', 'color'],
    btnRippleColor: ['btn', 'rippleColor'],
}
KEYS.forEach((k) => {
    if (k.startsWith('btn') && !VIA[k]) {
        VIA[k] = ['btn', k.slice(3, 4).toLowerCase() + k.slice(4)]
    }
    else if (/^(borderColor|menuText|menuBackground|input|bar)/.test(k)) {
        VIA[k] = ['input', k]
    }
})


//CSS, 以計算後樣式驗之顏色props: colorsOf之鍵
let CSS = {
    colorBlockBorderColor: ['blockBorder', 'panelBlockBorder'],
    colorTextColor: ['text'],
    toolBackgroundColor: ['tool'],
    borderColor: ['toolBorder'],
}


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
        let r = await openPage(browser, bundle, { viewport: VIEW })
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


    describe('未給新增之props: 與改動前逐字相同', function() {

        CASES.forEach((c, i) => {
            it(`HTML: ${c.name}`, async function() {
                let r = await captureHtml(page, c)
                assert.equal(r.closed, FIXTURE.html[i].closed)
                assert.equal(r.open, FIXTURE.html[i].open)
                assert.deepEqual(logs, { warn: [], error: [], pageerror: [], external: [] })
            })
        })

        EVENT_CASES.forEach((c, i) => {
            it(`事件與待選色: ${c.name}`, async function() {
                let rs = await captureEvents(page, c.props)
                assert.deepEqual(rs, FIXTURE.events[i].steps)
                assert.deepEqual(logs, { warn: [], error: [], pageerror: [], external: [] })
            })
        })

    })


    //cssColor, 顏色字串之計算後寫法, 供與計算後樣式比對
    let cssColor = (c) => page.evaluate((v) => {
        let e = document.createElement('div')
        e.style.color = v
        document.body.appendChild(e)
        let r = window.getComputedStyle(e).color
        e.remove()
        return r
    }, c)

    //converted, convertColor對本檔所用顏色之結果
    let converted = (c) => ({ 'transparent': 'rgba(0,0,0,0)', 'blue darken-2': '#1976d2' }[c] || c)

    //assertColors, 全部顏色props皆為exp所列者: 內層元件所收到之值, 以及觸發區、容器、工具列之計算後樣式; 深色時底色由彈窗上色而容器透明, 淺色時相反
    let assertColors = async (exp, theme, msg) => {
        let { css, inner } = await page.evaluate(() => ({ css: window.colorsOf(0), inner: window.innerProps(0) }))
        let got = {}
        let want = {}
        for (let key of KEYS) {
            want[key] = converted(exp[key])
            if (VIA[key]) {
                let [who, prop] = VIA[key]
                let from = { icon0: inner.icons[0], icon1: inner.icons[1] }[who] || inner[who]
                got[key] = from[prop]
            }
            else if (CSS[key]) {
                want[key] = await cssColor(want[key])
                got[key] = css[CSS[key][0]]
            }
        }
        for (let [key, ns] of Object.entries(CSS)) {
            for (let n of ns) {
                want[n] = await cssColor(converted(exp[key]))
                got[n] = css[n]
            }
        }
        let bg = await cssColor(converted(exp.panelBackgroundColor))
        want.panelBackgroundColor = theme === 'dark' ? [bg, 'rgba(0, 0, 0, 0)', 'dark'] : ['rgb(255, 255, 255)', bg, 'normal']
        got.panelBackgroundColor = [css.popup, css.panel, css.scheme]
        assert.deepEqual(got, want, msg)
        assert.equal(Object.keys(want).length >= KEYS.length, true)
    }

    //apply, 改寫props並等靜止
    let apply = async (o, k = 0) => {
        await page.evaluate(([i, v]) => window.setProps(i, v), [k, o])
        await settle(page)
    }

    //fill, 全部顏色props給同一值
    let fill = (v) => Object.fromEntries(KEYS.map((key) => [key, v]))

    //CUSTOM, 全部顏色props各給互異之值
    let CUSTOM = { ...ALL_COLORS, btnBorderColor: '#a00036', btnBorderColorHover: '#a00037', btnBorderColorActive: '#a00038' }

    let noError = () => {
        assert.deepEqual({ error: logs.error.filter((c) => !c.includes('Invalid prop')), pageerror: logs.pageerror }, { error: [], pageerror: [] })
    }


    describe('配色(theme)與顏色之給予', function() {

        it('自檢: 自訂之顏色涵蓋全部顏色props且互異', async function() {
            assert.deepEqual(Object.keys(CUSTOM).sort(), [...KEYS].sort())
            assert.equal(new Set(Object.values(CUSTOM)).size, KEYS.length)
            assert.deepEqual(KEYS.filter((key) => !VIA[key] && !CSS[key]), ['panelBackgroundColor'])
        })

        it('執行中依序不給、dark、light、dark、null、dark、空字串、dark、不給, 每步立即為該配色之全部顏色', async function() {
            await mount(page, { list: [{ value: V }] })
            await openPanel(page)
            await assertColors(light, 'light', 'unset')
            for (let t of ['light', null, '']) {
                await apply({ theme: 'dark' })
                await assertColors(dark, 'dark', `dark before ${t}`)
                await apply({ theme: t })
                await assertColors(light, 'light', `${t}`)
            }
            await apply({ theme: 'dark' })
            await page.evaluate(() => window.unsetProps(0, ['theme']))
            await settle(page)
            await assertColors(light, 'light', 'unset again')
            assert.deepEqual(await page.evaluate(() => window.log), [])
            assert.deepEqual(logs, { warn: [], error: [], pageerror: [], external: [] })
        })

        it('theme只認dark, 其他值(初始即給)之HTML與未給時逐字相同', async function() {
            for (let t of ['light', null, '', 'Dark', 'DARK', ' dark', 1, true, {}]) {
                let r = await captureHtml(page, { name: '', props: { value: V, theme: t } })
                assert.equal(r.closed, FIXTURE.html[0].closed, `${t}`)
                assert.equal(r.open, FIXTURE.html[0].open, `${t}`)
            }
            noError()
        })

        for (let [theme, def] of [['light', light], ['dark', dark]]) {

            it(`${theme}: 全部顏色執行中由有效改為null、空字串、數字、物件、不給皆回到預設, 再給有效值即生效`, async function() {
                await mount(page, { list: [{ value: V, theme, ...CUSTOM }] })
                await openPanel(page)
                await assertColors(CUSTOM, theme, 'custom')
                for (let bad of [null, '', 123, {}]) {
                    await apply(fill(bad))
                    await assertColors(def, theme, JSON.stringify(bad))
                    await apply(CUSTOM)
                    await assertColors(CUSTOM, theme, `custom after ${JSON.stringify(bad)}`)
                }
                await page.evaluate((ks) => window.unsetProps(0, ks), KEYS)
                await settle(page)
                await assertColors(def, theme, 'unset')
                assert.deepEqual(await page.evaluate(() => window.log), [])
                noError()
            })

            it(`${theme}: 顏色初始即無效者同未給`, async function() {
                for (let bad of [null, '', 123]) {
                    await mount(page, { list: [{ value: V, theme, ...fill(bad) }] })
                    await openPanel(page)
                    await assertColors(def, theme, JSON.stringify(bad))
                }
                noError()
            })

            it(`${theme}: 顏色名稱經轉換後使用`, async function() {
                await mount(page, { list: [{ value: V, theme, ...fill('blue darken-2') }] })
                await openPanel(page)
                await assertColors(fill('blue darken-2'), theme)
            })

        }

        it('深色時所給之值恰為淺色預設者仍算給予', async function() {
            let give = Object.fromEntries(KEYS.map((key) => [key, light[key]]))
            await mount(page, { list: [{ value: V, theme: 'dark', ...give }] })
            await openPanel(page)
            await assertColors(light, 'dark')
        })

        it('淺色時全部顏色皆給預設值, HTML與未給時逐字相同', async function() {
            let give = Object.fromEntries(KEYS.map((key) => [key, light[key]]))
            let r = await captureHtml(page, { name: '', props: { value: V, theme: 'light', outlineColorFocus: '#1e88e5', ...give } })
            assert.equal(r.closed, FIXTURE.html[0].closed)
            assert.equal(r.open, FIXTURE.html[0].open)
        })

        it('半透明底色: 深色時只由彈窗上色一層', async function() {
            await mount(page, { list: [{ value: V, theme: 'dark', panelBackgroundColor: 'rgba(10, 20, 30, 0.5)' }] })
            await openPanel(page)
            let c = await page.evaluate(() => window.colorsOf(0))
            assert.deepEqual([c.popup, c.panel], ['rgba(10, 20, 30, 0.5)', 'rgba(0, 0, 0, 0)'])
        })

        it('同頁兩個實例配色與顏色互不影響', async function() {
            await mount(page, { list: [{ value: V, theme: 'dark', outlineColorFocus: '#ff0000' }, { value: V, colorTextColor: '#a00002' }, { value: V }] })
            let cs = await page.evaluate(() => [0, 1, 2].map((k) => window.colorsOf(k).text))
            assert.deepEqual(cs, ['rgb(236, 236, 238)', 'rgb(160, 0, 2)', 'rgb(0, 0, 0)'])
            let os = []
            for (let i = 0; i < 3; i++) {
                await page.keyboard.press('Tab')
                os.push(await page.evaluate((k) => window.colorsOf(k).outline, i))
            }
            assert.deepEqual(os, ['rgb(255, 0, 0)', 'rgb(30, 136, 229)', 'rgb(30, 136, 229)'])
        })

        it('確認鈕邊框: 平時、滑鼠移入依btnBorderColor、btnBorderColorHover呈現', async function() {
            await mount(page, { list: [{ value: V, btnBorderColor: '#a00036', btnBorderColorHover: '#a00037', btnBorderColorActive: '#a00038' }] })
            await openPanel(page)
            let look = () => page.evaluate(() => {
                let bs = window.panelOf(0).querySelectorAll('.WButtonChipBtn')
                let e = bs[bs.length - 1]
                let q = e.getBoundingClientRect()
                let b = [e, ...e.querySelectorAll('*')].find((c) => c.style.borderStyle === 'solid')
                return { x: q.left + q.width / 2, y: q.top + q.height / 2, c: window.getComputedStyle(b).borderTopColor }
            })
            let r = await look()
            assert.equal(r.c, 'rgb(160, 0, 54)')
            await page.mouse.move(r.x, r.y)
            await settle(page)
            await page.waitForFunction(() => {
                let bs = window.panelOf(0).querySelectorAll('.WButtonChipBtn')
                let e = bs[bs.length - 1]
                let b = [e, ...e.querySelectorAll('*')].find((c) => c.style.borderStyle === 'solid')
                return window.getComputedStyle(b).borderTopColor === 'rgb(160, 0, 55)'
            }, null, { timeout: 5000 })
        })

        //btnLook, 確認鈕中心座標與其計算後顏色
        let btnLook = () => page.evaluate(() => {
            let bs = window.panelOf(0).querySelectorAll('.WButtonChipBtn')
            let e = bs[bs.length - 1]
            let q = e.getBoundingClientRect()
            let all = [e, ...e.querySelectorAll('*')]
            let css = (v) => window.getComputedStyle(v)
            return {
                at: [q.left + q.width / 2, q.top + q.height / 2],
                look: [css(all.find((c) => c.style.borderStyle === 'solid')).borderTopColor, css(all.find((c) => c.style.color)).color, css(e).backgroundColor],
                shadow: css(e).boxShadow,
            }
        })

        //BTN, 確認鈕各態之顏色(邊框、文字、底), 互異
        let BTN = {
            btnBorderColor: '#a00036',
            btnTextColor: '#a00030',
            btnBackgroundColor: '#ffd033',
            btnBorderColorHover: '#a00037',
            btnTextColorHover: '#a00031',
            btnBackgroundColorHover: '#ffd034',
            btnBorderColorActive: '#a00038',
            btnTextColorActive: '#a00032',
            btnBackgroundColorActive: '#ffd035',
        }
        let NORMAL = ['rgb(160, 0, 54)', 'rgb(160, 0, 48)', 'rgb(255, 208, 51)']
        let HOVER = ['rgb(160, 0, 55)', 'rgb(160, 0, 49)', 'rgb(255, 208, 52)']
        let ACTIVE = ['rgb(160, 0, 56)', 'rgb(160, 0, 50)', 'rgb(255, 208, 53)']

        //toBtn, 展開並移至確認鈕
        let toBtn = async (props = {}) => {
            await mount(page, { list: [{ value: V, ...BTN, ...props }] })
            await openPanel(page)
            let r = await btnLook()
            await page.mouse.move(...r.at)
            await settle(page)
            return r
        }

        for (let panelMode of ['boxed', 'flat']) {

            it(`確認鈕(${panelMode}): 按住期間三色皆為Active, 陰影不變; 於鈕上放開即確認`, async function() {
                let r = await toBtn({ panelMode })
                assert.deepEqual(r.look, NORMAL)
                assert.deepEqual((await btnLook()).look, HOVER)
                await page.mouse.down()
                await settle(page)
                let p = await btnLook()
                assert.deepEqual([p.look, p.shadow], [ACTIVE, r.shadow])
                await page.mouse.up()
                await page.waitForFunction(() => window.panelOf(0).getAttribute('state') === 'hidden', null, { timeout: 10000 })
                assert.deepEqual((await page.evaluate(() => window.log)).map((e) => e.name), ['input'])
                await openPanel(page)
                assert.deepEqual((await btnLook()).look, NORMAL)
            })

            it(`確認鈕(${panelMode}): 按住移出即還原而不確認, 於鈕外放開後再移入為Hover`, async function() {
                let r = await toBtn({ panelMode })
                await page.mouse.down()
                await settle(page)
                assert.deepEqual((await btnLook()).look, ACTIVE)
                await page.mouse.move(5, 5)
                await settle(page)
                assert.deepEqual((await btnLook()).look, NORMAL)
                await page.mouse.move(...r.at)
                await settle(page)
                assert.deepEqual((await btnLook()).look, HOVER)
                await page.mouse.move(5, 5)
                await page.mouse.up()
                await page.mouse.move(...r.at)
                await settle(page)
                assert.deepEqual((await btnLook()).look, HOVER)
                assert.deepEqual(await page.evaluate(() => window.log), [])
            })

            it(`確認鈕(${panelMode}): 右鍵與鍵盤按下不改用Active; 系統取消手勢時還原, 他指之放開與取消不影響`, async function() {
                await toBtn({ panelMode })
                await page.mouse.down({ button: 'right' })
                await settle(page)
                assert.deepEqual((await btnLook()).look, HOVER)
                await page.mouse.up({ button: 'right' })
                await page.mouse.down()
                await settle(page)
                assert.deepEqual((await btnLook()).look, ACTIVE)
                //cancel, 滑鼠之pointerId恆為1
                let cancel = async (name, pointerId) => {
                    await page.evaluate(([n, id]) => window.dispatchEvent(new PointerEvent(n, { pointerId: id })), [name, pointerId])
                    await settle(page)
                }
                await cancel('pointercancel', 12)
                await cancel('pointerup', 12)
                assert.deepEqual((await btnLook()).look, ACTIVE)
                await cancel('pointercancel', 1)
                assert.deepEqual((await btnLook()).look, HOVER)
                await page.mouse.move(5, 5)
                await page.mouse.up()
                await page.evaluate(() => {
                    let bs = window.panelOf(0).querySelectorAll('.WButtonChipBtn')
                    bs[bs.length - 1].focus()
                })
                await page.keyboard.down('Enter')
                await settle(page)
                assert.deepEqual((await btnLook()).look, NORMAL)
                await page.keyboard.up('Enter')
                await page.waitForFunction(() => window.panelOf(0).getAttribute('state') === 'hidden', null, { timeout: 10000 })
            })

        }

        it('確認鈕: 按住時彈窗收合或元件銷毀皆結束按住, 再開啟時為平時之顏色', async function() {
            await toBtn()
            await page.mouse.down()
            await settle(page)
            assert.equal(await page.evaluate(() => window.vm.$refs.cs[0].btnPressed), true)
            await page.keyboard.press('Escape')
            await page.waitForFunction(() => window.panelOf(0).getAttribute('state') === 'hidden', null, { timeout: 10000 })
            assert.equal(await page.evaluate(() => window.vm.$refs.cs[0].btnPressed), false)
            await page.mouse.up()
            await openPanel(page)
            let r = await btnLook()
            assert.deepEqual(r.look, NORMAL)
            await page.mouse.move(...r.at)
            await page.mouse.down()
            let b = await page.evaluate(async () => {
                let vm = window.vm.$refs.cs[0]
                let b0 = vm.btnPressed
                window.vm.alive = false
                await window.vm.$nextTick()
                return [b0, vm.btnPressed]
            })
            assert.deepEqual(b, [true, false])
            await page.mouse.up()
            noError()
        })

        for (let [theme, def] of [['light', light], ['dark', dark]]) {
            it(`確認鈕: ${theme}未給顏色時, 按住期間為顏色表之Active欄`, async function() {
                await toBtn({ theme, ...Object.fromEntries(Object.keys(BTN).map((key) => [key, undefined])) })
                await page.mouse.down()
                await settle(page)
                let want = [await cssColor('transparent'), await cssColor(def.btnTextColorActive), await cssColor(def.btnBackgroundColorActive)]
                assert.deepEqual((await btnLook()).look, want)
                await page.mouse.move(5, 5)
                await page.mouse.up()
            })
        }

        it('切換theme時待選色、選色方式、編輯中之文字與焦點不變', async function() {
            await mount(page, { list: [{ value: V }] })
            await openPanel(page)
            await dragField(page, 0.2, 0.3, 0.75, 0.5)
            let input = await page.evaluate(() => {
                let q = window.panelOf(0).querySelectorAll('input')[1].getBoundingClientRect()
                return [q.left + q.width / 2, q.top + q.height / 2]
            })
            await page.mouse.click(...input)
            await page.keyboard.press('Control+a')
            await page.keyboard.type('7')
            await settle(page)
            let look = () => page.evaluate(() => ({
                now: window.colorsOf(0).panelBlocks,
                texts: Array.from(window.panelOf(0).querySelectorAll('input')).map((e) => e.value),
                focus: Array.from(window.panelOf(0).querySelectorAll('input')).indexOf(document.activeElement),
                log: window.log,
            }))
            let r0 = await look()
            assert.equal(r0.focus, 1)
            assert.equal(r0.texts[1], '7')
            assert.notEqual(r0.now[0], r0.now[1])
            await apply({ theme: 'dark' })
            assert.deepEqual(await look(), r0)
            await apply({ theme: 'light' })
            assert.deepEqual(await look(), r0)
        })

    })


    describe('尺寸與內距之取值', function() {

        let DEF = { size: 200, space: 10, colorBlockSize: 20 }
        let BADS = [null, undefined, '', ' ', true, NaN, Infinity, 'abc', -1, {}]

        it('size、space、colorBlockSize初始即無效者, HTML與未給時逐字相同', async function() {
            for (let bad of [...BADS, 'zero']) {
                let props = { value: V }
                Object.keys(DEF).forEach((key) => {
                    props[key] = bad
                })
                if (bad === 'zero') {
                    //0只對size無效
                    props = { value: V, size: 0 }
                }
                let r = await captureHtml(page, { name: '', props })
                assert.equal(r.closed, FIXTURE.html[0].closed, `${bad}`)
                assert.equal(r.open, FIXTURE.html[0].open, `${bad}`)
            }
            noError()
        })

        it('執行中由有效改為無效即回到預設, 再給有效值即生效; 數字字串同該數字', async function() {
            await mount(page, { list: [{ value: V }] })
            await openPanel(page)
            let look = async () => {
                let r = await page.evaluate(() => {
                    let c = window.colorsOf(0)
                    let p = window.innerProps(0)
                    return { block: c.blockSize, panelBlock: c.panelBlockSize, pad: c.toolPadding, panel: p.panel.size, input: p.input.size }
                })
                return r
            }
            let at = (size, space, block) => ({ block: `${block}px/${block}px`, panelBlock: `${block}px`, pad: `${space}px`, panel: size, input: Math.max(size - 22, 0) })
            assert.deepEqual(await look(), at(200, 10, 20))
            for (let bad of [null, '', NaN, 'abc', -5]) {
                await apply({ size: 260, space: 14, colorBlockSize: 26 })
                assert.deepEqual(await look(), at(260, 14, 26))
                await apply({ size: bad, space: bad, colorBlockSize: bad })
                assert.deepEqual(await look(), at(200, 10, 20), `${bad}`)
            }
            await apply({ size: '260', space: '14', colorBlockSize: '26' })
            assert.deepEqual(await look(), at(260, 14, 26))
            await apply({ size: 1, space: 0, colorBlockSize: 0 })
            //色塊為0時觸發區之計算後寬高為左右框線各1px之和
            assert.deepEqual(await look(), { ...at(1, 0, 0), block: '2px/2px' })
            let h = await page.evaluate(() => window.htmlTrigger(0) + window.htmlPanel(0))
            assert.equal(/NaN|undefined|null/.test(h), false)
            assert.deepEqual(await page.evaluate(() => window.log), [])
            noError()
        })

        it('btnPaddingStyle: 未給或非物件者為上下1、左右5; 給{}為四邊0; 部分鍵值照給予者', async function() {
            let look = () => page.evaluate(() => {
                let bs = window.panelOf(0).querySelectorAll('.WButtonChipBtn')
                let e = bs[bs.length - 1]
                let b = [e, ...e.querySelectorAll('*')].find((c) => c.style.borderStyle === 'solid')
                let s = window.getComputedStyle(b)
                //取至小數3位: 內距有過場, 末尾之計算後值可為1e-7之類
                return [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map((c) => `${Number(parseFloat(c).toFixed(3))}px`).join(' ')
            })
            await mount(page, { list: [{ value: V }] })
            await openPanel(page)
            assert.equal(await look(), '1px 5px 1px 5px')
            for (let bad of [null, '', 5, []]) {
                await apply({ btnPaddingStyle: {} })
                assert.equal(await look(), '0px 0px 0px 0px')
                await apply({ btnPaddingStyle: bad })
                assert.equal(await look(), '1px 5px 1px 5px', `${JSON.stringify(bad)}`)
            }
            await apply({ btnPaddingStyle: { v: 3, h: 9 } })
            assert.equal(await look(), '3px 9px 3px 9px')
            noError()
        })

    })


    describe('選擇區之多指操作與改變尺寸', function() {

        //F519E1之hsv非整數, 只調透明度而rgb改變時即可辨別
        let ROWS = {
            field: { from: '#F519E1', to: [0.9, 0.1], at: [0.9, 0.1], pending: 'rgba(229, 22, 212, 1)' }, //h為305、s為0.9、v為0.9
            hue: { from: '#F519E1', to: [0.9], at: [0.9, 0], pending: 'rgba(245, 25, 157, 1)' }, //h為324
            alpha: { from: '#F519E1', to: [0.9], at: [0.9, 0], pending: 'rgba(245, 25, 225, 0.9)' }, //rgb不變
        }

        //SECONDS, 第一指按住期間另一指標之動作
        let SECONDS = [
            ['無', 'f1', []],
            ['第二指於空白處按下並放開', 'f1', [['f2', 'down', 'blank'], ['f2', 'up', 'blank']]],
            ['第二指於空白處按下並被系統取消', 'f1', [['f2', 'down', 'blank'], ['f2', 'cancel', 'blank']]],
            ['第二指觸到透明度列並放開', 'f1', [['f2', 'down', 'alpha', 0.3], ['f2', 'up', 'alpha', 0.3]]],
            ['觸控筆拖曳時手掌落下並被系統取消', 'pen', [['palm', 'down', 'blank'], ['palm', 'cancel', 'blank']]],
        ]

        //assertSame, 待選色為pending, 其與選擇區之顏色相同(只調透明度者, 選擇區以取整之hsv組色, 故只比透明度), 確認後發出者即待選色
        let assertSame = async (pending, onlyAlpha) => {
            let area = await page.evaluate(() => window.areaOf(0))
            let pick = (c) => (onlyAlpha ? c.match(/[\d.]+(?=\)$)/)[0] : c)
            assert.equal(pick(area.color), pick(pending))
            assert.equal(await newColor(page), await cssColor(pending))
            await clickConfirm(page)
            assert.deepEqual(await page.evaluate(() => window.log), [{ k: 0, name: 'input', v: pending }])
            noError()
            return area
        }

        for (let [row, name] of [['field', '色域'], ['hue', '色相'], ['alpha', '透明度']]) {
            for (let [title, who, steps] of SECONDS) {

                it(`拖${name}途中另一指標之動作(${title}): 其後之拖曳仍有效, 送出值與選擇區一致`, async function() {
                    let { from, to, at, pending } = ROWS[row]
                    await mount(page, { list: [{ value: from }] })
                    await openPanel(page)
                    await firePointers(page, [[who, 'down', row, 0.5, 0.5], ...steps, [who, 'move', row, ...to], [who, 'up', row, ...to]])
                    let toAlpha = title.includes('透明度') && row !== 'alpha'
                    let area = await assertSame(toAlpha ? pending.replace('1)', '0.3)') : pending, row === 'alpha')
                    assert.deepEqual(area.at[['field', 'hue', 'alpha'].indexOf(row)], at)
                })

            }
        }

        it('兩指同時調整: 第一指先放開而第二指續拖, 或拖透明度時第二指改色域與色相, 送出值皆與選擇區一致', async function() {
            let runs = [
                [[['f1', 'down', 'field'], ['f2', 'down', 'hue', 0.3], ['f1', 'up', 'field'], ['f2', 'move', 'hue', 0.6], ['f2', 'up', 'hue', 0.6]], 'rgba(64, 90, 128, 1)'], //h為216、s為0.5、v為0.5
                [[['f1', 'down', 'alpha', 0.5], ['f2', 'down', 'field', 0.3, 0.3], ['f2', 'up', 'field', 0.3, 0.3], ['f1', 'move', 'alpha', 0.9], ['f1', 'up', 'alpha', 0.9]], 'rgba(179, 125, 175, 0.9)'], //h為305、s為0.3、v為0.7
                [[['f1', 'down', 'alpha', 0.5], ['f2', 'down', 'hue', 0.3], ['f2', 'up', 'hue', 0.3], ['f1', 'move', 'alpha', 0.9], ['f1', 'up', 'alpha', 0.9]], 'rgba(69, 245, 25, 0.9)'], //h為108、s為0.9、v為0.96
            ]
            for (let [steps, pending] of runs) {
                await mount(page, { list: [{ value: '#F519E1' }] })
                await openPanel(page)
                await firePointers(page, steps)
                await assertSame(pending)
            }
        })

        it('調過色域後再只調透明度, 以及調過透明度後再調色域: 前者rgb不變, 後者取整個顏色', async function() {
            await mount(page, { list: [{ value: '#F519E1' }] })
            await openPanel(page)
            await firePointers(page, [['f1', 'down', 'alpha', 0.4], ['f1', 'up', 'alpha', 0.4]])
            assert.equal(await newColor(page), 'rgba(245, 25, 225, 0.4)')
            await firePointers(page, [['f1', 'down', 'field', 0.9, 0.1], ['f1', 'up', 'field', 0.9, 0.1]])
            assert.equal(await newColor(page), 'rgba(229, 22, 212, 0.4)')
            await typeChannel(page, 2, '213')
            await firePointers(page, [['f1', 'down', 'alpha', 0.8], ['f1', 'up', 'alpha', 0.8]])
            assert.equal(await newColor(page), 'rgba(229, 22, 213, 0.8)')
            noError()
        })

        for (let [name, who0, who1] of [['觸控', 'f1', 'f3'], ['滑鼠', 'mouse', 'mouse'], ['觸控筆', 'pen', 'pen']]) {

            it(`${name}調色相而放開事件遺失, 其後只調透明度: rgb不變, 放開後即非按住`, async function() {
                await mount(page, { list: [{ value: '#F519E1' }] })
                await openPanel(page)
                await firePointers(page, [[who0, 'down', 'hue', 0.5]])
                await apply({ value: 'rgba(245, 25, 225, 0.8)' })
                await firePointers(page, [[who1, 'down', 'alpha', 0.5]])
                assert.equal(await newColor(page), 'rgba(245, 25, 225, 0.5)')
                await firePointers(page, [[who1, 'up', 'alpha', 0.5]])
                assert.equal(await page.evaluate(() => window.vm.$refs.cs[0].panelPressed), false)
                await clickConfirm(page)
                assert.deepEqual(await page.evaluate(() => window.log), [{ k: 0, name: 'input', v: 'rgba(245, 25, 225, 0.5)' }])
                noError()
            })

        }

        for (let [a, b] of [[260, 200], [200, 260], [200, 120]]) {

            it(`點色域後size由${a}改為${b}, 再點同一色相: 待選色與游標皆不變`, async function() {
                await mount(page, { list: [{ value: '#336699', size: a }] })
                await openPanel(page)
                await firePointers(page, [['f1', 'down', 'field', 0.4, 0.6], ['f1', 'up', 'field', 0.4, 0.6]])
                let color = 'rgba(61, 81, 102, 1)' //h為210、s為0.4、v為0.4
                let r0 = { color, at: [[0.4, 0.6], [0.58, 0], [1, 0]] }
                assert.deepEqual(await page.evaluate(() => window.areaOf(0)), r0)
                await apply({ size: b })
                assert.deepEqual(await page.evaluate(() => window.areaOf(0)), r0)
                assert.equal(await newColor(page), await cssColor(color))
                await firePointers(page, [['f1', 'down', 'hue', 210 / 360], ['f1', 'up', 'hue', 210 / 360]])
                assert.deepEqual(await page.evaluate(() => window.areaOf(0)), r0)
                assert.equal(await newColor(page), await cssColor(color))
                noError()
            })

        }

    })


    describe('數值之換算', function() {

        //texts, 數值框之顯示文字: 前4個為RGBA, 後4個為HSVA
        let texts = () => page.evaluate(() => Array.from(window.panelOf(0).querySelectorAll('input')).map((e) => e.value))
        let start = async (value, mode) => {
            await mount(page, { list: [{ value }] })
            await openPanel(page)
            if (mode) {
                await setNumMode(page, mode)
            }
        }

        //alphaNear, 待選色之rgb不變而透明度為指標所在處(選擇區之滑桿不取整至2位小數)
        let alphaNear = async (a) => {
            let c = await newColor(page)
            let m = /^rgba\(245, 25, 225, ([\d.]+)\)$/.exec(c)
            assert.ok(m && Math.abs(Number(m[1]) - a) <= 0.01, c)
        }

        for (let value of ['#F519E1', 'rgba(245, 25, 225, 0.53)']) {

            it(`${value}: 只調透明度(選擇區之滑桿、數值框)時rgb不變`, async function() {
                await start(value)
                await dragPanelBar(page, 1, 0.3)
                await alphaNear(0.3)
                await typeChannel(page, 3, '0.7')
                assert.equal(await newColor(page), 'rgba(245, 25, 225, 0.7)')
                await dragPanelBar(page, 1, 0.6)
                await alphaNear(0.6)
                noError()
            })

        }

        for (let value of ['#F519E1', '#1565c0', 'rgba(121, 51, 255, 0.53)']) {

            it(`${value}: 開啟中改變size時待選色不變, 未改即確認發出原字串`, async function() {
                await start(value)
                for (let size of [260, 230, 200]) {
                    await apply({ size })
                    let c = await page.evaluate(() => window.colorsOf(0).panelBlocks)
                    assert.equal(c[1], c[0], `${size}`)
                }
                await clickConfirm(page)
                assert.deepEqual(await page.evaluate(() => window.log), [{ k: 0, name: 'input', v: value }])
                noError()
            })

        }

        it('HSVA模式: 打入之值不被改寫, 其他三值亦不變', async function() {
            await start('#F2F0F1', 'HSVA')
            let r0 = (await texts()).slice(4)
            for (let [i, text] of [[4, '123'], [5, '0.33'], [6, '0.47'], [7, '0.05']]) {
                await typeChannel(page, i, text)
                r0[i - 4] = text
                assert.deepEqual((await texts()).slice(4), r0, `after ${text}`)
                await page.keyboard.press('Tab')
                await settle(page)
                assert.deepEqual((await texts()).slice(4), r0, `after leaving ${text}`)
            }
            //獨立算式: h為123、s為0.33、v為0.47
            assert.equal(await newColor(page), 'rgba(80, 120, 82, 0.05)')
            noError()
        })

        for (let [mode, i] of [['RGBA', 3], ['HSVA', 7]]) {

            it(`${mode}模式: 打入之透明度保留至3位小數, 滑桿為2位`, async function() {
                await start('#3366CC', mode)
                for (let [text, after] of [['0.565', '0.565'], ['0.004', '0.004'], ['0.12345', '0.123'], ['0.9996', '1']]) {
                    await typeChannel(page, i, text)
                    assert.equal(await newColor(page), await cssColor(`rgba(51, 102, 204, ${after})`)) //瀏覽器回報之透明度已量化, 故兩邊皆取計算後寫法; 3位小數由其後之文字驗證
                    await page.keyboard.press('Tab')
                    await settle(page)
                    assert.equal((await texts())[i], after, text)
                }
                let q = await rectOf(page, '[style*="touch-action: none"]', 3 + i)
                await dragMouse(page, [q.x + q.w / 2, q.y + q.h / 2], [q.x + q.w * 0.37, q.y + q.h / 2])
                await settle(page)
                assert.match((await texts())[i], /^0\.3\d?$/)
                noError()
            })

        }

        it('HSVA模式: h顯示整數, s、v至多3位小數', async function() {
            await start('#F519E1', 'HSVA')
            //獨立算式: h為300+60*20/220, s為220/245, v為245/255
            assert.deepEqual((await texts()).slice(4), ['305', '0.898', '0.961', '1'])
            noError()
        })

        for (let [mode, i0, maxs] of [['RGBA', 0, ['255', '255', '255', '1']], ['HSVA', 4, ['360', '1', '1', '1']]]) {

            it(`${mode}模式: 數值區每條滑桿拖到兩端外為上限與0, 其他三值不變`, async function() {
                await start('#3366CC', mode)
                let r0 = (await texts()).slice(i0, i0 + 4)
                for (let i = 0; i < 4; i++) {
                    let q = await rectOf(page, '[style*="touch-action: none"]', 3 + i0 + i) //前3個為選擇區之色域、色相、透明度
                    assert.ok(q.w > 50, JSON.stringify(q))
                    for (let [fx, text] of [[1.3, maxs[i]], [-0.3, '0']]) {
                        await dragMouse(page, [q.x + q.w / 2, q.y + q.h / 2], [q.x + fx * q.w, q.y + q.h / 2])
                        await page.mouse.move(795, 695)
                        await settle(page)
                        r0[i] = text
                        assert.deepEqual((await texts()).slice(i0, i0 + 4), r0, `${mode[i]} ${fx}`)
                    }
                }
                noError()
            })

        }

        it('灰階時改色相: 顏色不變而色相保留, 其後改飽和度即為該色相', async function() {
            await start('#808080', 'HSVA')
            await typeChannel(page, 4, '30')
            assert.deepEqual([await newColor(page), (await texts())[4]], ['rgb(128, 128, 128)', '30'])
            await typeChannel(page, 5, '1')
            assert.equal(await newColor(page), 'rgb(128, 64, 0)')
            noError()
        })

        it('由選擇區拖成灰階或黑色, 或由數值框打成灰階: 數值區之色相保留, 其後加回飽和度即為該色相', async function() {
            await start('#3366CC', 'HSVA')
            await firePointers(page, [['f1', 'down', 'field', 0, 0.5], ['f1', 'up', 'field', 0, 0.5]])
            assert.deepEqual([await newColor(page), ...(await texts()).slice(4, 6)], ['rgb(128, 128, 128)', '220', '0'])
            await typeChannel(page, 5, '1')
            assert.equal((await texts())[4], '220')
            assert.equal(await newColor(page), 'rgb(0, 43, 128)')
            await firePointers(page, [['f1', 'down', 'field', 0.5, 1], ['f1', 'up', 'field', 0.5, 1]])
            assert.deepEqual([await newColor(page), (await texts())[4], (await texts())[6]], ['rgb(0, 0, 0)', '220', '0'])

            await start('#3366CC')
            await typeChannel(page, 0, '204')
            await typeChannel(page, 1, '204')
            assert.equal(await newColor(page), 'rgb(204, 204, 204)')
            await setNumMode(page, 'HSVA')
            assert.deepEqual((await texts()).slice(4, 6), ['300', '0'])
            await typeChannel(page, 5, '1')
            assert.equal(await newColor(page), 'rgb(204, 0, 204)')
            noError()
        })

        //BAD_TEXTS, [輸入, 打完之R, 離焦後之顯示]; 起始R為51
        for (let [text, n] of [['300', 255], ['-5', 0], ['abc', 51], ['-', 51], ['12.', 12]]) {

            it(`打入${text}: 不拋錯, 文字照所打, 超界者夾限、無效者不改色, 離焦後顯示目前值`, async function() {
                await start('#3366CC')
                await typeChannel(page, 0, text)
                assert.deepEqual([(await texts())[0], await newColor(page)], [text, `rgb(${n}, 102, 204)`])
                await page.keyboard.press('Tab')
                await settle(page)
                assert.deepEqual([(await texts())[0], await newColor(page)], [`${n}`, `rgb(${n}, 102, 204)`])
                noError()
            })

        }

        it('HSVA與A亦夾限: 超界者取上限', async function() {
            await start('#3366CC', 'HSVA')
            for (let [i, text, after] of [[4, '400', '360'], [5, '2', '1'], [6, '-1', '0'], [7, '9', '1']]) {
                await typeChannel(page, i, text)
                await page.keyboard.press('Enter')
                await settle(page)
                assert.equal((await texts())[i], after, text)
            }
            noError()
        })

    })


    describe('無效之type與value', function() {

        //view, 目前之選色區: 色域或色票
        let view = () => page.evaluate(() => {
            let p = window.panelOf(0)
            let shown = (e) => e.getBoundingClientRect().width > 0
            let r = []
            //色域之高逾100px, 兩種選色區皆有之透明度滑桿則僅20餘px
            if (Array.from(p.querySelectorAll('[style*="touch-action: none"]')).some((e) => e.getBoundingClientRect().height > 100)) {
                r.push('HSVA')
            }
            if (Array.from(p.querySelectorAll('polygon')).some(shown)) {
                r.push('LUMP')
            }
            return r.join('+')
        })

        it('type只認LUMP, 其他值(初始即給)之HTML與HSVA逐字相同', async function() {
            for (let t of [null, '', 'hsva', 'lump', 'LUMP ', 1, {}]) {
                let r = await captureHtml(page, { name: '', props: { value: V, type: t } })
                assert.equal(r.open, FIXTURE.html[0].open, `${t}`)
                assert.deepEqual(await page.evaluate(() => window.log), [])
            }
            noError()
        })

        it('執行中type由LUMP改為無效值即為HSVA, 再改回LUMP即為色票, 皆不發出事件', async function() {
            await mount(page, { list: [{ value: V, type: 'LUMP' }] })
            await openPanel(page)
            assert.equal(await view(), 'LUMP')
            for (let t of [null, '', 'lump', 0]) {
                await apply({ type: t })
                assert.equal(await view(), 'HSVA', `${t}`)
                await apply({ type: 'LUMP' })
                assert.equal(await view(), 'LUMP', `after ${t}`)
            }
            assert.deepEqual(await page.evaluate(() => window.log), [])
            noError()
        })

        //VALUES, [value, 面板起始色, 觸發區文字, 觸發區色塊(瀏覽器所認得者之計算後寫法, 其他為無色)]
        let WHITE = 'rgb(255, 255, 255)'
        let NONE = 'rgba(0, 0, 0, 0)'
        let VALUES = [
            [null, WHITE, '', NONE],
            ['', WHITE, '', NONE],
            ['abc', WHITE, 'abc', NONE],
            [123, WHITE, '123', NONE],
            [{}, WHITE, '{}', NONE],
            [{ r: 1, g: 2, b: 3, a: 1 }, WHITE, null, NONE],
            ['#FFF8', WHITE, '#FFF8', 'rgba(255, 255, 255, 0.533)'],
            ['hsl(120deg,50%,50%)', WHITE, 'hsl(120deg,50%,50%)', 'rgb(64, 191, 64)'],
            ['rgb(0 0 0 / 50%)', WHITE, 'rgb(0 0 0 / 50%)', 'rgba(0, 0, 0, 0.5)'],
            ['transparent', NONE, 'rgba(0,0,0,0)', NONE],
            ['blue darken-2', 'rgb(25, 118, 210)', '#1976d2', 'rgb(25, 118, 210)'],
        ]

        VALUES.forEach(([value, color, text, block]) => {

            it(`value為${JSON.stringify(value)}: 面板不空白, 觸發區照原值呈現, 未改即確認發出一次`, async function() {
                await mount(page, { list: [{ value }] })
                assert.deepEqual(await page.evaluate(() => window.log), [])
                assert.equal(await page.evaluate(() => window.colorsOf(0).block), block)
                if (text !== null) {
                    assert.equal((await page.evaluate(() => document.querySelector('#cs0 .WTooltipTrigger').textContent)).trim(), text)
                }
                await openPanel(page)
                assert.equal(await view(), 'HSVA')
                assert.deepEqual(await page.evaluate(() => window.colorsOf(0).panelBlocks), [color, color])
                let texts = await page.evaluate(() => Array.from(window.panelOf(0).querySelectorAll('input')).map((e) => e.value))
                assert.equal(texts.length >= 4 && texts.every((t) => /^[0-9.]+$/.test(t)), true, JSON.stringify(texts))
                await clickIcon(page, 1)
                assert.equal(await view(), 'LUMP')
                let h = await page.evaluate(() => window.htmlPanel(0))
                assert.equal(/NaN|undefined|null/.test(h), false)
                await page.evaluate(() => {
                    window.log = []
                })
                await clickConfirm(page)
                assert.deepEqual(await page.evaluate(() => window.log), [{ k: 0, name: 'input', v: color === WHITE ? '#FFFFFF' : text }])
                noError()
            })

        })

        //解析較寬鬆者: 非合法CSS而仍可解析, 各色塊顯示其解析結果, 文字與送出者仍為原字串
        for (let [value, rgba] of [
            ['#12', ['18', '18', '18', '1']],
            ['rgb(1,2)', ['1', '2', '0', '1']],
            ['rgb', ['0', '0', '0', '1']],
            ['hsv(210, 50%, 60%)', ['77', '115', '153', '1']],
            ['hsva(210, 50%, 60%, 0.5)', ['77', '115', '153', '0.5']],
        ]) {
            let color = rgba[3] === '1' ? `rgb(${rgba.slice(0, 3).join(', ')})` : `rgba(${rgba.join(', ')})` //瀏覽器之計算後寫法
            it(`value為${value}: 可解析而視為有效, 數值區為其解析結果; 觸發區與彈窗之色塊顯示該色, 未改即確認送出原字串`, async function() {
                await mount(page, { list: [{ value }] })
                assert.equal(await page.evaluate(() => window.colorsOf(0).block), color)
                assert.equal((await page.evaluate(() => document.querySelector('#cs0 .WTooltipTrigger').textContent)).trim(), value)
                await openPanel(page)
                assert.deepEqual(await page.evaluate(() => window.colorsOf(0).panelBlocks), [color, color])
                let texts = await page.evaluate(() => Array.from(window.panelOf(0).querySelectorAll('input')).slice(0, 4).map((e) => e.value))
                assert.deepEqual(texts, rgba)
                await dragField(page, 0.2, 0.3, 0.75, 0.5)
                let now = await page.evaluate(() => window.colorsOf(0).panelBlocks)
                assert.deepEqual([now[0], now[1] !== color], [color, true], '改色後原色塊不變, 待選色塊為新色')
                await closePanel(page)
                await openPanel(page)
                await clickConfirm(page)
                assert.deepEqual(await page.evaluate(() => window.log), [{ k: 0, name: 'input', v: value }])
                noError()
            })
        }

        it('value無效時開啟、改色、點外側收合, 再開啟仍為白色且不空白, 不發出事件', async function() {
            await mount(page, { list: [{ value: 'abc' }] })
            for (let i = 0; i < 2; i++) {
                await openPanel(page)
                assert.equal(await view(), 'HSVA')
                assert.deepEqual(await page.evaluate(() => window.colorsOf(0).panelBlocks), [WHITE, WHITE])
                await dragField(page, 0.2, 0.3, 0.75, 0.5)
                assert.notEqual(await newColor(page), WHITE)
                await closePanel(page)
            }
            assert.deepEqual(await page.evaluate(() => window.log), [])
            noError()
        })

        it('開啟中value由無效改為有效、再改回無效, 面板立即為新值, 不發出事件', async function() {
            await mount(page, { list: [{ value: null }] })
            await openPanel(page)
            for (let bad of ['abc', '', 123, null]) {
                await apply({ value: '#1565c0' })
                assert.deepEqual(await page.evaluate(() => window.colorsOf(0).panelBlocks), ['rgb(21, 101, 192)', 'rgb(21, 101, 192)'])
                await apply({ value: bad })
                assert.deepEqual(await page.evaluate(() => window.colorsOf(0).panelBlocks), [WHITE, WHITE], `${bad}`)
            }
            assert.deepEqual(await page.evaluate(() => window.log), [])
            noError()
        })

    })

})
