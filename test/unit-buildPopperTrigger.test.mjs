import assert from 'assert'
import path from 'path'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//unit-buildPopperTrigger: 彈出層控制器(src/js/buildPopper.mjs)觸發區之指標類型、觸控長按、鍵盤開啟、鍵盤焦點、Esc鍵與editable轉false時收回(evEditableOff)之單元測試
//  buildPopper依賴popper.js與瀏覽器事件, 故於真瀏覽器頁內以普通物件模擬vo、真DOM與真popper.js驗證(測試頁test/tools/e2e-entry-popperTrigger.mjs, 觸發區事件綁定同WTooltip.vue樣板), 組件層見e2e-tooltipTouch與e2e-tooltipKeyboard
//  指標事件於頁內以PointerEvent派發(pointerType為touch、mouse、pen), 計時(長按700ms、放開後1500ms)以假時鐘凍結後runFor推進, 不受實際負載影響;
//  需真焦點(:focus-visible)與真按鍵之案例以真鍵盤Tab與Enter操作, 另以注入event物件直接呼叫evFocusin與evFocusout驗各分支
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(修前副本、變異副本), 預設工作區之src, 不改動工作區


let NAME = 'unit-buildPopperTrigger'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null


describe(NAME, function() {
    this.timeout(180000)

    let bundle = ''
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-popperTrigger.mjs', { srcDir: SRC })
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

    //openT, 開頁並建立實例(opts為各實例之設定陣列), 最後加#before與#after按鈕; clock為true時凍結假時鐘, 以runFor推進
    let openT = async (opts = [{}], clock = false) => {
        let { page, logs } = await openPage(browser, bundle, { viewport: { width: 800, height: 600 }, clock })
        if (clock) {
            await page.clock.pauseAt(new Date(Date.now() + 1000))
        }
        await page.evaluate((arr) => {
            for (let o of arr) {
                window.mkT(o)
            }
            window.addEdges()
        }, opts)
        return { page, logs }
    }

    let shown = async (page, id = 't1') => {
        return await page.evaluate((i) => window.isShown(i), id)
    }
    let fire = async (page, sel, type, init = {}) => {
        return await page.evaluate(([s, t, i]) => window.fire(s, t, i), [sel, type, init])
    }
    let T = '#t1-trigger'

    describe('指標類型: 觸控不顯示也不隱藏, 滑鼠與手寫筆照舊', function() {

        for (let pt of ['mouse', 'pen']) {
            it(`${pt}: pointerenter顯示, pointerleave隱藏`, async function() {
                let { page } = await openT([{}])
                await fire(page, T, 'pointerenter', { pointerType: pt })
                assert.strictEqual(await shown(page), true)
                await fire(page, T, 'pointerleave', { pointerType: pt })
                assert.strictEqual(await shown(page), false)
            })
        }

        it('相容事件: 未經觸控時無pointerType之mouseenter與mouseleave照舊顯示與隱藏(同修前行為)', async function() {
            let { page } = await openT([{}])
            await fire(page, T, 'mouseenter')
            assert.strictEqual(await shown(page), true)
            await fire(page, T, 'mouseleave')
            assert.strictEqual(await shown(page), false)
        })

        it('觸控點擊: pointerenter、pointerdown、pointerup、觸控後補發之mouseenter與click皆不顯示提示窗', async function() {
            let { page } = await openT([{}])
            await fire(page, T, 'pointerenter', { pointerType: 'touch' })
            await fire(page, T, 'pointerdown', { pointerType: 'touch' })
            await fire(page, T, 'pointerup', { pointerType: 'touch' })
            await fire(page, T, 'pointerleave', { pointerType: 'touch' })
            //觸控後瀏覽器補發之滑鼠相容事件無pointerType, 依最後一次指標類型(觸控)略過
            await fire(page, T, 'mouseenter')
            await fire(page, T, 'click')
            assert.strictEqual(await shown(page), false)
        })

        it('觸控: 已顯示之提示窗不因觸控之pointerleave與補發之mouseleave而隱藏', async function() {
            let { page } = await openT([{}])
            await fire(page, T, 'pointerenter', { pointerType: 'mouse' })
            assert.strictEqual(await shown(page), true)
            await fire(page, T, 'pointerdown', { pointerType: 'touch', clientX: 500, clientY: 500 })
            await fire(page, T, 'pointerleave', { pointerType: 'touch' })
            await fire(page, T, 'mouseleave')
            assert.strictEqual(await shown(page), true, '觸控之離開事件不隱藏')
        })

        it('觸控後改用滑鼠: 滑鼠之pointermove使其後之mouseenter恢復顯示', async function() {
            let { page } = await openT([{}])
            await fire(page, 'body', 'pointerdown', { pointerType: 'touch' })
            await fire(page, T, 'mouseenter')
            assert.strictEqual(await shown(page), false, '最後為觸控時略過')
            await fire(page, 'body', 'pointermove', { pointerType: 'mouse' })
            await fire(page, T, 'mouseenter')
            assert.strictEqual(await shown(page), true, '最後為滑鼠時照舊顯示')
        })

        it('觸控後改用手寫筆: 手寫筆之pointerover使其後之mouseenter恢復顯示', async function() {
            let { page } = await openT([{}])
            await fire(page, 'body', 'pointerdown', { pointerType: 'touch' })
            await fire(page, 'body', 'pointerover', { pointerType: 'pen' })
            await fire(page, T, 'mouseenter')
            assert.strictEqual(await shown(page), true)
        })

        it('實例全部銷毀後最後指標類型回復為滑鼠, 新實例之相容mouseenter照舊顯示', async function() {
            let { page } = await openT([{}])
            await fire(page, 'body', 'pointerdown', { pointerType: 'touch' })
            await page.evaluate(() => window.destroyT('t1'))
            await page.evaluate(() => window.mkT({ id: 't2' }))
            await fire(page, '#t2-trigger', 'mouseenter')
            assert.strictEqual(await shown(page, 't2'), true)
        })

        it('事件本身帶pointerType者以其為準, 不受先前最後指標類型影響: 觸控後之滑鼠與手寫筆pointerenter照常顯示', async function() {
            for (let pt of ['mouse', 'pen']) {
                let { page } = await openT([{}])
                await fire(page, 'body', 'pointerdown', { pointerType: 'touch' })
                await fire(page, T, 'pointerenter', { pointerType: pt })
                assert.strictEqual(await shown(page), true, `${pt}之pointerenter顯示`)
                await page.close()
            }
        })

        it('事件本身帶pointerType者以其為準: 滑鼠後之觸控類型pointerenter不顯示, 已顯示者不因觸控類型之pointerleave隱藏', async function() {
            let { page } = await openT([{}])
            await fire(page, T, 'pointerenter', { pointerType: 'touch' })
            assert.strictEqual(await shown(page), false, '最後指標預設為滑鼠, 觸控類型之事件仍不顯示')
            await fire(page, T, 'pointerenter', { pointerType: 'mouse' })
            assert.strictEqual(await shown(page), true)
            await fire(page, T, 'pointerleave', { pointerType: 'touch' })
            assert.strictEqual(await shown(page), true, '觸控類型之pointerleave不隱藏')
        })

    })

    describe('window監聽之掛載與移除: 依引用計數, 全部實例銷毀後無殘留', function() {

        it('Esc與指標追蹤之監聽共用, 銷毀一個實例後仍在, 全部銷毀後無任何殘留; 指標追蹤為捕獲且passive', async function() {
            let { page } = await openT([])
            let r = await page.evaluate(() => {
                let live = new Map()
                let ids = new Map()
                let adds = []
                let oa = window.addEventListener
                let or = window.removeEventListener
                let cap = (o) => o === true || !!(o && o.capture)
                let key = (t, f, o) => {
                    if (!ids.has(f)) {
                        ids.set(f, ids.size + 1)
                    }
                    return `${t}|${cap(o) ? 'c' : 'b'}|${ids.get(f)}`
                }
                window.addEventListener = function(t, f, o) {
                    adds.push([t, cap(o), !!(o && o.passive)])
                    live.set(key(t, f, o), 1)
                    return oa.call(window, t, f, o)
                }
                window.removeEventListener = function(t, f, o) {
                    live.delete(key(t, f, o))
                    return or.call(window, t, f, o)
                }
                let count = () => {
                    let c = {}
                    for (let k of live.keys()) {
                        let s = k.split('|').slice(0, 2).join('|')
                        c[s] = (c[s] || 0) + 1
                    }
                    return c
                }
                window.mkT({ id: 'a' })
                window.mkT({ id: 'b', top: 120 })
                let both = count()
                window.destroyT('a')
                let afterA = count()
                window.destroyT('b')
                let afterB = count()
                window.addEventListener = oa
                window.removeEventListener = or
                return { both, afterA, afterB, adds }
            })
            //共用者(Esc、指標追蹤)各一份, 每個實例自有者(mousemove、mousedown、mouseup、scroll與捕獲之pointerdown)各一份
            assert.deepStrictEqual(r.both, { 'keydown|b': 1, 'pointerdown|c': 3, 'pointermove|c': 1, 'pointerover|c': 1, 'pointerup|c': 1, 'pointercancel|c': 1, 'wheel|c': 1, 'mousemove|b': 2, 'mousedown|b': 2, 'mouseup|b': 2, 'scroll|b': 2 })
            assert.deepStrictEqual(r.afterA, { 'keydown|b': 1, 'pointerdown|c': 2, 'pointermove|c': 1, 'pointerover|c': 1, 'pointerup|c': 1, 'pointercancel|c': 1, 'wheel|c': 1, 'mousemove|b': 1, 'mousedown|b': 1, 'mouseup|b': 1, 'scroll|b': 1 }, '尚有實例時共用之監聽仍在, 已銷毀者自有之監聽已移除')
            assert.deepStrictEqual(r.afterB, {}, '全部銷毀後無殘留')
            for (let t of ['pointerdown', 'pointermove', 'pointerover', 'pointerup', 'pointercancel', 'wheel']) {
                assert.ok(r.adds.some((a) => a[0] === t && a[1] === true && a[2] === true), `${t}追蹤監聽為捕獲且passive`)
            }
        })

        it('destroy重複呼叫不使引用計數失衡: 另一實例之指標追蹤仍有效', async function() {
            let { page } = await openT([{ id: 't1' }, { id: 't2', top: 120 }])
            await page.evaluate(() => {
                window.destroyT('t1')
                window.insts.t1.ev.destroy() //重複呼叫
            })
            let c = await page.evaluate(() => window.center('#t2-trigger'))
            await page.evaluate((p) => window.fireWindow('mousemove', { clientX: p.x, clientY: p.y }), c)
            await fire(page, 'body', 'pointerdown', { pointerType: 'touch' })
            await page.evaluate(() => window.fireWindow('scroll'))
            assert.strictEqual(await shown(page, 't2'), false, '指標追蹤仍有效: 觸控後捲動不依游標座標顯示')
        })

    })

    describe('滑鼠進出去重: 真滑鼠之pointerenter與補發之mouseenter只處理一次(非isolated組件之顯示狀態待外部寫回)', function() {

        let cntInput = async (page, val) => {
            return await page.evaluate((v) => window.cnt('t1', 'input', v), val)
        }
        //模擬父層依input事件寫回顯示狀態(非isolated組件之show由外部寫入)
        let writeBack = async (page, val) => {
            await page.evaluate((v) => {
                window.insts.t1.vo.show = v
            }, val)
        }

        it('進入: pointerenter後補發之mouseenter不重複發出input(true)', async function() {
            let { page } = await openT([{ isolated: false }])
            await fire(page, T, 'pointerenter', { pointerType: 'mouse' })
            await fire(page, T, 'mouseenter')
            assert.strictEqual(await cntInput(page, true), 1)
        })

        it('離開: pointerleave後補發之mouseleave不重複發出input(false)', async function() {
            let { page } = await openT([{ isolated: false }])
            await fire(page, T, 'pointerenter', { pointerType: 'mouse' })
            await fire(page, T, 'mouseenter')
            await writeBack(page, true)
            await fire(page, T, 'pointerleave', { pointerType: 'mouse' })
            await fire(page, T, 'mouseleave')
            assert.strictEqual(await cntInput(page, false), 1)
        })

        it('手寫筆同滑鼠: pen之pointerenter與pointerleave後補發之相容事件亦只處理一次', async function() {
            let { page } = await openT([{ isolated: false }])
            await fire(page, T, 'pointerenter', { pointerType: 'pen' })
            await fire(page, T, 'mouseenter')
            assert.strictEqual(await cntInput(page, true), 1)
            await writeBack(page, true)
            await fire(page, T, 'pointerleave', { pointerType: 'pen' })
            await fire(page, T, 'mouseleave')
            assert.strictEqual(await cntInput(page, false), 1)
        })

        it('再次進出: 第二輪之pointerenter照常處理(去重不殘留), 兩輪各發出一次', async function() {
            let { page } = await openT([{ isolated: false }])
            for (let i = 0; i < 2; i++) {
                await fire(page, T, 'pointerenter', { pointerType: 'mouse' })
                await fire(page, T, 'mouseenter')
                await writeBack(page, true)
                await fire(page, T, 'pointerleave', { pointerType: 'mouse' })
                await fire(page, T, 'mouseleave')
                await writeBack(page, false)
            }
            assert.strictEqual(await cntInput(page, true), 2)
            assert.strictEqual(await cntInput(page, false), 2)
        })

        it('僅有相容事件(無pointerType, 如他處之合成滑鼠事件): mouseenter與mouseleave照常處理', async function() {
            let { page } = await openT([{ isolated: false }])
            await fire(page, T, 'mouseenter')
            assert.strictEqual(await cntInput(page, true), 1)
            await writeBack(page, true)
            await fire(page, T, 'mouseleave')
            assert.strictEqual(await cntInput(page, false), 1)
        })

        it('指標事件離開後, 單獨之相容mouseenter不被略過(略過限於仍在內時補發者)', async function() {
            let { page } = await openT([{ isolated: false }])
            await fire(page, T, 'pointerenter', { pointerType: 'mouse' })
            await writeBack(page, true)
            await fire(page, T, 'pointerleave', { pointerType: 'mouse' })
            await writeBack(page, false)
            await fire(page, T, 'mouseenter')
            assert.strictEqual(await cntInput(page, true), 2)
        })

        it('指標事件進入後, 單獨之相容mouseleave不被略過(游標仍在內時無對應之pointerleave不屬補發)', async function() {
            let { page } = await openT([{ isolated: false }])
            await fire(page, T, 'pointerenter', { pointerType: 'mouse' })
            await writeBack(page, true)
            await fire(page, T, 'mouseleave')
            assert.strictEqual(await cntInput(page, false), 1)
        })

        it('isolated組件: 同樣只處理一次且顯示狀態同步切換', async function() {
            let { page } = await openT([{}])
            await fire(page, T, 'pointerenter', { pointerType: 'mouse' })
            await fire(page, T, 'mouseenter')
            assert.strictEqual(await shown(page), true)
            assert.strictEqual(await cntInput(page, true), 1)
            await fire(page, T, 'pointerleave', { pointerType: 'mouse' })
            await fire(page, T, 'mouseleave')
            assert.strictEqual(await shown(page), false)
            assert.strictEqual(await cntInput(page, false), 1)
        })

    })

    describe('捲動: 觸控不以游標座標重判, 滑鼠照舊', function() {

        let moveMouseInto = async (page) => {
            let c = await page.evaluate(() => window.center('#t1-trigger'))
            await page.evaluate((p) => window.fireWindow('mousemove', { clientX: p.x, clientY: p.y }), c)
        }

        it('滑鼠: 捲動使游標落入觸發區而隱藏之提示窗顯示, 游標在觸發區外時隱藏已顯示者(同修前)', async function() {
            let { page } = await openT([{}])
            await moveMouseInto(page)
            await page.evaluate(() => window.fireWindow('scroll'))
            assert.strictEqual(await shown(page), true, '游標在觸發區內且隱藏時, 捲動顯示')
            await page.evaluate(() => window.fireWindow('mousemove', { clientX: 700, clientY: 500 }))
            await page.evaluate(() => window.fireWindow('scroll'))
            assert.strictEqual(await shown(page), false, '游標在觸發區外且顯示時, 捲動隱藏')
        })

        it('觸控: 最後指標為觸控時, 捲動不依相容滑鼠座標顯示提示窗', async function() {
            let { page } = await openT([{}])
            await moveMouseInto(page) //觸控點擊時瀏覽器補發之滑鼠座標落在觸發區內
            await fire(page, 'body', 'pointerdown', { pointerType: 'touch' })
            await page.evaluate(() => window.fireWindow('scroll'))
            assert.strictEqual(await shown(page), false)
        })

        it('混合裝置: 觸控後改以滾輪或觸控板捲動, wheel使最後指標回復為滑鼠, 捲動依游標座標重判而顯示', async function() {
            let { page } = await openT([{}])
            await moveMouseInto(page)
            await fire(page, 'body', 'pointerdown', { pointerType: 'touch' })
            await page.evaluate(() => window.fireWindow('wheel', { deltaY: 100 }))
            await page.evaluate(() => window.fireWindow('scroll'))
            assert.strictEqual(await shown(page), true)
        })

        it('混合裝置: 觸控後僅捲動(無wheel)仍視為觸控, 不依游標座標顯示(對照上案)', async function() {
            let { page } = await openT([{}])
            await moveMouseInto(page)
            await fire(page, 'body', 'pointerdown', { pointerType: 'touch' })
            await page.evaluate(() => window.fireWindow('scroll'))
            assert.strictEqual(await shown(page), false)
        })

        it('混合裝置: 滑鼠後再觸控, 觸控之pointerdown覆蓋wheel之判斷(以最後一次為準)', async function() {
            let { page } = await openT([{}])
            await moveMouseInto(page)
            await page.evaluate(() => window.fireWindow('wheel', { deltaY: 100 }))
            await fire(page, 'body', 'pointerdown', { pointerType: 'touch' })
            await page.evaluate(() => window.fireWindow('scroll'))
            assert.strictEqual(await shown(page), false)
        })

        it('wheel監聽(捕獲階段)依引用計數: 第一個實例掛載時加入, 最後一個實例銷毀時才移除', async function() {
            let { page } = await openT([])
            let r = await page.evaluate(() => {
                let log = []
                let oa = window.addEventListener
                let or = window.removeEventListener
                window.addEventListener = function(t, f, o) {
                    log.push(['add', t, o === true || !!(o && o.capture)])
                    return oa.call(window, t, f, o)
                }
                window.removeEventListener = function(t, f, o) {
                    log.push(['remove', t, o === true || !!(o && o.capture)])
                    return or.call(window, t, f, o)
                }
                window.mkT({ id: 'a' })
                window.mkT({ id: 'b' })
                let afterMk = log.filter((x) => x[1] === 'wheel')
                window.destroyT('a')
                let afterA = log.filter((x) => x[1] === 'wheel' && x[0] === 'remove')
                window.destroyT('b')
                let afterB = log.filter((x) => x[1] === 'wheel' && x[0] === 'remove')
                window.addEventListener = oa
                window.removeEventListener = or
                return { afterMk, afterA, afterB }
            })
            assert.deepStrictEqual(r.afterMk, [['add', 'wheel', true]], '兩個實例只加入一次')
            assert.deepStrictEqual(r.afterA, [], '尚有實例時不移除')
            assert.deepStrictEqual(r.afterB, [['remove', 'wheel', true]], '最後一個銷毀時移除一次')
        })

        it('觸控: 最後指標為觸控時, 捲動隱藏已顯示之提示窗', async function() {
            let { page } = await openT([{}])
            await fire(page, T, 'pointerenter', { pointerType: 'mouse' })
            assert.strictEqual(await shown(page), true)
            await moveMouseInto(page)
            await fire(page, 'body', 'pointerdown', { pointerType: 'touch' })
            await page.evaluate(() => window.fireWindow('scroll'))
            //游標座標仍在觸發區內, 若依座標重判則不隱藏; 觸控時須隱藏
            assert.strictEqual(await shown(page), false)
        })

        it('觸控: 鍵盤焦點所致之提示窗不因捲動隱藏(Tab切換會連帶捲動)', async function() {
            let { page } = await openT([{}])
            await fire(page, 'body', 'pointerdown', { pointerType: 'touch' })
            await page.evaluate(() => window.insts.t1.ev.evFocusin({ target: { matches: () => true } }))
            assert.strictEqual(await shown(page), true)
            await page.evaluate(() => window.fireWindow('scroll'))
            assert.strictEqual(await shown(page), true)
        })

        it('滑鼠: 鍵盤焦點所致之提示窗不因游標在觸發區外之捲動隱藏', async function() {
            let { page } = await openT([{}])
            await page.evaluate(() => window.fireWindow('mousemove', { clientX: 700, clientY: 500 }))
            await page.evaluate(() => window.insts.t1.ev.evFocusin({ target: { matches: () => true } }))
            assert.strictEqual(await shown(page), true)
            await page.evaluate(() => window.fireWindow('scroll'))
            assert.strictEqual(await shown(page), true)
        })

    })

    describe('觸控長按(touchLongPress)', function() {

        let touch = (page, type, sel = T) => fire(page, sel, type, { pointerType: 'touch' })

        it('預設關閉: 按住觸發區2秒不顯示提示窗, 不暫停文字選取', async function() {
            let { page } = await openT([{ userSelect: 'auto' }], true)
            await touch(page, 'pointerdown')
            await page.clock.runFor(2000)
            assert.strictEqual(await shown(page), false)
            assert.strictEqual(await page.evaluate(() => window.insts.t1.trigger.style.userSelect), 'auto')
        })

        it('啟用: 預設按住700ms顯示, 放開後1500ms隱藏, 按住期間暫停文字選取並於放開後還原', async function() {
            let { page } = await openT([{ touchLongPress: true, userSelect: 'text' }], true)
            await touch(page, 'pointerdown')
            //-webkit-touch-callout(iOS長按選單)為Chromium不支援之屬性, 此處只能觀察user-select
            let sel = () => page.evaluate(() => window.insts.t1.trigger.style.getPropertyValue('user-select'))
            assert.strictEqual(await sel(), 'none', '按住即暫停文字選取')
            await page.clock.runFor(699)
            assert.strictEqual(await shown(page), false, '未達700ms不顯示')
            await page.clock.runFor(1)
            assert.strictEqual(await shown(page), true, '達700ms顯示')
            await touch(page, 'pointerup')
            assert.strictEqual(await sel(), 'text', '放開後還原為原inline值')
            await page.clock.runFor(1499)
            assert.strictEqual(await shown(page), true, '放開後未達1500ms仍顯示')
            await page.clock.runFor(1)
            assert.strictEqual(await shown(page), false, '放開後達1500ms隱藏')
        })

        it('啟用: 提早放開(pointerup與pointercancel)不顯示, 還原文字選取', async function() {
            for (let up of ['pointerup', 'pointercancel']) {
                let { page } = await openT([{ touchLongPress: true }], true)
                await touch(page, 'pointerdown')
                await page.clock.runFor(300)
                await touch(page, up)
                await page.clock.runFor(2000)
                assert.strictEqual(await shown(page), false, `${up}取消長按`)
                assert.strictEqual(await page.evaluate(() => window.insts.t1.trigger.style.getPropertyValue('user-select')), '', `${up}後還原`)
                await page.close()
            }
        })

        it('啟用: 可由touchLongPressTime與touchHideTime調整時間', async function() {
            let { page } = await openT([{ touchLongPress: true, touchLongPressTime: 300, touchHideTime: 200 }], true)
            await touch(page, 'pointerdown')
            await page.clock.runFor(299)
            assert.strictEqual(await shown(page), false)
            await page.clock.runFor(1)
            assert.strictEqual(await shown(page), true)
            await touch(page, 'pointerup')
            await page.clock.runFor(199)
            assert.strictEqual(await shown(page), true)
            await page.clock.runFor(1)
            assert.strictEqual(await shown(page), false)
        })

        it('啟用: 時間設定為負數、非數字或無限大時採預設值(700與1500)', async function() {
            let { page } = await openT([{ touchLongPress: true, touchLongPressTime: -1, touchHideTime: Infinity }], true)
            await touch(page, 'pointerdown')
            await page.clock.runFor(699)
            assert.strictEqual(await shown(page), false)
            await page.clock.runFor(1)
            assert.strictEqual(await shown(page), true)
            await touch(page, 'pointerup')
            await page.clock.runFor(1500)
            assert.strictEqual(await shown(page), false)
            await page.close()

            let o2 = await openT([{ touchLongPress: true, touchLongPressTime: 'x' }], true)
            await touch(o2.page, 'pointerdown')
            await o2.page.clock.runFor(699)
            assert.strictEqual(await shown(o2.page), false)
            await o2.page.clock.runFor(1)
            assert.strictEqual(await shown(o2.page), true)
        })

        it('啟用: 時間設定為0時立即(下一個計時週期)顯示與隱藏', async function() {
            let { page } = await openT([{ touchLongPress: true, touchLongPressTime: 0, touchHideTime: 0 }], true)
            await touch(page, 'pointerdown')
            await page.clock.runFor(0)
            assert.strictEqual(await shown(page), true)
            await touch(page, 'pointerup')
            await page.clock.runFor(0)
            assert.strictEqual(await shown(page), false)
        })

        it('啟用: 顯示後下一次任何pointerdown(觸控或滑鼠, 內容區外)立即隱藏, 不待放開後計時', async function() {
            for (let pt of ['touch', 'mouse']) {
                let { page } = await openT([{ touchLongPress: true }], true)
                await touch(page, 'pointerdown')
                await page.clock.runFor(700)
                await touch(page, 'pointerup')
                assert.strictEqual(await shown(page), true)
                await fire(page, 'body', 'pointerdown', { pointerType: pt })
                assert.strictEqual(await shown(page), false, `${pt}之pointerdown立即隱藏`)
                //隱藏後不殘留計時(其後不再有顯示變化)
                await page.clock.runFor(3000)
                assert.strictEqual(await shown(page), false)
                await page.close()
            }
        })

        it('啟用: 顯示後pointerdown落在提示窗內容區內時不隱藏', async function() {
            let { page } = await openT([{ touchLongPress: true }], true)
            await touch(page, 'pointerdown')
            await page.clock.runFor(700)
            await touch(page, 'pointerup')
            await touch(page, 'pointerdown', '#t1-in')
            assert.strictEqual(await shown(page), true)
        })

        it('啟用: 顯示後捲動立即隱藏, 其後不殘留計時', async function() {
            let { page } = await openT([{ touchLongPress: true }], true)
            await touch(page, 'pointerdown')
            await page.clock.runFor(700)
            await touch(page, 'pointerup')
            await page.evaluate(() => window.fireWindow('scroll'))
            assert.strictEqual(await shown(page), false)
            await page.clock.runFor(3000)
            assert.strictEqual(await shown(page), false)
        })

        it('啟用: 按住期間捲動(游標座標在觸發區內)亦不顯示', async function() {
            let { page } = await openT([{ touchLongPress: true }], true)
            let c = await page.evaluate(() => window.center('#t1-trigger'))
            await page.evaluate((p) => window.fireWindow('mousemove', { clientX: p.x, clientY: p.y }), c)
            await touch(page, 'pointerdown')
            await page.evaluate(() => window.fireWindow('scroll'))
            await touch(page, 'pointercancel') //捲動開始瀏覽器發出pointercancel
            await page.clock.runFor(3000)
            assert.strictEqual(await shown(page), false)
        })

        it('啟用: 再次按住時重新計時(第一次放開後之隱藏計時被取消)', async function() {
            let { page } = await openT([{ touchLongPress: true }], true)
            await touch(page, 'pointerdown')
            await page.clock.runFor(700)
            await touch(page, 'pointerup')
            await page.clock.runFor(1000)
            await touch(page, 'pointerdown') //window捕獲階段先隱藏, 再重新計時
            await page.clock.runFor(700)
            assert.strictEqual(await shown(page), true, '第二次按住達700ms顯示')
            await touch(page, 'pointerup')
            await page.clock.runFor(1499)
            assert.strictEqual(await shown(page), true, '以第二次放開重新計1500ms, 不受第一次計時影響')
            await page.clock.runFor(1)
            assert.strictEqual(await shown(page), false)
        })

        it('啟用: 放開後再次按住, 第一次放開後之隱藏計時已清除, 不隱藏第二次按住所顯示者', async function() {
            let { page } = await openT([{ touchLongPress: true }], true)
            await touch(page, 'pointerdown')
            await page.clock.runFor(700) //顯示
            await touch(page, 'pointerup') //隱藏計時於2200到期
            await page.clock.runFor(100)
            await touch(page, 'pointerdown') //window捕獲階段隱藏並清除計時, 重新按住
            await page.clock.runFor(700) //1500再次顯示(仍按住)
            assert.strictEqual(await shown(page), true)
            await page.clock.runFor(800) //2300, 已過舊計時之到期時刻
            assert.strictEqual(await shown(page), true, '仍按住, 舊計時不隱藏')
        })

        it('啟用: 未放開時再次按下重新計時, 先前之按住計時被取消(不於其到期時顯示)', async function() {
            let { page } = await openT([{ touchLongPress: true }], true)
            await touch(page, 'pointerdown')
            await page.clock.runFor(400)
            await touch(page, 'pointerdown')
            await page.clock.runFor(350) //750, 已過第一次計時之700ms
            assert.strictEqual(await shown(page), false, '第一次之計時已取消')
            await page.clock.runFor(349) //1099
            assert.strictEqual(await shown(page), false, '第二次尚未達700ms')
            await page.clock.runFor(1) //1100
            assert.strictEqual(await shown(page), true, '第二次達700ms顯示')
        })

        it('啟用: 未放開時再次按下後放開, 文字選取還原為最初之原值(不把暫停中之none當原值)', async function() {
            let { page } = await openT([{ touchLongPress: true, userSelect: 'text' }], true)
            await touch(page, 'pointerdown')
            await touch(page, 'pointerdown')
            await touch(page, 'pointerup')
            assert.strictEqual(await page.evaluate(() => window.insts.t1.trigger.style.getPropertyValue('user-select')), 'text')
        })

        it('啟用: 提示窗被觸控以外之途徑隱藏時, 放開後之隱藏計時一併清除, 其後滑鼠顯示者不被舊計時隱藏', async function() {
            let { page } = await openT([{ touchLongPress: true }], true)
            await touch(page, 'pointerdown')
            await page.clock.runFor(700) //顯示
            await touch(page, 'pointerup') //隱藏計時於2200到期
            await page.clock.runFor(100)
            await fire(page, T, 'pointerenter', { pointerType: 'mouse' })
            await fire(page, T, 'pointerleave', { pointerType: 'mouse' }) //滑鼠離開使提示窗隱藏
            await page.clock.runFor(100)
            assert.strictEqual(await shown(page), false)
            await fire(page, T, 'pointerenter', { pointerType: 'mouse' }) //滑鼠再顯示
            assert.strictEqual(await shown(page), true)
            await page.clock.runFor(1700) //2600, 超過舊計時
            assert.strictEqual(await shown(page), true, '舊計時已清除, 不隱藏滑鼠顯示者')
        })

        it('銷毀時清除放開後之隱藏計時: 銷毀後不再因該計時發出事件(非isolated, 顯示狀態仍待外部寫回)', async function() {
            let { page } = await openT([{ touchLongPress: true, isolated: false }], true)
            await touch(page, 'pointerdown')
            await page.clock.runFor(700) //evShow發出input(true)
            await page.evaluate(() => {
                //父層依input寫回顯示狀態(非isolated組件由watch呼叫updateValue)
                window.insts.t1.ev.updateValue(true, 'test')
            })
            await touch(page, 'pointerup') //隱藏計時於2200到期
            await page.evaluate(() => window.destroyT('t1')) //銷毀時發出一次input(false)
            await page.clock.runFor(3000)
            assert.strictEqual(await page.evaluate(() => window.cnt('t1', 'input', false)), 1, '只有銷毀時之一次, 舊計時已清除')
        })

        it('不啟用長按之情境: 滑鼠按住不啟動長按, 彈窗模式與不可編輯時亦不啟動', async function() {
            let { page } = await openT([{ id: 't1', touchLongPress: true }, { id: 'p1', mode: 'popup', touchLongPress: true, top: 120 }, { id: 'e1', editable: false, touchLongPress: true, top: 180 }], true)
            await fire(page, T, 'pointerdown', { pointerType: 'mouse' })
            await fire(page, '#p1-trigger', 'pointerdown', { pointerType: 'touch' })
            await fire(page, '#e1-trigger', 'pointerdown', { pointerType: 'touch' })
            await page.clock.runFor(3000)
            assert.strictEqual(await shown(page, 't1'), false, '滑鼠不啟動')
            assert.strictEqual(await shown(page, 'p1'), false, '彈窗模式不啟動')
            assert.strictEqual(await shown(page, 'e1'), false, '不可編輯不啟動')
            assert.strictEqual(await page.evaluate(() => window.insts.p1.trigger.style.getPropertyValue('user-select')), '', '未啟動長按亦不暫停選取')
        })

        it('銷毀時清除長按與隱藏計時並還原文字選取', async function() {
            let { page } = await openT([{ touchLongPress: true }], true)
            await touch(page, 'pointerdown')
            await page.evaluate(() => {
                window.__trg = window.insts.t1.trigger
                window.destroyT('t1')
            })
            assert.strictEqual(await page.evaluate(() => window.__trg.style.getPropertyValue('user-select')), '', '銷毀時還原')
            await page.clock.runFor(3000)
            assert.strictEqual(await page.evaluate(() => window.insts.t1.vo.show), false, '長按計時已清除, 銷毀後不顯示')
        })

    })

    describe('鍵盤開啟彈窗: 觸發區本身取得焦點時按Enter或空白鍵', function() {

        let key = (page, k, init = {}) => fire(page, T, 'keydown', { key: k, ...init })

        it('Enter開啟彈窗且不阻止預設行為', async function() {
            let { page } = await openT([{ mode: 'popup' }])
            let r = await key(page, 'Enter')
            assert.strictEqual(await shown(page), true)
            assert.strictEqual(r.defaultPrevented, false)
        })

        it('空白鍵(含舊式Spacebar)開啟彈窗並阻止預設行為(避免捲動頁面)', async function() {
            for (let k of [' ', 'Spacebar']) {
                let { page } = await openT([{ mode: 'popup' }])
                let r = await key(page, k)
                assert.strictEqual(await shown(page), true, `${JSON.stringify(k)}開啟`)
                assert.strictEqual(r.defaultPrevented, true, `${JSON.stringify(k)}阻止預設`)
                await page.close()
            }
        })

        it('其他按鍵與帶alt、ctrl、meta修飾或輸入法組字中之按鍵不開啟', async function() {
            let { page } = await openT([{ mode: 'popup' }])
            await key(page, 'a')
            await key(page, 'ArrowDown')
            await key(page, 'Enter', { altKey: true })
            await key(page, 'Enter', { ctrlKey: true })
            await key(page, ' ', { metaKey: true })
            await key(page, 'Enter', { isComposing: true })
            assert.strictEqual(await shown(page), false)
        })

        it('提示窗模式與不可編輯時按Enter不開啟', async function() {
            let { page } = await openT([{ id: 't1' }, { id: 'e1', mode: 'popup', editable: false, top: 120 }])
            await key(page, 'Enter')
            await fire(page, '#e1-trigger', 'keydown', { key: 'Enter' })
            assert.strictEqual(await shown(page, 't1'), false)
            assert.strictEqual(await shown(page, 'e1'), false)
        })

        it('事件來自觸發區內其他元素(target不是觸發區本身)時不處理, 由其click冒泡開啟', async function() {
            let { page } = await openT([{ mode: 'popup', inner: 'button' }])
            let r = await fire(page, '#t1-b1', 'keydown', { key: ' ' })
            assert.strictEqual(await shown(page), false)
            assert.strictEqual(r.defaultPrevented, false, '不對內部元素之空白鍵阻止預設')
        })

        it('真鍵盤: 內部按鈕按Enter與空白鍵各開啟一次(click冒泡, 不重複開啟)', async function() {
            let { page } = await openT([{ mode: 'popup', inner: 'button' }])
            await page.locator('#t1-b1').focus()
            await page.keyboard.press('Enter')
            assert.strictEqual(await shown(page), true)
            assert.strictEqual(await page.evaluate(() => window.cnt('t1', 'input', true)), 1, 'Enter只開啟一次')
            await page.evaluate(() => window.insts.t1.ev.evHide('popup', 'test'))
            await page.locator('#t1-b2').focus()
            await page.keyboard.press('Space')
            assert.strictEqual(await shown(page), true)
            assert.strictEqual(await page.evaluate(() => window.cnt('t1', 'input', true)), 2, '空白鍵只再開啟一次')
        })

        it('真鍵盤: Tab聚焦觸發區後按Enter與空白鍵各開啟一次, 空白鍵不捲動頁面', async function() {
            let { page } = await openT([{ mode: 'popup' }])
            await page.evaluate(() => {
                document.body.style.height = '3000px'
            })
            await page.locator('#before').focus()
            await page.keyboard.press('Tab')
            assert.strictEqual(await page.evaluate(() => document.activeElement.id), 't1-trigger')
            await page.keyboard.press('Enter')
            assert.strictEqual(await shown(page), true)
            assert.strictEqual(await page.evaluate(() => window.cnt('t1', 'input', true)), 1)
            await page.evaluate(() => window.insts.t1.ev.evHide('popup', 'test'))
            await page.keyboard.press('Space')
            assert.strictEqual(await shown(page), true)
            assert.strictEqual(await page.evaluate(() => window.cnt('t1', 'input', true)), 2)
            assert.strictEqual(await page.evaluate(() => window.scrollY), 0, '空白鍵預設為捲動頁面, 已阻止')
        })

    })

    describe('鍵盤焦點: 提示窗於聚焦(:focus-visible)顯示, 焦點離開隱藏', function() {

        it('真鍵盤Tab進入觸發區顯示, Tab離開隱藏', async function() {
            let { page } = await openT([{}])
            await page.locator('#before').focus()
            await page.keyboard.press('Tab')
            assert.strictEqual(await page.evaluate(() => document.activeElement.id), 't1-trigger')
            assert.strictEqual(await shown(page), true, '鍵盤聚焦顯示')
            await page.keyboard.press('Tab')
            assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'after')
            assert.strictEqual(await shown(page), false, '焦點離開隱藏')
        })

        it('焦點於觸發區內元素間移動時維持顯示, 離開觸發區才隱藏', async function() {
            let { page } = await openT([{ inner: 'button' }])
            await page.locator('#before').focus()
            await page.keyboard.press('Tab') //觸發區本身
            await page.keyboard.press('Tab') //b1
            await page.keyboard.press('Tab') //b2
            assert.strictEqual(await page.evaluate(() => document.activeElement.id), 't1-b2')
            assert.strictEqual(await shown(page), true, '於觸發區內移動維持顯示')
            await page.keyboard.press('Tab')
            assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'after')
            assert.strictEqual(await shown(page), false)
        })

        it('以fake event驗分支: 符合:focus-visible才顯示, 不符合或matches拋錯時不顯示', async function() {
            let { page } = await openT([{}])
            await page.evaluate(() => window.insts.t1.ev.evFocusin({ target: { matches: () => false } }))
            assert.strictEqual(await shown(page), false, '不符合:focus-visible(如滑鼠點擊取得焦點)不顯示')
            await page.evaluate(() => {
                let matches = () => {
                    throw new Error('unsupported')
                }
                window.insts.t1.ev.evFocusin({ target: { matches } })
            })
            assert.strictEqual(await shown(page), false, '不支援:focus-visible之瀏覽器不以焦點顯示, 不拋錯')
            await page.evaluate(() => window.insts.t1.ev.evFocusin({ target: { matches: (s) => s === ':focus-visible' } }))
            assert.strictEqual(await shown(page), true, '符合:focus-visible顯示')
        })

        it('以fake event驗分支: 彈窗模式不處理焦點事件', async function() {
            let { page } = await openT([{ mode: 'popup' }])
            await page.evaluate(() => window.insts.t1.ev.evFocusin({ target: { matches: () => true } }))
            assert.strictEqual(await shown(page), false)
            await page.evaluate(() => {
                window.insts.t1.ev.evShow('popup', 'test')
                window.insts.t1.ev.evFocusout({ relatedTarget: null })
            })
            assert.strictEqual(await shown(page), true, '焦點離開不關閉彈窗')
        })

        it('以fake event驗分支: focusout之relatedTarget在觸發區內時不隱藏, 不在時隱藏', async function() {
            let { page } = await openT([{ inner: 'button' }])
            await page.evaluate(() => window.insts.t1.ev.evFocusin({ target: { matches: () => true } }))
            assert.strictEqual(await shown(page), true)
            await page.evaluate(() => window.insts.t1.ev.evFocusout({ relatedTarget: document.querySelector('#t1-b1') }))
            assert.strictEqual(await shown(page), true, '焦點移至觸發區內')
            await page.evaluate(() => window.insts.t1.ev.evFocusout({ relatedTarget: document.querySelector('#after') }))
            assert.strictEqual(await shown(page), false, '焦點移至觸發區外')
        })

        it('滑鼠點擊取得焦點(非:focus-visible)不以焦點顯示: 游標移出後隨即隱藏, 不因焦點仍在而殘留', async function() {
            let { page } = await openT([{}])
            let c = await page.evaluate(() => window.center('#t1-trigger'))
            await page.mouse.move(c.x, c.y)
            assert.strictEqual(await shown(page), true, '游標移入顯示')
            await page.mouse.down()
            await page.mouse.up()
            assert.strictEqual(await page.evaluate(() => document.activeElement.id), 't1-trigger', '點擊後觸發區取得焦點')
            assert.strictEqual(await page.evaluate(() => document.querySelector('#t1-trigger').matches(':focus-visible')), false)
            await page.mouse.move(700, 500)
            assert.strictEqual(await shown(page), false, '游標移出隱藏')
        })

        it('游標與鍵盤焦點同時存在: 先離開其一仍維持顯示, 兩者皆離開才隱藏', async function() {
            let { page } = await openT([{}])
            //焦點先到, 游標進出不隱藏
            await page.locator('#before').focus()
            await page.keyboard.press('Tab')
            assert.strictEqual(await shown(page), true)
            let c = await page.evaluate(() => window.center('#t1-trigger'))
            await page.mouse.move(c.x, c.y)
            await page.mouse.move(700, 500)
            assert.strictEqual(await shown(page), true, '焦點仍在, 游標離開不隱藏')
            //游標再進入, 焦點離開不隱藏
            await page.mouse.move(c.x, c.y)
            await page.keyboard.press('Tab')
            assert.strictEqual(await shown(page), true, '游標仍在, 焦點離開不隱藏')
            await page.mouse.move(700, 500)
            assert.strictEqual(await shown(page), false, '兩者皆離開隱藏')
        })

    })

    describe('Esc鍵: 先關提示窗, 再關最上層彈窗', function() {

        let esc = async (page) => {
            await page.keyboard.press('Escape')
        }

        it('Esc關閉已顯示之提示窗, 焦點不移動; 游標仍在觸發區內時捲動不再顯示, 離開再進入才顯示', async function() {
            let { page } = await openT([{}])
            let c = await page.evaluate(() => window.center('#t1-trigger'))
            await page.mouse.move(c.x, c.y)
            assert.strictEqual(await shown(page), true)
            await esc(page)
            assert.strictEqual(await shown(page), false, 'Esc關閉提示窗')
            //游標仍在觸發區內, 捲動重判不得再顯示(WCAG 1.4.13: 可由使用者關閉且不重現)
            await page.evaluate((p) => window.fireWindow('mousemove', { clientX: p.x, clientY: p.y }), c)
            await page.evaluate(() => window.fireWindow('scroll'))
            assert.strictEqual(await shown(page), false, '游標仍在內, 捲動不再顯示')
            //離開再進入恢復
            await page.mouse.move(700, 500)
            await page.mouse.move(c.x, c.y)
            assert.strictEqual(await shown(page), true, '離開再進入恢復顯示')
        })

        it('Esc關閉鍵盤焦點所致之提示窗, 焦點仍在時不再顯示, 焦點離開後再聚焦才顯示', async function() {
            let { page } = await openT([{}])
            await page.locator('#before').focus()
            await page.keyboard.press('Tab')
            assert.strictEqual(await shown(page), true)
            await esc(page)
            assert.strictEqual(await shown(page), false)
            assert.strictEqual(await page.evaluate(() => document.activeElement.id), 't1-trigger', '焦點不移動')
            //同一焦點內再次focusin(如觸發區內移動)不再顯示
            await page.evaluate(() => window.insts.t1.ev.evFocusin({ target: { matches: () => true } }))
            assert.strictEqual(await shown(page), false, '被Esc關閉後同一焦點期間不再顯示')
            await page.keyboard.press('Tab')
            await page.keyboard.press('Shift+Tab')
            assert.strictEqual(await shown(page), true, '離開再聚焦恢復顯示')
        })

        it('Esc關閉提示窗後, 游標離開再進入(無焦點)恢復顯示, 游標進入不被先前Esc抑制殘留', async function() {
            let { page } = await openT([{}])
            let c = await page.evaluate(() => window.center('#t1-trigger'))
            //無游標與焦點時關閉提示窗(如觸控長按顯示者)不留下抑制
            await page.evaluate(() => window.insts.t1.ev.evShow('tooltip', 'test'))
            assert.strictEqual(await shown(page), true)
            await esc(page)
            assert.strictEqual(await shown(page), false)
            await page.mouse.move(c.x, c.y)
            assert.strictEqual(await shown(page), true, '無游標與焦點時之Esc不抑制其後之游標進入')
        })

        it('Esc關閉彈窗, 並以key為Esc(舊式)亦同', async function() {
            let { page } = await openT([{ mode: 'popup' }])
            await page.evaluate(() => window.insts.t1.ev.evShow('popup', 'test'))
            await page.evaluate(() => window.fire(document.body, 'keydown', { key: 'Esc' }))
            assert.strictEqual(await shown(page), false)
        })

        it('提示窗與彈窗同時顯示時, 第一次Esc只關提示窗, 第二次才關彈窗', async function() {
            let { page } = await openT([{ id: 'p1', mode: 'popup', top: 60 }, { id: 't1', top: 120 }])
            await page.evaluate(() => {
                window.insts.p1.ev.evShow('popup', 'test')
                window.insts.t1.ev.evShow('tooltip', 'test')
            })
            await page.evaluate(() => {}) //等nextTick
            await esc(page)
            assert.strictEqual(await shown(page, 't1'), false, '提示窗先關')
            assert.strictEqual(await shown(page, 'p1'), true, '彈窗仍開')
            await esc(page)
            assert.strictEqual(await shown(page, 'p1'), false, '第二次關彈窗')
        })

        it('多個彈窗同時顯示時, Esc只關最上層(後開者), 再按才關其下一層', async function() {
            let { page } = await openT([{ id: 'p1', mode: 'popup', top: 60 }, { id: 'p2', mode: 'popup', top: 120 }])
            await page.evaluate(() => window.insts.p1.ev.evShow('popup', 'test'))
            await page.evaluate(() => {}) //等nextTick使p1進入已出現清單
            await page.evaluate(() => window.insts.p2.ev.evShow('popup', 'test'))
            await page.evaluate(() => {})
            await esc(page)
            assert.strictEqual(await shown(page, 'p2'), false, '最上層先關')
            assert.strictEqual(await shown(page, 'p1'), true, '下一層仍開')
            //hidePopper之removeTrigger為非同步(20ms), 假時鐘外改用真等待
            await page.waitForTimeout(100)
            await esc(page)
            assert.strictEqual(await shown(page, 'p1'), false)
        })

        it('Esc已被他處處理(defaultPrevented)或輸入法組字中時不關閉', async function() {
            let { page } = await openT([{ mode: 'popup' }])
            await page.evaluate(() => {
                window.insts.t1.ev.evShow('popup', 'test')
                document.addEventListener('keydown', (e) => {
                    if (window.__prevent) {
                        e.preventDefault()
                    }
                })
                window.__prevent = true
            })
            await esc(page)
            assert.strictEqual(await shown(page), true, 'defaultPrevented不關閉')
            await page.evaluate(() => {
                window.__prevent = false
            })
            await fire(page, 'body', 'keydown', { key: 'Escape', isComposing: true })
            assert.strictEqual(await shown(page), true, '組字中不關閉')
            await esc(page)
            assert.strictEqual(await shown(page), false, '一般Esc關閉')
        })

        it('Esc不阻止事件預設行為與傳遞(其他監聽照常收到)', async function() {
            let { page } = await openT([{ mode: 'popup' }])
            await page.evaluate(() => {
                window.insts.t1.ev.evShow('popup', 'test')
                window.__seen = []
                document.addEventListener('keydown', (e) => window.__seen.push(['doc', e.key]))
                window.addEventListener('keydown', (e) => window.__seen.push(['win', e.key, e.defaultPrevented]))
            })
            await esc(page)
            assert.strictEqual(await shown(page), false)
            assert.deepStrictEqual(await page.evaluate(() => window.__seen), [['doc', 'Escape'], ['win', 'Escape', false]])
        })

        it('焦點在彈窗內容內時Esc關閉並將焦點交回觸發區', async function() {
            let { page } = await openT([{ mode: 'popup' }])
            await page.evaluate(() => window.insts.t1.ev.evShow('popup', 'test'))
            await page.locator('#t1-in').focus()
            assert.strictEqual(await page.evaluate(() => document.activeElement.id), 't1-in')
            await esc(page)
            assert.strictEqual(await shown(page), false)
            assert.strictEqual(await page.evaluate(() => document.activeElement.id), 't1-trigger', '焦點交回觸發區')
        })

        it('觸發區不可聚焦(無tabindex)時焦點交給其內第一個可聚焦元素; 焦點不在內容內時不移動焦點', async function() {
            let { page } = await openT([{ mode: 'popup', tabindex: null, inner: 'button' }])
            await page.evaluate(() => window.insts.t1.ev.evShow('popup', 'test'))
            await page.locator('#t1-in').focus()
            await esc(page)
            assert.strictEqual(await shown(page), false)
            assert.strictEqual(await page.evaluate(() => document.activeElement.id), 't1-b1')
            //焦點不在內容內: 關閉不移動焦點
            await page.evaluate(() => window.insts.t1.ev.evShow('popup', 'test'))
            await page.locator('#after').focus()
            await page.waitForTimeout(100)
            await esc(page)
            assert.strictEqual(await shown(page), false)
            assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'after', '焦點原不在內容內, 不被拉回')
        })

        it('未顯示時Esc不處理; 銷毀後不再回應Esc與指標事件', async function() {
            let { page } = await openT([{ mode: 'popup' }])
            await esc(page)
            assert.strictEqual(await shown(page), false)
            await page.evaluate(() => {
                window.insts.t1.ev.evShow('popup', 'test')
                window.__vo = window.insts.t1.vo
                window.destroyT('t1')
            })
            //destroy內triggerEvent(false)已關閉; 再開後Esc須無反應(監聽已移除)
            await page.evaluate(() => {
                window.__vo.show = true
            })
            await esc(page)
            assert.strictEqual(await page.evaluate(() => window.__vo.show), true, '銷毀後Esc不再處理')
        })

        it('銷毀之實例自Esc登錄移除: 其餘實例仍回應Esc, 銷毀者不再被關閉(非isolated, 顯示狀態仍為真)', async function() {
            let { page } = await openT([{ id: 't1', isolated: false }, { id: 't2', isolated: false, top: 120 }])
            await page.evaluate(() => {
                window.insts.t1.vo.show = true
                window.insts.t2.vo.show = true
                window.destroyT('t1') //登錄順序t1、t2, 銷毀時發出一次input(false)
            })
            await page.evaluate(() => {}) //等nextTick
            await esc(page)
            await page.evaluate(() => {})
            assert.strictEqual(await page.evaluate(() => window.cnt('t2', 'input', false)), 1, '其餘實例之提示窗被Esc關閉')
            assert.strictEqual(await page.evaluate(() => window.cnt('t1', 'input', false)), 1, '已銷毀者只有銷毀時之一次, 不再回應Esc')
        })

        it('Esc關閉彈窗交回焦點時不捲動頁面(觸發區本身可聚焦, preventScroll)', async function() {
            let { page } = await openT([{ mode: 'popup', top: 1500 }])
            await page.evaluate(() => window.insts.t1.ev.evShow('popup', 'test'))
            await page.evaluate(() => document.querySelector('#t1-in').focus({ preventScroll: true }))
            await page.evaluate(() => window.scrollTo(0, 0))
            assert.strictEqual(await page.evaluate(() => window.scrollY), 0)
            await esc(page)
            assert.strictEqual(await shown(page), false)
            assert.strictEqual(await page.evaluate(() => document.activeElement.id), 't1-trigger', '焦點交回觸發區')
            assert.strictEqual(await page.evaluate(() => window.scrollY), 0, '交回焦點不捲動頁面')
        })

        it('Esc關閉彈窗交回焦點時不捲動頁面(觸發區本身不可聚焦, 焦點交給其內第一個可聚焦元素, preventScroll)', async function() {
            let { page } = await openT([{ mode: 'popup', top: 1500, tabindex: null, inner: 'button' }])
            await page.evaluate(() => window.insts.t1.ev.evShow('popup', 'test'))
            await page.evaluate(() => document.querySelector('#t1-in').focus({ preventScroll: true }))
            await page.evaluate(() => window.scrollTo(0, 0))
            assert.strictEqual(await page.evaluate(() => window.scrollY), 0)
            await esc(page)
            assert.strictEqual(await shown(page), false)
            assert.strictEqual(await page.evaluate(() => document.activeElement.id), 't1-b1', '焦點交給觸發區內第一個可聚焦元素')
            assert.strictEqual(await page.evaluate(() => window.scrollY), 0, '交回焦點不捲動頁面')
        })

    })

    describe('evEditableOff: editable由true轉false時收回顯示中之提示窗或彈窗(元件於watch editable時呼叫)', function() {

        //規格(第2輪): updateValue、triggerEvent與evHide於不可編輯時皆直接跳出, 顯示中者不會自行收回, 故轉false時由evEditableOff收回:
        //  顯示狀態改回false(發出hide)並發出input(false)(非isolated之外部值才能同步), 清除觸控長按狀態與鍵盤焦點狀態; editable仍為true時不處理; 轉true時不自動顯示

        //off, 設定實例之editable並呼叫evEditableOff(call為false時只改editable)
        let off = async (page, b, call = true, id = 't1') => {
            await page.evaluate(([i, v, c]) => {
                let o = window.insts[i]
                o.vo.editable = v
                if (c) {
                    o.ev.evEditableOff('test')
                }
            }, [id, b, call])
        }
        let cnt = async (page, name, val, id = 't1') => {
            return await page.evaluate(([i, n, v]) => window.cnt(i, n, v), [id, name, val])
        }
        let flush = async (page) => {
            await page.evaluate(() => {})
        }

        for (let mode of ['tooltip', 'popup']) {
            for (let isolated of [true, false]) {

                it(`${mode}(isolated為${isolated}): 顯示中轉false即收回, 顯示狀態為false, 各發出一次input(false)與hide`, async function() {
                    let { page } = await openT([{ mode, isolated }])
                    await page.evaluate(([m, iso]) => {
                        window.insts.t1.ev.evShow(m, 'test')
                        if (!iso) {
                            //非isolated: 顯示狀態由外部值寫回(同v-model), 此處模擬父層收到input(true)後寫回
                            window.insts.t1.vo.show = true
                            window.insts.t1.ev.displayPopper('test')
                        }
                    }, [mode, isolated])
                    await flush(page)
                    assert.strictEqual(await shown(page), true)
                    assert.strictEqual(await cnt(page, 'input', true), 1)
                    assert.strictEqual(await cnt(page, 'show'), 1)
                    assert.strictEqual(await cnt(page, 'hide'), 0)
                    await off(page, false)
                    await flush(page)
                    assert.strictEqual(await shown(page), false, '收回')
                    assert.strictEqual(await cnt(page, 'input', false), 1, '發出input(false)供外部值同步')
                    assert.strictEqual(await cnt(page, 'hide'), 1, '浮層隱藏發出hide')
                    assert.strictEqual(await page.evaluate(() => window.insts.t1.ev.getState()), 'hidden', '浮層狀態為hidden')
                })

            }
        }

        it('未顯示時轉false: 不發出任何input與hide, 顯示狀態維持false', async function() {
            let { page } = await openT([{}])
            await off(page, false)
            await flush(page)
            assert.strictEqual(await shown(page), false)
            assert.strictEqual(await cnt(page, 'input'), 0)
            assert.strictEqual(await cnt(page, 'hide'), 0)
        })

        it('editable仍為true時呼叫: 不處理, 顯示中者維持顯示', async function() {
            let { page } = await openT([{}])
            await page.evaluate(() => window.insts.t1.ev.evShow('tooltip', 'test'))
            await flush(page)
            assert.strictEqual(await shown(page), true)
            await off(page, true)
            await flush(page)
            assert.strictEqual(await shown(page), true, 'editable為true不收回')
            assert.strictEqual(await cnt(page, 'hide'), 0)
        })

        it('重複呼叫只收回一次, 轉回true不自動顯示', async function() {
            let { page } = await openT([{}])
            await page.evaluate(() => window.insts.t1.ev.evShow('tooltip', 'test'))
            await flush(page)
            await off(page, false)
            await off(page, false)
            await flush(page)
            assert.strictEqual(await cnt(page, 'input', false), 1)
            assert.strictEqual(await cnt(page, 'hide'), 1)
            await off(page, true, false)
            await flush(page)
            assert.strictEqual(await shown(page), false, '轉true不自動顯示')
        })

        it('回傳物件之input事件(ev.on)與vo.$emit同發: 收回時收到一次false(下游以ev.on接收者亦能同步外部值)', async function() {
            let { page } = await openT([{}])
            await page.evaluate(() => {
                window.__evInputs = []
                window.insts.t1.ev.on('input', (v) => window.__evInputs.push(v))
                window.insts.t1.ev.evShow('tooltip', 'test')
            })
            await flush(page)
            await off(page, false)
            await flush(page)
            assert.deepStrictEqual(await page.evaluate(() => window.__evInputs), [true, false], '先顯示發出true, 收回發出一次false')
            assert.strictEqual(await cnt(page, 'input', false), 1, 'vo.$emit同樣一次')
        })

        it('鍵盤焦點狀態一併清除: 收回後轉回true, 游標移入顯示、移出隱藏(不被殘留之鍵盤焦點狀態擋住)', async function() {
            let { page } = await openT([{}])
            await page.locator('#before').focus()
            await page.keyboard.press('Tab')
            assert.strictEqual(await shown(page), true, '鍵盤聚焦顯示')
            //tabindex被移除後focusout於其後一幀才送出(Chromium實測)或不送出(他引擎未驗): 此處焦點仍留在觸發區且不派發focusout, 驗送出前之空窗與不送出時皆不殘留狀態
            await off(page, false)
            await flush(page)
            assert.strictEqual(await shown(page), false)
            await off(page, true, false)
            let c = await page.evaluate(() => window.center('#t1-trigger'))
            await page.mouse.move(700, 500)
            await page.mouse.move(c.x, c.y)
            assert.strictEqual(await shown(page), true, '游標移入顯示')
            await page.mouse.move(700, 500)
            assert.strictEqual(await shown(page), false, '游標移出隱藏(鍵盤焦點狀態已清除)')
        })

        it('Esc之抑制一併清除: 鍵盤焦點被Esc關閉後收回, 轉回true再聚焦即顯示', async function() {
            let { page } = await openT([{}])
            await page.locator('#before').focus()
            await page.keyboard.press('Tab')
            await page.keyboard.press('Escape')
            assert.strictEqual(await shown(page), false, 'Esc關閉')
            await off(page, false)
            await off(page, true, false)
            await page.evaluate(() => window.insts.t1.ev.evFocusin({ target: { matches: () => true } }))
            assert.strictEqual(await shown(page), true, '下一次聚焦不被舊之Esc抑制擋住')
        })

        it('Esc之抑制於游標仍在觸發區內時保留(同evFocusout之收尾): 收回並轉回true後聚焦不顯示', async function() {
            let { page } = await openT([{}])
            let c = await page.evaluate(() => window.center('#t1-trigger'))
            await page.mouse.move(c.x, c.y)
            assert.strictEqual(await shown(page), true)
            await page.keyboard.press('Escape')
            assert.strictEqual(await shown(page), false, 'Esc關閉')
            await off(page, false)
            await off(page, true, false)
            await page.evaluate(() => window.insts.t1.ev.evFocusin({ target: { matches: () => true } }))
            assert.strictEqual(await shown(page), false, '游標仍在內, 抑制保留')
        })

        it('觸控長按狀態一併清除: 按住期間轉false, 長按計時被取消並還原文字選取, 轉回true後計時到期不顯示', async function() {
            let { page } = await openT([{ touchLongPress: true, userSelect: 'text' }], true)
            let sel = () => page.evaluate(() => window.insts.t1.trigger.style.getPropertyValue('user-select'))
            await fire(page, T, 'pointerdown', { pointerType: 'touch' })
            assert.strictEqual(await sel(), 'none', '按住暫停文字選取')
            await off(page, false)
            assert.strictEqual(await sel(), 'text', '轉false即還原文字選取')
            await off(page, true, false)
            await page.clock.runFor(2000)
            assert.strictEqual(await shown(page), false, '長按計時已取消')
        })

    })

})
