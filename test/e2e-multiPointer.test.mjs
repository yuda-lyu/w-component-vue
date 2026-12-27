import path from 'path'
import assert from 'assert/strict'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-multiPointer: 拖曳之放開與多指標
//  WPickSurface: 放開處與最後一次pick之處不同者, 以放開處定值(規則帳本二十四: R-PICK-*)
//  WPopup(buildPopper): 「按下於內容區內」依指標分別記錄, 拖曳途中另有手指或滑鼠點一下者不收合, 一次按下只要求關閉一次(規則帳本十三: R-OUT-3)
//  WSlider: 以放開處定值; 各可拖曳元件於拖曳途中轉為不可編輯者, 不再改值而照常收尾(R-PICK-EDITABLE)
//  事件皆由瀏覽器產生(CDP): 滑鼠與觸控筆以Input.dispatchMouseEvent送出(放開可不經移動而落在他處), 觸控以Input.dispatchTouchEvent送出
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(改動前副本、變異副本)


let NAME = 'e2e-multiPointer'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null


describe(NAME, function() {
    this.timeout(60000)

    let bundle = null
    let browser = null
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-multiPointer.mjs', { srcDir: SRC })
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
    let cdp = null
    beforeEach(async function() {
        let r = await openPage(browser, bundle, { viewport: { width: 700, height: 500 }, hasTouch: true })
        ctx = r.ctx
        page = r.page
        logs = r.logs
        cdp = await ctx.newCDPSession(page)
    })
    afterEach(async function() {
        let errs = page ? await page.evaluate(() => window.renderErrors) : []
        let l = logs
        logs = null
        if (ctx) {
            await ctx.close()
            ctx = null
            page = null
        }
        assert.deepEqual(errs, [])
        if (l) {
            assert.deepEqual([l.pageerror, l.error, l.warn], [[], [], []])
        }
    })

    //settle, 等Vue繪製與隱藏流程(nextTick)執行完
    let settle = () => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))

    //mouse, 以滑鼠或觸控筆送出一個事件
    let mouse = async (type, x, y, pointerType = 'mouse') => {
        let name = { down: 'mousePressed', move: 'mouseMoved', up: 'mouseReleased' }[type]
        await cdp.send('Input.dispatchMouseEvent', { type: name, x, y, button: 'left', buttons: type === 'up' ? 0 : 1, clickCount: type === 'move' ? 0 : 1, pointerType })
        await settle()
    }

    let touch = async (type, ...touchPoints) => {
        await cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
        await settle()
    }

    //tap, 手指點一下
    let tap = async (x, y) => {
        await touch('touchStart', { x, y })
        await touch('touchEnd')
    }

    let log = () => page.evaluate(() => window.log.splice(0))

    //waitGrip, 等把手(滑鈕、分隔條)之中心到達指定之x且連續3幀不動: 掛載後尺寸為非同步量得, 抽屜另有過場
    let waitGrip = (x) => page.evaluate((cx) => new Promise((resolve, reject) => {
        let t = Date.now()
        let n = 0
        let core = () => {
            let b = [...document.querySelectorAll('#drag *')].some((e) => {
                let q = e.getBoundingClientRect()
                return q.width >= 8 && q.width <= 20 && q.height > 0 && Math.abs((q.left + q.right) / 2 - cx) < 0.01
            })
            n = b ? n + 1 : 0
            if (n >= 3) {
                resolve()
                return
            }
            if (Date.now() - t > 10000) {
                reject(new Error(`grip is not at ${cx}`))
                return
            }
            requestAnimationFrame(core)
        }
        core()
    }), x)


    describe('WPickSurface: 以放開處定值', function() {

        //感應面左上角於(50,50), 寬200、高100; 範圍0~199與0~99
        let mount = (props = {}, adopt = true) => page.evaluate(([p, a]) => window.mountPick(p, a), [{ width: 200, height: 100, ...props }, adopt])

        let picks = (rs) => rs.filter(([name]) => name === 'pick').map(([, m]) => [m.left, m.top, m.pointerType])

        for (let pointerType of ['mouse', 'pen']) {

            it(`${pointerType}: 最後之移動未送達而於他處放開, 先以放開處發pick再發pick-end; 超出者夾於範圍內`, async function() {
                await mount({ axis: 'xy' })
                await mouse('down', 60, 70, pointerType)
                await mouse('move', 90, 80, pointerType)
                await mouse('up', 150, 120, pointerType)
                let rs = await log()
                assert.deepEqual(picks(rs), [[10, 20, pointerType], [40, 30, pointerType], [100, 70, pointerType]])
                assert.deepEqual(rs.slice(-4).map(([name]) => name), ['pick', 'update:locLeft', 'update:locTop', 'pick-end'])
                assert.deepEqual(rs.filter(([name]) => name === 'pick-end'), [['pick-end', 0]], 'pick-end只一次且不帶參數')
                assert.deepEqual(rs[rs.length - 4][1], { left: 100, top: 70, ratioLeft: 100 / 199, ratioTop: 70 / 99, pointerType })

                await mouse('down', 60, 70, pointerType)
                await mouse('up', 600, 400, pointerType)
                assert.deepEqual(picks(await log()), [[10, 20, pointerType], [199, 99, pointerType]])
            })

        }

        it('原地放開不多發pick; 一維時只縱向不同者亦不多發', async function() {
            await mount()
            await mouse('down', 60, 70)
            await mouse('up', 60, 70)
            assert.deepEqual((await log()).map(([name]) => name), ['pick', 'update:locLeft', 'pick-end'])
            await mouse('down', 60, 70)
            await mouse('up', 60, 95)
            assert.deepEqual((await log()).map(([name]) => name), ['pick', 'update:locLeft', 'pick-end'])
            //對照: 一維之橫向不同者補發
            await mouse('down', 60, 70)
            await mouse('up', 80, 95)
            assert.deepEqual(picks(await log()), [[10, 0, 'mouse'], [30, 0, 'mouse']])
        })

        it('放開處與最後移動處差不到1px(移動事件之座標帶小數)不多發pick', async function() {
            await mount({ axis: 'xy' })
            await page.evaluate(() => {
                let ele = document.querySelector('#pick').firstElementChild
                let fire = (type, x, y, buttons) => ele.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons, clientX: x, clientY: y }))
                fire('pointerdown', 60, 70, 1)
                fire('pointermove', 90.75, 80.75, 1)
                fire('pointerup', 90, 80, 0)
            })
            assert.deepEqual(picks(await log()), [[10, 20, 'mouse'], [40.75, 30.75, 'mouse']])
            await page.evaluate(() => {
                let ele = document.querySelector('#pick').firstElementChild
                let fire = (type, x, y, buttons) => ele.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons, clientX: x, clientY: y }))
                fire('pointerdown', 60, 70, 1)
                fire('pointerup', 60, 71, 0)
                fire('pointerdown', 60, 70, 1)
                fire('pointerup', 61, 70, 0)
            })
            assert.deepEqual(picks(await log()), [[10, 20, 'mouse'], [10, 21, 'mouse'], [10, 20, 'mouse'], [11, 20, 'mouse']], '對照: 縱向或橫向恰差1px者補發')
        })

        it('按下後版面因pick而移動, 原地放開不改值', async function() {
            await mount({ axis: 'xy' })
            await mouse('down', 60, 70)
            await page.evaluate(() => {
                window.vm.shift = 10
            })
            await settle()
            await mouse('up', 60, 70)
            assert.deepEqual(picks(await log()), [[10, 20, 'mouse']])
        })

        it('父層不採用所回報之位置者, 原地放開亦不多發', async function() {
            await mount({ axis: 'xy' }, false)
            await mouse('down', 60, 70)
            await mouse('move', 90, 80)
            await mouse('up', 90, 80)
            assert.deepEqual(picks(await log()), [[10, 20, 'mouse'], [40, 30, 'mouse']])
        })

        it('手勢被系統取消: 只發pick-end, 不以取消事件之座標定值', async function() {
            await mount({ axis: 'xy' })
            await touch('touchStart', { x: 60, y: 70 })
            await touch('touchMove', { x: 90, y: 80 })
            await touch('touchCancel')
            let rs = await log()
            assert.deepEqual(picks(rs), [[10, 20, 'touch'], [40, 30, 'touch']])
            assert.deepEqual(rs.at(-1), ['pick-end', 0])
        })

        it('取消事件帶有他處之座標者亦不定值; 於視窗外放開而回到視窗內才得知者, 維持最後一次pick之處', async function() {
            await mount({ axis: 'xy' })
            let fires = (list) => page.evaluate((q) => {
                let ele = document.querySelector('#pick').firstElementChild
                q.forEach(([type, x, y, buttons]) => ele.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: type === 'pointerdown' ? 0 : -1, buttons, clientX: x, clientY: y })))
            }, list)
            await fires([['pointerdown', 60, 70, 1], ['pointermove', 90, 80, 1], ['pointercancel', 150, 120, 0]])
            let rs = await log()
            assert.deepEqual(picks(rs), [[10, 20, 'mouse'], [40, 30, 'mouse']])
            assert.deepEqual(rs.at(-1), ['pick-end', 0])
            await fires([['pointerdown', 60, 70, 1], ['pointermove', 90, 80, 1], ['pointermove', 150, 120, 0]])
            rs = await log()
            assert.deepEqual(picks(rs), [[10, 20, 'mouse'], [40, 30, 'mouse']])
            assert.deepEqual(rs.at(-1), ['pick-end', 0])
        })

    })


    describe('WSlider: 以放開處定值', function() {

        //#drag左緣於50, 寬220而滑鈕20: 值v之位置為x=60+2v
        let at = (v) => 60 + 2 * v
        let mount = async () => {
            await page.evaluate(() => window.mountDrag('WSlider', { value: 50 }))
            await waitGrip(at(50))
        }
        let Y = 60
        let vals = (rs) => rs.map(([, v]) => v)

        for (let pointerType of ['mouse', 'pen']) {
            it(`${pointerType}: 最後之移動未送達而於他處放開, 以放開處之值為準; 超出者夾於範圍內`, async function() {
                await mount()
                await mouse('down', at(20), Y, pointerType)
                await mouse('move', at(40), Y, pointerType)
                await mouse('up', at(70), Y, pointerType)
                assert.deepEqual(vals(await log()), [20, 40, 70])
                await mouse('down', at(20), Y, pointerType)
                await mouse('up', 600, Y, pointerType)
                assert.deepEqual(vals(await log()), [20, 100])
            })

            it(`${pointerType}: 按於把手者按下不改值, 原地放開不改值, 移開後放開以放開處為準`, async function() {
                await mount()
                await mouse('down', at(50) + 5, Y, pointerType)
                await mouse('up', at(50) + 5, Y, pointerType)
                assert.deepEqual(await log(), [])
                await mouse('down', at(50), Y, pointerType)
                await mouse('up', at(80), Y, pointerType)
                assert.deepEqual(vals(await log()), [80])
            })
        }

        it('觸控: 放開處即最後移動處, 不多發', async function() {
            await mount()
            await touch('touchStart', { x: at(20), y: Y })
            await touch('touchMove', { x: at(40), y: Y })
            await touch('touchEnd')
            assert.deepEqual(vals(await log()), [20, 40])
        })

        it('手勢被取消, 或於視窗外放開而回到視窗內才得知者: 不以該事件之座標定值', async function() {
            await mount()
            let fires = (list) => page.evaluate((q) => {
                let ele = document.querySelector('#drag').firstElementChild.firstElementChild
                q.forEach(([type, x, buttons]) => ele.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: type === 'pointerdown' ? 0 : -1, buttons, clientX: x, clientY: 60 })))
            }, list)
            await fires([['pointerdown', at(20), 1], ['pointermove', at(40), 1], ['pointercancel', at(80), 0]])
            assert.deepEqual(vals(await log()), [20, 40])
            await fires([['pointerdown', at(20), 1], ['pointermove', at(40), 1], ['pointermove', at(80), 0]])
            assert.deepEqual(vals(await log()), [20, 40])
        })

        it('按住把手而移動事件之座標帶小數, 原處放開不改值', async function() {
            await mount()
            await page.evaluate(([x]) => {
                let ele = document.querySelector('#drag').firstElementChild.firstElementChild
                let fire = (type, cx, buttons) => ele.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons, clientX: cx, clientY: 60 }))
                fire('pointerdown', x, 1)
                fire('pointermove', x + 0.75, 1)
                fire('pointerup', x, 0)
            }, [at(20)])
            assert.deepEqual(vals(await log()), [20, 20])
        })

    })


    describe('拖曳途中轉為不可編輯: 不再改值而照常收尾', function() {

        //[元件, 屬性, 可否拖曳之屬性, 按下處, 移動處, 其後之移動與放開處, 收尾事件, 把手中心之x]
        let CASES = [
            ['WPickSurface', { width: 200, height: 40 }, 'editable', [70, 60], [90, 60], [150, 60], 'pick-end', null],
            ['WSlider', { value: 50 }, 'editable', [100, 60], [120, 60], [200, 60], null, 160],
            ['WPanelDivideMulti', { cols: 2, draggable: true }, 'draggable', [160, 110], [130, 110], [200, 110], 'drag-end', 160],
            ['WDrawer', { value: true, dragDrawerWidth: true, drawerWidth: 100 }, 'dragDrawerWidth', [150, 110], [130, 110], [200, 110], null, 150],
        ]

        for (let [comp, props, key, p1, p2, p3, evEnd, xGrip] of CASES) {
            for (let by of ['mouse', 'touch']) {
                it(`${comp}(${by}): ${key}於拖曳途中轉為false, 其後之移動與放開不改值; 轉回true後可再拖曳`, async function() {
                    let act = {
                        mouse: { down: (p) => mouse('down', ...p), move: (p) => mouse('move', ...p), up: (p) => mouse('up', ...p) },
                        touch: { down: ([x, y]) => touch('touchStart', { x, y }), move: ([x, y]) => touch('touchMove', { x, y }), up: () => touch('touchEnd') },
                    }[by]
                    let setKey = async (v) => {
                        await page.evaluate(([k, b]) => {
                            window.vm.props = { ...window.vm.props, [k]: b }
                        }, [key, v])
                        await settle()
                    }
                    let isVal = ([name]) => name !== 'pick-end' && name !== 'drag-end'
                    await page.evaluate(([c, p]) => window.mountDrag(c, p), [comp, props])
                    await settle()
                    if (xGrip !== null) {
                        await waitGrip(xGrip)
                    }
                    await log()

                    await act.down(p1)
                    await act.move(p2)
                    let rs = await log()
                    assert.ok(rs.filter(isVal).length > 0, '前提: 可拖曳時改值')
                    let last = rs.filter(isVal).at(-1)

                    await setKey(false)
                    await act.move(p3)
                    await act.up(p3)
                    rs = await log()
                    assert.deepEqual(rs.filter(isVal), [], '轉為不可編輯後不再改值')
                    if (evEnd === 'pick-end') {
                        assert.deepEqual(rs, [['pick-end']], '照常收尾一次')
                    }

                    //不可編輯時按下拖曳無作用
                    await act.down(p2)
                    await act.move(p3)
                    await act.up(p3)
                    assert.deepEqual((await log()).filter(isVal), [])

                    //轉回可編輯: 未按下時移動不改值(前次拖曳已結束), 再拖曳則改值
                    await setKey(true)
                    if (by === 'mouse') {
                        await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p3[0], y: p3[1], button: 'none', buttons: 0 })
                        await settle()
                        assert.deepEqual((await log()).filter(isVal), [])
                    }
                    await act.down(p2)
                    await act.move(p3)
                    await act.up(p3)
                    rs = (await log()).filter(isVal)
                    assert.ok(rs.length > 0)
                    assert.notDeepEqual(rs.at(-1), last)
                })
            }
        }

    })


    describe('彈窗: 點外側關閉以同一指標判定', function() {

        let rc = null //彈窗內容之範圍

        let mount = async (props = {}, delay = null) => {
            await page.evaluate(([p, d]) => window.mountPopup(p, d), [props, delay])
            await page.locator('#trig').click()
            await page.locator('.WPopperFix[state="opened"]').waitFor({ state: 'attached', timeout: 15000 })
            rc = await page.locator('#ct').boundingBox()
            assert.deepEqual((await log()).filter(([name]) => name === 'show'), [['show', true]])
        }

        let shown = () => page.evaluate(() => window.vm.show)

        let inAt = (dx, dy) => [rc.x + dx, rc.y + dy]
        let OUT = [600, 40]
        let OUT2 = [600, 450]

        //mice, 並取出補發之滑鼠事件
        let mice = () => page.evaluate(() => window.mouseLog.splice(0))

        for (let pointerType of ['mouse', 'pen']) {
            for (let modeHide of ['click', 'mousedown']) {

                it(`${pointerType}加觸控(modeHide為${modeHide}): 自內容區拖曳途中, 手指於內容區內與外側各點一下, 其間與放開後皆不收合; 之後點外側照舊關閉`, async function() {
                    await mount({ modeHide })
                    await mouse('down', ...inAt(50, 80), pointerType)
                    await mouse('move', ...inAt(80, 90), pointerType)
                    await mice()
                    await tap(...inAt(150, 120))
                    assert.deepEqual(await mice(), ['mousedown', 'mouseup'], '前提: 瀏覽器為該次點擊補發滑鼠事件')
                    assert.equal(await shown(), true, '手指點於內容區內')
                    await tap(...OUT2)
                    assert.deepEqual(await mice(), ['mousedown', 'mouseup'], '前提: 瀏覽器為該次點擊補發滑鼠事件')
                    assert.equal(await shown(), true, '手指點於外側')
                    await mouse('move', ...OUT, pointerType)
                    await mouse('up', ...OUT, pointerType)
                    assert.equal(await shown(), true, '拖曳於外側放開')
                    await tap(...OUT2)
                    assert.equal(await shown(), false, '拖曳結束後手指點外側')
                    assert.deepEqual(await log(), [['show', false]])
                })

            }

            it(`${pointerType}: 自內容區按下拖至外側放開不關閉, 於外側按下並放開即關閉`, async function() {
                await mount()
                await mouse('down', ...inAt(50, 80), pointerType)
                await mouse('move', ...OUT, pointerType)
                await mouse('up', ...OUT, pointerType)
                assert.equal(await shown(), true)
                await mouse('down', ...OUT, pointerType)
                assert.equal(await shown(), true, '按下時尚不關閉')
                await mouse('up', ...OUT, pointerType)
                assert.equal(await shown(), false)
            })

            it(`${pointerType}: 自外側按下拖至內容區內放開, 途中手指點內容區: 以拖曳者按下之處判定而關閉`, async function() {
                await mount()
                await mouse('down', ...OUT, pointerType)
                await mouse('move', ...inAt(50, 80), pointerType)
                await tap(...inAt(150, 120))
                assert.equal(await shown(), true)
                await mouse('up', ...inAt(50, 80), pointerType)
                assert.equal(await shown(), false)
            })
        }

        for (let modeHide of ['click', 'mousedown']) {
            for (let pointerType of ['mouse', 'pen']) {

                it(`手指先於內容區按住拖曳, ${pointerType}後於外側點一下(modeHide為${modeHide}): 其間不收合; 手指放開後再點外側照舊關閉`, async function() {
                    await mount({ modeHide })
                    await touch('touchStart', { x: rc.x + 50, y: rc.y + 80 })
                    await touch('touchMove', { x: rc.x + 80, y: rc.y + 90 })
                    await mouse('down', ...OUT, pointerType)
                    assert.equal(await shown(), true, '按下於外側')
                    await mouse('up', ...OUT, pointerType)
                    assert.equal(await shown(), true, '放開於外側')
                    await touch('touchMove', { x: OUT2[0], y: OUT2[1] })
                    await touch('touchEnd')
                    assert.equal(await shown(), true, '手指拖至外側放開')
                    await mouse('down', ...OUT, pointerType)
                    await mouse('up', ...OUT, pointerType)
                    assert.equal(await shown(), false, '手指放開後, 點外側')
                    assert.deepEqual(await log(), [['show', false]])
                })

            }

            it(`手指之拖曳被系統取消(modeHide為${modeHide}): 不再視為按住, 其後滑鼠點外側照舊關閉`, async function() {
                await mount({ modeHide })
                await touch('touchStart', { x: rc.x + 50, y: rc.y + 80 })
                await touch('touchMove', { x: rc.x + 80, y: rc.y + 90 })
                await touch('touchCancel')
                assert.equal(await shown(), true)
                await mouse('down', ...OUT)
                await mouse('up', ...OUT)
                assert.equal(await shown(), false)
            })

            it(`父層延後回寫顯隱(modeHide為${modeHide}): 於外側按下並放開一次, 只要求關閉一次`, async function() {
                await mount({ modeHide }, 300)
                await mouse('down', ...OUT)
                assert.deepEqual(await log(), modeHide === 'click' ? [] : [['input', false]])
                await mouse('up', ...OUT)
                assert.deepEqual(await log(), modeHide === 'click' ? [['input', false]] : [])
                //父層未回寫前再點一次, 為另一次要求
                await mouse('down', ...OUT2)
                await mouse('up', ...OUT2)
                assert.deepEqual(await log(), [['input', false]])
                await page.waitForFunction(() => window.vm.show === false, null, { timeout: 5000 })
            })
        }

        it('觸控: 點內容區內不關閉, 點外側關閉, 點觸發區不由外側判定關閉', async function() {
            await mount()
            await tap(...inAt(50, 80))
            assert.equal(await shown(), true)
            let rt = await page.locator('#trig').boundingBox()
            await tap(rt.x + 10, rt.y + 10)
            let r1 = await log()
            await tap(...OUT)
            assert.equal(await shown(), false)
            assert.deepEqual([r1, await log()], [[], [['show', false]]])
        })

        it('滑鼠按下起於攔截傳遞之子元素(無記錄)並拖曳中, 手指點外側者照舊關閉', async function() {
            await mount()
            await mouse('down', ...inAt(50, 10))
            await tap(...OUT)
            assert.equal(await shown(), false)
            await mouse('up', ...inAt(50, 10))
        })

        it('拖曳被系統取消而未收到放開: 其後手指點外側照舊關閉', async function() {
            await mount()
            await mouse('down', ...inAt(50, 80))
            await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, pointerType: 'mouse' })))
            await tap(...OUT)
            assert.equal(await shown(), false)
        })

        it('於視窗外放開而未收到放開: 回到視窗內移動後, 手指點外側照舊關閉', async function() {
            await mount()
            await mouse('down', ...inAt(50, 80))
            await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, pointerType: 'mouse', buttons: 0 })))
            await tap(...OUT)
            assert.equal(await shown(), false)
        })

        it('無指標事件之合成滑鼠事件: 內容區內按下外側放開不關閉, 其後單獨之放開與外側按下放開皆關閉', async function() {
            await mount()
            let fire = (type, [x, y]) => page.evaluate(([t, a, b]) => window.dispatchEvent(new MouseEvent(t, { clientX: a, clientY: b })), [type, x, y])
            await fire('mousedown', inAt(50, 80))
            await fire('mouseup', OUT)
            await settle()
            assert.equal(await shown(), true)
            await fire('mouseup', OUT)
            await settle()
            assert.equal(await shown(), false)
            await page.locator('#trig').click()
            assert.equal(await shown(), true)
            await fire('mousedown', OUT)
            await fire('mouseup', OUT)
            await settle()
            assert.equal(await shown(), false)
        })

    })

})
