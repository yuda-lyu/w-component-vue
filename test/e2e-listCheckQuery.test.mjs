import path from 'path'
import assert from 'assert/strict'
import { mdiCheckboxMarked, mdiCheckCircle } from '@mdi/js/mdi.js'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-listCheckQuery: WListCheck與WListRadio於過濾後點擊項目之事件(規則帳本二十二: R-LST-REALIND)
//  click之item為所點之項目, kitem為其於items內之索引(items[kitem]即item); input之值同未過濾時
//  過濾逐項判斷: 物件以queryKeysPickForObjItem所指各鍵(預設text)、其餘以其文字比對, 可混用(R-LST-QUERY)
//  內容完全相同之項目視為同一項: 勾選同時顯示於各筆, 再點任一筆即一併取消(多選), input只含該內容一次, kitem仍為所點之那一筆(R-LST-SAME)
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(改動前副本、變異副本)


let NAME = 'e2e-listCheckQuery'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null


let TEXTS = ['apple', 'banana', 'cherry', 'cherry pie']
let OBJS = TEXTS.map((text, k) => ({ id: `id-${k}`, text }))


describe(NAME, function() {
    this.timeout(60000)

    let bundle = null
    let browser = null
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-listCheckQuery.mjs', { srcDir: SRC })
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
    beforeEach(async function() {
        let r = await openPage(browser, bundle)
        ctx = r.ctx
        page = r.page
        logs = r.logs
    })
    afterEach(async function() {
        if (ctx) {
            await ctx.close()
            ctx = null
        }
    })

    //clickText, 以真滑鼠點第n個文字恰為text之項目, 並取回該次點擊所發之事件
    let clickText = async (text, n = 0) => {
        await page.evaluate(() => {
            window.log = []
        })
        await page.getByText(text, { exact: true }).nth(n).click()
        await page.waitForFunction(() => window.log.length >= 2, null, { timeout: 5000 })
        return Object.fromEntries(await page.evaluate(() => window.log))
    }

    //rows, 目前顯示之各列[文字, 是否核選]
    let rows = async () => (await page.evaluate(() => window.rows())).map(([t, d]) => [t, d === mdiCheckboxMarked || d === mdiCheckCircle])
    let waitTexts = async (texts) => {
        await page.waitForFunction((q) => JSON.stringify(window.rows().map((r) => r[0])) === q, JSON.stringify(texts), { timeout: 5000 }).catch(async () => {
            assert.deepEqual((await rows()).map((r) => r[0]), texts)
        })
    }

    let waitRows = async (want) => {
        await page.waitForFunction(([q, on]) => JSON.stringify(window.rows().map(([t, d]) => [t, on.includes(d)])) === q, [JSON.stringify(want), [mdiCheckboxMarked, mdiCheckCircle]], { timeout: 3000 }).catch(async () => {
            assert.deepEqual(await rows(), want)
        })
    }

    for (let comp of ['WListCheck', 'WListRadio']) {
        let wrap = (v) => (comp === 'WListCheck' ? [v] : v) //多選之值為陣列

        //[說明, items, [[query, 應列出者之索引]…]]
        let QUERIES = [
            ['字串', ['apple', 'banana', 'cherry', 'Cherry pie'], [['cherry', [2, 3]], ['an', [1]], ['pie apple', [0, 3]], ['zzz', []], ['', [0, 1, 2, 3]]]],
            ['數字字串', ['10', '21', '210', '33'], [['21', [1, 2]], ['3', [3]], ['0', [0, 2]]]],
            ['字串與物件混用', ['plum', { id: 'q1', text: 'cherry' }, 'cherry tree', { id: 'q2', text: 'kiwi' }], [['cherry', [1, 2]], ['kiwi', [3]], ['q2', []], ['plum', [0]]]],
        ]
        for (let [name, items, qs] of QUERIES) {
            it(`${comp}: ${name}之項目可過濾, 點選所列最後一項, item與kitem為該項`, async function() {
                //text, 混用時物件以其JSON文字顯示(顯示方式由首項決定)
                let text = (k) => (items[k].text ? `{ "id": "${items[k].id}", "text": "${items[k].text}" }` : items[k])
                await page.evaluate((c) => window.mountCase(c), { comp, items, value: null, query: '' })
                await waitTexts(items.map((v, k) => text(k)))
                for (let [query, ks] of qs) {
                    await page.evaluate((q) => {
                        window.vm.query = q
                        window.vm.value = null
                    }, query)
                    await waitTexts(ks.map(text))
                    if (ks.length === 0) {
                        continue
                    }
                    let k = ks.at(-1)
                    let r = await clickText(text(k))
                    assert.deepEqual(r.click, { check: true, item: items[k], kitem: k }, query)
                    assert.deepEqual(r.input, wrap(items[k]), query)
                    await waitTexts(ks.map(text))
                    assert.deepEqual(await rows(), ks.map((i) => [text(i), i === k]), query)
                }
                //混用時物件直接作為顯示文字, Vue報型別警告(既有, 與過濾無關)
                let error = logs.error.filter((m) => !(items.some((v) => v.text) && m.includes('type check failed for prop "text"')))
                assert.deepEqual({ ...logs, error }, { warn: [], error: [], pageerror: [], external: [] })
            })
        }

        for (let query of ['', 'x1']) {
            it(`${comp}: 內容重複之項目(${query === '' ? '未過濾' : '過濾後'}), 點第2筆: kitem為該筆之索引, input只以內容表示, 內容相同者皆顯示為核選`, async function() {
                let items = ['y1', 'x1', 'x2', 'x1']
                let ks = query === '' ? [0, 1, 2, 3] : [1, 3]
                await page.evaluate((c) => window.mountCase(c), { comp, items, value: null, query })
                await waitTexts(ks.map((k) => items[k]))
                let r = await clickText('x1', 1)
                assert.deepEqual(r.click, { check: true, item: 'x1', kitem: 3 })
                assert.deepEqual(r.input, wrap('x1'))
                await waitTexts(ks.map((k) => items[k]))
                assert.deepEqual(await rows(), ks.map((k) => [items[k], items[k] === 'x1']))
                assert.deepEqual(logs, { warn: [], error: [], pageerror: [], external: [] })
            })
        }

        //SAMES, [說明, items, 其他props, 內容重複者之序號, 另一項之序號, 該二者之值, 該二者之顯示文字]; 物件之鍵序不同而內容相同者亦為重複
        let dup = [{ id: 'q1', text: 'cherry' }, { id: 'q2', text: 'kiwi' }, { text: 'cherry', id: 'q1' }]
        let SAMES = [
            ['字串', ['y1', 'x1', 'x2', 'x1', 'x1'], {}, [1, 3, 4], 2, ['x1', 'x2']],
            ['物件', dup, {}, [0, 2], 1, [dup[0], dup[1]]],
            ['物件而以keyPickForObjItem取值', dup, { keyPickForObjItem: 'id' }, [0, 2], 1, ['q1', 'q2']],
            ...(comp === 'WListCheck' ? [['物件而keyPickForObjItem所指之值為陣列', dup.map((v) => ({ ...v, ks: ['g', v.id] })), { keyPickForObjItem: 'ks' }, [0, 2], 1, [['g', 'q1'], ['g', 'q2']]]] : []), //WListRadio之value不收陣列
        ]
        for (let [name, items, props, same, other, [vSame, vOther]] of SAMES) {
            let textOf = (v) => v.text || v
            let shown = (ks) => items.map((v, k) => [textOf(v), ks.includes(k)])

            it(`${comp}: ${name}之內容重複, value為該內容時各筆皆顯示為核選, 其餘不核選`, async function() {
                await page.evaluate((c) => window.mountCase(c), { comp, items, value: wrap(vSame), query: '', props })
                await waitTexts(items.map(textOf))
                assert.deepEqual(await rows(), shown(same))
                await page.evaluate((v) => {
                    window.vm.value = v
                }, wrap(vOther))
                await waitRows(shown([other]))
                await page.evaluate((v) => {
                    window.vm.value = v
                }, wrap(vSame))
                await waitRows(shown(same))
                assert.deepEqual(logs, { warn: [], error: [], pageerror: [], external: [] })
            })

            it(`${comp}: ${name}之內容重複, 依序點其中一筆、另一項、再點他筆: 每次各發一次click與input, input只含該內容一次`, async function() {
                await page.evaluate((c) => window.mountCase(c), { comp, items, value: null, query: '', props })
                await waitTexts(items.map(textOf))
                let multi = comp === 'WListCheck'
                let nth = same.length - 1
                //steps, [點內容重複者之第幾筆(null為點另一項), 應得之check, input, 核選者]
                let stepsMulti = [
                    [nth, true, [vSame], same],
                    [null, true, same[0] < other ? [vSame, vOther] : [vOther, vSame], [...same, other]],
                    [nth, false, [vOther], [other]],
                    [0, true, same[0] < other ? [vSame, vOther] : [vOther, vSame], [...same, other]],
                    [1, false, [vOther], [other]],
                ]
                let stepsOne = [
                    [nth, true, vSame, same],
                    [0, true, vSame, same],
                    [null, true, vOther, [other]],
                    [1, true, vSame, same],
                ]
                for (let [i, check, input, ks] of multi ? stepsMulti : stepsOne) {
                    let k = i === null ? other : same[i]
                    await clickText(textOf(items[k]), i === null ? 0 : i)
                    await waitRows(shown(ks))
                    assert.deepEqual(await page.evaluate(() => window.log), [['click', { check, item: items[k], kitem: k }], ['input', input]], `第${k}筆`)
                }
                assert.deepEqual(logs, { warn: [], error: [], pageerror: [], external: [] })
            })
        }

        it(`${comp}: 取值相同而內容不同者不是重複: ${comp === 'WListCheck' ? '各為一項, input各含一次' : '只最後一筆顯示為核選'}`, async function() {
            let items = [{ id: 'q1', text: 'a1' }, { id: 'q2', text: 'b1' }, { id: 'q1', text: 'c1' }]
            await page.evaluate((c) => window.mountCase(c), { comp, items, value: wrap('q1'), query: '', props: { keyPickForObjItem: 'id' } })
            await waitTexts(['a1', 'b1', 'c1'])
            let multi = comp === 'WListCheck'
            assert.deepEqual(await rows(), [['a1', multi], ['b1', false], ['c1', true]])
            let r = await clickText('b1')
            assert.deepEqual(r, { click: { check: true, item: items[1], kitem: 1 }, input: multi ? ['q1', 'q2', 'q1'] : 'q2' })
            assert.deepEqual(logs, { warn: [], error: [], pageerror: [], external: [] })
        })

        it(`${comp}: 顯示文字相同而內容不同者不是重複: ${comp === 'WListCheck' ? '各自核選與取消, input各含其內容' : '只核選value所指者'}`, async function() {
            let items = [{ id: 'q1', text: 'a1' }, { id: 'q2', text: 'b1' }, { id: 'q3', text: 'a1' }]
            let multi = comp === 'WListCheck'
            await page.evaluate((c) => window.mountCase(c), { comp, items, value: multi ? [items[0], items[2]] : items[2], query: '' })
            await waitTexts(['a1', 'b1', 'a1'])
            assert.deepEqual(await rows(), [['a1', multi], ['b1', false], ['a1', true]])
            let r = await clickText('a1', multi ? 1 : 0)
            assert.deepEqual(r, multi ? { click: { check: false, item: items[2], kitem: 2 }, input: [items[0]] } : { click: { check: true, item: items[0], kitem: 0 }, input: items[0] })
            await waitRows([['a1', true], ['b1', false], ['a1', false]])
            assert.deepEqual(logs, { warn: [], error: [], pageerror: [], external: [] })
        })

        it(`${comp}: 過濾後點cherry, item與kitem為cherry而非過濾後序號所對之項目`, async function() {
            await page.evaluate((c) => window.mountCase(c), { comp, items: OBJS, value: null, query: 'cherry' })
            await page.waitForFunction(() => !document.body.innerText.includes('apple') && document.body.innerText.includes('cherry pie'), null, { timeout: 5000 })
            let r = await clickText('cherry')
            assert.deepEqual(r.click, { check: true, item: OBJS[2], kitem: 2 })
            assert.deepEqual(r.input, wrap(OBJS[2]))
            r = await clickText('cherry pie')
            assert.deepEqual(r.click, { check: true, item: OBJS[3], kitem: 3 })
            assert.deepEqual(r.input, comp === 'WListCheck' ? [OBJS[2], OBJS[3]] : OBJS[3])
            assert.deepEqual(logs, { warn: [], error: [], pageerror: [], external: [] })
        })

        it(`${comp}: 過濾後再點已選之項目, 事件之check同未過濾時`, async function() {
            await page.evaluate((c) => window.mountCase(c), { comp, items: OBJS, value: wrap(OBJS[2]), query: 'cherry' })
            await page.waitForFunction(() => !document.body.innerText.includes('apple') && document.body.innerText.includes('cherry pie'), null, { timeout: 5000 })
            let r = await clickText('cherry')
            assert.deepEqual(r.click, { check: comp === 'WListRadio', item: OBJS[2], kitem: 2 })
            assert.deepEqual(r.input, comp === 'WListCheck' ? [] : OBJS[2])
        })

        it(`${comp}: 未過濾時各項目之事件; 內容重複之項目仍回報所點之位置`, async function() {
            await page.evaluate((c) => window.mountCase(c), { comp, items: ['x1', 'x2', 'x1'], value: null, query: '' })
            await page.waitForFunction(() => document.body.innerText.includes('x2'), null, { timeout: 5000 })
            let r = await clickText('x2')
            assert.deepEqual(r.click, { check: true, item: 'x2', kitem: 1 })
            r = await clickText('x1', 1)
            assert.deepEqual({ item: r.click.item, kitem: r.click.kitem }, { item: 'x1', kitem: 2 })
        })

    }

})
