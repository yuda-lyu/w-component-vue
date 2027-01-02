import assert from 'assert/strict'
import path from 'path'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'
import dragMouse from './tools/dragMouse.mjs'


//e2e-drawerInitial: WDrawer掛載階段不過場之真瀏覽器測試(規則帳本二十一, R-DA-6)
//  掛載時即開啟者: 第一個可見幀起撐開區、抽屜本體、半透明層皆為終值, state初始即為opened; 掛載階段(至第一次有效之尺寸事件)之開啟與收合亦立即到位; 其後之開關照常過場
//  另含: 掛載階段內多次開關以最後一次為準、以真滑鼠操作、掛載階段之結束時點、其間被銷毀或停用、value為非布林值; 伺服端渲染或沒有window之環境見unit-drawerNoWindow
//  測試頁沿用test/tools/e2e-entry-drawerAutoSwitch.mjs: 抽屜寬400、switchWidth為800, 自掛載前起於每個繪製幀取樣一次, 只計看得見之幀
//  各案上方註記「修前: 紅」者對修正前之src為紅, 「修前: 綠」者為兩版皆綠之守門案
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(修前副本、變異副本), 預設工作區之src; W_WAIT_MS為等待上限(ms)


let NAME = 'e2e-drawerInitial'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null
let WAIT_MS = Number(process.env.W_WAIT_MS) > 0 ? Number(process.env.W_WAIT_MS) : 15000
//靜止之判定窗(ms): 須長於開關過場(300ms)與其落定
let QUIET_MS = 600
let HOOK_MS = 600000

let N = 390
let W = 1200


describe(NAME, function() {
    this.timeout(180000)

    //整檔共用一個瀏覽器, 各案自開context並於afterEach關閉
    let bundle = ''
    let browser = null
    before(async function() {
        this.timeout(HOOK_MS)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-drawerAutoSwitch.mjs', { srcDir: SRC })
        browser = await launchBrowser()
    })
    after(async function() {
        this.timeout(HOOK_MS)
        try {
            if (browser) {
                await browser.close()
            }
        }
        finally {
            removeBundle(NAME)
        }
    })

    let ctxs = []
    let curLogs = null
    afterEach(async function() {
        this.timeout(HOOK_MS)
        for (let ctx of ctxs) {
            await ctx.close()
        }
        ctxs = []
    })

    //checkLogs, 頁面不得有未捕捉例外、console錯誤與警告
    let checkLogs = () => {
        assert.deepEqual(curLogs.pageerror, [])
        assert.deepEqual(curLogs.error, [])
        assert.deepEqual(curLogs.warn, [])
    }

    //open, 開頁後於同一個同步區段內起算逐幀取樣並執行fun(掛載); fun於頁面內執行, 引數為arg
    let open = async (width, fun, arg) => {
        let { ctx, page, logs } = await openPage(browser, bundle, { viewport: { width, height: 700 } })
        ctxs.push(ctx)
        curLogs = logs
        await page.evaluate(() => window.startFrames())
        await page.evaluate(fun, arg)
        return page
    }

    //mount, 開頁並掛載情境
    let mount = (width, cfg) => open(width, (c) => window.mountCase(c), cfg)

    //settled, 等目前state為所給者並已靜止, 回傳逐幀紀錄、state之全部經過值與事件序列
    let settled = async (page, state) => {
        await page.waitForFunction((s) => window.states[window.states.length - 1] === s, state, { timeout: WAIT_MS, polling: 'raf' }).catch(() => {})
        await page.waitForFunction((ms) => window.isQuiet(ms), QUIET_MS, { timeout: WAIT_MS + 5000, polling: 'raf' })
        return await page.evaluate(() => ({ frames: window.frames.slice(), states: window.states.slice(), evs: window.evs.slice() }))
    }

    //restart, 清除逐幀紀錄與state經過值, 其後只記新的開關
    let restart = async (page) => {
        await page.evaluate(() => {
            window.frames.length = 0
            window.states.splice(0, window.states.length - 1)
        })
    }

    //kinds, 各幀版面之相異值(依出現先後): 內容區寬、內容區左緣、抽屜左緣、抽屜右緣、半透明層不透明度、state
    let kinds = (frames) => [...new Set(frames.map((f) => JSON.stringify([f.contentWidth, f.contentLeft, f.drawerLeft, f.drawerRight, f.overlay, f.state])))].map((s) => JSON.parse(s))

    //OPENED, 左側佔版抽屜於W寬完全開啟之版面(同kinds之前5項)
    let OPENED = [800, 400, 0, 400, 0]

    //isDirect, 左側佔版抽屜: 每一可見幀皆為完全開啟或完全收合之版面, 且最後為last
    let isDirect = (r, last) => {
        let info = JSON.stringify(kinds(r.frames))
        for (let k of kinds(r.frames)) {
            let isOpened = JSON.stringify(k.slice(0, 4)) === JSON.stringify(OPENED.slice(0, 4))
            let isClosed = k[0] === W && k[1] === 0 && k[3] === 0
            assert.ok(isOpened || isClosed, `須為完全開啟或完全收合: ${info}`)
        }
        let f = r.frames[r.frames.length - 1]
        assert.equal(f.contentWidth, last === 'opened' ? 800 : W, info)
        assert.equal(f.state, last)
    }

    //isOpenedOrClosed, 左側抽屜: 每一可見幀之抽屜皆為完全開啟或完全移出
    let isOpenedOrClosed = (r) => assert.ok(r.frames.every((f) => f.drawerRight === 400 || f.drawerRight === 0), JSON.stringify(kinds(r.frames)))

    //hasMiddle, 左側佔版抽屜: 內容區寬與抽屜右緣皆有過場途中之幀
    let hasMiddle = (r, what) => {
        let info = `${what}: ${JSON.stringify(kinds(r.frames))}`
        assert.ok(r.frames.some((f) => f.contentWidth > 800 && f.contentWidth < W), info)
        assert.ok(r.frames.some((f) => f.drawerRight > 0 && f.drawerRight < 400), info)
    }

    //toggleAfter, 掛載階段之後以真按鈕開關一次, 皆須有過場: from為目前之state
    let toggleAfter = async (page, from) => {
        for (let to of from === 'opened' ? ['hidden', 'opened'] : ['opened', 'hidden']) {
            await restart(page)
            await page.locator('#btnToggle').click()
            let r = await settled(page, to)
            hasMiddle(r, to)
            assert.deepEqual(r.states, to === 'opened' ? ['hidden', 'opening', 'opened'] : ['opened', 'hiding', 'hidden'])
        }
    }


    //rightsOf, 根元素高為0者(內容區看不見而不計入逐幀紀錄)改value後1秒內各幀之抽屜右緣相異值
    let rightsOf = (page, value) => page.evaluate(async (value) => {
        let xs = []
        window.vm.drawer = value
        for (let t = performance.now(); performance.now() - t < 1000;) {
            await new Promise((resolve) => requestAnimationFrame(resolve))
            xs.push(window.geom().drawerRight)
        }
        return [...new Set(xs)]
    }, value)

    //isMiddleRight, 抽屜右緣有過場途中之值
    let isMiddleRight = (xs) => xs.some((x) => x > 0 && x < 400)


    describe('掛載時即開啟: 第一個可見幀起即為終值, 不經滑入與淡入', function() {

        let cases = [
            { name: '佔版於左側', width: W, cfg: {}, want: [800, 400, 0, 400, 0, 'opened'] },
            { name: '佔版於右側', width: W, cfg: { props: { mode: 'from-right' } }, want: [800, 0, 800, 1200, 0, 'opened'] },
            { name: '浮動於左側', width: W, cfg: { afloat: true }, want: [W, 0, 0, 400, 0.45, 'opened'] },
            { name: '浮動於右側', width: W, cfg: { afloat: true, props: { mode: 'from-right' } }, want: [W, 0, 800, 1200, 0.45, 'opened'] },
            { name: '以固定定位浮動(afloatByFix)', width: W, cfg: { afloat: true, props: { afloatByFix: true } }, want: [W, 0, 0, 400, 0.45, 'opened'] },
            { name: '抽屜寬大於組件寬', width: N, cfg: { afloat: true }, want: [N, 0, 0, N, 0.45, 'opened'] },
            { name: '可拖曳抽屜寬', width: W, cfg: { props: { dragDrawerWidth: true } }, want: null },
            { name: '先以高0之巢狀掛載', width: W, cfg: { layout: 'nested' }, want: [800, 400, 0, 400, 0, 'opened'] },
            { name: '先以高0之巢狀掛載而抽屜寬大於組件寬', width: N, cfg: { layout: 'nested', afloat: true }, want: [N, 0, 0, N, 0.45, 'opened'] },
        ]
        for (let c of cases) {
            it(`${c.name}`, async function() {
                //修前: 紅(撐開區第1幀已到位, 抽屜本體與半透明層自起點過場). R-DA-6
                let page = await mount(c.width, c.cfg)
                let r = await settled(page, 'opened')
                let ks = kinds(r.frames)
                assert.ok(r.frames.length > 10, `須有足夠之可見幀: ${r.frames.length}`)
                assert.equal(ks.length, 1, `每一可見幀之版面須相同: ${JSON.stringify(ks)}`)
                if (c.want) {
                    assert.deepEqual(ks[0], c.want)
                }
                assert.deepEqual(r.states, ['opened'], 'state初始即為opened, 不經opening')
                assert.deepEqual(r.evs, [], '不發事件')
                checkLogs()
            })
        }

        it('隱藏中掛載而抽屜寬大於組件寬, 其後才顯示: 抽屜寬改為以組件寬為限時不過場', async function() {
            //修前: 紅(滑入). R-DA-6(已知限制: 顯示後至尺寸事件前之幀抽屜寬未以組件寬為限, 故相異版面至多2種). 可拖曳且自右側者其分隔線位置取自中層之寬
            for (let props of [{ drawerWidth: 600 }, { drawerWidth: 600, mode: 'from-right', dragDrawerWidth: true }]) {
                let page = await open(N, (props) => {
                    window.runs = []
                    window.addEventListener('transitionrun', (ev) => window.runs.push(ev.propertyName), true)
                    window.mountCase({ show: false, afloat: true, props })
                }, props)
                await settled(page, 'opened')
                await page.evaluate(() => {
                    window.vm.show = true
                })
                await page.waitForFunction(() => window.sizes.length > 0 && window.frames.length > 10, null, { timeout: WAIT_MS, polling: 'raf' })
                let r = await settled(page, 'opened')
                assert.ok(kinds(r.frames).length <= 2, JSON.stringify(kinds(r.frames)))
                let f = r.frames[r.frames.length - 1]
                assert.ok(f.drawerLeft >= 0 && f.drawerRight <= N, JSON.stringify(f))
                assert.deepEqual(await page.evaluate(() => window.runs), [], '掛載階段沒有任何過場')
                checkLogs()
            }
        })

        it('隱藏中掛載, 其後才顯示', async function() {
            //修前: 紅(不可見期間經opening; 顯示後之版面兩版相同). R-DA-6
            let page = await mount(W, { show: false })
            await settled(page, 'opened')
            assert.equal(await page.evaluate(() => window.frames.length), 0, '前提: 尚無可見幀')
            await page.evaluate(() => {
                window.vm.show = true
            })
            await page.waitForFunction(() => window.sizes.length > 0 && window.frames.length > 10, null, { timeout: WAIT_MS, polling: 'raf' })
            let r = await settled(page, 'opened')
            assert.deepEqual(kinds(r.frames), [[800, 400, 0, 400, 0, 'opened']])
            assert.deepEqual(r.states, ['opened'])
            checkLogs()
        })

        it('浮動且可拖曳抽屜寬: 投影、半透明層、分隔線於第一個繪製幀即齊備', async function() {
            //修前: 紅(分隔線約300ms後才顯示). R-DA-6
            let page = await open(W, () => {
                window.startLayers()
                window.mountCase({ afloat: true, props: { dragDrawerWidth: true } })
            })
            await settled(page, 'opened')
            assert.deepEqual(await page.evaluate(() => [...window.layers]), ['true,0.45,1'])
            checkLogs()
        })

        let opacities = [
            ['null', null, 0.45], ['true', true, 0.45], ['非數字字串', 'abc', 0.45], ['空字串', '', 0.45], ['空白', ' ', 0.45], ['物件', {}, 0.45], ['NaN', NaN, 0.45],
            ['toString拋錯之物件', { toThrow: 'toString' }, 0.45], ['valueOf拋錯之物件', { toThrow: 'valueOf' }, 0.45],
            ['數字字串', '0.3', 0.3], ['0', 0, 0], ['大於1', 2, 1], ['小於0', -1, 0],
        ]
        for (let [name, v, op] of opacities) {
            it(`浮動而overlayOpacity為${name}: 半透明層之不透明度為${op}, 掛載時即開啟與其後再開啟者相同`, async function() {
                //修前: 紅(經滑入與state之opening; 無效值於兩種開啟皆不為0.45, 讀取即拋錯者不繪製). R-DA-6, R-NUM-DEFAULT(無效值視同未給; 超出0至1者由瀏覽器限於0至1)
                let page = await open(W, (v) => {
                    if (v && v.toThrow) { //函數不能自測試端傳入, 於頁面內建立
                        let k = v.toThrow
                        v = { toString: null, valueOf: null }
                        v[k] = () => {
                            throw new Error(k)
                        }
                    }
                    window.mountCase({ afloat: true, props: { overlayOpacity: v } })
                }, v)
                let r = await settled(page, 'opened')
                assert.deepEqual(kinds(r.frames), [[W, 0, 0, 400, op, 'opened']])
                for (let to of ['hidden', 'opened']) {
                    await page.evaluate((b) => {
                        window.vm.drawer = b
                    }, to === 'opened')
                    r = await settled(page, to)
                }
                assert.equal(r.frames[r.frames.length - 1].overlay, op)
                assert.deepEqual(curLogs.pageerror, [])
            })
        }

        it('關閉過場中: 半透明層與偵測層不攔截滑鼠, 滑出中之抽屜本體仍可點', async function() {
            //修前: 綠, 守門
            let page = await mount(W, { afloat: true })
            await settled(page, 'opened')
            let r = await page.evaluate(async () => {
                window.vm.drawer = false
                await new Promise((resolve) => requestAnimationFrame(resolve))
                let e = window.getDrawer().$refs.divDrawer
                return [document.querySelector('#tgt').getAttribute('state'), getComputedStyle(e.parentElement).pointerEvents, getComputedStyle(e).pointerEvents]
            })
            assert.deepEqual(r, ['hiding', 'none', 'auto'])
            await settled(page, 'hidden')
            checkLogs()
        })

        it('掛載後即可操作: 點遮罩關閉, 只發一次input', async function() {
            //修前: 綠, 守門(初始即開啟者之關閉監聽層須可命中)
            let page = await mount(W, { afloat: true })
            await settled(page, 'opened')
            await page.mouse.click(900, 300)
            let r = await settled(page, 'hidden')
            assert.deepEqual(r.evs, ['input:false'])
            assert.deepEqual(r.states.slice(-3), ['opened', 'hiding', 'hidden'])
            checkLogs()
        })

    })


    describe('掛載階段之開啟與收合: 立即到位, 撐開區與抽屜本體沒有途中之幀', function() {

        it('呼叫端於掛載後隨即改為關閉: 抽屜不在任何一幀出現', async function() {
            //修前: 紅(撐開區自開啟之寬過場至0). R-DA-6
            let page = await open(W, () => {
                window.mountCase({})
                window.vm.drawer = false
            })
            let r = await settled(page, 'hidden')
            isDirect(r, 'hidden')
            assert.deepEqual([...new Set(r.frames.map((f) => f.drawerRight))], [0])
            assert.deepEqual([...new Set(r.frames.map((f) => f.contentWidth))], [W])
            assert.equal(r.states.includes('opening'), false, `states=${JSON.stringify(r.states)}`)
            checkLogs()
        })

        it('呼叫端於掛載後隨即改為開啟: 第一個可見幀起即為終值', async function() {
            //修前: 紅(自關閉滑入). R-DA-6
            let page = await open(W, () => {
                window.mountCase({ value: false })
                window.vm.drawer = true
            })
            let r = await settled(page, 'opened')
            assert.deepEqual(kinds(r.frames), [[...OPENED, 'opened']])
            assert.deepEqual(r.states, ['hidden', 'opened'])
            assert.equal(await page.evaluate(() => window.getDrawer().hdDrawerTransition), null, '沒有過場者不留過場監聽')
            checkLogs()
        })

        it('窄寬而autoSwitchToHide為true, 呼叫端於掛載後隨即改為開啟: 先依寬度判定而收合, 抽屜不在任何一幀出現', async function() {
            //修前: 紅(先滑入, 尺寸事件送達後才收合). R-DA-6, R-DA-9(從未量得寬度者, 開啟時先依寬度判定)
            let page = await open(N, () => {
                window.holdSize()
                window.mountCase({ value: false, props: { autoSwitchToHide: true } })
                window.vm.drawer = true
            })
            await page.waitForFunction(() => window.held.length > 0 && window.frames.length > 5, null, { timeout: WAIT_MS, polling: 'raf' })
            await page.evaluate(() => window.releaseSize())
            let r = await settled(page, 'hidden')
            assert.ok(r.frames.length > 10)
            assert.deepEqual([...new Set(r.frames.map((f) => f.drawerRight))], [0])
            assert.deepEqual(r.evs, ['input:false'])
            checkLogs()
        })

        it('掛載階段內於抽屜內按右鍵, 其後關閉再開啟: 按下之記錄不帶入, 由程式派發之click照常關閉', async function() {
            //修前: 紅(經滑出與滑入). R-DA-6, R-OUT-1
            let page = await open(W, () => {
                window.holdSize()
                window.mountCase({ afloat: true })
            })
            await page.waitForFunction(() => window.held.length > 0 && window.frames.length > 1, null, { timeout: WAIT_MS, polling: 'raf' })
            await page.mouse.click(100, 300, { button: 'right' })
            for (let v of [false, true]) {
                await page.evaluate(async (v) => {
                    window.vm.drawer = v
                    await new Promise((resolve) => requestAnimationFrame(resolve))
                }, v)
            }
            await page.evaluate(() => window.releaseSize())
            let r = await settled(page, 'opened')
            isOpenedOrClosed(r)
            await page.evaluate(() => window.getDrawer().$refs.divDrawer.parentElement.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 900, clientY: 300 }))) //不經pointerdown, 座標於遮罩上
            r = await settled(page, 'hidden')
            assert.deepEqual(r.evs, ['input:false'])
            checkLogs()
        })

        it('第一次尺寸事件遲到而其前已開啟, 呼叫端於該事件內收合: 掛載階段尚未結束, 沒有滑出途中之幀', async function() {
            //修前: 紅(滑入與滑出). R-DA-6(開啟時之再量不得於第一次尺寸事件之前結束掛載階段)
            let page = await open(W, () => {
                window.holdSize()
                window.mountCase({ value: false, valueAtFirstSize: false })
                window.vm.drawer = true
            })
            await page.waitForFunction(() => window.held.length > 0 && window.frames.length > 10, null, { timeout: WAIT_MS, polling: 'raf' })
            assert.equal(await page.evaluate(() => window.getDrawer().noTrans), true)
            await page.evaluate(() => window.releaseSize())
            let r = await settled(page, 'hidden')
            isDirect(r, 'hidden')
            assert.deepEqual(r.states, ['hidden', 'opened', 'hiding', 'hidden'])
            checkLogs()
        })

        it('第一次尺寸事件送達時高為0且其後仍為0, 恢復高度時同時開啟: 掛載階段尚未結束, 第一個可見幀起即為終值', async function() {
            //修前: 紅(滑入). R-DA-6(量得無效者不結束掛載階段)
            let page = await open(W, () => {
                window.holdSize()
                window.mountCase({ value: false })
            })
            await page.waitForFunction(() => window.held.length > 0, null, { timeout: WAIT_MS, polling: 'raf' })
            await page.evaluate(async () => {
                document.querySelector('#host').style.height = '0px'
                window.releaseSize()
                for (let i = 0; i < 8; i++) {
                    await new Promise((resolve) => requestAnimationFrame(resolve))
                }
                window.frames.length = 0
                document.querySelector('#host').style.height = '500px'
                window.vm.drawer = true
            })
            let r = await settled(page, 'opened')
            isDirect(r, 'opened')
            assert.deepEqual(kinds(r.frames), [[...OPENED, 'opened']])
            await toggleAfter(page, 'opened')
            checkLogs()
        })

        //mountAtFirstSize, 掛載後扣住第一次尺寸事件, 待afterFrames個繪製幀後, 呼叫端將v-model改為value: early為false時於該事件內改(送達該事件), 為true時於該事件送達之前改, 再過3幀才送達; 使先後固定而不靠時間差
        //  偵測器以setTimeout(f, 1)延後發出事件, 故暫代setTimeout扣住; cfg.fixAfter為true時掛載後隨即改為固定定位
        let mountAtFirstSize = (init, value, afterFrames, early = false, cfg = {}) => open(W, async ([init, value, afterFrames, early, cfg]) => {
            let nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))
            let ori = window.setTimeout
            let held = []
            window.setTimeout = (f, ms, ...args) => ms === 1 ? held.push(f) : ori.call(window, f, ms, ...args)
            try {
                window.mountCase({ ...cfg, value: init, valueAtFirstSize: early ? undefined : value })
                if (cfg.fixAfter) {
                    window.vm.props = { ...cfg.props, afloatByFix: true }
                }
                while (held.length === 0) {
                    await new Promise((resolve) => ori.call(window, resolve, 0))
                }
                for (let i = 0; i < afterFrames; i++) {
                    await nextFrame()
                }
                await new Promise((resolve) => ori.call(window, resolve, 0)) //該幀繪製之後
                window.nFrames = window.frames.length
                window.nHeld = held.length
                if (early) {
                    window.vm.drawer = value
                    for (let i = 0; i < 3; i++) {
                        await nextFrame()
                    }
                }
            }
            finally {
                window.setTimeout = ori
            }
            held.forEach((f) => f())
        }, [init, value, afterFrames, early, cfg])

        for (let [n, early] of [[0, false], [1, false], [2, false], [10, false], [0, true], [10, true]]) {
            let when = `${early ? '第一次尺寸事件送達之前' : '第一次尺寸事件內'}(掛載後${n}幀)`

            it(`呼叫端於${when}收合: 沒有滑出途中之幀`, async function() {
                //修前: 紅(撐開區自開啟之寬過場至0). R-DA-6
                let page = await mountAtFirstSize(true, false, n, early)
                let r = await settled(page, 'hidden')
                assert.ok(await page.evaluate(() => window.nFrames > 0 && window.nHeld > 0 && window.sizes.length > 0), '前提: 尺寸事件送達前已有可見幀')
                isDirect(r, 'hidden')
                assert.deepEqual(r.states, ['opened', 'hiding', 'hidden'])
                checkLogs()
            })

            it(`呼叫端於${when}開啟: 沒有滑入途中之幀`, async function() {
                //修前: 紅. R-DA-6
                let page = await mountAtFirstSize(false, true, n, early)
                let r = await settled(page, 'opened')
                isDirect(r, 'opened')
                assert.deepEqual(r.states, ['hidden', 'opened'])
                checkLogs()
            })

        }

        //以固定定位浮動而根元素有寬高: 掛載階段同其餘抽屜至第一次尺寸事件, 故事件送達之早晚不影響; 以抽屜外側之邊緣判定(左側取右緣, 右側取左緣之鏡射): 400為完全開啟, 0為完全移出, 收合後不顯示者量得之左右緣皆為0
        let fromLeft = (f) => f.drawerRight
        let fromRight = (f) => f.drawerRight === 0 ? 0 : 400 - (f.drawerRight - W)
        for (let [name, edge, cfg] of [
            ['左側', fromLeft, { afloat: true, props: { afloatByFix: true } }],
            ['右側且可拖曳抽屜寬', fromRight, { afloat: true, props: { afloatByFix: true, mode: 'from-right', dragDrawerWidth: true } }],
            ['左側, 掛載後隨即改為固定定位', fromLeft, { afloat: true, fixAfter: true }],
        ]) {
            let isGone = (f) => edge(f) === 0 && !(f.overlay > 0) && !f.shadow
            let isShown = (f) => edge(f) === 400 && f.overlay === 0.45 && f.shadow

            for (let n of [0, 10]) {
                let when = `第一次尺寸事件內(掛載後${n}幀)`

                it(`以固定定位浮動(${name})而根元素有寬高, 呼叫端於${when}收合: 沒有滑出途中之幀, 送達後2幀內收合完畢`, async function() {
                    //修前: 紅(滑入與滑出). R-DA-6
                    let page = await mountAtFirstSize(true, false, n, false, cfg)
                    let r = await settled(page, 'hidden')
                    let info = JSON.stringify(kinds(r.frames))
                    let nFrames = await page.evaluate(() => window.nFrames)
                    assert.ok(nFrames > 0 && r.frames.length > nFrames + 2, '前提: 尺寸事件送達前後皆有可見幀')
                    assert.ok(r.frames.slice(0, nFrames).every(isShown), info)
                    assert.ok(r.frames.slice(nFrames).every((f) => isShown(f) || isGone(f)), info)
                    assert.ok(r.frames.slice(nFrames + 2).every(isGone), info)
                    assert.deepEqual(r.states, ['opened', 'hiding', 'hidden'])
                    checkLogs()
                })

                it(`以固定定位浮動(${name})而根元素有寬高, 呼叫端於${when}開啟: 沒有滑入途中之幀, 其後之開關照常過場`, async function() {
                    //修前: 紅(滑入). R-DA-6
                    let page = await mountAtFirstSize(false, true, n, false, cfg)
                    let r = await settled(page, 'opened')
                    assert.ok(r.frames.every((f) => isShown(f) || isGone(f)), JSON.stringify(kinds(r.frames)))
                    assert.deepEqual(r.states, ['hidden', 'opened'])
                    for (let to of ['hidden', 'opened']) {
                        await restart(page)
                        await page.evaluate((b) => {
                            window.vm.drawer = b
                        }, to === 'opened')
                        r = await settled(page, to)
                        assert.ok(r.frames.some((f) => edge(f) > 0 && edge(f) < 400), `${to}: ${JSON.stringify(kinds(r.frames))}`)
                    }
                    checkLogs()
                })

            }
        }

        for (let [k, rootStyle] of [['寬', 'width:1px; height:500px;'], ['高', 'width:100%; height:1px;']]) {

            it(`以固定定位浮動而根元素${k}恰為1px(仍有尺寸事件), 呼叫端於第一次尺寸事件內(掛載後10幀)收合: 沒有滑出途中之幀`, async function() {
                //修前: 紅(抽屜不出現). R-DA-6
                let page = await mountAtFirstSize(true, false, 10, false, { afloat: true, props: { afloatByFix: true }, rootStyle })
                let r = await settled(page, 'hidden')
                let nFrames = await page.evaluate(() => window.nFrames)
                assert.ok(nFrames > 0 && r.frames.slice(0, nFrames).every((f) => f.drawerRight === 400), '前提: 尺寸事件送達前抽屜為完全開啟')
                assert.ok(r.frames.slice(nFrames).every((f) => f.drawerRight === 400 || f.drawerRight === 0), JSON.stringify(kinds(r.frames)))
                assert.deepEqual(r.states, ['opened', 'hiding', 'hidden'])
                checkLogs()
            })

        }

    })


    describe('掛載階段之後: 開關照常過場', function() {

        it('掛載時即開啟者, 以按鈕關閉再開啟: 撐開區與抽屜本體皆有過場, state依序經hiding與opening', async function() {
            //修前: 綠, 守門. R-DA-6
            let page = await mount(W, {})
            await settled(page, 'opened')
            await restart(page)
            await page.locator('#btnToggle').click()
            let r1 = await settled(page, 'hidden')
            hasMiddle(r1, '關閉')
            assert.deepEqual(r1.states, ['opened', 'hiding', 'hidden'])
            await restart(page)
            await page.locator('#btnToggle').click()
            let r2 = await settled(page, 'opened')
            hasMiddle(r2, '開啟')
            assert.deepEqual(r2.states, ['hidden', 'opening', 'opened'])
            checkLogs()
        })

        it('掛載時關閉者, 以按鈕開啟: 照常滑入', async function() {
            //修前: 綠, 守門. R-DA-6
            let page = await mount(W, { value: false })
            await settled(page, 'hidden')
            await restart(page)
            await page.locator('#btnToggle').click()
            let r = await settled(page, 'opened')
            hasMiddle(r, '開啟')
            assert.deepEqual(r.states, ['hidden', 'opening', 'opened'])
            checkLogs()
        })

        it('掛載階段內收合者, 其後以按鈕開啟: 照常滑入', async function() {
            //修前: 綠, 守門. R-DA-6
            let page = await open(W, () => {
                window.mountCase({})
                window.vm.drawer = false
            })
            await settled(page, 'hidden')
            await restart(page)
            await page.locator('#btnToggle').click()
            let r = await settled(page, 'opened')
            hasMiddle(r, '開啟')
            assert.deepEqual(r.states, ['hidden', 'opening', 'opened'])
            checkLogs()
        })

        for (let [name, rootStyle] of [['高', 'width:100%; height:0px;'], ['寬', 'width:0px; height:500px;']]) {
            it(`以固定定位浮動而根元素${name}為0(無尺寸事件): 掛載時直接到位, 其後開關照常過場`, async function() {
                //修前: 紅(掛載時滑入). R-DA-6(掛載時量不到寬或高之固定定位者於掛載後即結束, 不得因無尺寸事件而一直不過場)
                let page = await mount(W, { afloat: true, props: { afloatByFix: true }, rootStyle })
                let r1 = await settled(page, 'opened')
                assert.deepEqual(r1.states, ['opened'])
                assert.equal(await page.evaluate(() => window.sizes.length), 0, '前提: 無尺寸事件')
                for (let v of [false, true]) {
                    let xs = await rightsOf(page, v)
                    assert.ok(isMiddleRight(xs), `開關皆須有途中之幀: ${v} ${JSON.stringify(xs)}`)
                }
                checkLogs()
            })
        }

    })


    describe('掛載階段內多次開關: 終態與state皆依最後一次', function() {

        //mountHeld, 掛載並扣住第一次尺寸事件, 使其後之操作皆在掛載階段內; 送達由release執行
        let mountHeld = async (width, cfg) => {
            let page = await open(width, (c) => {
                window.holdSize()
                window.mountCase(c)
            }, cfg)
            await page.waitForFunction(() => window.held.length > 0 && window.frames.length > 0, null, { timeout: WAIT_MS, polling: 'raf' })
            assert.equal(await page.evaluate(() => window.sizes.length), 0, '前提: 第一次尺寸事件尚未送達')
            return page
        }
        let release = (page) => page.evaluate(() => window.releaseSize())

        //toggles, 依序改父層之v-model: gap為'tick'者每次於前一次更新完成後即改(同一個巨任務), 'frame'者每次隔2個繪製幀
        let toggles = (page, values, gap) => page.evaluate(async ([values, gap]) => {
            let nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))
            for (let v of values) {
                window.vm.drawer = v
                if (gap === 'tick') {
                    await window.vm.$nextTick()
                }
                else {
                    await nextFrame()
                    await nextFrame()
                }
            }
        }, [values, gap])

        for (let gap of ['tick', 'frame']) {
            for (let [init, values] of [[true, [false, true]], [false, [true, false]], [true, [false, true, false]], [false, [true, false, true]]]) {
                let name = [init, ...values].map((v) => v ? '開' : '關').join('→')
                it(`${name}(${gap === 'tick' ? '同一個巨任務內逐次更新' : '每次隔2幀'}): 沒有途中之幀, 其後之開關照常過場`, async function() {
                    //修前: 紅(撐開區過場; 關→開→關而同一個巨任務內逐次更新者於繪製前已復原, 為綠). R-DA-6; 較早之切換所排定之計時不得於其後改掉終態
                    let last = values[values.length - 1] ? 'opened' : 'hidden'
                    let page = await mountHeld(W, { value: init })
                    await toggles(page, values, gap)
                    await settled(page, last)
                    await release(page)
                    let r = await settled(page, last)
                    isDirect(r, last)
                    assert.equal(r.states[0], init ? 'opened' : 'hidden')
                    assert.equal(r.states[r.states.length - 1], last, JSON.stringify(r.states))
                    assert.equal(r.states.includes('opening'), false, `states=${JSON.stringify(r.states)}`)
                    await toggleAfter(page, last)
                    checkLogs()
                })
            }
        }

        it('由autoSwitchToHide收合而父層回寫後隨即改回開啟: 終態為開啟, 不再被收合', async function() {
            //修前: 紅(抽屜滑入). R-DA-6, R-DA-1(每次變窄只收合一次); 收合與回寫、開啟重疊
            let page = await open(N, () => {
                window.holdSize()
                window.mountCase({ afloat: true, props: { drawerWidth: 300, autoSwitchToHide: true } })
                window.vm.$watch('drawer', (v) => { //父層回寫收合後, 於下一次更新即改回開啟
                    if (!v) {
                        window.vm.$nextTick(() => {
                            window.vm.drawer = true
                        })
                    }
                })
            })
            await settled(page, 'opened')
            await release(page)
            let r = await settled(page, 'opened')
            assert.deepEqual(r.evs, ['input:false'])
            assert.deepEqual([r.states[0], r.states[r.states.length - 1], r.states.includes('opening')], ['opened', 'opened', false], JSON.stringify(r.states))
            assert.deepEqual([...new Set(r.frames.map((f) => f.drawerRight))].filter((x) => x !== 0 && x !== 300), [], '抽屜右緣只有收合與開啟兩種位置')
            assert.equal(r.frames[r.frames.length - 1].drawerRight, 300)
            checkLogs()
        })

    })


    describe('掛載階段內以真滑鼠操作', function() {

        //mountHeld, 同上: 掛載並扣住第一次尺寸事件
        let mountHeld = async (cfg) => {
            let page = await open(W, (c) => {
                window.holdSize()
                window.mountCase(c)
            }, cfg)
            await page.waitForFunction(() => window.held.length > 0 && window.frames.length > 0, null, { timeout: WAIT_MS, polling: 'raf' })
            return page
        }
        let inPhase = async (page) => assert.deepEqual(await page.evaluate(() => [window.sizes.length, window.getDrawer().noTrans]), [0, true], '前提: 操作完成時仍在掛載階段')

        it('點遮罩關閉: 立即收合, 只發一次input', async function() {
            //修前: 紅(開啟過場中, 且滑出). R-DA-6, R-OUT-1
            let page = await mountHeld({ afloat: true })
            await page.mouse.click(900, 300)
            let r = await settled(page, 'hidden')
            await inPhase(page)
            assert.deepEqual(r.evs, ['input:false'])
            assert.deepEqual(r.states, ['opened', 'hiding', 'hidden'])
            assert.deepEqual([...new Set(r.frames.map((f) => f.drawerRight))], [400, 0])
            checkLogs()
        })

        it('點抽屜內之按鈕關閉, 再點內容區之按鈕開啟: 皆立即到位', async function() {
            //修前: 紅(滑入、滑出). R-DA-6
            let page = await mountHeld({})
            await page.locator('#btnClose').click()
            await settled(page, 'hidden')
            await page.locator('#btnToggle').click()
            let r = await settled(page, 'opened')
            await inPhase(page)
            isDirect(r, 'opened')
            assert.deepEqual(r.states, ['opened', 'hiding', 'hidden', 'opened'])
            checkLogs()
        })

        it('拖曳抽屜寬: 撐開區與抽屜隨滑鼠改變, 掛載階段結束後維持', async function() {
            //修前: 紅(分隔線約300ms後才出現, 按下時尚不可拖曳). R-DA-6(掛載時即開啟者之分隔線即可拖曳)
            let page = await mountHeld({ props: { dragDrawerWidth: true } })
            await dragMouse(page, [400, 300], [450, 300], [500, 300])
            let at = () => page.evaluate(() => [window.geom().contentLeft, window.getDrawer().$refs.divDrawer.offsetWidth])
            assert.deepEqual(await at(), [500, 500])
            await inPhase(page)
            await page.evaluate(() => window.releaseSize())
            let r = await settled(page, 'opened')
            assert.deepEqual(await at(), [500, 500])
            assert.deepEqual(r.evs, [])
            checkLogs()
        })

    })


    describe('掛載階段之結束', function() {

        //開關於解除不過場之前一刻: 偵測到第一次尺寸事件後之第2幀, 於元件解除之回呼之前改(本迴圈於掛載前即排定, 每幀皆早於其後才排定者)
        let atRelease = (value) => open(W, (value) => {
            window.atRelease = []
            let n = 0
            let loop = () => {
                if (window.sizes.length > 0) {
                    n++
                }
                if (n === 2) {
                    window.vm.drawer = value
                    let d = window.getDrawer()
                    window.atRelease.push(d.noTrans)
                    requestAnimationFrame(() => window.atRelease.push(d.noTrans))
                    return
                }
                requestAnimationFrame(loop)
            }
            requestAnimationFrame(loop)
            window.mountCase({ value: !value })
        }, value)

        for (let value of [true, false]) {
            it(`解除不過場之前一刻才${value ? '開啟' : '收合'}: 仍立即到位, 沒有途中之幀`, async function() {
                //修前: 紅(過場). R-DA-6(開啟者state直接為opened, 撐開區不得其後才過場)
                let last = value ? 'opened' : 'hidden'
                let page = await atRelease(value)
                let r = await settled(page, last)
                assert.deepEqual(await page.evaluate(() => window.atRelease), [true, false], '前提: 改時尚未解除, 下一幀已解除')
                isDirect(r, last)
                assert.deepEqual(r.states, value ? ['hidden', 'opened'] : ['opened', 'hiding', 'hidden'])
                await toggleAfter(page, last)
                checkLogs()
            })
        }

        for (let side of ['height', 'width']) {
            it(`第一次尺寸事件送達時${side === 'height' ? '高' : '寬'}暫為0而隨即復原(其後另有一次尺寸事件): 掛載階段照樣結束, 其後之開關照常過場`, async function() {
                //修前: 紅(掛載時滑入). R-DA-6, R-DA-9
                let page = await open(W, () => {
                    window.holdSize()
                    window.mountCase({})
                })
                await page.waitForFunction(() => window.held.length > 0, null, { timeout: WAIT_MS, polling: 'raf' })
                let n = await page.evaluate((side) => {
                    let host = document.querySelector('#host')
                    let s0 = host.style[side]
                    host.style[side] = '0px'
                    window.releaseSize()
                    host.style[side] = s0
                    return window.sizes.length
                }, side)
                assert.equal(n, 1, '前提: 事件於寬或高為0時送達')
                let r = await settled(page, 'opened')
                assert.deepEqual(r.states, ['opened'])
                assert.equal(await page.evaluate(() => window.sizes.length), 2, '前提: 復原後偵測器另發一次')
                await toggleAfter(page, 'opened')
                checkLogs()
            })
        }

        it('根元素高為0之浮動抽屜, 掛載後才改為固定定位(無尺寸事件): 改後之開關照常過場', async function() {
            //修前: 綠, 守門. R-DA-6(掛載後才改afloatByFix為true者, 自該時起兩次後結束)
            let page = await mount(W, { afloat: true, rootStyle: 'width:100%; height:0px;' })
            await settled(page, 'opened')
            await page.evaluate(async () => {
                let nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))
                window.vm.props = { afloatByFix: true }
                await window.vm.$nextTick()
                await nextFrame() //自改後起兩次requestAnimationFrame為掛載階段, 其後才開關
                await nextFrame()
                await nextFrame()
            })
            let xs = await rightsOf(page, false)
            assert.ok(isMiddleRight(xs), `須有途中之幀: ${JSON.stringify(xs)}`)
            checkLogs()
        })

        for (let nWait of [0, 10]) {
            it(`以固定定位浮動而根元素高為0, 掛載後${nWait}幀改為有高(其後才有第一次尺寸事件): 掛載階段只結束一次, 其後之開關照常過場`, async function() {
                //修前: 紅(掛載時滑入). R-DA-6(掛載時量不到者於掛載後結束, 其後之尺寸事件不使其不結束或重複結束)
                let page = await open(W, async (nWait) => {
                    window.mountCase({ afloat: true, props: { afloatByFix: true }, rootStyle: 'width:100%; height:0px;' })
                    window.noTrans = [window.getDrawer().noTrans]
                    window.getDrawer().$watch('noTrans', (v) => window.noTrans.push(v), { sync: true })
                    for (let i = 0; i < nWait; i++) {
                        await new Promise((resolve) => requestAnimationFrame(resolve))
                    }
                    window.nBefore = window.sizes.length
                    window.vm.cfg.rootStyle = 'width:100%; height:500px;'
                }, nWait)
                await page.waitForFunction(() => window.sizes.length > 0 && window.frames.length > 0, null, { timeout: WAIT_MS, polling: 'raf' })
                assert.equal(await page.evaluate(() => window.nBefore), 0, '前提: 有高之前沒有尺寸事件')
                let r = await settled(page, 'opened')
                assert.deepEqual(kinds(r.frames), [[W, 0, 0, 400, 0.45, 'opened']])
                for (let v of [false, true]) {
                    let xs = await rightsOf(page, v)
                    assert.ok(isMiddleRight(xs), `${v}: ${JSON.stringify(xs)}`)
                }
                assert.deepEqual(await page.evaluate(() => window.noTrans), [true, false])
                checkLogs()
            })
        }

        it('以固定定位浮動而根元素掛載時有高, 第一次尺寸偵測之前變為高0(無尺寸事件): 第一次開關後掛載階段結束, 其後照常過場', async function() {
            //修前: 紅(掛載時滑入). R-DA-6(掛載時量得到而其後不會有尺寸事件者, 掛載階段仍須結束)
            let page = await open(W, () => {
                window.mountCase({ afloat: true, props: { afloatByFix: true } })
                window.hMounted = document.querySelector('#tgt').offsetHeight
                let s = document.createElement('style') //以樣式表給, 父層重繪時不寫回
                s.textContent = '#tgt { height:0px !important; }'
                document.head.appendChild(s)
            })
            await settled(page, 'opened')
            assert.ok(!isMiddleRight(await rightsOf(page, false)), '掛載階段內之開關立即到位')
            assert.deepEqual(await page.evaluate(() => [window.hMounted, window.sizes.length]), [500, 0], '前提: 掛載時有高, 其後無尺寸事件')
            for (let v of [true, false]) {
                let xs = await rightsOf(page, v)
                assert.ok(isMiddleRight(xs), `${v}: ${JSON.stringify(xs)}`)
            }
            checkLogs()
        })

        it('requestAnimationFrame不觸發(背景分頁): 開關之state照樣落定; 恢復觸發後結束掛載階段, 其後之開關照常過場', async function() {
            //修前: 紅(掛載時經opening). R-DA-6
            let page = await open(W, () => {
                let ori = window.requestAnimationFrame
                let held = []
                window.requestAnimationFrame = (f) => held.push(f)
                window.resumeFrames = () => {
                    window.requestAnimationFrame = ori
                    while (held.length > 0) {
                        held.splice(0).forEach((f) => f(performance.now()))
                    }
                }
                window.mountCase({})
            })
            let waitState = async (s) => {
                await page.waitForFunction((s) => window.sizes.length > 0 && window.states[window.states.length - 1] === s, s, { timeout: WAIT_MS, polling: 50 })
            }
            await waitState('opened')
            for (let v of [false, true, false, true]) {
                await page.evaluate((v) => {
                    window.vm.drawer = v
                }, v)
                await waitState(v ? 'opened' : 'hidden')
                let g = await page.evaluate(() => window.geom())
                assert.deepEqual([g.contentWidth, g.drawerRight], v ? [800, 400] : [W, 0])
            }
            assert.deepEqual(await page.evaluate(() => window.states), ['opened', 'hiding', 'hidden', 'opened', 'hiding', 'hidden', 'opened'])
            assert.equal(await page.evaluate(() => window.getDrawer().noTrans), true, '前提: 掛載階段尚未結束')
            await page.evaluate(() => window.resumeFrames())
            await page.evaluate(() => window.startFrames())
            await toggleAfter(page, 'opened')
            checkLogs()
        })

        for (let [name, cfg] of [['佔版', {}], ['以固定定位浮動而根元素有寬高', { afloat: true, props: { afloatByFix: true } }]]) {
            it(`依README所載之時點開啟(${name}: 第一次resize事件後兩次requestAnimationFrame): 照常滑入`, async function() {
                //修前: 綠, 守門. README〈State attribute〉: 要滑入者以false掛載, 於該時點再開啟
                let page = await open(W, (cfg) => {
                    window.mountCase({ ...cfg, value: false })
                    let t = window.getDrawer()
                    t.$once('resize', () => {
                        requestAnimationFrame(() => {
                            requestAnimationFrame(() => {
                                window.vm.drawer = true
                            })
                        })
                    })
                }, cfg)
                let r = await settled(page, 'opened')
                assert.ok(r.frames.some((f) => f.drawerRight > 0 && f.drawerRight < 400), JSON.stringify(kinds(r.frames)))
                assert.deepEqual(r.states, ['hidden', 'opening', 'opened'])
                checkLogs()
            })
        }

        it('依README所載之時點開啟(以固定定位浮動而根元素高為0: mounted後兩次requestAnimationFrame): 照常滑入', async function() {
            //修前: 綠, 守門. README〈State attribute〉
            let page = await open(W, () => {
                window.mountCase({ value: false, afloat: true, props: { afloatByFix: true }, rootStyle: 'width:100%; height:0px;' })
                window.rights = new Set()
                let n = 0
                let loop = () => {
                    n++
                    if (n === 2) {
                        window.vm.drawer = true
                    }
                    window.rights.add(window.geom().drawerRight)
                    requestAnimationFrame(loop)
                }
                requestAnimationFrame(loop)
            })
            let r = await settled(page, 'opened')
            let xs = await page.evaluate(() => [...window.rights])
            assert.ok(isMiddleRight(xs), JSON.stringify(xs))
            assert.deepEqual(r.states, ['hidden', 'opening', 'opened'])
            checkLogs()
        })

    })


    describe('掛載階段中被銷毀或停用', function() {

        for (let [when, fun] of [
            ['掛載後隨即', async () => {
                window.mountCase({})
                window.vm.exist = false
            }],
            ['第一次尺寸事件待送時', async () => {
                window.holdSize()
                window.mountCase({})
                while (window.held.length === 0) {
                    await new Promise((resolve) => requestAnimationFrame(resolve))
                }
                window.vm.exist = false
                await window.vm.$nextTick()
                window.releaseSize()
            }],
            ['第一次尺寸事件後、解除不過場之前', async () => {
                window.mountCase({})
                window.getDrawer().$once('resize', () => {
                    window.vm.exist = false
                })
            }],
            ['收合而state尚未落定時', async () => {
                window.holdSize()
                window.mountCase({})
                window.vm.drawer = false
                await window.vm.$nextTick()
                window.vm.exist = false
            }],
        ]) {
            it(`${when}以v-if移除: 不報錯; 再次掛載照樣直接到位`, async function() {
                //修前: 紅(再次掛載滑入). R-DA-6
                let page = await open(W, fun)
                await page.waitForFunction(() => !document.querySelector('#tgt'), null, { timeout: WAIT_MS, polling: 'raf' })
                await page.waitForTimeout(QUIET_MS) //否定斷言之觀察窗: 長於各計時(300ms)
                checkLogs()
                await page.evaluate(() => {
                    window.frames.length = 0
                    window.states.length = 0
                    window.vm.drawer = true
                    window.vm.exist = true
                })
                let r = await settled(page, 'opened')
                assert.deepEqual(kinds(r.frames), [[...OPENED, 'opened']])
                assert.deepEqual(r.states, ['opened'])
                checkLogs()
            })
        }

        it('keep-alive: 第一次尺寸事件之前即停用, 其後啟用: 第一個可見幀起即為終值, 其後之開關照常過場', async function() {
            //修前: 紅(停用期間經opening). R-DA-6(未曾量得者仍在掛載階段)
            let page = await open(W, () => {
                window.mountCase({ layout: 'keepalive' })
                window.vm.show = false
            })
            await page.waitForTimeout(QUIET_MS)
            assert.deepEqual(await page.evaluate(() => [window.sizes.length, window.frames.length]), [0, 0], '前提: 停用前未曾量得, 也沒有可見幀')
            await page.evaluate(() => {
                window.vm.show = true
            })
            await page.waitForFunction(() => window.sizes.length > 0 && window.frames.length > 10, null, { timeout: WAIT_MS, polling: 'raf' })
            let r = await settled(page, 'opened')
            assert.deepEqual(kinds(r.frames), [[...OPENED, 'opened']])
            assert.deepEqual(r.states, ['opened'])
            await toggleAfter(page, 'opened')
            checkLogs()
        })

    })


    describe('value為非布林值: state與各顯示旗標一致', function() {

        let vals = [
            ['1', 1, true],
            ['字串abc', 'abc', true],
            ['空物件', {}, true],
            ['0', 0, false],
            ['null', null, false],
            ['NaN', NaN, false],
        ]
        for (let [name, rawValue, isOpen] of vals) {
            it(`value為${name}: 掛載即為${isOpen ? '開啟' : '收合'}, 其後改為true、false照常`, async function() {
                //修前: 開啟者紅(滑入), 收合者綠. R-DA-6
                let page = await mount(W, { rawValue })
                let r = await settled(page, isOpen ? 'opened' : 'hidden')
                assert.deepEqual([...new Set(r.frames.map((f) => `${f.contentWidth},${f.drawerRight}`))], [isOpen ? '800,400' : `${W},0`])
                assert.equal(r.states[r.states.length - 1], isOpen ? 'opened' : 'hidden')
                assert.equal(r.states.includes('opening'), false)
                assert.equal(r.frames[r.frames.length - 1].drawerRight, isOpen ? 400 : 0)
                for (let v of [false, true, false]) {
                    await page.evaluate((v) => {
                        window.vm.drawer = v
                    }, v)
                    let q = await settled(page, v ? 'opened' : 'hidden')
                    let f = q.frames[q.frames.length - 1]
                    assert.deepEqual([f.contentWidth, f.drawerRight, f.state], v ? [800, 400, 'opened'] : [W, 0, 'hidden'])
                }
                assert.deepEqual(curLogs.pageerror, [])
                assert.deepEqual(curLogs.error.filter((m) => !m.includes('Invalid prop: type check failed for prop "value"')), [])
            })
        }

    })

})
