import path from 'path'
import assert from 'assert'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'
import { shotStable, assertBaseline } from './tools/e2eShots.mjs'


//e2e-groupChipScroll: 範例頁之不換列橫向捲動(scrollable)與置中(scrollAlign)例, 以真滑鼠點選, 驗作用中按鈕捲入可見、回寫與置中, 並比對標準圖
//  頁面為src/AppZoneWGroupChipRadio.vue與src/AppZoneWGroupChipCheck.vue(見test/tools/e2e-entry-groupChipScrollExamples.mjs), 以佔版面之原生捲軸啟動
//  標準圖: test/pics/group-chip-scroll/; 產製: 環境變數E2E_REGEN=1改為寫檔; E2E_PICS_DIR改寫入或讀取之資料夾
//  截圖區域為範例區塊之左側460px(含420px之容器)


let NAME = 'e2e-groupChipScroll'
let fdPics = path.resolve(process.env.E2E_PICS_DIR || 'test/pics/group-chip-scroll')
let regen = process.env.E2E_REGEN === '1'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null


describe(NAME, function() {
    this.timeout(180000)

    let bundle = null
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-groupChipScrollExamples.mjs', { srcDir: SRC })
    })
    after(function() {
        removeBundle(NAME)
    })

    let browser = null
    let page = null
    let logs = null
    beforeEach(async function() {
        this.timeout(600000)
        browser = await launchBrowser({ showScrollbars: true })
        let r = await openPage(browser, bundle)
        page = r.page
        logs = r.logs
    })
    afterEach(async function() {
        this.timeout(600000)
        let l = logs
        logs = null
        if (browser) {
            await browser.close()
            browser = null
        }
        if (l) {
            assert.deepStrictEqual(l, { warn: [], error: [], pageerror: [], external: [] })
        }
    })

    //block, 取得範例區塊(依所在範例頁與demolink顯示之casename)
    let block = (zone, casename) => page.locator(`#${zone} .bk`, { has: page.getByText(casename, { exact: true }) })

    //info, 區塊內容器之範圍、捲動量、按鈕位置與作用中按鈕(背景非透明者)
    let info = (zone, casename) => block(zone, casename).evaluate((bk) => {
        let wrap = bk.querySelector('.WGroupChipScroll')
        let row = wrap.querySelector('.WButtonChip').parentElement
        let shell = row.parentElement.parentElement
        let outer = shell.parentElement.getBoundingClientRect()
        let chips = Array.from(row.querySelectorAll('.WButtonChip')).map((c) => {
            let q = c.getBoundingClientRect()
            let bg = getComputedStyle(c.querySelector('.WButtonChipBtn')).backgroundColor
            return { text: c.textContent.trim(), left: q.left, right: q.right, top: q.top, bottom: q.bottom, active: bg !== 'rgba(0, 0, 0, 0)' }
        })
        let q = bk.getBoundingClientRect()
        return {
            sl: shell.scrollLeft,
            outer: { left: outer.left, right: outer.right },
            chips,
            actives: chips.filter((c) => c.active).map((c) => c.text),
            box: { x: q.left, y: q.top, width: 460, height: q.height },
        }
    })

    let settle = async (zone, casename) => {
        let prev = null
        for (let i = 0; i < 100; i++) {
            let cur = JSON.stringify(await info(zone, casename))
            if (cur === prev) {
                return
            }
            prev = cur
            await page.waitForTimeout(400)
        }
        throw new Error('not settled')
    }

    //capture, 移開滑鼠後取連續兩次相同之截圖
    let capture = async (zone, casename) => {
        await page.mouse.move(790, 590)
        await settle(zone, casename)
        return shotStable(page, (await info(zone, casename)).box)
    }

    let assertPic = (buf, name) => assertBaseline(page, buf, name, { fdPics, regen })

    //visible, 按鈕(含左右各20px之陰影)完全在可視區內
    let visible = (v, text) => {
        let c = v.chips.find((o) => o.text === text)
        assert.ok(c.left - 20 >= v.outer.left - 0.5 && c.right + 20 <= v.outer.right + 0.5, `${text}: ${JSON.stringify(c)} outer=${JSON.stringify(v.outer)}`)
    }

    let clickChip = async (zone, casename, text) => {
        let v = await info(zone, casename)
        let c = v.chips.find((o) => o.text === text)
        let l = Math.max(c.left, v.outer.left)
        let r = Math.min(c.right, v.outer.right)
        await page.mouse.click((l + r) / 2, (c.top + c.bottom) / 2)
        //捲動後游標下會換成另一按鈕而呈移入底色, 故先移開
        await page.mouse.move(790, 590)
        await settle(zone, casename)
    }

    //assertHoverBorder, 範例設定borderColorHover為'#aaa', 使滑鼠移入非作用中按鈕時框線不消失(元件預設為transparent)
    let assertHoverBorder = async (zone, casename) => {
        let v = await info(zone, casename)
        let t = v.chips.find((o) => !v.actives.includes(o.text) && o.left > v.outer.left + 20 && o.right < v.outer.right - 20)
        assert.ok(t, 'no visible inactive chip')
        let x = (t.left + t.right) / 2
        let y = (t.top + t.bottom) / 2
        await page.mouse.move(x, y)
        let read = () => page.evaluate(({ x, y }) => {
            //框線畫在按鈕內帶border-style之元素
            let b = document.elementFromPoint(x, y).closest('.WButtonChipBtn').querySelector('[style*="border-style"]')
            let s = getComputedStyle(b)
            return [s.borderTopColor, parseFloat(s.borderTopWidth) > 0]
        }, { x, y })
        //移入後之框線為逐步過場, 取連續兩次(間隔200ms)相同者
        let prev = null
        for (let i = 0; i < 30; i++) {
            let cur = JSON.stringify(await read())
            if (cur === prev) {
                break
            }
            prev = cur
            await page.waitForTimeout(200)
        }
        assert.deepStrictEqual(JSON.parse(prev), ['rgb(170, 170, 170)', true])
        await page.mouse.move(790, 590)
    }

    let open = async (zone, casename) => {
        await block(zone, casename).scrollIntoViewIfNeeded()
        await settle(zone, casename)
    }


    it('單選範例: 初始作用中按鈕捲入可見, 點選部分可見之按鈕後整顆捲入可見', async function() {
        let z = 'radio'
        let c = 'group & scrollable'
        await open(z, c)
        let a = await info(z, c)
        assert.deepStrictEqual(a.actives, ['Mango'])
        assert.strictEqual(new Set(a.chips.map((o) => o.top)).size, 1)
        assert.ok(a.sl > 0)
        visible(a, 'Mango')
        await assertPic(await capture(z, c), 'group-chip-scroll-radio-01-initial')

        //點左緣僅部分可見之按鈕
        let t = a.chips.find((o) => o.left < a.outer.left && o.right > a.outer.left + 10).text
        await clickChip(z, c, t)
        let b = await info(z, c)
        assert.deepStrictEqual(b.actives, [t])
        assert.ok(b.sl < a.sl, `sl ${a.sl} -> ${b.sl}`)
        visible(b, t)
        await assertPic(await capture(z, c), 'group-chip-scroll-radio-02-clicked')
        await assertHoverBorder(z, c)
    })

    it('複選範例: 初始捲到最後作用中者, 再點選左緣按鈕使其成為作用中而捲入', async function() {
        let z = 'check'
        let c = 'group & scrollable'
        await open(z, c)
        let a = await info(z, c)
        assert.deepStrictEqual(a.actives, ['Schedule', 'Mango'])
        visible(a, 'Mango')
        await assertPic(await capture(z, c), 'group-chip-scroll-check-01-initial')

        let t = a.chips.find((o) => o.left < a.outer.left && o.right > a.outer.left + 10).text
        await clickChip(z, c, t)
        let b = await info(z, c)
        assert.deepStrictEqual(b.actives.slice().sort(), ['Schedule', 'Mango', t].sort())
        visible(b, t)
        await assertPic(await capture(z, c), 'group-chip-scroll-check-02-clicked')
        await assertHoverBorder(z, c)
    })

    it('放得下之置中範例: 單選與複選皆置中', async function() {
        for (let [z, name] of [['radio', 'group-chip-scroll-align-01-radio'], ['check', 'group-chip-scroll-align-02-check']]) {
            let c = 'group & scrollable & scrollAlign'
            await open(z, c)
            let v = await info(z, c)
            let l = v.chips[0].left - v.outer.left
            let r = v.outer.right - v.chips[v.chips.length - 1].right
            assert.ok(Math.abs(l - r) <= 1 && l > 50, `gaps=${l},${r}`)
            assert.strictEqual(v.sl, 0)
            await assertPic(await capture(z, c), name)
        }
    })

})
