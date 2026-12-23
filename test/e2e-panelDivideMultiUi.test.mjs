import assert from 'assert'
import { near, assertNear, setupPanel } from './tools/e2ePanelDivideMulti.mjs'


//e2e-panelDivideMultiUi: WPanelDivideMulti之工具列、下拉選單、setLayout、捲動與事件之真瀏覽器測試; 佈局、格子與分隔條見e2e-panelDivideMulti


let NAME = 'e2e-panelDivideMultiUi'


describe(NAME, function() {
    this.timeout(180000)

    let { mount, probe, until, set, evs, clearEvs, noErr, logs } = setupPanel(NAME)
    let P = { slots: ['plain'], sync: true }
    let T = { slots: ['plain', 'toolbar'], sync: true }

    //names, 目前之事件名稱序列(不含resize)
    let names = (page) => page.evaluate(() => window.vm.evs.filter((e) => e[0] !== 'resize').map((e) => e[0]))

    //sel, 下拉選單之觸發框與清單之幾何; 清單項目為帶line-height之區塊
    let sel = (page) => page.evaluate(() => {
        let rg = document.createRange()
        let tx = (e) => {
            rg.selectNodeContents(e)
            return rg.getBoundingClientRect().left
        }
        let trg = document.querySelector('#cmp [tabindex="0"]')
        let box = trg.closest('[ev-resize]').parentElement
        let w = document.createTreeWalker(trg, NodeFilter.SHOW_TEXT)
        let t = null
        while (w.nextNode()) {
            if (w.currentNode.textContent.trim()) {
                t = w.currentNode
                break
            }
        }
        let its = [...document.querySelectorAll('.WTextSuggestItem')].filter((e) => e.offsetParent !== null).map((e) => {
            let c = e.firstElementChild
            let r = e.getBoundingClientRect()
            return { text: c.innerText.trim(), left: r.left, right: r.right, textLeft: tx(c), bg: getComputedStyle(c).backgroundColor }
        })
        let r = box.getBoundingClientRect()
        return { left: r.left, right: r.right, bottom: r.bottom, text: t.textContent.trim(), textLeft: tx(t), its }
    })
    //still, 等過場結束: 高負載時過場會晚開始, 固定等待後再等到無進行中之過場
    let still = async (page) => {
        await page.waitForTimeout(400)
        await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' && a.playState !== 'pending'))
    }
    let open = async (page) => {
        await page.locator('#cmp [tabindex="0"]').first().click()
        await page.waitForFunction(() => [...document.querySelectorAll('.WTextSuggestItem')].some((e) => e.offsetParent !== null))
        await still(page) //彈窗淡入
    }
    let pick = async (page, text) => {
        await page.locator('.WTextSuggestItem', { hasText: text }).click()
    }

    describe('工具列與下拉選單', function() {

        it('未給showToolbar: 不顯示工具列', async function() {
            let page = await mount({ ...T, props: { rows: 2, cols: 2 } })
            assert.strictEqual(await page.locator('#btnL').count(), 0)
            assertNear((await probe(page)).panes[0].r, [0, 0, 400, 200])
        })

        it('未給工具列左slot: 下拉靠工具列左內距, 不留空白包裝', async function() {
            let page = await mount({ ...P, props: { rows: 2, cols: 2, showToolbar: true } })
            assertNear((await sel(page)).left, 10, 1)
            noErr()
        })

        it('未給工具列右slot: 寬度僅容下拉時工具列不換行增高', async function() {
            let page = await mount({ ...P, props: { rows: 2, cols: 2, showToolbar: true, toolbarHeight: 1, selectProps: { width: 60 } } })
            let top = (await probe(page)).panes[0].r[1]
            await page.evaluate(() => {
                window.vm.style = 'width:85px; height:400px;'
            })
            await until(page, (q) => near(q.panes[0].v[3], 42.5))
            assertNear((await probe(page)).panes[0].r[1], top)
            noErr()
        })

        it('下拉寬為最長選項文字加左右內距、框線與展開圖標', async function() {
            let page = await mount({ ...P, props: { rows: 2, cols: 2, showToolbar: true, layouts: ['1:1', { rows: 2, cols: 2, text: '很長很長的佈局名稱' }] } })
            let m = await page.evaluate(() => {
                let trg = document.querySelector('#cmp [tabindex="0"]')
                let w = document.createTreeWalker(trg, NodeFilter.SHOW_TEXT)
                let t = null
                while (w.nextNode()) {
                    if (w.currentNode.textContent.trim()) {
                        t = w.currentNode
                        break
                    }
                }
                let rg = document.createRange()
                rg.selectNodeContents(t)
                return { text: rg.getBoundingClientRect().width, box: trg.closest('[ev-resize]').parentElement.getBoundingClientRect().width }
            })
            //9+1(左內距與框線) + 9+1+14+6(右內距、框線、圖標與其間隙)
            assertNear(m.box - m.text, 40, 0.5)
            noErr()
        })

        it('工具列高36, 面板區為其餘高度; 下拉顯示目前佈局, 選取後切換並發出事件', async function() {
            let page = await mount({ ...T, props: { rows: 2, cols: 2, showToolbar: true } })
            assertNear((await probe(page)).panes[0].r, [0, 36, 400, 182])
            await open(page)
            let s = await sel(page)
            assert.strictEqual(s.text, '2:2')
            assert.deepStrictEqual(s.its.map((v) => v.text), ['1:1', '1:2', '2:1', '2:2'])
            //清單與觸發框左右緣對齊, 選項文字與觸發文字左緣對齊
            assert.ok(s.its.every((v) => near(v.left, s.left, 1) && near(v.right, s.right, 1) && near(v.textLeft, s.textLeft, 1)), JSON.stringify(s))
            assert.deepStrictEqual(s.its.map((v) => v.bg === 'rgb(232, 241, 251)'), [false, false, false, true])
            await pick(page, '1:2')
            await until(page, (q) => q.panes.length === 2)
            assert.deepStrictEqual(await evs(page, 'update:rows'), [1])
            assert.deepStrictEqual(await evs(page, 'update:cols'), [])
            assert.deepStrictEqual(await evs(page, 'change-layout'), [{ rows: 1, cols: 2 }])
            noErr()
        })

        it('下拉選到目前之佈局、setLayout至目前之佈局: 不發任何事件', async function() {
            let page = await mount({ ...T, props: { rows: 2, cols: 2, showToolbar: true } })
            await clearEvs(page)
            await open(page)
            await pick(page, '2:2')
            await page.locator('#btnSame').click()
            await page.evaluate(() => window.vm.$refs.cmp.setLayout(2, 2))
            await until(page, (q) => q.panes.length === 4)
            assert.deepStrictEqual(await names(page), [])
            noErr()
        })

        it('setLayout只改列或只改欄: 只發改變者之update, change-layout發一次; 兩者皆改則各一', async function() {
            let page = await mount({ ...P, props: { rows: 2, cols: 2 } })
            let go = async (r, c) => {
                await clearEvs(page)
                await page.evaluate((a) => window.vm.$refs.cmp.setLayout(a[0], a[1]), [r, c])
                await until(page, (q) => q.panes.length === r * c)
                return await page.evaluate(() => window.vm.evs.filter((e) => e[0] !== 'resize'))
            }
            assert.deepStrictEqual(await go(3, 2), [['update:rows', 3], ['change-layout', { rows: 3, cols: 2 }]])
            assert.deepStrictEqual(await go(3, 1), [['update:cols', 1], ['change-layout', { rows: 3, cols: 1 }]])
            assert.deepStrictEqual(await go(2, 3), [['update:rows', 2], ['update:cols', 3], ['change-layout', { rows: 2, cols: 3 }]])
            noErr()
        })

        it('傳入值不在清單而回退時: setLayout一併更正兩軸使父層一致; setLayout至回退後之佈局不發事件', async function() {
            let page = await mount({ ...P, props: { rows: 3, cols: 3, layouts: ['1:1', '1:2'] } })
            await until(page, (q) => q.panes.length === 1)
            await clearEvs(page)
            await page.evaluate(() => window.vm.$refs.cmp.setLayout(1, 1))
            assert.deepStrictEqual(await names(page), [])
            await page.evaluate(() => window.vm.$refs.cmp.setLayout(1, 2))
            await until(page, (q) => q.panes.length === 2)
            assert.deepStrictEqual(await names(page), ['update:rows', 'update:cols', 'change-layout'])
            assert.deepStrictEqual(await page.evaluate(() => [window.vm.p.rows, window.vm.p.cols]), [1, 2])
            assert.deepStrictEqual(logs().pageerror, [])
        })

        it('左右slot: 帶出rows、cols、setLayout; 目前佈局不在選項內時照樣顯示rows:cols', async function() {
            let page = await mount({ ...T, props: { rows: 2, cols: 2, showToolbar: true } })
            assert.strictEqual(await page.locator('#btnL').innerText(), '2x2')
            await page.locator('#btnL').click()
            await until(page, (q) => q.panes.length === 12)
            assert.strictEqual(await page.locator('#btnL').innerText(), '3x4')
            assert.strictEqual((await sel(page)).text, '3:4')
            let r = await page.locator('#btnSame').boundingBox()
            assertNear(r.x + r.width, 790, 1)
            noErr()
        })

        it('layouts為物件: 選項顯示text; setLayout至清單外之佈局時佈局不變、不發事件並提示一次', async function() {
            let layouts = [{ rows: 1, cols: 1, text: 'one' }, { rows: 1, cols: 2, text: 'side by side' }]
            let page = await mount({ ...T, props: { rows: 1, cols: 2, showToolbar: true, layouts } })
            let s0 = await sel(page)
            assert.strictEqual(s0.text, 'side by side')
            await open(page)
            assert.deepStrictEqual((await sel(page)).its.map((v) => v.text), ['one', 'side by side'])
            await pick(page, 'one')
            await until(page, (q) => q.panes.length === 1)
            let s1 = await sel(page)
            assertNear(s1.right - s1.left, s0.right - s0.left) //寬度依最長選項, 不隨目前選項改變
            noErr()
            await set(page, { rows: 1, cols: 2 })
            await until(page, (q) => q.panes.length === 2)
            await clearEvs(page)
            await page.locator('#btnL').click()
            await until(page, (q) => q.panes.length === 2)
            assert.deepStrictEqual(await names(page), [])
            assert.strictEqual(logs().error.filter((v) => v.includes('佈局[3:4]不在支援清單[1:1, 1:2]內')).length, 1)
        })

        it('layouts含重複、無效元素與非字串之text: 重複者只列一次, 無效者略過, text以rows:cols代之', async function() {
            let layouts = ['2:2', '2:2', 'x', null, 5, { rows: 0, cols: 1 }, { rows: 1, cols: 3, text: 7 }, { rows: 1, cols: 2, text: '' }]
            let page = await mount({ ...T, props: { rows: 2, cols: 2, showToolbar: true, layouts } })
            await open(page)
            assert.deepStrictEqual((await sel(page)).its.map((v) => v.text), ['2:2', '1:3', '1:2'])
            noErr()
        })

        it('layouts內同一佈局給了不同顯示文字: 以rows:cols顯示並警告, 不依順序擇一', async function() {
            let layouts = [{ rows: 1, cols: 2, text: 'p' }, { rows: 1, cols: 2, text: 'q' }, { rows: 1, cols: 1, text: 'one' }]
            let page = await mount({ ...T, props: { rows: 1, cols: 2, showToolbar: true, layouts } })
            assert.strictEqual((await sel(page)).text, '1:2')
            await open(page)
            assert.deepStrictEqual((await sel(page)).its.map((v) => v.text), ['1:2', 'one'])
            assert.deepStrictEqual(logs().warn, ['WPanelDivideMulti: 佈局[1:2]重複而顯示文字不同, 以\'1:2\'顯示'])
            noErr()
        })

        it('layouts為空陣列: 不限制佈局, 下拉為預設四項; 全部無效時回退1:1且下拉無選項', async function() {
            let page = await mount({ ...T, props: { rows: 3, cols: 2, showToolbar: true, layouts: [] } })
            await until(page, (q) => q.panes.length === 6)
            await open(page)
            assert.deepStrictEqual((await sel(page)).its.map((v) => v.text), ['1:1', '1:2', '2:1', '2:2'])
            noErr()
            let page2 = await mount({ ...T, props: { rows: 2, cols: 2, showToolbar: true, layouts: ['x'] } })
            await until(page2, (q) => q.panes.length === 1)
            assert.strictEqual((await sel(page2)).text, '1:1')
            assert.ok(logs().error.some((v) => v.includes('佈局[2:2]不在支援清單[]內')))
            assert.deepStrictEqual(logs().pageerror, [])
        })

        it('selectProps與選單slot: 只覆寫所給項目; showSelect為false時不顯示下拉', async function() {
            let selectProps = { width: 130, textColor: '#fff', backgroundColor: '#123456', itemBackgroundColorActive: '#5a1d3c' }
            let page = await mount({ slots: ['plain', 'icon'], sync: true, props: { rows: 2, cols: 2, showToolbar: true, selectProps } })
            await open(page)
            let s = await sel(page)
            assertNear(s.right - s.left, 130)
            assert.strictEqual(s.text, '2 by 2')
            assert.deepStrictEqual(s.its.map((v) => v.text), ['1 by 1', '1 by 2', '2 by 1', '2 by 2'])
            assert.strictEqual(s.its[3].bg, 'rgb(90, 29, 60)')
            assert.deepStrictEqual(await page.locator('.selItem').evaluateAll((es) => es.map((e) => e.getAttribute('data-active'))), [null, null, null, 'true'])
            assert.strictEqual(await page.locator('#selText').evaluate((e) => getComputedStyle(e).color), 'rgb(255, 255, 255)')
            await set(page, { showSelect: false })
            await page.waitForFunction(() => !document.querySelector('#selText'))
            noErr()
        })

        it('selectProps之值為undefined者視為未給, null照傳; 不蓋掉items、value、keyText與選取', async function() {
            let page = await mount({ ...T, props: { rows: 2, cols: 2, showToolbar: true } })
            let style = () => page.evaluate(() => {
                let e = document.querySelector('#cmp [tabindex="0"]').closest('[ev-resize]').parentElement
                let box = e.querySelector('[tabindex="0"]')
                let st = getComputedStyle(box.firstElementChild || box)
                return { w: Math.round(e.getBoundingClientRect().width), color: st.color }
            })
            let base = await style()
            await page.evaluate(() => {
                window.vm.$set(window.vm.p, 'selectProps', { textColor: undefined, width: undefined, textFontSize: undefined })
            })
            await until(page, () => true)
            assert.deepStrictEqual(await style(), base)
            //null照傳: 無陰影與否不影響文字, 寬度null即依內容計算
            await page.evaluate(() => {
                window.vm.$set(window.vm.p, 'selectProps', { width: null, items: ['zz'], value: 'zz', keyText: 'nokey' })
            })
            await until(page, () => true)
            assert.strictEqual((await sel(page)).text, '2:2')
            await open(page)
            assert.deepStrictEqual((await sel(page)).its.map((v) => v.text), ['1:1', '1:2', '2:1', '2:2'])
            await pick(page, '2:1')
            await until(page, (q) => q.panes.length === 2)
            assert.deepStrictEqual(await evs(page, 'change-layout'), [{ rows: 2, cols: 1 }])
            noErr()
        })

        it('下拉之預設(淺色)外觀: 觸發框與清單項目之字色、底色、框線、字級、列高與最大高度', async function() {
            let page = await mount({ ...T, props: { rows: 2, cols: 2, showToolbar: true, layouts: ['1:1', '1:2', '1:3', '2:1', '2:2', '2:3', '3:1', '3:2', '3:3', '4:1', '4:2', '1:4'] } })
            //觸發框: 帶1px框線之外殼、文字節點之父元素與展開圖標
            let trg = () => page.evaluate(() => {
                let t = document.querySelector('#cmp [tabindex="0"]')
                let bd = t
                while (bd && !(getComputedStyle(bd).borderTopWidth === '1px' && getComputedStyle(bd).borderTopStyle === 'solid')) {
                    bd = bd.parentElement
                }
                let c = getComputedStyle(bd)
                let tn = [...t.querySelectorAll('*')].find((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() !== ''))
                let svg = t.querySelector('svg')
                return {
                    color: getComputedStyle(tn).color,
                    size: getComputedStyle(tn).fontSize,
                    bg: c.backgroundColor,
                    border: c.borderTopColor,
                    radius: c.borderTopLeftRadius,
                    pad: `${c.paddingTop} ${c.paddingLeft}`,
                    shadow: c.boxShadow,
                    icon: svg.getAttribute('width'),
                    iconColor: getComputedStyle(svg).fill,
                }
            })
            assert.deepStrictEqual(await trg(), { color: 'rgb(51, 51, 51)', size: '12.8px', bg: 'rgb(255, 255, 255)', border: 'rgb(204, 204, 204)', radius: '4px', pad: '0px 9px', shadow: 'none', icon: '14', iconColor: 'rgb(119, 119, 119)' })
            await page.locator('#cmp [tabindex="0"]').hover()
            await still(page)
            let t1 = await trg()
            assert.deepStrictEqual([t1.bg, t1.border], ['rgb(246, 247, 248)', 'rgb(153, 153, 153)'])
            await open(page)
            let its = () => page.evaluate(() => {
                let es = [...document.querySelectorAll('.WTextSuggestItem')].filter((e) => e.offsetParent !== null)
                let it = (e) => {
                    let c = getComputedStyle(e)
                    let ch = getComputedStyle(e.firstElementChild)
                    return { bg: c.backgroundColor, color: ch.color, size: ch.fontSize, lh: ch.lineHeight, h: e.getBoundingClientRect().height }
                }
                let act = es.find((e) => e.firstElementChild.style.background !== '')
                let ov = es[0].parentElement
                while (ov && getComputedStyle(ov).overflowY !== 'scroll') {
                    ov = ov.parentElement
                }
                return { first: it(es[0]), active: it(act), max: ov.clientHeight }
            })
            let a = await its()
            assert.deepStrictEqual([a.first.color, a.first.size, a.first.lh, a.first.bg], ['rgb(68, 68, 68)', '12.8px', '28px', 'rgb(255, 255, 255)'])
            assert.strictEqual(a.first.h, 28)
            assert.strictEqual(a.max, 240)
            assert.strictEqual(a.active.color, 'rgb(21, 101, 192)')
            await page.locator('.WTextSuggestItem').first().hover()
            await still(page)
            let b = await its()
            assert.deepStrictEqual([b.first.bg, b.first.color], ['rgb(242, 242, 242)', 'rgb(34, 34, 34)'])
            noErr()
        })

        it('工具列之預設外觀: 高36、內距3/10、間距10、底色#fff、下緣線#ddd; 各屬性可覆寫', async function() {
            let page = await mount({ ...T, props: { rows: 1, cols: 2, showToolbar: true } })
            let bar = () => page.evaluate(() => {
                let e = document.querySelector('#btnL').parentElement.parentElement
                let c = getComputedStyle(e)
                return { h: e.getBoundingClientRect().height, pad: c.padding, gap: c.columnGap, rowGap: c.rowGap, bg: c.backgroundColor, bd: `${c.borderBottomWidth} ${c.borderBottomStyle} ${c.borderBottomColor}`, lgap: getComputedStyle(document.querySelector('#btnL').parentElement).columnGap }
            })
            assert.deepStrictEqual(await bar(), { h: 36, pad: '3px 10px', gap: '10px', rowGap: '3px', bg: 'rgb(255, 255, 255)', bd: '1px solid rgb(221, 221, 221)', lgap: '10px' })
            await set(page, { toolbarHeight: 50, toolbarPaddingStyle: { v: 4, h: 6 }, toolbarSpace: 7, toolbarBackgroundColor: '#112233', toolbarBorderColor: '#445566' })
            await until(page, (q) => q.panes[0].r[1] > 40)
            assert.deepStrictEqual(await bar(), { h: 50, pad: '4px 6px', gap: '7px', rowGap: '3px', bg: 'rgb(17, 34, 51)', bd: '1px solid rgb(68, 85, 102)', lgap: '7px' })
            assertNear((await probe(page)).panes[0].r, [0, 50, 400, 350])
            noErr()
        })

        it('寬度不足: 工具列換行增高, 面板區隨之縮短而不重疊', async function() {
            let page = await mount({ ...T, style: 'width:150px; height:400px;', props: { rows: 2, cols: 1, showToolbar: true } })
            let r = await until(page, (q) => q.panes[0].r[1] > 50)
            assertNear(r.panes[0].r[1] + r.panes[0].r[3] + r.panes[1].r[3], 400, 0.2)
            let t = await page.locator('#txtR').boundingBox()
            assert.ok(t.y + t.height <= r.panes[0].r[1])
            noErr()
        })

        it('父層以v-show隱藏組件後, 本組件重繪仍維持隱藏', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 2, showToolbar: true } })
            await page.evaluate(() => {
                window.vm.show = false
            })
            await set(page, { cols: 3 })
            await page.waitForFunction(() => window.vm.$refs.cmp.useLayout.cols === 3)
            await page.waitForTimeout(100)
            assert.strictEqual(await page.evaluate(() => getComputedStyle(document.querySelector('#cmp')).display), 'none')
            noErr()
        })

    })

    describe('scrollable', function() {

        let zone = (page) => page.evaluate(() => {
            let e = [...document.querySelectorAll('#cmp div')].find((v) => v.style.overflow === 'auto')
            return e ? { sx: e.scrollWidth - e.clientWidth, sy: e.scrollHeight - e.clientHeight, bar: e.offsetWidth - e.clientWidth } : null
        })

        it('最小寬高之總和大於面板: 兩向可捲動, 各格為最小寬高; 未給scrollable則壓縮於面板內', async function() {
            let page = await mount({ ...P, props: { rows: 6, cols: 9, scrollable: true, sectionWidthMin: 110, sectionHeightMin: 90 } })
            let r = await until(page, (q) => near(q.panes[0].v[3], 110))
            assert.ok(r.panes.every((p) => near(p.v.slice(3), [110, 90])))
            let z = await zone(page)
            assert.ok(z.bar > 0)
            assertNear([z.sx, z.sy], [990 - 800 + z.bar, 540 - 400 + z.bar], 0.5)
            await set(page, { scrollable: false })
            r = await until(page, (q) => near(q.panes[53].r[0] + q.panes[53].r[2], 800))
            assert.strictEqual(await zone(page), null)
            noErr()
        })

        it('只有直向放不下: 不連帶出現橫向捲軸; 面板放得下時無捲軸', async function() {
            let page = await mount({ ...P, props: { rows: 6, cols: 2, scrollable: true, sectionWidthMin: 110, sectionHeightMin: 90 } })
            await until(page, (q) => q.panes[0].v[3] < 400)
            let z = await zone(page)
            assert.deepStrictEqual([z.sx, z.sy], [0, 140])
            await set(page, { rows: 2 })
            await until(page, (q) => q.panes.length === 4 && near(q.panes[0].v.slice(3), [400, 200]))
            z = await zone(page)
            assert.deepStrictEqual([z.sx, z.sy, z.bar], [0, 0, 0])
            //分隔條位於右緣時, 其加寬區不撐出捲軸
            let page2 = await mount({ ...P, props: { rows: 1, cols: 2, scrollable: true, ratiosX: [0.999] } })
            z = await zone(page2)
            assert.deepStrictEqual([z.sx, z.sy], [0, 0])
            noErr()
        })

        it('容器縮小再放大: 不因沿用前次尺寸而閃現捲軸', async function() {
            let page = await mount({ ...P, props: { rows: 2, cols: 2, scrollable: true, sectionWidthMin: 100, sectionHeightMin: 100 } })
            let rs = await page.evaluate(async () => {
                let host = document.querySelector('#host')
                let z = [...document.querySelectorAll('#cmp div')].find((v) => v.style.overflow === 'auto')
                let out = []
                for (let [w, h] of [[700, 350], [500, 260], [800, 400]]) {
                    host.style.width = `${w}px`
                    host.style.height = `${h}px`
                    for (let i = 0; i < 6; i++) {
                        await new Promise((resolve) => requestAnimationFrame(resolve))
                        out.push(z.offsetWidth - z.clientWidth)
                    }
                }
                return out
            })
            assert.ok(rs.every((v) => v === 0), JSON.stringify(rs))
            let r = await until(page, (q) => near(q.panes[0].v[3], 400))
            assertNear(r.panes[0].v.slice(3), [400, 200])
            noErr()
        })

        it('單格且最小寬高大於面板: 格寬高為最小值並可捲動', async function() {
            let page = await mount({ ...P, style: 'width:200px; height:100px;', props: { scrollable: true, sectionWidthMin: 300, sectionHeightMin: 150 } })
            let r = await until(page, (q) => near(q.panes[0].v[3], 300))
            assertNear(r.panes[0].v, [0, 0, 0, 300, 150])
            assertNear(r.panes[0].r.slice(2), [300, 150])
            let z = await zone(page)
            assert.deepStrictEqual([z.sx > 0, z.sy > 0], [true, true])
            noErr()
        })

        it('最小寬高為NaN或Infinity時不影響版面', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 2, scrollable: true, sectionWidthMin: NaN, sectionHeightMin: Infinity } })
            let r = await until(page, (q) => near(q.panes[0].v[3], 400))
            assertNear(r.panes.map((p) => p.v.slice(3)), [[400, 400], [400, 400]])
            let z = await zone(page)
            assert.deepStrictEqual([z.sx, z.sy], [0, 0])
            noErr()
        })

        it('執行中開關scrollable: 尺寸正確、格子不重建、尺寸未變時不發resize, 改變時只發一次', async function() {
            let page = await mount({ props: { rows: 2, cols: 2 }, sync: true })
            await page.waitForFunction(() => window.vm.evs.some((e) => e[0] === 'resize'))
            await page.waitForTimeout(300)
            let n0 = await page.evaluate(() => window.getCreate())
            await clearEvs(page)
            for (let v of [true, false, true, false]) {
                await set(page, { scrollable: v })
                await until(page, (q) => near(q.panes[0].v.slice(3), [400, 200]))
                await page.waitForTimeout(200)
            }
            assert.deepStrictEqual(await evs(page, 'resize'), [])
            await set(page, { sectionWidthMin: 500, scrollable: true })
            await until(page, (q) => near(q.panes[0].v[3], 500))
            await page.waitForFunction(() => window.vm.evs.some((e) => e[0] === 'resize'))
            await page.waitForTimeout(300)
            //出現橫向捲軸使面板區高度改變, 只發一次
            assert.strictEqual((await evs(page, 'resize')).length, 1)
            assert.strictEqual(await page.evaluate(() => window.getCreate()), n0)
            noErr()
        })

    })

    describe('事件與銷毀', function() {

        it('工具列或捲動啟用時, resize事件之尺寸為面板區', async function() {
            let page = await mount({ ...T, props: { rows: 1, cols: 2, showToolbar: true } })
            await page.waitForFunction(() => window.vm.evs.some((e) => e[0] === 'resize' && e[1].w === 800))
            let a = (await evs(page, 'resize')).pop()
            assert.deepStrictEqual([a.w, a.h, a.isRoot], [800, 364, false])
            await clearEvs(page)
            await page.evaluate(() => {
                window.vm.style = 'width:600px; height:300px;'
            })
            await page.waitForFunction(() => window.vm.evs.some((e) => e[0] === 'resize'))
            await page.waitForTimeout(200)
            let b = await evs(page, 'resize')
            assert.deepStrictEqual(b.map((v) => [v.w, v.h]), [[600, 264]])
            noErr()
        })

        it('銷毀後移除指標事件監聽, 不再處理指標事件', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 2 } })
            assert.ok(await page.evaluate(() => window.ls() > window.ls0))
            await page.mouse.move(400, 60)
            await page.mouse.down()
            await page.evaluate(() => window.vm.$destroy())
            assert.strictEqual(await page.evaluate(() => window.ls() - window.ls0), 0)
            await page.mouse.move(200, 60)
            await page.mouse.up()
            assert.deepStrictEqual(await evs(page, 'update:ratiosX'), [])
            noErr()
        })

    })

})
