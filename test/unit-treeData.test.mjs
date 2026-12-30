import path from 'path'
import assert from 'assert/strict'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'
import settlePage from './tools/settlePage.mjs'


//unit-treeData: WTree與WJsonView之資料設定、移除、勾選與過濾(真瀏覽器掛載, 真Web Worker)
//
//行為表:
//  T1 元件於資料轉換中或轉換後移除: 其後全域記憶體不留列資料, 不留計時器
//  T2 資料連續變更時, 各元件同時最多一個轉換執行中, 最後顯示最後一筆
//  T3 轉換失敗者保留前一次之列資料與畫面, 且仍可操作; 其後給可轉換之資料即更新; 給null者清空
//  T4 主鍵1與'1'為不同節點, 主鍵可為任意字串(含內建成員名); 主鍵重複者不套用勾選
//  T5 勾選節點連動其子節點與父節點, update:selections依勾選先後列出
//  T6 過濾時命中節點之各層父節點亦顯示, 其餘不顯示
//  T7 以建構子建立而於資料轉換完成後才掛載者, 掛載後顯示該資料
//  T8 資料尚未備妥或為空時, 還原勾選不送出, 父層之勾選不變; 資料到達後還原
//  T9 換資料後一律依勾選重新還原; 勾選之主鍵不存在於資料者剔除並送出
//  T10 主鍵重複者報錯, 不送出, 各列與內部之勾選維持原狀; 其後點選者, 送出之勾選只含目前資料內之鍵
//  T11 多個元件共用同一份勾選者不循環
//  T12 還原期間勾選或資料再次改變、元件移除者, 只有最後一次之結果可送出; 父層持續重繪而內容不變者不影響完成
//  T13 轉換失敗而顯示前次之列者, 以前次之列還原而不送出
//  T14 新的列延後換上者, 換上後才還原
//  T15 新的列一顯示即點選者, 父層既有之勾選不遺失
//  重疊設定之先後另見e2e-treeDataOverlap; 勾選計算本身之各種組合另見unit-createTreeChecker
//  頁面: test/tools/e2e-entry-mountTemplate.mjs; 環境變數W_SRC_DIR可改由他處之src資料夾打包(改動前副本、變異副本)


let NAME = 'unit-treeData'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null


describe(NAME, function() {
    this.timeout(60000)

    let bundle = null
    let browser = null
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-mountTemplate.mjs', { srcDir: SRC })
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
        await page.evaluate(() => {
            window.installTimers()
            window.installWk()
        })
    })
    afterEach(async function() {
        await ctx.close()
    })

    //quiet, 等已建立之Worker皆結束且其後500ms無新動靜, 再等畫面靜止
    let quiet = async () => {
        await page.evaluate(() => {
            window.wk.lastAt = performance.now()
        })
        await page.waitForFunction(() => window.wk.created === window.wk.ended && performance.now() - window.wk.lastAt >= 500, null, { timeout: 30000, polling: 'raf' })
        await settlePage(page)
    }
    let mount = async (cfg) => {
        await page.evaluate((c) => window.mountCase(c), cfg)
        await quiet()
    }
    let setData = async (o) => {
        await page.evaluate((o) => Object.assign(window.vm, o), o)
        await quiet()
    }
    let words = () => page.evaluate(() => document.body.innerText.split(/\s+/).filter((t) => t !== ''))
    let logOf = (name) => page.evaluate((n) => window.log.filter((v) => v.name === n).map((v) => v.args[0]), name)
    let assertNoError = async () => {
        assert.deepEqual(await page.evaluate(() => window.vueErrors), [])
        assert.deepEqual(logs.error, [])
        assert.deepEqual(logs.pageerror, [])
    }


    describe('移除', function() {

        for (let [name, tpl] of [
            ['WTree', `<WTree v-if="b" :data="d" :selectable="true" :selections="s"/>`],
            ['WJsonView', `<WJsonView v-if="b" :data="d"/>`],
        ]) {

            it(`${name}: 掛載後立即移除, 不留列資料與計時器`, async function() { //T1
                let key = await page.evaluate((cfg) => {
                    window.mountCase(cfg)
                    let c = window.child()
                    let key = (c.$refs.wt || c).mmkey //WJsonView之列資料由其內之WTree持有
                    window.vm.b = false
                    return key
                }, { template: `<div style="width:300px;">${tpl}</div>`, data: { b: true, d: [{ id: 1, text: 'aa' }], s: [{ id: 1 }] } })
                await quiet()
                assert.deepEqual(await page.evaluate((k) => [document.querySelectorAll('[dragindex]').length, window.gmGet(k) === undefined, window.timers()], key), [0, true, 0])
                await assertNoError()
            })

            it(`${name}: 顯示後再改資料並同時移除, 不留列資料與計時器`, async function() { //T1
                await mount({ template: `<div style="width:300px;">${tpl}</div>`, data: { b: true, d: [{ id: 1, text: 'aa' }], s: [{ id: 1 }] } })
                assert.ok((await words()).join(' ').includes('aa'), '前提: 已顯示')
                let key = await page.evaluate(async () => {
                    let c = window.child()
                    let key = (c.$refs.wt || c).mmkey
                    window.vm.d = [{ id: 2, text: 'bb' }]
                    await window.vm.$nextTick()
                    window.vm.b = false
                    return key
                })
                await quiet()
                assert.deepEqual(await page.evaluate((k) => [typeof k, window.gmGet(k) === undefined, window.timers()], key), ['string', true, 0])
                await assertNoError()
            })

        }

    })


    describe('先建立後掛載', function() {

        for (let name of ['WTree', 'WJsonView']) {

            it(`${name}: 資料轉換完成後才掛載者, 掛載後顯示該資料`, async function() { //T7
                await page.evaluate((n) => {
                    window.createCase(n, { data: [{ id: 1, text: 'aa' }] })
                }, name)
                await page.waitForFunction(() => window.wk.created > 0 && window.wk.created === window.wk.ended, null, { polling: 'raf' }) //轉換已完成
                assert.deepEqual(await words(), [], '前提: 尚未掛載')
                await page.evaluate(() => window.mountCreated())
                await quiet()
                assert.ok((await words()).join(' ').includes('aa'))
                await assertNoError()
            })

        }

    })


    describe('連續變更', function() {

        for (let [name, tpl, peak] of [
            ['WTree', `<WTree :data="d"/>`, 1],
            ['WJsonView', `<WJsonView :data="d"/>`, 2], //其內之WTree另有一個
        ]) {

            it(`${name}: 連續變更30次, 同時執行之轉換不超過${peak}個, 最後顯示最後一筆`, async function() { //T2
                let mk = (tag) => Array.from({ length: 50 }, (_, i) => ({ id: i, text: `${tag}-${i}` }))
                await mount({ template: `<div style="width:400px;">${tpl}</div>`, data: { d: mk('first') } })
                await page.evaluate(async () => {
                    window.wk.peak = 0
                    window.wk.created = 0
                    window.wk.ended = 0
                    for (let k = 1; k <= 30; k++) {
                        window.vm.d = Array.from({ length: 50 }, (_, i) => ({ id: i, text: `t${k}-${i}` }))
                        await window.vm.$nextTick()
                    }
                })
                await quiet()
                let wk = await page.evaluate(() => window.wk)
                assert.ok(wk.created > 0 && wk.peak <= peak, `同時${wk.peak}個, 共${wk.created}個`)
                let ts = (await words()).join(' ').match(/(first|t\d+)-\d+/g)
                assert.deepEqual([...new Set(ts.map((t) => t.split('-')[0]))], ['t30'])
                await assertNoError()
            })

        }

    })


    describe('轉換失敗與清空', function() {

        let tpl = `<div style="width:300px;"><WTree :data="d" :selectable="true" :selections="s" @update:selections="x=>{s=x;rec('sel',x)}"/></div>`
        let setBad = () => page.evaluate(() => {
            window.vm.d = [{ id: 9, text: 'bad', fun: () => {} }] //函數不能送入Worker
        })

        it('保留前一次之列與畫面, 仍可勾選與收合; 其後給可轉換之資料即更新', async function() { //T3
            await mount({ template: tpl, data: { d: [{ id: 1, text: 'aa', children: [{ id: 2, text: 'bb' }] }], s: [] } })
            await setBad()
            await quiet()
            assert.deepEqual(await words(), ['aa', 'bb'])
            assert.deepEqual(await page.evaluate(() => window.child().getRows().map((r) => r.item.text)), ['aa', 'bb'])
            await page.locator('[dragindex="1"] .WTreeIconCheckboxBtn').click()
            await page.waitForFunction(() => window.log.some((v) => v.name === 'sel'))
            assert.deepEqual((await logOf('sel')).pop().map((v) => v.id), [2, 1])
            await page.locator('[dragindex="0"] .WTreeIconToggleBtn').click()
            await settlePage(page)
            assert.deepEqual(await words(), ['aa'])
            await setData({ d: [{ id: 3, text: 'cc' }] })
            assert.deepEqual(await words(), ['cc'])
        })

        it('首次即失敗者無內容, 其後給可轉換之資料即顯示; 給null者清空', async function() { //T3
            await page.evaluate((template) => window.mountCase({ template, data: { d: [{ id: 9, text: 'bad', fun: () => {} }], s: [] } }), tpl)
            await quiet()
            assert.ok(!(await words()).includes('bad'))
            await setData({ d: [{ id: 3, text: 'cc' }] })
            assert.deepEqual(await words(), ['cc'])
            await setData({ d: null })
            assert.ok(!(await words()).includes('cc'))
            assert.deepEqual(await page.evaluate(() => window.child().getRows()), [])
        })

    })


    describe('勾選', function() {

        let tpl = `<div style="width:300px;"><WTree :data="d" :selectable="true" :selections="s" @update:selections="x=>{s=x;rec('sel',x.map(v=>v.id))}"/></div>`
        //modes, 各列之勾選狀態
        let modes = () => page.evaluate(() => window.child().$refs.wdl.getRows().map((v) => v.row.checked))
        let click = async (ind) => {
            let n = (await logOf('sel')).length
            await page.locator(`[dragindex="${ind}"] .WTreeIconCheckboxBtn`).click()
            await page.waitForFunction((n) => window.log.filter((v) => v.name === 'sel').length > n, n)
            await settlePage(page)
        }

        for (let [name, ids, sel] of [
            [`1與'1'`, [1, '1'], 1],
            [`'1'與1`, [1, '1'], '1'],
            ['constructor', ['constructor', 'x'], 'x'],
            ['toString', ['toString', 'x'], 'toString'],
            ['__proto__', JSON.parse('["__proto__","x"]'), '__proto__'],
        ]) {

            it(`主鍵為${name}: 還原勾選只及於該節點, 再點另一節點兩者皆勾選`, async function() { //T4
                await mount({ template: tpl, data: { d: ids.map((id, i) => ({ id, text: `n${i}` })), s: [{ id: sel }] } })
                let k = ids.indexOf(sel)
                assert.deepEqual(await modes(), ids.map((id) => id === sel ? 'checked' : 'unchecked'))
                await click(1 - k)
                assert.deepEqual((await logOf('sel')).pop(), [sel, ids[1 - k]])
                assert.deepEqual(await modes(), ['checked', 'checked'])
                await assertNoError()
            })

        }

        it('主鍵重複者不套用還原勾選, 不影響顯示', async function() { //T4
            await mount({ template: tpl, data: { d: [{ id: 'k', text: 'n0' }, { id: 'k', text: 'n1' }], s: [{ id: 'k' }] } })
            assert.deepEqual(await words(), ['n0', 'n1'])
            assert.ok(!(await modes()).includes('checked'))
            await assertNoError()
        })

        it('以滑鼠依序勾選葉節點、上層節點與取消, 子節點與父節點連動', async function() { //T5
            //a { b, c { d, e } }, f
            let d = [{ id: 'a', text: 'a', children: [{ id: 'b', text: 'b' }, { id: 'c', text: 'c', children: [{ id: 'd', text: 'd' }, { id: 'e', text: 'e' }] }] }, { id: 'f', text: 'f' }]
            await mount({ template: tpl, data: { d, s: [] } })
            await click(3)
            assert.deepEqual(await modes(), ['checkedPartially', 'unchecked', 'checkedPartially', 'checked', 'unchecked', 'unchecked'])
            await click(4)
            assert.deepEqual(await modes(), ['checkedPartially', 'unchecked', 'checked', 'checked', 'checked', 'unchecked'])
            await click(1)
            assert.deepEqual(await modes(), ['checked', 'checked', 'checked', 'checked', 'checked', 'unchecked'])
            await click(3)
            assert.deepEqual(await modes(), ['checkedPartially', 'checked', 'checkedPartially', 'unchecked', 'checked', 'unchecked'])
            await click(0)
            assert.deepEqual(await modes(), ['checked', 'checked', 'checked', 'checked', 'checked', 'unchecked'])
            await click(0)
            assert.deepEqual(await modes(), ['unchecked', 'unchecked', 'unchecked', 'unchecked', 'unchecked', 'unchecked'])
            assert.deepEqual((await logOf('sel')).pop(), [])
            await assertNoError()
        })

    })


    describe('還原勾選不清空父層之勾選', function() {

        //sel記錄每次送出之主鍵, full記錄每次送出之完整內容; 父層以.sync綁定
        let tree = (attr = '') => `<WTree ${attr} :data="d" :selectable="true" :selections.sync="s" @update:selections="x=>{rec('sel',x.map(v=>v.id));rec('full',x)}"/>`
        let tpl = `<div style="width:300px;">${tree()}</div>`
        //a { b, c }, d
        let mkData = (tag = '') => [{ id: 'a', text: `a${tag}`, children: [{ id: 'b', text: `b${tag}` }, { id: 'c', text: `c${tag}` }] }, { id: 'd', text: `d${tag}` }]
        //勾選b與d
        let sel = [{ id: 'b', text: 'b' }, { id: 'd', text: 'd' }]
        let checkedBD = ['checkedPartially', 'checked', 'unchecked', 'checked']
        let modes = (i = 0) => page.evaluate((i) => window.vm.$children[i].$refs.wdl.getRows().map((v) => v.row.checked), i)
        let parentSel = () => page.evaluate(() => JSON.parse(JSON.stringify(window.vm.s)))

        //holdWk, 扣住送往Worker之資料, 使轉換停在進行中; window.held依序為各次轉換之{ send, fail }, send為放行, fail為使該次失敗
        let holdWk = () => page.evaluate(() => {
            let post = window.Worker.prototype.postMessage
            window.held = []
            window.Worker.prototype.postMessage = function(msg) {
                if (msg.mode !== 'call') { //初始化Worker之訊息
                    return post.call(this, msg)
                }
                window.held.push({
                    send: () => post.call(this, msg),
                    fail: () => this.onmessage({ data: { mode: 'return', id: msg.id, state: 'error', msg: 'convert failed' } }),
                })
            }
        })

        for (let first of [null, []]) {
            for (let ms of [0, 1, 50, 500]) {

                it(`先給${JSON.stringify(first)}, 掛載後${ms}毫秒才給資料: 父層之勾選不變, 期間不送出, 資料到達後還原`, async function() { //T8
                    await page.evaluate(async ({ cfg, data, ms }) => {
                        window.mountCase(cfg)
                        await new Promise((resolve) => setTimeout(resolve, ms))
                        window.vm.d = data
                    }, { cfg: { template: tpl, data: { d: first, s: sel } }, data: mkData(), ms })
                    await quiet()
                    assert.deepEqual(await logOf('sel'), [])
                    assert.deepEqual(await parentSel(), sel)
                    assert.deepEqual(await modes(), checkedBD)
                    await assertNoError()
                })

            }
        }

        it('掛載時即給資料而轉換較久者, 期間不送出空陣列, 完成後還原', async function() { //T8
            let d = [...mkData(), ...Array.from({ length: 20000 }, (_, i) => ({ id: i + 1, text: `n${i}`, note: { k: [i, { j: i }] } }))]
            await mount({ template: tpl, data: { d, s: sel } })
            assert.deepEqual(await logOf('sel'), [])
            assert.deepEqual(await parentSel(), sel)
            assert.deepEqual((await modes()).slice(0, 5), [...checkedBD, 'unchecked'])
            await assertNoError()
        })

        it('換資料之轉換期間改變勾選: 前次之列維持原狀且不送出, 完成後以新的列還原', async function() { //T8
            await mount({ template: tpl, data: { d: mkData(), s: sel } })
            await holdWk()
            await page.evaluate((d) => {
                window.vm.d = d
                window.vm.s = [{ id: 'c', text: 'c2' }]
            }, mkData('2'))
            await page.waitForFunction(() => window.held.length > 0)
            await new Promise((resolve) => setTimeout(resolve, 300))
            assert.deepEqual(await modes(), checkedBD)
            assert.deepEqual(await logOf('sel'), [])
            await page.evaluate(() => window.held[0].send())
            await quiet()
            assert.deepEqual(await words(), ['a2', 'b2', 'c2', 'd2'])
            assert.deepEqual(await modes(), ['checkedPartially', 'unchecked', 'checked', 'unchecked'])
            assert.deepEqual(await logOf('sel'), [])
            assert.deepEqual(await parentSel(), [{ id: 'c', text: 'c2' }])
            await assertNoError()
        })

        it('有資料後清為空陣列, 父層之勾選不變, 期間改變勾選亦不送出; 資料再到達時依最後之勾選還原', async function() { //T8
            await mount({ template: tpl, data: { d: mkData(), s: sel } })
            let nTimer = await page.evaluate(() => window.timers())
            await setData({ d: [] })
            assert.equal(await page.evaluate(() => window.timers()), nTimer, '設定已完成, 不留輪詢')
            await setData({ s: [{ id: 'c', text: 'c' }] })
            assert.deepEqual(await logOf('sel'), [])
            await setData({ d: mkData() })
            assert.deepEqual(await modes(), ['checkedPartially', 'unchecked', 'checked', 'unchecked'])
            assert.deepEqual(await logOf('sel'), [])
            assert.deepEqual(await parentSel(), [{ id: 'c', text: 'c' }])
            await assertNoError()
        })

        it('換資料而勾選不變: 新的列依勾選還原, 不送出', async function() { //T9
            await mount({ template: tpl, data: { d: mkData(), s: sel } })
            await setData({ d: [{ id: 'e', text: 'e' }, ...mkData()] })
            assert.deepEqual(await modes(), ['unchecked', ...checkedBD])
            assert.deepEqual(await logOf('sel'), [])
            assert.deepEqual(await parentSel(), sel)
            await assertNoError()
        })

        it('換資料後勾選之主鍵不存在於新資料者剔除並送出一次', async function() { //T9
            await mount({ template: tpl, data: { d: mkData(), s: sel } })
            await setData({ d: [{ id: 'd', text: 'd' }, { id: 'e', text: 'e' }] })
            assert.deepEqual(await modes(), ['checked', 'unchecked'])
            assert.deepEqual(await logOf('sel'), [['d']])
            assert.deepEqual(await parentSel(), [{ id: 'd', text: 'd' }])
            await assertNoError()
        })

        it('連續換資料10次: 依最後一筆資料還原, 期間不送出', async function() { //T9
            await mount({ template: tpl, data: { d: mkData(), s: sel } })
            await page.evaluate(async (ds) => {
                for (let i = 0; i < ds.length; i++) {
                    window.vm.d = ds[i]
                    await new Promise((resolve) => setTimeout(resolve, i % 3 === 0 ? 40 : 0))
                }
            }, Array.from({ length: 10 }, (_, i) => [...Array.from({ length: i + 1 }, (_, k) => ({ id: k + 1, text: `n${k}` })), ...mkData()]))
            await quiet()
            assert.deepEqual(await modes(), [...Array.from({ length: 10 }, () => 'unchecked'), ...checkedBD])
            assert.deepEqual(await logOf('sel'), [])
            assert.deepEqual(await parentSel(), sel)
            await assertNoError()
        })

        it('主鍵重複者報錯, 不送出, 各列與內部之勾選皆維持原狀', async function() { //T10
            let msgs = []
            page.on('console', (m) => msgs.push(m.text()))
            await mount({ template: tpl, data: { d: [{ id: 'a', text: 'a' }, { id: 'k', text: 'k0' }, { id: 'k', text: 'k1' }], s: sel } })
            assert.ok(msgs.some((t) => t.includes('Duplicate primary key[id]')), msgs.join('\n'))
            assert.deepEqual(await logOf('sel'), [])
            assert.deepEqual(await parentSel(), sel)
            await page.locator('[dragindex="0"] .WTreeIconCheckboxBtn').click()
            await page.waitForFunction(() => window.log.some((v) => v.name === 'sel'))
            await settlePage(page)
            assert.deepEqual(await modes(), ['checked', 'unchecked', 'unchecked'], '前提: 仍可點選')
            await setData({ s: [{ id: 'k', text: 'k0' }] })
            assert.deepEqual(await modes(), ['checked', 'unchecked', 'unchecked'])
            assert.deepEqual(await page.evaluate(() => window.child().selectionsTrans.map((v) => v.id)), ['a'])
            assert.deepEqual(await logOf('sel'), [['a']])
            assert.deepEqual(await parentSel(), [{ id: 'k', text: 'k0' }])
        })

        it('換成主鍵重複之資料而勾選不變: 仍報錯, 不送出, 各列為未勾選', async function() { //T10
            await mount({ template: tpl, data: { d: mkData(), s: sel } })
            let msgs = []
            page.on('console', (m) => msgs.push(m.text()))
            await setData({ d: [{ id: 'b', text: 'b' }, { id: 'k', text: 'k0' }, { id: 'k', text: 'k1' }] })
            assert.ok(msgs.some((t) => t.includes('Duplicate primary key[id]')), msgs.join('\n'))
            assert.deepEqual(await modes(), ['unchecked', 'unchecked', 'unchecked'])
            assert.deepEqual(await logOf('sel'), [])
            assert.deepEqual(await parentSel(), sel)
        })

        it('換成主鍵重複之資料後點選: 只送出目前資料內之鍵, 不含前一份資料之勾選; 改回無重複之資料後依父層之勾選還原', async function() { //T10
            await mount({ template: tpl, data: { d: [{ id: 'a', text: 'a' }, { id: 'c', text: 'c' }], s: [{ id: 'a', text: 'a' }, { id: 'c', text: 'c' }] } })
            await setData({ d: [{ id: 'k', text: 'k0' }, { id: 'k', text: 'k1' }, { id: 'c', text: 'c' }, { id: 'x', text: 'x' }] })
            assert.deepEqual(await modes(), ['unchecked', 'unchecked', 'unchecked', 'unchecked'])
            assert.deepEqual(await logOf('sel'), [])
            await page.locator('[dragindex="3"] .WTreeIconCheckboxBtn').click()
            await quiet()
            assert.deepEqual(await logOf('sel'), [['c', 'x']])
            await page.locator('[dragindex="0"] .WTreeIconCheckboxBtn').click()
            await quiet()
            assert.deepEqual(await logOf('sel'), [['c', 'x'], ['c', 'x', 'k']])
            await setData({ d: [{ id: 'a', text: 'a' }, { id: 'c', text: 'c' }, { id: 'k', text: 'k' }] })
            assert.deepEqual(await modes(), ['unchecked', 'checked', 'checked'])
            assert.deepEqual((await logOf('sel')).slice(-1), [['c', 'k']])
            await page.locator('[dragindex="0"] .WTreeIconCheckboxBtn').click()
            await quiet()
            assert.deepEqual((await logOf('sel')).slice(-1), [['c', 'k', 'a']])
        })

        it('父層未給勾選而資料主鍵重複: 點選後只送出所點之鍵', async function() { //T10
            await mount({ template: tpl, data: { d: [{ id: 'k', text: 'k0' }, { id: 'k', text: 'k1' }, { id: 'x', text: 'x' }], s: [] } })
            await page.locator('[dragindex="2"] .WTreeIconCheckboxBtn').click()
            await quiet()
            assert.deepEqual(await logOf('sel'), [['x']])
        })

        it('過濾中點選: 被過濾而不顯示者仍在資料內, 其勾選保留', async function() { //T5、T10
            await mount({ template: `<div style="width:300px;"><WTree :data="d" :selectable="true" :selections="s" :filterKeywords="f" @update:selections="x=>{s=x;rec('sel',x.map(v=>v.id))}"/></div>`, data: { d: [{ id: 1, text: 'aa' }, { id: '1', text: 'bb' }, { id: 3, text: 'ab' }], s: [{ id: '1', text: 'bb' }], f: '' } })
            await setData({ f: 'aa' })
            await page.waitForFunction(() => document.body.innerText.trim() === 'aa')
            await page.locator('.WTreeIconCheckboxBtn').first().click()
            await quiet()
            assert.deepEqual(await logOf('sel'), [['1', 1]])
            await assertNoError()
        })

        it('兩棵樹共用同一份勾選, 資料延後到達: 各自還原, 整理後之結果至多各送出一次, 其後不再送出', async function() { //T11
            await page.evaluate(async ({ cfg, data }) => {
                window.mountCase(cfg)
                await new Promise((resolve) => setTimeout(resolve, 50))
                window.vm.d = data
            }, { cfg: { template: `<div style="width:300px;">${tree()}${tree()}</div>`, data: { d: [], s: [{ id: 'b' }, { id: 'd' }] } }, data: mkData() })
            await quiet()
            assert.deepEqual([await modes(0), await modes(1)], [checkedBD, checkedBD])
            let n = (await logOf('sel')).length
            assert.ok(n >= 1 && n <= 2, `送出${n}次`)
            assert.deepEqual(await parentSel(), sel)
            await new Promise((resolve) => setTimeout(resolve, 1000))
            assert.equal((await logOf('sel')).length, n)
            await assertNoError()
        })

        for (let ms of [0, 5, 20, 40]) {

            it(`勾選改變後${ms}毫秒再次改變: 只送出最後一次整理後之結果`, async function() { //T12
                await mount({ template: tpl, data: { d: mkData(), s: [] } })
                await page.evaluate(async (ms) => {
                    window.vm.s = [{ id: 'b' }]
                    await window.vm.$nextTick()
                    await new Promise((resolve) => setTimeout(resolve, ms))
                    window.vm.s = [{ id: 'd' }]
                }, ms)
                await quiet()
                assert.deepEqual((await logOf('sel')).filter((v) => !v.includes('b')), [['d']])
                assert.deepEqual(await parentSel(), [{ id: 'd', text: 'd' }])
                assert.deepEqual(await modes(), ['unchecked', 'unchecked', 'unchecked', 'checked'])
                await assertNoError()
            })

        }

        it('勾選改變後隨即改回原值: 依原值還原, 不送出', async function() { //T12
            await mount({ template: tpl, data: { d: mkData(), s: [] } })
            let mid = await page.evaluate(async () => {
                window.vm.s = [{ id: 'b' }]
                await window.vm.$nextTick()
                await new Promise((resolve) => setTimeout(resolve, 5))
                let mid = window.child().$refs.wdl.getRows()[1].row.checked
                window.vm.s = []
                return mid
            })
            assert.equal(mid, 'checked', '前提: 已改寫各列之勾選狀態')
            await quiet()
            assert.deepEqual(await modes(), ['unchecked', 'unchecked', 'unchecked', 'unchecked'])
            assert.deepEqual(await logOf('sel'), [])
            await assertNoError()
        })

        //holdProcess, 使各次還原於改寫各列之後停住; window.gates依序為各次之放行函數, window.hold設為false後不再停住
        let holdProcess = () => page.evaluate(() => {
            let wdl = window.child().$refs.wdl
            let org = wdl.processItems
            window.hold = true
            window.gates = []
            wdl.processItems = async function(...args) {
                await org.apply(this, args)
                if (window.hold) {
                    await new Promise((resolve) => window.gates.push(resolve))
                }
            }
        })

        it('清單更新完成後才送出整理後之結果', async function() { //T12
            await mount({ template: tpl, data: { d: mkData(), s: [] } })
            await holdProcess()
            await setData({ s: [{ id: 'b' }] })
            assert.equal(await page.evaluate(() => window.gates.length), 1)
            assert.deepEqual(await logOf('sel'), [])
            await page.evaluate(() => window.gates[0]())
            await page.waitForFunction(() => window.log.length > 0)
            assert.deepEqual(await logOf('full'), [[{ id: 'b', text: 'b' }]])
            await assertNoError()
        })

        it('較早之還原較晚完成: 不視為已還原, 其後改回較早之值時仍重新還原', async function() { //T12
            await mount({ template: tpl, data: { d: mkData(), s: [] } })
            await holdProcess()
            for (let [i, id] of ['b', 'c'].entries()) {
                await page.evaluate((id) => {
                    window.vm.s = [{ id, text: id }]
                }, id)
                await page.waitForFunction((n) => window.gates.length === n, i + 1)
            }
            assert.deepEqual(await modes(), ['checkedPartially', 'unchecked', 'checked', 'unchecked'], '前提: 較晚者已改寫各列')
            await page.evaluate(async () => {
                window.hold = false
                window.gates[0]() //較早者此時才完成
                await new Promise((resolve) => setTimeout(resolve, 100))
                window.vm.s = [{ id: 'b', text: 'b' }]
                await new Promise((resolve) => setTimeout(resolve, 100))
                window.gates[1]()
            })
            await quiet()
            assert.deepEqual(await modes(), ['checkedPartially', 'checked', 'unchecked', 'unchecked'])
            assert.deepEqual(await logOf('sel'), [])
            assert.deepEqual(await parentSel(), [{ id: 'b', text: 'b' }])
            await assertNoError()
        })

        it('點選後父層再改回點選前之內容: 重新還原', async function() { //T12
            await mount({ template: tpl, data: { d: mkData(), s: sel } })
            await page.locator('[dragindex="2"] .WTreeIconCheckboxBtn').click()
            await page.waitForFunction(() => window.log.some((v) => v.name === 'sel'))
            await quiet()
            assert.deepEqual((await parentSel()).map((v) => v.id), ['b', 'd', 'c', 'a'], '前提: 父層已接受點選')
            await setData({ s: sel })
            assert.deepEqual(await modes(), checkedBD)
            assert.deepEqual(await parentSel(), sel)
            assert.equal((await logOf('sel')).length, 1)
            await assertNoError()
        })

        it('父層不接受點選而給回原內容之新陣列者, 還原為原內容; 已還原者再給相同內容之新陣列不重做', async function() { //T12
            await mount({ template: `<div style="width:300px;"><WTree :data="d" :selectable="true" :selections="s" @update:selections="x=>{rec('sel',x.map(v=>v.id));s=s.slice()}"/></div>`, data: { d: mkData(), s: sel } })
            await page.locator('[dragindex="2"] .WTreeIconCheckboxBtn').click()
            await page.waitForFunction(() => window.log.some((v) => v.name === 'sel'))
            await quiet()
            assert.deepEqual((await logOf('sel'))[0], ['b', 'd', 'c', 'a'], '前提: 已點選c')
            assert.deepEqual(await modes(), checkedBD)
            let n = await page.evaluate(() => {
                let wdl = window.child().$refs.wdl
                let org = wdl.processItems
                window.nProcess = 0
                wdl.processItems = function(...args) {
                    window.nProcess++
                    return org.apply(this, args)
                }
                return window.log.length
            })
            await setData({ s: sel.map((v) => ({ ...v })) })
            assert.deepEqual(await page.evaluate(() => [window.nProcess, window.log.length]), [0, n])
            await assertNoError()
        })

        //atRestored, 勾選改為b, 於內部勾選已更新而尚未送出之後ms毫秒(延後送出之20毫秒內)變更父層之資料o; 回傳變更前已送出之次數
        let atRestored = (o, ms = 0) => page.evaluate(async ([o, ms]) => {
            let c = window.child()
            window.emits = 0
            let emit = c.$emit
            c.$emit = function(name, ...args) {
                if (name === 'update:selections') {
                    window.emits++
                }
                return emit.call(this, name, ...args)
            }
            window.vm.s = [{ id: 'b' }]
            await new Promise((resolve) => {
                let un = c.$watch('selectionsTrans', () => {
                    un()
                    if (ms > 0) {
                        setTimeout(resolve, ms)
                    }
                    else {
                        resolve()
                    }
                })
            })
            let n = window.emits
            Object.assign(window.vm, o)
            return n
        }, [o, ms])

        it('延後送出期間勾選再次改變: 不送出較早之結果', async function() { //T12
            await mount({ template: tpl, data: { d: mkData(), s: [] } })
            let n = await atRestored({ s: [{ id: 'd' }] })
            assert.equal(n, 0, '前提: 尚未送出')
            await quiet()
            assert.deepEqual(await logOf('sel'), [['d']])
            assert.deepEqual(await parentSel(), [{ id: 'd', text: 'd' }])
            await assertNoError()
        })

        it('延後送出之第15毫秒勾選再次改變: 仍未送出, 其後亦不送出較早之結果', async function() { //T12
            //同一頁之計時器依到期先後執行, 故第15毫秒必先於第20毫秒, 不受負載影響
            await mount({ template: tpl, data: { d: mkData(), s: [] } })
            let n = await atRestored({ s: [{ id: 'd' }] }, 15)
            assert.equal(n, 0, '前提: 尚未送出')
            await quiet()
            assert.deepEqual(await logOf('sel'), [['d']])
            assert.deepEqual(await parentSel(), [{ id: 'd', text: 'd' }])
            await assertNoError()
        })

        it('延後送出期間換資料: 不送出較早之結果, 完成後依新資料送出一次', async function() { //T12
            await mount({ template: tpl, data: { d: mkData(), s: [] } })
            let n = await atRestored({ d: mkData('2') })
            assert.equal(n, 0, '前提: 尚未送出')
            await quiet()
            assert.deepEqual(await logOf('full'), [[{ id: 'b', text: 'b2' }]])
            assert.deepEqual(await modes(), ['checkedPartially', 'checked', 'unchecked', 'unchecked'])
            await assertNoError()
        })

        it('延後送出期間移除元件: 不送出', async function() { //T12
            await mount({ template: `<div style="width:300px;">${tree('v-if="b"')}</div>`, data: { b: true, d: mkData(), s: [] } })
            let n = await atRestored({ b: false })
            assert.equal(n, 0, '前提: 尚未送出')
            await quiet()
            assert.equal(await page.evaluate(() => window.emits), 0)
            assert.deepEqual(await parentSel(), [{ id: 'b' }])
            await assertNoError()
        })

        it('延後送出期間父層已改為相同內容: 不重複送出', async function() { //T12
            await mount({ template: tpl, data: { d: mkData(), s: [] } })
            let n = await atRestored({ s: [{ id: 'b', text: 'b' }] })
            assert.equal(n, 0, '前提: 尚未送出')
            await quiet()
            assert.deepEqual(await logOf('sel'), [])
            await assertNoError()
        })

        it('父層持續重繪而每次皆給內容相同之新陣列: 仍還原並送出', async function() { //T12
            await mount({ template: `<div style="width:300px;"><i>{{t}}</i><WTree :data="d" :selectable="true" :selections="s.map(v=>({...v}))" @update:selections="x=>{s=x;rec('sel',x.map(v=>v.id))}"/></div>`, data: { t: 0, d: mkData(), s: [] } })
            let r = await page.evaluate(async () => {
                window.vm.s = [{ id: 'b' }]
                for (let i = 0; i < 100; i++) {
                    window.vm.t++
                    await new Promise((resolve) => setTimeout(resolve, 8))
                }
                return window.log.filter((v) => v.name === 'sel').map((v) => v.args[0])
            })
            assert.deepEqual(r, [['b']])
            assert.deepEqual(await modes(), ['checkedPartially', 'checked', 'unchecked', 'unchecked'])
            await assertNoError()
        })

        it('轉換失敗而保留前次之列者: 期間改變之勾選以前次之列還原而不送出; 其後給可轉換之資料即還原並送出', async function() { //T13
            await mount({ template: tpl, data: { d: mkData(), s: sel } })
            await page.evaluate(() => {
                window.vm.d = [{ id: 'z', text: 'bad', fun: () => {} }] //函數不能送入Worker
                window.vm.s = [{ id: 'c' }]
            })
            await quiet()
            assert.deepEqual(await modes(), ['checkedPartially', 'unchecked', 'checked', 'unchecked'])
            assert.deepEqual(await logOf('sel'), [])
            await setData({ s: [{ id: 'b' }] })
            assert.deepEqual(await modes(), ['checkedPartially', 'checked', 'unchecked', 'unchecked'])
            assert.deepEqual(await logOf('sel'), [])
            await setData({ d: mkData() })
            assert.deepEqual(await modes(), ['checkedPartially', 'checked', 'unchecked', 'unchecked'])
            assert.deepEqual(await parentSel(), [{ id: 'b', text: 'b' }])
            assert.deepEqual(await logOf('sel'), [['b']])
        })

        it('較早之資料轉換失敗而較新者仍在轉換: 前次之列維持原狀, 完成後以新的列還原', async function() { //T13
            await mount({ template: tpl, data: { d: mkData(), s: sel } })
            await holdWk()
            await page.evaluate((d) => {
                window.vm.d = d
            }, mkData('1'))
            await page.waitForFunction(() => window.held.length === 1)
            await page.evaluate(async (d) => {
                window.vm.d = d
                window.vm.s = [{ id: 'c', text: 'c2' }]
                await window.vm.$nextTick()
                window.held[0].fail()
            }, mkData('2'))
            await page.waitForFunction(() => window.held.length === 2) //較早者已失敗, 較新者開始轉換
            await new Promise((resolve) => setTimeout(resolve, 300))
            assert.deepEqual(await modes(), checkedBD)
            assert.deepEqual(await logOf('sel'), [])
            await page.evaluate(() => window.held[1].send())
            await quiet()
            assert.deepEqual(await words(), ['a2', 'b2', 'c2', 'd2'])
            assert.deepEqual(await modes(), ['checkedPartially', 'unchecked', 'checked', 'unchecked'])
            assert.deepEqual(await logOf('sel'), [])
            assert.deepEqual(await parentSel(), [{ id: 'c', text: 'c2' }])
        })

        it('轉換失敗而期間勾選未變者: 保留使用者之點選', async function() { //T13
            await mount({ template: `<div style="width:300px;"><WTree :data="d" :selectable="true" @update:selections="x=>rec('sel',x.map(v=>v.id))"/></div>`, data: { d: mkData() } })
            await page.locator('[dragindex="3"] .WTreeIconCheckboxBtn').click()
            await page.waitForFunction(() => window.log.some((v) => v.name === 'sel'))
            await page.evaluate(() => {
                window.vm.d = [{ id: 'z', text: 'bad', fun: () => {} }]
            })
            await quiet()
            assert.deepEqual(await modes(), ['unchecked', 'unchecked', 'unchecked', 'checked'])
        })

        for (let [name, first] of [['初次顯示', null], ['換資料', 'mkData']]) {
            for (let ms of [-1, 0, 10, 30]) {

                it(`${name}之新的列出現後${ms < 0 ? '立即' : `${ms}毫秒`}點選: 父層既有之勾選不遺失`, async function() { //T15
                    await mount({ template: tpl, data: { d: first === null ? null : mkData(), s: sel } })
                    await page.evaluate(async ({ d, ms }) => {
                        //find, 新的列中c之勾選鈕
                        let find = () => {
                            let e = document.querySelector('[dragindex="2"]')
                            return e && e.innerText.includes('c2') ? e.querySelector('.WTreeIconCheckboxBtn') : null
                        }
                        let click = () => find().click()
                        await new Promise((resolve) => {
                            new MutationObserver((m, ob) => {
                                if (find()) {
                                    ob.disconnect()
                                    if (ms < 0) {
                                        click()
                                    }
                                    else {
                                        setTimeout(click, ms)
                                    }
                                    resolve()
                                }
                            }).observe(document.body, { childList: true, subtree: true, characterData: true })
                            window.vm.d = d
                        })
                    }, { d: mkData('2'), ms })
                    await page.waitForFunction(() => window.log.length > 0)
                    await quiet()
                    assert.deepEqual((await parentSel()).map((v) => v.id), ['b', 'd', 'c', 'a'])
                    assert.deepEqual(await modes(), ['checked', 'checked', 'checked', 'checked'])
                    let ls = await logOf('sel') //新資料之文字不同, 故點選前可先送出一次整理後之b與d
                    assert.deepEqual(ls.at(-1), ['b', 'd', 'c', 'a'])
                    assert.ok(ls.every((v) => v.includes('b') && v.includes('d')), JSON.stringify(ls))
                    await assertNoError()
                })

            }
        }

        it('清單處理節點期間換資料, 新的列延後換上: 仍以新的列還原, 不送出空陣列; 其後勾選改變者照常整理並送出', async function() { //T14
            await mount({ template: tpl, data: { d: [{ id: 'x', text: 'x' }], s: [] } })
            let n = await page.evaluate(async (d) => {
                let wdl = window.child().$refs.wdl
                let n = 0
                let getRows = wdl.getRows
                wdl.getRows = function(...args) {
                    n++
                    return getRows.apply(this, args)
                }
                wdl.processItems({ fun: () => new Promise((resolve) => setTimeout(resolve, 4500)) }) //占用逾4秒, 等待換上之上限須大於waitFun之預設
                window.vm.d = d.data
                window.vm.s = d.sel
                await new Promise((resolve) => setTimeout(resolve, 4500))
                return n
            }, { data: mkData(), sel })
            await page.waitForFunction(() => document.querySelectorAll('[dragindex]').length === 4)
            await quiet()
            assert.deepEqual(await modes(), checkedBD)
            assert.deepEqual(await logOf('sel'), [])
            assert.deepEqual(await parentSel(), sel)
            assert.ok(n >= 20, `等待期間須持續查看新的列是否已換上(每20毫秒), 使換上後隨即接續; 實為${n}次`)
            await setData({ s: [{ id: 'b' }] })
            assert.deepEqual(await logOf('full'), [[{ id: 'b', text: 'b' }]])
            assert.deepEqual(await modes(), ['checkedPartially', 'checked', 'unchecked', 'unchecked'])
            await assertNoError()
        })

    })


    describe('過濾', function() {

        it('命中節點之各層父節點亦顯示, 其餘不顯示; 清除關鍵字後全部顯示', async function() { //T6
            let d = [{ id: 1, text: 'aa', children: [{ id: 2, text: 'bb' }, { id: 3, text: 'cc', children: [{ id: 4, text: 'dd' }, { id: 5, text: 'zz' }] }] }, { id: 6, text: 'ff', children: [{ id: 7, text: 'gg' }] }, { id: 8, text: 'zz2' }]
            await mount({ template: `<div style="width:300px;"><WTree :data="d" :filterKeywords="k"/></div>`, data: { d, k: '' } })
            await page.evaluate(() => {
                window.vm.k = 'zz'
            })
            await page.waitForFunction(() => !document.body.innerText.includes('bb'))
            await settlePage(page)
            assert.deepEqual(await words(), ['aa', 'cc', 'zz', 'zz2'])
            await page.evaluate(() => {
                window.vm.k = ''
            })
            await page.waitForFunction(() => document.body.innerText.includes('bb'))
            await settlePage(page)
            assert.deepEqual(await words(), ['aa', 'bb', 'cc', 'dd', 'zz', 'ff', 'gg', 'zz2'])
            await assertNoError()
        })

    })

})
