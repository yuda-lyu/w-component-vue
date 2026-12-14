import assert from 'assert'
import path from 'path'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-expandItemOverlap: WListExpandItem展開狀態多次改變重疊時以最後一次為準之真瀏覽器測試(規則帳本九之同類站點)
//  成因: 首次渲染時$el尚未存在, 以active=true呼叫之內容區高度更新須等待($el輪詢週期10ms)才量測並寫入heightContent; 其間掛載後隨即改active(false)之更新因為同步而先完成, 其後先前之更新後到而覆寫,
//        致終態為收合(class為ct-hide, state為collapsed)而內容區帶有展開高度之inline樣式, 收合之項目仍佔滿內容高度
//  測試頁(test/tools/e2e-entry-expandItemOverlap.mjs)以真src打包; 以頁內記錄器記錄根節點state屬性之每次改變, 以state屬性為同步點(不以固定睡眠判定), 終態之後另設否定斷言用之觀察窗
//  單次切換不變之回歸案(只改一次active、點擊標題列展開與收合)於修前亦須為綠, 證明修正只改變「多次更新重疊」時之結果
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(修前副本、變異副本), 預設工作區之src, 不改動工作區


let NAME = 'e2e-expandItemOverlap'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null
//等終態出現之上限(ms), 只影響失敗多久才報
let WAIT_MS = Number(process.env.W_WAIT_MS) > 0 ? Number(process.env.W_WAIT_MS) : 15000
//否定斷言之觀察窗(ms), 須長於$el輪詢週期(10ms)與落定後備(過場0.5s級): 終態之後不得再有遲到之更新改變內容區高度
let OBSERVE_MS = 900
//內容之高度(px), 與測試頁#contentProbe之height一致
let CONTENT_H = 120


describe(NAME, function() {
    this.timeout(180000)

    let bundle = ''
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-expandItemOverlap.mjs', { srcDir: SRC })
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
    let mount = async (cfg) => {
        let { page, logs } = await openPage(browser, bundle, { viewport: { width: 800, height: 600 } })
        curLogs = logs
        await page.evaluate(() => window.startRec())
        await page.evaluate((c) => window.mountCase(c), cfg)
        return page
    }

    //waitSettled, 以state屬性為同步點: 等記錄中出現過渡態mid且其後已落定為終態(collapsed或expanded)
    let waitSettled = async (page, mid) => {
        await page.waitForFunction((m) => {
            let s = window.getRec()
            let i = s.lastIndexOf(m)
            let last = s[s.length - 1]
            return i >= 0 && i < s.length - 1 && (last === 'collapsed' || last === 'expanded')
        }, mid, { timeout: WAIT_MS, polling: 'raf' })
    }

    //observe, 終態後之否定斷言觀察窗
    let observe = async (page) => {
        await page.waitForTimeout(OBSERVE_MS)
    }

    //probe, 使用者可觀察之畫面事實: 根節點state、內容區class與實際高度、其下方元素是否緊接、父層active值、state序列
    let probe = async (page) => {
        return await page.evaluate(() => {
            let root = document.querySelector('#host [state]')
            let ct = document.querySelector('#host .ct')
            return {
                state: root.getAttribute('state'),
                seq: window.getRec(),
                ctClass: ct.className,
                ctStyle: ct.getAttribute('style'),
                ctHeight: ct.getBoundingClientRect().height,
                gap: document.querySelector('#after').getBoundingClientRect().top - root.getBoundingClientRect().bottom, //下方元素與本元件底緣之間距, 應為0
                active: window.vm.active,
            }
        })
    }

    describe('多次更新重疊: 以最後一次為準', function() {

        it('掛載active=true後於$nextTick內改為false: 落定為collapsed, 內容區高度為0, 遲到之展開高度不得覆寫', async function() {
            let page = await mount({ initActive: true, afterMount: false })
            await waitSettled(page, 'collapsing')
            await observe(page)
            let r = await probe(page)
            //state序列: 初始渲染無過場故為expanded, 其後僅一次收合
            assert.deepStrictEqual(r.seq, ['expanded', 'collapsing', 'collapsed'], `state序列=${JSON.stringify(r.seq)}`)
            assert.strictEqual(r.state, 'collapsed')
            assert.strictEqual(r.active, false)
            assert.strictEqual(r.ctClass.includes('ct-hide'), true)
            //終態為收合時內容區高度須為0, 其下方元素緊接於標題列之下(修前為內容高度, 因遲到之展開高度寫入內容區之inline樣式)
            assert.strictEqual(r.ctHeight, 0, `內容區高度=${r.ctHeight}, inline樣式=${r.ctStyle}`)
            assert.strictEqual(r.gap, 0)
            checkLogs()
        })

        it('掛載active=false後於$nextTick內改為true: 落定為expanded, 內容區高度為內容之高度', async function() {
            let page = await mount({ initActive: false, afterMount: true })
            await waitSettled(page, 'expanding')
            await observe(page)
            let r = await probe(page)
            assert.deepStrictEqual(r.seq, ['collapsed', 'expanding', 'expanded'], `state序列=${JSON.stringify(r.seq)}`)
            assert.strictEqual(r.state, 'expanded')
            assert.strictEqual(r.active, true)
            assert.strictEqual(r.ctClass.includes('ct-show'), true)
            assert.strictEqual(r.ctHeight, CONTENT_H, `內容區高度=${r.ctHeight}, inline樣式=${r.ctStyle}`)
            assert.strictEqual(r.gap, 0)
            checkLogs()
        })

    })

    describe('單次切換(回歸: 修正不改變單次切換之結果)', function() {

        it('初始active=true且不再改: 為expanded, 內容區高度為內容之高度', async function() {
            let page = await mount({ initActive: true })
            await page.waitForFunction(() => window.getRec().length > 0, null, { timeout: WAIT_MS, polling: 'raf' })
            await observe(page)
            let r = await probe(page)
            assert.deepStrictEqual(r.seq, ['expanded'], `state序列=${JSON.stringify(r.seq)}`)
            assert.strictEqual(r.ctClass.includes('ct-show'), true)
            assert.strictEqual(r.ctHeight, CONTENT_H, `內容區高度=${r.ctHeight}, inline樣式=${r.ctStyle}`)
            assert.strictEqual(r.gap, 0)
            checkLogs()
        })

        it('初始active=false: 點擊標題列展開再點擊收合, 各落定於expanded與collapsed, 內容區高度各為內容之高度與0', async function() {
            let page = await mount({ initActive: false })
            await page.waitForFunction(() => window.getRec().length > 0, null, { timeout: WAIT_MS, polling: 'raf' })

            //展開
            await page.locator('#host [state] > div').first().click()
            await waitSettled(page, 'expanding')
            await observe(page)
            let r1 = await probe(page)
            assert.deepStrictEqual(r1.seq, ['collapsed', 'expanding', 'expanded'], `state序列=${JSON.stringify(r1.seq)}`)
            assert.strictEqual(r1.active, true)
            assert.strictEqual(r1.ctHeight, CONTENT_H, `內容區高度=${r1.ctHeight}, inline樣式=${r1.ctStyle}`)
            assert.strictEqual(r1.gap, 0)

            //收合
            await page.locator('#host [state] > div').first().click()
            await waitSettled(page, 'collapsing')
            await observe(page)
            let r2 = await probe(page)
            assert.deepStrictEqual(r2.seq, ['collapsed', 'expanding', 'expanded', 'collapsing', 'collapsed'], `state序列=${JSON.stringify(r2.seq)}`)
            assert.strictEqual(r2.active, false)
            assert.strictEqual(r2.ctHeight, 0, `內容區高度=${r2.ctHeight}, inline樣式=${r2.ctStyle}`)
            assert.strictEqual(r2.gap, 0)
            checkLogs()
        })

    })

})
