import assert from 'assert'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'
import { isLeap, daysOf, weekdayOf } from './tools/calendarRef.mjs'


//e2e-timeday: WTimeday(核心為WTimedayCore)之日曆彈窗(真瀏覽器, 真src打包, 以Playwright之timezoneId指定瀏覽器時區)
//  規格(規則帳本六; 使用者2026-12-03裁示第846項: 日期處理優先用wsemi之日期函數, 不自寫曆法運算):
//    R-TD-CAL 日檢視之日格: 前方空格數=該月1日之星期(0=日), 其後為1至該月末日, 依格里曆, 年份0000~9999, 不受瀏覽器時區影響
//    R-TD-EMIT 點日格發出'YYYY-MM-DD'(年份4位), 並收合彈窗
//    R-TD-TODAY value非有效日時觸發區顯示textEmpty, 彈窗開於使用者本機之今日並標示
//    R-TD-RANGE 上下月翻出0000~9999之外時不顯示任何日格(含前方空格; wsemi回傳''與null), 翻回即復原
//  測試頁: test/tools/e2e-entry-timeday.mjs(window.mountCase、window.setValue、window.inputs、window.readPanel、window.clickArrow、window.triggerText)
//  獨立參考解: test/tools/calendarRef.mjs; 星期取自wsemi之接線與全部月份之比對見unit-timedayWeekday


let NAME = 'e2e-timeday'
let PANEL = '.WPopperFix[wtlp="tdpanel"]'


let expectDays = (y, m) => [
    ...Array(weekdayOf(y, m, 1)).fill(''),
    ...Array.from({ length: daysOf(y, m) }, (v, i) => String(i + 1)),
]
let pad = (n, w) => String(n).padStart(w, '0')
let ymd = (y, m, d) => `${pad(y, 4)}-${pad(m, 2)}-${pad(d, 2)}`


//各時區於2019-01-01之getTimezoneOffset(分), 供確認瀏覽器時區確已生效
let ZONES = {
    'Asia/Taipei': -480,
    'America/Los_Angeles': 480,
    'Pacific/Kiritimati': -840,
    'Pacific/Guam': -600,
    'UTC': 0,
    'Pacific/Apia': -840, //2011-12-30整日跳過
    'America/Asuncion': 180, //日光節約於午夜生效(2017-10-01之0時不存在)
    'America/Santiago': 180, //日光節約於午夜前後生效
    'Australia/Lord_Howe': -660, //日光節約僅撥半小時
    'Europe/London': 0,
}


describe(NAME, function() {
    this.timeout(180000)

    let bundle = ''
    before(async function() {
        this.timeout(600000)
        //E2E_SRC_DIR: 分辨力驗證用, 改由修前副本或變異副本之src打包(不改動工作區)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-timeday.mjs', { srcDir: process.env.E2E_SRC_DIR || undefined })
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

    //開新頁(指定時區與固定時刻)並掛載WTimeday
    let mount = async (value, opt = {}) => {
        let tz = opt.timezoneId || 'Asia/Taipei'
        let o = await openPage(browser, bundle, { timezoneId: tz })
        if (opt.fixedTime) {
            await o.page.clock.setFixedTime(new Date(opt.fixedTime))
        }
        let eff = await o.page.evaluate(() => ({ tz: Intl.DateTimeFormat().resolvedOptions().timeZone, off: new Date(2019, 0, 1).getTimezoneOffset() }))
        assert.deepStrictEqual(eff, { tz, off: ZONES[tz] }, `瀏覽器時區未生效: ${tz}`)
        await o.page.evaluate((v) => window.mountCase({ value: v }), value)
        return o
    }

    let openPanel = async (page) => {
        await page.click('[timedaycore="day"]')
        await page.waitForSelector(`${PANEL}[state="opened"]`)
    }

    //點彈窗外之空白處收合(再點觸發區不收合)
    let closePanel = async (page) => {
        await page.mouse.click(700, 500)
        await page.waitForSelector(`${PANEL}[state="hidden"]`, { state: 'attached' })
    }

    //等彈窗標頭顯示指定年月後讀取日格
    let readMonth = async (page, y, m) => {
        await page.waitForFunction((h) => {
            let p = window.readPanel()
            return p !== null && p.header === h
        }, `${y}y ${m}m`, { timeout: 10000 })
        return await page.evaluate(() => window.readPanel())
    }

    let clickDayCell = async (page, d) => {
        await page.locator(PANEL).getByText(String(d), { exact: true }).click()
    }

    let assertNoError = (logs) => {
        assert.deepStrictEqual(logs.pageerror, [])
        assert.deepStrictEqual(logs.error, [])
    }

    it('參考解自檢: 已知日期之星期與閏年', function() {
        assert.deepStrictEqual(
            [weekdayOf(1970, 1, 1), weekdayOf(2000, 1, 1), weekdayOf(2019, 4, 1), weekdayOf(2020, 2, 29), weekdayOf(1900, 3, 1), weekdayOf(1, 1, 1), weekdayOf(0, 1, 1)],
            [4, 6, 1, 6, 4, 1, 6],
        )
        assert.deepStrictEqual([isLeap(0), isLeap(100), isLeap(400), isLeap(1900), isLeap(2000), isLeap(2019), isLeap(2020)], [true, false, true, false, true, false, true])
    })

    //R-TD-CAL: 一般月份、閏年(含百年與四百年)、跨年, 各時區結果相同
    for (let tz of ['Asia/Taipei', 'America/Los_Angeles', 'Pacific/Kiritimati', 'Pacific/Apia', 'America/Asuncion', 'America/Santiago', 'Australia/Lord_Howe', 'Europe/London']) {
        it(`R-TD-CAL 日格合曆法並標示選取日[${tz}]`, async function() {
            let { page, logs } = await mount('2019-04-15', { timezoneId: tz })
            await openPanel(page)
            let months = [[2019, 4], [2019, 2], [2020, 2], [1900, 2], [2000, 2], [2019, 3], [2019, 11], [2019, 12], [2020, 1], [9999, 12], [1582, 10], [2011, 12], [2012, 1], [2017, 10], [2019, 9], [2019, 10]]
            for (let [y, m] of months) {
                await page.evaluate((v) => window.setValue(v), ymd(y, m, 15))
                let p = await readMonth(page, y, m)
                assert.deepStrictEqual(p.days, expectDays(y, m), `日格 ${y}-${m}`)
                assert.deepStrictEqual(p.selected, ['15'], `選取日 ${y}-${m}`)
                assert.deepStrictEqual(p.weekdays, ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'])
            }
            assertNoError(logs)
        })
    }

    //R-TD-CAL: 上下月翻頁跨年
    it('R-TD-CAL 上下月翻頁跨年之日格', async function() {
        let { page, logs } = await mount('2019-12-31')
        await openPanel(page)
        let p = await readMonth(page, 2019, 12)
        assert.deepStrictEqual([p.days, p.selected], [expectDays(2019, 12), ['31']])
        await page.evaluate(() => window.clickArrow('›'))
        p = await readMonth(page, 2020, 1)
        assert.deepStrictEqual([p.days, p.selected], [expectDays(2020, 1), []])
        await page.evaluate(() => window.clickArrow('›'))
        p = await readMonth(page, 2020, 2)
        assert.deepStrictEqual(p.days, expectDays(2020, 2))
        await page.evaluate(() => window.clickArrow('‹'))
        await page.evaluate(() => window.clickArrow('‹'))
        p = await readMonth(page, 2019, 12)
        assert.deepStrictEqual([p.days, p.selected], [expectDays(2019, 12), ['31']])
        assertNoError(logs)
    })

    //R-TD-CAL、R-TD-EMIT: 瀏覽器時區於該月跳過一整日(改日界線), 該月與次月日格仍完整, 點被跳過之日發出該日
    for (let c of [{ tz: 'Pacific/Kiritimati', y: 1994, d: 31 }, { tz: 'Pacific/Guam', y: 1844, d: 31 }, { tz: 'Pacific/Apia', y: 2011, d: 30 }]) {
        it(`R-TD-CAL 本機時區跳過整日之月份日格完整[${c.tz} ${c.y}-12]`, async function() {
            let { page, logs } = await mount(ymd(c.y, 12, 15), { timezoneId: c.tz })
            await openPanel(page)
            let p = await readMonth(page, c.y, 12)
            assert.deepStrictEqual([p.days, p.selected], [expectDays(c.y, 12), ['15']])
            await page.evaluate(() => window.clickArrow('›'))
            p = await readMonth(page, c.y + 1, 1)
            assert.deepStrictEqual(p.days, expectDays(c.y + 1, 1))
            await page.evaluate(() => window.clickArrow('‹'))
            await readMonth(page, c.y, 12)
            await clickDayCell(page, c.d)
            await page.waitForFunction(() => window.inputs.length === 1, null, { timeout: 10000 })
            assert.deepStrictEqual(await page.evaluate(() => window.inputs), [ymd(c.y, 12, c.d)])
            assertNoError(logs)
        })
    }

    //R-TD-CAL: 年份0000~0099依該年之曆法(不對映為1900~1999)
    it('R-TD-CAL 年份0000~0099之日格', async function() {
        let { page, logs } = await mount('0000-02-29')
        await openPanel(page)
        for (let [y, m, d] of [[0, 2, 29], [0, 3, 1], [4, 2, 29], [50, 3, 15], [99, 12, 31], [100, 2, 28]]) {
            await page.evaluate((v) => window.setValue(v), ymd(y, m, d))
            let p = await readMonth(page, y, m)
            assert.deepStrictEqual(p.days, expectDays(y, m), `日格 ${y}-${m}`)
            assert.deepStrictEqual(p.selected, [String(d)], `選取日 ${y}-${m}`)
        }
        assertNoError(logs)
    })

    //R-TD-EMIT: 點日格發出'YYYY-MM-DD'(年份4位)
    it('R-TD-EMIT 點日格發出四位年之日字串並收合', async function() {
        let { page, logs } = await mount('2019-04-15')
        let want = []
        for (let [y, m, d] of [[2019, 4, 1], [2019, 4, 30], [2020, 2, 29], [2019, 12, 31], [999, 1, 31], [50, 3, 7], [0, 2, 29], [9999, 12, 31]]) {
            await page.evaluate((v) => window.setValue(v), ymd(y, m, 15))
            await openPanel(page)
            await readMonth(page, y, m)
            await clickDayCell(page, d)
            await page.waitForSelector(`${PANEL}[state="hidden"]`, { state: 'attached' })
            want.push(ymd(y, m, d))
            await page.waitForFunction((n) => window.inputs.length === n, want.length, { timeout: 10000 })
            assert.deepStrictEqual(await page.evaluate(() => window.inputs), want)
            assert.strictEqual(await page.evaluate(() => window.triggerText()), ymd(y, m, d))
        }
        assertNoError(logs)
    })

    //R-TD-EMIT: 翻到他月後點日格, 發出顯示中之月份(非原value之月份), 並通知收合(update:focused=false)
    it('R-TD-EMIT 翻頁後點日格發出顯示月之日期', async function() {
        let { page, logs } = await mount('2019-12-31')
        await openPanel(page)
        await readMonth(page, 2019, 12)
        await page.evaluate(() => window.clickArrow('›'))
        await readMonth(page, 2020, 1)
        await clickDayCell(page, 1)
        await page.waitForSelector(`${PANEL}[state="hidden"]`, { state: 'attached' })
        await page.waitForFunction(() => window.inputs.length === 1, null, { timeout: 10000 })
        assert.deepStrictEqual(await page.evaluate(() => window.inputs), ['2020-01-01'])
        assert.strictEqual(await page.evaluate(() => window.focused[window.focused.length - 1]), false)
        assertNoError(logs)
    })

    //R-TD-TODAY: value非有效日時, 彈窗開於本機之今日(同一時刻於各時區之日期不同)
    for (let c of [
        { tz: 'Asia/Taipei', now: '2019-12-31T20:00:00Z', y: 2020, m: 1, d: 1 },
        { tz: 'America/Los_Angeles', now: '2019-12-31T20:00:00Z', y: 2019, m: 12, d: 31 },
        { tz: 'UTC', now: '2020-02-29T23:59:59Z', y: 2020, m: 2, d: 29 },
    ]) {
        it(`R-TD-TODAY 空值與無效值開於本機今日[${c.tz} ${c.y}-${c.m}-${c.d}]`, async function() {
            let { page, logs } = await mount('', { timezoneId: c.tz, fixedTime: c.now })
            for (let v of ['', '2019-02-29', 'abc']) {
                await page.evaluate((s) => window.setValue(s), v)
                assert.strictEqual(await page.evaluate(() => window.triggerText()), 'Select a date', `textEmpty value=${v}`)
                await openPanel(page)
                let p = await readMonth(page, c.y, c.m)
                assert.deepStrictEqual([p.days, p.selected], [expectDays(c.y, c.m), [String(c.d)]], `value=${v}`)
                await closePanel(page)
            }
            assert.deepStrictEqual(await page.evaluate(() => window.inputs), [])
            assertNoError(logs)
        })
    }

    //R-TD-RANGE: 翻出0000~9999之外時不顯示任何日格(含前方空格), 翻回即復原
    for (let c of [
        { v: '9999-12-15', y: 9999, m: 12, ch: '›', back: '‹', outY: 10000, outM: 1 },
        { v: '0000-01-15', y: 0, m: 1, ch: '‹', back: '›', outY: -1, outM: 12 },
    ]) {
        it(`R-TD-RANGE 翻出範圍不顯示日格且可翻回[${c.outY}-${c.outM}]`, async function() {
            let { page, logs } = await mount(c.v)
            await openPanel(page)
            await readMonth(page, c.y, c.m)
            await page.evaluate((ch) => window.clickArrow(ch), c.ch)
            let p = await readMonth(page, c.outY, c.outM)
            assert.deepStrictEqual(p.days, [])
            await page.evaluate((ch) => window.clickArrow(ch), c.back)
            p = await readMonth(page, c.y, c.m)
            assert.deepStrictEqual([p.days, p.selected], [expectDays(c.y, c.m), ['15']])
            assert.deepStrictEqual(await page.evaluate(() => window.inputs), [])
            assertNoError(logs)
        })
    }

})
