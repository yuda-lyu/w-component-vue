import assert from 'assert/strict'
import path from 'path'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-drawerAutoSwitch: WDrawer自動切換(autoSwitchToHide、autoSwitchToShow、autoSwitchToFloat、autoSwitchToFix)之判定時點與結果之真瀏覽器測試(規則帳本二十一, R-DA-*)
//  判定時點: 初次量得有效寬度、變窄或變寬(與前次寬度比較)、每次開啟; 除註明者外抽屜寬400、switchWidth為800, 窄為390、寬為1200, 以視窗寬改變組件寬
//  測試頁(test/tools/e2e-entry-drawerAutoSwitch.mjs)以真src打包; 父層回寫value與afloat並記錄事件序列; 以state屬性、resize事件、事件序列為同步點, 之後等其靜止(無任何事件與狀態改變)才斷言, 供否定斷言用
//  各案上方註記「修前: 紅」者對修正前之src為紅, 「修前: 綠」者為兩版皆綠之守門案
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(修前副本、變異副本), 預設工作區之src; W_WAIT_MS為等待上限(ms)
//  負載驗證用: 環境變數W_CPU_RATE為CPU降速倍率(CDP Emulation.setCPUThrottlingRate), W_REPEAT為「首幀」各案之重複次數, 預設皆為1


let NAME = 'e2e-drawerAutoSwitch'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null
//等待上限(ms), 只影響失敗多久才報
let WAIT_MS = Number(process.env.W_WAIT_MS) > 0 ? Number(process.env.W_WAIT_MS) : 15000
//靜止之判定窗(ms): 須長於掛載時等$el之輪詢週期(250ms)與開關過場(300ms)
let QUIET_MS = 600
let CPU_RATE = Number(process.env.W_CPU_RATE) > 1 ? Number(process.env.W_CPU_RATE) : 1
let REPEAT = Number(process.env.W_REPEAT) > 1 ? Number(process.env.W_REPEAT) : 1
//各hook之時限(ms), 一律相同: 首次啟動時可能下載瀏覽器, 負載高時啟動與關閉皆可能逾一般案之時限
let HOOK_MS = 600000

let N = 390
let W = 1200
let ALL = { autoSwitchToHide: true, autoSwitchToShow: true, autoSwitchToFloat: true, autoSwitchToFix: true }
let FLOAT = { autoSwitchToFloat: true }
let FLOAT_FIX = { autoSwitchToFloat: true, autoSwitchToFix: true }
let HIDE = { autoSwitchToHide: true }
let SHOW = { autoSwitchToShow: true }


describe(NAME, function() {
    this.timeout(180000)

    //整檔共用一個瀏覽器, 各案自開context(由open登記)並於afterEach關閉, 案與案之間不共用頁面與儲存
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
    beforeEach(function() {
        this.timeout(HOOK_MS)
        ctxs = []
        curLogs = null
    })
    afterEach(async function() {
        this.timeout(HOOK_MS)
        for (let ctx of ctxs) {
            await ctx.close()
        }
    })

    //checkLogs, 頁面不得有未捕捉例外、console錯誤與警告; props為預期由Vue輸出型別警告之屬性名(只放行該則)
    let checkLogs = (props = []) => {
        assert.deepEqual(curLogs.pageerror, [])
        assert.deepEqual(curLogs.warn, [])
        let rest = curLogs.error.filter((m) => !props.some((p) => m.includes(`Invalid prop: type check failed for prop "${p}"`)))
        assert.deepEqual(rest, [])
        for (let p of props) {
            assert.ok(curLogs.error.some((m) => m.includes(`prop "${p}"`)), `前提: ${p}之無效值已傳入`)
        }
    }

    //open, 開頁並掛載情境; opt.frames為true時自掛載前起逐幀取樣; cfg為null時只開頁, 由該案自行掛載
    let open = async (width, cfg, opt = {}) => {
        let { ctx, page, logs } = await openPage(browser, bundle, { viewport: { width, height: 700 } })
        ctxs.push(ctx)
        curLogs = logs
        if (CPU_RATE > 1) {
            let cdp = await ctx.newCDPSession(page)
            await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_RATE })
        }
        await page.evaluate(([c, b]) => {
            if (b) {
                window.startFrames()
            }
            if (c) {
                window.mountCase(c)
            }
        }, [cfg, opt.frames === true])
        return page
    }

    //mountThenBlock, 掛載後於「開始開啟」(約250ms後)之前對sel所指之元素套用style, 並阻塞至其到時, 使「開始開啟」早於該改變之尺寸事件
    let mountThenBlock = async (page, cfg, sel, style) => {
        await page.evaluate(([c, se, st]) => {
            window.mountCase(c)
            return new Promise((resolve) => {
                setTimeout(() => {
                    Object.assign(document.querySelector(se).style, st)
                    let t = performance.now()
                    let n = 0
                    while (performance.now() - t < 400) {
                        n++
                    }
                    resolve(n)
                }, 60)
            })
        }, [cfg, sel, style])
    }

    //reach, 等到所給條件皆成立: n為事件數, state為目前state, win為最近一次resize事件之視窗寬; 逾時不拋錯, 由其後之斷言列出實際結果
    let reach = async (page, cond) => {
        await page.waitForFunction((c) => {
            let z = window.sizes[window.sizes.length - 1]
            return (c.n === undefined || window.evs.length >= c.n) &&
                (c.state === undefined || window.states[window.states.length - 1] === c.state) &&
                (c.win === undefined || (!!z && z.win.startsWith(`${c.win}x`)))
        }, cond, { timeout: WAIT_MS, polling: 'raf' }).catch(() => {})
    }

    //quiet, 等狀態落定且無任何事件與狀態改變達QUIET_MS, 其後之斷言含否定斷言(沒有多餘之切換)
    let quiet = async (page) => {
        await page.waitForFunction((ms) => window.isQuiet(ms), QUIET_MS, { timeout: WAIT_MS + 5000, polling: 'raf' })
    }

    //nextFrames, 等2個繪製幀, 使隱藏已為尺寸偵測所見
    let nextFrames = async (page) => {
        await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 20)))))
    }

    //probe, 目前版面、事件序列與狀態
    let probe = async (page) => {
        return await page.evaluate(() => ({
            ...window.geom(),
            evs: window.evs.slice(),
            states: window.states.slice(),
            state: window.states[window.states.length - 1],
            value: window.vm.drawer,
            afloat: window.vm.afloat,
        }))
    }

    //settled, 等條件成立並靜止後取結果
    let settled = async (page, cond = {}) => {
        await reach(page, cond)
        await quiet(page)
        return await probe(page)
    }

    //setWidth, 改視窗寬並等組件收到該寬之尺寸事件
    let setWidth = async (page, width, height = 700) => {
        await page.setViewportSize({ width, height })
        await reach(page, { win: width })
    }

    //setHeight, 只改視窗高並等該次視窗事件
    let setHeight = async (page, height) => {
        let width = page.viewportSize().width
        await page.setViewportSize({ width, height })
        await page.waitForFunction((s) => window.sizes[window.sizes.length - 1].win === s, `${width}x${height}`, { timeout: WAIT_MS, polling: 'raf' })
    }

    //setVm, 父層改值(vm之屬性), 供按鈕點不到之情形(隱藏中)與改變其他屬性; 改值亦計為活動, 使其後之quiet自此起算(改值不引起事件與狀態改變者, 過場尚未開始即會視為已靜止)
    let setVm = async (page, o) => {
        await page.evaluate((p) => {
            Object.assign(window.vm, p)
            window.lastAct = performance.now()
        }, o)
    }

    //setProps, 執行中改變傳給WDrawer之屬性
    let setProps = async (page, o) => {
        await page.evaluate((p) => {
            window.vm.props = { ...window.vm.props, ...p }
            window.lastAct = performance.now()
        }, o)
    }

    //hide, 隱藏外層容器並等偵測已見
    let hide = async (page) => {
        await setVm(page, { show: false })
        await nextFrames(page)
    }

    //userOpen, userClose, 使用者以真滑鼠點內容區之鈕開啟, 點抽屜內之鈕關閉
    let userOpen = async (page) => {
        await page.locator('#btnToggle').click({ timeout: WAIT_MS })
        await reach(page, { state: 'opened' })
        await quiet(page)
    }
    let userClose = async (page) => {
        await page.locator('#btnClose').click({ timeout: WAIT_MS })
        await reach(page, { state: 'hidden' })
        await quiet(page)
    }

    //isFixed, 佔版: 開啟且內容區寬為組件寬減抽屜寬, 抽屜於內容區左側
    let isFixed = (r, width = W) => {
        assert.equal(r.state, 'opened', `states=${JSON.stringify(r.states)}`)
        assert.equal(r.value, true)
        assert.equal(r.drawerSeen, true)
        assert.equal(r.overlay === null || r.overlay === 0, true, `無半透明遮罩, overlay=${r.overlay}`)
        assert.equal(r.contentWidth, width - 400)
    }

    //isFloated, 浮動: 開啟且內容區寬為組件寬, 半透明遮罩已顯示, 抽屜寬不超出組件寬
    let isFloated = (r, width = N) => {
        assert.equal(r.drawerRight - r.drawerLeft <= width, true, `抽屜寬=${r.drawerRight - r.drawerLeft}, 組件寬=${width}`)
        assert.equal(r.state, 'opened', `states=${JSON.stringify(r.states)}`)
        assert.equal(r.value, true)
        assert.equal(r.drawerSeen, true)
        assert.equal(r.overlay, 0.45)
        assert.equal(r.contentWidth, width)
    }

    //isClosed, 關閉: 內容區寬為組件寬, 看不到抽屜
    let isClosed = (r, width) => {
        assert.equal(r.state, 'hidden', `states=${JSON.stringify(r.states)}`)
        assert.equal(r.value, false)
        assert.equal(r.drawerSeen, false)
        assert.equal(r.contentWidth, width)
    }


    describe('初次量得有效寬度', function() {

        it('Float與Fix以窄寬掛載改為浮動, 內容區為組件全寬; 變寬後回復佔版', async function() {
            //修前: 紅. R-DA-1(初次、窄、Float; 變寬、Fix)
            let page = await open(N, { props: FLOAT_FIX })
            let r1 = await settled(page, { n: 1, state: 'opened' })
            assert.deepEqual(r1.evs, ['afloat:true'])
            isFloated(r1)
            await setWidth(page, W)
            let r2 = await settled(page, { n: 2 })
            assert.deepEqual(r2.evs, ['afloat:true', 'afloat:false'])
            isFixed(r2)
            checkLogs()
        })

        it('以switchWidth減1之寬(799)掛載改為浮動', async function() {
            //修前: 紅. R-DA-1(窄為小於switchWidth)
            let page = await open(799, { props: FLOAT })
            let r = await settled(page, { n: 1, state: 'opened' })
            assert.deepEqual(r.evs, ['afloat:true'])
            isFloated(r, 799)
            checkLogs()
        })

        it('以恰為switchWidth之寬(800)掛載維持佔版, 不發事件', async function() {
            //修前: 綠. R-DA-1(寬為大於等於switchWidth)
            let page = await open(800, { props: { ...FLOAT, ...HIDE } })
            let r = await settled(page, { state: 'opened' })
            assert.deepEqual(r.evs, [])
            isFixed(r, 800)
            checkLogs()
        })

        for (let layout of ['nested', 'hidden']) {
            it(`${layout === 'nested' ? '置於另一抽屜之內容區(先以高0掛載)' : '外層先隱藏後顯示'}: 首次可見時改為浮動, 只發一次`, async function() {
                //修前: 紅. R-DA-1(有效寬度: 寬高皆大於0)
                let page = await open(N, layout === 'nested' ? { layout, props: FLOAT } : { show: false, props: FLOAT })
                if (layout === 'hidden') {
                    await reach(page, { state: 'opened' }) //不可見期間已開啟
                    assert.deepEqual((await probe(page)).evs, [], '不可見時不判定')
                    await setVm(page, { show: true })
                }
                let r = await settled(page, { n: 1, state: 'opened', win: N })
                assert.deepEqual(r.evs, ['afloat:true'])
                isFloated(r)
                checkLogs()
            })
        }

        it('高為0者視同不可見: 其間不判定, 給高後才判定; 之後收為高0期間變寬亦同', async function() {
            //修前: 紅. R-DA-1(有效寬度: 寬高皆大於0), R-DA-2
            let setHeightRoot = (page, h) => page.evaluate((x) => {
                window.vm.cfg.rootStyle = `width:100%; height:${x}px;`
            }, h)
            let page = await open(N, { rootStyle: 'width:100%; height:0px;', props: FLOAT_FIX })
            let r1 = await settled(page, { state: 'opened' })
            assert.deepEqual(r1.evs, [], '高為0時不判定')
            await setHeightRoot(page, 500)
            let r2 = await settled(page, { n: 1 })
            assert.deepEqual(r2.evs, ['afloat:true'])
            isFloated(r2)
            await setHeightRoot(page, 0)
            await nextFrames(page)
            await page.setViewportSize({ width: W, height: 700 }) //高為0時無尺寸事件可等
            await nextFrames(page)
            let r3 = await settled(page)
            assert.deepEqual(r3.evs, ['afloat:true'], '收為高0期間變寬不判定')
            await setHeightRoot(page, 500)
            let r4 = await settled(page, { n: 2 })
            assert.deepEqual(r4.evs, ['afloat:true', 'afloat:false'])
            isFixed(r4)
            checkLogs()
        })

        for (let [name, props] of [['Hide', HIDE], ['Float', FLOAT]]) {
            it(`寬為0而高大於0者視同不可見(${name}): 其間不判定, 給寬後照寬版`, async function() {
                //修前: 綠. R-DA-1(有效寬度: 寬高皆大於0)
                let page = await open(W, { rootStyle: 'width:0px; height:500px;', props })
                let r1 = await settled(page, { state: 'opened' })
                assert.equal(await page.evaluate(() => document.querySelector('#tgt').offsetWidth), 0, '前提: 寬為0')
                assert.deepEqual(r1.evs, [], '寬為0時不判定')
                await page.evaluate(() => {
                    window.vm.cfg.rootStyle = 'width:100%; height:500px;'
                })
                let r2 = await settled(page, { win: W })
                assert.deepEqual(r2.evs, [])
                isFixed(r2)
                checkLogs()
            })
        }

        it('收合之事件晚於父層之mounted', async function() {
            //修前: 紅(初次不收合). R-DA-1(初次判定待父層掛載完成)
            let page = await open(N, { props: HIDE })
            let r = await settled(page, { n: 1, state: 'hidden' })
            assert.deepEqual(r.evs, ['input:false'])
            assert.equal(await page.evaluate(() => window.evsBeforeMounted), 0)
            checkLogs()
        })

        it('Show以寬版掛載value=false而父層不回寫value: 抽屜照樣打開, 只發一次input', async function() {
            //修前: 綠. R-DA-1(初次、寬、Show: 發出事件之外亦自行切換)
            let page = await open(W, { value: false, bindValue: false, props: SHOW })
            let r = await settled(page, { n: 1, state: 'opened' })
            assert.deepEqual(r.evs, ['input:true'])
            assert.equal(r.value, false, '前提: 父層未回寫')
            assert.equal(r.state, 'opened')
            assert.equal(r.drawerSeen, true)
            assert.equal(r.drawerRight, 400)
            checkLogs()
        })

        for (let bindAfloat of [true, false]) {
            it(`四者皆開以窄寬掛載: 先收合而露出內容, 使用者點內容區之鈕開啟為浮動, 變寬後回復佔版(${bindAfloat ? '回寫' : '不回寫'}afloat)`, async function() {
                //修前: 紅. R-DA-1, R-DA-3; 掛載時即可見而收合者state不經opening(README)
                let page = await open(N, { props: ALL, bindAfloat })
                let r1 = await settled(page, { n: 1, state: 'hidden' })
                assert.deepEqual(r1.evs, ['input:false'])
                assert.deepEqual(r1.states, ['hidden', 'hiding', 'hidden'], '不出現opening、opened')
                isClosed(r1, N)
                await userOpen(page)
                let r2 = await probe(page)
                assert.deepEqual(r2.evs, ['input:false', 'afloat:true'])
                isFloated(r2)
                await setWidth(page, W)
                let r3 = await settled(page, { n: 3 })
                assert.deepEqual(r3.evs, ['input:false', 'afloat:true', 'afloat:false'])
                isFixed(r3)
                checkLogs()
            })
        }

        it('Hide以窄寬掛載value=false: 維持關閉, 不發事件', async function() {
            //修前: 綠. R-DA-1(初次、窄、Hide只對開啟者)
            let page = await open(N, { value: false, props: HIDE })
            let r = await settled(page, { win: N })
            assert.deepEqual(r.evs, [])
            isClosed(r, N)
            checkLogs()
        })

        it('Show以寬版掛載value=false: 開啟, 只發一次input', async function() {
            //修前: 綠. R-DA-1(初次、寬、Show)
            let page = await open(W, { value: false, props: SHOW })
            let r = await settled(page, { n: 1, state: 'opened' })
            assert.deepEqual(r.evs, ['input:true'])
            isFixed(r)
            checkLogs()
        })

        it('掛載後於開始開啟之前一刻才首次可見: 先依初次判定而收合, 不開啟', async function() {
            //修前: 紅. R-DA-1, R-DA-4(從未量得者先依初次判定)
            let page = await open(N, null)
            await mountThenBlock(page, { show: false, props: { ...HIDE, ...FLOAT } }, '#host', { display: '' })
            let r = await settled(page, { n: 1, state: 'hidden' })
            assert.deepEqual(r.evs, ['input:false'])
            assert.deepEqual(r.states, ['hidden', 'hiding', 'hidden'])
            isClosed(r, N)
            checkLogs()
        })

        it('從未量得寬度者, 顯示與開啟同時發生: 先依初次判定而收合, 不出現開啟', async function() {
            //修前: 紅. R-DA-1, R-DA-4(開啟時從未量得者先依初次判定)
            let page = await open(N, { show: false, value: false, props: HIDE })
            await nextFrames(page)
            await quiet(page)
            await setVm(page, { show: true, drawer: true })
            let r = await settled(page, { n: 1, state: 'hidden' })
            assert.deepEqual(r.evs, ['input:false'])
            assert.equal(r.states.includes('opening'), false, `states=${JSON.stringify(r.states)}`)
            isClosed(r, N)
            checkLogs()
        })

    })


    describe('變寬而仍窄、變窄而仍寬', function() {

        it('Hide與Float以窄寬掛載後使用者開啟, 變寬而仍窄(500、700): 維持開啟, 不發事件', async function() {
            //修前: 紅(初次不收合). R-DA-1(表中未列之組合不動作)
            let page = await open(N, { props: { ...HIDE, ...FLOAT } })
            await settled(page, { n: 1, state: 'hidden' })
            await userOpen(page)
            for (let width of [500, 700]) {
                await setWidth(page, width)
                let r = await settled(page)
                assert.deepEqual(r.evs, ['input:false', 'afloat:true'], `寬${width}`)
                isFloated(r, width)
            }
            checkLogs()
        })

        it('Hide以窄寬掛載value=false後使用者開啟, 變寬而仍窄(500、700): 維持開啟, 不發事件', async function() {
            //修前: 綠. R-DA-1(表中未列之組合不動作)
            let page = await open(N, { value: false, props: HIDE })
            await settled(page, { win: N })
            await userOpen(page)
            for (let width of [500, 700]) {
                await setWidth(page, width)
                let r = await settled(page)
                assert.deepEqual(r.evs, [], `寬${width}`)
                isFixed(r, width)
            }
            checkLogs()
        })

        it('Float以窄寬掛載後呼叫端改回佔版, 變寬而仍窄(500、700): 維持佔版, 不發事件', async function() {
            //修前: 紅(初次不浮動). R-DA-1(表中未列之組合不動作)
            let page = await open(N, { props: FLOAT })
            await settled(page, { n: 1, state: 'opened' })
            await setVm(page, { afloat: false })
            await settled(page)
            for (let width of [500, 700]) {
                await setWidth(page, width)
                let r = await settled(page)
                assert.deepEqual(r.evs, ['afloat:true'], `寬${width}`)
                isFixed(r, width)
            }
            checkLogs()
        })

        it('Show以寬版掛載後使用者關閉, 變窄而仍寬(1000、900): 維持關閉, 不發事件', async function() {
            //修前: 綠. R-DA-1(表中未列之組合不動作)
            let page = await open(W, { props: SHOW })
            await settled(page, { state: 'opened', win: W })
            await userClose(page)
            for (let width of [1000, 900]) {
                await setWidth(page, width)
                let r = await settled(page)
                assert.deepEqual(r.evs, [], `寬${width}`)
                isClosed(r, width)
            }
            checkLogs()
        })

    })


    describe('尺寸事件待送期間寬度又變, 其後改回所報之寬度(偵測器不再發事件)', function() {

        for (let [back, when] of [['task', '於送達後隨即'], ['frame', '於下一幀繪製前']]) {
            for (let [name, props] of [['Float與Fix', FLOAT_FIX], ['Hide', HIDE]]) {
                it(`${name}由寬變窄, 事件送達時暫為寬, ${when}改回窄: 終態依窄寬判定`, async function() {
                    //修前: 顯示方式以事件所報之寬度判定而為綠; 惟frame且Float與Fix者紅(抽屜寬未隨之重算, 400超出組件之390). R-DA-9
                    let page = await open(W, { props })
                    await settled(page, { state: 'opened', win: W })
                    let q = await page.evaluate(([w0, w1, b]) => window.raceWidth(w0, w1, b), [W, N, back])
                    assert.deepEqual(q, { width: W, sizes: [`${N}x500`] }, '前提: 事件所報為窄而送達當下為寬')
                    let r = await settled(page, { n: 1 })
                    assert.equal(await page.evaluate((n) => window.sizes.length - n, 2), 0, '前提: 改回後無其他尺寸事件')
                    if (name === 'Hide') {
                        assert.deepEqual(r.evs, ['input:false'])
                        isClosed(r, N)
                    }
                    else {
                        assert.deepEqual(r.evs, ['afloat:true'])
                        isFloated(r)
                    }
                    checkLogs()
                })
            }
        }

        for (let [back, when] of [['task', '於送達後隨即'], ['frame', '於下一幀繪製前']]) {
            it(`Hide、Show、Float、Fix由窄變寬, 事件送達時暫為窄, ${when}改回寬: 終態依寬版判定而恢復開啟且佔版`, async function() {
                //修前: task綠; frame紅(抽屜寬未隨之重算而為390, 內容寬成810). R-DA-9之反方向
                let page = await open(N, { props: ALL })
                await settled(page, { state: 'hidden', win: N, n: 1 })
                let n0 = (await probe(page)).evs.length
                let q = await page.evaluate(([w0, w1, b]) => window.raceWidth(w0, w1, b), [N, W, back])
                assert.deepEqual(q, { width: N, sizes: [`${W}x500`] }, '前提: 事件所報為寬而送達當下為窄')
                let r = await settled(page, { state: 'opened' })
                assert.deepEqual(r.evs.slice(n0), ['input:true'])
                isFixed(r)
                checkLogs()
            })
        }

        for (let side of ['height', 'width']) {

            it(`由寬變窄, 事件送達時${side === 'height' ? '高' : '寬'}暫為0而隨即復原: 終態依窄寬判定`, async function() {
                //R-DA-9
                let page = await open(W, { props: FLOAT_FIX })
                await settled(page, { state: 'opened', win: W })
                await page.evaluate(([w1, s]) => window.raceZero(w1, s), [N, side])
                let r = await settled(page, { n: 1 })
                assert.deepEqual(r.evs, ['afloat:true'])
                isFloated(r)
                checkLogs()
            })

            it(`由窄變寬, 事件送達時${side === 'height' ? '高' : '寬'}暫為0而隨即復原: 終態依寬版判定`, async function() {
                //R-DA-9
                let page = await open(N, { props: ALL })
                await settled(page, { state: 'hidden', win: N, n: 1 })
                let n0 = (await probe(page)).evs.length
                await page.evaluate(([w1, s]) => window.raceZero(w1, s), [W, side])
                let r = await settled(page, { state: 'opened' })
                assert.deepEqual(r.evs.slice(n0), ['input:true'])
                isFixed(r)
                checkLogs()
            })

        }

        it('由寬變窄而寬度來回改變兩次(再量之當下又暫為寬, 隨即改回窄): 終態依窄寬判定', async function() {
            //修前: 紅(停在寬版). R-DA-9
            let page = await open(W, { props: FLOAT_FIX })
            await settled(page, { state: 'opened', win: W })
            assert.ok(await page.evaluate(([w0, w1]) => window.raceTwice(w0, w1), [W, N]) >= 1, '前提: 已扣住再量')
            let r = await settled(page, { n: 1 })
            assert.deepEqual(r.evs, ['afloat:true'])
            isFloated(r)
            checkLogs()
        })

        it('由窄變寬而寬度來回改變兩次(再量之當下又暫為窄, 隨即改回寬): 終態依寬版判定', async function() {
            //修前: 紅(停在窄版). R-DA-9
            let page = await open(N, { props: ALL })
            await settled(page, { state: 'hidden', win: N, n: 1 })
            let n0 = (await probe(page)).evs.length
            assert.ok(await page.evaluate(([w0, w1]) => window.raceTwice(w0, w1), [N, W]) >= 1, '前提: 已扣住再量')
            let r = await settled(page, { state: 'opened' })
            assert.deepEqual(r.evs.slice(n0), ['input:true'])
            isFixed(r)
            checkLogs()
        })

        it('待下一幀再量之前已銷毀者: 不再切換', async function() {
            //修前: 紅(以事件所報之窄寬判定, 於銷毀前已改為浮動). R-DA-9(同一情境未銷毀者會切換, 見上列各案)
            let page = await open(W, { props: FLOAT_FIX })
            await settled(page, { state: 'opened', win: W })
            let r = await page.evaluate(async ([w0, w1]) => {
                let d = window.getDrawer()
                let q = await window.raceWidth(w0, w1, 'task', () => window.vm.$destroy())
                await new Promise((resolve) => setTimeout(resolve, 300))
                return { q, width: document.querySelector('#frame').offsetWidth, afloat: d.afloatTrans }
            }, [W, N])
            assert.deepEqual(r, { q: { width: W, sizes: [`${N}x500`] }, width: N, afloat: false })
            checkLogs()
        })

        it('再量而切換時, 監聽者於該事件內銷毀元件並又改變寬度: 不再掛上寬度觀察器', async function() {
            //修前: 紅(銷毀後又排定一次再量, 其觀察器無人解除). R-DA-9
            let page = await open(W, { props: FLOAT_FIX })
            await settled(page, { state: 'opened', win: W })
            let r = await page.evaluate(async ([w0, w1]) => {
                let d = window.getDrawer()
                let frame = document.querySelector('#frame')

                //alive, 其後建立而尚未解除之觀察器
                let alive = new Set()
                let made = 0
                let Ori = window.ResizeObserver
                window.ResizeObserver = class extends Ori {
                    observe(...args) {
                        made++
                        alive.add(this)
                        super.observe(...args)
                    }

                    disconnect() {
                        alive.delete(this)
                        super.disconnect()
                    }
                }

                let n = 0
                d.$on('update:afloat', () => {
                    n++
                    window.vm.$destroy()
                    frame.style.width = `${w0}px`
                })
                await window.raceWidth(w0, w1, 'task')
                await new Promise((resolve) => setTimeout(resolve, 400))
                window.ResizeObserver = Ori
                return { n, made: made > 0, alive: alive.size }
            }, [W, N])
            assert.deepEqual(r, { n: 1, made: true, alive: 0 })
            checkLogs()
        })

        //openMismatched, 開頁並使量得之寬度(組件寬900)持續與最近一次尺寸事件所報者(視窗寬)不同: 執行中關掉afloatByFix而組件尺寸不變, 偵測器不發事件; 抽屜為關閉, 量測次數記於window.nMeasure
        let openMismatched = async () => {
            let page = await open(W, { rootStyle: 'width:900px; height:500px;', props: { ...FLOAT_FIX, afloatByFix: true } })
            await settled(page, { state: 'opened', win: W })
            await setProps(page, { afloatByFix: false })
            await userClose(page)
            await page.evaluate(() => {
                let d = window.getDrawer()
                let f = d.getWidthNow
                window.nMeasure = 0
                d.getWidthNow = () => {
                    window.nMeasure++
                    return f()
                }
            })
            return page
        }

        it('量得之寬度持續與所報者不同而無尺寸事件(執行中關掉afloatByFix)者: 只再量一次, 不逐幀重複', async function() {
            //修前: 紅(沒有該量測函數, 計次恆為0). R-DA-9
            let page = await openMismatched()
            await userOpen(page)
            let n = await page.evaluate(() => window.nMeasure)
            assert.equal(n, 2, '開啟時量一次, 下一幀再量一次')
            for (let k = 0; k < 10; k++) {
                await nextFrames(page)
            }
            assert.equal(await page.evaluate(() => window.nMeasure), n)
            let r = await settled(page)
            assert.deepEqual(r.evs, [])
            isFixed(r, 900)
            checkLogs()
        })

        it('同一幀內開啟、關閉、再開啟: 重複排定之再量只執行一次', async function() {
            //修前: 紅(沒有該量測函數, 計次恆為0). R-DA-9; 扣住requestAnimationFrame使兩次開啟落在同一幀
            let page = await openMismatched()
            let ns = await page.evaluate(async () => {
                let sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
                let ori = window.requestAnimationFrame
                let held = []
                let r = []
                window.requestAnimationFrame = (f) => held.push(f)
                try {
                    for (let v of [true, false, true]) {
                        window.vm.drawer = v
                        while (window.states[window.states.length - 1] !== (v ? 'opening' : 'hiding')) {
                            await sleep(1)
                        }
                    }
                    r.push(window.nMeasure)
                }
                finally {
                    window.requestAnimationFrame = ori
                }
                held.forEach((f) => f())
                await sleep(100)
                r.push(window.nMeasure)
                return r
            })
            assert.deepEqual(ns, [2, 3], '兩次開啟各量一次, 其後再量一次')
            isFixed(await settled(page, { state: 'opened' }), 900)
            checkLogs()
        })

    })


    describe('同一次判定收合者不再浮動', function() {

        it('Hide、Show、Float(不開Fix, 不給afloat)由窄到寬: 終態開啟且佔版, 不發afloat:true', async function() {
            //修前: 綠. R-DA-3
            let page = await open(N, { props: { ...HIDE, ...SHOW, ...FLOAT }, bindAfloat: false })
            await settled(page, { win: N })
            await setWidth(page, W)
            let r = await settled(page, { state: 'opened' })
            assert.equal(r.evs.includes('afloat:true'), false, `evs=${JSON.stringify(r.evs)}`)
            isFixed(r)
            checkLogs()
        })

        it('Hide、Show、Float(不開Fix, 不給afloat)寬、窄、寬: 終態開啟且佔版, 不發afloat:true', async function() {
            //修前: 紅(終態浮在內容上並蓋著遮罩). R-DA-3
            let page = await open(W, { props: { ...HIDE, ...SHOW, ...FLOAT }, bindAfloat: false })
            await settled(page, { state: 'opened', win: W })
            await setWidth(page, N)
            await settled(page, { state: 'hidden' })
            await setWidth(page, W)
            let r = await settled(page, { state: 'opened' })
            assert.deepEqual(r.evs, ['input:false', 'input:true'])
            isFixed(r)
            checkLogs()
        })

    })


    describe('Hide與Show同開: 只恢復由組件收合者', function() {

        it('寬版掛載後使用者關閉, 變窄再變寬: 維持關閉, 不發input:true', async function() {
            //修前: 紅. R-DA-8
            let page = await open(W, { props: ALL })
            await settled(page, { state: 'opened', win: W })
            await userClose(page)
            await setWidth(page, N)
            await settled(page)
            await setWidth(page, W)
            let r = await settled(page)
            assert.deepEqual(r.evs, [])
            isClosed(r, W)
            checkLogs()
        })

        it('寬版掛載後使用者關閉, 隱藏後以原寬與更寬各顯示一次: 維持關閉, 不發input:true', async function() {
            //修前: 紅. R-DA-8, R-DA-2
            let page = await open(W, { props: ALL })
            await settled(page, { state: 'opened', win: W })
            await userClose(page)
            for (let width of [W, 1400]) {
                await hide(page)
                await page.setViewportSize({ width, height: 700 })
                await setVm(page, { show: true })
                let r = await settled(page, { win: width })
                assert.deepEqual(r.evs, [], `以寬${width}顯示`)
                isClosed(r, width)
            }
            checkLogs()
        })

        it('窄寬掛載(由組件收合)後使用者開啟再關閉, 變寬: 維持關閉(一經開啟即清除由組件收合之記錄)', async function() {
            //修前: 紅. R-DA-8
            let page = await open(N, { props: ALL })
            await settled(page, { n: 1, state: 'hidden' })
            await userOpen(page)
            await userClose(page)
            await setWidth(page, W)
            let r = await settled(page, { n: 3 })
            assert.deepEqual(r.evs, ['input:false', 'afloat:true', 'afloat:false'], '不發input:true')
            isClosed(r, W)
            checkLogs()
        })

        it('寬版掛載, 變窄(由組件收合)再變寬: 恢復開啟且佔版', async function() {
            //修前: 綠(只比對input之序列, 修前另多發afloat:true). R-DA-8
            let page = await open(W, { props: ALL })
            await settled(page, { state: 'opened', win: W })
            await setWidth(page, N)
            await settled(page, { state: 'hidden' })
            await setWidth(page, W)
            let r = await settled(page, { state: 'opened' })
            assert.deepEqual(r.evs.filter((e) => e.startsWith('input')), ['input:false', 'input:true'])
            isFixed(r)
            checkLogs()
        })

        it('窄寬掛載(由組件收合)後直接變寬: 恢復開啟且佔版', async function() {
            //修前: 紅(初次不收合). R-DA-1, R-DA-8
            let page = await open(N, { props: ALL })
            await settled(page, { n: 1, state: 'hidden' })
            await setWidth(page, W)
            let r = await settled(page, { n: 2, state: 'opened' })
            assert.deepEqual(r.evs, ['input:false', 'input:true'])
            isFixed(r)
            checkLogs()
        })

        it('以寬版掛載value=false: 維持關閉, 不發事件', async function() {
            //修前: 紅. R-DA-1, R-DA-8
            let page = await open(W, { value: false, props: ALL })
            let r = await settled(page, { win: W })
            assert.deepEqual(r.evs, [])
            isClosed(r, W)
            checkLogs()
        })

        it('由組件收合後執行中關掉Hide再變寬: 依只開Show之規則開啟', async function() {
            //修前: 綠. R-DA-8(以判定當下兩者皆為true為準)
            let page = await open(W, { props: ALL })
            await settled(page, { state: 'opened', win: W })
            await setWidth(page, N)
            await settled(page, { state: 'hidden' })
            await setProps(page, { autoSwitchToHide: false })
            await setWidth(page, W)
            let r = await settled(page, { state: 'opened' })
            assert.deepEqual(r.evs.filter((e) => e.startsWith('input')), ['input:false', 'input:true'])
            isFixed(r)
            checkLogs()
        })

        it('使用者關閉後執行中關掉Hide再變窄、變寬: 依只開Show之規則開啟', async function() {
            //修前: 綠. R-DA-8(只開Show者不分由誰關閉)
            let page = await open(W, { props: ALL })
            await settled(page, { state: 'opened', win: W })
            await userClose(page)
            await setProps(page, { autoSwitchToHide: false })
            await setWidth(page, N)
            await setWidth(page, W)
            let r = await settled(page, { n: 1, state: 'opened' })
            assert.deepEqual(r.evs, ['input:true'])
            isFixed(r)
            checkLogs()
        })

    })


    describe('每次開啟', function() {

        for (let mode of ['寬版掛載後關閉並變窄', '以窄寬掛載value=false']) {
            it(`${mode}, 其後使用者開啟: 改為浮動, 開啟過程每幀內容區寬皆為組件全寬; 變寬後回復佔版`, async function() {
                //修前: 紅. R-DA-1(每次開啟、窄、Float)
                let isWide = mode !== '以窄寬掛載value=false'
                let page = await open(isWide ? W : N, { value: isWide, props: FLOAT_FIX })
                if (isWide) {
                    await settled(page, { state: 'opened', win: W })
                    await userClose(page)
                    await setWidth(page, N)
                }
                await settled(page, { win: N })
                await page.evaluate(() => window.startFrames())
                await userOpen(page)
                let r1 = await probe(page)
                assert.deepEqual(r1.evs, ['afloat:true'])
                isFloated(r1)
                let fs = await page.evaluate(() => window.frames)
                assert.ok(fs.length > 0)
                assert.deepEqual([...new Set(fs.map((f) => f.contentWidth))], [N])
                await setWidth(page, W)
                let r2 = await settled(page, { n: 2 })
                assert.deepEqual(r2.evs, ['afloat:true', 'afloat:false'])
                isFixed(r2)
                checkLogs()
            })
        }

        it('寬版開啟: 不發自動切換事件', async function() {
            //修前: 綠. R-DA-1(每次開啟、寬: 無由組件造成之浮動者不動作)
            let page = await open(W, { value: false, props: { ...HIDE, ...FLOAT_FIX } })
            await settled(page, { win: W })
            await userOpen(page)
            let r = await probe(page)
            assert.deepEqual(r.evs, [])
            isFixed(r)
            checkLogs()
        })

        it('Hide以窄寬掛載value=false, 使用者開啟後只改視窗高: 維持開啟, 不發事件', async function() {
            //修前: 綠. R-DA-1(每次開啟不收合; 寬度與前次相同者不動作)
            let page = await open(N, { value: false, props: HIDE })
            await settled(page, { win: N })
            await userOpen(page)
            await setHeight(page, 650)
            await setHeight(page, 600)
            let r = await settled(page)
            assert.deepEqual(r.evs, [])
            assert.equal(r.state, 'opened')
            assert.equal(r.value, true)
            checkLogs()
        })

        it('執行中改switchWidth不立即切換, 關閉再開啟時以新值判定浮動與佔版', async function() {
            //修前: 紅. R-DA-4, R-DA-1(每次開啟之Float、Fix)
            let page = await open(W, { props: FLOAT_FIX })
            await settled(page, { state: 'opened', win: W })
            await setProps(page, { switchWidth: 1500 })
            let r1 = await settled(page)
            assert.deepEqual(r1.evs, [], '改switchWidth當下不切換')
            isFixed(r1)
            await userClose(page)
            await userOpen(page)
            let r2 = await probe(page)
            assert.deepEqual(r2.evs, ['afloat:true'])
            isFloated(r2, W)
            await setProps(page, { switchWidth: 800 })
            let r3 = await settled(page)
            assert.deepEqual(r3.evs, ['afloat:true'], '改回當下不切換')
            await userClose(page)
            await userOpen(page)
            let r4 = await probe(page)
            assert.deepEqual(r4.evs, ['afloat:true', 'afloat:false'])
            isFixed(r4)
            checkLogs()
        })

        it('只開Float者關閉後變寬再開啟: 維持浮動(回復須另開Fix)', async function() {
            //修前: 紅(初次不浮動). R-DA-1(每次開啟、寬、Fix未開者不動作)
            let page = await open(N, { props: FLOAT })
            await settled(page, { n: 1, state: 'opened' })
            await userClose(page)
            await setWidth(page, W)
            await settled(page)
            await userOpen(page)
            let r = await probe(page)
            assert.deepEqual(r.evs, ['afloat:true'])
            isFloated(r, W)
            checkLogs()
        })

        it('變窄與開啟同時發生: 依開啟當下之寬度改為浮動, 其後才到之尺寸事件不收合剛開啟之抽屜', async function() {
            //修前: 紅. R-DA-4(依開啟當下之目前寬度, 並記為前次寬度)
            let page = await open(W, { value: false, props: { ...HIDE, ...FLOAT } })
            await settled(page, { win: W })
            await page.evaluate((w) => {
                document.querySelector('#frame').style.width = `${w}px`
                window.vm.drawer = true
            }, N)
            let r = await settled(page, { n: 1, state: 'opened' })
            assert.deepEqual(r.evs, ['afloat:true'])
            isFloated(r)
            checkLogs()
        })

        it('掛載時即開啟者於開始開啟之前一刻變窄: 依變窄判定而收合', async function() {
            //修前: 綠. R-DA-4(等待開啟之期間視為已開啟, 其間之變窄不得因開啟時已記下新寬度而漏判)
            let page = await open(W, null)
            await mountThenBlock(page, { props: HIDE }, '#frame', { width: `${N}px` })
            let r = await settled(page, { n: 1, state: 'hidden' })
            assert.deepEqual(r.evs, ['input:false'])
            isClosed(r, N)
            checkLogs()
        })

    })


    describe('由隱藏恢復顯示: 與前次可見時之寬度比較', function() {

        it('Float於隱藏期間變窄: 恢復顯示時改為浮動', async function() {
            //修前: 紅. R-DA-2
            let page = await open(W, { props: FLOAT })
            await settled(page, { state: 'opened', win: W })
            await hide(page)
            await page.setViewportSize({ width: N, height: 700 })
            await setVm(page, { show: true })
            let r = await settled(page, { n: 1, win: N })
            assert.deepEqual(r.evs, ['afloat:true'])
            isFloated(r)
            checkLogs()
        })

        it('Hide於隱藏期間變窄: 恢復顯示時收合', async function() {
            //修前: 紅. R-DA-2
            let page = await open(W, { props: HIDE })
            await settled(page, { state: 'opened', win: W })
            await hide(page)
            await page.setViewportSize({ width: N, height: 700 })
            await setVm(page, { show: true })
            let r = await settled(page, { n: 1, state: 'hidden', win: N })
            assert.deepEqual(r.evs, ['input:false'])
            isClosed(r, N)
            checkLogs()
        })

        it('Show而使用者已關閉, 以原寬恢復顯示: 維持關閉', async function() {
            //修前: 紅. R-DA-2, R-DA-1(寬度與前次相同者不動作)
            let page = await open(W, { props: SHOW })
            await settled(page, { state: 'opened', win: W })
            await userClose(page)
            await hide(page)
            await setVm(page, { show: true })
            await nextFrames(page)
            let r = await settled(page)
            assert.deepEqual(r.evs, [])
            isClosed(r, W)
            checkLogs()
        })

        it('Show而使用者於窄寬關閉, 隱藏期間變寬: 恢復顯示時開啟(只開Show者不分由誰關閉)', async function() {
            //修前: 綠. R-DA-2, R-DA-8
            let page = await open(500, { props: { ...SHOW, drawerWidth: 200 } })
            await settled(page, { state: 'opened', win: 500 })
            await userClose(page)
            await hide(page)
            await page.setViewportSize({ width: W, height: 700 })
            await setVm(page, { show: true })
            let r = await settled(page, { n: 1, state: 'opened', win: W })
            assert.deepEqual(r.evs, ['input:true'])
            assert.equal(r.contentWidth, W - 200)
            checkLogs()
        })

        it('keep-alive停用期間變窄, 再啟用: 改為浮動', async function() {
            //修前: 紅. R-DA-2
            let page = await open(W, { layout: 'keepalive', props: FLOAT })
            await settled(page, { state: 'opened', win: W })
            await hide(page)
            assert.equal(await page.locator('#tgt').count(), 0, '前提: 已停用而移出頁面')
            await page.setViewportSize({ width: N, height: 700 })
            await setVm(page, { show: true })
            let r = await settled(page, { n: 1, win: N })
            assert.deepEqual(r.evs, ['afloat:true'])
            isFloated(r)
            checkLogs()
        })

        it('Float於窄寬關閉時隱藏, 隱藏期間開啟: 依前次寬度改為浮動, 以原寬恢復顯示不重複發出', async function() {
            //修前: 紅. R-DA-4(開啟時不可見者依前次寬度)
            let page = await open(N, { value: false, props: FLOAT })
            await settled(page, { win: N })
            await hide(page)
            await setVm(page, { drawer: true })
            let r1 = await settled(page, { n: 1, state: 'opened' })
            assert.deepEqual(r1.evs, ['afloat:true'], '隱藏期間開啟時判定')
            await setVm(page, { show: true })
            await nextFrames(page)
            let r2 = await settled(page)
            assert.deepEqual(r2.evs, ['afloat:true'])
            isFloated(r2)
            checkLogs()
        })

        it('從未量得寬度時開啟: 留待首次可見時判定', async function() {
            //修前: 紅. R-DA-4
            let page = await open(N, { value: false, show: false, props: FLOAT })
            await nextFrames(page)
            await setVm(page, { drawer: true })
            let r1 = await settled(page, { state: 'opened' })
            assert.deepEqual(r1.evs, [], '不可見且從未量得者不判定')
            await setVm(page, { show: true })
            let r2 = await settled(page, { n: 1, win: N })
            assert.deepEqual(r2.evs, ['afloat:true'])
            isFloated(r2)
            checkLogs()
        })

    })


    describe('resize事件與未開選項', function() {

        it('寬 → 隱藏 → 窄 → 顯示: resize事件之次數、sold、snew與smode不變', async function() {
            //修前: 綠. R-DA-2(事件原樣轉發)
            let page = await open(W, { props: FLOAT_FIX })
            await settled(page, { state: 'opened', win: W })
            await hide(page)
            await page.setViewportSize({ width: N, height: 700 })
            await setVm(page, { show: true })
            await settled(page, { win: N })
            let r = await page.evaluate(() => window.sizes)
            assert.deepEqual(r, [
                { sold: '0x0', snew: '1200x500', smode: 'larger,larger', from: 'dom', win: '1200x700' },
                { sold: '0x0', snew: '390x500', smode: 'larger,larger', from: 'dom', win: '390x700' },
            ])
            checkLogs()
        })

        it('四個選項皆未給: 以窄寬掛載、關閉、開啟、隱藏再顯示、變寬皆不發事件且維持佔版', async function() {
            //修前: 綠. R-DA-0(未開選項者不變)
            let page = await open(N, { props: {} })
            let r1 = await settled(page, { state: 'opened', win: N })
            assert.equal(r1.contentWidth, 0, '佔版而抽屜占滿')
            await userClose(page)
            await userOpen(page)
            await hide(page)
            await setVm(page, { show: true })
            await nextFrames(page)
            await setWidth(page, W)
            let r2 = await settled(page)
            assert.deepEqual(r2.evs, [])
            isFixed(r2)
            checkLogs()
        })

        it('尚未量得寬度(隱藏中掛載)時之遮蔽樣式: 四個選項皆未給與afloatByFix者不加, 開Hide、Show、Float任一者加, 量得後移除', async function() {
            //修前: 紅(未有遮蔽). R-DA-0, R-DA-6
            let opacity = (page) => page.evaluate(() => document.querySelector('#tgt').firstElementChild.style.opacity)
            //一律value為false: 開啟時亦會判定(afloatByFix者即量得), 遮蔽與否須在從未開啟之下看
            for (let [props, expected] of [[{}, ''], [{ autoSwitchToFix: true }, ''], [{ ...ALL, afloatByFix: true }, ''], [HIDE, '0'], [SHOW, '0'], [FLOAT, '0']]) {
                let page = await open(W, { show: false, value: false, props })
                await nextFrames(page)
                await settled(page, { state: 'hidden' })
                assert.equal(await opacity(page), expected, `隱藏中 ${JSON.stringify(props)}`)
                await setVm(page, { show: true })
                await settled(page, { win: W })
                assert.equal(await opacity(page), '', `顯示後 ${JSON.stringify(props)}`)
                checkLogs()
            }
        })

        it('以afloat=true明確指定之浮動, 開Float與Fix以窄寬掛載再變寬、關閉再開啟: 維持浮動, 不發事件', async function() {
            //修前: 綠. R-DA-5
            let page = await open(N, { afloat: true, props: FLOAT_FIX })
            let r1 = await settled(page, { state: 'opened', win: N })
            isFloated(r1)
            await setWidth(page, W)
            let r2 = await settled(page)
            isFloated(r2, W)
            await userClose(page)
            await userOpen(page)
            let r3 = await probe(page)
            assert.deepEqual(r3.evs, [])
            isFloated(r3, W)
            checkLogs()
        })

    })


    describe('回復佔版後由呼叫端指定之浮動', function() {

        it('父層不回寫afloat之Float與Fix: 回復佔版後呼叫端改給afloat=true, 再窄再寬仍維持浮動, 不發事件', async function() {
            //修前: 紅(初次不浮動). R-DA-5(由組件造成之記錄於回復佔版時清除)
            let page = await open(N, { bindAfloat: false, props: FLOAT_FIX })
            await settled(page, { n: 1, state: 'opened' })
            await setWidth(page, W)
            let r1 = await settled(page, { n: 2 })
            assert.deepEqual(r1.evs, ['afloat:true', 'afloat:false'])
            isFixed(r1)
            await setVm(page, { afloat: true })
            isFloated(await settled(page), W)
            for (let width of [N, W]) {
                await setWidth(page, width)
                let r = await settled(page)
                assert.deepEqual(r.evs, ['afloat:true', 'afloat:false'], `寬${width}`)
                isFloated(r, width)
            }
            checkLogs()
        })

    })


    describe('afloatByFix: 依視窗寬判定', function() {

        for (let width of ['100vw', '500px']) {
            it(`組件寬為${width}, 視窗寬、窄、寬: 改為浮動再回復佔版`, async function() {
                //修前: 100vw綠, 500px紅(組件寬不變而無方向). R-DA-2, R-DA-6
                let page = await open(W, { rootStyle: `width:${width}; height:500px;`, props: { ...FLOAT_FIX, afloatByFix: true } })
                await settled(page, { state: 'opened', win: W })
                await setWidth(page, N)
                let r1 = await settled(page, { n: 1 })
                assert.deepEqual(r1.evs, ['afloat:true'])
                isFloated(r1, width === '500px' ? 500 : N)
                await setWidth(page, W)
                let r2 = await settled(page, { n: 2 })
                assert.deepEqual(r2.evs, ['afloat:true', 'afloat:false'])
                isFixed(r2, width === '500px' ? 500 : W)
                checkLogs()
            })
        }

        it('根元素高0而只作浮層, afloat=true: 以窄寬掛載看得見抽屜, 不發事件', async function() {
            //修前: 綠. R-DA-6(不得遮蔽永無尺寸事件者)
            let page = await open(N, { afloat: true, rootStyle: 'width:100%; height:0px;', props: { ...FLOAT_FIX, afloatByFix: true } })
            let r = await settled(page, { state: 'opened' })
            assert.deepEqual(r.evs, [])
            assert.equal(r.drawerSeen, true)
            checkLogs()
        })

        it('根元素高0而只作浮層, afloat=false: 以窄寬掛載改為浮動且看得見抽屜', async function() {
            //修前: 紅. R-DA-1(視窗寬與組件是否可見無關)
            let page = await open(N, { rootStyle: 'width:100%; height:0px;', props: { ...FLOAT_FIX, afloatByFix: true } })
            let r = await settled(page, { n: 1, state: 'opened' })
            assert.deepEqual(r.evs, ['afloat:true'])
            assert.equal(r.drawerSeen, true)
            assert.equal(r.overlay, 0.45)
            checkLogs()
        })

        it('Show而使用者已關閉, 執行中改afloatByFix(組件寬900, 視窗寬1200)後只改視窗高: 不發事件, 維持關閉', async function() {
            //修前: 綠. R-DA-2(量測對象改變後第一次量測只更新前次寬度)
            let page = await open(W, { rootStyle: 'width:900px; height:500px;', props: SHOW })
            await settled(page, { state: 'opened', win: W })
            await userClose(page)
            await setProps(page, { afloatByFix: true })
            await setHeight(page, 650)
            await setHeight(page, 600)
            let r = await settled(page)
            assert.deepEqual(r.evs, [])
            isClosed(r, 900)
            checkLogs()
        })

    })


    describe('右側抽屜(from-right)', function() {

        it('以窄寬掛載: 改為浮動', async function() {
            //修前: 紅. R-DA-1
            let page = await open(N, { props: { ...FLOAT_FIX, mode: 'from-right' } })
            let r = await settled(page, { n: 1, state: 'opened' })
            assert.deepEqual(r.evs, ['afloat:true'])
            isFloated(r)
            checkLogs()
        })

        it('寬、窄、寬: 改為浮動再回復佔版', async function() {
            //修前: 綠. R-DA-1
            let page = await open(W, { props: { ...FLOAT_FIX, mode: 'from-right' } })
            await settled(page, { state: 'opened', win: W })
            await setWidth(page, N)
            let r1 = await settled(page, { n: 1 })
            isFloated(r1)
            await setWidth(page, W)
            let r2 = await settled(page, { n: 2 })
            assert.deepEqual(r2.evs, ['afloat:true', 'afloat:false'])
            isFixed(r2)
            assert.equal(r2.contentLeft, 0)
            assert.equal(r2.drawerRight, W)
            checkLogs()
        })

    })


    describe('首幀: 初次判定造成之版面改變不經過場', function() {

        //各情境: 掛載後(先隱藏者待抽屜開啟並靜止後)顯示, 至落定為止之每一可見幀
        let cases = [
            { name: '以窄寬掛載Float', width: N, cfg: { props: FLOAT }, final: 'opened', evs: ['afloat:true'], content: N },
            { name: '以窄寬掛載Hide', width: N, cfg: { props: HIDE }, final: 'hidden', evs: ['input:false'], content: N },
            { name: '以寬版掛載Show(value=false)', width: W, cfg: { value: false, props: SHOW }, final: 'opened', evs: ['input:true'], content: 800 },
            { name: '先以高0之巢狀掛載Float', width: N, cfg: { layout: 'nested', props: FLOAT }, final: 'opened', evs: ['afloat:true'], content: N },
            { name: '先以高0之巢狀掛載Hide', width: N, cfg: { layout: 'nested', props: HIDE }, final: 'hidden', evs: ['input:false'], content: N },
            { name: '先以高0之巢狀掛載Show(value=false)', width: W, cfg: { layout: 'nested', value: false, props: SHOW }, final: 'opened', evs: ['input:true'], content: 800 },
            { name: '隱藏中掛載, 待抽屜開啟後才顯示Hide', width: N, cfg: { show: false, props: HIDE }, final: 'hidden', evs: ['input:false'], content: N },
            { name: '隱藏中掛載, 待抽屜開啟後才顯示Float', width: N, cfg: { show: false, props: FLOAT }, final: 'opened', evs: ['afloat:true'], content: N, overlay: 0.45 },
            { name: 'afloatByFix以窄寬掛載Hide', width: N, cfg: { props: { ...HIDE, afloatByFix: true } }, final: 'hidden', evs: ['input:false'], content: N },
            { name: 'afloatByFix於隱藏中掛載Hide後顯示', width: N, cfg: { show: false, props: { ...HIDE, afloatByFix: true } }, final: 'hidden', evs: ['input:false'], content: N },
        ]

        for (let c of cases) {
            for (let k = 1; k <= REPEAT; k++) {
                it(`${c.name}: 每一可見幀之內容區寬皆為判定後之寬度${c.final === 'hidden' ? ', 抽屜不在任何一幀出現' : ''}${REPEAT > 1 ? `(第${k}次)` : ''}`, async function() {
                    //修前: 紅. R-DA-6
                    let page = await open(c.width, c.cfg, { frames: true })
                    if (c.cfg.show === false) {
                        await nextFrames(page)
                        await settled(page, c.cfg.props.afloatByFix ? { n: 1, state: 'hidden' } : { state: 'opened' }) //不可見期間已開啟(afloatByFix者掛載時即已判定)
                        assert.equal((await page.evaluate(() => window.frames)).length, 0, '前提: 尚無可見幀')
                        await setVm(page, { show: true })
                    }
                    let r = await settled(page, { n: 1, state: c.final, win: c.width })
                    let fs = await page.evaluate(() => window.frames)
                    let info = `evs=${JSON.stringify(r.evs)}, 內容區寬=${JSON.stringify([...new Set(fs.map((f) => f.contentWidth))])}, 抽屜右緣=${JSON.stringify([...new Set(fs.map((f) => f.drawerRight))])}`
                    assert.ok(fs.length > 0, '須有可見幀')
                    assert.deepEqual([...new Set(fs.map((f) => f.contentWidth))], [c.content], info)
                    if (c.final === 'hidden') {
                        assert.deepEqual([...new Set(fs.map((f) => f.drawerRight))], [0], info)
                    }
                    if (c.overlay !== undefined) {
                        assert.deepEqual([...new Set(fs.map((f) => f.overlay))], [c.overlay], '已開啟者之半透明層立即到位')
                    }
                    assert.deepEqual(r.evs, c.evs)
                    assert.equal(r.state, c.final)
                    checkLogs()
                })
            }
        }

        let slides = [
            { name: '以窄寬掛載Float', width: N, cfg: { props: FLOAT }, right: N },
            { name: '以寬版掛載Show(value=false)', width: W, cfg: { value: false, props: SHOW }, right: 400 },
        ]
        for (let c of slides) {
            for (let k = 1; k <= REPEAT; k++) {
                it(`${c.name}: 抽屜本體仍滑入${REPEAT > 1 ? `(第${k}次)` : ''}`, async function() {
                    //修前: 綠. R-DA-6(掛載時開啟之滑入照舊)
                    let page = await open(c.width, c.cfg, { frames: true })
                    let r = await settled(page, { state: 'opened', win: c.width })
                    let rights = (await page.evaluate(() => window.frames)).map((f) => f.drawerRight)
                    assert.equal(r.drawerRight, c.right)
                    assert.ok(rights.some((x) => x > 0 && x < c.right), `抽屜右緣須有滑入途中之幀: ${JSON.stringify([...new Set(rights)])}`)
                    checkLogs()
                })
            }
        }

        //高負載下之兩種先後, 以注入重現而不靠時間差: 解除暫停過場晚於設定滑入終點(requestAnimationFrame之回呼延後); 設定滑入終點時尚未繪製過(該計時改於同一輪微任務內執行)
        let orders = [
            {
                name: '解除暫停過場晚於設定滑入終點',
                inject: () => {
                    let ori = window.requestAnimationFrame.bind(window)
                    window.requestAnimationFrame = (f) => ori(() => setTimeout(() => f(performance.now()), 100))
                },
            },
            {
                name: '設定滑入終點時尚未繪製過',
                inject: () => {
                    let ori = window.setTimeout.bind(window)
                    window.injected = 0
                    window.setTimeout = (f, ms, ...args) => {
                        if (/effAni4Translate/.test(String(f))) {
                            window.injected++
                            return window.vm.$nextTick(f)
                        }
                        return ori(f, ms, ...args)
                    }
                },
            },
        ]
        for (let c of orders) {
            it(`以寬版掛載Show(value=false)而${c.name}: 抽屜本體仍滑入`, async function() {
                //修前: 前者綠(無暫停過場), 後者紅(無起點而不滑入). R-DA-6(初次由autoSwitchToShow開啟者抽屜本體照常滑入)
                let page = await open(W, null)
                await page.evaluate(c.inject)
                await page.evaluate((cfg) => {
                    window.startFrames()
                    window.mountCase(cfg)
                }, { value: false, props: SHOW })
                let r = await settled(page, { n: 1, state: 'opened', win: W })
                assert.deepEqual(r.evs, ['input:true'])
                assert.notEqual(await page.evaluate(() => window.injected), 0, '前提: 注入已生效')
                let rights = (await page.evaluate(() => window.frames)).map((f) => f.drawerRight)
                assert.equal(r.drawerRight, 400)
                assert.ok(rights.some((x) => x > 0 && x < 400), `抽屜右緣須有滑入途中之幀: ${JSON.stringify([...new Set(rights)])}`)
                checkLogs()
            })
        }

        it('以寬版掛載Show(value=false): state成為opened當下抽屜本體已滑入完成, 沒有進行中之過場', async function() {
            //修前: 綠. R-DA-6(暫停過場只使收合視為過場已結束, 開啟者仍待滑入完成才落定)
            let page = await open(W, { value: false, props: SHOW })
            let r = await settled(page, { n: 1, state: 'opened' })
            assert.deepEqual(r.evs, ['input:true'])
            assert.deepEqual(await page.evaluate(() => window.atOpened), [0])
            checkLogs()
        })

        it('初次以外之切換照常過場: 以窄寬掛載Float與Fix後變寬, 內容區寬有過場途中之幀', async function() {
            //修前: 紅(初次不浮動, 其後無由組件造成之浮動可回復). R-DA-6(暫停過場只限初次)
            //抽屜寬取200而小於窄寬: 大於窄寬者, 抽屜寬受組件寬所限而於相鄰兩次尺寸事件間改變, 不過場亦有中間值而無法分辨
            let page = await open(N, { props: { ...FLOAT_FIX, drawerWidth: 200 } })
            await settled(page, { n: 1, state: 'opened' })
            await page.evaluate(() => window.startFrames())
            await setWidth(page, W)
            let r = await settled(page, { n: 2 })
            assert.deepEqual(r.evs, ['afloat:true', 'afloat:false'])
            let ws = (await page.evaluate(() => window.frames)).map((f) => f.contentWidth)
            assert.ok(ws.some((x) => x > W - 200 && x < W), `內容區寬=${JSON.stringify([...new Set(ws)])}`)
            assert.equal(r.contentWidth, W - 200)
            checkLogs()
        })

        it('初次判定收合者, 兩個穩定訊號皆未到時亦不經逾時兜底即落定', async function() {
            //修前: 紅(初次不收合). R-DA-6. 略過過場時無過場事件, 另使穩定偵測無效, 落定不得依賴兩者; 兜底為settleState對抽屜本體取進行中之過場(不帶引數之getAnimations)
            let page = await open(N, null)
            await page.evaluate(() => {
                window.fallbacks = 0
                let ori = Element.prototype.getAnimations
                Element.prototype.getAnimations = function(...args) {
                    if (args.length === 0) {
                        window.fallbacks++
                    }
                    return ori.apply(this, args)
                }
                window.mountCase({ props: { autoSwitchToHide: true } })
                let d = window.getDrawer()
                d.$watch('drawerStable', () => {
                    d.drawerStable = false
                }, { sync: true })
                d.drawerStable = false
            })
            let r = await settled(page, { n: 1, state: 'hidden' })
            assert.deepEqual(r.states, ['hidden', 'hiding', 'hidden'])
            assert.equal(await page.evaluate(() => window.fallbacks), 0, '不得走到逾時兜底')
            checkLogs()
        })

    })


    describe('落定之逾時兜底', function() {

        //openFallback, 使兩個穩定訊號皆無效, 並以替身代替抽屜本體進行中之過場, 開啟後走到兜底而起等候過場之3秒計時器;
        //  held為false時替身之過場已結束, 為true時由window.finish()結束; window.waits記3秒計時器之起數與未清除者, fire()使其立即到期
        let openFallback = async (held) => {
            let page = await open(W, null)
            await page.evaluate(() => {
                window.mountCase({ value: false })
            })
            await settled(page, { state: 'hidden' })
            await page.evaluate((held) => {
                window.fallbacks = 0
                let finished = new Promise((resolve) => {
                    window.finish = resolve
                })
                if (!held) {
                    window.finish()
                }
                let ori = Element.prototype.getAnimations
                Element.prototype.getAnimations = function(...args) {
                    if (args.length === 0 && window.states[window.states.length - 1] === 'opening') {
                        window.fallbacks++
                        return [{ transitionProperty: 'transform', finished }]
                    }
                    return ori.apply(this, args)
                }
                let d = window.getDrawer()
                for (let key of ['drawerStable', 'drawerTransitionDone']) {
                    d.$watch(key, () => {
                        d[key] = false
                    }, { sync: true })
                }
                window.waits = { made: 0, left: new Set(), fire: null }
                let set = window.setTimeout
                let clear = window.clearTimeout
                window.setTimeout = (f, ms, ...args) => {
                    let id = set(() => {
                        window.waits.left.delete(id)
                        f(...args)
                    }, ms)
                    if (ms === 3000) {
                        window.waits.made++
                        window.waits.left.add(id)
                        window.waits.fire = () => {
                            window.clearTimeout(id)
                            f(...args)
                        }
                    }
                    return id
                }
                window.clearTimeout = (id) => {
                    window.waits.left.delete(id)
                    clear(id)
                }
            }, held)
            await setVm(page, { drawer: true })
            return page
        }

        //getFallback, 目前之狀態與計時器
        let getFallback = (page) => page.evaluate(() => ({ states: window.states.slice(-2), fallbacks: window.fallbacks, made: window.waits.made, left: window.waits.left.size }))

        //waiting, 等3秒計時器已起, 再經兩幀後取值: 未等候過場者此時已落定
        let waiting = async (page) => {
            await page.waitForFunction(() => window.waits.made === 1, null, { timeout: WAIT_MS, polling: 'raf' })
            await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
            return await getFallback(page)
        }

        it('兩個穩定訊號皆未到而過場已結束者: 落定為opened, 等候過場之3秒計時器隨即清除', async function() {
            //修前: 紅(計時器留至3秒到期)
            let page = await openFallback(false)
            await reach(page, { state: 'opened' })
            let r = await getFallback(page)
            assert.deepEqual(r.states, ['opening', 'opened'])
            assert.ok(r.fallbacks >= 1 && r.made === 1, `前提: 已走到兜底並起計時器 ${JSON.stringify(r)}`)
            assert.equal(r.left, 0)
            checkLogs()
        })

        it('兩個穩定訊號皆未到而過場仍在進行者: 等其結束才落定為opened, 計時器隨即清除', async function() {
            //修前: 紅(計時器留至3秒到期)
            let page = await openFallback(true)
            let r = await waiting(page)
            assert.equal(r.states[1], 'opening')
            assert.equal(r.left, 1)
            await page.evaluate(() => window.finish())
            await reach(page, { state: 'opened' })
            r = await getFallback(page)
            assert.deepEqual(r.states, ['opening', 'opened'])
            assert.equal(r.left, 0)
            checkLogs()
        })

        it('兩個穩定訊號皆未到而過場逾3秒未結束者: 計時器到期即落定為opened', async function() {
            //修前修後皆綠(行為不變)
            let page = await openFallback(true)
            let r = await waiting(page)
            assert.equal(r.states[1], 'opening')
            await page.evaluate(() => window.waits.fire())
            await reach(page, { state: 'opened' })
            r = await getFallback(page)
            assert.deepEqual(r.states, ['opening', 'opened'])
            checkLogs()
        })

    })


    describe('無效之屬性值', function() {

        for (let [name, v] of [['null', null], ['NaN', NaN], ['\'abc\'', 'abc']]) {
            it(`switchWidth為${name}: 視同未給而取340(340為寬, 339為窄)`, async function() {
                //修前: 紅. R-DA-7
                let page = await open(W, { props: { ...FLOAT, drawerWidth: 200, switchWidth: v } })
                await settled(page, { state: 'opened', win: W })
                await setWidth(page, 340)
                let r1 = await settled(page)
                assert.deepEqual(r1.evs, [])
                assert.equal(r1.contentWidth, 140)
                await setWidth(page, 339)
                let r2 = await settled(page, { n: 1 })
                assert.deepEqual(r2.evs, ['afloat:true'])
                isFloated(r2, 339)
                checkLogs(v === 'abc' ? ['switchWidth'] : [])
            })
        }

        it('switchWidth為數字字串\'800\': 轉為數字後使用', async function() {
            //修前: 綠. R-DA-7
            let page = await open(W, { props: { ...FLOAT, switchWidth: '800' } })
            await settled(page, { state: 'opened', win: W })
            await setWidth(page, 800)
            assert.deepEqual((await settled(page)).evs, [])
            await setWidth(page, 799)
            let r = await settled(page, { n: 1 })
            assert.deepEqual(r.evs, ['afloat:true'])
            isFloated(r, 799)
            checkLogs(['switchWidth'])
        })

        it('autoSwitchToFloat為\'false\': 視為未開啟, 不發事件', async function() {
            //修前: 紅. R-DA-7(只有true才算開啟)
            let page = await open(W, { props: { autoSwitchToFloat: 'false' } })
            await settled(page, { state: 'opened', win: W })
            await setWidth(page, N)
            let r = await settled(page)
            assert.deepEqual(r.evs, [])
            assert.equal(r.contentWidth, 0, '維持佔版')
            checkLogs(['autoSwitchToFloat'])
        })

        it('autoSwitchToHide為\'false\': 視為未開啟, 變窄不收合, 且不限制autoSwitchToShow只恢復由組件收合者', async function() {
            //修前: 紅. R-DA-7, R-DA-8
            let page = await open(W, { props: { ...SHOW, autoSwitchToHide: 'false', drawerWidth: 200 } })
            await settled(page, { state: 'opened', win: W })
            await setWidth(page, 500)
            let r1 = await settled(page)
            assert.deepEqual(r1.evs, [])
            await userClose(page)
            await setWidth(page, W)
            let r2 = await settled(page, { n: 1, state: 'opened' })
            assert.deepEqual(r2.evs, ['input:true'])
            checkLogs(['autoSwitchToHide'])
        })

        it('autoSwitchToShow、autoSwitchToFix為\'false\': 視為未開啟', async function() {
            //修前: 紅. R-DA-7
            let page = await open(N, { props: { ...FLOAT, autoSwitchToShow: 'false', autoSwitchToFix: 'false' } })
            await settled(page, { n: 1, state: 'opened' })
            await setWidth(page, W)
            let r1 = await settled(page)
            assert.deepEqual(r1.evs, ['afloat:true'], '不回復佔版')
            await userClose(page)
            await setWidth(page, N)
            await setWidth(page, W)
            let r2 = await settled(page)
            assert.deepEqual(r2.evs, ['afloat:true'], '不自動開啟')
            isClosed(r2, W)
            checkLogs(['autoSwitchToShow', 'autoSwitchToFix'])
        })

    })

})
