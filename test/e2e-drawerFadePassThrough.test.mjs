import assert from 'assert'
import path from 'path'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'
import * as hold from './tools/holdTransition.mjs'


//e2e-drawerFadePassThrough: WDrawer關閉過場中(state為hiding, 約300ms)半透明層與偵測層不攔截滑鼠與觸控, 下方內容區即可操作之真瀏覽器測試(Gitea #362; 規則帳本十四)
//  成因: 隱藏時半透明層(showAni1Basic)與偵測層(showAni2Detect)延至過場結束(300ms)才移除, 其間兩層仍蓋在內容區之上並接收指標事件; 淡出中再點一次偵測層又重新計時並重發input(false)(浮動時)
//  修正: hiding時兩層pointer-events:none(浮動與非浮動皆然), 抽屜本體另設pointer-events:auto(滑出中仍可點); 其餘狀態不設; 已要求關閉者ckToggle即返回; 開啟時清除按下之記錄
//  測試頁沿用test/tools/e2e-entry-drawerOverlap.mjs, 以真src打包; 以根節點state屬性為同步點, 並記錄事件發生當下之state
//  過場中之操作: 於state變為hiding(或opening)之同一時點停住過場與計時(test/tools/holdTransition.mjs), 以真滑鼠與觸控操作後放行, 機器忙碌時亦不會錯過300ms之過場
//  驗證不受負載影響: 環境變數W_BUSY_MS=400使頁面主執行緒每50ms阻塞400ms
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(修前副本、變異副本), 預設工作區之src, 不改動工作區


let NAME = 'e2e-drawerFadePassThrough'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null
//等終態出現之上限(ms), 只影響失敗多久才報
let WAIT_MS = Number(process.env.W_WAIT_MS) > 0 ? Number(process.env.W_WAIT_MS) : 15000
//關閉過場結束、落定之後之觀察窗(ms)
let SETTLE_MS = 900
//遮罩上之點(視窗1000寬): 抽屜自左側滑出(寬200)者取右側, 自右側滑出者取左側; 遮罩之下即內容區(#contentProbe)
let MASK = [900, 300]
let MASK_FROM_RIGHT = [100, 300]
//自左側滑出之抽屜內之點(滑出時抽屜向左移, 越靠左之點被抽屜蓋住越久)
let IN_DRAWER = [20, 300]
//非浮動時原抽屜寬(200)內之點: 關閉過場中內容區展開至此而兩層尚未移除
let EXPAND = [150, 300]
let EXPAND_FROM_RIGHT = [850, 300]


describe(NAME, function() {
    this.timeout(180000)

    let bundle = ''
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-drawerOverlap.mjs', { srcDir: SRC })
    })
    after(function() {
        removeBundle(NAME)
    })

    let browser = null
    beforeEach(async function() {
        this.timeout(600000) //首次啟動時可能下載瀏覽器
        browser = await launchBrowser()
    })
    afterEach(async function() {
        if (browser) {
            await browser.close()
        }
        browser = null
    })

    //checkLogs, 頁面不得有未捕捉例外、console錯誤與警告
    let curLogs = null
    let checkLogs = () => {
        assert.deepStrictEqual(curLogs.pageerror, [])
        assert.deepStrictEqual(curLogs.error, [])
        assert.deepStrictEqual(curLogs.warn, [])
    }

    //mount, 開頁並掛載抽屜(cfg傳給mountCase), 等落定為waitFor; 另於window之捕獲階段記錄指標事件(window.evs: 類型、落在內容區或抽屜、當下之state)
    let mount = async (cfg = {}, waitFor = 'opened', opt = {}) => {
        let { page, logs } = await openPage(browser, bundle, { viewport: { width: 1000, height: 700 }, ...opt })
        curLogs = logs
        await hold.install(page)
        await page.evaluate(() => window.startRec())
        await page.evaluate((c) => window.mountCase(c), { initValue: true, afloat: true, rich: true, ...cfg })
        await waitState(page, waitFor)
        await page.waitForFunction(() => window.isMounted(), null, { timeout: WAIT_MS, polling: 'raf' }) //掛載階段之開關不過場, 須待其結束才操作
        await page.evaluate(() => {
            window.evs = []
            let st = () => document.querySelector('#host [state]').getAttribute('state')
            for (let ty of ['pointerdown', 'pointermove', 'pointerup', 'click']) {
                window.addEventListener(ty, (ev) => {
                    let t = ev.target
                    window.evs.push({
                        type: ty,
                        inContent: !!(t.closest && t.closest('#contentProbe')),
                        inDrawer: !!(t.closest && t.closest('#drawerProbe')),
                        state: st(),
                    })
                }, true)
            }
        })
        return page
    }

    //waitState, 等根節點state變為s(每幀檢查)
    let waitState = async (page, s) => {
        await page.waitForFunction((x) => window.getRec()[window.getRec().length - 1] === x, s, { timeout: WAIT_MS, polling: 'raf' })
    }

    //waitContentEdge, 等內容區之靠抽屜側邊緣距元件該側為w(非浮動時即抽屜佔版寬)
    let waitContentEdge = async (page, mode, w) => {
        await page.waitForFunction(([m, v]) => {
            let root = document.querySelector('#host [state]').getBoundingClientRect()
            let r = document.getElementById('contentProbe').getBoundingClientRect()
            return Math.round(m === 'from-right' ? root.right - r.right : r.left - root.left) === v
        }, [mode, w], { timeout: WAIT_MS })
    }

    //setValue, 父層改v-model
    let setValue = async (page, v) => {
        await page.evaluate((x) => {
            window.vm.drawer = x
        }, v)
    }

    let clearEvs = async (page) => {
        await page.evaluate(() => {
            window.evs = []
        })
    }
    let getEvs = async (page, type) => await page.evaluate((t) => window.evs.filter((e) => e.type === t), type)
    let inputsOf = async (page) => await page.evaluate(() => window.inputs.slice())

    //holdDuring, 執行fun(引發開關之操作)並停在state剛變為s之過場途中, 清空事件記錄; progress為過場停住處(0~1)
    let holdDuring = async (page, s, fun, progress) => {
        await hold.arm(page, '#host [state]', s, progress)
        await fun()
        await hold.waitHeld(page, WAIT_MS)
        await clearEvs(page)
    }

    //closeByMask, 點遮罩關閉並停在hiding途中
    let closeByMask = async (page, pt = MASK, progress) => {
        await holdDuring(page, 'hiding', () => page.mouse.click(pt[0], pt[1]), progress)
    }

    //scriptClick, 由程式對偵測層派發n次click(同一工作內連續派發, 不經pointerdown; 座標在遮罩上)
    let scriptClick = async (page, n = 1) => {
        await page.evaluate(([x, y, num]) => {
            let layer = document.querySelector('#host [state] > div').lastElementChild
            for (let i = 0; i < num; i++) {
                layer.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x, clientY: y }))
            }
        }, [...MASK, n])
    }

    //layerPointerEvents, 半透明層與偵測層之計算後pointer-events
    let layerPointerEvents = async (page) => await page.evaluate(() => Array.from(document.querySelector('#host [state] > div').children).slice(1).map((el) => getComputedStyle(el).pointerEvents))

    //assertClosedOnce, 放行過場, 落定後: state序列至hidden、只發一次input(false)
    let assertClosedOnce = async (page, inputs = [false]) => {
        await hold.release(page)
        await waitState(page, 'hidden')
        await page.waitForTimeout(SETTLE_MS)
        let r = await page.evaluate(() => ({ seq: window.getRec(), inputs: window.inputs.slice(), value: window.vm.drawer }))
        assert.deepStrictEqual(r.seq, ['opened', 'hiding', 'hidden'], `state序列=${JSON.stringify(r.seq)}`)
        assert.deepStrictEqual(r.inputs, inputs, `input=${JSON.stringify(r.inputs)}`)
        assert.strictEqual(r.value, false)
    }

    //assertDownInContent, 唯一一次pointerdown與click皆於hiding中落在內容區
    let assertDownInContent = async (page) => {
        for (let ty of ['pointerdown', 'click']) {
            let list = await getEvs(page, ty)
            assert.strictEqual(list.length, 1, `${ty}=${JSON.stringify(list)}`)
            assert.strictEqual(list[0].state, 'hiding', `${ty}應發生在關閉過場中: ${JSON.stringify(list[0])}`)
            assert.strictEqual(list[0].inContent, true, `內容區應收到${ty}: ${JSON.stringify(list[0])}`)
        }
    }

    describe('關閉過場中(hiding)遮罩不攔截: 下方內容區收得到指標事件', function() {

        it('點遮罩關閉後, 於關閉過場中點遮罩下之內容區: 內容區收到pointerdown與click, 抽屜照常關閉且只發一次input(false); 落定後兩層仍不在畫面上', async function() {
            let page = await mount()
            await closeByMask(page)
            await page.mouse.click(MASK[0], MASK[1])
            await assertDownInContent(page)
            await assertClosedOnce(page)
            await clearEvs(page)
            await page.mouse.click(MASK[0], MASK[1])
            let clicks = await getEvs(page, 'click')
            assert.ok(clicks.length === 1 && clicks[0].inContent, `落定後之click=${JSON.stringify(clicks)}`)
            checkLogs()
        })

        it('於關閉過場中在內容區按下、拖曳150px放開: 內容區收到pointerdown、pointermove與pointerup(如拖曳平移畫布)', async function() {
            let page = await mount()
            await closeByMask(page)
            await page.mouse.move(MASK[0], MASK[1])
            await page.mouse.down()
            await page.mouse.move(MASK[0] - 150, MASK[1], { steps: 6 })
            await page.mouse.up()
            let downs = await getEvs(page, 'pointerdown')
            let moves = await getEvs(page, 'pointermove')
            let ups = await getEvs(page, 'pointerup')
            assert.ok(downs.length === 1 && downs[0].inContent && downs[0].state === 'hiding', `pointerdown=${JSON.stringify(downs)}`)
            assert.ok(moves.length >= 6 && moves.every((e) => e.inContent), `pointermove=${JSON.stringify(moves)}`)
            assert.ok(ups.length === 1 && ups[0].inContent, `pointerup=${JSON.stringify(ups)}`)
            await assertClosedOnce(page)
            checkLogs()
        })

        it('觸控: 輕點遮罩關閉後, 於關閉過場中輕點內容區: 內容區收到pointerdown與click', async function() {
            let page = await mount({}, 'opened', { hasTouch: true })
            await holdDuring(page, 'hiding', () => page.touchscreen.tap(MASK[0], MASK[1]))
            await page.touchscreen.tap(MASK[0], MASK[1])
            await assertDownInContent(page)
            await assertClosedOnce(page)
            checkLogs()
        })

        it('父層把v-model改為false關閉時, 於關閉過場中點內容區: 內容區收到click(不限點遮罩關閉)', async function() {
            let page = await mount()
            await holdDuring(page, 'hiding', () => setValue(page, false))
            await page.mouse.click(MASK[0], MASK[1])
            await assertDownInContent(page)
            await assertClosedOnce(page, [])
            checkLogs()
        })

        it('自右側滑出(mode: from-right)時, 於關閉過場中點遮罩下之內容區: 內容區收到click', async function() {
            let page = await mount({ mode: 'from-right' })
            await closeByMask(page, MASK_FROM_RIGHT)
            await page.mouse.click(MASK_FROM_RIGHT[0], MASK_FROM_RIGHT[1])
            await assertDownInContent(page)
            await assertClosedOnce(page)
            checkLogs()
        })

    })

    describe('已要求關閉者不再重發input(false)', function() {

        it('關閉過場中由程式對偵測層派發click: 不再發input(false), 過場不重新開始', async function() {
            let page = await mount()
            await closeByMask(page)
            await scriptClick(page)
            assert.deepStrictEqual(await inputsOf(page), [false])
            await assertClosedOnce(page)
            checkLogs()
        })

        it('已開啟時由程式於同一工作內連續派發兩次click(state尚未轉為hiding): 只發一次input(false)', async function() {
            let page = await mount()
            await scriptClick(page, 2)
            assert.deepStrictEqual(await inputsOf(page), [false])
            await assertClosedOnce(page)
            checkLogs()
        })

        it('落定為hidden後由程式派發click: 不發input(false)', async function() {
            let page = await mount()
            await closeByMask(page)
            await assertClosedOnce(page)
            await scriptClick(page)
            assert.deepStrictEqual(await inputsOf(page), [false])
            checkLogs()
        })

        it('關閉後再開啟, 點遮罩照常關閉並再發一次input(false)', async function() {
            let page = await mount()
            await closeByMask(page)
            await hold.release(page)
            await waitState(page, 'hidden')
            await setValue(page, true)
            await waitState(page, 'opened')
            await page.mouse.click(MASK[0], MASK[1])
            await waitState(page, 'hidden')
            assert.deepStrictEqual(await inputsOf(page), [false, false])
            checkLogs()
        })

    })

    describe('按下之記錄不帶入下一次開啟', function() {

        //reopenThenScriptClick, 父層關閉再開啟後, 由程式派發click(不經pointerdown, 記錄不會被新的按下覆寫)
        let reopenThenScriptClick = async (page) => {
            await hold.release(page)
            await waitState(page, 'hidden')
            await setValue(page, true)
            await waitState(page, 'opened')
            await scriptClick(page)
            assert.deepStrictEqual(await inputsOf(page), [false], '程式派發之click應關閉抽屜(input事件於派發當下同步發出)')
            await waitState(page, 'hidden')
        }

        //pressRight, 於pt按右鍵(有pointerdown而無click, 記錄留而未被取用)
        let pressRight = async (page, pt) => {
            await page.mouse.move(pt[0], pt[1])
            await page.mouse.down({ button: 'right' })
            await page.mouse.up({ button: 'right' })
        }

        it('已開啟時於抽屜內按右鍵, 其後父層關閉再開啟: 程式派發之click照常關閉', async function() {
            let page = await mount()
            await pressRight(page, [100, 300])
            await setValue(page, false)
            await reopenThenScriptClick(page)
            checkLogs()
        })

        it('關閉過場中於滑出中之抽屜內按右鍵, 其後再開啟: 程式派發之click照常關閉', async function() {
            let page = await mount()
            await holdDuring(page, 'hiding', () => setValue(page, false))
            await pressRight(page, IN_DRAWER)
            let downs = await getEvs(page, 'pointerdown')
            assert.ok(downs.length === 1 && downs[0].inDrawer && downs[0].state === 'hiding', `pointerdown=${JSON.stringify(downs)}`)
            await reopenThenScriptClick(page)
            checkLogs()
        })

    })

    describe('關閉過場中銷毀(修前亦須為綠)', function() {

        it('過場尚未結束即銷毀: 當下即解除對抽屜本體之過場事件監聽', async function() {
            //過場停在途中, 故落定時之解除尚未發生, 只有銷毀會解除
            let page = await mount()
            await page.evaluate(() => {
                let el = window.vm.$children[0].$refs.divDrawer
                let [add, remove] = [el.addEventListener, el.removeEventListener]
                window.watching = []
                el.addEventListener = function(ty, fn, ...opt) {
                    window.watching.push({ ty, fn })
                    return add.call(this, ty, fn, ...opt)
                }
                el.removeEventListener = function(ty, fn, ...opt) {
                    window.watching = window.watching.filter((o) => !(o.ty === ty && o.fn === fn))
                    return remove.call(this, ty, fn, ...opt)
                }
            })
            await holdDuring(page, 'hiding', () => setValue(page, false))
            let r = await page.evaluate(() => {
                let list = () => window.watching.map((o) => o.ty).sort()
                let before = list()
                window.vm.$destroy()
                return { before, after: list() }
            })
            assert.deepStrictEqual(r, { before: ['transitioncancel', 'transitionend'], after: [] })
            checkLogs()
        })

    })

    describe('兩層與抽屜本體之版面照舊(修前亦須為綠)', function() {

        //DRAWER, 抽屜本體(偵測層 > 平移層 > 本體)
        let DRAWER = '#host [state] > div > div:last-child > div > div'

        //layout, 根節點、半透明層、偵測層、抽屜本體之矩形[左,上,寬,高]與兩層之定位、疊序、透明度、底色
        let layout = async (page) => await page.evaluate((sel) => {
            let root = document.querySelector('#host [state]')
            let rect = (el) => {
                let r = el.getBoundingClientRect()
                return [r.left, r.top, r.width, r.height].map(Math.round)
            }
            let layers = Array.from(root.firstElementChild.children).slice(1)
            return {
                root: rect(root),
                drawer: rect(document.querySelector(sel)),
                layers: layers.map((el) => {
                    let s = getComputedStyle(el)
                    return { rect: rect(el), position: s.position, zIndex: s.zIndex, opacity: s.opacity, background: s.backgroundColor }
                }),
            }
        }, DRAWER)

        //waitMaskOpaque, 等半透明層淡入完成
        let waitMaskOpaque = async (page) => {
            await page.waitForFunction(() => getComputedStyle(document.querySelector('#host [state]').firstElementChild.children[1]).opacity === '0.45', null, { timeout: WAIT_MS, polling: 'raf' })
        }

        for (let mode of ['from-left', 'from-right']) {

            it(`${mode}浮動已開啟: 兩層蓋滿元件、疊序1002與1003、遮罩為灰色0.45, 抽屜貼該側寬200`, async function() {
                let page = await mount({ mode })
                await waitMaskOpaque(page)
                let r = await layout(page)
                let [x, y, w, h] = r.root
                assert.deepStrictEqual(r.layers, [
                    { rect: r.root, position: 'absolute', zIndex: '1002', opacity: '0.45', background: 'rgb(97, 97, 97)' },
                    { rect: r.root, position: 'absolute', zIndex: '1003', opacity: '1', background: 'rgba(0, 0, 0, 0)' },
                ])
                assert.deepStrictEqual(r.drawer, [mode === 'from-left' ? x : x + w - 200, y, 200, h])
                checkLogs()
            })

            it(`${mode}非浮動已開啟: 兩層只有抽屜寬並貼該側, 抽屜同`, async function() {
                let page = await mount({ mode, afloat: false })
                await page.waitForTimeout(SETTLE_MS)
                let r = await layout(page)
                let [x, y, w, h] = r.root
                let side = [mode === 'from-left' ? x : x + w - 200, y, 200, h]
                assert.deepStrictEqual(r.layers.map((l) => [l.rect, l.zIndex, l.opacity]), [[side, '1001', '0'], [side, '1002', '1']])
                assert.deepStrictEqual(r.drawer, side)
                checkLogs()
            })

        }

        it('關閉過場中抽屜本體向左滑出', async function() {
            let page = await mount()
            await closeByMask(page, MASK, 0.5)
            let left = await page.evaluate(() => document.getElementById('drawerProbe').getBoundingClientRect().left)
            assert.ok(left < -20 && left > -200, `left=${left}`)
            await assertClosedOnce(page)
            checkLogs()
        })

        it('拖曳寬度bar期間抽屜本體不做過場, 放開後恢復', async function() {
            let page = await mount({ dragDrawerWidth: true })
            await page.waitForTimeout(SETTLE_MS)
            let prop = async () => await page.evaluate((sel) => getComputedStyle(document.querySelector(sel)).transitionProperty, DRAWER)
            assert.strictEqual(await prop(), 'all')
            await page.mouse.move(200, 300)
            await page.mouse.down()
            await page.mouse.move(260, 300, { steps: 6 })
            assert.strictEqual(await prop(), 'none')
            await page.mouse.up()
            await page.waitForFunction((sel) => getComputedStyle(document.querySelector(sel)).transitionProperty === 'all', DRAWER, { timeout: WAIT_MS })
            checkLogs()
        })

    })

    describe('開啟中、已開啟與非浮動照舊, 滑出中之抽屜本體照舊可點', function() {

        it('已開啟時點遮罩: 內容區收不到pointerdown與click, 抽屜關閉(修前亦須為綠)', async function() {
            let page = await mount()
            assert.deepStrictEqual(await layerPointerEvents(page), ['auto', 'auto'])
            await clearEvs(page)
            await page.mouse.click(MASK[0], MASK[1])
            let hit = [...await getEvs(page, 'pointerdown'), ...await getEvs(page, 'click')]
            assert.ok(hit.length === 2 && hit.every((e) => !e.inContent && e.state === 'opened'), `事件=${JSON.stringify(hit)}`)
            await assertClosedOnce(page)
            checkLogs()
        })

        it('開啟過場中(opening)點遮罩下之內容區: 內容區收不到click(修前亦須為綠)', async function() {
            let page = await mount({ initValue: false }, 'hidden')
            await holdDuring(page, 'opening', () => setValue(page, true))
            await page.mouse.click(MASK[0], MASK[1])
            let clicks = await getEvs(page, 'click')
            assert.ok(clicks.length === 1 && clicks[0].state === 'opening' && !clicks[0].inContent, `click=${JSON.stringify(clicks)}`)
            checkLogs()
        })

        it('關閉過場中點滑出中之抽屜本體: 事件落在抽屜內, 內容區收不到(修前亦須為綠)', async function() {
            let page = await mount()
            await closeByMask(page)
            await page.mouse.click(IN_DRAWER[0], IN_DRAWER[1])
            let clicks = await getEvs(page, 'click')
            assert.ok(clicks.length === 1 && clicks[0].state === 'hiding' && clicks[0].inDrawer && !clicks[0].inContent, `click=${JSON.stringify(clicks)}`)
            await assertClosedOnce(page)
            checkLogs()
        })

        it('外層容器pointer-events:none者, 已開啟時兩層沿用繼承值而不攔截(修前亦須為綠)', async function() {
            let page = await mount()
            await page.evaluate(() => {
                document.getElementById('host').style.pointerEvents = 'none'
                document.getElementById('contentProbe').style.pointerEvents = 'auto'
            })
            assert.deepStrictEqual(await layerPointerEvents(page), ['none', 'none'])
            await clearEvs(page)
            await page.mouse.click(MASK[0], MASK[1])
            let clicks = await getEvs(page, 'click')
            assert.ok(clicks.length === 1 && clicks[0].inContent, `click=${JSON.stringify(clicks)}`)
            assert.deepStrictEqual(await inputsOf(page), [])
            checkLogs()
        })

        it('非浮動(佔版)已開啟時: 兩層照舊攔截, 抽屜旁之內容區照常可點, 抽屜本體照常可點(修前亦須為綠)', async function() {
            let page = await mount({ afloat: false })
            assert.deepStrictEqual(await layerPointerEvents(page), ['auto', 'auto'])
            await waitContentEdge(page, 'from-left', 200)
            await clearEvs(page)
            await page.mouse.click(MASK[0], MASK[1])
            await page.mouse.click(IN_DRAWER[0], IN_DRAWER[1])
            let clicks = await getEvs(page, 'click')
            assert.ok(clicks.length === 2 && clicks[0].inContent && clicks[1].inDrawer, `click=${JSON.stringify(clicks)}`)
            assert.deepStrictEqual(await inputsOf(page), [])
            checkLogs()
        })

    })

    //非浮動時抽屜旁即內容區(佔版), 關閉時內容區隨抽屜收合而展開至原抽屜寬之範圍, 兩層(半透明層於非浮動時全透明)仍在其上至過場結束
    describe('非浮動(佔版)之關閉過場中(hiding)亦不攔截: 展開中之內容區收得到指標事件', function() {

        //closeToExpanding, 父層關閉抽屜, 停在過場90%處, 此時內容區之邊緣已越過pt(該點已由內容區佔據而仍在兩層範圍內)
        let closeToExpanding = async (page, mode, pt) => {
            await waitContentEdge(page, mode, 200) //關閉前抽屜佔版寬200
            await holdDuring(page, 'hiding', () => setValue(page, false), 0.9)
            let r = await page.evaluate(() => {
                let q = document.getElementById('contentProbe').getBoundingClientRect()
                return { left: q.left, right: q.right }
            })
            assert.ok(mode === 'from-right' ? r.right > pt[0] + 20 : r.left < pt[0] - 20, `前提: 內容區已展開至該點 ${JSON.stringify(r)}`)
        }

        for (let [mode, pt] of [['from-left', EXPAND], ['from-right', EXPAND_FROM_RIGHT]]) {

            it(`${mode}非浮動: 關閉過場中點展開中之內容區: 內容區收到pointerdown與click, 抽屜照常關閉且不發input`, async function() {
                let page = await mount({ mode, afloat: false })
                await closeToExpanding(page, mode, pt)
                await page.mouse.click(pt[0], pt[1])
                await assertDownInContent(page)
                await assertClosedOnce(page, [])
                checkLogs()
            })

        }

        it('非浮動: 關閉過場中於展開中之內容區按下、拖曳150px放開: 內容區收到pointerdown、pointermove與pointerup', async function() {
            let page = await mount({ afloat: false })
            await closeToExpanding(page, 'from-left', EXPAND)
            await page.mouse.move(EXPAND[0], EXPAND[1])
            await page.mouse.down()
            await page.mouse.move(EXPAND[0] + 150, EXPAND[1], { steps: 6 })
            await page.mouse.up()
            let downs = await getEvs(page, 'pointerdown')
            let ups = await getEvs(page, 'pointerup')
            assert.ok(downs.length === 1 && downs[0].inContent && downs[0].state === 'hiding', `pointerdown=${JSON.stringify(downs)}`)
            assert.ok(ups.length === 1 && ups[0].inContent, `pointerup=${JSON.stringify(ups)}`)
            await assertClosedOnce(page, [])
            checkLogs()
        })

        it('非浮動觸控: 關閉過場中輕點展開中之內容區: 內容區收到pointerdown與click', async function() {
            let page = await mount({ afloat: false }, 'opened', { hasTouch: true })
            await closeToExpanding(page, 'from-left', EXPAND)
            await page.touchscreen.tap(EXPAND[0], EXPAND[1])
            await assertDownInContent(page)
            await assertClosedOnce(page, [])
            checkLogs()
        })

        it('非浮動: 關閉過場中點滑出中之抽屜本體: 事件落在抽屜內(修前亦須為綠)', async function() {
            let page = await mount({ afloat: false })
            await waitContentEdge(page, 'from-left', 200)
            await holdDuring(page, 'hiding', () => setValue(page, false))
            await page.mouse.click(IN_DRAWER[0], IN_DRAWER[1])
            let clicks = await getEvs(page, 'click')
            assert.ok(clicks.length === 1 && clicks[0].state === 'hiding' && clicks[0].inDrawer && !clicks[0].inContent, `click=${JSON.stringify(clicks)}`)
            await assertClosedOnce(page, [])
            checkLogs()
        })

    })

})
