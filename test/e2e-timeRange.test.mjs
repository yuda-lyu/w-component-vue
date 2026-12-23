import assert from 'assert'
import path from 'path'
import { mdiAccount, mdiClockOutline, mdiPlay, mdiStar } from '@mdi/js'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'
import { daysOf, weekdayOf } from './tools/calendarRef.mjs'


//三個時間組件(WTimedayRange、WTimeminute、WTimeminuteRange)之真瀏覽器測試, 以同一組案例表驅動
//  頁面由tools/e2e-entry-timeRange.mjs打包; 事件帶出之值回寫至綁定值(比照v-model與.sync之使用端)
//  預期值出處: 組件JSDoc(屬性之預設值與意義)、README之state屬性、rulebook_data第六節(R-TD-*)、rulebook_keyboard(R-KB-*);
//  日格之星期與天數由calendarRef(不經Date)獨立推得; 色值為Material Design色票(deep-orange 300=#FF8A65、400=#FF7043、600=#F4511E等)
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(修前副本), 預設工作區之src, 不改動工作區


let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null


//KINDS, 案例表之驅動: 各組件之欄位, key為綁定值屬性名, event為該欄發出之值事件, day與minute之sel為該子欄之根元素選擇器, prop為指定其彈窗wtlp之屬性名
let KINDS = [
    {
        kind: 'timedayRange',
        title: 'WTimedayRange',
        betweenRoot: '[timedayrangecore="dayFrom"]',
        fields: [
            { key: 'dayStart', event: 'update:dayStart', day: { sel: '[timedayrangecore="dayFrom"]', prop: 'labelContentForDayFrom' } },
            { key: 'dayEnd', event: 'update:dayEnd', day: { sel: '[timedayrangecore="dayTo"]', prop: 'labelContentForDayTo' } },
        ],
    },
    {
        kind: 'timeminute',
        title: 'WTimeminute',
        betweenRoot: null,
        fields: [
            { key: 'value', event: 'input', day: { sel: '[timeminutecore="day"]', prop: 'labelContentForDay' }, minute: { sel: '[timeminutecore="minute"]', prop: 'labelContentForMinute' } },
        ],
    },
    {
        kind: 'timeminuteRange',
        title: 'WTimeminuteRange',
        betweenRoot: '[timeminuterangecore="dayminuFrom"]',
        fields: [
            { key: 'minuteStart', event: 'update:minuteStart', day: { sel: '[timeminuterangecore="dayminuFrom"] [timeminutecore="day"]', prop: 'labelContentForDayFrom' }, minute: { sel: '[timeminuterangecore="dayminuFrom"] [timeminutecore="minute"]', prop: 'labelContentForMinuteFrom' } },
            { key: 'minuteEnd', event: 'update:minuteEnd', day: { sel: '[timeminuterangecore="dayminuTo"] [timeminutecore="day"]', prop: 'labelContentForDayTo' }, minute: { sel: '[timeminuterangecore="dayminuTo"] [timeminutecore="minute"]', prop: 'labelContentForMinuteTo' } },
        ],
    },
]

let WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
let VIEW = { width: 1000, height: 800 }
let TODAY = '2024-02-29T12:00:00' //固定之今日(閏日), 僅未給值而開啟日曆之案使用


let pad = (v) => String(v).padStart(2, '0')

//genList, 依JSDoc之語意(hourMin、hourMax為可選之最小與最大小時, minuteInter為每小時之切分區間)獨立推得之時分清單
let genList = (hourMin, hourMax, inter) => {
    let rs = []
    for (let h = hourMin; h <= hourMax; h++) {
        for (let m = 0; m < 60; m += inter) {
            rs.push(`${pad(h)}:${pad(m)}`)
        }
    }
    return rs
}

//hasMinute, 組件是否有時分欄
let hasMinute = (k) => !!k.fields[0].minute

//compose, 由日與時分組成該組件之綁定值; 只有日欄者為日字串, 有時分欄者為'YYYY-MM-DDTHH:mm:00'(JSDoc: 傳入只取HH:mm, 秒預設00)
let compose = (k, day, time) => (hasMinute(k) ? `${day}T${time}:00` : day)

//calDays, 某年月之日格: 當月1日星期數之空格後接1至末日(rulebook R-TD-CAL)
let calDays = (y, m) => [
    ...Array(weekdayOf(y, m, 1)).fill(''),
    ...Array.from({ length: daysOf(y, m) }, (_, i) => String(i + 1)),
]

let panel = (label) => `.WPopperFix[wtlp="${label}"]`


//poll, 輪詢至實際值等於預期值; 逾時以最後一次之實際值斷言(供看出差異)
let poll = async (fn, expected, msg) => {
    let t = Date.now()
    let last
    while (true) {
        last = await fn()
        try {
            assert.deepStrictEqual(last, expected, ...(msg ? [msg] : []))
            return
        }
        catch (err) {
            if (Date.now() - t > 5000) {
                throw err
            }
        }
        await new Promise((resolve) => setTimeout(resolve, 50))
    }
}


for (let k of KINDS) {

    describe(`e2e-timeRange ${k.title}`, function() {

        let bundle = ''
        let browser = null
        let ctx = null
        let page = null
        let logs = null

        before(async function() {
            this.timeout(180000)
            bundle = await bundleEntry(`e2e-timeRange-${k.kind}`, 'test/tools/e2e-entry-timeRange.mjs', { srcDir: SRC })
            browser = await launchBrowser()
        })

        after(async function() {
            if (browser) {
                await browser.close()
            }
            removeBundle(`e2e-timeRange-${k.kind}`)
        })

        afterEach(async function() {
            if (ctx) {
                await ctx.close()
                ctx = null
            }
        })

        //open, 開新頁面並掛載組件(同案內之前一頁先關閉); 各欄之日與時分彈窗以組件之labelContent屬性指定wtlp(dp0、dp1、mp0、mp1)
        let open = async (props = {}, opt = {}) => {
            if (ctx) {
                await ctx.close()
                ctx = null
            }
            let o = await openPage(browser, bundle, { viewport: VIEW })
            ctx = o.ctx
            page = o.page
            logs = o.logs
            if (opt.today) {
                //固定今日: 只位移Date(由指定時刻起隨真實時間前進)。不可用page.clock, 其連performance.now一併替換, 使Vue 2之事件時戳防護忽略其後掛上之監聽(清單項目點擊無反應)
                await page.evaluate((iso) => {
                    let RealDate = Date
                    let base = new RealDate(iso).getTime()
                    let t0 = performance.now()
                    let now = () => base + Math.floor(performance.now() - t0)
                    window.Date = class extends RealDate {
                        constructor(...args) {
                            super(...(args.length ? args : [now()]))
                        }

                        static now() {
                            return now()
                        }
                    }
                }, opt.today)
            }
            let labels = {}
            k.fields.forEach((f, i) => {
                labels[f.day.prop] = `dp${i}`
                if (f.minute) {
                    labels[f.minute.prop] = `mp${i}`
                }
            })
            await page.evaluate((cfg) => window.mountCase(cfg), { kind: opt.core ? `${k.kind}Core` : k.kind, renderers: opt.renderers === true, props: { ...labels, ...props } })
            await page.waitForSelector(`${k.fields[0].day.sel} [timedaycore="day"]`)
        }

        let assertNoError = () => {
            assert.deepStrictEqual(logs.pageerror, [])
            assert.deepStrictEqual(logs.error, [])
        }

        let dayEl = (f) => page.locator(`${f.day.sel} [timedaycore="day"]`)

        let dayText = async (f) => (await dayEl(f).innerText()).trim()

        let minuteText = async (f) => (await page.locator(f.minute.sel).innerText()).trim()

        let shownTexts = async () => {
            let rs = []
            for (let f of k.fields) {
                rs.push(f.minute ? [await dayText(f), await minuteText(f)] : [await dayText(f)])
            }
            return rs
        }

        let events = () => page.evaluate(() => window.events)

        //valueEvents, 值事件(不含焦點與click-left)
        let valueEvents = async () => (await events()).filter((e) => e.name !== 'update:focused' && e.name !== 'click-left')

        let focusedValues = async () => (await events()).filter((e) => e.name === 'update:focused').map((e) => e.value)

        let waitOpened = (label) => page.waitForSelector(`${panel(label)}[state="opened"]`)

        let waitHidden = (label) => page.waitForSelector(`${panel(label)}[state="hidden"]`, { state: 'attached' })

        let openDay = async (i) => {
            await dayEl(k.fields[i]).click()
            await waitOpened(`dp${i}`)
        }

        let openMinute = async (i) => {
            await page.locator(k.fields[i].minute.sel).click()
            await waitOpened(`mp${i}`)
            await page.waitForSelector(`${panel(`mp${i}`)} .WTextSuggestItem`)
        }

        let clickOutside = async () => {
            await page.locator('[data-testid="outside"]').click()
        }

        //readCal, 讀取日曆彈窗之標頭、星期列、日格與有底色(標示)之日
        let readCal = (label) => page.evaluate((s) => {
            let p = document.querySelector(s)
            let grids = Array.from(p.querySelectorAll('div')).filter((e) => e.style.gridTemplateColumns === 'repeat(7, 1fr)')
            let header = grids[0].previousElementSibling.children[1].innerText.trim()
            let cells = Array.from(grids[1].children)
            return {
                header,
                weekdays: Array.from(grids[0].children).map((e) => e.innerText.trim()),
                days: cells.map((e) => e.innerText.trim()),
                marked: cells.map((c) => c.firstElementChild).filter((e) => e && e.style.backgroundColor).map((e) => e.innerText.trim()),
            }
        }, panel(label))

        let dayCell = (label, d) => page.locator(`${panel(label)} [style*="grid-template-columns: repeat(7, 1fr)"]`).nth(1).getByText(String(d), { exact: true })

        let arrow = (label, ch) => page.locator(panel(label)).getByText(ch, { exact: true })

        //pickDay, 開啟第i欄之日曆、點選日d, 回傳點選前之日曆內容
        let pickDay = async (i, d) => {
            await openDay(i)
            let cal = await readCal(`dp${i}`)
            await dayCell(`dp${i}`, d).click()
            await waitHidden(`dp${i}`)
            return cal
        }

        let menuItem = (label, t) => page.locator(`${panel(label)} .WTextSuggestItem`).getByText(t, { exact: true })

        let pickMinute = async (i, t) => {
            await openMinute(i)
            await menuItem(`mp${i}`, t).click()
            await waitHidden(`mp${i}`)
        }

        //menuState, 時分清單捲動殼之位置、是否已到底、繪出之項目是否已蓋滿可視範圍(虛擬捲動於捲動後才重繪)
        let menuState = (label) => page.evaluate((s) => {
            let items = Array.from(document.querySelectorAll(`${s} .WTextSuggestItem`))
            let texts = items.map((e) => e.innerText.trim())
            let canScroll = (e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1
            let box = items.length > 0 ? items[0].parentElement : null
            while (box && !canScroll(box) && !box.matches(s)) {
                box = box.parentElement
            }
            if (!box || !canScroll(box)) {
                return { texts, top: 0, end: true, covered: items.length > 0 }
            }
            let rb = box.getBoundingClientRect()
            let rf = items[0].getBoundingClientRect()
            let rl = items[items.length - 1].getBoundingClientRect()
            return {
                texts,
                top: box.scrollTop,
                end: box.scrollTop >= box.scrollHeight - box.clientHeight - 1,
                covered: rf.top <= rb.top + rf.height && rl.bottom >= rb.bottom - rl.height,
            }
        }, panel(label))

        //waitMenu, 等清單捲離from(未捲動前給null)且重繪完成
        let waitMenu = async (label, from) => {
            let st = null
            let t0 = Date.now()
            while (Date.now() - t0 < 10000) {
                st = await menuState(label)
                if (st.covered && (from === null || st.top !== from)) {
                    return st
                }
                await new Promise((resolve) => setTimeout(resolve, 30))
            }
            assert.fail(`時分清單未完成捲動與重繪: ${JSON.stringify(st)}`)
        }

        //readMenu, 以滾輪捲動時分清單(清單為虛擬捲動, 只繪出視野內項目), 收集全部項目
        let readMenu = async (label) => {
            let all = []
            let add = (arr) => {
                for (let t of arr) {
                    if (!all.includes(t)) {
                        all.push(t)
                    }
                }
            }
            let rect = await page.locator(panel(label)).boundingBox()
            await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2)
            let st = await waitMenu(label, null)
            add(st.texts)
            for (let i = 0; i < 300 && !st.end; i++) {
                await page.mouse.wheel(0, 120) //小於清單顯示高度, 不會跳過項目
                st = await waitMenu(label, st.top)
                add(st.texts)
            }
            assert.ok(st.end, '時分清單未能捲至底')
            return all
        }

        //shell, 外框與左側圖示之實際樣式
        let shell = () => page.evaluate(() => {
            let icon = document.querySelector('.WShellEllipseIcon')
            let box = icon.parentElement
            let s = getComputedStyle(box)
            let si = getComputedStyle(icon)
            let svg = icon.querySelector('svg')
            return {
                padding: [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft],
                radius: s.borderTopLeftRadius,
                shadow: s.boxShadow === 'none' ? 'none' : 'shadow',
                background: s.backgroundColor,
                border: `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`,
                opacity: s.opacity,
                iconMargin: [si.marginLeft, si.marginRight],
                iconSize: svg.getAttribute('width'),
                iconColor: getComputedStyle(svg).fill,
                iconPath: svg.querySelector('path').getAttribute('d'),
                iconCount: document.querySelectorAll('.WShellEllipseIcon').length,
            }
        })

        let pick = (obj, keys) => keys.reduce((r, key) => ({ ...r, [key]: obj[key] }), {})

        let colorsNow = async () => pick(await shell(), ['background', 'border', 'iconColor'])

        let focusIn = (sel) => page.evaluate((s) => !!document.activeElement.closest(s), sel)

        //frames, 等兩個畫格(供「不應出現」之斷言前讓畫面更新完成)
        let frames = () => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))

        let iconEl = () => page.locator('.WShellEllipseIcon [shellellipse="leftIcon"]')

        //betweenText, 兩欄之間之連接文字
        let betweenText = () => page.evaluate((s) => document.querySelector(s).parentElement.children[1].innerText.trim(), k.betweenRoot)

        let betweenStyle = () => page.evaluate((s) => {
            let st = getComputedStyle(document.querySelector(s).parentElement.children[1])
            return [st.color, st.fontSize]
        }, k.betweenRoot)

        //sample, 各欄之代表值
        let SAMPLES = [['2024-03-15', '09:30'], ['2024-05-20', '14:45']]

        let sampleProps = () => k.fields.reduce((r, f, i) => ({ ...r, [f.key]: compose(k, SAMPLES[i][0], SAMPLES[i][1]) }), {})

        it('T01 預設顯示: 各欄為Select a date(時分00:00), 圖示為mdiClockOutline, 掛載不發出任何事件', async function() {
            await open()
            assert.deepStrictEqual(await shownTexts(), k.fields.map((f) => (f.minute ? ['Select a date', '00:00'] : ['Select a date'])))
            if (k.betweenRoot) {
                assert.strictEqual(await betweenText(), 'to')
            }
            let s = await shell()
            assert.strictEqual(s.iconCount, 1)
            assert.strictEqual(s.iconPath, mdiClockOutline)
            assert.deepStrictEqual(await events(), [])
            assertNoError()
        })

        it('T02 顯示綁定值(秒不顯示); 使用端改值即更新, 不發出事件', async function() {
            let props = k.fields.reduce((r, f, i) => ({ ...r, [f.key]: hasMinute(k) ? `${SAMPLES[i][0]}T${SAMPLES[i][1]}:45` : SAMPLES[i][0] }), {})
            await open(props)
            assert.deepStrictEqual(await shownTexts(), k.fields.map((f, i) => (f.minute ? SAMPLES[i] : [SAMPLES[i][0]])))
            //使用端改值: 只更新顯示
            let next = [['2030-01-31', '18:00'], ['2031-12-31', '08:15']]
            await page.evaluate((p) => window.setProps(p), k.fields.reduce((r, f, i) => ({ ...r, [f.key]: compose(k, next[i][0], next[i][1]) }), {}))
            await poll(shownTexts, k.fields.map((f, i) => (f.minute ? next[i] : [next[i][0]])))
            //其後以真操作發出事件: 事件列僅有此次操作者, 即改值未回送任何事件
            await pickDay(0, 15)
            await poll(valueEvents, [{ name: k.fields[0].event, value: compose(k, '2030-01-15', next[0][1]) }])
            await poll(focusedValues, [true, false])
            assertNoError()
        })

        it('T03 點日格: 只發出該欄之事件(值為所點日, 時分不變), 彈窗收合, focused由true回false', async function() {
            await open(sampleProps())
            for (let i = 0; i < k.fields.length; i++) {
                let f = k.fields[i]
                let [day, time] = SAMPLES[i]
                let [y, m, d] = day.split('-').map(Number)
                await page.evaluate(() => window.events.splice(0))
                let cal = await pickDay(i, 7)
                assert.strictEqual(cal.header, `${y}y ${m}m`)
                assert.deepStrictEqual(cal.weekdays, WEEKDAYS)
                assert.deepStrictEqual(cal.days, calDays(y, m))
                assert.deepStrictEqual(cal.marked, [String(d)])
                let next = `${y}-${pad(m)}-07`
                await poll(valueEvents, [{ name: f.event, value: compose(k, next, time) }])
                await poll(focusedValues, [true, false])
                await poll(() => dayText(f), next)
                assert.strictEqual(await page.evaluate((key) => window.getValue(key), f.key), compose(k, next, time))
                //他欄不變
                for (let j = 0; j < k.fields.length; j++) {
                    if (j !== i) {
                        assert.strictEqual(await dayText(k.fields[j]), j < i ? `${SAMPLES[j][0].slice(0, 8)}07` : SAMPLES[j][0])
                    }
                }
            }
            assertNoError()
        })

        //T04表: [起始日, 翻頁箭頭, 翻到之年, 翻到之月, 點選日]
        let BOUNDS = [
            ['2023-12-31', '›', 2024, 1, 1], //跨年往後
            ['2024-01-01', '‹', 2023, 12, 31], //跨年往前
            ['2024-03-31', '‹', 2024, 2, 29], //跨月至閏年二月
            ['2023-01-31', '›', 2023, 2, 28], //跨月至平年二月
            ['2100-03-01', '‹', 2100, 2, 28], //百年非閏
            ['2000-01-15', '›', 2000, 2, 29], //四百年閏
            ['2024-02-29', null, 2024, 2, 1], //閏日本身為綁定值
        ]

        it('T04 邊界日期(跨月、跨年、閏年二月、百年): 日格依曆法, 發出之日為所見之日', async function() {
            await open(sampleProps())
            for (let i = 0; i < k.fields.length; i++) {
                let f = k.fields[i]
                for (let [from, nav, y, m, d] of BOUNDS) {
                    await page.evaluate((p) => window.setProps(p), { [f.key]: compose(k, from, '09:30') })
                    await poll(() => dayText(f), from)
                    await page.evaluate(() => window.events.splice(0))
                    await openDay(i)
                    if (nav) {
                        await arrow(`dp${i}`, nav).click()
                    }
                    await poll(async () => (await readCal(`dp${i}`)).header, `${y}y ${m}m`)
                    let cal = await readCal(`dp${i}`)
                    assert.deepStrictEqual(cal.days, calDays(y, m), `${from} ${nav} 之日格`)
                    await dayCell(`dp${i}`, d).click()
                    await waitHidden(`dp${i}`)
                    let day = `${y}-${pad(m)}-${pad(d)}`
                    await poll(valueEvents, [{ name: f.event, value: compose(k, day, '09:30') }], `${from} ${nav} 之發出值`)
                    await poll(() => dayText(f), day)
                }
            }
            assertNoError()
        })

        it('T05 無效日期: 日欄顯示textEmpty, 時分照顯示; 開啟時日曆在今日並標示今日(R-TD-TODAY)', async function() {
            await open({}, { today: TODAY })
            for (let bad of ['2023-02-29', '2024-13-01', 'abc', '2024/01/01']) {
                await page.evaluate((p) => window.setProps(p), k.fields.reduce((r, f) => ({ ...r, [f.key]: compose(k, bad, '09:30') }), {}))
                await poll(shownTexts, k.fields.map((f) => (f.minute ? ['Select a date', '09:30'] : ['Select a date'])), bad)
            }
            for (let i = 0; i < k.fields.length; i++) {
                await openDay(i)
                let cal = await readCal(`dp${i}`)
                assert.strictEqual(cal.header, '2024y 2m')
                assert.deepStrictEqual(cal.days, calDays(2024, 2))
                assert.deepStrictEqual(cal.marked, ['29'])
                await clickOutside()
                await waitHidden(`dp${i}`)
            }
            assert.deepStrictEqual(await valueEvents(), [])
            assertNoError()
        })

        if (hasMinute(k)) {

            it('T06 時分格式無效或未給: 顯示00:00; 之後點日格發出之時分為00:00', async function() {
                await open()
                for (let bad of ['2024-03-15', '2024-03-15T9:30', '2024-03-15Tab:cd', '2024-03-15T0930', '2024-03-15T', '2024-03-15T1a:00', '2024-03-15T10:a0']) {
                    await page.evaluate((p) => window.setProps(p), k.fields.reduce((r, f) => ({ ...r, [f.key]: bad }), {}))
                    await poll(shownTexts, k.fields.map(() => ['2024-03-15', '00:00']), bad)
                }
                await pickDay(0, 20)
                await poll(valueEvents, [{ name: k.fields[0].event, value: '2024-03-20T00:00:00' }])
                assertNoError()
            })

            it('T06b 時分數值超界視同無效顯示00:00, 點日格後照常發出; 上界23:59照原值', async function() {
                for (let [time, shown] of [['23:59', '23:59'], ['24:00', '00:00'], ['12:60', '00:00'], ['99:99', '00:00']]) {
                    await open(k.fields.reduce((r, f) => ({ ...r, [f.key]: `2024-03-15T${time}:00` }), {}))
                    assert.deepStrictEqual(await shownTexts(), k.fields.map(() => ['2024-03-15', shown]), time)
                }
                await pickDay(0, 20)
                await poll(valueEvents, [{ name: k.fields[0].event, value: '2024-03-20T00:00:00' }])
            })

        }

        if (k.fields.length === 2) {

            it('T07 起訖相反: 原樣顯示使用端給的兩值且不改寫; 之後選日只發出該欄事件', async function() {
                let props = { [k.fields[0].key]: compose(k, '2024-03-20', '15:00'), [k.fields[1].key]: compose(k, '2024-03-10', '09:00') }
                await open(props)
                assert.deepStrictEqual(await shownTexts(), hasMinute(k) ? [['2024-03-20', '15:00'], ['2024-03-10', '09:00']] : [['2024-03-20'], ['2024-03-10']])
                await pickDay(0, 25)
                await poll(valueEvents, [{ name: k.fields[0].event, value: compose(k, '2024-03-25', '15:00') }])
                assert.strictEqual(await page.evaluate((key) => window.getValue(key), k.fields[1].key), props[k.fields[1].key])
                assert.strictEqual(await dayText(k.fields[1]), '2024-03-10')
                if (hasMinute(k)) {
                    //迄欄時分可早於起欄
                    await page.evaluate(() => window.events.splice(0))
                    await pickMinute(1, '08:00')
                    await poll(valueEvents, [{ name: k.fields[1].event, value: '2024-03-10T08:00:00' }])
                    assert.strictEqual(await minuteText(k.fields[0]), '15:00')
                }
                assertNoError()
            })

            it('T08 起訖同一時點: 兩欄顯示相同, 迄欄點同一日只發出迄欄事件', async function() {
                let same = compose(k, '2024-02-29', '12:00')
                await open({ [k.fields[0].key]: same, [k.fields[1].key]: same })
                assert.deepStrictEqual(await shownTexts(), k.fields.map((f) => (f.minute ? ['2024-02-29', '12:00'] : ['2024-02-29'])))
                await pickDay(1, 29)
                await poll(valueEvents, [{ name: k.fields[1].event, value: same }])
                assertNoError()
            })

        }

        it('T09 點外側關閉日曆與時分清單: 收合, focused回false, 不發出值事件', async function() {
            await open(sampleProps())
            for (let i = 0; i < k.fields.length; i++) {
                await page.evaluate(() => window.events.splice(0))
                await openDay(i)
                await poll(focusedValues, [true])
                await clickOutside()
                await waitHidden(`dp${i}`)
                await poll(focusedValues, [true, false])
                if (k.fields[i].minute) {
                    await page.evaluate(() => window.events.splice(0))
                    await openMinute(i)
                    await poll(focusedValues, [true])
                    await clickOutside()
                    await waitHidden(`mp${i}`)
                    await poll(focusedValues, [true, false])
                }
                assert.deepStrictEqual(await valueEvents(), [])
            }
            assertNoError()
        })

        it('T10 editable為false: 淡化, 不開啟彈窗、不發事件、無Tab停駐點; 改回true後可開啟; 僅寫屬性名視為true', async function() {
            //rootCursor, 組件根元素之游標(可編輯時為pointer)
            let rootCursor = () => page.evaluate(() => getComputedStyle(document.querySelector('[changeparam]')).cursor)
            await open({ ...sampleProps(), editable: false })
            assert.notStrictEqual(await rootCursor(), 'pointer')
            //Tab: 組件內無停駐點, 由頁首第一次Tab即到組件外之按鈕(須在任何點擊之前, 點擊會改變Tab起點)
            await page.keyboard.press('Tab')
            assert.strictEqual(await focusIn('[data-testid="outside"]'), true)
            assert.strictEqual((await shell()).opacity, '0.6')
            await iconEl().click()
            for (let i = 0; i < k.fields.length; i++) {
                await dayEl(k.fields[i]).click()
                assert.notStrictEqual(await dayEl(k.fields[i]).evaluate((e) => getComputedStyle(e).cursor), 'pointer')
                if (k.fields[i].minute) {
                    await page.locator(k.fields[i].minute.sel).click()
                }
            }
            await frames()
            assert.strictEqual(await page.locator('.WPopperFix:not([state="hidden"])').count(), 0)
            assert.deepStrictEqual(await events(), [])
            //正向對照: 改回可編輯後同一點擊即開啟, 事件列只有改回後者
            await page.evaluate((p) => window.setProps(p), { editable: true })
            await poll(async () => (await shell()).opacity, '1') //外框有0.3s過場
            assert.strictEqual(await rootCursor(), 'pointer')
            await openDay(0)
            await poll(events, [{ name: 'update:focused', value: true }])
            assertNoError()
            //僅寫屬性名時值為空字串, 依Boolean宣告視為true
            await open({ ...sampleProps(), editable: '' })
            await poll(async () => (await shell()).opacity, '1')
            assert.strictEqual(await rootCursor(), 'pointer')
            await openDay(0)
            assertNoError()
        })

        it('T11 滑鼠點左側圖示發出click-left一次', async function() {
            await open(sampleProps())
            await iconEl().click()
            await poll(events, [{ name: 'click-left', value: null }])
            assertNoError()
        })

        it('T12 文字類屬性: textEmpty、between、textFontSize、textColor、時分欄之expansionIcon', async function() {
            await open()
            if (hasMinute(k)) {
                let svg = page.locator(`${k.fields[0].minute.sel} svg`)
                assert.strictEqual(await svg.locator('path').getAttribute('d'), mdiPlay)
                assert.strictEqual(await svg.getAttribute('width'), '18')
                assert.strictEqual(await svg.evaluate((e) => getComputedStyle(e).fill), 'rgb(158, 158, 158)')
            }
            await open({
                textEmpty: '請選日期',
                between: '~',
                textFontSize: '20px',
                textColor: 'teal',
                expansionIcon: mdiStar,
                expansionIconSize: 30,
                expansionIconColor: 'indigo',
            })
            for (let f of k.fields) {
                assert.strictEqual(await dayText(f), '請選日期')
                assert.deepStrictEqual(await dayEl(f).evaluate((e) => [getComputedStyle(e).color, getComputedStyle(e).fontSize]), ['rgb(0, 150, 136)', '20px'])
                if (f.minute) {
                    let st = await page.locator(f.minute.sel).evaluate((e) => {
                        let el = Array.from(e.querySelectorAll('div')).find((d) => d.innerText.trim() === '00:00' && d.children.length === 0)
                        return [getComputedStyle(el).color, getComputedStyle(el).fontSize]
                    })
                    assert.deepStrictEqual(st, ['rgb(0, 150, 136)', '20px'])
                    let svg = page.locator(`${f.minute.sel} svg`)
                    assert.strictEqual(await svg.locator('path').getAttribute('d'), mdiStar)
                    assert.strictEqual(await svg.getAttribute('width'), '30')
                    await poll(() => svg.evaluate((e) => getComputedStyle(e).fill), 'rgb(63, 81, 181)')
                }
            }
            if (k.betweenRoot) {
                assert.strictEqual(await betweenText(), '~')
                assert.deepStrictEqual(await betweenStyle(), ['rgb(0, 150, 136)', '20px'])
                await page.evaluate((p) => window.setProps(p), { between: '' })
                await poll(betweenText, '')
            }
            assertNoError()
        })

        if (hasMinute(k)) {

            it('T13 時分清單預設: hourMin 8至hourMax 18, 每15分', async function() {
                await open(sampleProps())
                for (let i = 0; i < k.fields.length; i++) {
                    await openMinute(i)
                    let list = await readMenu(`mp${i}`)
                    assert.deepStrictEqual(list, genList(8, 18, 15))
                    assert.strictEqual(list.length, 44)
                    await clickOutside()
                    await waitHidden(`mp${i}`)
                }
                assertNoError()
            })

            //T14表: [屬性, 預期清單]
            let LISTS = [
                [{ hourMin: 9, hourMax: 10, minuteInter: 20 }, ['09:00', '09:20', '09:40', '10:00', '10:20', '10:40']],
                [{ hourMin: 0, hourMax: 23, minuteInter: 60 }, genList(0, 23, 60)],
                [{ hourMin: 10, hourMax: 10 }, ['10:00', '10:15', '10:30', '10:45']],
                [{ hourMin: 9, hourMax: 9, minuteInter: 7 }, ['09:00', '09:07', '09:14', '09:21', '09:28', '09:35', '09:42', '09:49', '09:56']],
                [{ hourMin: 9, hourMax: 9, minuteInter: 10 }, ['09:00', '09:10', '09:20', '09:30', '09:40', '09:50']],
                [{ hourMin: 9, hourMax: 9, minuteInter: 59 }, ['09:00', '09:59']],
                [{ hourMin: 9, hourMax: 9, minuteInter: 1 }, genList(9, 9, 1)],
                [{ hourMin: 23, hourMax: 24 }, genList(23, 23, 15)],
                [{ hourMin: 9, hourMax: 10, minuteInter: 20, minutesCustom: ['08:05', '12:34', '23:59'] }, ['08:05', '12:34', '23:59']],
                [{ minutesCustom: ['08:05', '24:00', '9:30', '12:60', '12:34'] }, ['08:05', '12:34']],
            ]

            it('T14 自訂hourMin、hourMax、minuteInter與minutesCustom(覆蓋前三者), 選取後發出所選時分', async function() {
                for (let [props, expected] of LISTS) {
                    await open({ ...sampleProps(), ...props })
                    let last = k.fields.length - 1
                    await openMinute(last)
                    assert.deepStrictEqual(await readMenu(`mp${last}`), expected, JSON.stringify(props))
                    await page.evaluate(() => window.events.splice(0))
                    let t = expected[expected.length - 1]
                    await menuItem(`mp${last}`, t).click() //清單已捲至末項
                    await waitHidden(`mp${last}`)
                    await poll(valueEvents, [{ name: k.fields[last].event, value: `${SAMPLES[last][0]}T${t}:00` }], JSON.stringify(props))
                    await poll(() => minuteText(k.fields[last]), t)
                    assertNoError()
                }
            })

            it('T15 無可選時分(起時大於迄時、負數、非整數、切分為0、起時超過23、空陣列)時點擊不開啟清單、不發事件; 改為有效後點一次即開啟', async function() {
                let BAD = [{ hourMin: 12, hourMax: 10 }, { hourMin: -1, hourMax: 10 }, { minuteInter: 1.5 }, { minuteInter: 0 }, { hourMin: 24, hourMax: 25 }, { minutesCustom: [] }]
                for (let bad of BAD) {
                    await open({ ...sampleProps(), ...bad })
                    await page.locator(k.fields[0].minute.sel).click()
                    //組件以20ms計時器處理點擊, 於其後之計時器與重繪再觀察; 點擊確有作用由末段之正向對照證明
                    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 100)))
                    await frames()
                    assert.deepStrictEqual(await events(), [], JSON.stringify(bad))
                    assert.strictEqual(await page.locator(`${panel('mp0')}:not([state="hidden"])`).count(), 0, JSON.stringify(bad))
                    assert.strictEqual(await page.locator(`${panel('mp0')} .WTextSuggestItem`).count(), 0, JSON.stringify(bad))
                    assertNoError()
                }
                //正向對照: 參數改回有效, 同一處再點一次即開啟並取得焦點, 點外側改回
                await page.evaluate((p) => window.setProps(p), { minutesCustom: null })
                await openMinute(0)
                await poll(focusedValues, [true])
                assert.strictEqual(await menuItem('mp0', '08:00').count(), 1)
                await clickOutside()
                await waitHidden('mp0')
                await poll(focusedValues, [true, false])
                assert.deepStrictEqual(await valueEvents(), [])
                assertNoError()
            })

            it('T15b minutesCustom非陣列時依hourMin、hourMax、minuteInter產生', async function() {
                await open({ ...sampleProps(), hourMin: 7, hourMax: 7, minuteInter: 30, minutesCustom: '' })
                await openMinute(0)
                assert.deepStrictEqual(await readMenu('mp0'), ['07:00', '07:30'])
                assert.deepStrictEqual(logs.pageerror, [])
                //型別不符由Vue之prop檢查告知
                assert.strictEqual(logs.error.every((e) => e.includes('minutesCustom')), true, logs.error.join('\n'))
            })

            it('T21 未選日期時先選時分: 不發出事件並顯示所選時分; 選日期後一併發出', async function() {
                await open({}, { today: TODAY })
                for (let i = 0; i < k.fields.length; i++) {
                    let f = k.fields[i]
                    await page.evaluate(() => window.events.splice(0))
                    await pickMinute(i, '09:30')
                    await poll(focusedValues, [true, false])
                    assert.deepStrictEqual(await valueEvents(), [])
                    assert.strictEqual(await minuteText(f), '09:30')
                    assert.strictEqual(await dayText(f), 'Select a date')
                    await pickDay(i, 15)
                    await poll(valueEvents, [{ name: f.event, value: '2024-02-15T09:30:00' }])
                    await poll(() => dayText(f), '2024-02-15')
                    assert.strictEqual(await minuteText(f), '09:30')
                }
                assertNoError()
            })

            it('T22 未給值時只選日期: 發出該日00:00:00', async function() {
                await open({}, { today: TODAY })
                for (let i = 0; i < k.fields.length; i++) {
                    await page.evaluate(() => window.events.splice(0))
                    await pickDay(i, 29)
                    await poll(valueEvents, [{ name: k.fields[i].event, value: '2024-02-29T00:00:00' }])
                }
                assertNoError()
            })

        }

        it('T16 外框屬性之預設與指定值: 內距、圓角、陰影、底色、框色、圖示與其尺寸、顏色、間距', async function() {
            await open(sampleProps())
            let white = 'rgb(255, 255, 255)'
            assert.deepStrictEqual(await shell(), {
                padding: ['2px', '15px', '2px', '15px'],
                radius: '30px',
                shadow: 'shadow',
                background: white,
                border: `1px solid ${white}`,
                opacity: '1',
                iconMargin: ['-10px', '5px'],
                iconSize: '24',
                iconColor: 'rgb(255, 138, 101)',
                iconPath: mdiClockOutline,
                iconCount: 1,
            })
            await open({
                ...sampleProps(),
                paddingStyle: { v: 6, h: 30 },
                borderRadius: 0,
                shadow: false,
                backgroundColor: 'teal',
                borderColor: 'indigo',
                icon: mdiAccount,
                iconSize: 32,
                iconColor: 'pink',
                iconShiftOuter: -4,
                iconShiftInner: 12,
            })
            await poll(shell, {
                padding: ['6px', '30px', '6px', '30px'],
                radius: '0px',
                shadow: 'none',
                background: 'rgb(0, 150, 136)',
                border: '1px solid rgb(63, 81, 181)',
                opacity: '1',
                iconMargin: ['-4px', '12px'],
                iconSize: '32',
                iconColor: 'rgb(233, 30, 99)',
                iconPath: mdiAccount,
                iconCount: 1,
            })
            assertNoError()
        })

        it('T17 移入與聚焦之顏色: 滑鼠移入、focused屬性、鍵盤開啟彈窗, 離開後恢復', async function() {
            await open({
                ...sampleProps(),
                iconColorHover: 'green',
                backgroundColorHover: '#112233',
                borderColorHover: 'pink',
                iconColorFocus: 'indigo',
                backgroundColorFocus: '#445566',
                borderColorFocus: 'teal',
            })
            let normal = { background: 'rgb(255, 255, 255)', border: '1px solid rgb(255, 255, 255)', iconColor: 'rgb(255, 138, 101)' }
            let hover = { background: 'rgb(17, 34, 51)', border: '1px solid rgb(233, 30, 99)', iconColor: 'rgb(76, 175, 80)' }
            let focus = { background: 'rgb(68, 85, 102)', border: '1px solid rgb(0, 150, 136)', iconColor: 'rgb(63, 81, 181)' }
            await poll(colorsNow, normal)
            await iconEl().hover()
            await poll(colorsNow, hover)
            await page.mouse.move(900, 500)
            await poll(colorsNow, normal)
            await page.evaluate((p) => window.setProps(p), { focused: true })
            await poll(colorsNow, focus)
            await page.evaluate((p) => window.setProps(p), { focused: false })
            await poll(colorsNow, normal)
            //鍵盤開啟日曆(滑鼠不在組件上): 聚焦色, Esc關閉後恢復
            await page.keyboard.press('Tab')
            await page.keyboard.press('Tab')
            assert.strictEqual(await focusIn(k.fields[0].day.sel), true)
            await page.keyboard.press('Enter')
            await waitOpened('dp0')
            await poll(colorsNow, focus)
            await page.keyboard.press('Escape')
            await waitHidden('dp0')
            await poll(colorsNow, normal)
            assertNoError()
        })

        it('T18 iconTooltip: 移入圖示顯示提示文字; 未給時無提示', async function() {
            await open(sampleProps())
            await iconEl().hover()
            await frames()
            assert.strictEqual(await page.locator('.WPopperFix:not([state="hidden"])').count(), 0)
            await open({ ...sampleProps(), iconTooltip: '提示文字' })
            await iconEl().hover()
            let tip = page.locator('.WPopperFix[state="opened"]')
            await tip.waitFor()
            assert.strictEqual((await tip.innerText()).trim(), '提示文字')
            assertNoError()
        })

        it('T19 日曆外觀: 選取日底色pickColor與白字、移入未選日底色hoverColor; funRender函數用於日、月、年檢視', async function() {
            let bg = (label, d) => dayCell(label, d).evaluate((e) => [getComputedStyle(e).backgroundColor, getComputedStyle(e).color])
            for (let [props, picked, hovered] of [
                [{}, 'rgb(244, 81, 30)', 'rgb(221, 221, 221)'],
                [{ pickColor: 'teal', hoverColor: '#abcdef' }, 'rgb(0, 150, 136)', 'rgb(171, 205, 239)'],
            ]) {
                await open({ ...sampleProps(), ...props })
                for (let i = 0; i < k.fields.length; i++) {
                    let d = Number(SAMPLES[i][0].slice(8))
                    await openDay(i)
                    await poll(() => bg(`dp${i}`, d), [picked, 'rgb(255, 255, 255)'])
                    await dayCell(`dp${i}`, 8).hover()
                    await poll(async () => (await bg(`dp${i}`, 8))[0], hovered)
                    await dayCell(`dp${i}`, d).hover() //選取日移入不改色
                    await poll(async () => (await bg(`dp${i}`, 8))[0], 'rgba(0, 0, 0, 0)')
                    assert.strictEqual((await bg(`dp${i}`, d))[0], picked)
                    await clickOutside()
                    await waitHidden(`dp${i}`)
                }
            }
            //預設之標頭為'{年}y {月}m'、月檢視'{月}m'
            await open(sampleProps())
            await openDay(0)
            await page.locator(panel('dp0')).getByText('2024y 3m', { exact: true }).click()
            for (let m = 1; m <= 12; m++) {
                assert.strictEqual(await page.locator(panel('dp0')).getByText(`${m}m`, { exact: true }).count(), 1)
            }
            await open(sampleProps(), { renderers: true })
            for (let i = 0; i < k.fields.length; i++) {
                let [y, m] = SAMPLES[i][0].split('-').map(Number)
                await openDay(i)
                let cal = await readCal(`dp${i}`)
                assert.strictEqual(cal.header, `Y${y} M${m}`)
                assert.deepStrictEqual(cal.weekdays, ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6'])
                await page.locator(panel(`dp${i}`)).getByText(`Y${y} M${m}`, { exact: true }).click()
                for (let mm = 1; mm <= 12; mm++) {
                    assert.strictEqual(await page.locator(panel(`dp${i}`)).getByText(`M${mm}`, { exact: true }).count(), 1)
                }
                await page.locator(panel(`dp${i}`)).getByText(`Y${y}`, { exact: true }).click()
                assert.strictEqual(await page.locator(panel(`dp${i}`)).getByText(`Y${y - 1}`, { exact: true }).count(), 1)
                assert.strictEqual(await page.locator(panel(`dp${i}`)).getByText(String(y), { exact: true }).count(), 0)
                await clickOutside()
                await waitHidden(`dp${i}`)
            }
            assertNoError()
        })

        it('T20 placementDistX、placementDistY: 彈窗位於欄位下方, 依指定距離平移', async function() {
            //anchor, 觸發層(可聚焦之外層)與彈窗之位置差
            let offset = async (sel, label) => {
                let a = await page.locator(sel).evaluate((e) => {
                    let t = e.closest('[tabindex]') || e.querySelector('[tabindex]')
                    let r = t.getBoundingClientRect()
                    return { x: r.x, b: r.bottom }
                })
                let p = await page.locator(panel(label)).boundingBox()
                return [Math.round(p.x - a.x) || 0, Math.round(p.y - a.b) || 0] //-0歸0
            }
            for (let [props, expected] of [[{}, [0, 7]], [{ placementDistX: 30, placementDistY: 20 }, [30, 20]]]) {
                await open({ ...sampleProps(), ...props })
                for (let i = 0; i < k.fields.length; i++) {
                    await openDay(i)
                    await poll(() => offset(`${k.fields[i].day.sel} [timedaycore="day"]`, `dp${i}`), expected, `日曆 ${JSON.stringify(props)}`)
                    await clickOutside()
                    await waitHidden(`dp${i}`)
                    if (k.fields[i].minute) {
                        await openMinute(i)
                        await poll(() => offset(k.fields[i].minute.sel, `mp${i}`), expected, `時分清單 ${JSON.stringify(props)}`)
                        await clickOutside()
                        await waitHidden(`mp${i}`)
                    }
                }
            }
            assertNoError()
        })

        it('T23 鍵盤: Tab依序停駐(圖示、各欄); 圖示按Enter發出click-left; 日期欄Enter開啟、焦點移入、Esc關閉後交回', async function() {
            await open(sampleProps())
            let stops = ['.WShellEllipseIcon']
            for (let f of k.fields) {
                stops.push(f.day.sel)
                if (f.minute) {
                    stops.push(f.minute.sel)
                }
            }
            stops.push('[data-testid="outside"]')
            for (let s of stops) {
                await page.keyboard.press('Tab')
                assert.strictEqual(await focusIn(s), true, `Tab至${s}`)
            }
            for (let i = stops.length - 2; i >= 0; i--) {
                await page.keyboard.press('Shift+Tab')
                assert.strictEqual(await focusIn(stops[i]), true, `Shift+Tab至${stops[i]}`)
            }
            await page.keyboard.press('Enter')
            await poll(events, [{ name: 'click-left', value: null }])
            await page.evaluate(() => window.events.splice(0))
            await page.keyboard.press('Tab')
            await page.keyboard.press('Enter')
            await waitOpened('dp0')
            await poll(() => focusIn(panel('dp0')), true)
            await page.keyboard.press('Escape')
            await waitHidden('dp0')
            await poll(() => focusIn(k.fields[0].day.sel), true)
            await poll(focusedValues, [true, false])
            assert.deepStrictEqual(await valueEvents(), [])
            assertNoError()
        })

        if (hasMinute(k)) {

            it('T24 鍵盤: 時分欄按空白鍵開啟, Tab至次項按Enter選取, 發出值並交回焦點', async function() {
                await open(sampleProps())
                let last = k.fields.length - 1
                let f = k.fields[last]
                await dayEl(f).evaluate((e) => e.closest('[tabindex]').focus()) //起點: 該欄之日期停駐點
                await page.keyboard.press('Tab')
                assert.strictEqual(await focusIn(f.minute.sel), true)
                await page.keyboard.press('Space')
                await waitOpened(`mp${last}`)
                await poll(() => page.evaluate(() => document.activeElement.innerText.trim()), '08:00')
                await page.keyboard.press('Tab')
                await poll(() => page.evaluate(() => document.activeElement.innerText.trim()), '08:15')
                await page.keyboard.press('Enter')
                await waitHidden(`mp${last}`)
                await poll(valueEvents, [{ name: f.event, value: `${SAMPLES[last][0]}T08:15:00` }])
                await poll(() => focusIn(f.minute.sel), true)
                await poll(focusedValues, [true, false])
                assertNoError()
            })

        }

        it('T25 Core組件單獨使用: 未給值與屬性時之預設顯示、清單預設與選日事件', async function() {
            await open({}, { core: true, today: TODAY })
            assert.deepStrictEqual(await shownTexts(), k.fields.map((f) => (f.minute ? ['Select a date', '00:00'] : ['Select a date'])))
            for (let f of k.fields) {
                assert.deepStrictEqual(await dayEl(f).evaluate((e) => [getComputedStyle(e).color, getComputedStyle(e).fontSize]), ['rgb(0, 0, 0)', '13.6px'])
            }
            if (k.betweenRoot) {
                assert.strictEqual(await betweenText(), 'to')
            }
            if (hasMinute(k)) {
                let svg = page.locator(`${k.fields[0].minute.sel} svg`)
                assert.strictEqual(await svg.locator('path').getAttribute('d'), mdiPlay)
                assert.strictEqual(await svg.getAttribute('width'), '18')
                await openMinute(0)
                assert.deepStrictEqual(await readMenu('mp0'), genList(8, 18, 15))
                await clickOutside()
                await waitHidden('mp0')
            }
            await page.evaluate(() => window.events.splice(0))
            await pickDay(0, 15)
            await poll(valueEvents, [{ name: k.fields[0].event, value: compose(k, '2024-02-15', '00:00') }])
            assertNoError()
        })

    })

}
