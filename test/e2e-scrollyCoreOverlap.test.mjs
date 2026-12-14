import assert from 'assert'
import path from 'path'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-scrollyCoreOverlap: WPanelScrollyCore捲動值多次更新重疊時以最後一次為準之真瀏覽器測試(規則帳本九之9.1站點、9.2規則R-LW-*)
//  成因一: 首次渲染時divShell與divBar尚未存在, 以初始scrollTop呼叫之updateScrollTop須等待(輪詢週期20ms)才寫入DOM; 其間掛載後隨即改scrollTop之更新因實體元素已存在而先完成, 其後先前之更新後到, 把舊值寫回DOM並由scroll事件發出update:scrollTop, 使終態為舊值
//  成因二: 同一段等待期間, 尺寸偵測(resizePanel、resizeShell)以未套用之divShell.scrollTop(0)發出update:scrollTop, 父層(.sync)收到後把給定之初始值改成0, 其回寫又使較晚之更新取代等待中之初始值更新;
//          只加代號(最後一次為準)而不處理成因二時, 「初始scrollTop=200且不再改」之單次案由綠轉紅(終態0), 故待套用之scrollTop與目前divShell.scrollTop不同時, 尺寸偵測不發出
//  測試頁(test/tools/e2e-entry-scrollyCoreOverlap.mjs)以真src打包; 以頁內之捲動與update:scrollTop事件記錄最近變動時刻, 以「一段時間無變動」判定已靜止(事件為同步依據, 不以固定睡眠判定)
//  單次更新不變之回歸案(只給一個值、先後兩次不重疊之更新、真滑鼠滾輪、設定divBar)於修前亦須為綠, 證明修正只改變「多次更新重疊」與「首次渲染之自發發出」之結果
//  閘控案: 「待套用」期間之長短與先後取決於真實之輪詢時序, 難以決定性重現, 故另以替身waitFun(test/tools/e2e-stub-waitFun.mjs, 依呼叫序號等閘門放行或拒絕)打包第二份測試頁,
//          由測試以事件(閘門、resize事件、update:scrollTop事件)決定性地排定「某次更新仍在等待、此時發生尺寸偵測」與「較晚之更新先完成、較早者後到」等情境
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(修前副本、變異副本), 預設工作區之src, 不改動工作區


let NAME = 'e2e-scrollyCoreOverlap'
let NAME_GATE = 'e2e-scrollyCoreOverlapGate'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null
//等靜止之上限(ms), 只影響失敗多久才報
let WAIT_MS = Number(process.env.W_WAIT_MS) > 0 ? Number(process.env.W_WAIT_MS) : 15000
//靜止判定: 最近一次變動後須無任何變動之時間(ms), 須長於輪詢週期(20ms)與其後之捲動事件
let QUIET_MS = 600


describe(NAME, function() {
    this.timeout(180000)

    let bundle = ''
    let bundleGate = ''
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-scrollyCoreOverlap.mjs', { srcDir: SRC })
        bundleGate = await bundleEntry(NAME_GATE, 'test/tools/e2e-entry-scrollyCoreOverlap.mjs', {
            srcDir: SRC,
            alias: { 'wsemi/src/waitFun.mjs$': path.resolve('test/tools/e2e-stub-waitFun.mjs') },
        })
    })
    after(function() {
        removeBundle(NAME)
        removeBundle(NAME_GATE)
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

    //hostW, 元件根元素目前寬度(px), triggerResize每次減20
    let hostW = 300

    //mount, 開頁並掛載情境; opt.gates為呼叫序號陣列時改用替身waitFun之測試頁, 並於掛載前為各序號建閘門(閘控案)
    let mount = async (cfg, opt = {}) => {
        let useGate = Array.isArray(opt.gates)
        let { page, logs } = await openPage(browser, useGate ? bundleGate : bundle, { viewport: { width: 800, height: 600 } })
        curLogs = logs
        hostW = 300
        if (useGate) {
            await page.evaluate((list) => window.prepareGates(list), opt.gates)
        }
        await page.evaluate((c) => window.mountCase(c), cfg)
        return page
    }

    //waitQuiet, 等畫面捲動與update:scrollTop皆靜止(自最近一次變動起QUIET_MS內無任何變動)
    let waitQuiet = async (page) => {
        await page.waitForFunction((q) => performance.now() - window.lastChangeAt >= q, QUIET_MS, { timeout: WAIT_MS, polling: 'raf' })
    }

    //waitEmitted, 等父層累計收到之update:scrollTop達n筆(事件同步, 真滑鼠滾輪之捲動於輸入後才發生, 不可只以靜止判定)
    let waitEmitted = async (page, n) => {
        await page.waitForFunction((k) => window.emitted.length >= k, n, { timeout: WAIT_MS, polling: 'raf' })
    }

    //viewOf, 讀目前畫面事實
    let viewOf = async (page) => {
        return await page.evaluate(() => window.readView())
    }

    //waitEmittedValue, 等父層已收到值為v之update:scrollTop(事件同步)
    let waitEmittedValue = async (page, v) => {
        await page.waitForFunction((x) => window.emitted.includes(x), v, { timeout: WAIT_MS, polling: 'raf' })
    }

    //以下為閘控案(opt.gates)之輔助
    //waitGate, 等替身waitFun之紀錄達條件: calls為已呼叫次數下限, done與failed為須已正常返回與已拒絕之呼叫序號
    let waitGate = async (page, cond) => {
        await page.waitForFunction((c) => {
            let i = window.waitInfo()
            return (c.calls === undefined || i.calls >= c.calls) &&
                (c.done === undefined || c.done.every((k) => i.done.includes(k))) &&
                (c.failed === undefined || c.failed.every((k) => i.failed.includes(k)))
        }, cond, { timeout: WAIT_MS, polling: 'raf' })
    }

    //releaseGate, 放行(resolve)或拒絕(reject)第k次呼叫之等待
    let releaseGate = async (page, k, mode = 'resolve') => {
        await page.evaluate((a) => window.gate(a[0], a[1]), [k, mode])
    }

    //triggerResize, 先等首次尺寸偵測靜止, 再改變元件根元素寬度使尺寸偵測(resizePanel與resizeShell)各至少再發生一次, 等其resize事件(發出於是否發出update:scrollTop之決定之後)皆到並靜止; 回傳改變前之合併時序長度t0, 供resizeFlags只看其後之尺寸偵測
    let triggerResize = async (page) => {
        await waitQuiet(page)
        let t0 = (await page.evaluate(() => window.readTimeline())).length
        let c0 = await page.evaluate(() => window.resizeCounts())
        hostW -= 20 //每次取不同寬度(不回到先前寬度, 避免被尺寸偵測視為來回抖動而不回報)
        await page.evaluate((w) => window.resizeCore(w), hostW)
        try {
            await page.waitForFunction((c) => {
                let n = window.resizeCounts()
                return n.panel > c.panel && n.shell > c.shell
            }, c0, { timeout: WAIT_MS, polling: 'raf' })
        }
        catch (err) {
            let tl = await page.evaluate(() => window.readTimeline())
            throw new Error(`改變尺寸後panel與shell之尺寸偵測未各發生一次, 寬度=${hostW}, 起始resize計數=${JSON.stringify(c0)}, 合併時序(自t0)=${JSON.stringify(tl.slice(t0))}`, { cause: err })
        }
        await waitQuiet(page)
        return t0
    }

    //resizeFlags, 自合併時序t0起各次尺寸偵測是否發出update:scrollTop(依處理函數分panel與shell): 處理函數於同一同步呼叫內先發出update:scrollTop(未被遮蔽時)再發出resize,
    //  故某筆resize之前一筆為update:scrollTop即該次有發出; 只用於期間內無捲動事件之案(捲動事件亦會產生update:scrollTop而混淆)
    let resizeFlags = async (page, t0) => {
        let tl = await page.evaluate(() => window.readTimeline())
        let r = { panel: [], shell: [] }
        for (let i = t0; i < tl.length; i++) {
            if (tl[i].startsWith('r:')) {
                r[tl[i].slice(2)].push(i > 0 && tl[i - 1].startsWith('u:'))
            }
        }
        return r
    }

    //loneEmits, 自合併時序t0起之update:scrollTop中, 非由尺寸偵測處理函數所發出者(尺寸偵測之發出緊接其resize事件, 見resizeFlags)之值(依序), 用於辨識補發; 只用於無捲動事件之案
    let loneEmits = async (page, t0) => {
        let tl = await page.evaluate(() => window.readTimeline())
        let r = []
        for (let i = t0; i < tl.length; i++) {
            if (tl[i].startsWith('u:') && !(i + 1 < tl.length && tl[i + 1].startsWith('r:'))) {
                r.push(Number(tl[i].slice(2)))
            }
        }
        return r
    }

    //timelineLen, 目前合併時序之長度
    let timelineLen = async (page) => {
        return (await page.evaluate(() => window.readTimeline())).length
    }

    describe('多次更新重疊: 以最後一次為準(規則帳本9.2 R-LW-TAG)', function() {

        it('初始scrollTop=0, 掛載後於$nextTick內改為200: 終態捲動量為200, 遲到之0不得寫回', async function() {
            let page = await mount({ initTop: 0, afterMount: 200 })
            await waitQuiet(page)
            let r = await viewOf(page)
            assert.strictEqual(r.offset, 200, `捲動量=${r.offset}, 父層scrollTop=${r.vmTop}, update:scrollTop序列=${JSON.stringify(r.emitted)}`)
            assert.strictEqual(r.vmTop, 200)
            assert.strictEqual(r.emitted.includes(0), false, `不得發出遲到之0, update:scrollTop序列=${JSON.stringify(r.emitted)}`)
            assert.strictEqual(r.emitted[r.emitted.length - 1], 200)
            checkLogs()
        })

        it('初始scrollTop=200, 掛載後於$nextTick內改為0: 終態捲動量為0, 遲到之200不得寫回', async function() {
            let page = await mount({ initTop: 200, afterMount: 0 })
            await waitQuiet(page)
            let r = await viewOf(page)
            assert.strictEqual(r.offset, 0, `捲動量=${r.offset}, 父層scrollTop=${r.vmTop}, update:scrollTop序列=${JSON.stringify(r.emitted)}`)
            assert.strictEqual(r.vmTop, 0)
            assert.strictEqual(r.emitted.includes(200), false, `不得發出遲到之200, update:scrollTop序列=${JSON.stringify(r.emitted)}`)
            checkLogs()
        })

        it('初始scrollTop=200, 掛載後於$nextTick內改為300(兩值皆非0): 終態捲動量為300, 遲到之200不得寫回', async function() {
            let page = await mount({ initTop: 200, afterMount: 300 })
            await waitQuiet(page)
            let r = await viewOf(page)
            assert.strictEqual(r.offset, 300, `捲動量=${r.offset}, 父層scrollTop=${r.vmTop}, update:scrollTop序列=${JSON.stringify(r.emitted)}`)
            assert.strictEqual(r.vmTop, 300)
            assert.strictEqual(r.emitted.includes(200), false, `不得發出遲到之200, update:scrollTop序列=${JSON.stringify(r.emitted)}`)
            assert.strictEqual(r.emitted[r.emitted.length - 1], 300)
            checkLogs()
        })

        it('順序正常: 已掛載且靜止後, 於連續兩個tick各改一次(300再50), 終態為50(較早者先完成, 結果與修前相同)', async function() {
            let page = await mount({ initTop: 0 })
            await waitQuiet(page)
            await page.evaluate(async () => {
                await window.setTwoTicks(300, 50)
            })
            await waitQuiet(page)
            let r = await viewOf(page)
            assert.strictEqual(r.offset, 50, `捲動量=${r.offset}, 父層scrollTop=${r.vmTop}, update:scrollTop序列=${JSON.stringify(r.emitted)}`)
            assert.strictEqual(r.vmTop, 50)
            assert.strictEqual(r.emitted[r.emitted.length - 1], 50)
            checkLogs()
        })

    })

    describe('單次更新(回歸: 修正不改變單次更新之結果與事件)', function() {

        it('初始scrollTop=200且不再改: 終態捲動量為200(須等待實體元素出現才套用, 不被首次渲染之尺寸偵測改回0)', async function() {
            let page = await mount({ initTop: 200 })
            await waitQuiet(page)
            let r = await viewOf(page)
            assert.strictEqual(r.offset, 200, `捲動量=${r.offset}, update:scrollTop序列=${JSON.stringify(r.emitted)}`)
            assert.strictEqual(r.vmTop, 200)
            assert.strictEqual(r.emitted[r.emitted.length - 1], 200)
            checkLogs()
        })

        it('初始scrollTop=0, 靜止後(不重疊)改為300再改為50: 各次終態捲動量依序為300與50, 各發出恰1次update:scrollTop', async function() {
            let page = await mount({ initTop: 0 })
            await waitQuiet(page)
            let n0 = (await viewOf(page)).emitted.length
            await page.evaluate(() => window.setTop(300))
            await waitQuiet(page)
            let r1 = await viewOf(page)
            assert.strictEqual(r1.offset, 300, `捲動量=${r1.offset}, update:scrollTop序列=${JSON.stringify(r1.emitted)}`)
            assert.deepStrictEqual(r1.emitted.slice(n0), [300], '外部改值後發出之update:scrollTop須為恰1次且為該值')
            await page.evaluate(() => window.setTop(50))
            await waitQuiet(page)
            let r2 = await viewOf(page)
            assert.strictEqual(r2.offset, 50, `捲動量=${r2.offset}, update:scrollTop序列=${JSON.stringify(r2.emitted)}`)
            assert.strictEqual(r2.vmTop, 50)
            assert.deepStrictEqual(r2.emitted.slice(r1.emitted.length), [50])
            checkLogs()
        })

        it('初始scrollTop=200, 靜止後改為0: 終態捲動量為0, 發出恰1次update:scrollTop(0)', async function() {
            let page = await mount({ initTop: 200 })
            await waitQuiet(page)
            let n0 = (await viewOf(page)).emitted.length
            await page.evaluate(() => window.setTop(0))
            await waitQuiet(page)
            let r = await viewOf(page)
            assert.strictEqual(r.offset, 0, `捲動量=${r.offset}, update:scrollTop序列=${JSON.stringify(r.emitted)}`)
            assert.deepStrictEqual(r.emitted.slice(n0), [0])
            checkLogs()
        })

        it('真滑鼠滾輪(使用者捲動): 每次滾輪恰發出1次update:scrollTop, 值為當下捲動量', async function() {
            let page = await mount({ initTop: 0 })
            await waitQuiet(page)
            let n0 = (await viewOf(page)).emitted.length
            let c = await page.evaluate(() => window.hostCenter())
            await page.mouse.move(c.x, c.y)
            await page.mouse.wheel(0, 100)
            await waitEmitted(page, n0 + 1)
            await waitQuiet(page)
            let r1 = await viewOf(page)
            assert.strictEqual(r1.offset, 100, `捲動量=${r1.offset}, update:scrollTop序列=${JSON.stringify(r1.emitted)}`)
            assert.deepStrictEqual(r1.emitted.slice(n0), [100])
            await page.mouse.wheel(0, 100)
            await waitEmitted(page, n0 + 2)
            await waitQuiet(page)
            let r2 = await viewOf(page)
            assert.strictEqual(r2.offset, 200, `捲動量=${r2.offset}, update:scrollTop序列=${JSON.stringify(r2.emitted)}`)
            assert.deepStrictEqual(r2.emitted.slice(n0), [100, 200])
            assert.strictEqual(r2.vmTop, 200)
            checkLogs()
        })

        it('設定divBar之scrollTop(代替拖曳捲軸, 未走UI: headless無原生捲軸): 面板同步捲動, 發出恰1次update:scrollTop', async function() {
            let page = await mount({ initTop: 0 })
            await waitQuiet(page)
            let n0 = (await viewOf(page)).emitted.length
            await page.evaluate(() => window.setBar(150))
            await waitEmitted(page, n0 + 1)
            await waitQuiet(page)
            let r = await viewOf(page)
            assert.strictEqual(r.offset, 150, `捲動量=${r.offset}, update:scrollTop序列=${JSON.stringify(r.emitted)}`)
            assert.deepStrictEqual(r.emitted.slice(n0), [150])
            assert.strictEqual(r.vmTop, 150)
            checkLogs()
        })

        it('初始scrollTop=5000(超過可捲動範圍600): 終態捲動量夾在最大值600, 父層同步為600, 由捲動事件告知而不補發', async function() {
            let page = await mount({ initTop: 5000 })
            await waitQuiet(page)
            let r = await viewOf(page)
            assert.strictEqual(r.offset, 600, `捲動量=${r.offset}, update:scrollTop序列=${JSON.stringify(r.emitted)}`)
            assert.strictEqual(r.vmTop, 600)
            assert.strictEqual(r.emitted[r.emitted.length - 1], 600)
            assert.deepStrictEqual(await loneEmits(page, 0), [], `套用已改變捲動值, 其後之捲動事件告知父層, 不得另補發, 時序=${JSON.stringify(r.timeline)}`)
            checkLogs()
        })

        it('捲動後(100)改變尺寸: 尺寸偵測之兩個處理函數各發出目前捲動值100(與修前相同)', async function() {
            let page = await mount({ initTop: 0 })
            await waitQuiet(page)
            await page.evaluate(() => window.setTop(100))
            await waitQuiet(page)
            let t0 = await triggerResize(page)
            let f = await resizeFlags(page, t0)
            assert.strictEqual(f.panel.length > 0 && f.shell.length > 0, true, `改變尺寸後panel與shell各須偵測到, 旗標=${JSON.stringify(f)}`)
            assert.strictEqual(f.panel.every((x) => x === true), true, `resizePanel須發出update:scrollTop, 旗標=${JSON.stringify(f)}`)
            assert.strictEqual(f.shell.every((x) => x === true), true, `resizeShell須發出update:scrollTop, 旗標=${JSON.stringify(f)}`)
            let r = await viewOf(page)
            let vals = r.timeline.slice(t0).filter((x) => x.startsWith('u:')).map((x) => Number(x.slice(2)))
            assert.strictEqual(vals.length >= 2 && vals.every((v) => v === 100), true, `尺寸偵測發出之值須為目前捲動值100, 值=${JSON.stringify(vals)}`)
            assert.strictEqual(r.offset, 100)
            assert.strictEqual(r.vmTop, 100)
            checkLogs()
        })

        it('父層不回寫(單向prop)且使用者捲動(滾輪100)後改變尺寸: 尺寸偵測之兩個處理函數各發出目前捲動值100(待套用值於套用後即清除, 與修前相同)', async function() {
            let page = await mount({ initTop: 0, noEcho: true })
            await waitQuiet(page)
            let n0 = (await viewOf(page)).emitted.length
            let c = await page.evaluate(() => window.hostCenter())
            await page.mouse.move(c.x, c.y)
            await page.mouse.wheel(0, 100)
            await waitEmitted(page, n0 + 1)
            await waitQuiet(page)
            let r1 = await viewOf(page)
            assert.strictEqual(r1.offset, 100, `捲動量=${r1.offset}, update:scrollTop序列=${JSON.stringify(r1.emitted)}`)
            assert.strictEqual(r1.vmTop, 0, '父層不回寫, 其scrollTop(傳入之prop)維持初始值0, 故待套用值不會被回寫更新')
            let t0 = await triggerResize(page)
            let f = await resizeFlags(page, t0)
            assert.strictEqual(f.panel.length > 0 && f.shell.length > 0, true, `改變尺寸後panel與shell各須偵測到, 旗標=${JSON.stringify(f)}`)
            assert.strictEqual(f.panel.every((x) => x === true), true, `resizePanel須發出update:scrollTop, 旗標=${JSON.stringify(f)}`)
            assert.strictEqual(f.shell.every((x) => x === true), true, `resizeShell須發出update:scrollTop, 旗標=${JSON.stringify(f)}`)
            let r2 = await viewOf(page)
            let vals = r2.timeline.slice(t0).filter((x) => x.startsWith('u:')).map((x) => Number(x.slice(2)))
            assert.strictEqual(vals.length >= 2 && vals.every((v) => v === 100), true, `尺寸偵測發出之值須為目前捲動值100, 值=${JSON.stringify(vals)}`)
            assert.strictEqual(r2.offset, 100)
            checkLogs()
        })

        it('非首次渲染, 內容過短不可捲動(100px)時外部改scrollTop為200: 捲動量維持0且不發出update:scrollTop(未被遮蔽者不補發, 與修前相同)', async function() {
            let page = await mount({ initTop: 0, contentH: 100 })
            await waitQuiet(page)
            let n0 = (await viewOf(page)).emitted.length
            await page.evaluate(() => window.setTop(200))
            await waitQuiet(page)
            let r = await viewOf(page)
            assert.strictEqual(r.offset, 0, `捲動量=${r.offset}, update:scrollTop序列=${JSON.stringify(r.emitted)}`)
            assert.deepStrictEqual(r.emitted.slice(n0), [], '套用未改變捲動量且無被遮蔽之發出, 不得補發')
            assert.strictEqual(r.vmTop, 200, '父層維持給定值(修前行為)')
            checkLogs()
        })

        it('初始scrollTop=200但內容過短不可捲動(100px): 終態捲動量0, 父層同步為0(與實際畫面一致)', async function() {
            let page = await mount({ initTop: 200, contentH: 100 })
            await waitQuiet(page)
            let r = await viewOf(page)
            assert.strictEqual(r.offset, 0, `捲動量=${r.offset}, update:scrollTop序列=${JSON.stringify(r.emitted)}`)
            assert.strictEqual(r.vmTop, 0, `父層scrollTop須與實際捲動量一致, update:scrollTop序列=${JSON.stringify(r.emitted)}`)
            checkLogs()
        })

    })

    describe('首次渲染之尺寸偵測: 待套用之scrollTop與目前不同時不發出(規則帳本9.4)', function() {

        it('初始scrollTop=200: 父層不得收到尚未套用之0(只收到給定值之回寫)', async function() {
            let page = await mount({ initTop: 200 })
            await waitQuiet(page)
            let r = await viewOf(page)
            assert.strictEqual(r.emitted.includes(0), false, `不得把尚未套用之目前值0回寫父層, update:scrollTop序列=${JSON.stringify(r.emitted)}`)
            assert.strictEqual(r.emitted.every((v) => v === 200), true, `update:scrollTop序列=${JSON.stringify(r.emitted)}`)
            assert.strictEqual(r.emitted.length > 0, true, '套用後之捲動事件須回寫給定值')
            checkLogs()
        })

        it('初始scrollTop=5000(超過範圍): 父層不得收到尚未套用之0', async function() {
            let page = await mount({ initTop: 5000 })
            await waitQuiet(page)
            let r = await viewOf(page)
            assert.strictEqual(r.emitted.includes(0), false, `不得把尚未套用之目前值0回寫父層, update:scrollTop序列=${JSON.stringify(r.emitted)}`)
            checkLogs()
        })

        it('初始scrollTop=0(預設值, 待套用值與目前相同): 尺寸偵測照常發出update:scrollTop(0), 事件不變', async function() {
            let page = await mount({ initTop: 0 })
            await waitQuiet(page)
            let r = await viewOf(page)
            assert.strictEqual(r.emitted.length > 0, true, '預設scrollTop=0時尺寸偵測須照常發出update:scrollTop')
            assert.strictEqual(r.emitted.every((v) => v === 0), true, `update:scrollTop序列=${JSON.stringify(r.emitted)}`)
            assert.strictEqual(r.offset, 0)
            checkLogs()
        })

    })

    describe('閘控: 以替身waitFun決定性地排定「更新仍在等待」之期間(規則帳本9.2 R-LW-TAG、9.4)', function() {

        it('初始scrollTop=200, 更新仍在等待(閘門未放)且發生尺寸偵測: 不得把尚未套用之0回寫父層; 放行後套用200', async function() {
            let page = await mount({ initTop: 200 }, { gates: [0] })
            await waitGate(page, { calls: 1 })
            await triggerResize(page)
            let r1 = await viewOf(page)
            assert.deepStrictEqual(r1.emitted, [], `等待期間不得回寫父層, update:scrollTop序列=${JSON.stringify(r1.emitted)}`)
            assert.strictEqual(r1.offset, 0, '尚未套用, 畫面仍在頂端')
            assert.strictEqual(r1.vmTop, 200, '父層之給定值不得被改')
            await releaseGate(page, 0)
            await waitGate(page, { done: [0] })
            await waitEmitted(page, 1)
            await waitQuiet(page)
            let r2 = await viewOf(page)
            assert.strictEqual(r2.offset, 200, `捲動量=${r2.offset}, update:scrollTop序列=${JSON.stringify(r2.emitted)}`)
            assert.strictEqual(r2.vmTop, 200)
            assert.strictEqual(r2.emitted.every((v) => v === 200), true, `update:scrollTop序列=${JSON.stringify(r2.emitted)}`)
            checkLogs()
        })

        it('初始scrollTop=0(待套用值與目前相同), 更新仍在等待: 尺寸偵測照常發出update:scrollTop(0), 事件與未修前相同', async function() {
            let page = await mount({ initTop: 0 }, { gates: [0] })
            await waitGate(page, { calls: 1 })
            let t0 = await triggerResize(page)
            let f = await resizeFlags(page, t0)
            assert.strictEqual(f.panel.length > 0 && f.shell.length > 0, true, `改變尺寸後panel與shell各須偵測到, 旗標=${JSON.stringify(f)}`)
            assert.strictEqual(f.panel.every((x) => x === true), true, `resizePanel須照常發出update:scrollTop, 旗標=${JSON.stringify(f)}`)
            assert.strictEqual(f.shell.every((x) => x === true), true, `resizeShell須照常發出update:scrollTop, 旗標=${JSON.stringify(f)}`)
            let r = await viewOf(page)
            assert.strictEqual(r.emitted.every((v) => v === 0), true, `update:scrollTop序列=${JSON.stringify(r.emitted)}`)
            assert.strictEqual(r.offset, 0)
            checkLogs()
        })

        it('較晚之更新先完成、較早之更新(已被取代)後到: 後到者不得寫回, 不產生任何捲動事件', async function() {
            let page = await mount({ initTop: 0, afterMount: 200 }, { gates: [0, 1] })
            await waitGate(page, { calls: 2 })
            await releaseGate(page, 1)
            await waitGate(page, { done: [1] })
            await waitEmittedValue(page, 200)
            await waitQuiet(page)
            let r1 = await viewOf(page)
            assert.strictEqual(r1.offset, 200, `捲動量=${r1.offset}, update:scrollTop序列=${JSON.stringify(r1.emitted)}`)
            await releaseGate(page, 0)
            await waitGate(page, { done: [0] })
            await waitQuiet(page)
            let r2 = await viewOf(page)
            assert.strictEqual(r2.offset, 200, `後到之舊更新不得寫回, 捲動量=${r2.offset}, update:scrollTop序列=${JSON.stringify(r2.emitted)}`)
            assert.strictEqual(r2.vmTop, 200)
            assert.deepStrictEqual(r2.emitted, r1.emitted, '後到之舊更新不得造成任何捲動事件')
            checkLogs()
        })

        it('較早之更新(已被取代)先返回、較晚之更新仍在等待: 待套用之值仍為較晚者, 尺寸偵測不發出; 較晚者放行後套用其值', async function() {
            let page = await mount({ initTop: 200, afterMount: 300 }, { gates: [0, 1] })
            await waitGate(page, { calls: 2 })
            await releaseGate(page, 0)
            await waitGate(page, { done: [0] })
            await triggerResize(page)
            let r1 = await viewOf(page)
            assert.deepStrictEqual(r1.emitted, [], `較早者返回後待套用值仍為300, 不得回寫父層, update:scrollTop序列=${JSON.stringify(r1.emitted)}`)
            assert.strictEqual(r1.offset, 0, '被取代之更新不得套用其值')
            await releaseGate(page, 1)
            await waitGate(page, { done: [1] })
            await waitEmitted(page, 1)
            await waitQuiet(page)
            let r2 = await viewOf(page)
            assert.strictEqual(r2.offset, 300, `捲動量=${r2.offset}, update:scrollTop序列=${JSON.stringify(r2.emitted)}`)
            assert.strictEqual(r2.vmTop, 300)
            assert.strictEqual(r2.emitted.every((v) => v === 300), true, `update:scrollTop序列=${JSON.stringify(r2.emitted)}`)
            checkLogs()
        })

        it('初始scrollTop=200但內容過短(無法捲動), 套用完成後: 待套用值已清除, 尺寸偵測回寫目前實際值0', async function() {
            let page = await mount({ initTop: 200, contentH: 100 }, { gates: [0] })
            await waitGate(page, { calls: 1 })
            await triggerResize(page)
            let r0 = await viewOf(page)
            assert.deepStrictEqual(r0.emitted, [], `等待期間不得回寫父層, update:scrollTop序列=${JSON.stringify(r0.emitted)}`)
            let tl0 = await timelineLen(page)
            await releaseGate(page, 0)
            await waitGate(page, { done: [0] })
            await waitEmitted(page, 1)
            await waitQuiet(page)
            let r1 = await viewOf(page)
            assert.deepStrictEqual(await loneEmits(page, tl0), [0], `套用未改變捲動量(內容不可捲動)而與給定值不同, 無捲動事件可告知父層: 恰補發1次目前值0, 與修前終態(父層為0)一致, 時序=${JSON.stringify(r1.timeline)}`)
            assert.strictEqual(r1.vmTop, 0)
            let t0 = await triggerResize(page)
            let f = await resizeFlags(page, t0)
            assert.strictEqual(f.panel.length > 0 && f.shell.length > 0, true, `改變尺寸後panel與shell各須偵測到, 旗標=${JSON.stringify(f)}`)
            assert.strictEqual(f.panel.every((x) => x === true), true, `套用後resizePanel須照常發出update:scrollTop, 旗標=${JSON.stringify(f)}`)
            assert.strictEqual(f.shell.every((x) => x === true), true, `套用後resizeShell須照常發出update:scrollTop, 旗標=${JSON.stringify(f)}`)
            let r2 = await viewOf(page)
            assert.strictEqual(r2.emitted.every((v) => v === 0), true, `update:scrollTop序列=${JSON.stringify(r2.emitted)}`)
            assert.strictEqual(r2.vmTop, 0, '父層與實際畫面一致')
            //遮蔽記錄已重設: 其後(非首次渲染)外部改值而套用未改變捲動值(內容不可捲動)時不得再補發
            let tl1 = await timelineLen(page)
            await page.evaluate(() => window.setTop(300))
            await waitQuiet(page)
            assert.deepStrictEqual(await loneEmits(page, tl1), [], '遮蔽記錄須於清除待套用值時重設, 其後之外部改值不得補發(尺寸偵測之發出不在此列)')
            checkLogs()
        })

        it('最後一次更新之等待失敗(被拒絕): 待套用值清除並補發1次目前實際值0, 其後之尺寸偵測照常發出(此後與未修前相同)', async function() {
            let page = await mount({ initTop: 200 }, { gates: [0] })
            await waitGate(page, { calls: 1 })
            await triggerResize(page)
            let r0 = await viewOf(page)
            assert.deepStrictEqual(r0.emitted, [], `等待期間不得回寫父層, update:scrollTop序列=${JSON.stringify(r0.emitted)}`)
            let tl0 = await timelineLen(page)
            await releaseGate(page, 0, 'reject')
            await waitGate(page, { failed: [0] })
            await waitEmitted(page, 1)
            await waitQuiet(page)
            let r1 = await viewOf(page)
            assert.deepStrictEqual(await loneEmits(page, tl0), [0], `等待失敗後待套用值清除, 被遮蔽之發出以恰補發1次目前值0使父層與實際一致, 時序=${JSON.stringify(r1.timeline)}`)
            assert.strictEqual(r1.vmTop, 0)
            let t0 = await triggerResize(page)
            let f = await resizeFlags(page, t0)
            assert.strictEqual(f.panel.length > 0 && f.shell.length > 0, true, `改變尺寸後panel與shell各須偵測到, 旗標=${JSON.stringify(f)}`)
            assert.strictEqual(f.panel.every((x) => x === true), true, `等待失敗後resizePanel須照常發出update:scrollTop, 旗標=${JSON.stringify(f)}`)
            assert.strictEqual(f.shell.every((x) => x === true), true, `等待失敗後resizeShell須照常發出update:scrollTop, 旗標=${JSON.stringify(f)}`)
            let r = await viewOf(page)
            assert.strictEqual(r.emitted.every((v) => v === 0), true, `update:scrollTop序列=${JSON.stringify(r.emitted)}`)
            assert.strictEqual(r.offset, 0)
            checkLogs()
        })

        it('較早之更新(已被取代)等待失敗、較晚之更新仍在等待: 不得清除較晚者之待套用值, 尺寸偵測不發出; 較晚者放行後套用其值', async function() {
            let page = await mount({ initTop: 200, afterMount: 300 }, { gates: [0, 1] })
            await waitGate(page, { calls: 2 })
            await releaseGate(page, 0, 'reject')
            await waitGate(page, { failed: [0] })
            await triggerResize(page)
            let r1 = await viewOf(page)
            assert.deepStrictEqual(r1.emitted, [], `較早者失敗不得清除較晚者之待套用值, update:scrollTop序列=${JSON.stringify(r1.emitted)}`)
            await releaseGate(page, 1)
            await waitGate(page, { done: [1] })
            await waitEmitted(page, 1)
            await waitQuiet(page)
            let r2 = await viewOf(page)
            assert.strictEqual(r2.offset, 300, `捲動量=${r2.offset}, update:scrollTop序列=${JSON.stringify(r2.emitted)}`)
            assert.strictEqual(r2.vmTop, 300)
            assert.strictEqual(r2.emitted.every((v) => v === 300), true, `update:scrollTop序列=${JSON.stringify(r2.emitted)}`)
            checkLogs()
        })

    })

})
