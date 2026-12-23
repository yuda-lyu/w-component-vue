import assert from 'assert'
import { near, assertNear, setupPanel } from './tools/e2ePanelDivideMulti.mjs'


//e2e-panelDivideMulti: WPanelDivideMulti之真瀏覽器測試(佈局、格子、比例與分隔條); 工具列、下拉與捲動見e2e-panelDivideMultiUi, 限制、記憶與事件見e2e-panelDivideMultiState, 格內之全螢幕層與聚焦見e2e-panelDivideMultiOverlay
//  〈既有用法〉各案於擴充前亦須為綠, 證明未給新屬性時行為不變; 其餘為新功能, 於擴充前為紅


let NAME = 'e2e-panelDivideMulti'


describe(NAME, function() {
    this.timeout(180000)

    let { mount, probe, until, set, evs, drag, noErr, logs } = setupPanel(NAME)
    let P = { slots: ['plain'], sync: true }

    describe('既有用法(擴充前後皆同)', function() {

        it('2列x3欄: 各格slot值與位置依比例, 橫線各欄獨立, 分隔線疊於格界上', async function() {
            let page = await mount({ ...P, props: { rows: 2, cols: 3, ratiosX: [0.2, 0.7], ratiosY: [[0.5], [0.25], [0.75]] } })
            let r = await until(page, (q) => q.lines.length === 5 && near(q.panes[5].v[4], 100))
            assertNear(r.panes.map((p) => p.v), [
                [0, 0, 0, 160, 200], [1, 0, 1, 400, 100], [2, 0, 2, 240, 300],
                [3, 1, 0, 160, 200], [4, 1, 1, 400, 300], [5, 1, 2, 240, 100],
            ])
            assertNear(r.panes.map((p) => p.r.slice(0, 2)), [[0, 0], [160, 0], [560, 0], [0, 200], [160, 100], [560, 300]])
            assertNear(r.lines.map((l) => l.r), [[0, 199, 160, 2], [159, 0, 2, 400], [160, 99, 400, 2], [559, 0, 2, 400], [560, 299, 240, 2]])
            assert.deepStrictEqual(r.lines.map((l) => l.cursor), ['row-resize', 'col-resize', 'row-resize', 'col-resize', 'row-resize'])
            assert.ok(r.lines.every((l) => l.color === 'rgb(221, 221, 221)'))
            noErr()
        })

        it('拖曳直線與橫線: 發出之比例為放開處, 只動該條', async function() {
            let page = await mount({ ...P, props: { rows: 2, cols: 2 } })
            await until(page, (q) => q.lines.length === 3 && near(q.lines[2].r[1], 199))
            await drag(page, [400, 60], [240, 60])
            let r = await until(page, (q) => near(q.panes[0].v[3], 240))
            assertNear((await evs(page, 'update:ratiosX')).pop(), [0.3])
            await drag(page, [600, 200], [600, 300])
            r = await until(page, (q) => near(q.panes[1].v[4], 300))
            assertNear(r.panes.map((p) => p.v[4]), [200, 300, 200, 100])
            assertNear((await evs(page, 'update:ratiosY')).pop(), [[0.5], [0.75]])
            noErr()
        })

        it('拖曳受最小與最大寬高限制', async function() {
            let page = await mount({ ...P, props: { rows: 2, cols: 2, sectionWidthMin: 120, sectionHeightMax: 320 } })
            await until(page, (q) => q.lines.length === 3 && near(q.lines[2].r[1], 199))
            await drag(page, [400, 60], [20, 60])
            await until(page, (q) => near(q.panes[0].v[3], 120))
            await drag(page, [60, 200], [60, 390])
            await until(page, (q) => near(q.panes[0].v[4], 320) && near(q.panes[2].v[4], 80))
            noErr()
        })

        it('比例未雙向同步時, 拖曳仍移動分隔線', async function() {
            let page = await mount({ slots: ['plain'], props: { rows: 1, cols: 2, ratiosX: [0.5] } })
            await until(page, (q) => near(q.panes[0].v[3], 400))
            await drag(page, [400, 60], [240, 60])
            await until(page, (q) => near(q.panes[0].v[3], 240))
            noErr()
        })

        it('佈局不在layouts內: 回退為1:1並提示錯誤; rows與cols之小數捨去、小於1者為1', async function() {
            let page = await mount({ ...P, props: { rows: 2, cols: 2, layouts: ['1:1', '1:2'] } })
            let r = await probe(page)
            assertNear(r.panes.map((p) => p.v), [[0, 0, 0, 800, 400]])
            assert.ok(logs().error.length > 0 && logs().error.every((s) => s.includes('佈局[2:2]不在支援清單[1:1, 1:2]內, 回退為1:1')), logs().error.join('\n'))
            await set(page, { rows: 0, cols: 2.7 })
            r = await until(page, (q) => q.panes.length === 2 && near(q.panes[1].v[3], 400))
            assertNear(r.panes.map((p) => p.v), [[0, 0, 0, 400, 400], [1, 0, 1, 400, 400]])
        })

        it('1:1且未給高度: 由內容撐開', async function() {
            let page = await mount({ slots: ['auto'], style: 'width:500px;', boxStyle: 'width:100%;', props: {} })
            let r = await until(page, (q) => near(q.panes[0].v[4], 77))
            assertNear(r.panes[0].v, [0, 0, 0, 500, 77])
            assert.strictEqual(await page.evaluate(() => document.querySelector('#cmp').offsetHeight), 77)
            noErr()
        })

        it('resize事件: 掛載與容器改變尺寸時發射, ele為組件根元素, 尺寸為根元素之寬高', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 2 } })
            await page.waitForFunction(() => window.vm.evs.some((e) => e[0] === 'resize' && e[1].w === 800))
            let a = (await evs(page, 'resize')).pop()
            assert.deepStrictEqual([a.w, a.h, a.isRoot], [800, 400, true])
            await page.evaluate(() => {
                window.vm.style = 'width:600px; height:300px;'
            })
            await page.waitForFunction(() => window.vm.evs.some((e) => e[0] === 'resize' && e[1].w === 600))
            let b = (await evs(page, 'resize')).pop()
            assert.deepStrictEqual([b.w, b.h, b.isRoot], [600, 300, true])
            noErr()
        })

        it('組件有框線時: 1:1之slot寬高為組件外寬高, 多格為框內之寬高', async function() {
            let page = await mount({ ...P, boxStyle: 'width:700px; height:300px; border:5px solid #000;', props: {} })
            let r = await until(page, (q) => near(q.panes[0].v[3], 710))
            assertNear(r.panes[0].v, [0, 0, 0, 710, 310])
            await set(page, { cols: 2 })
            r = await until(page, (q) => q.panes.length === 2 && near(q.panes[0].v[3], 350))
            assertNear(r.panes.map((p) => p.v.slice(3)), [[350, 300], [350, 300]])
            noErr()
        })

    })

    describe('任意列欄與格子保留', function() {

        it('4列x5欄: 20格, 尺寸均分且無錯誤', async function() {
            let page = await mount({ ...P, props: { rows: 4, cols: 5 } })
            let r = await probe(page)
            assert.strictEqual(r.panes.length, 20)
            assert.ok(r.panes.every((p) => near(p.v.slice(3), [160, 100]) && near(p.r, [p.v[2] * 160, p.v[1] * 100, 160, 100])))
            assert.strictEqual(r.lines.length, 3 * 5 + 4)
            noErr()
        })

        it('切換佈局、開關拖曳與捲動與工具列: 格序仍存在之格不重建, 文字、焦點與捲動位置保留; 消失後再出現者為新建', async function() {
            let page = await mount({ props: { rows: 2, cols: 2 }, sync: true })
            await page.locator('.ipt-1').click()
            await page.keyboard.type('xy')
            await page.locator('.ipt-0').click()
            await page.keyboard.type('abc')
            let box = await page.locator('.sc-0').boundingBox()
            await page.mouse.move(box.x + 5, box.y + 5)
            await page.mouse.wheel(0, 60)
            await page.waitForFunction(() => document.querySelector('.sc-0').scrollTop > 0)
            await page.waitForTimeout(300) //平滑捲動結束
            let s0 = await page.evaluate(() => document.querySelector('.sc-0').scrollTop)
            assert.strictEqual(await page.evaluate(() => window.getCreate()), 4)
            let seq = [{ rows: 1, cols: 2 }, { cols: 3 }, { draggable: false }, { draggable: true }, { scrollable: true }, { scrollable: false }, { showToolbar: true }, { showToolbar: false }]
            for (let kp of seq) {
                await set(page, kp)
                await until(page, () => true)
                let st = await page.evaluate(() => ({
                    a: document.querySelector('.ipt-0').value,
                    b: document.querySelector('.ipt-1').value,
                    focus: document.activeElement.classList.contains('ipt-0'),
                    top: document.querySelector('.sc-0').scrollTop,
                }))
                assert.deepStrictEqual(st, { a: 'abc', b: 'xy', focus: true, top: s0 }, JSON.stringify(kp))
            }
            //1:1時第1格消失, 再出現時為新建
            await set(page, { rows: 1, cols: 1 })
            await until(page, (q) => q.panes.length === 1)
            await set(page, { cols: 2 })
            await until(page, (q) => q.panes.length === 2)
            assert.strictEqual(await page.locator('.ipt-1').inputValue(), '')
            assert.strictEqual(await page.locator('.ipt-0').inputValue(), 'abc')
            //重新建立者: 1:2→1:3之第2格, 1:1→1:2之第1格
            assert.strictEqual(await page.evaluate(() => window.getCreate()), 6)
            noErr()
        })

        it('pane-格序優先於pane; 只給pane-格序亦可; 動態增減後對應之格隨之改變', async function() {
            let page = await mount({ ...P, props: { rows: 2, cols: 2 }, slots: ['plain', 'pane-1'] })
            assert.strictEqual(await page.locator('#only1').innerText(), '1:400x200@0,1')
            assert.deepStrictEqual((await probe(page)).panes.map((p) => p.v[0]), [0, 2, 3])
            await page.evaluate(() => {
                window.vm.slots = ['plain']
            })
            await until(page, (q) => q.panes.length === 4)
            assert.strictEqual(await page.locator('#only1').count(), 0)
            await page.evaluate(() => {
                window.vm.slots = ['nopane', 'pane-1']
            })
            await page.waitForSelector('#only1')
            assert.strictEqual(await page.locator('#cmp .cont').count(), 0)
            assert.strictEqual(await page.locator('#only1').innerText(), '1:400x200@0,1')
            noErr()
        })

        it('resetRatios: 給了比例而未雙向同步時亦恢復均分, 並發出均分之比例', async function() {
            let page = await mount({ slots: ['plain'], props: { rows: 2, cols: 2, ratiosX: [0.25], ratiosY: [[0.3], [0.7]] } })
            await until(page, (q) => near(q.panes[0].v[3], 200) && near(q.panes[1].v[4], 280))
            await page.evaluate(() => window.vm.$refs.cmp.resetRatios())
            await until(page, (q) => near(q.panes[0].v[3], 400) && near(q.panes[0].v[4], 200) && near(q.panes[1].v[4], 200))
            assert.deepStrictEqual(await evs(page, 'update:ratiosX'), [[0.5]])
            assert.deepStrictEqual(await evs(page, 'update:ratiosY'), [[[0.5], [0.5]]])
            noErr()
        })

        it('未給比例時各佈局各自記住拖曳位置; resetRatios恢復均分', async function() {
            let page = await mount({ slots: ['plain'], props: { rows: 1, cols: 2 } })
            await drag(page, [400, 60], [240, 60])
            await until(page, (q) => near(q.panes[0].v[3], 240))
            await set(page, { cols: 3 })
            await until(page, (q) => q.panes.length === 3 && near(q.panes[0].v[3], 800 / 3))
            await drag(page, [800 / 3, 60], [100, 60])
            await until(page, (q) => near(q.panes[0].v[3], 100))
            await set(page, { cols: 2 })
            await until(page, (q) => q.panes.length === 2 && near(q.panes[0].v[3], 240))
            await page.evaluate(() => window.vm.$refs.cmp.resetRatios())
            await until(page, (q) => near(q.panes[0].v[3], 400))
            assertNear((await evs(page, 'update:ratiosX')).pop(), [0.5])
            assert.deepStrictEqual(await evs(page, 'update:ratiosY'), []) //單列無橫線, 不發
            noErr()
        })

        it('比例雙向同步: 換佈局後換回仍依父層之比例; resetRatios後父層為均分', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 2, ratiosX: null, ratiosY: null } })
            await drag(page, [400, 60], [240, 60])
            await until(page, (q) => near(q.panes[0].v[3], 240))
            await set(page, { cols: 3 })
            await until(page, (q) => q.panes.length === 3 && near(q.panes[0].v[3], 800 / 3))
            await set(page, { cols: 2 })
            await until(page, (q) => q.panes.length === 2 && near(q.panes[0].v[3], 240))
            await page.evaluate(() => window.vm.$refs.cmp.resetRatios())
            await until(page, (q) => near(q.panes[0].v[3], 400))
            assertNear(await page.evaluate(() => window.vm.p.ratiosX), [0.5])
            noErr()
        })

        it('比例以模板內之陣列字面值傳入: 父層重繪不使已拖曳之位置還原, 內容改變才還原', async function() {
            let page = await mount({ slots: ['plain'], literal: true, props: { rows: 2, cols: 2 } })
            await until(page, (q) => near(q.panes[0].v[3], 200))
            await drag(page, [200, 60], [320, 60])
            await drag(page, [100, 200], [100, 280])
            await until(page, (q) => near([q.panes[0].v[3], q.panes[0].v[4]], [320, 280]))
            await page.evaluate(() => {
                window.vm.tick += 1
            })
            await page.waitForFunction(() => document.querySelector('#cmp').getAttribute('data-tick') === '1')
            await until(page, (q) => near([q.panes[0].v[3], q.panes[0].v[4]], [320, 280]))
            await page.evaluate(() => {
                window.vm.p = { rows: 2, cols: 2, ratiosX: [0.75] }
                window.vm.literal = false
            })
            await until(page, (q) => near(q.panes[0].v[3], 600))
            noErr()
        })

        it('父層原地修改比例陣列(splice): 以新值取代已記住之拖曳位置', async function() {
            let page = await mount({ slots: ['plain'], props: { rows: 2, cols: 2, ratiosX: [0.25], ratiosY: [[0.5], [0.5]] } })
            await drag(page, [200, 60], [320, 60])
            await until(page, (q) => near(q.panes[0].v[3], 320))
            await page.evaluate(() => window.vm.p.ratiosX.splice(0, 1, 0.75))
            await until(page, (q) => near(q.panes[0].v[3], 600))
            await drag(page, [100, 200], [100, 100])
            await until(page, (q) => near(q.panes[0].v[4], 100))
            await page.evaluate(() => window.vm.p.ratiosY[0].splice(0, 1, 0.75))
            await until(page, (q) => near(q.panes[0].v[4], 300))
            assertNear((await probe(page)).panes[0].v[3], 600) //僅改ratiosY時直向位置不受影響
            noErr()
        })

        it('比例長度不符、非遞增或含非數字時均分, 各自獨立判定', async function() {
            let page = await mount({ ...P, props: { rows: 2, cols: 3, ratiosX: [0.5, 0.2], ratiosY: [[0.25], [0.3, 0.6], [NaN]] } })
            let r = await until(page, (q) => q.panes.length === 6)
            assertNear(r.panes.map((p) => p.v.slice(3)), [[800 / 3, 100], [800 / 3, 200], [800 / 3, 200], [800 / 3, 300], [800 / 3, 200], [800 / 3, 200]])
            await set(page, { ratiosX: [0.2] })
            r = await until(page, () => true)
            assertNear(r.panes.map((p) => p.v[3]), Array(6).fill(800 / 3))
            await set(page, { ratiosX: [NaN, 0.5] })
            r = await until(page, () => true)
            assertNear(r.panes.map((p) => p.v[3]), Array(6).fill(800 / 3))
            noErr()
        })

    })

    describe('列欄之輸入', function() {

        it('0、負數、小數、數字字串、Infinity、null為合理之整數; 非數字者整個佈局回退為1:1並提示錯誤', async function() {
            let page = await mount({ ...P, props: { rows: 2, cols: 2 } })
            let cases = [[0, 1], [-2, 1], [2.7, 2], ['3', 3], [Infinity, 1], [null, 1], [3, 3]]
            for (let [v, n] of cases) {
                await set(page, { rows: v })
                let r = await until(page, (q) => q.panes.length === n * 2)
                assert.strictEqual(r.panes.length, n * 2, String(v))
            }
            //字串值由Vue開發版警告型別不符(改前同), 本組件本身不提示
            assert.deepStrictEqual(logs().error.filter((s) => s.startsWith('WPanelDivideMulti')), [])
            await set(page, { rows: NaN })
            await until(page, (q) => q.panes.length === 1)
            assert.ok(logs().error.some((s) => s.includes('WPanelDivideMulti: 佈局[NaN:2]無效, 回退為1:1')), logs().error.join('\n'))
            await set(page, { rows: 2, cols: NaN })
            await until(page, (q) => q.panes.length === 1)
            assert.ok(logs().error.some((s) => s.includes('佈局[2:NaN]無效')))
            await set(page, { cols: 2 })
            await until(page, (q) => q.panes.length === 4)
            assert.deepStrictEqual(logs().pageerror, [])
        })

        it('rows與cols於同一更新內同時改變: 不經不在清單內之中間佈局', async function() {
            let page = await mount({ ...P, props: { rows: 2, cols: 2, layouts: ['2:2', '3:3'] } })
            await set(page, { rows: 3, cols: 3 })
            await until(page, (q) => q.panes.length === 9)
            await set(page, { rows: 2, cols: 2 })
            await until(page, (q) => q.panes.length === 4)
            noErr()
        })

    })

    describe('分隔條', function() {

        it('draggable為false: 線照常顯示, 不可拖曳, 線上之點擊落於格內', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 2, draggable: false } })
            await drag(page, [400, 60], [240, 60])
            let r = await until(page, () => true)
            assertNear(r.panes[0].v[3], 400)
            assertNear(r.lines[0].r, [399, 0, 2, 400])
            assert.notStrictEqual(r.lines[0].cursor, 'col-resize')
            assert.strictEqual(await page.evaluate(() => document.elementFromPoint(400, 60).classList.contains('cont')), true)
            assert.deepStrictEqual(await evs(page, 'update:ratiosX'), [])
            noErr()
        })

        it('dragRowMode為all-cols: 各欄同序之橫線一起移動, 各欄停於自己之可動範圍', async function() {
            let page = await mount({ ...P, props: { rows: 3, cols: 3, dragRowMode: 'all-cols', sectionHeightMin: 40, ratiosY: [[0.25, 0.5], [0.25, 0.75], [0.25, 0.9]] } })
            await until(page, (q) => near(q.panes[0].v[4], 100))
            await drag(page, [100, 100], [100, 140])
            await until(page, (q) => near(q.panes.slice(0, 3).map((p) => p.v[4]), [140, 140, 140]))
            await drag(page, [400, 140], [400, 395])
            let r = await until(page, (q) => near(q.panes[0].v[4], 160))
            assertNear(r.panes.slice(0, 3).map((p) => p.v[4]), [160, 260, 320]) //各欄之下一條在200、300、360, 最小40
            noErr()
        })

        it('drag-end於放開時發出一次; 按下未移動即放開者不發出', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 2 } })
            await page.mouse.move(400, 60)
            await page.mouse.down()
            await page.mouse.up()
            assert.deepStrictEqual(await evs(page, 'drag-end'), [])
            await drag(page, [400, 60], [240, 60])
            let r = await evs(page, 'drag-end')
            assert.strictEqual(r.length, 1)
            assertNear(r[0].ratiosX, [0.3])
            assert.deepStrictEqual(r[0].ratiosY, [[], []])
            noErr()
        })

        it('拖曳中切換佈局: 放棄該次拖曳, 其後移動不影響新佈局', async function() {
            let page = await mount({ slots: ['plain'], props: { rows: 1, cols: 2 } })
            await page.mouse.move(400, 60)
            await page.mouse.down()
            await page.mouse.move(300, 60)
            await set(page, { cols: 3 })
            await until(page, (q) => q.panes.length === 3)
            await page.mouse.move(100, 60)
            await page.mouse.up()
            let r = await until(page, () => true)
            assertNear(r.panes.map((p) => p.v[3]), [800 / 3, 800 / 3, 800 / 3])
            assert.deepStrictEqual(await evs(page, 'drag-end'), [])
            noErr()
        })

        it('拖曳中改為不可拖曳: 其後移動不再改變', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 2 } })
            await page.mouse.move(400, 60)
            await page.mouse.down()
            await page.mouse.move(300, 60)
            await until(page, (q) => near(q.panes[0].v[3], 300))
            await set(page, { draggable: false })
            await page.mouse.move(100, 60)
            await page.mouse.up()
            assertNear((await until(page, () => true)).panes[0].v[3], 300)
            noErr()
        })

        it('拖到兩端停於邊緣; 越不過相鄰分隔條', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 3 } })
            await drag(page, [800 / 3, 60], [-50, 60])
            await until(page, (q) => near(q.panes[0].v[3], 0))
            await drag(page, [2, 60], [700, 60])
            let r = await until(page, (q) => near(q.panes[0].v[3], 1600 / 3))
            assertNear(r.panes.map((p) => p.v[3]), [1600 / 3, 0, 800 / 3])
            await drag(page, [1600 / 3 + 1, 60], [950, 60])
            r = await until(page, (q) => near(q.panes[2].v[3], 0))
            assertNear(r.panes.map((p) => p.v[3]), [1600 / 3, 800 / 3, 0])
            noErr()
        })

        it('拖曳中容器改變尺寸: 依新尺寸換算', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 2 } })
            await page.mouse.move(400, 60)
            await page.mouse.down()
            await page.mouse.move(300, 60)
            await until(page, (q) => near(q.panes[0].v[3], 300))
            await page.evaluate(() => {
                window.vm.style = 'width:600px; height:400px;'
            })
            await until(page, (q) => near(q.panes[0].v[3], 225))
            await page.mouse.move(301, 60)
            await page.mouse.up()
            await until(page, (q) => near(q.panes[0].v[3], 301))
            noErr()
        })

        it('格子不自成堆疊環境: 格內z-index高於分隔條者蓋住分隔條, 其餘不蓋; 格內另有本組件時, 拖曳內層不動外層', async function() {
            let page = await mount({ ...P, slots: ['high'], props: { rows: 1, cols: 2 } })
            assert.strictEqual(await page.evaluate(() => document.elementFromPoint(398, 60).classList.contains('cont')), true)
            page = await mount({ ...P, props: { rows: 1, cols: 2 } })
            assert.strictEqual(await page.evaluate(() => document.elementFromPoint(398, 60).closest('.cont')), null)
            await drag(page, [400, 60], [240, 60])
            await until(page, (q) => near(q.panes[0].v[3], 240))
            let page2 = await mount({ ...P, slots: ['nest'], props: { rows: 1, cols: 2 } })
            await page2.waitForFunction(() => document.querySelector('#inner [data-panel-bar]').getBoundingClientRect().left > 150)
            await drag(page2, [200, 60], [120, 60])
            assertNear((await evs(page2, 'inner')).pop(), [0.3])
            assert.deepStrictEqual(await evs(page2, 'update:ratiosX'), [])
            assert.deepStrictEqual(await evs(page2, 'drag-end'), [])
            noErr()
        })

        it('格內為iframe時: 拖曳經過iframe不中斷', async function() {
            let page = await mount({ ...P, slots: ['iframe'], props: { rows: 1, cols: 2 } })
            await page.waitForFunction(() => [...document.querySelectorAll('iframe')].every((e) => e.contentDocument && e.contentDocument.body.textContent === 'in'))
            await page.mouse.move(400, 60)
            await page.mouse.down()
            await page.mouse.move(600, 60, { steps: 8 })
            await page.mouse.up()
            await until(page, (q) => near(q.panes[0].v[3], 600))
            assertNear((await evs(page, 'drag-end'))[0].ratiosX, [0.75])
            noErr()
        })

        it('barColorHover: 滑鼠移入與拖曳中變色, 離開恢復; 未給時不變色', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 2, barColorHover: '#f00' } })
            let color = async () => (await probe(page)).lines[0].color
            await page.mouse.move(400, 60)
            assert.strictEqual(await color(), 'rgb(255, 0, 0)')
            await page.mouse.move(300, 60)
            assert.strictEqual(await color(), 'rgb(221, 221, 221)')
            await set(page, { barColorHover: '' })
            await page.mouse.move(400, 60)
            assert.strictEqual(await color(), 'rgb(221, 221, 221)')
            await set(page, { barColor: '#0f0' })
            assert.strictEqual(await color(), 'rgb(0, 255, 0)')
            noErr()
        })

        it('變色之分隔條: each-col只本欄之橫線, all-cols為各欄同序者; 直線只有自身; 不可拖曳時不變色', async function() {
            let page = await mount({ ...P, props: { rows: 3, cols: 3, barColorHover: '#f00' } })
            let hot = async () => {
                let r = await probe(page)
                return r.lines.filter((l) => l.color === 'rgb(255, 0, 0)').map((l) => [Math.round(l.r[0]), Math.round(l.r[1])])
            }
            await page.mouse.move(100, 400 / 3)
            assert.deepStrictEqual(await hot(), [[0, 132]])
            await set(page, { dragRowMode: 'all-cols' })
            await page.mouse.move(101, 400 / 3)
            assert.deepStrictEqual((await hot()).map((v) => v[0]), [0, 267, 533])
            await page.mouse.move(800 / 3, 60)
            assert.deepStrictEqual(await hot(), [[266, 0]])
            await set(page, { draggable: false })
            await page.mouse.move(800 / 3, 61)
            assert.deepStrictEqual(await hot(), [])
            noErr()
        })

        it('觸控拖曳: 移動分隔線, 放開後不殘留變色', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 2, barColorHover: '#f00' } }, { hasTouch: true })
            let cdp = await page.ctx.newCDPSession(page)
            let send = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: 60 }] })
            await send('touchStart', 400)
            for (let x of [380, 340, 300, 240]) {
                await send('touchMove', x)
            }
            assert.strictEqual((await probe(page)).lines[0].color, 'rgb(255, 0, 0)')
            await send('touchEnd')
            let r = await until(page, (q) => near(q.panes[0].v[3], 240))
            assert.strictEqual(r.lines[0].color, 'rgb(221, 221, 221)')
            noErr()
        })

        it('給定比例使某格小於最小尺寸而面板放得下時, 各格皆不小於最小尺寸', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 3, ratiosX: [0.86, 0.96], sectionWidthMin: 104 } })
            let r = await probe(page)
            assertNear(r.panes.map((p) => p.v[3]), [592, 104, 104])
            noErr()
        })

        it('最小寬度放不下或最小大於最大: 各格寬度非負且合計為面板寬, 無錯誤', async function() {
            let chk = async (props) => {
                let page = await mount({ ...P, props }, { noWait: true })
                let r = await until(page, (q) => q.panes.length === 3 && q.panes.some((p) => p.v[3] > 0))
                let ws = r.panes.map((p) => p.v[3])
                assert.ok(ws.every((v) => v >= 0), JSON.stringify(ws))
                assertNear(ws.reduce((a, b) => a + b, 0), 800, 0.1)
                noErr()
            }
            await chk({ rows: 1, cols: 3, sectionWidthMin: 400, ratiosX: [0.1, 0.2] })
            await chk({ rows: 1, cols: 3, sectionWidthMin: 300, sectionWidthMax: 100 })
        })

        it('給定比例被最小或最大寬推開時, 拖曳只移動該分隔線, 且停於放開處', async function() {
            let widths = (r) => r.panes.map((p) => p.v[3])

            //給定[0.5, 0.99]: 第二條被最小寬104推至696; 拖曳第一條至160, 第二條不動
            let page = await mount({ ...P, props: { rows: 1, cols: 3, ratiosX: [0.5, 0.99], sectionWidthMin: 104, sectionWidthMax: 600 } })
            assertNear(widths(await probe(page)), [400, 296, 104])
            await drag(page, [400, 60], [160, 60])
            let r = await until(page, (q) => q.panes.length === 3)
            assertNear(widths(r), [160, 536, 104])
            assertNear((await evs(page, 'update:ratiosX')).pop(), [0.2, 0.87], 0.001)
            noErr()

            //最小寬400放不下: 由末格起給足, 首格收其餘; 分隔條皆固定
            let p2 = await mount({ ...P, props: { rows: 1, cols: 3, sectionWidthMin: 400 } }, { noWait: true })
            assertNear(widths(await until(p2, (q) => q.panes.length === 3 && q.panes[2].v[3] > 0)), [0, 400, 400])
            await drag(p2, [400, 60], [600, 60])
            let r2 = await until(p2, (q) => q.panes.length === 3)
            assertNear(widths(r2), [0, 400, 400])
            noErr()
        })

    })

    describe('尺寸與外觀', function() {

        it('容器寬改變: 各格於同一幀跟上', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 2 } })
            let rs = await page.evaluate(async () => {
                let host = document.querySelector('#host')
                let out = []
                let ro = new ResizeObserver(() => {
                    let ps = [...document.querySelectorAll('#cmp .cont')].map((e) => e.getBoundingClientRect().width)
                    out.push(host.offsetWidth - ps[0] - ps[1])
                })
                ro.observe(host) //後建者於組件之偵測之後呼叫
                for (let w of [760, 700, 640]) {
                    host.style.width = `${w}px`
                    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
                }
                ro.disconnect()
                return out
            })
            assert.ok(rs.length >= 3)
            assert.ok(rs.slice(-3).every((v) => Math.abs(v) < 0.1), JSON.stringify(rs))
            noErr()
        })

        it('掛載時面板不可見(隱藏分頁), 顯示後各格取得正確尺寸', async function() {
            let page = await mount({ ...P, style: 'display:none; width:800px; height:400px;', props: { rows: 2, cols: 2 } }, { noWait: true })
            assertNear((await probe(page)).panes.map((p) => p.v[3]), [0, 0, 0, 0])
            await page.evaluate(() => {
                window.vm.style = 'width:800px; height:400px;'
            })
            await until(page, (q) => near(q.panes[0].v[3], 400) && near(q.panes[0].v[4], 200))
            noErr()
        })

        it('掛載時面板不可見: 1:1之slot寬高為0', async function() {
            let page = await mount({ ...P, style: 'display:none; width:800px; height:400px;', props: {} }, { noWait: true })
            assertNear((await probe(page)).panes.map((p) => p.v.slice(3)), [[0, 0]])
            noErr()
        })

        it('barSize、barBorderSize、barBorderColor套用於直橫兩向分隔條', async function() {
            let page = await mount({ ...P, props: { rows: 2, cols: 2, barSize: 4, barBorderSize: 2, barBorderColor: '#ff0000' } })
            let r = await page.evaluate(() => [...document.querySelectorAll('#cmp [data-panel-bar]')].map((e) => {
                let c = getComputedStyle(e)
                let sides = e.getAttribute('data-panel-bar').startsWith('x-') ? ['Left', 'Right'] : ['Top', 'Bottom']
                return sides.map((s) => `${c[`border${s}Width`]} ${c[`border${s}Style`]} ${c[`border${s}Color`]}`)
            }))
            assert.strictEqual(r.length, 3)
            assert.deepStrictEqual(r, Array(3).fill(Array(2).fill('2px solid rgb(255, 0, 0)')))
            noErr()
        })

        it('paneBackgroundColor套用於各格(單格與多格), 預設透明', async function() {
            let page = await mount({ ...P, props: {} })
            let bg = () => page.evaluate(() => [...document.querySelectorAll('#cmp .cont')].map((e) => getComputedStyle(e.parentElement).backgroundColor))
            assert.deepStrictEqual(await bg(), ['rgba(0, 0, 0, 0)'])
            await set(page, { paneBackgroundColor: '#ff0000' })
            await until(page, () => true)
            assert.deepStrictEqual(await bg(), ['rgb(255, 0, 0)'])
            await set(page, { rows: 1, cols: 2 })
            await until(page, (q) => q.panes.length === 2)
            assert.deepStrictEqual(await bg(), ['rgb(255, 0, 0)', 'rgb(255, 0, 0)'])
            noErr()
        })

    })

})
