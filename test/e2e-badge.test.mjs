import assert from 'assert'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//WBadge之真瀏覽器測試: 以徽章相對插槽內容之幾何與實際樣式斷言; 頁面由tools/e2e-entry-badge.mjs打包(內容為100x40區塊)
//  預期值出處: JSDoc之屬性預設值與意義; 色值為Material Design色票(red 500=#F44336、teal 500=#009688)


let poll = async (fn, expected, msg) => {
    let t = Date.now()
    while (true) {
        let last = await fn()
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


describe('e2e-badge', function() {

    let bundle = ''
    let browser = null
    let ctx = null
    let page = null
    let logs = null

    before(async function() {
        this.timeout(180000)
        bundle = await bundleEntry('e2e-badge', 'test/tools/e2e-entry-badge.mjs')
        browser = await launchBrowser()
    })

    after(async function() {
        if (browser) {
            await browser.close()
        }
        removeBundle('e2e-badge')
    })

    afterEach(async function() {
        if (ctx) {
            await ctx.close()
            ctx = null
        }
    })

    let open = async (props = {}) => {
        if (ctx) {
            await ctx.close()
            ctx = null
        }
        let o = await openPage(browser, bundle)
        ctx = o.ctx
        page = o.page
        logs = o.logs
        await page.evaluate((p) => window.mountCase({ props: p }), props)
    }

    let assertNoError = () => {
        assert.deepStrictEqual(logs.pageerror, [])
        assert.deepStrictEqual(logs.error, [])
    }

    //geo, 插槽內容、徽章與組件根元素之版面矩形
    let geo = () => page.evaluate(() => {
        let r = (e) => {
            let b = e.getBoundingClientRect()
            return { x: b.x, y: b.y, w: b.width, h: b.height, r: b.right, b: b.bottom, cx: b.x + b.width / 2 }
        }
        let content = document.querySelector('[data-testid="content"]')
        let root = content.closest('[changebadgealign]')
        return { content: r(content), badge: r(root.querySelector('span')), root: r(root) }
    })

    let badgeText = async () => (await page.locator('[changebadgealign] span').innerText()).trim()

    let badgeStyle = () => page.locator('[changebadgealign] span').evaluate((e) => {
        let s = getComputedStyle(e)
        return {
            fontSize: s.fontSize,
            color: s.color,
            background: s.backgroundColor,
            radius: s.borderTopLeftRadius,
            border: `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`,
        }
    })

    //near, 兩值相差1px以內
    let near = (a, b) => Math.abs(a - b) <= 1

    //settled, 版面穩定後之幾何: 置中對齊時徽章中心落於內容右緣, 且組件版面已容納徽章
    let waitContained = async () => {
        await poll(async () => {
            let g = await geo()
            return [
                g.badge.x >= g.root.x - 1,
                g.badge.r <= g.root.r + 1,
                g.badge.y >= g.root.y - 1,
                g.badge.b <= g.root.b + 1,
                g.content.r <= g.root.r + 1,
                g.content.b <= g.root.b + 1,
            ]
        }, [true, true, true, true, true, true])
    }

    //ALIGNS, 對齊值: cx為徽章中心相對內容右緣之位置(1:右側, 0:正中, -1:左側)
    let ALIGNS = [['center', 0], ['left', 1], ['right', -1], ['xyz', 0]]

    let side = (g) => (near(g.badge.cx, g.content.r) ? 0 : Math.sign(g.badge.cx - g.content.r))

    it('B01 預設樣式: 0.7rem白字、紅底、圓角10px、1px透明邊框; 插槽內容維持原尺寸', async function() {
        await open({ text: 'A' })
        await poll(badgeStyle, {
            fontSize: '11.2px',
            color: 'rgb(255, 255, 255)',
            background: 'rgb(244, 67, 54)',
            radius: '10px',
            border: '1px solid rgba(0, 0, 0, 0)',
        })
        let g = await geo()
        assert.deepStrictEqual([g.content.w, g.content.h], [100, 40])
        assertNoError()
        //未給text時內容仍完整顯示
        await open()
        let g2 = await geo()
        assert.deepStrictEqual([g2.content.w, g2.content.h], [100, 40])
        assertNoError()
    })

    it('B02 text字串與數字: 徽章跨於內容上緣, 預設置中於右上角', async function() {
        for (let [text, shown] of [['測試中文Label', '測試中文Label'], [0, '0'], [128, '128']]) {
            await open({ text })
            await poll(badgeText, shown)
            await waitContained()
            let g = await geo()
            assert.strictEqual(near(g.badge.cx, g.content.r), true, `中心 ${g.badge.cx} 右緣 ${g.content.r}`)
            assert.strictEqual(g.badge.y < g.content.y && g.badge.b > g.content.y, true, '跨於上緣')
            assertNoError()
        }
    })

    it('B03 badgeAlign: center中心在右上角; left向右延伸、right向左延伸且二者鏡像; 無法辨識者同center', async function() {
        let cx = {}
        let out = {} //徽章越過內容右緣之另一側的量: left為左端在右緣內側之距, right為右端在右緣外側之距
        for (let [align, expected] of ALIGNS) {
            await open({ text: '12345', badgeAlign: align })
            await waitContained()
            await poll(async () => side(await geo()), expected, align)
            let g = await geo()
            //三種對齊皆附於右上角(與內容右緣相交)並跨於上緣
            assert.strictEqual(g.badge.x < g.content.r && g.badge.r > g.content.r, true, `${align} 與右緣相交`)
            assert.strictEqual(g.badge.y < g.content.y && g.badge.b > g.content.y, true, `${align} 跨於上緣`)
            cx[align] = g.badge.cx
            if (align === 'left') {
                out.left = g.content.r - g.badge.x
            }
            if (align === 'right') {
                out.right = g.badge.r - g.content.r
            }
            if (expected === 0) {
                assert.strictEqual(Math.abs(g.badge.cx - g.content.r) < 0.1, true, `${align} 中心 ${g.badge.cx} 右緣 ${g.content.r}`)
            }
            assertNoError()
        }
        assert.strictEqual(cx.right < cx.center && cx.center < cx.left, true, JSON.stringify(cx))
        assert.strictEqual(near(cx.xyz, cx.center), true, JSON.stringify(cx))
        assert.strictEqual(Math.abs(out.left - out.right) < 0.1, true, `左右鏡像 ${JSON.stringify(out)}`)
    })

    it('B04 組件版面容納徽章(不壓到相鄰版面), 含較長文字', async function() {
        for (let align of ['center', 'left', 'right']) {
            await open({ text: 'A123456789012', badgeAlign: align })
            await waitContained()
            let g = await geo()
            assert.deepStrictEqual([g.content.w, g.content.h], [100, 40], align)
            assertNoError()
        }
    })

    it('B05 resize事件: 掛載即發出; 文字改變後徽章重新對齊並再次發出', async function() {
        await open({ text: 'A' })
        await page.waitForFunction(() => window.resizeCount >= 1)
        await waitContained()
        let w1 = (await geo()).badge.w
        let n1 = await page.evaluate(() => window.resizeCount)
        await page.evaluate(() => window.setProps({ text: 'A123456789012' }))
        await page.waitForFunction((n) => window.resizeCount > n, n1)
        await poll(async () => side(await geo()), 0)
        await waitContained()
        let g = await geo()
        assert.strictEqual(g.badge.w > w1, true, `寬 ${w1} -> ${g.badge.w}`)
        //事件所附尺寸為組件之現有尺寸
        await poll(async () => {
            let size = await page.locator('[changebadgealign]').evaluate((e) => [e.offsetWidth, e.offsetHeight])
            return JSON.stringify(await page.evaluate(() => window.lastResize)) === JSON.stringify(size)
        }, true)
        assertNoError()
    })

    it('B06 執行期切換badgeAlign: 重新定位且版面仍容納徽章', async function() {
        await open({ text: '12345' })
        await waitContained()
        for (let [align, expected] of [['left', 1], ['right', -1], ['center', 0], ['left', 1]]) {
            await page.evaluate((v) => window.setProps({ badgeAlign: v }), align)
            await poll(async () => side(await geo()), expected, align)
            await waitContained()
        }
        assertNoError()
    })

    it('B07 樣式屬性: textFontSize(含尾端分號)、textColor、backgroundColor、borderRadius、borderColor、borderWidth', async function() {
        await open({ text: 'A', textFontSize: '20px;', textColor: '#102030', backgroundColor: 'teal', borderRadius: 3, borderColor: '#abcdef', borderWidth: 4 })
        await poll(badgeStyle, {
            fontSize: '20px',
            color: 'rgb(16, 32, 48)',
            background: 'rgb(0, 150, 136)',
            radius: '3px',
            border: '4px solid rgb(171, 205, 239)',
        })
        await waitContained()
        await page.evaluate(() => window.setProps({ borderRadius: 0, borderWidth: 0 }))
        await poll(async () => {
            let s = await badgeStyle()
            return [s.radius, s.border.split(' ')[0]]
        }, ['0px', '0px'])
        assertNoError()
    })

})
