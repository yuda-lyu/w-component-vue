import path from 'path'
import assert from 'assert/strict'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'
import settlePage from './tools/settlePage.mjs'


//unit-listHorizontal: WListHorizontal之底線隨作用項目、項目清單、啟用狀態與尺寸重算, 無作用項目時收起
//  真瀏覽器(headless)掛載, 見test/tools/e2e-entry-listHorizontal.mjs; 底線取行內樣式(過場之終值), 項目取實際範圍
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(改動前副本、變異副本)


let NAME = 'unit-listHorizontal'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null


//ITEMS, 各項文字長度互異, 使各項寬度與位置皆不同
let ITEMS = ['a', 'bbbb', 'cccccccc', 'dddddddddddd']


describe(NAME, function() {
    this.timeout(60000)

    let bundle = null
    let browser = null
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-listHorizontal.mjs', { srcDir: SRC })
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
        let l = logs
        logs = null
        if (ctx) {
            await ctx.close()
            ctx = null
        }
        if (l) {
            assert.deepEqual(l, { warn: [], error: [], pageerror: [], external: [] })
        }
    })

    let mount = async (cfg) => {
        await page.evaluate((c) => window.mountCase(c), cfg)
        await settlePage(page)
    }

    //change, 改寫根實例之資料並等靜止
    let change = async (o) => {
        await page.evaluate((c) => {
            Object.keys(c).forEach((k) => {
                window.vm[k] = k === 'props' ? { ...window.vm.props, ...c[k] } : c[k]
            })
        }, o)
        await settlePage(page)
    }

    let line = () => page.evaluate(() => window.line())

    let log = () => page.evaluate(() => window.log)

    //assertAt, 底線位於文字為text之項目(元件以整數寬度累計且不含1px間距, 容許每項1px之捨入; tol為另加之容許值), 且仍為同一元素
    let assertAt = async (text, msg, tol = 0) => {
        let { q, its } = await page.evaluate(() => ({ q: window.line(), its: window.itemsAt() }))
        let i = its.findIndex((v) => v.text === text)
        assert.ok(i >= 0 && its[i].width > 5, `${msg} item ${text}`)
        assert.ok(Math.abs(q.left - its[i].left) <= i + 1 + tol && Math.abs(q.width - its[i].width) <= 1.5 + tol, `${msg} ${JSON.stringify({ q, item: its[i] })}`)
        assert.equal(q.same, true)
    }

    //assertHidden, 底線收起: 寬0, 左位置同left, 元素保留
    let assertHidden = async (left, msg) => {
        assert.deepEqual(await line(), { left, width: 0, same: true }, msg)
    }

    //clickItem, 以真滑鼠點文字為text之項目
    let clickItem = async (text) => {
        await page.getByText(text, { exact: true }).click()
        await settlePage(page)
    }


    it('自檢: 各項目之位置與寬度互異', async function() {
        await mount({ items: ITEMS })
        let its = await page.evaluate(() => window.itemsAt())
        assert.deepEqual(its.map((v) => v.text), ITEMS)
        assert.equal(new Set(its.map((v) => Math.round(v.width))).size, 4)
    })

    it('底線位於作用項目, 沿用0.3秒過場', async function() {
        for (let text of ITEMS) {
            await mount({ items: ITEMS, props: { itemActive: text } })
            await assertAt(text)
        }
        assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#host [style*="border-bottom"]')).transitionDuration), '0.3s')
        assert.deepEqual(await log(), [])
    })

    it('項目間有間距時底線不含間距', async function() {
        await mount({ items: ITEMS, props: { itemActive: 'cccccccc', space: 15 } })
        let { q, its } = await page.evaluate(() => ({ q: window.line(), its: window.itemsAt() }))
        assert.ok(Math.abs(q.left - its[2].left - 15) <= 3 && Math.abs(q.width - its[2].width + 15) <= 1, JSON.stringify({ q, its }))
    })

    for (let bad of [null, undefined, 'zzz']) {
        it(`作用項目初始為${bad}: 底線寬0`, async function() {
            await mount({ items: ITEMS, props: { itemActive: bad } })
            await assertHidden(0)
            assert.deepEqual(await log(), [])
        })

        it(`作用項目執行中改為${bad}: 底線收起而左位置不動, 改回有效項目即回到該項`, async function() {
            await mount({ items: ITEMS, props: { itemActive: 'cccccccc' } })
            let { left } = await line()
            assert.ok(left > 20)
            await change({ props: { itemActive: bad } })
            await assertHidden(left)
            await change({ props: { itemActive: 'bbbb' } })
            await assertAt('bbbb')
            assert.deepEqual(await log(), [])
        })
    }

    it('作用中項目被移除即收起, 加回(位置不同)即回到該項', async function() {
        await mount({ items: ITEMS, props: { itemActive: 'cccccccc' } })
        let { left } = await line()
        await change({ items: ['a', 'bbbb', 'dddddddddddd'] })
        await assertHidden(left)
        await change({ items: ['cccccccc', 'a', 'bbbb', 'dddddddddddd'] })
        await assertAt('cccccccc', 'front')
        await change({ items: ['a', 'dddddddddddd', 'cccccccc'] })
        await assertAt('cccccccc', 'end')
        await change({ items: [] })
        assert.equal((await line()).width, 0)
        assert.deepEqual(await log(), [])
    })

    it('作用項目不變而項目重新排序, 底線隨之移動', async function() {
        await mount({ items: ITEMS, props: { itemActive: 'bbbb' } })
        for (let items of [['bbbb', 'a', 'dddddddddddd', 'cccccccc'], ['dddddddddddd', 'cccccccc', 'a', 'bbbb'], ['a', 'cccccccc', 'bbbb', 'dddddddddddd']]) {
            await change({ items })
            await assertAt('bbbb', items.join())
        }
    })

    it('就地改變陣列與項目內容(前一項之文字變長)亦重算', async function() {
        await mount({ items: [{ id: 1, text: 'one' }, { id: 2, text: 'second' }], props: { itemActive: { id: 2, text: 'second' } } })
        await assertAt('second')
        let { left } = await line()
        await page.evaluate(() => {
            window.vm.items[0].text = 'one but much longer'
        })
        await settlePage(page)
        await assertAt('second', 'text')
        assert.ok((await line()).left > left + 20)
        await page.evaluate(() => {
            window.vm.items.splice(0, 1)
        })
        await settlePage(page)
        await assertAt('second', 'splice')
        await assertHiddenAfterMutate()
    })

    //assertHiddenAfterMutate, 作用中項目自身內容改變而不再等於itemActive, 即無作用項目
    let assertHiddenAfterMutate = async () => {
        await page.evaluate(() => {
            window.vm.items[0].text = 'changed'
        })
        await settlePage(page)
        assert.equal((await line()).width, 0)
    }

    it('循環參照之項目(未經響應式處理): 初始即給者正常掛載且底線位於作用項目', async function() {
        await mount({ tree: true })
        await assertAt('child')
        await page.evaluate(() => {
            window.vm.other = 'y'
        })
        await settlePage(page)
        assert.equal(await page.evaluate(() => document.querySelector('#other').textContent), 'y')
    })

    it('循環參照之項目: 執行中換入, 本元件與同頁另一元件皆照常更新, 再換回亦同', async function() {
        await mount({ items: ITEMS, props: { itemActive: 'cccccccc' } })
        await change({ tree: true, other: 'y' })
        await assertAt('child')
        assert.equal(await page.evaluate(() => document.querySelector('#other').textContent), 'y')
        await change({ tree: false, other: 'z' })
        await assertAt('cccccccc')
        assert.equal(await page.evaluate(() => document.querySelector('#other').textContent), 'z')
    })

    it('slot只讀text以外之欄位, 就地改變該欄位(本元件不重繪)時底線隨之移動', async function() {
        await mount({ slotKey: 'name', items: [{ id: 1, name: 'one' }, { id: 2, name: 'second' }], props: { itemActive: { id: 2, name: 'second' } } })
        await assertAt('second')
        let { left } = await line()
        await page.evaluate(() => {
            window.vm.items[0].name = 'one but much longer'
        })
        await settlePage(page)
        await assertAt('second')
        assert.ok((await line()).left > left + 20)
    })

    it('執行中改變space、keyText時重算', async function() {
        await mount({ items: ITEMS, props: { itemActive: 'cccccccc' } })
        let { left } = await line()
        await change({ props: { space: 25 } })
        let { q, its } = await page.evaluate(() => ({ q: window.line(), its: window.itemsAt() }))
        assert.ok(Math.abs(q.left - left - 50) <= 1 && Math.abs(q.left - its[2].left - 25) <= 3 && Math.abs(q.width - its[2].width + 25) <= 1, JSON.stringify({ left, q, its }))
        await change({ props: { space: 0 } })
        await assertAt('cccccccc', 'back')

        let items = [{ text: 'a', alt: 'much longer text' }, { text: 'bb', alt: 'c' }]
        await mount({ items, props: { itemActive: items[1] } })
        await assertAt('bb')
        await change({ props: { keyText: 'alt' } })
        await assertAt('c', 'keyText')
    })

    it('靜止後不再重繪', async function() {
        await mount({ items: ITEMS, props: { itemActive: 'cccccccc' } })
        await change({ props: { space: 5 } })
        let n = await page.evaluate(async () => {
            let k = 0
            window.vm.$refs.list.$on('hook:updated', () => {
                k++
            })
            await new Promise((resolve) => setTimeout(resolve, 300))
            return k
        })
        assert.equal(n, 0)
    })

    it('同時更換項目與作用項目', async function() {
        await mount({ items: ITEMS, props: { itemActive: 'a' } })
        await change({ items: ['xxxxxxxxxxxxxxxxxxxx', 'yyyyyy', 'z'], props: { itemActive: 'yyyyyy' } })
        await assertAt('yyyyyy')
    })

    it('enableActive改為false即收起, 改回true即回到作用項目', async function() {
        await mount({ items: ITEMS, props: { itemActive: 'cccccccc', enableActive: true } })
        let { left } = await line()
        await change({ props: { enableActive: false } })
        await assertHidden(left)
        await change({ props: { enableActive: true } })
        await assertAt('cccccccc')
        assert.deepEqual(await log(), [])
    })

    for (let sync of [true, false]) {
        it(`enableActive為false時點擊(${sync ? '回寫itemActive' : '不回寫'}): 事件照發, 底線不出現, 內部作用項目不變`, async function() {
            await mount({ items: ITEMS, sync, props: { itemActive: 'bbbb', enableActive: false } })
            await assertHidden(0)
            let before = await page.evaluate(() => window.vm.$refs.list.itemActiveTrans)
            await clickItem('cccccccc')
            assert.deepEqual(await log(), [{ name: 'click', v: 'cccccccc' }, { name: 'update:itemActive', v: 'cccccccc' }])
            await assertHidden(0)
            assert.equal(await page.evaluate(() => window.vm.$refs.list.itemActiveTrans), before)
            await change({ props: { enableActive: true } })
            await assertAt(sync ? 'cccccccc' : 'bbbb')
        })
    }

    it('enableActive為true時點擊: 底線移至該項, 不回寫者亦同', async function() {
        for (let sync of [true, false]) {
            await mount({ items: ITEMS, sync, props: { itemActive: 'a' } })
            await clickItem('dddddddddddd')
            await assertAt('dddddddddddd', `sync ${sync}`)
            assert.deepEqual(await log(), [{ name: 'click', v: 'dddddddddddd' }, { name: 'update:itemActive', v: 'dddddddddddd' }])
        }
    })

    it('由隱藏變為顯示: 底線位於作用項目; 隱藏期間變更作用項目與項目次序亦同', async function() {
        await mount({ items: ITEMS, hidden: true, props: { itemActive: 'cccccccc' } })
        await change({ hidden: false })
        await assertAt('cccccccc', 'first show')
        await change({ hidden: true })
        await change({ items: ['dddddddddddd', 'bbbb', 'a'], props: { itemActive: 'bbbb' } })
        await change({ hidden: false })
        await assertAt('bbbb', 'second show')
    })

    it('尺寸改變(字型變大)時重算', async function() {
        await mount({ items: ITEMS, props: { itemActive: 'cccccccc' } })
        let { left } = await line()
        await page.evaluate(() => {
            document.documentElement.style.fontSize = '28px'
        })
        await settlePage(page)
        //尺寸偵測以整體寬高為準, 項目過場末段只改項目寬而整體不變者不再觸發, 故另容許2px
        await assertAt('cccccccc', 'larger font', 2)
        assert.ok((await line()).left > left + 20)
    })

    it('變更項目後立即銷毀不產生錯誤; borderBottom為false時無底線元素', async function() {
        await mount({ items: ITEMS, props: { itemActive: 'bbbb' } })
        await page.evaluate(async () => {
            let list = window.vm.$refs.list
            window.vm.items = ['bbbb', 'a']
            await window.vm.$nextTick()
            list.updateBorderBottomNext()
            window.vm.alive = false
            await window.vm.$nextTick()
            await new Promise((resolve) => setTimeout(resolve, 50))
        })
        await mount({ items: ITEMS, props: { itemActive: 'bbbb', borderBottom: false } })
        await change({ props: { itemActive: null } })
        assert.equal(await line(), null)
    })

})
