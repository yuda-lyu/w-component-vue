import assert from 'assert'
import path from 'path'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-drawerOverlap: WDrawer多次切換重疊時以最後一次為準之真瀏覽器測試(建議檔〈WDrawer 掛載後隨即改 v-model 時, 先前尚在等待之 toggleValue 會後到而覆寫〉之〈驗證建議〉; 規則帳本九)
//  成因: 首次渲染時$el尚未存在, 以value=true呼叫之切換須等待($el輪詢週期250ms)才進行; 其間掛載後隨即改value(false)之切換因$el已存在先完成, 其後先前之切換後到而覆寫
//  測試頁(test/tools/e2e-entry-drawerOverlap.mjs)以真src打包; 以頁內記錄器記錄根節點state屬性之每次改變, 以state屬性為同步點(不以固定睡眠判定), 終態之後另設否定斷言用之觀察窗
//  單次切換不變之回歸案(只改一次value, 或僅一次自動切換、點擊遮罩關閉)於修前亦須為綠, 證明修正只改變「多次切換重疊」時之結果
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(修前副本、變異副本), 預設工作區之src, 不改動工作區


let NAME = 'e2e-drawerOverlap'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null
//等終態出現之上限(ms), 只影響失敗多久才報
let WAIT_MS = Number(process.env.W_WAIT_MS) > 0 ? Number(process.env.W_WAIT_MS) : 15000
//否定斷言之觀察窗(ms), 須長於$el輪詢週期(250ms)與落定之等待(300ms級): 終態之後不得再有遲到之切換改變state
let OBSERVE_MS = 900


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

    //mount, 開頁並掛載情境(記錄器先於掛載, 涵蓋首次渲染)
    let mount = async (cfg, viewport = { width: 1000, height: 700 }) => {
        let { page, logs } = await openPage(browser, bundle, { viewport })
        curLogs = logs
        await page.evaluate(() => window.startRec())
        await page.evaluate((c) => window.mountCase(c), cfg)
        return page
    }

    //waitSettled, 以state屬性為同步點: 等記錄中出現過渡態mid且其後已落定為終態(hidden或opened)
    let waitSettled = async (page, mid) => {
        await page.waitForFunction((m) => {
            let s = window.getRec()
            let i = s.lastIndexOf(m)
            let last = s[s.length - 1]
            return i >= 0 && i < s.length - 1 && (last === 'hidden' || last === 'opened')
        }, mid, { timeout: WAIT_MS, polling: 'raf' })
    }

    //waitLast, 等目前state為s; mounted為true時另等掛載階段結束(其間之開關不經過場)
    let waitLast = async (page, s, mounted = false) => {
        await page.waitForFunction(([x, b]) => window.getRec()[window.getRec().length - 1] === x && (!b || window.isMounted()), [s, mounted], { timeout: WAIT_MS, polling: 'raf' })
    }

    //observe, 終態後之否定斷言觀察窗
    let observe = async (page) => {
        await page.waitForTimeout(OBSERVE_MS)
    }

    //probe, 使用者可觀察之畫面事實: 根節點state、抽屜內容是否在可視範圍、內容區中點是否被遮罩蓋住、父層v-model值、WDrawer發出之input值
    let probe = async (page) => {
        return await page.evaluate(() => {
            let content = document.querySelector('#contentProbe')
            let drawer = document.querySelector('#drawerProbe')
            let dr = drawer.getBoundingClientRect()
            let hit = document.elementFromPoint(700, 300)
            return {
                state: document.querySelector('#host [state]').getAttribute('state'),
                seq: window.getRec(),
                drawerInView: dr.width > 0 && dr.height > 0 && dr.right > 0 && dr.left < window.innerWidth,
                contentReachable: !!hit && content.contains(hit), //false代表有遮罩層蓋在內容區上
                drawerValue: window.vm.drawer,
                inputs: window.inputs.slice(),
            }
        })
    }

    describe('多次切換重疊: 以最後一次為準', function() {

        it('掛載value=true(浮動)後於$nextTick內改為false: 落定為hidden, 抽屜不在可視範圍, 無浮動遮罩, 遲到之開啟不得覆寫', async function() {
            //建議檔〈驗證建議〉: 掛載value=true之WDrawer, 於mounted後$nextTick內把value改為false, 斷言抽屜為隱藏(state為hidden、抽屜不在可視範圍), 且無浮動遮罩
            let page = await mount({ initValue: true, afloat: true, afterMount: false })
            await waitSettled(page, 'hiding')
            await observe(page)
            let r = await probe(page)
            //state序列: 掛載時即為opened, 其後只有關閉(hiding), 不得出現遲到之開啟
            assert.deepStrictEqual(r.seq, ['opened', 'hiding', 'hidden'], `state序列=${JSON.stringify(r.seq)}, 終態=${r.state}, 抽屜在可視範圍=${r.drawerInView}, 內容區未被遮罩蓋住=${r.contentReachable}`)
            assert.strictEqual(r.state, 'hidden')
            assert.strictEqual(r.drawerValue, false)
            assert.strictEqual(r.drawerInView, false, '抽屜不在可視範圍')
            assert.strictEqual(await page.locator('#drawerProbe').isVisible(), false)
            assert.strictEqual(r.contentReachable, true, '無浮動遮罩(內容區中點可命中內容)')
            assert.deepStrictEqual(r.inputs, [], '父層改值, WDrawer不另發input')
            checkLogs()
        })

        it('掛載value=true(非浮動)後於$nextTick內改為false: 落定為hidden, 抽屜不在可視範圍', async function() {
            let page = await mount({ initValue: true, afloat: false, afterMount: false })
            await waitSettled(page, 'hiding')
            await observe(page)
            let r = await probe(page)
            assert.deepStrictEqual(r.seq, ['opened', 'hiding', 'hidden'], `state序列=${JSON.stringify(r.seq)}, 終態=${r.state}, 抽屜在可視範圍=${r.drawerInView}`)
            assert.strictEqual(r.state, 'hidden')
            assert.strictEqual(r.drawerValue, false)
            assert.strictEqual(r.drawerInView, false, '抽屜不在可視範圍')
            assert.strictEqual(await page.locator('#drawerProbe').isVisible(), false)
            checkLogs()
        })

        it('反向: 掛載value=false(浮動)後於$nextTick內改為true: 落定為opened, 抽屜在可視範圍, 有浮動遮罩', async function() {
            //建議檔〈驗證建議〉: 反向, value=false掛載後隨即改為true, 等待後斷言為開啟(掛載時valueTrans與value相同而無待決切換, 此案修前亦為綠, 為修正後仍以最後一次為準之守門)
            let page = await mount({ initValue: false, afloat: true, afterMount: true })
            await waitLast(page, 'opened')
            await observe(page)
            let r = await probe(page)
            //掛載階段之開啟不過場, 不經opening(R-DA-6)
            assert.deepStrictEqual(r.seq, ['hidden', 'opened'], `state序列=${JSON.stringify(r.seq)}`)
            assert.strictEqual(r.state, 'opened')
            assert.strictEqual(r.drawerValue, true)
            assert.strictEqual(r.drawerInView, true, '抽屜在可視範圍')
            assert.strictEqual(await page.locator('#drawerProbe').isVisible(), true)
            assert.strictEqual(r.contentReachable, false, '浮動遮罩蓋住內容區')
            checkLogs()
        })

        it('掛載value=true後依序改為false再改為true: 終態以最後一次(true)為準, 落定為opened', async function() {
            //最後一次為true: 較早之切換(掛載時之true)不論遲到與否, 終態皆須為最後一次之開啟(修前亦為綠, 守門)
            let page = await mount({ initValue: true, afloat: true, afterMount: false })
            await page.waitForFunction(() => window.getRec().indexOf('hiding') >= 0, null, { timeout: WAIT_MS, polling: 'raf' })
            await page.evaluate(() => {
                window.vm.drawer = true
            })
            await waitLast(page, 'opened')
            await observe(page)
            let r = await probe(page)
            assert.strictEqual(r.state, 'opened', `state序列=${JSON.stringify(r.seq)}`)
            assert.strictEqual(r.seq[r.seq.length - 1], 'opened', `state序列=${JSON.stringify(r.seq)}`)
            assert.deepStrictEqual(r.seq.filter((s) => s === 'opened' || s === 'hiding'), ['opened', 'hiding', 'opened'], `掛載時之opened之後只再開啟一次, state序列=${JSON.stringify(r.seq)}`)
            assert.strictEqual(r.drawerValue, true)
            assert.strictEqual(r.drawerInView, true)
            assert.strictEqual(r.contentReachable, false)
            checkLogs()
        })

    })

    describe('單次切換不變(修前亦須為綠)', function() {

        it('真按鈕開啟: hidden→opening→opened; 點遮罩關閉: opened→hiding→hidden, 只發一次input(false)', async function() {
            //toggleValue之呼叫端: changeValue(父層改value)、ckToggle(點遮罩關閉)
            let page = await mount({ initValue: false, afloat: true })
            await waitLast(page, 'hidden', true)
            await page.locator('#btnToggle').click()
            await waitSettled(page, 'opening')
            let r1 = await probe(page)
            assert.deepStrictEqual(r1.seq, ['hidden', 'opening', 'opened'])
            assert.strictEqual(r1.drawerInView, true)
            assert.strictEqual(r1.contentReachable, false)
            assert.deepStrictEqual(r1.inputs, [])
            //點抽屜之外(遮罩)關閉
            await page.mouse.click(900, 300)
            await waitSettled(page, 'hiding')
            await observe(page)
            let r2 = await probe(page)
            assert.deepStrictEqual(r2.seq, ['hidden', 'opening', 'opened', 'hiding', 'hidden'])
            assert.strictEqual(r2.drawerValue, false)
            assert.strictEqual(r2.drawerInView, false)
            assert.strictEqual(r2.contentReachable, true)
            assert.deepStrictEqual(r2.inputs, [false], '點遮罩關閉只發一次input(false)')
            checkLogs()
        })

        it('autoSwitchToHide: 已開啟且視窗變窄至switchWidth之下, 自動隱藏並發一次input(false)', async function() {
            //toggleValue之呼叫端: resizePanel之autoSwitchToHide(自行呼叫toggleValue後再發input, 父層改value後changeValue又呼叫一次)
            let page = await mount({ initValue: true, afloat: false, autoSwitchToHide: true })
            await waitLast(page, 'opened', true)
            await page.waitForFunction(() => window.vm.$children[0].panelWidth === 1000, null, { timeout: WAIT_MS, polling: 'raf' })
            await page.setViewportSize({ width: 300, height: 700 })
            await waitSettled(page, 'hiding')
            await observe(page)
            let r = await probe(page)
            assert.deepStrictEqual(r.seq, ['opened', 'hiding', 'hidden'])
            assert.strictEqual(r.drawerValue, false)
            assert.strictEqual(r.drawerInView, false)
            assert.deepStrictEqual(r.inputs, [false], '自動隱藏只發一次input(false)')
            checkLogs()
        })

        it('autoSwitchToShow: 已隱藏且視窗變寬至switchWidth以上, 自動顯示並發一次input(true)', async function() {
            //toggleValue之呼叫端: resizePanel之autoSwitchToShow
            let page = await mount({ initValue: false, afloat: false, autoSwitchToShow: true }, { width: 300, height: 700 })
            await page.waitForFunction(() => window.vm.$children[0].panelWidth === 300 && window.isMounted(), null, { timeout: WAIT_MS, polling: 'raf' })
            await page.setViewportSize({ width: 1000, height: 700 })
            await waitSettled(page, 'opening')
            await observe(page)
            let r = await probe(page)
            assert.deepStrictEqual(r.seq, ['hidden', 'opening', 'opened'])
            assert.strictEqual(r.drawerValue, true)
            assert.strictEqual(r.drawerInView, true)
            assert.deepStrictEqual(r.inputs, [true], '自動顯示只發一次input(true)')
            checkLogs()
        })

        it('初始value=true且無後續改動: state始終為opened, 抽屜在可視範圍', async function() {
            //修前: 紅(經hidden、opening才為opened). R-DA-6
            let page = await mount({ initValue: true, afloat: true })
            await waitLast(page, 'opened', true)
            await observe(page)
            let r = await probe(page)
            assert.deepStrictEqual(r.seq, ['opened'])
            assert.strictEqual(r.drawerValue, true)
            assert.strictEqual(r.drawerInView, true)
            assert.strictEqual(r.contentReachable, false)
            checkLogs()
        })

    })

})
