import assert from 'assert'
import path from 'path'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-treeDataOverlap: WTree與WJsonView之data多次改變重疊時以最後一次為準之真瀏覽器測試(規則帳本九之同類站點)
//  成因: setData於await經Web Worker轉換之結果後才把結果寫入面板; data連續改變時, 較早一次(資料量大, 轉換較久)較晚完成即覆寫較晚一次(資料量小, 轉換很快)之結果, 面板與目前data不符
//  WJsonView於parseData(Worker)與其內WTree之setData(另一次Worker)各有一處此等待, 兩處皆須以最後一次為準
//  測試頁(test/tools/e2e-entry-treeDataOverlap.mjs)以真src打包; 以頁內之Worker計數器(建立數與已回傳第一個結果之數)為同步依據: 每個Worker皆已回傳且其後一段時間無新動靜(建立或訊息)才讀取面板文字(不以固定睡眠判定)
//  先後順序正常(較早者先完成)與單次設定之回歸案於修前亦須為綠, 證明修正只改變「較早者後到」時之結果
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(修前副本、變異副本), 預設工作區之src, 不改動工作區


let NAME = 'e2e-treeDataOverlap'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null
//等條件成立之上限(ms), 只影響失敗多久才報
let WAIT_MS = Number(process.env.W_WAIT_MS) > 0 ? Number(process.env.W_WAIT_MS) : 90000
//靜止判定: 最近一次Worker動靜後須無任何動靜之時間(ms), 須長於Worker結果回傳至下一階段送出工作之間隔(含waitFun之輪詢)
let QUIET_MS = 800

//各元件之大量資料(顯示之第一個標記)與單一節點資料(顯示之標記)
let COMPS = [
    { comp: 'tree', name: 'WTree', mark: { big: 'n0', small: 'only' } },
    { comp: 'json', name: 'WJsonView', mark: { big: 'k0', small: 'only' } },
]


describe(NAME, function() {
    this.timeout(300000)

    let bundle = ''
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-treeDataOverlap.mjs', { srcDir: SRC })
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

    //mount, 開頁、安裝Worker計數器(須先於掛載)並掛載情境
    let mount = async (cfg) => {
        let { page, logs } = await openPage(browser, bundle, { viewport: { width: 800, height: 600 } })
        curLogs = logs
        await page.evaluate(() => window.installWkCounter())
        await page.evaluate((c) => window.mountCase(c), cfg)
        return page
    }

    //waitQuiet, 等Worker至少建立minCreated個且每個皆已回傳其第一個結果(created為建立數, answered為已回傳數), 其後QUIET_MS內無新動靜(建立或訊息)
    let waitQuiet = async (page, minCreated) => {
        await page.waitForFunction(({ n, q }) => {
            let w = window.wk
            return w.created >= n && w.answered === w.created && performance.now() - w.lastAt >= q
        }, { n: minCreated, q: QUIET_MS }, { timeout: WAIT_MS, polling: 'raf' })
    }

    //waitAnswered, 等Worker至少建立minCreated個且每個皆已回傳其第一個結果(不要求其後靜止, 供停在等待面板元件之階段使用)
    let waitAnswered = async (page, minCreated) => {
        await page.waitForFunction((n) => window.wk.created >= n && window.wk.answered === window.wk.created, minCreated, { timeout: WAIT_MS, polling: 'raf' })
    }

    //waitSpy, 等對面板之寫入至少n次
    let waitSpy = async (page, n) => {
        await page.waitForFunction((k) => window.spy.calls.length >= k, n, { timeout: WAIT_MS, polling: 'raf' })
    }

    //waitText, 等面板顯示指定標記(事件: 面板內容更新)
    let waitText = async (page, mark) => {
        await page.waitForFunction((m) => window.readText().indexOf(m) >= 0, mark, { timeout: WAIT_MS, polling: 'raf' })
    }

    let readText = async (page) => {
        return await page.evaluate(() => window.readText())
    }

    for (let c of COMPS) {

        describe(`${c.name}: 多次設定data重疊, 以最後一次為準`, function() {

            it('大量資料(較晚完成)先設定、單一節點(較快完成)後設定: 面板為單一節點之內容, 遲到之大量資料不得覆寫', async function() {
                let page = await mount({ comp: c.comp, first: 'big', afterMount: 'small' })
                await waitQuiet(page, 2) //大量資料與單一節點之轉換皆已回傳, 且其後之處理皆已結束(不先等單一節點之內容出現: 修前其內容可能已被遲到之大量資料覆寫而不再出現)
                let text = await readText(page)
                assert.strictEqual(text.indexOf(c.mark.small) >= 0, true, `面板文字=${JSON.stringify(text.slice(0, 120))}`)
                assert.strictEqual(text.indexOf(c.mark.big) >= 0, false, `不得顯示遲到之大量資料, 面板文字=${JSON.stringify(text.slice(0, 120))}`)
                let n = await page.evaluate((o) => window.readRowsCount(o), c.comp) //元件內部保存之rows(getRows)亦不得被遲到之大量資料覆寫(大量資料為數千列, 單一節點不超過10列)
                assert.strictEqual(n >= 1 && n <= 10, true, `內部rows筆數=${n}`)
                checkLogs()
            })

            it('單一節點(較快完成)先設定、大量資料(較晚完成)後設定: 面板為大量資料之內容(順序正常)', async function() {
                let page = await mount({ comp: c.comp, first: 'small', afterMount: 'big' })
                await waitQuiet(page, 2)
                let text = await readText(page)
                assert.strictEqual(text.indexOf(c.mark.big) >= 0, true, `面板文字=${JSON.stringify(text.slice(0, 120))}`)
                assert.strictEqual(text.indexOf(c.mark.small) >= 0, false, `不得殘留單一節點之內容, 面板文字=${JSON.stringify(text.slice(0, 120))}`)
                checkLogs()
            })

        })

        describe(`${c.name}: 單次設定data(回歸: 修正不改變單次設定之結果)`, function() {

            it('只設定單一節點: 面板顯示該內容', async function() {
                let page = await mount({ comp: c.comp, first: 'small' })
                await waitText(page, c.mark.small)
                await waitQuiet(page, 1)
                let text = await readText(page)
                assert.strictEqual(text.indexOf(c.mark.small) >= 0, true, `面板文字=${JSON.stringify(text.slice(0, 120))}`)
                checkLogs()
            })

            it('只設定大量資料: 面板顯示該內容', async function() {
                let page = await mount({ comp: c.comp, first: 'big' })
                await waitText(page, c.mark.big)
                await waitQuiet(page, 1)
                let text = await readText(page)
                assert.strictEqual(text.indexOf(c.mark.big) >= 0, true, `面板文字=${JSON.stringify(text.slice(0, 120))}`)
                checkLogs()
            })

            it('大量資料處理完成靜止後(不重疊)改設單一節點: 面板顯示單一節點之內容', async function() {
                let page = await mount({ comp: c.comp, first: 'big' })
                await waitText(page, c.mark.big)
                await waitQuiet(page, 1)
                let created = await page.evaluate(() => window.wk.created)
                await page.evaluate((o) => window.setKind(o.comp, 'small'), { comp: c.comp })
                await waitText(page, c.mark.small)
                await waitQuiet(page, created + 1)
                let text = await readText(page)
                assert.strictEqual(text.indexOf(c.mark.small) >= 0, true, `面板文字=${JSON.stringify(text.slice(0, 120))}`)
                assert.strictEqual(text.indexOf(c.mark.big) >= 0, false, `面板文字=${JSON.stringify(text.slice(0, 120))}`)
                checkLogs()
            })

        })

        describe(`${c.name}: 較早者於各階段被較晚者取代(每一道放棄比對各有專屬案)`, function() {

            it('較早者(大量資料)轉換完成後停在等待面板元件, 此時較晚者(單一節點)取代之: 放開後較早者不得對面板寫入', async function() {
                let page = await mount({ comp: c.comp, first: 'small' })
                await waitText(page, c.mark.small)
                await waitQuiet(page, 1)
                let created = await page.evaluate(() => window.wk.created)
                //較早者: 先拿掉面板元件參照使其停在等待處, 再設為大量資料; 等其轉換回傳(已通過轉換後之比對, 停在等待面板元件)
                await page.evaluate((o) => {
                    window.installSpy(o.comp)
                    window.holdPanel(o.comp)
                    window.setKind(o.comp, 'big')
                }, { comp: c.comp })
                await waitAnswered(page, created + 1)
                //較晚者: 改設為單一節點, 等其轉換回傳(亦停在等待處)
                await page.evaluate((o) => window.setKind(o.comp, 'small'), { comp: c.comp })
                await waitAnswered(page, created + 2)
                //放開: 兩者之等待皆成立, 較早者已被取代
                await page.evaluate((o) => window.releasePanel(o.comp), { comp: c.comp })
                await waitSpy(page, 1) //較晚者寫入面板
                await waitQuiet(page, created + 2)
                let calls = await page.evaluate(() => window.spy.calls)
                assert.strictEqual(calls.length >= 1 && calls.every((v) => v < 200), true, `對面板各次寫入之資料量=${JSON.stringify(calls)}(單一節點者為數十以內, 大量資料者為數千以上)`)
                let text = await readText(page)
                assert.strictEqual(text.indexOf(c.mark.small) >= 0, true, `面板文字=${JSON.stringify(text.slice(0, 120))}`)
                assert.strictEqual(text.indexOf(c.mark.big) >= 0, false, `面板文字=${JSON.stringify(text.slice(0, 120))}`)
                checkLogs()
            })

            it('較早者(大量資料)寫入面板期間, 較晚者(單一節點)取代之: 較早者寫完後不得執行寫入後之後續處理(僅較晚者執行一次)', async function() {
                let page = await mount({ comp: c.comp, first: 'small' })
                await waitText(page, c.mark.small)
                await waitQuiet(page, 1)
                let created = await page.evaluate(() => window.wk.created)
                //較早者設為大量資料, 其第一次寫入面板當下(尚未寫完)同步改設為單一節點
                await page.evaluate((o) => {
                    window.installSpy(o.comp, { triggerOnFirstWrite: 'small' })
                    window.setKind(o.comp, 'big')
                }, { comp: c.comp })
                await waitSpy(page, 2) //較早者與較晚者各寫入面板一次
                await waitQuiet(page, created + 2)
                let r = await page.evaluate(() => window.spy)
                assert.strictEqual(r.calls.length, 2, `對面板各次寫入之資料量=${JSON.stringify(r.calls)}`)
                assert.strictEqual(r.calls[0] > r.calls[1], true, `第一次為較早者(大量資料), 第二次為較晚者(單一節點), 資料量=${JSON.stringify(r.calls)}`)
                assert.strictEqual(r.follow, 1, `寫入後之後續處理(${c.comp === 'tree' ? 'defaultToggleItems' : 'getLineNumberWidth'})只應由較晚者執行一次, 實際=${r.follow}`)
                let text = await readText(page)
                assert.strictEqual(text.indexOf(c.mark.small) >= 0, true, `面板文字=${JSON.stringify(text.slice(0, 120))}`)
                assert.strictEqual(text.indexOf(c.mark.big) >= 0, false, `面板文字=${JSON.stringify(text.slice(0, 120))}`)
                checkLogs()
            })

        })

    }

    describe('WJsonView: 資料處理未結束前之上鎖(lockFromSetData)', function() {

        it('單一節點(較快完成, 已被取代)先設定、大量資料(較晚完成)後設定: 較早者完成時不得提前解鎖, 直到較晚者之轉換回傳', async function() {
            let page = await mount({ comp: 'json', first: 'small', afterMount: 'big' })
            await page.evaluate(() => {
                window.installSpy('json') //記錄對其內WTree之寫入次數: 較晚者(大量資料)之轉換回傳後才會寫入
                window.startLockRec()
            })
            await waitQuiet(page, 2)
            let rec = await page.evaluate(() => window.getLockRec())
            //較晚者(大量資料)尚未寫入其內WTree之時段(其轉換尚未回傳, 較早者之轉換已回傳而被取代): 全程須維持上鎖
            let win = rec.filter((r) => r.writes === 0)
            let distinct = [...new Set(rec.map((r) => `${r.created}/${r.answered}/${r.writes}/${r.lock}`))]
            assert.strictEqual(win.length >= 1, true, `未取得較晚者寫入前之畫面紀錄, 紀錄筆數=${rec.length}, 各畫面之(建立數/已回傳數/寫入次數/鎖)=${JSON.stringify(distinct)}`)
            let early = win.filter((r) => r.lock === false)
            assert.strictEqual(early.length, 0, `較晚者寫入前不得解鎖, 提前解鎖之畫面數=${early.length}/${win.length}, 各畫面之(建立數/已回傳數/寫入次數/鎖)=${JSON.stringify(distinct)}`)
            let last = rec[rec.length - 1]
            assert.strictEqual(last.lock, false, `全部完成後須已解鎖, 最後一筆=${JSON.stringify(last)}`)
            checkLogs()
        })

    })

})
