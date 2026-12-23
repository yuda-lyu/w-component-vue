import assert from 'assert'
import { near, assertNear, setupPanel } from './tools/e2ePanelDivideMulti.mjs'


//e2e-panelDivideMultiState: WPanelDivideMulti之狀態與事件之真瀏覽器測試: 拖曳後之邊界(限制、記憶、送出值)、resize事件、滑鼠移入分隔條之重算、父層捲軸、疊在同一處之分隔條、resetRatios與setLayout


let NAME = 'e2e-panelDivideMultiState'


describe(NAME, function() {
    this.timeout(180000)

    let { mount, probe, until, set, evs, clearEvs, drag, noErr, logs } = setupPanel(NAME)
    let P = { slots: ['plain'], sync: true }

    //names, 目前之事件名稱序列(不含resize)
    let names = (page) => page.evaluate(() => window.vm.evs.filter((e) => e[0] !== 'resize').map((e) => e[0]))

    //rowYs, 第kc欄各橫線之中心位置; colXs, 各直線之中心位置
    let rowYs = async (page, kc, cols) => {
        let r = await probe(page)
        return r.panes.filter((p) => p.v[2] === kc && p.v[1] > 0).map((p) => p.r[1]).slice(0, r.panes.length / cols - 1)
    }
    let colXs = async (page) => (await probe(page)).panes.filter((p) => p.v[1] === 0 && p.v[2] > 0).map((p) => p.r[0])

    describe('all-cols拖曳', function() {

        it('4列2欄且各欄比例不同: 被拖曳之欄停於指標處, 另一欄停於自己之可動範圍, 其餘線不動, 送出之比例每欄遞增', async function() {
            let page = await mount({ ...P, props: { rows: 4, cols: 2, dragRowMode: 'all-cols', ratiosY: [[0.075, 0.175, 0.275], [0.675, 0.8, 0.925]] } })
            await until(page, (q) => near(q.panes[0].v[4], 30))
            //拖第0欄第2條: 70 → 85
            await drag(page, [200, 70], [200, 85])
            await until(page, () => true)
            assertNear(await rowYs(page, 0, 2), [30, 85, 110])
            assertNear(await rowYs(page, 1, 2), [270, 270, 370])
            let r = (await evs(page, 'update:ratiosY')).pop()
            assertNear(r, [[0.075, 0.2125, 0.275], [0.675, 0.675, 0.925]], 0.0005)
            assertNear((await evs(page, 'drag-end')).pop().ratiosY, r, 0.0005)
            noErr()
        })

        it('結果與欄之順序無關: 兩欄比例對調後, 各欄之結果亦對調', async function() {
            let ry = [[0.1, 0.3, 0.4], [0.5, 0.6, 0.95]]
            let go = async (ratiosY) => {
                let page = await mount({ ...P, props: { rows: 4, cols: 2, dragRowMode: 'all-cols', sectionHeightMin: 20, ratiosY } })
                //拖y=120之線(第2條, 比例0.3)至y=300
                let x = ratiosY[0][1] === 0.3 ? 200 : 600
                await drag(page, [x, 120], [x, 300])
                await until(page, () => true)
                return [await rowYs(page, 0, 2), await rowYs(page, 1, 2)]
            }
            let a = await go(ry)
            let b = await go([ry[1], ry[0]])
            assertNear(a, [[40, 140, 160], [200, 300, 380]])
            assertNear(b, [a[1], a[0]])
            noErr()
        })

    })

    describe('給最大寬高', function() {

        it('放得下時各格不大於最大; 拖曳一條時別條不動, 送出值與畫面一致', async function() {
            for (let sync of [true, false]) {
                let page = await mount({ slots: ['plain'], sync, style: 'width:714px; height:400px;', props: { rows: 1, cols: 3, sectionWidthMin: 8, sectionWidthMax: 266, ratiosX: [0.043, 0.36] } })
                assertNear(await colXs(page), [182, 448]) //714-2x266, 714-266
                await drag(page, [448, 60], [451, 60])
                await until(page, () => true)
                assertNear(await colXs(page), [182, 448]) //第3格不得大於266... 448已為其下限, 第2格亦已為最大
                await drag(page, [182, 60], [200, 60])
                await until(page, () => true)
                assertNear(await colXs(page), [200, 448])
                await drag(page, [448, 60], [460, 60])
                await until(page, () => true)
                assertNear(await colXs(page), [200, 460])
                assertNear((await evs(page, 'update:ratiosX')).pop(), [200 / 714, 460 / 714], 0.0005)
                assertNear((await evs(page, 'drag-end')).pop().ratiosX, [200 / 714, 460 / 714], 0.0005)
                noErr()
            }
        })

        it('面板大於最大寬x欄數(無法滿足): 由末格起給足最大寬, 首格收其餘, 分隔條皆固定', async function() {
            for (let sync of [true, false]) {
                let page = await mount({ slots: ['plain'], sync, style: 'width:900px; height:400px;', props: { rows: 1, cols: 3, sectionWidthMax: 250 } })
                assertNear(await colXs(page), [400, 650])
                await drag(page, [400, 60], [310, 60])
                await until(page, () => true)
                assertNear(await colXs(page), [400, 650])
                await drag(page, [650, 60], [700, 60])
                await until(page, () => true)
                assertNear(await colXs(page), [400, 650])
                if (!sync) {
                    //未雙向同步者, 給定之比例(均分)於面板變窄而放得下後恢復
                    await page.evaluate(() => {
                        window.vm.style = 'width:600px; height:400px;'
                    })
                    await until(page, (q) => near(q.panes.reduce((t, p) => t + p.v[3], 0), 600))
                    assertNear(await colXs(page), [200, 400])
                }
                noErr()
            }
        })

        it('面板寬逐漸越過最大寬x欄數或最小寬x欄數: 分隔條連續移動, 不跳開', async function() {
            for (let [kp, w0] of [[{ sectionWidthMax: 250 }, 750], [{ sectionWidthMin: 200 }, 600]]) {
                let page = await mount({ slots: ['plain'], style: `width:${w0 - 3}px; height:400px;`, props: { rows: 1, cols: 3, ratiosX: [0.6, 0.8], ...kp } })
                let prev = await colXs(page)
                for (let w = w0 - 2; w <= w0 + 3; w++) {
                    await page.evaluate((v) => {
                        window.vm.style = `width:${v}px; height:400px;`
                    }, w)
                    let xs = (await until(page, (q) => near(q.panes.reduce((t, p) => t + p.v[3], 0), w))).panes.slice(1).map((p) => p.r[0])
                    assert.ok(xs.every((v, i) => Math.abs(v - prev[i]) <= 1.01), `${w}: ${prev} -> ${xs}`)
                    prev = xs
                }
                noErr()
            }
        })

        it('最小寬放不下時拖曳分隔條: 不動, 且給定之比例於面板變寬後恢復', async function() {
            let page = await mount({ slots: ['plain'], props: { rows: 1, cols: 3, sectionWidthMin: 300, ratiosX: [0.4, 0.7] } })
            assertNear(await colXs(page), [200, 500])
            await drag(page, [200, 60], [350, 60])
            await drag(page, [500, 60], [450, 60])
            await until(page, () => true)
            assertNear(await colXs(page), [200, 500])
            await page.evaluate(() => {
                window.vm.style = 'width:1000px; height:400px;'
            })
            await until(page, (q) => near(q.panes[2].v[3], 300))
            assertNear(await colXs(page), [400, 700])
            noErr()
        })

        it('列高: 給最大高時拖第2條, 第1條不動', async function() {
            let page = await mount({ slots: ['plain'], style: 'width:500px; height:600px;', props: { rows: 3, cols: 1, sectionHeightMax: 260, ratiosY: [[0.1, 0.35]] } })
            assertNear(await rowYs(page, 0, 1), [80, 340])
            await drag(page, [100, 80], [100, 120])
            await until(page, () => true)
            assertNear(await rowYs(page, 0, 1), [120, 340])
            await drag(page, [100, 340], [100, 360])
            await until(page, () => true)
            assertNear(await rowYs(page, 0, 1), [120, 360])
            //往上拖第1條: 停於第2列之最大高處(360-260), 不推開第2條
            await drag(page, [100, 120], [100, 20])
            await until(page, (q) => near(q.panes[1].r[1], 100))
            assertNear(await rowYs(page, 0, 1), [100, 360])
            //容器變矮: 依停下處之比例(100/600、360/600)換算, 不是依指標放開處
            await page.evaluate(() => {
                window.vm.style = 'width:500px; height:500px;'
            })
            await until(page, (q) => near(q.panes.reduce((t, p) => t + p.v[4], 0), 500))
            assertNear(await rowYs(page, 0, 1), [500 / 6, 300])
            noErr()
        })

        it('送出值為畫面上之位置: 他條之給定值被最小寬推開者, 送出推開後之值', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 3, ratiosX: [0.5, 0.96], sectionWidthMin: 104 } })
            assertNear(await colXs(page), [400, 696])
            await drag(page, [400, 60], [240, 60])
            await until(page, () => true)
            assertNear(await colXs(page), [240, 696])
            assertNear((await evs(page, 'update:ratiosX')).pop(), [0.3, 0.87], 0.0005)
            noErr()
        })

    })

    describe('拖曳位置之記憶(未雙向同步)', function() {

        it('只改列數: 欄寬保留; 只改欄數再改回: 欄寬與該佈局之列高皆恢復', async function() {
            let page = await mount({ slots: ['plain'], props: { rows: 2, cols: 2 } })
            await drag(page, [400, 60], [600, 60])
            await until(page, (q) => near(q.panes[0].v[3], 600))
            await drag(page, [100, 200], [100, 120])
            await until(page, (q) => near(q.panes[0].v[4], 120))
            for (let rows of [3, 1, 2]) {
                await set(page, { rows })
                await until(page, (q) => q.panes.length === rows * 2)
                assertNear(await colXs(page), [600])
            }
            assertNear(await rowYs(page, 0, 2), [120])
            await set(page, { cols: 3 })
            await until(page, (q) => q.panes.length === 6)
            assertNear(await colXs(page), [800 / 3, 1600 / 3])
            await set(page, { cols: 2 })
            await until(page, (q) => q.panes.length === 4)
            assertNear(await colXs(page), [600])
            assertNear(await rowYs(page, 0, 2), [120])
            noErr()
        })

        it('ratiosX內容改變只取代欄寬, ratiosY內容改變只取代列高', async function() {
            let page = await mount({ slots: ['plain'], props: { rows: 2, cols: 2, ratiosX: [0.5], ratiosY: [[0.5], [0.5]] } })
            await drag(page, [400, 60], [600, 60])
            await drag(page, [100, 200], [100, 120])
            await until(page, (q) => near(q.panes[0].v.slice(3), [600, 120]))
            await set(page, { ratiosY: [[0.7], [0.5]] })
            await until(page, (q) => near(q.panes[0].v.slice(3), [600, 280]))
            await set(page, { ratiosX: [0.25] })
            await until(page, (q) => near(q.panes[0].v.slice(3), [200, 280]))
            noErr()
        })

    })

    describe('resize事件: 執行中開關工具列與捲動', function() {

        //sizes, 自上次清空後所發resize之尺寸: 等到至少n筆且符合條件(至多8秒, 高負載時偵測較慢), 再等250ms以確認不再有後續者
        let sizes = async (page, n = 1, ok = () => true) => {
            let get = async () => (await evs(page, 'resize')).map((v) => [v.w, v.h, v.isRoot])
            let t0 = Date.now()
            let r = await get()
            while (Date.now() - t0 < (Number(process.env.W_WAIT_MS) || 8000) && !(r.length >= n && ok(r))) {
                await page.waitForTimeout(40)
                r = await get()
            }
            await page.waitForTimeout(250)
            return get()
        }

        for (let [rows, cols] of [[2, 2], [1, 1]]) {
            it(`工具列開與關(${rows}x${cols}): 各發一次新尺寸`, async function() {
                let page = await mount({ ...P, props: { rows, cols } })
                assert.deepStrictEqual(await sizes(page), [[800, 400, true]])
                await clearEvs(page)
                await set(page, { showToolbar: true })
                await until(page, (q) => near(q.panes[0].r[1], 36))
                assert.deepStrictEqual(await sizes(page), [[800, 364, false]])
                await clearEvs(page)
                await set(page, { showToolbar: false })
                await until(page, (q) => near(q.panes[0].r[1], 0))
                assert.deepStrictEqual(await sizes(page), [[800, 400, true]])
                //再開再關一次亦同
                await clearEvs(page)
                await set(page, { showToolbar: true })
                await until(page, (q) => near(q.panes[0].r[1], 36))
                await set(page, { showToolbar: false })
                await until(page, (q) => near(q.panes[0].r[1], 0))
                assert.deepStrictEqual(await sizes(page, 2), [[800, 364, false], [800, 400, true]])
                noErr()
            })
        }

        it('關閉捲動使捲軸消失者發一次; 尺寸未變者不發; 事件附前次尺寸與變化方向', async function() {
            let page = await mount({ ...P, props: { rows: 2, cols: 2, scrollable: true, sectionWidthMin: 500, sectionHeightMin: 250 } })
            let r = await sizes(page, 1, (q) => q[q.length - 1][0] < 800)
            let [w, h] = r[r.length - 1]
            assert.ok(w < 800 && h < 400, JSON.stringify(r))
            await clearEvs(page)
            await page.evaluate(() => {
                window.msgs = []
                window.vm.$refs.cmp.$on('resize', (m) => window.msgs.push({ sold: [m.sold.offsetWidth, m.sold.offsetHeight], snew: [m.snew.offsetWidth, m.snew.offsetHeight], smode: m.smode, from: m.from }))
            })
            await set(page, { scrollable: false })
            assert.deepStrictEqual(await sizes(page), [[800, 400, true]])
            assert.deepStrictEqual(await page.evaluate(() => window.msgs), [{ sold: [w, h], snew: [800, 400], smode: { width: 'larger', height: 'larger' }, from: 'dom' }])
            //面板放得下時開關捲動: 尺寸未變
            await set(page, { sectionWidthMin: null, sectionHeightMin: null })
            await clearEvs(page)
            for (let v of [true, false]) {
                await set(page, { scrollable: v })
                assert.deepStrictEqual(await sizes(page, 0), [])
            }
            noErr()
        })

        it('捲動啟用時切換佈局使捲軸出現或消失: 各發一次', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 1, scrollable: true, sectionWidthMin: 300 } })
            await sizes(page)
            await clearEvs(page)
            await set(page, { cols: 4 })
            await until(page, (q) => q.panes.length === 4)
            let r = await sizes(page)
            assert.ok(r.length === 1 && r[0][0] === 800 && r[0][1] < 400, JSON.stringify(r))
            await clearEvs(page)
            await set(page, { cols: 2 })
            await until(page, (q) => q.panes.length === 2)
            assert.deepStrictEqual(await sizes(page), [[800, 400, false]])
            noErr()
        })

        it('關閉工具列之同時改變容器尺寸: 只發最終尺寸一次; 組件有框線時尺寸取根元素', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 2, showToolbar: true } })
            await sizes(page)
            await clearEvs(page)
            await page.evaluate(() => {
                window.vm.style = 'width:600px; height:300px;'
                window.vm.p.showToolbar = false
            })
            await until(page, (q) => near(q.panes[0].v.slice(3), [300, 300]))
            assert.deepStrictEqual(await sizes(page), [[600, 300, true]])
            let page2 = await mount({ ...P, boxStyle: 'width:700px; height:300px; border:5px solid #000;', props: { rows: 1, cols: 2 } })
            await set(page2, { scrollable: true })
            await sizes(page2)
            await clearEvs(page2)
            await set(page2, { scrollable: false })
            assert.deepStrictEqual(await sizes(page2, 0), [])
            await set(page2, { showToolbar: true })
            await sizes(page2)
            await clearEvs(page2)
            await set(page2, { showToolbar: false })
            assert.deepStrictEqual(await sizes(page2), [[710, 310, true]])
            noErr()
        })

        //solds, 各次resize之前次尺寸、新尺寸與方向
        let solds = async (page) => (await evs(page, 'resize')).map((v) => [...v.sold, v.w, v.h, ...v.smode])

        it('前次尺寸一律為上次發出者, 方向依其計算: 開關工具列、同時改變容器尺寸、有框線', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 2 } })
            await sizes(page)
            assert.deepStrictEqual(await solds(page), [[0, 0, 800, 400, 'larger', 'larger']]) //首次
            await clearEvs(page)
            await set(page, { showToolbar: true })
            await sizes(page)
            assert.deepStrictEqual(await solds(page), [[800, 400, 800, 364, '', 'smaller']])
            await clearEvs(page)
            await page.evaluate(() => {
                window.vm.style = 'width:600px; height:400px;'
                window.vm.p.showToolbar = false
            })
            await sizes(page)
            assert.deepStrictEqual(await solds(page), [[800, 364, 600, 400, 'smaller', 'larger']])
            //只差1px亦有方向
            await clearEvs(page)
            await page.evaluate(() => {
                window.vm.style = 'width:601px; height:399px;'
            })
            await sizes(page)
            assert.deepStrictEqual(await solds(page), [[600, 400, 601, 399, 'larger', 'smaller']])
            //有框線: 根元素與面板區之尺寸不同
            let page2 = await mount({ ...P, boxStyle: 'width:700px; height:300px; border:5px solid #000;', props: { rows: 1, cols: 2 } })
            await sizes(page2)
            await clearEvs(page2)
            await set(page2, { showToolbar: true })
            await sizes(page2)
            assert.deepStrictEqual(await solds(page2), [[710, 310, 700, 264, 'smaller', 'smaller']])
            noErr()
        })

        it('尺寸與上次發出者相同時不發: 關工具列後隨即開捲動; 關工具列而容器同時縮短同一高度', async function() {
            for (let wait of ['tick', 'frame']) {
                let page = await mount({ ...P, props: { rows: 1, cols: 2, showToolbar: true } })
                await sizes(page)
                await clearEvs(page)
                await page.evaluate(async (w) => {
                    window.vm.p.showToolbar = false
                    await (w === 'tick' ? window.vm.$nextTick() : new Promise((resolve) => requestAnimationFrame(resolve)))
                    window.vm.$set(window.vm.p, 'scrollable', true)
                }, wait)
                assert.deepStrictEqual((await sizes(page)).map((v) => v.slice(0, 2)), [[800, 400]], wait)
                noErr()
            }
            let page = await mount({ ...P, props: { rows: 1, cols: 2, showToolbar: true } })
            await sizes(page)
            await clearEvs(page)
            await page.evaluate(() => {
                window.vm.style = 'width:800px; height:364px;'
                window.vm.p.showToolbar = false
            })
            await until(page, (q) => near(q.panes[0].r, [0, 0, 400, 364]))
            assert.deepStrictEqual(await sizes(page, 0), [])
            //其後容器改變尺寸: 照發, 前次尺寸為上次發出者
            await page.evaluate(() => {
                window.vm.style = 'width:800px; height:300px;'
            })
            await sizes(page)
            assert.deepStrictEqual(await solds(page), [[800, 364, 800, 300, '', 'smaller']])
            noErr()
        })

        it('尺寸未變而仍發者: 隱藏後重新顯示、視窗尺寸改變, 前次尺寸為上次發出者且無方向', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 2 } })
            await sizes(page)
            await clearEvs(page)
            await page.evaluate(() => {
                window.vm.show = false
            })
            await page.waitForTimeout(150)
            assert.deepStrictEqual(await sizes(page, 0), [])
            await page.evaluate(() => {
                window.vm.show = true
            })
            await sizes(page)
            assert.deepStrictEqual(await solds(page), [[800, 400, 800, 400, '', '']])
            await clearEvs(page)
            await page.setViewportSize({ width: 960, height: 640 })
            let rs = await sizes(page)
            assert.ok(rs.length > 0 && (await evs(page, 'resize')).every((v) => v.from === 'window'), JSON.stringify(rs))
            assert.ok((await solds(page)).every((v) => near(v.slice(0, 4), [800, 400, 800, 400]) && v[4] === '' && v[5] === ''))
            noErr()
        })

        it('同一幀內隱藏、開關工具列、再顯示: 顯示後補發一次; 隱藏跨幀者亦只發一次', async function() {
            //how: 隱藏之方式, 'show'為不顯示, 'width'與'height'為容器之寬或高歸0
            let go = async (page, showToolbar, frames, how = 'show') => {
                await clearEvs(page)
                await page.evaluate(async ([b, n, how]) => {
                    let hide = (v) => {
                        if (how === 'show') {
                            window.vm.show = !v
                        }
                        else {
                            window.vm.boxStyle = `width:${v && how === 'width' ? '0' : '100%'}; height:${v && how === 'height' ? '0' : '100%'};`
                        }
                    }
                    hide(true)
                    window.vm.p.showToolbar = b
                    await window.vm.$nextTick()
                    await window.vm.$nextTick()
                    for (let i = 0; i < n; i++) {
                        await new Promise((resolve) => requestAnimationFrame(resolve))
                    }
                    hide(false)
                }, [showToolbar, frames, how])
                await sizes(page)
                return solds(page)
            }
            let page = await mount({ ...P, props: { rows: 1, cols: 2, showToolbar: true } })
            await sizes(page)
            assert.deepStrictEqual(await go(page, false, 0), [[800, 364, 800, 400, '', 'larger']])
            assert.deepStrictEqual(await go(page, true, 0), [[800, 400, 800, 364, '', 'smaller']])
            assert.deepStrictEqual(await go(page, false, 4), [[800, 364, 800, 400, '', 'larger']])
            assert.deepStrictEqual(await go(page, true, 0, 'width'), [[800, 400, 800, 364, '', 'smaller']])
            assert.deepStrictEqual(await go(page, false, 0, 'width'), [[800, 364, 800, 400, '', 'larger']])
            assert.deepStrictEqual(await go(page, true, 0, 'height'), [[800, 400, 800, 364, '', 'smaller']])
            assert.deepStrictEqual(await go(page, false, 0, 'height'), [[800, 364, 800, 400, '', 'larger']])
            noErr()
        })

        it('首次量測之前即開工具列: 只發面板區之尺寸; 開工具列後隨即銷毀: 無錯誤', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 2, showToolbar: false } })
            await sizes(page)
            await page.evaluate((cfg) => {
                let vm = window.vm
                vm.p.showToolbar = true
                vm.$nextTick(() => vm.$destroy()) //此時組件已更新, 其後續檢查尚未執行
                window.mountCase(cfg)
                window.vm.p.showToolbar = true
            }, { ...P, props: { rows: 1, cols: 2, showToolbar: false } })
            assert.deepStrictEqual(await sizes(page), [[800, 364, false]])
            noErr()
        })

        it('容器剛改變尺寸、根元素之偵測尚未回報時開啟捲動: 新尺寸發一次, 不遺漏', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 2 } })
            await sizes(page)
            await clearEvs(page)
            //n, 開啟捲動當下已發之resize數
            let n = await page.evaluate(() => new Promise((resolve) => {
                //此偵測建立於組件之後, 故同一幀內於組件面板區之偵測(同步)後執行, 而早於根元素以計時器延後之回報
                let first = true
                let ob = new ResizeObserver(() => {
                    if (first) {
                        first = false
                        setTimeout(() => {
                            window.vm.style = 'width:700px; height:400px;'
                        }, 0)
                        return
                    }
                    ob.disconnect()
                    window.vm.$set(window.vm.p, 'scrollable', true)
                    resolve(window.vm.evs.filter((e) => e[0] === 'resize').length)
                })
                ob.observe(window.vm.$refs.cmp.$el)
            }))
            assert.strictEqual(n, 0)
            await sizes(page)
            assert.deepStrictEqual(await solds(page), [[800, 400, 700, 400, 'smaller', '']])
            noErr()
        })

        it('面板寬僅1px時關閉工具列: 不視為隱藏, 發一次新尺寸', async function() {
            let page = await mount({ ...P, style: 'width:1px; height:400px;', props: { rows: 1, cols: 1, showToolbar: true } })
            assert.deepStrictEqual(await sizes(page), [[1, 364, false]])
            await clearEvs(page)
            await set(page, { showToolbar: false })
            assert.deepStrictEqual(await sizes(page), [[1, 400, true]])
            noErr()
            //關閉工具列而容器同時縮短同一高度: 面板區尺寸未變, 不發
            page = await mount({ ...P, style: 'width:1px; height:400px;', props: { rows: 1, cols: 1, showToolbar: true } })
            await sizes(page)
            await clearEvs(page)
            await page.evaluate(() => {
                window.vm.style = 'width:1px; height:364px;'
                window.vm.p.showToolbar = false
            })
            assert.deepStrictEqual(await sizes(page, 0), [])
            noErr()
        })

        it('隱藏中關閉工具列: 隱藏時不發, 顯示後發一次目前尺寸', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 2, showToolbar: true } })
            await sizes(page)
            await page.evaluate(() => {
                window.vm.show = false
            })
            await page.waitForTimeout(100)
            await clearEvs(page)
            await set(page, { showToolbar: false })
            assert.deepStrictEqual(await sizes(page, 0), [])
            await page.evaluate(() => {
                window.vm.show = true
            })
            await until(page, (q) => near(q.panes[0].v[4], 400))
            assert.deepStrictEqual(await sizes(page), [[800, 400, true]])
            noErr()
        })

    })

    describe('滑鼠移入分隔條', function() {

        for (let barColorHover of ['', '#f00']) {
            it(`各格之slot重算0次(barColorHover${barColorHover ? '有給' : '未給'})`, async function() {
                let page = await mount({ ...P, props: { rows: 3, cols: 3, barColorHover } })
                await page.waitForTimeout(200)
                let n0 = await page.evaluate(() => window.nSlot)
                assert.ok(n0 >= 9)
                for (let i = 0; i < 5; i++) {
                    await page.mouse.move(800 / 3, 60)
                    let r = await probe(page)
                    assert.strictEqual(r.lines.some((l) => l.color === 'rgb(255, 0, 0)'), barColorHover !== '')
                    await page.mouse.move(100, 60)
                    await page.mouse.move(100, 400 / 3)
                    await page.mouse.move(100, 180)
                }
                assert.strictEqual(await page.evaluate(() => window.nSlot), n0)
                noErr()
            })
        }

        it('拖曳中指標離開分隔條(分隔條停於最小寬處): 仍變色, 放開後恢復', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 2, sectionWidthMin: 300, barColorHover: '#f00' } })
            await page.mouse.move(400, 60)
            await page.mouse.down()
            await page.mouse.move(350, 60)
            await page.mouse.move(100, 60)
            let r = await until(page, (q) => near(q.panes[0].v[3], 300))
            assert.strictEqual(r.lines[0].color, 'rgb(255, 0, 0)')
            await page.mouse.up()
            r = await until(page, () => true)
            assert.strictEqual(r.lines[0].color, 'rgb(221, 221, 221)')
            noErr()
        })

        it('移入變色後切換佈局: 新佈局之同序分隔條不殘留變色', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 2, barColorHover: '#f00' } })
            let hot = async () => (await probe(page)).lines.filter((l) => l.color === 'rgb(255, 0, 0)').length
            await page.mouse.move(400, 60)
            assert.strictEqual(await hot(), 1)
            await set(page, { cols: 4 })
            await until(page, (q) => q.panes.length === 4 && near(q.panes[0].v[3], 200))
            //原分隔條移至200處, 滑鼠所在之400處為另一條
            assert.ok((await probe(page)).lines.filter((l) => near(l.r[0], 199)).every((l) => l.color === 'rgb(221, 221, 221)'))
            noErr()
        })

    })

    describe('父層捲軸', function() {

        it('父層為overflow:auto: 橫線與直線拖至各邊緣皆不使父層出現捲軸; 線完整可見且可再抓回', async function() {
            let page = await mount({ ...P, style: 'width:800px; height:400px; overflow:auto;', props: { rows: 2, cols: 2 } })
            let over = () => page.evaluate(() => {
                let e = document.querySelector('#host')
                return [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight, e.offsetWidth - e.clientWidth]
            })
            assert.deepStrictEqual(await over(), [0, 0, 0])
            //橫線至下緣與上緣
            await drag(page, [100, 200], [100, 450])
            let r = await until(page, (q) => near(q.panes[0].v[4], 400))
            assert.deepStrictEqual(await over(), [0, 0, 0])
            let line = r.lines.find((l) => l.cursor === 'row-resize' && l.r[0] === 0)
            assertNear(line.r, [0, 395, 400, 2])
            await drag(page, [100, 396], [100, 300])
            await until(page, (q) => near(q.panes[0].v[4], 300))
            await drag(page, [100, 300], [100, -30])
            r = await until(page, (q) => near(q.panes[0].v[4], 0))
            assertNear(r.lines.find((l) => l.cursor === 'row-resize' && l.r[0] === 0).r, [0, 3, 400, 2])
            await drag(page, [100, 4], [100, 200])
            await until(page, (q) => near(q.panes[0].v[4], 200))
            //直線至右緣與左緣
            await drag(page, [400, 60], [900, 60])
            r = await until(page, (q) => near(q.panes[0].v[3], 800))
            assert.deepStrictEqual(await over(), [0, 0, 0])
            assertNear(r.lines.find((l) => l.cursor === 'col-resize').r, [795, 0, 2, 400])
            await drag(page, [796, 60], [-50, 60])
            r = await until(page, (q) => near(q.panes[0].v[3], 0))
            assertNear(r.lines.find((l) => l.cursor === 'col-resize').r, [3, 0, 2, 400])
            assert.deepStrictEqual(await over(), [0, 0, 0])
            noErr()
        })

    })

    describe('疊在同一處之分隔條', function() {

        //ends, 逐條自邊緣抓回: 每次皆自同一處按下, 拖至targets各處, 回傳每次之後各條位置
        for (let [dir, edge, barSize] of [['x', 1, 2], ['x', 1, 20], ['x', 1, 0], ['x', 0, 2], ['y', 1, 2], ['y', 1, 20], ['y', 0, 2]]) {
            it(`3條${dir === 'x' ? '直線' : '橫線'}疊於${dir === 'x' ? (edge ? '右' : '左') : (edge ? '下' : '上')}緣(barSize ${barSize}): 逐條皆可自該處拖回`, async function() {
                let L = 800
                let rs = [edge, edge, edge]
                let props = dir === 'x' ? { rows: 1, cols: 4, ratiosX: rs } : { rows: 4, cols: 1, ratiosY: [rs] }
                let page = await mount({ slots: ['plain'], style: 'width:800px; height:800px;', props: { ...props, barSize } }, { viewport: { width: 1000, height: 900 }, noWait: true })
                await until(page, (q) => q.panes.some((p) => p.v[3] > 0 && p.v[4] > 0)) //含寬或高為0之格
                let get = () => dir === 'x' ? colXs(page) : rowYs(page, 0, 1)
                assertNear(await get(), rs.map((v) => v * L))
                let at = (v) => dir === 'x' ? [v, 60] : [60, v]
                let from = edge ? L - (barSize + 6) / 2 : (barSize + 6) / 2
                let exp = edge ? [[200, 800, 800], [200, 400, 800], [200, 400, 600]] : [[0, 0, 600], [0, 400, 600], [200, 400, 600]]
                for (let k = 0; k < 3; k++) {
                    await drag(page, at(from), at(edge ? [200, 400, 600][k] : [600, 400, 200][k]))
                    await until(page, () => true)
                    assertNear(await get(), exp[k])
                }
                noErr()
            })
        }

        it('以拖曳把兩條先後推至右緣再拖回; 放開後移開滑鼠, 無分隔條殘留變色', async function() {
            let page = await mount({ ...P, props: { rows: 2, cols: 3, barColorHover: '#f00' } })
            await drag(page, [1600 / 3, 60], [850, 60])
            await until(page, () => true)
            await drag(page, [800 / 3, 60], [850, 60])
            await until(page, () => true)
            assertNear(await colXs(page), [800, 800])
            await drag(page, [796, 60], [300, 60])
            await until(page, () => true)
            assertNear(await colXs(page), [300, 800])
            await drag(page, [796, 60], [500, 60])
            await until(page, () => true)
            assertNear(await colXs(page), [300, 500])
            await page.mouse.move(400, 60)
            assert.ok((await until(page, () => true)).lines.every((l) => l.color === 'rgb(221, 221, 221)'))
            noErr()
        })

        it('受最小寬高限制而部分重疊者: 仍可移動者在上', async function() {
            let page = await mount({ slots: ['plain'], props: { rows: 1, cols: 3, sectionWidthMin: 3, ratiosX: [1, 1] } })
            assertNear(await colXs(page), [794, 797])
            await drag(page, [797, 60], [500, 60])
            await until(page, () => true)
            assertNear(await colXs(page), [500, 797])
            noErr()
            page = await mount({ slots: ['plain'], props: { rows: 3, cols: 1, sectionHeightMin: 3, ratiosY: [[1, 1]] } })
            assertNear(await rowYs(page, 0, 1), [394, 397])
            await drag(page, [60, 397], [60, 200])
            await until(page, () => true)
            assertNear(await rowYs(page, 0, 1), [200, 397])
            noErr()
        })

        it('受最大寬高限制而不可動者與可動者部分重疊: 仍可移動者在上', async function() {
            //三區為20、50、50而最大50: 第2條兩側皆已達最大故不可動, 第1條仍可動; 分隔條粗60故兩者部分重疊
            let rs = [20 / 120, 70 / 120]
            let page = await mount({ slots: ['plain'], style: 'width:120px; height:120px;', props: { rows: 1, cols: 3, barSize: 54, sectionWidthMax: 50, ratiosX: rs } })
            assertNear(await colXs(page), [20, 70])
            await drag(page, [50, 60], [40, 60])
            await until(page, () => true)
            assertNear(await colXs(page), [40, 70])
            noErr()
            page = await mount({ slots: ['plain'], style: 'width:120px; height:120px;', props: { rows: 3, cols: 1, barSize: 54, sectionHeightMax: 50, ratiosY: [rs] } })
            assertNear(await rowYs(page, 0, 1), [20, 70])
            await drag(page, [60, 50], [60, 40])
            await until(page, () => true)
            assertNear(await rowYs(page, 0, 1), [40, 70])
            noErr()
        })

        it('恰可移動1px者仍為可動者, 在上', async function() {
            //三區為86、85、85而最小85: 第1條可左移1px, 第2條不可動; 分隔條粗100故兩者重疊於121~136
            let page = await mount({ slots: ['plain'], style: 'width:256px; height:120px;', props: { rows: 1, cols: 3, barSize: 94, sectionWidthMin: 85, ratiosX: [86 / 256, 171 / 256] } })
            assertNear(await colXs(page), [86, 171])
            assert.strictEqual(await page.evaluate(() => document.elementFromPoint(128, 60).closest('[data-panel-bar]').getAttribute('data-panel-bar')), 'x-0')
            noErr()
        })

        it('all-cols: 依滑鼠所在之欄判定何者在上, 拖曳後各欄停於自己之可動範圍', async function() {
            let page = await mount({ ...P, props: { rows: 3, cols: 2, dragRowMode: 'all-cols', ratiosY: [[1, 1], [0.3, 0.6]] } })
            await drag(page, [200, 396], [200, 200])
            await until(page, () => true)
            assertNear(await rowYs(page, 0, 2), [200, 400])
            assertNear(await rowYs(page, 1, 2), [200, 240])
            //另一欄未疊者照常
            await drag(page, [600, 240], [600, 300])
            await until(page, () => true)
            assertNear(await rowYs(page, 0, 2), [200, 300])
            assertNear(await rowYs(page, 1, 2), [200, 300])
            noErr()
        })

        it('不可動而未與可動者重疊之分隔條: 與橫線交會處之上下次序不變', async function() {
            let page = await mount({ slots: ['plain'], props: { rows: 2, cols: 3, sectionWidthMin: 200, ratiosX: [0.25, 0.5] } })
            assertNear(await colXs(page), [200, 400])
            let hit = await page.evaluate(() => [197, 203].map((x) => document.elementFromPoint(x, 200).closest('[data-panel-bar]').getAttribute('data-panel-bar')))
            assert.deepStrictEqual(hit, ['x-0', 'y-1-0'])
            noErr()
            //相鄰而未重疊: 最小寬恰為分隔條粗8, 不可動之第1條(4~12)與可動之第2條(12~20)邊緣相接
            page = await mount({ slots: ['plain'], style: 'width:256px; height:128px;', props: { rows: 2, cols: 3, barSize: 2, sectionWidthMin: 8, ratiosX: [8 / 256, 16 / 256] } })
            assertNear(await colXs(page), [8, 16])
            assert.strictEqual(await page.evaluate(() => document.elementFromPoint(6, 64).closest('[data-panel-bar]').getAttribute('data-panel-bar')), 'x-0')
            noErr()
        })

    })

    describe('resetRatios與setLayout之事件', function() {

        let reset = (page) => page.evaluate(() => window.vm.$refs.cmp.resetRatios())

        it('resetRatios: 已均分者不發事件; 只發未均分之軸; 連呼叫兩次第二次不發', async function() {
            let page = await mount({ ...P, props: { rows: 2, cols: 2 } })
            await reset(page)
            assert.deepStrictEqual(await names(page), [])
            await set(page, { ratiosX: [0.5], ratiosY: [[0.3], [0.5]] })
            await until(page, (q) => near(q.panes[0].v[4], 120))
            await reset(page)
            assert.deepStrictEqual(await names(page), ['update:ratiosY'])
            await until(page, (q) => near(q.panes[0].v[4], 200))
            await reset(page)
            assert.deepStrictEqual(await names(page), ['update:ratiosY'])
            await set(page, { ratiosX: [0.2] })
            await until(page, (q) => near(q.panes[0].v[3], 160))
            await reset(page)
            assert.deepStrictEqual(await names(page), ['update:ratiosY', 'update:ratiosX'])
            await until(page, (q) => near(q.panes[0].v[3], 400))
            noErr()
        })

        it('resetRatios: 單列不發update:ratiosY、單欄不發update:ratiosX, 不蓋掉為其他佈局給定之比例', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 2, ratiosX: [0.2], ratiosY: [[0.3], [0.3]] } })
            await reset(page)
            assert.deepStrictEqual(await names(page), ['update:ratiosX'])
            assert.deepStrictEqual(await page.evaluate(() => window.vm.p.ratiosY), [[0.3], [0.3]])
            await set(page, { rows: 2 })
            await until(page, (q) => q.panes.length === 4 && near(q.panes[0].v.slice(3), [400, 120]))
            let page2 = await mount({ ...P, props: { rows: 2, cols: 1, ratiosX: [0.2], ratiosY: [[0.3]] } })
            await reset(page2)
            assert.deepStrictEqual(await names(page2), ['update:ratiosY'])
            assert.deepStrictEqual(await page2.evaluate(() => window.vm.p.ratiosX), [0.2])
            let page3 = await mount({ ...P, props: { ratiosX: [0.2], ratiosY: [[0.3], [0.3]] } })
            await reset(page3)
            assert.deepStrictEqual(await names(page3), [])
            noErr()
        })

        it('setLayout給清單外之佈局或漏給參數: 佈局不變、不發事件、每次提示一次', async function() {
            let page = await mount({ ...P, props: { rows: 1, cols: 2, layouts: ['1:2', '2:2'] } })
            let go = async (args) => {
                let n = logs().error.length
                await page.evaluate((a) => window.vm.$refs.cmp.setLayout(...a), args)
                await page.waitForTimeout(60)
                assert.strictEqual((await probe(page)).panes.length, 2)
                return logs().error.slice(n)
            }
            assert.deepStrictEqual(await go([3, 4]), ['WPanelDivideMulti: 佈局[3:4]不在支援清單[1:2, 2:2]內, setLayout不改變佈局'])
            assert.deepStrictEqual(await go([1, 1]), ['WPanelDivideMulti: 佈局[1:1]不在支援清單[1:2, 2:2]內, setLayout不改變佈局'])
            assert.deepStrictEqual(await go([2]), ['WPanelDivideMulti: 佈局[2:undefined]無效, setLayout不改變佈局'])
            assert.deepStrictEqual(await go([]), ['WPanelDivideMulti: 佈局[undefined:undefined]無效, setLayout不改變佈局'])
            assert.deepStrictEqual(await names(page), [])
            assert.deepStrictEqual(await page.evaluate(() => [window.vm.p.rows, window.vm.p.cols]), [1, 2])
            await page.evaluate(() => window.vm.$refs.cmp.setLayout(2, 2))
            await until(page, (q) => q.panes.length === 4)
            assert.deepStrictEqual(logs().pageerror, [])
        })

        it('setLayout給非有效正整數: 佈局不變、不發事件、每次提示一次; 數字字串照常可用', async function() {
            let page = await mount({ ...P, props: { rows: 3, cols: 2 } })
            let bads = [[null, null], ['', ''], [' ', ' '], [true, true], [false, 2], [[2], [2]], [{}, 2], [null, 2], [2, null], [0, 2], [2, 0], [2, -1], [1.5, 2], [2, Infinity], [NaN, 2], ['a', 2], ['0x2', 2]]
            for (let args of bads) {
                let n = logs().error.length
                await page.evaluate((a) => window.vm.$refs.cmp.setLayout(...a), args)
                await page.waitForTimeout(30)
                assert.strictEqual((await probe(page)).panes.length, 6, JSON.stringify(args))
                assert.deepStrictEqual(logs().error.slice(n), [`WPanelDivideMulti: 佈局[${args[0]}:${args[1]}]無效, setLayout不改變佈局`])
            }
            assert.deepStrictEqual(await names(page), [])
            await page.evaluate(() => window.vm.$refs.cmp.setLayout('2', ' 1 '))
            await until(page, (q) => q.panes.length === 2)
            assert.deepStrictEqual(await evs(page, 'change-layout'), [{ rows: 2, cols: 1 }])
            assert.strictEqual(logs().error.length, bads.length)
            assert.deepStrictEqual(logs().pageerror, [])
        })

        it('update:rows或update:cols之處理函式內再呼叫setLayout: 佈局與父層皆為後一次所要求, 末則change-layout與之一致', async function() {
            //[事件, 外層要求, 處理函式內之要求, 預期之事件]
            let cs = [
                ['update:rows', [2, 2], [3, 3], [['update:rows', 2], ['update:rows', 3], ['update:cols', 3], ['change-layout', { rows: 3, cols: 3 }]]],
                //內層之欄數同外層而外層尚未告知父層: 由內層帶出
                ['update:rows', [2, 2], [3, 2], [['update:rows', 2], ['update:rows', 3], ['update:cols', 2], ['change-layout', { rows: 3, cols: 2 }]]],
                ['update:cols', [2, 2], [2, 4], [['update:rows', 2], ['update:cols', 2], ['update:cols', 4], ['change-layout', { rows: 2, cols: 4 }]]],
                //內層要求與外層相同: 外層照常發完
                ['update:rows', [2, 2], [2, 2], [['update:rows', 2], ['update:cols', 2], ['change-layout', { rows: 2, cols: 2 }]]],
            ]
            for (let [name, outer, inner, exp] of cs) {
                let page = await mount({ ...P, props: { rows: 1, cols: 1 } })
                await page.evaluate(([n, a, b]) => {
                    let cmp = window.vm.$refs.cmp
                    cmp.$once(n, () => cmp.setLayout(...b))
                    cmp.setLayout(...a)
                }, [name, outer, inner])
                await until(page, (q) => q.panes.length === inner[0] * inner[1])
                assert.deepStrictEqual(await page.evaluate(() => window.vm.evs.filter((e) => e[0] !== 'resize')), exp)
                assert.deepStrictEqual(await page.evaluate(() => [window.vm.p.rows, window.vm.p.cols]), inner)
                //其後之呼叫不受前次影響: 只發改變者
                await page.evaluate(() => window.vm.evs.splice(0))
                await page.evaluate((r) => window.vm.$refs.cmp.setLayout(r, window.vm.p.cols), inner[0] + 1)
                await until(page, (q) => q.panes.length === (inner[0] + 1) * inner[1])
                assert.deepStrictEqual(await names(page), ['update:rows', 'change-layout'])
                noErr()
            }
        })

    })

})
