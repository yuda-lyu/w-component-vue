import path from 'path'
import assert from 'assert/strict'
import { mdiLoading } from '@mdi/js'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'
import { shotStable, assertBaseline } from './tools/e2eShots.mjs'
import { settle, mount, openPanel, closePanel, clickSwatch } from './tools/colorSelectPlain.mjs'
import { V, SIZE, mountFlat, openFlat, look, logOf, sliderOf, inputOf, radioOf, iconOf, confirmOf, away, dragSlider, typeInto, press, setMode, setType, confirm, openByKey, tab, stateOf } from './tools/colorSelectFlat.mjs'
import calcFlatLayout, { rows } from '../src/js/colorSelectLayout.mjs'


//e2e-colorSelectFlat: WColorSelect直式版面(panelMode為'flat')以真滑鼠、真鍵盤與真觸控操作, 驗畫面、數值、事件、焦點與讀屏屬性, 並比對標準圖
//  頁面見test/tools/e2e-entry-colorSelect.mjs, 操作見test/tools/colorSelectFlat.mjs; 螢幕取色以替身取代
//  標準圖之產製與比對同e2e-colorSelect


let NAME = 'e2e-colorSelectFlat'
let fdPics = path.resolve(process.env.E2E_PICS_DIR || 'test/pics/color-select')
let regen = process.env.E2E_REGEN === '1'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null


//OPAQUE, 不透明之起始色; 其H為220、S為75、V為80
let OPAQUE = '#3366CC'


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
    let msgs = null

    //open, 換用新頁面(預設為800×600之無觸控頁面)
    let open = async (opt, br = browser) => {
        if (ctx) {
            await ctx.close()
        }
        let r = await openPage(br, bundle, opt)
        ctx = r.ctx
        page = r.page
        page.setDefaultTimeout(10000) //找不到停點時即早失敗
        logs = r.logs
        msgs = []
        page.on('console', (m) => {
            //略過Vue開發版載入後固定印出之兩則提示
            if (!/^(Download the Vue Devtools|You are running Vue in development mode)/.test(m.text())) {
                msgs.push(m.text())
            }
        })
    }
    beforeEach(async function() {
        await open()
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


    let setProps = async (o) => {
        await page.evaluate((p) => window.setProps(0, p), o)
        await settle(page)
    }

    //rects, 內容容器與直式版面各列之範圍(相對於內容容器)
    let rects = () => page.evaluate(() => {
        let ct = window.ctOf(0)
        let q0 = ct.getBoundingClientRect()
        let rect = (e) => {
            let q = e.getBoundingClientRect()
            return { x: q.left - q0.left, y: q.top - q0.top, w: q.width, h: q.height }
        }
        let root = ct.querySelector('.WColorSelectFlatCore')
        let mid = root.querySelector('.WColorSelectFlatCoreMiddle') //中段(可捲動者), 其內各列與工具列、確認列一併計
        return {
            outer: { x: q0.left, y: q0.top, w: q0.width, h: q0.height },
            rows: Array.from(root.children).flatMap((e) => (e === mid ? Array.from(e.children) : [e])).map(rect),
            tools: Array.from(root.children[0].children).map(rect),
            btn: rect(root.querySelector('.WButtonChipBtn')),
            scroll: [ct.scrollWidth, ct.clientWidth, ct.scrollHeight, ct.clientHeight],
        }
    })

    //assertPic, 彈窗完整落於截圖範圍後截圖比對
    let assertPic = async (name, clip = { x: 0, y: 0, width: 360, height: 600 }) => {
        let q = (await rects()).outer
        assert.ok(q.x >= 0 && q.y >= 0 && q.x + q.w <= clip.width && q.y + q.h <= clip.height, `panel out of clip ${JSON.stringify(q)}`)
        await assertBaseline(page, await shotStable(page, clip), name, { fdPics, regen })
    }


    describe('畫面', function() {

        let views = [
            { key: 'flat-light', props: {}, cfg: {} },
            { key: 'flat-dark', props: { theme: 'dark' }, cfg: { hostStyle: 'height:600px; box-sizing:border-box; background:#141517;' } }, //深色底, 觸發區文字方可讀
        ]

        views.forEach(({ key, props, cfg }) => {

            it(`${key}: 開啟後各列等寬、間距相同, 尺寸同換算結果; 外寬250、總高476`, async function() {
                await openFlat(page, props, cfg)
                let r = await rects()
                let q = calcFlatLayout(SIZE)
                assert.deepEqual([r.outer.w, r.outer.h], [250, 476])
                assert.deepEqual([q.width, q.height], [250, 476])
                let hs = [q.toolHeight, q.surfaceHeight, 2 * rows.barHeight, rows.modeHeight, 4 * rows.channelHeight, rows.confirmHeight]
                let y = 1 + q.padding
                let exp = hs.map((h) => {
                    let e = { x: 1 + q.padding, y, w: q.contentWidth, h }
                    y += h + q.space
                    return e
                })
                assert.deepEqual(r.rows, exp)
                assert.equal(r.scroll[0], r.scroll[1])
                assert.deepEqual(await look(page), {
                    sliders: { 'Color field': 75, 'Hue': 220, 'Alpha': 0.4, 'R': 51, 'G': 102, 'B': 204, 'A': 0.4 },
                    inputs: { R: '51', G: '102', B: '204', A: '0.4', HEX: '#3366CC66' },
                    radios: { 'Color field': true, 'Palette': false, 'RGBA': true, 'HSVA': false },
                    checked: ['Color field', 'RGBA'],
                    blocks: [V, V],
                    valuetext: 'S 75%, V 80%, #3366CC66',
                    eye: { busy: null, disabled: null },
                    focus: 'outside',
                })
                assert.deepEqual(await logOf(page), [])
                await assertPic(`color-select-${key}-1-hsva`)
            })

            it(`${key}: 透明度改0.5後切至色票並點灰階色票, 面板高不變, 透明度與色相保留`, async function() {
                await openFlat(page, props, cfg)
                await typeInto(page, 'A', '0.5')
                await setType(page, 'Palette')
                assert.deepEqual((await rects()).outer.h, 476)
                let n = await page.evaluate(() => {
                    //灰階色票(rect): 填色之三原色相同且非黑白
                    let rs = Array.from(window.panelOf(0).querySelectorAll('.WColorSelectFlatCore rect')).map((e) => (window.getComputedStyle(e).fill.match(/\d+/g) || []).map(Number))
                    return rs.findIndex((c) => c[0] === c[1] && c[1] === c[2] && c[0] > 0 && c[0] < 255)
                })
                assert.ok(n >= 0, 'gray swatch not found')
                let q = await page.locator('.WColorSelectFlatCore rect').nth(n).boundingBox()
                await page.mouse.click(q.x + q.width / 2, q.y + q.height / 2)
                await away(page)
                let r = await look(page)
                let g = Number(r.inputs.R)
                assert.ok(g > 0 && g < 255, `gray ${g}`)
                assert.deepEqual([r.inputs.G, r.inputs.B, r.inputs.A, r.sliders.Hue], [`${g}`, `${g}`, '0.5', 220])
                assert.deepEqual(r.blocks, [V, `rgba(${g}, ${g}, ${g}, 0.5)`])
                assert.deepEqual(r.sliders['Color field'], undefined)
                assert.deepEqual(await logOf(page), [{ k: 0, name: 'update:type', v: 'LUMP' }])
                await assertPic(`color-select-${key}-2-lump`)
            })

            it(`${key}: 切至HSVA數值模式, 各通道為h、s、v、a`, async function() {
                await openFlat(page, props, cfg)
                await setMode(page, 'HSVA')
                let r = await look(page)
                assert.deepEqual(r.inputs, { H: '220', S: '0.75', V: '0.8', A: '0.4', HEX: '#3366CC66' })
                assert.deepEqual(r.checked, ['Color field', 'HSVA'])
                assert.equal((await rects()).outer.h, 476)
                await assertPic(`color-select-${key}-3-hsva-mode`)
            })

            it(`${key}: 鍵盤焦點停在色域, 顯示輪廓而無提示窗`, async function() {
                await mountFlat(page, props, cfg)
                await openByKey(page)
                assert.deepEqual(await tab(page, 2), ['button:Pick from screen', 'slider:Color field'])
                await settle(page)
                assert.deepEqual(await page.evaluate(() => window.tips()), [])
                await assertPic(`color-select-${key}-4-field-focus`)
            })

        })

        it('確認文字過長時確認鈕換到下一行, 不超出內容寬', async function() {
            await openFlat(page, { btnText: 'Confirm the selected color' })
            let r = await rects()
            let row = r.rows[5]
            assert.equal(row.w, 224)
            assert.ok(row.h > 28, `row height ${row.h}`)
            assert.ok(r.btn.y > row.y + 24 && r.btn.x >= row.x && r.btn.x + r.btn.w <= row.x + row.w, JSON.stringify([r.btn, row]))
            assert.equal(r.scroll[0], r.scroll[1])
        })

    })


    describe('拖曳', function() {

        it('色域拖到四角外: 依序為白、純色、黑、黑, 色相不變, 不對外發出', async function() {
            await openFlat(page, { value: OPAQUE })
            let rs = []
            for (let [fx, fy] of [[-0.1, -0.1], [1.1, -0.1], [1.1, 1.1], [-0.1, 1.1]]) {
                await dragSlider(page, 'Color field', fx, fy)
                let r = await look(page)
                rs.push([r.inputs.HEX, r.sliders.Hue, r.valuetext])
            }
            assert.deepEqual(rs, [
                ['#FFFFFF', 220, 'S 0%, V 100%, #FFFFFF'],
                ['#0055FF', 220, 'S 100%, V 100%, #0055FF'],
                ['#000000', 220, 'S 100%, V 0%, #000000'],
                ['#000000', 220, 'S 0%, V 0%, #000000'],
            ])
            assert.deepEqual(await logOf(page), [])
        })

        for (let mode of ['RGBA', 'HSVA']) {

            it(`${mode}: 每條滑桿拖到兩端外恰為0與上限; 球心與指標處之值對齊, 軌與感應區同寬`, async function() {
                await openFlat(page, { value: OPAQUE })
                if (mode === 'HSVA') {
                    await setMode(page, mode)
                }
                let max = { Hue: 360, Alpha: 1, R: 255, G: 255, B: 255, A: 1, H: 360, S: 1, V: 1 }
                for (let name of ['Hue', 'Alpha', ...mode.split('')]) {
                    await dragSlider(page, name, 1.05)
                    assert.equal((await look(page)).sliders[name], max[name], `${name} max`)
                    await dragSlider(page, name, -0.03)
                    assert.equal((await look(page)).sliders[name], 0, `${name} min`)
                    await dragSlider(page, name, 0.3)
                    let v = (await look(page)).sliders[name]
                    let digits = max[name] === 1 ? 2 : 0
                    assert.equal(v, Number(v.toFixed(digits)), `${name} rounding`)
                    let g = await sliderOf(page, name).evaluate((e) => {
                        let ball = e.querySelector('.WColorSelectFlatCoreBall').getBoundingClientRect()
                        let track = e.querySelector('[style*="border-radius"]').getBoundingClientRect()
                        let q = e.getBoundingClientRect()
                        return { w: q.width, ball: ball.left + ball.width / 2 - q.left, track: [track.left - q.left, track.width], dy: ball.top + ball.height / 2 - track.top - track.height / 2 }
                    })
                    assert.ok(Math.abs(g.ball - v / max[name] * (g.w - 1)) <= 1 / 64, `${name} ball ${JSON.stringify(g)} for ${v}`)
                    assert.ok(Math.abs(g.ball - 0.3 * g.w) <= (g.w / max[name] / 10 ** digits / 2) + 1.5, `${name} pointer ${JSON.stringify(g)}`)
                    assert.deepEqual([g.track, g.dy], [[0, g.w], 0], name) //上列球心之容差為版面單位1/64px
                }
                assert.deepEqual(await logOf(page), [])
            })

        }

        it('提示窗顯示中按下滑桿即收起; 一次移到提示窗原處放開, 數值到該處; 放開後再移入仍顯示', async function() {
            await openFlat(page, { value: OPAQUE })
            let tips = () => page.evaluate(() => window.tips())
            for (let [name, max] of [['Hue', 360], ['Alpha', 1]]) {
                let q = await sliderOf(page, name).boundingBox()
                let y = q.y + q.height / 2
                await page.mouse.move(q.x + q.width / 2, y)
                await settle(page)
                assert.deepEqual(await tips(), [name])
                let t = await page.getByText(name, { exact: true }).last().boundingBox()
                let x = t.x + t.width / 2
                assert.ok(x > q.x + q.width && y > t.y && y < t.y + t.height, `${name} tip ${JSON.stringify([t, q])}`)
                await page.mouse.down()
                await settle(page)
                assert.deepEqual(await tips(), [], name)
                await page.mouse.move(x, y)
                await page.mouse.up()
                await settle(page)
                assert.equal((await look(page)).sliders[name], max, name)
                await away(page)
                await sliderOf(page, name).hover()
                await settle(page)
                assert.deepEqual(await tips(), [name])
                await away(page)
            }
        })

        it('拖到某值與打入同值, 所得顏色相同', async function() {
            await openFlat(page)
            for (let name of ['R', 'A']) {
                await dragSlider(page, name, 0.3)
                let r0 = await look(page)
                await typeInto(page, name, '0')
                assert.notEqual((await look(page)).inputs.HEX, r0.inputs.HEX)
                await typeInto(page, name, `${r0.sliders[name]}`)
                let r1 = await look(page)
                assert.deepEqual([r1.inputs, r1.blocks, r1.sliders], [r0.inputs, r0.blocks, r0.sliders], name)
            }
        })

        it('軌色: 色相為固定七段, 其他為該通道由0至上限而其他通道不變之兩端色', async function() {
            await openFlat(page)
            let bg = (name) => sliderOf(page, name).evaluate((e) => window.getComputedStyle(e.querySelector('[style*="border-radius"]')).backgroundImage.match(/rgba?\([^)]*\)/g))
            assert.deepEqual(await bg('Hue'), ['rgb(255, 0, 0)', 'rgb(255, 255, 0)', 'rgb(0, 255, 0)', 'rgb(0, 255, 255)', 'rgb(0, 0, 255)', 'rgb(255, 0, 255)', 'rgb(255, 0, 0)'])
            assert.deepEqual(await bg('Alpha'), ['rgba(51, 102, 204, 0)', 'rgb(51, 102, 204)'])
            assert.deepEqual(await bg('R'), ['rgb(0, 102, 204)', 'rgb(255, 102, 204)'])
            await setMode(page, 'HSVA')
            assert.deepEqual(await bg('S'), ['rgb(204, 204, 204)', 'rgb(0, 68, 204)'])
            assert.deepEqual(await bg('V'), ['rgb(0, 0, 0)', 'rgb(64, 128, 255)'])
        })

        it('球於滑鼠移入與拖曳中改用移入色, 移出即還原', async function() {
            await openFlat(page, { barSliderBackgroundColor: '#a00027', barSliderBackgroundColorHover: '#a00028' })
            let ball = () => sliderOf(page, 'Hue').evaluate((e) => window.getComputedStyle(e.querySelector('.WColorSelectFlatCoreBall')).backgroundColor)
            assert.equal(await ball(), 'rgb(160, 0, 39)')
            let q = await sliderOf(page, 'Hue').boundingBox()
            await page.mouse.move(q.x + 20, q.y + 11)
            await settle(page)
            assert.equal(await ball(), 'rgb(160, 0, 40)')
            await page.mouse.down()
            await page.mouse.move(q.x + 60, q.y + 60) //按住移出
            await settle(page)
            assert.equal(await ball(), 'rgb(160, 0, 40)')
            await page.mouse.up()
            await away(page)
            assert.equal(await ball(), 'rgb(160, 0, 39)')
        })

        it('灰階時調色相: 顏色不變而色相照改, 其後調飽和度即為該色相', async function() {
            await openFlat(page, { value: '#808080' })
            await dragSlider(page, 'Hue', 1.05)
            await sliderOf(page, 'Hue').focus()
            await press(page, 'Home', 'Shift+ArrowRight', 'Shift+ArrowRight', 'Shift+ArrowRight')
            let r = await look(page)
            assert.deepEqual([r.sliders.Hue, r.inputs.HEX], [30, '#808080'])
            await setMode(page, 'HSVA')
            await typeInto(page, 'S', '1')
            assert.equal((await look(page)).inputs.HEX, '#804000')
        })

    })


    describe('數值框', function() {

        //CASES, [輸入, 打完之顯示文字, 打完之R, 離焦後之顯示文字]; 起始R為51
        let CASES = [
            ['', ' (invalid)', 51, '51'],
            ['-', '- (invalid)', 51, '51'],
            ['abc', 'abc (invalid)', 51, '51'],
            ['Infinity', 'Infinity (invalid)', 51, '51'],
            ['12.', '12.', 12, '12'],
            ['12.6', '12.6', 13, '13'],
            ['300', '300', 255, '255'],
            ['0x10', '0x10 (invalid)', 0, '0'], //打到0時為0, 其後無效而不再改變
            ['-5', '-5', 0, '0'],
        ]

        CASES.forEach(([text, shown, n, after], i) => {

            it(`打入${JSON.stringify(text)}: 文字照所打, 有效者立即夾限套用, 無效者不改色並標示; Enter與離焦改為目前值, Enter不移走焦點`, async function() {
                await openFlat(page, { value: OPAQUE })
                await typeInto(page, 'R', text)
                let r = await look(page)
                assert.deepEqual([r.inputs.R, r.sliders.R, r.focus], [shown, n, 'R'])
                assert.equal(r.inputs.HEX, `#${n.toString(16).padStart(2, '0').toUpperCase()}66CC`)
                //框線: 聚焦時無效為紅(顏色名稱'red'依套件色表轉換為#f44336)
                let border = await inputOf(page, 'R').evaluate((e) => {
                    let p = e
                    while (window.getComputedStyle(p).borderTopWidth === '0px' || window.getComputedStyle(p).borderTopStyle === 'none') {
                        p = p.parentElement
                    }
                    return window.getComputedStyle(p).borderTopColor
                })
                assert.equal(border, shown.includes('invalid') ? 'rgb(244, 67, 54)' : 'rgb(21, 101, 192)')
                await press(page, i % 2 === 0 ? 'Enter' : 'Tab')
                r = await look(page)
                assert.deepEqual([r.inputs.R, r.sliders.R, r.focus], [after, n, i % 2 === 0 ? 'R' : 'G'])
                assert.deepEqual([await logOf(page), await stateOf(page)], [[], 'opened'])
            })

        })

        it('s、v未取整而顯示至多2位小數; 未編輯而離焦時顏色不變', async function() {
            await openFlat(page, { value: '#F519E1' })
            await setMode(page, 'HSVA')
            let r = await look(page)
            assert.deepEqual(r.inputs, { H: '305', S: '0.9', V: '0.96', A: '1', HEX: '#F519E1' })
            for (let name of ['H', 'S', 'V', 'A', 'HEX']) {
                await inputOf(page, name).click()
            }
            await press(page, 'Tab')
            r = await look(page)
            assert.deepEqual([r.inputs.HEX, r.blocks[1]], ['#F519E1', 'rgb(245, 25, 225)'])
            await typeInto(page, 'V', '0.456')
            await press(page, 'Enter')
            assert.equal((await look(page)).inputs.V, '0.46')
        })

        it('編輯中外部改value: 顏色立即更新而該框文字保留, 離焦時才為新值', async function() {
            await openFlat(page, { value: OPAQUE })
            await typeInto(page, 'R', '99')
            await setProps({ value: '#102030' })
            let r = await look(page)
            assert.deepEqual([r.inputs, r.sliders.R], [{ R: '99', G: '32', B: '48', A: '1', HEX: '#102030' }, 16])
            await press(page, 'Tab')
            assert.deepEqual((await look(page)).inputs, { R: '16', G: '32', B: '48', A: '1', HEX: '#102030' })
        })

    })


    describe('HEX框', function() {

        //CASES, [輸入, 打完未離焦時之顏色與顯示, 按Enter後之顯示]; 起始為#3366CC66
        let A = V
        let CASES = [
            ['112233', 'rgba(17, 34, 51, 0.4)', '112233', '#11223366'],
            ['#abcdef', 'rgba(171, 205, 239, 0.4)', '#abcdef', '#ABCDEF66'],
            ['＃AbCdEf', 'rgba(171, 205, 239, 0.4)', '＃AbCdEf', '#ABCDEF66'],
            ['  #112233 ', 'rgba(17, 34, 51, 0.4)', '  #112233 ', '#11223366'],
            ['#11223380', 'rgba(17, 34, 51, 0.5)', '#11223380', '#11223380'], //透明度0.502, 瀏覽器回報為0.5
            ['112233FF', 'rgb(17, 34, 51)', '112233FF', '#112233'],
            ['#abc', A, '#abc', '#AABBCC66'],
            ['1234', A, '1234 (invalid)', '#3366CC66'],
            ['#12345', A, '#12345 (invalid)', '#3366CC66'],
            ['11223g', A, '11223g (invalid)', '#3366CC66'],
            ['', A, ' (invalid)', '#3366CC66'],
        ]

        CASES.forEach(([text, color, shown, after]) => {

            it(`打入${JSON.stringify(text)}`, async function() {
                await openFlat(page)
                await typeInto(page, 'HEX', text)
                let r = await look(page)
                assert.deepEqual([r.blocks[1], r.inputs.HEX], [color, shown])
                await press(page, 'Enter')
                r = await look(page)
                assert.deepEqual([r.inputs.HEX, r.focus], [after, 'HEX'])
                assert.deepEqual([await logOf(page), await stateOf(page)], [[], 'opened'])
            })

        })

        it('打3碼後直接點確認: 發出新色, 透明度保留', async function() {
            await openFlat(page)
            await typeInto(page, 'HEX', 'abc')
            await confirm(page)
            assert.deepEqual(await logOf(page), [{ k: 0, name: 'input', v: 'rgba(170, 187, 204, 0.4)' }])
        })

        it('打3碼後按Esc或點彈窗外: 不套用亦不發出, 再開啟為原色', async function() {
            await openFlat(page)
            for (let close of [() => press(page, 'Escape'), () => closePanel(page)]) {
                await typeInto(page, 'HEX', 'abc')
                await close()
                assert.equal(await stateOf(page), 'hidden')
                await openPanel(page)
                let r = await look(page)
                assert.deepEqual([r.blocks, r.inputs.HEX], [[V, V], '#3366CC66'])
            }
            assert.deepEqual(await logOf(page), [])
        })

        it('打3碼後直接拖滑桿、色域或點色票: 先套用色碼, 其後所選之值不被蓋掉', async function() {
            await openFlat(page)
            await typeInto(page, 'HEX', 'abc')
            await dragSlider(page, 'Hue', -0.03)
            let r = await look(page)
            assert.deepEqual([r.inputs.HEX, r.sliders.Hue], ['#CCAAAA66', 0])
            await typeInto(page, 'HEX', 'abc')
            await dragSlider(page, 'Color field', 1.1, -0.1)
            assert.equal((await look(page)).inputs.HEX, '#0080FF66')
            await setType(page, 'Palette')
            await typeInto(page, 'HEX', 'abc')
            await clickSwatch(page, 30)
            assert.equal((await look(page)).blocks[1], 'rgba(102, 153, 255, 0.4)')
        })

    })


    describe('螢幕取色', function() {

        let eye = () => page.evaluate(() => window.eyeState().map((e) => `${e.hasSignal ? 'signal' : 'none'}/${e.aborted ? 'aborted' : 'active'}`))
        let IDLE = { busy: null, disabled: null }
        let BUSY = { busy: 'true', disabled: 'true' }

        //finish, 使第i次啟動以成功或拒絕結束, 並等其後續回呼執行完
        let finish = async (i, kind, v) => {
            await page.evaluate(async ([n, t, c]) => {
                if (t === 'resolve') {
                    window.eyes[n].resolve({ sRGBHex: c })
                }
                else {
                    window.eyes[n].reject(new Error(c))
                }
                await new Promise((resolve) => setTimeout(resolve, 0))
            }, [i, kind, v])
            await settle(page)
        }

        let clickEye = async () => {
            let q = await page.locator('.WColorSelectFlatCoreEyeDropper').boundingBox()
            await page.mouse.click(q.x + q.width / 2, q.y + q.height / 2) //取色中為aria-disabled, 以座標點擊
            await away(page)
        }

        it('成功: 取色中標示忙碌而焦點不掉, 再按不重複啟動, 取得後保留透明度且不對外發出', async function() {
            await openFlat(page)
            await clickEye()
            await clickEye()
            let r = await look(page)
            assert.deepEqual([r.eye, r.focus, await eye()], [BUSY, 'Pick from screen', ['signal/active']])
            await finish(0, 'resolve', '#1565c0')
            r = await look(page)
            assert.deepEqual([r.eye, r.focus, r.blocks[1], r.inputs.HEX], [IDLE, 'Pick from screen', 'rgba(21, 101, 192, 0.4)', '#1565C066'])
            assert.deepEqual([await logOf(page), msgs], [[], []])
        })

        it('取色中改為旋轉之載入圖示, 結束後還原', async function() {
            let icon = () => page.evaluate(() => {
                let e = window.panelOf(0).querySelector('.WColorSelectFlatCoreEyeDropper')
                let s = e.querySelector('.WColorSelectFlatCoreSpinner')
                return { path: e.querySelector('path').getAttribute('d'), spin: s ? window.getComputedStyle(s).animationIterationCount : null }
            })
            await openFlat(page)
            let r0 = await icon()
            assert.equal(r0.spin, null)
            await clickEye()
            let r1 = await icon()
            assert.deepEqual([r1.path, r1.spin], [mdiLoading, 'infinite'])
            await finish(0, 'resolve', '#1565c0')
            assert.deepEqual(await icon(), r0)
            await clickEye()
            assert.deepEqual(await icon(), r1)
            await finish(1, 'reject', 'canceled')
            assert.deepEqual(await icon(), r0)
        })

        it('取色結果缺sRGBHex時視為白色, 透明度保留, 不拋錯', async function() {
            await openFlat(page)
            await clickEye()
            await finish(0, 'resolve', undefined)
            let r = await look(page)
            assert.deepEqual([r.eye, r.blocks[1], msgs], [IDLE, 'rgba(255, 255, 255, 0.4)', []])
        })

        it('拒絕: 顏色不變, 恢復可按', async function() {
            await openFlat(page)
            await clickEye()
            await finish(0, 'reject', 'canceled')
            let r = await look(page)
            assert.deepEqual([r.eye, r.blocks[1], msgs.length], [IDLE, V, 1])
            await clickEye()
            assert.deepEqual([(await look(page)).eye, await eye()], [BUSY, ['signal/active', 'signal/active']])
        })

        for (let kind of ['resolve', 'reject']) {

            it(`取色中關閉、再開啟、再取色: 關閉時中止; 前一次此時才${kind === 'resolve' ? '成功' : '拒絕'}, 不改狀態與顏色, 後一次照常取得`, async function() {
                await openFlat(page)
                await clickEye()
                await closePanel(page)
                assert.deepEqual(await eye(), ['signal/aborted'])
                await openPanel(page)
                assert.deepEqual((await look(page)).eye, IDLE)
                await clickEye()
                await finish(0, kind, '#1565c0')
                let r = await look(page)
                assert.deepEqual([r.eye, r.blocks[1], await eye(), msgs], [BUSY, V, ['signal/aborted', 'signal/active'], []])
                await finish(1, 'resolve', '#33cc66')
                r = await look(page)
                assert.deepEqual([r.eye, r.blocks[1]], [IDLE, 'rgba(51, 204, 102, 0.4)'])
            })

        }

        it('瀏覽器不支援時不顯示取色鈕', async function() {
            await openFlat(page, {}, { eyeDropper: false })
            assert.equal((await look(page)).eye, null)
        })

    })


    describe('確認與關閉', function() {

        it('改色後確認: 發出一次待選色並收合', async function() {
            await openFlat(page)
            await typeInto(page, 'R', '99')
            assert.deepEqual(await logOf(page), [])
            await confirm(page)
            assert.deepEqual(await logOf(page), [{ k: 0, name: 'input', v: 'rgba(99, 102, 204, 0.4)' }])
        })

        it('未改即確認: 發出一次轉換後之原字串', async function() {
            await openFlat(page, { value: 'blue darken-2' })
            await confirm(page)
            assert.deepEqual(await logOf(page), [{ k: 0, name: 'input', v: '#1976d2' }])
        })

        it('改色後點彈窗外: 不發出, 再開啟由value起始且數值模式回到RGBA', async function() {
            await openFlat(page)
            await setMode(page, 'HSVA')
            await typeInto(page, 'H', '10')
            await closePanel(page)
            await openPanel(page)
            let r = await look(page)
            assert.deepEqual([r.blocks, r.checked, await logOf(page)], [[V, V], ['Color field', 'RGBA'], []])
        })

        it('Esc: 焦點在輸入框而無提示窗時一次即收合, 焦點交回觸發區, 不發出', async function() {
            await openFlat(page)
            await typeInto(page, 'R', '99')
            assert.deepEqual(await page.evaluate(() => window.tips()), [])
            await press(page, 'Escape')
            assert.equal(await stateOf(page), 'hidden')
            assert.deepEqual([await page.evaluate(() => window.stopOf()), await logOf(page)], ['trigger', []])
        })

        it('Esc: 以鍵盤開啟時第1停點之提示窗顯示中, 第一次只關提示窗, 第二次才收合', async function() {
            await mountFlat(page)
            await openByKey(page)
            assert.deepEqual([await page.evaluate(() => window.stopOf()), await page.evaluate(() => window.tips())], ['radio:Color field', ['Color field']])
            await press(page, 'Escape')
            assert.deepEqual([await stateOf(page), await page.evaluate(() => window.tips())], ['opened', []])
            await press(page, 'Escape')
            assert.equal(await stateOf(page), 'hidden')
        })

        it('Esc: 該項提示文字給空字串時無提示窗, 一次即收合', async function() {
            await mountFlat(page, { menuIconHsvaTooltip: '' })
            await openByKey(page)
            assert.deepEqual([await page.evaluate(() => window.stopOf()), await page.evaluate(() => window.tips())], ['radio:Color field', []])
            await press(page, 'Escape')
            assert.equal(await stateOf(page), 'hidden')
        })

        it('editable為false時點觸發區不開啟; 開啟並改色後轉false即收合而不發出, 再轉true後開啟由value起始', async function() {
            await mountFlat(page, { editable: false })
            await page.mouse.click(30, 30)
            await settle(page)
            assert.equal(await stateOf(page), 'hidden')
            await setProps({ editable: true })
            await openPanel(page)
            await typeInto(page, 'R', '99')
            await setProps({ editable: false })
            await page.waitForFunction(() => window.panelOf(0).getAttribute('state') === 'hidden', null, { timeout: 10000 })
            await setProps({ editable: true })
            await openPanel(page)
            assert.deepEqual([(await look(page)).blocks, await logOf(page)], [[V, V], []])
        })

    })


    describe('鍵盤', function() {

        //STOPS, 各停點依序; HSVA為16個
        let STOPS = ['radio:Color field', 'button:Pick from screen', 'slider:Color field', 'slider:Hue', 'slider:Alpha', 'radio:RGBA', 'slider:R', 'text:R', 'slider:G', 'text:G', 'slider:B', 'text:B', 'slider:A', 'text:A', 'text:HEX', 'div:Confirm']

        let RUNS = [
            ['HSVA', {}, {}, STOPS],
            ['LUMP', { type: 'LUMP' }, {}, ['radio:Palette', ...STOPS.slice(1).filter((s) => s !== 'slider:Color field')]],
            ['HSVA而無取色鈕', {}, { eyeDropper: false }, STOPS.filter((s) => !s.startsWith('button'))],
        ]

        RUNS.forEach(([name, props, cfg, stops]) => {

            it(`${name}: Tab依序走完${stops.length}個停點後回到第1個, 反向亦同`, async function() {
                assert.equal(stops.length, { 'HSVA': 16, 'LUMP': 15, 'HSVA而無取色鈕': 15 }[name])
                await mountFlat(page, props, cfg)
                await openByKey(page)
                assert.deepEqual([await page.evaluate(() => window.stopOf()), ...await tab(page, stops.length)], [...stops, stops[0]])
                assert.deepEqual(await tab(page, stops.length, 'Shift+Tab'), [...stops].reverse())
                assert.deepEqual(await logOf(page), [])
            })

        })

        //sv, 色域之S與V
        let sv = async () => (await look(page)).valuetext.match(/\d+(?=%)/g).map(Number)

        it('色域: 左右改S、上下改V, 步0.01, Shift為0.1; Home與End為S之兩端; PageUp與PageDown為V之0.1', async function() {
            await openFlat(page, { value: OPAQUE })
            await sliderOf(page, 'Color field').focus()
            let rs = []
            for (let k of ['ArrowRight', 'ArrowLeft', 'Shift+ArrowRight', 'Shift+ArrowLeft', 'ArrowUp', 'ArrowDown', 'Shift+ArrowDown', 'Shift+ArrowUp', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowRight', 'PageUp', 'PageUp', 'PageUp']) {
                await press(page, k)
                rs.push([k, ...await sv()])
            }
            assert.deepEqual(rs, [
                ['ArrowRight', 76, 80], ['ArrowLeft', 75, 80], ['Shift+ArrowRight', 85, 80], ['Shift+ArrowLeft', 75, 80],
                ['ArrowUp', 75, 81], ['ArrowDown', 75, 80], ['Shift+ArrowDown', 75, 70], ['Shift+ArrowUp', 75, 80],
                ['PageUp', 75, 90], ['PageDown', 75, 80], ['Home', 0, 80], ['End', 100, 80], ['ArrowRight', 100, 80],
                ['PageUp', 100, 90], ['PageUp', 100, 100], ['PageUp', 100, 100],
            ])
            assert.equal((await look(page)).focus, 'Color field')
            assert.deepEqual(await logOf(page), [])
        })

        it('滑桿: 左下減、右上增, h與r每步1、a與s每步0.01, Shift與PageUp、PageDown為10倍, Home與End為兩端', async function() {
            await openFlat(page)
            await setMode(page, 'HSVA')
            let KEYS = ['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'Shift+ArrowRight', 'Shift+ArrowDown', 'PageUp', 'PageDown', 'End', 'ArrowRight', 'Home', 'ArrowLeft']
            let steps = [1, 2, 1, 0, 10, 0, 10, 0]
            let runs = [['Hue', 220, 1, 360], ['Alpha', 0.4, 0.01, 1], ['S', 0.75, 0.01, 1], ['H', 220, 1, 360]]
            for (let [name, from, step, max] of runs) {
                await sliderOf(page, name).focus()
                if (from === 220) {
                    await page.evaluate((v) => window.setProps(0, { value: v }), V)
                    await settle(page)
                }
                let rs = []
                for (let k of KEYS) {
                    await press(page, k)
                    rs.push((await look(page)).sliders[name])
                }
                assert.deepEqual(rs, [...steps.map((n) => Number((from + n * step).toFixed(2))), max, max, 0, 0], name)
                await page.evaluate(() => window.setProps(0, { value: '#fff' }))
                await settle(page)
                await page.evaluate((v) => window.setProps(0, { value: v }), V)
                await settle(page)
            }
            await setMode(page, 'RGBA')
            await sliderOf(page, 'R').focus()
            await press(page, 'ArrowRight', 'Shift+ArrowUp')
            assert.equal((await look(page)).sliders.R, 62)
        })

        it('按住Shift時PageUp與PageDown仍為10倍', async function() {
            await openFlat(page)
            await sliderOf(page, 'Hue').focus()
            let rs = []
            for (let k of ['Shift+PageUp', 'Shift+PageDown', 'Shift+PageDown']) {
                await press(page, k)
                rs.push((await look(page)).sliders.Hue)
            }
            assert.deepEqual(rs, [230, 220, 210])
            await sliderOf(page, 'Color field').focus()
            rs = []
            for (let k of ['Shift+PageDown', 'Shift+PageUp', 'Shift+PageUp']) {
                await press(page, k)
                rs.push(await sv())
            }
            assert.deepEqual(rs, [[75, 70], [75, 80], [75, 90]])
        })

        it('按住方向鍵連續作用; 帶Ctrl或Alt者不處理亦不攔截, 已處理者才攔截, 未使用之鍵不攔截', async function() {
            await openFlat(page)
            for (let [name, from, to] of [['Hue', 220, 225], ['Color field', 75, 80]]) {
                await sliderOf(page, name).focus()
                for (let k of ['Control+ArrowRight', 'Alt+ArrowRight', 'Control+Home', 'a']) {
                    await press(page, k)
                }
                assert.equal((await look(page)).sliders[name], from, name)
                await page.evaluate(() => {
                    window.keys = []
                })
                await press(page, 'Control+ArrowRight', 'Alt+ArrowRight', 'a')
                for (let i = 0; i < 5; i++) {
                    await page.keyboard.down('ArrowRight')
                }
                await page.keyboard.up('ArrowRight')
                await settle(page)
                assert.equal((await look(page)).sliders[name], to, name)
                assert.deepEqual(await page.evaluate(() => window.keys), ['Control:false', 'ArrowRight:false', 'Alt:false', 'ArrowRight:false', 'a:false', ...Array(5).fill('ArrowRight:true')], name)
            }
        })

        it('切換群組以方向鍵選取: 選色方式發出一次, 數值模式不發出; 取色鈕與確認鈕以Enter與空白鍵啟動', async function() {
            await mountFlat(page)
            await openByKey(page)
            await press(page, 'ArrowRight')
            assert.deepEqual([await page.evaluate(() => window.stopOf()), await logOf(page)], ['radio:Palette', [{ k: 0, name: 'update:type', v: 'LUMP' }]])
            await press(page, 'ArrowLeft')
            assert.deepEqual([(await look(page)).checked, (await logOf(page)).length], [['Color field', 'RGBA'], 2])
            await press(page, 'Tab', 'Enter')
            assert.equal((await page.evaluate(() => window.eyeState())).length, 1)
            await page.evaluate(() => window.eyes[0].resolve({ sRGBHex: '#1565c0' }))
            await settle(page)
            await press(page, 'Space')
            assert.equal((await page.evaluate(() => window.eyeState())).length, 2)
            await press(page, 'Tab', 'Tab', 'Tab', 'Tab', 'ArrowRight')
            assert.deepEqual([(await look(page)).checked, await page.evaluate(() => window.stopOf()), (await logOf(page)).length], [['Color field', 'HSVA'], 'radio:HSVA', 2])
            await confirmOf(page).focus()
            await press(page, 'Enter')
            assert.equal(await stateOf(page), 'hidden')
            assert.deepEqual((await logOf(page)).slice(2), [{ k: 0, name: 'input', v: 'rgba(21, 101, 192, 0.4)' }])
        })

        for (let color of [undefined, '#ff00aa']) {

            it(`輪廓: outlineColorFocus${color ? '有給' : '未給'}時, 觸發區與彈窗內各停點(輸入框除外)以鍵盤聚焦皆為該色; 滑鼠點擊者無輪廓`, async function() {
                let exp = color ? 'rgb(255, 0, 170)' : 'rgb(30, 136, 229)'
                //outline, 焦點所在停點之輪廓; radio之輪廓畫於其外之項目
                let outline = () => page.evaluate(() => {
                    let e = document.activeElement
                    let c = window.getComputedStyle(e.type === 'radio' ? e.parentElement : e)
                    return `${window.stopOf()} ${c.outlineStyle} ${c.outlineStyle === 'none' ? '' : `${c.outlineWidth} ${c.outlineOffset} ${c.outlineColor}`}`.trim()
                })
                await mountFlat(page, { outlineColorFocus: color })
                await page.keyboard.press('Tab')
                assert.equal(await outline(), `trigger solid 2px 1px ${exp}`)
                await openByKey(page)
                let rs = [await outline()]
                for (let i = 1; i < STOPS.length; i++) {
                    await press(page, 'Tab') //確認鈕有過場, 等靜止後才讀
                    rs.push(await outline())
                }
                assert.deepEqual(rs, STOPS.map((s) => (s.startsWith('text') ? `${s} none` : `${s} solid 2px ${s.startsWith('radio') ? '0px' : '1px'} ${exp}`)))
                let mouse = []
                for (let e of [sliderOf(page, 'Color field'), sliderOf(page, 'Hue'), iconOf(page, 'Color field'), radioOf(page, 'HSVA')]) {
                    await e.click()
                    await away(page)
                    mouse.push(await outline())
                }
                assert.deepEqual(mouse, ['slider:Color field none', 'slider:Hue none', 'radio:Color field none', 'radio:HSVA none'])
            })

        }

    })


    describe('執行中切換', function() {

        it('theme、顏色與size: 待選色、數值模式、編輯中之文字與焦點不變', async function() {
            await openFlat(page)
            await setMode(page, 'HSVA')
            await typeInto(page, 'H', '10.')
            let r0 = await look(page)
            assert.equal(r0.inputs.H, '10.')
            let bg = () => page.evaluate(() => window.colorsOf(0).popup)
            assert.equal(await bg(), 'rgb(255, 255, 255)')
            await setProps({ theme: 'dark' })
            assert.equal(await bg(), 'rgb(38, 39, 42)')
            await setProps({ panelBackgroundColor: '#fff0f3' })
            assert.equal(await bg(), 'rgb(255, 240, 243)')
            await setProps({ size: 200, space: 8 })
            assert.deepEqual([(await rects()).outer.w, await look(page)], [218, r0])
            assert.deepEqual(await logOf(page), [])
        })

        it('type: 待選色不變, 無效值即為HSVA, 不發出', async function() {
            await openFlat(page)
            await typeInto(page, 'R', '99')
            let b0 = (await look(page)).blocks
            for (let [type, name] of [['LUMP', 'Palette'], ['', 'Color field'], ['LUMP', 'Palette'], [null, 'Color field']]) {
                await setProps({ type })
                let r = await look(page)
                assert.deepEqual([r.blocks, r.checked[0]], [b0, name])
            }
            assert.deepEqual(await logOf(page), [])
        })

        it('panelMode: 開啟中立即換版面而待選色保留, 數值模式回到RGBA, 編輯中之文字捨棄, 不發出', async function() {
            await openFlat(page)
            await setMode(page, 'HSVA')
            await typeInto(page, 'H', '10.')
            let c = (await look(page)).blocks[1]
            assert.notEqual(c, V)
            for (let panelMode of ['boxed', null]) {
                await setProps({ panelMode })
                assert.deepEqual([await look(page), await page.evaluate(() => window.colorsOf(0).panelBlocks)], [null, [V, c]])
                await setProps({ panelMode: 'flat' })
                let r = await look(page)
                assert.deepEqual([r.blocks, r.checked], [[V, c], ['Color field', 'RGBA']])
            }
            assert.deepEqual([await logOf(page), await stateOf(page)], [[], 'opened'])
        })

        it('拖成X、外部改為Y、再由外部改回X: 色塊、滑桿與輸入框皆為X', async function() {
            await openFlat(page)
            await dragSlider(page, 'R', 0.9)
            let x = await look(page)
            assert.notEqual(x.blocks[1], V)
            await setProps({ value: '#102030' })
            assert.equal((await look(page)).inputs.HEX, '#102030')
            await setProps({ value: x.blocks[1] })
            let r = await look(page)
            assert.deepEqual([r.inputs, r.sliders, r.blocks], [x.inputs, x.sliders, [x.blocks[1], x.blocks[1]]])
        })

    })


    describe('窄畫面', function() {

        let br = null
        before(async function() {
            this.timeout(600000)
            br = await launchBrowser({ showScrollbars: true })
        })
        after(async function() {
            this.timeout(600000)
            if (br) {
                await br.close()
            }
        })

        //layout, 彈窗、工具列、中段與確認鈕之現況: 相對於視窗之上下緣, 是否可點到, 以及中段之捲動量
        let layout = () => page.evaluate(() => {
            let ct = window.ctOf(0)
            let root = ct.querySelector('.WColorSelectFlatCore')
            let mid = root.querySelector('.WColorSelectFlatCoreMiddle')
            let at = (e) => {
                let q = e.getBoundingClientRect()
                return [q.top, q.bottom]
            }
            //hit, 元素中心點之最上層元素為其本身或其內容
            let hit = (e) => {
                let q = e.getBoundingClientRect()
                let h = document.elementFromPoint((q.left + q.right) / 2, (q.top + q.bottom) / 2)
                return !!h && e.contains(h)
            }
            return {
                outer: at(ct),
                tool: at(root.firstElementChild),
                tools: Array.from(root.firstElementChild.children).filter((e) => e.offsetHeight > 0).map(hit), //略過無高度之空白間隔
                btn: at(root.querySelector('.WButtonChipBtn')),
                btnHit: hit(root.querySelector('.WButtonChipBtn')),
                hex: hit(root.querySelector('input[aria-label="HEX"]')),
                last: mid ? hit(Array.from(mid.querySelectorAll('input:not([type="radio"])')).pop()) : null, //中段最末列之輸入框
                mid: mid ? [mid.scrollTop, mid.scrollHeight, mid.clientHeight] : null,
                ct: [ct.scrollTop, ct.scrollHeight, ct.clientHeight],
            }
        })

        //openAt, 觸發區距頂pad時以滑鼠展開
        let openAt = async (width, height, pad) => {
            await open({ viewport: { width, height } }, br)
            await mountFlat(page, {}, { hostStyle: `padding-top:${pad}px;` })
            await page.locator('#cs0 .WTooltipTrigger').click()
            await page.waitForFunction(() => window.panelOf(0).getAttribute('state') === 'opened', null, { timeout: 10000 })
            await away(page)
        }

        for (let height of [760, 600, 480, 360]) {
            for (let [at, pad] of [['上', 20], ['中', Math.round(height / 2) - 10], ['下', height - 60]]) {

                it(`可視高${height}、觸發區在${at}: 彈窗不超出視窗, 工具列與確認鈕恆可見可點, 放不下時只捲中段`, async function() {
                    await openAt(800, height, pad)
                    let r = await layout()
                    assert.ok(r.outer[0] >= 0 && r.outer[1] <= height, `out of viewport ${JSON.stringify(r)}`)
                    assert.ok(r.tools.length === 3 && r.tools.every(Boolean), `toolbar ${JSON.stringify(r)}`)
                    assert.deepEqual([r.hex, r.btnHit], [true, true], `confirm row ${JSON.stringify(r)}`)
                    assert.equal(r.ct[1], r.ct[2], `container scrolls ${JSON.stringify(r)}`)
                    let full = r.outer[1] - r.outer[0] === 476
                    assert.equal(r.mid[1] > r.mid[2], !full, JSON.stringify(r))
                    assert.equal(r.last, full, JSON.stringify(r))

                    //滾輪於中段上: 只捲中段, 可捲至最末列, 工具列與確認鈕不動
                    if (!full) {
                        let q = (await rects()).outer
                        await page.mouse.move(q.x + q.w / 2, (r.tool[1] + r.btn[0]) / 2)
                        await page.mouse.wheel(0, 600)
                        await settle(page)
                        let t = await layout()
                        assert.equal(t.mid[0], t.mid[1] - t.mid[2], JSON.stringify(t))
                        assert.equal(t.last, true, `last row not reachable ${JSON.stringify(t)}`)
                        assert.deepEqual([t.outer, t.tool, t.btn, t.btnHit], [r.outer, r.tool, r.btn, true])
                    }

                    await confirm(page)
                    assert.deepEqual(await logOf(page), [{ k: 0, name: 'input', v: V }])
                })

            }
        }

        it('可視高200、觸發區在中(R-CS-FLATFIT之下限以下): 整個面板可捲動, 捲到底可點到確認鈕並發出', async function() {
            await openAt(800, 200, 80)
            let r = await layout()
            assert.ok(r.outer[0] >= 0 && r.outer[1] <= 200, JSON.stringify(r))
            assert.ok(r.ct[1] > r.ct[2] && !r.btnHit, `前提: 工具列與確認列放不下 ${JSON.stringify(r)}`)
            let q = (await rects()).outer
            await page.mouse.move(q.x + q.w / 2, q.y + 15) //工具列上: 中段先捲至底才輪到面板者, 不在此驗
            await page.mouse.wheel(0, 900)
            await settle(page)
            r = await layout()
            assert.equal(r.ct[0], r.ct[1] - r.ct[2], JSON.stringify(r))
            assert.deepEqual([r.btnHit, r.hex], [true, true], JSON.stringify(r))
            await confirm(page)
            assert.deepEqual(await logOf(page), [{ k: 0, name: 'input', v: V }])
        })

        it('可視高360: 以Tab依序移焦, 停在中段者皆捲入可見範圍, 工具列與確認鈕不動', async function() {
            await open({ viewport: { width: 800, height: 360 } }, br)
            await mountFlat(page)
            await openByKey(page)
            let r0 = await layout()
            assert.ok(r0.mid[1] > r0.mid[2], JSON.stringify(r0))
            let seen = []
            for (let key of [...new Array(14).fill('Tab'), ...new Array(14).fill('Shift+Tab')]) {
                let [name] = await tab(page, 1, key)
                await settle(page)
                let q = await page.evaluate(() => {
                    let e = document.activeElement
                    let mid = document.querySelector('.WColorSelectFlatCoreMiddle')
                    if (!mid.contains(e)) {
                        return null
                    }
                    let q = e.getBoundingClientRect()
                    let m = mid.getBoundingClientRect()
                    return { top: q.top - m.top, bottom: m.bottom - q.bottom, h: q.height, mh: m.height }
                })
                if (q) {
                    seen.push(name)
                    //高於中段者(色域)至少填滿中段, 其餘整個落在中段內
                    let ok = q.h > q.mh ? (q.top <= 1 || q.bottom <= 1) : (q.top >= 0 && q.bottom >= 0)
                    assert.ok(ok, `${key} ${name} ${JSON.stringify(q)}`)
                }
                let r = await layout()
                assert.deepEqual([r.tool, r.btn, r.ct[0]], [r0.tool, r0.btn, 0], name)
            }
            assert.ok(new Set(seen).size >= 8, seen.join())
        })

        for (let [width, height] of [[320, 480], [800, 400]]) {

            it(`${width}×${height}(原生捲軸佔寬): 內容寬不變而無水平捲軸, 不必捲動即可確認`, async function() {
                await open({ viewport: { width, height } }, br)
                await mountFlat(page)
                await page.locator('#cs0 .WTooltipTrigger').click()
                await page.waitForFunction(() => window.panelOf(0).getAttribute('state') === 'opened', null, { timeout: 10000 })
                await away(page)
                let r = await rects()
                assert.ok(r.outer.w > 250 && r.outer.x >= 0 && r.outer.x + r.outer.w <= width && r.outer.y + r.outer.h <= height, JSON.stringify(r.outer))
                assert.equal(r.scroll[0], r.scroll[1])
                assert.deepEqual(r.rows.map((e) => e.w), r.rows.map(() => 224))
                assert.ok(r.btn.y + r.btn.h <= r.outer.h, `confirm not visible ${JSON.stringify(r.btn)}`)
                if (width === 320) {
                    await assertPic('color-select-flat-light-5-narrow', { x: 0, y: 0, width, height })
                }
                await confirm(page)
                assert.deepEqual(await logOf(page), [{ k: 0, name: 'input', v: V }])
            })

        }

    })


    describe('觸控', function() {

        it('拖色域與滑桿: 顏色改變, 頁面不捲動', async function() {
            await open({ hasTouch: true })
            await mountFlat(page, { value: OPAQUE }, { hostStyle: 'height:3000px;' })
            await page.locator('#cs0 .WTooltipTrigger').tap()
            await page.waitForFunction(() => window.panelOf(0).getAttribute('state') === 'opened', null, { timeout: 10000 })
            await settle(page)
            let cdp = await ctx.newCDPSession(page)
            let send = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
            let drag = async (name, to) => {
                let q = await sliderOf(page, name).boundingBox()
                let x0 = q.x + q.width / 2
                let y0 = q.y + q.height / 2
                let x1 = q.x + to[0] * q.width
                let y1 = q.y + to[1] * q.height
                await send('touchStart', x0, y0)
                for (let i = 1; i <= 8; i++) {
                    await send('touchMove', x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8)
                }
                await settle(page) //放開前先等畫面更新, 理由同test/tools/dragMouse.mjs
                await send('touchEnd')
                await settle(page)
            }
            await drag('Color field', [1.1, -0.1])
            assert.equal((await look(page)).inputs.HEX, '#0055FF')
            await drag('Hue', [-0.03, 0.5])
            assert.equal((await look(page)).inputs.HEX, '#FF0000')
            assert.deepEqual([await page.evaluate(() => window.scrollY), await stateOf(page), await logOf(page)], [0, 'opened', []])
        })

    })


    describe('容器', function() {

        it('置於對話框內: 彈窗在對話框之上; Esc依序只關提示窗、彈窗, 對話框仍開啟', async function() {
            await mountFlat(page, {}, { dialog: true })
            await page.waitForFunction(() => window.vm.$refs.cs && window.vm.$refs.cs[0], null, { timeout: 10000 })
            await settle(page)
            await openByKey(page)
            assert.equal(await sliderOf(page, 'Hue').evaluate((e) => {
                let q = e.getBoundingClientRect()
                return e.contains(document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2))
            }), true)
            let now = async () => [await page.evaluate(() => window.tips().filter((s) => s === 'Color field').length), await stateOf(page), await page.evaluate(() => window.vm.dialog)]
            assert.deepEqual(await now(), [1, 'opened', true])
            await press(page, 'Escape')
            assert.deepEqual(await now(), [0, 'opened', true])
            await press(page, 'Escape')
            assert.deepEqual(await now(), [0, 'hidden', true])
        })

        it('置於捲動容器內: 彈窗不被容器裁切', async function() {
            await openFlat(page, {}, { hostStyle: 'height:100px; overflow:auto;', itemStyle: 'height:800px;' })
            assert.equal((await rects()).outer.h, 476)
            assert.equal(await confirmOf(page).evaluate((e) => {
                let q = e.getBoundingClientRect()
                return q.top > 100 && e.contains(document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2))
            }), true)
            await confirm(page)
            assert.equal((await logOf(page)).length, 1)
        })

    })


    describe('讀屏屬性與提示窗', function() {

        //axOf, 彈窗內可聚焦項目之無障礙角色、名稱與狀態, 依文件次序
        let axOf = async () => {
            let cdp = await ctx.newCDPSession(page)
            let { nodes } = await cdp.send('Accessibility.getFullAXTree')
            await cdp.detach()
            let byId = new Map(nodes.map((n) => [n.nodeId, n]))
            let rs = []
            let walk = (id) => {
                let n = byId.get(id)
                if (!n) {
                    return
                }
                let prop = (k) => {
                    let p = (n.properties || []).find((v) => v.name === k)
                    return p ? p.value.value : undefined
                }
                if (!n.ignored && prop('focusable')) {
                    let s = `${n.role.value}:${n.name ? n.name.value : ''}`
                    if (prop('checked') !== undefined) {
                        s += ` checked=${prop('checked')}`
                    }
                    if (n.role.value === 'slider') {
                        s += ` ${n.value ? n.value.value : ''} of ${prop('valuemin')}~${prop('valuemax')}` //此處不含aria-valuetext, 由look之valuetext驗
                    }
                    if (prop('invalid') === 'true') {
                        s += ' invalid'
                    }
                    rs.push(s)
                }
                (n.childIds || []).forEach(walk)
            }
            walk(nodes[0].nodeId)
            return rs.filter((s) => !s.startsWith('RootWebArea'))
        }

        let NAMES = ['Field', 'Lump', 'Eye', 'Hu', 'Al']
        let RUNS = [
            ['未給提示文字', {}, ['Color field', 'Palette', 'Pick from screen', 'Hue', 'Alpha']],
            ['有給提示文字', { menuIconHsvaTooltip: 'Field', menuIconLumpTooltip: 'Lump', menuIconEyeDropperTooltip: 'Eye', hueTooltip: 'Hu', alphaTooltip: 'Al' }, NAMES],
            ['提示文字給空字串', { menuIconHsvaTooltip: '', menuIconLumpTooltip: '', menuIconEyeDropperTooltip: '', hueTooltip: '', alphaTooltip: '' }, ['Color field', 'Palette', 'Pick from screen', 'Hue', 'Alpha']],
        ]

        RUNS.forEach(([title, props, [field, lump, eye, hue, alpha]]) => {

            it(`${title}: 各停點之角色、名稱與狀態`, async function() {
                await openFlat(page, { value: OPAQUE, ...props })
                let stops = await axOf()
                let from = stops.findIndex((s) => s.startsWith('radio:'))
                assert.deepEqual(stops.slice(from, from + 17), [
                    `radio:${field} checked=true`, `radio:${lump} checked=false`, `button:${eye}`,
                    `slider:${field} 75 of 0~100`, `slider:${hue} 220 of 0~360`, `slider:${alpha} 1 of 0~1`,
                    'radio:RGBA checked=true', 'radio:HSVA checked=false',
                    'slider:R 51 of 0~255', 'textbox:R', 'slider:G 102 of 0~255', 'textbox:G', 'slider:B 204 of 0~255', 'textbox:B', 'slider:A 1 of 0~1', 'textbox:A',
                    'textbox:HEX',
                ])
                //確認鈕之角色在其外層
                assert.deepEqual(await confirmOf(page).evaluate((e) => {
                    let b = e.closest('[role="button"]')
                    return [b !== null, b && b.textContent.trim()]
                }), [true, 'Confirm'])
                assert.deepEqual(await page.evaluate(() => Array.from(window.panelOf(0).querySelectorAll('[role="radiogroup"]')).map((e) => e.getAttribute('aria-label'))), ['HSVA / LUMP', 'RGBA / HSVA'])
                //輸入框之輸入屬性
                assert.deepEqual(await inputOf(page, 'R').evaluate((e) => [e.getAttribute('inputmode'), e.getAttribute('spellcheck')]), ['decimal', null])
                assert.deepEqual(await inputOf(page, 'HEX').evaluate((e) => [e.getAttribute('inputmode'), e.getAttribute('spellcheck'), e.getAttribute('autocomplete')]), [null, 'false', 'off'])
            })

        })

        it('狀態隨操作更新: 選取、數值、無效', async function() {
            await openFlat(page, { value: OPAQUE })
            await setMode(page, 'HSVA')
            await dragSlider(page, 'Alpha', -0.03)
            await typeInto(page, 'S', 'x')
            let stops = await axOf()
            let has = (s) => stops.includes(s)
            assert.deepEqual([has('radio:HSVA checked=true'), has('radio:RGBA checked=false'), has('slider:Alpha 0 of 0~1'), has('slider:S 0.75 of 0~1'), has('textbox:S invalid'), has('textbox:V')], [true, true, true, true, true, true], stops.join('\n'))
        })

        it('提示窗: 滑鼠移入圖示、色相、透明度與兩色塊各顯示其文字; 給空字串者不顯示', async function() {
            let texts = { menuIconHsvaTooltip: 'Field', menuIconLumpTooltip: 'Lump', menuIconEyeDropperTooltip: 'Eye', hueTooltip: 'Hu', alphaTooltip: 'Al', colorBlockOriTooltip: 'Ori', colorBlockNewTooltip: 'Now' }
            let hoverAll = async () => {
                let rs = []
                let blocks = page.locator('.WColorSelectFlatCore > div').first().locator('> div').last().locator('.WTooltipTrigger')
                let icons = page.locator('.WColorSelectFlatCoreItem')
                for (let e of [icons.nth(0), icons.nth(1), page.locator('.WColorSelectFlatCoreEyeDropper'), page.locator('.WColorSelectFlatCoreBar').nth(0), page.locator('.WColorSelectFlatCoreBar').nth(1), blocks.nth(0), blocks.nth(1), page.locator('.WColorSelectFlatCoreBar').nth(2)]) {
                    await e.hover()
                    await settle(page)
                    rs.push((await page.evaluate(() => window.tips())).join('+'))
                    await away(page)
                    assert.deepEqual(await page.evaluate(() => window.tips()), [])
                }
                return rs
            }
            await openFlat(page, texts)
            assert.deepEqual(await hoverAll(), ['Field', 'Lump', 'Eye', 'Hu', 'Al', 'Ori', 'Now', ''])
            let keys = Object.keys(texts)
            await setProps(Object.fromEntries(keys.map((k) => [k, ''])))
            assert.deepEqual(await hoverAll(), ['', '', '', '', '', '', '', ''])
            await setProps(Object.fromEntries(keys.map((k) => [k, null])))
            assert.deepEqual(await hoverAll(), ['Color field', 'Palette', 'Pick from screen', 'Hue', 'Alpha', 'Current', 'New', ''])
        })

    })


    describe('使用端之整組參數', function() {

        it('尺寸、文字與顏色一併給予時皆生效, 確認回值正確', async function() {
            await openFlat(page, {
                theme: 'dark',
                showColorText: false,
                btnText: 'OK',
                panelBackgroundColor: '#1e1f22',
                panelBorderColor: 'rgba(255,255,255,0.3)',
                panelBorderRadius: 8,
                outlineColorFocus: '#1976D2',
                inputBorderColorActive: '#5cc8e6',
                btnBackgroundColor: '#1976d2',
            })
            let css = await page.evaluate(() => {
                let c = window.getComputedStyle(window.ctOf(0))
                return [window.colorsOf(0).popup, window.colorsOf(0).text, c.borderTopColor, c.borderTopLeftRadius, window.getComputedStyle(window.ctOf(0).parentElement).borderTopLeftRadius, c.colorScheme]
            })
            assert.deepEqual(css, ['rgb(30, 31, 34)', null, 'rgba(255, 255, 255, 0.3)', '8px', '8px', 'dark'])
            assert.equal(await confirmOf(page).evaluate((e) => e.textContent.trim()), 'OK')
            await dragSlider(page, 'Color field', 1.1, -0.1)
            await dragSlider(page, 'Alpha', 1.05)
            await confirm(page)
            assert.deepEqual(await logOf(page), [{ k: 0, name: 'input', v: 'rgba(0, 85, 255, 1)' }])
        })

    })


    it('同頁兩個實例: 切換群組與待選色互不影響', async function() {
        await mount(page, { list: [{ value: V, panelMode: 'flat', ...SIZE }, { value: OPAQUE, panelMode: 'flat', ...SIZE }], hostStyle: 'flex-direction:column;' })
        await openPanel(page, 0)
        await setMode(page, 'HSVA')
        await closePanel(page, 0)
        await openPanel(page, 1)
        assert.deepEqual(await page.evaluate(() => [window.flatOf(0), window.flatOf(1).checked, window.flatOf(1).inputs.HEX]), [null, ['Color field', 'RGBA'], '#3366CC'])
    })

})
