import path from 'path'
import assert from 'assert/strict'
import oc from 'wsemi/src/color.mjs'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-colorPickHsvEmit: WColorPickHsv及以其組成之WColorSelectPanelHsva, 以真滑鼠操作, 驗input之次數、內容與游標位置(規則帳本: R-CS-HSVEMIT)
//  次數為2.5.123(由計算屬性送出)所實測者, 改由監看送出後須逐一相同; 內容與游標另由HSV獨立算出, 不取自元件
//  同頁多個實例之處理函數讀寫同一清單(mode為'list')者, 每次操作之次數同單一實例, 且無Vue之無限更新警告
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(改動前副本、變異副本)


let NAME = 'e2e-colorPickHsvEmit'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null


//hsvOf, 由#RRGGBB獨立算出之{h(0至360),s,v}(s與v為0至1)
let hsvOf = (hex) => {
    let [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    let max = Math.max(r, g, b)
    let d = max - Math.min(r, g, b)
    let h = 0
    if (d > 0) {
        h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
    }
    return { h: h * 60, s: max > 0 ? d / max : 0, v: max }
}

//colorAt, 右上角為hue之純色、左上白、下方黑時, 比例(fx,fy)處之顏色[r,g,b](0至255)
let colorAt = (hue, fx, fy) => [1, 3, 5].map((i) => (255 + (parseInt(hue.slice(i, i + 2), 16) - 255) * fx) * (1 - fy))

//parts, 顏色字串之[r,g,b,a]
let parts = (c) => {
    let o = oc.toRgba(c)
    return [o.r, o.g, o.b, o.a]
}

//near, 顏色各色版差不逾tol
let near = (c, rgb, tol, msg) => {
    let q = parts(c)
    assert.ok(rgb.every((v, i) => Math.abs(v - q[i]) <= tol), `${msg}: ${c} 應近 ${rgb.map((v) => v.toFixed(1))}`)
}


describe(NAME, function() {
    this.timeout(60000)

    let bundle = null
    let browser = null
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-colorPickHsvEmit.mjs', { srcDir: SRC })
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
        let r = await openPage(browser, bundle, { viewport: { width: 1200, height: 900 } })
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


    //take, 等更新完成後取出其間所送出之[實例序號, 顏色]
    let take = async () => {
        return await page.evaluate(async () => {
            await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 0))))
            let r = window.log
            window.log = []
            return r
        })
    }
    let mount = async (cfg) => {
        await page.evaluate((c) => window.mountCase(c), cfg)
        return await take()
    }
    let set = async (o) => {
        await page.evaluate((q) => window.setProps(q), o)
        return await take()
    }

    //at, 第k個實例之第i個選色面上比例(fx,fy)處之整數座標
    let at = async (k, i, fx, fy) => {
        let q = await page.evaluate(([a, b]) => window.surfaceRect(a, b), [k, i])
        return [Math.round(q.left + fx * (q.width - 1)), Math.round(q.top + fy * (q.height - 1))]
    }
    let click = async (k, i, fx, fy) => {
        await page.mouse.click(...await at(k, i, fx, fy))
        return await take()
    }

    //drag, 按下後依序移動再放開; 每次移動皆等更新完成, 回傳各次(含按下)所送出者
    let drag = async (k, i, pts) => {
        let r = []
        for (let [j, p] of pts.entries()) {
            await page.mouse.move(...await at(k, i, ...p))
            if (j === 0) {
                await page.mouse.down()
            }
            r.push(await take())
        }
        await page.mouse.up()
        r.push(await take())
        return r
    }

    //cursorIs, 第k個實例之游標應位於顏色hex之飽和度與明度所對之處(w為寬與高)
    let cursorIs = async (k, hex, w, msg) => {
        let { s, v } = hsvOf(hex)
        let [x, y] = await page.evaluate((j) => window.cursorOf(j), k)
        assert.ok(Math.abs(x - s * (w - 1)) < 0.5 && Math.abs(y - (1 - v) * (w - 1)) < 0.5, `${msg}: 游標(${x},${y}) 應為 ${s * (w - 1)},${(1 - v) * (w - 1)}`)
    }


    //================ WColorPickHsv ================

    //各案之value皆為紅色相(與color同)者才會移動游標
    let HSV_REDS = ['#C04040', '#804040', '#603030', '#A05050']

    for (let mode of ['model', 'none']) {
        let whom = mode === 'model' ? '父層回寫' : '父層不回寫'

        it(`WColorPickHsv, ${whom}: 掛載時送出1次目前之顏色, 游標位於該顏色處`, async function() {
            let r = await mount({ comp: 'WColorPickHsv', props: { value: '#C04040', color: '#FF0000' }, n: 1, mode })
            assert.deepEqual(r, [[0, '#C04040']])
            await cursorIs(0, '#C04040', 200, '掛載')
        })

        it(`WColorPickHsv, ${whom}: 外部改值時游標同步; 同色相者送出1次, 色相不同者不移動亦不送出`, async function() {
            await mount({ comp: 'WColorPickHsv', props: { value: '#C04040', color: '#FF0000' }, n: 1, mode })
            assert.deepEqual(await set({ value: '#804040' }), [[0, '#804040']], '同色相')
            await cursorIs(0, '#804040', 200, '同色相')
            assert.deepEqual(await set({ value: '#336699' }), [], '色相不同')
            await cursorIs(0, '#804040', 200, '色相不同')
            assert.deepEqual(await set({ value: '#000000' }), [[0, '#000000']], '黑')
            await cursorIs(0, '#000000', 200, '黑')
            assert.deepEqual(await set({ color: '#0000FF', value: '#404080' }), [[0, '#404080']], '同時改color與value')
            await cursorIs(0, '#404080', 200, '同時改color與value')
        })

        it(`WColorPickHsv, ${whom}: 改寬高與游標大小不送出, 改兩端之顏色送出1次`, async function() {
            await mount({ comp: 'WColorPickHsv', props: { value: '#804040', color: '#FF0000' }, n: 1, mode })
            assert.deepEqual(await set({ width: 150, height: 150 }), [], '寬高')
            await cursorIs(0, '#804040', 150, '寬高')
            assert.deepEqual(await set({ cursorSize: 9 }), [], '游標大小')
            for (let o of [{ colorLeftTop: '#FFFF00' }, { colorBottom: '#222222' }]) {
                assert.equal((await set(o)).length, 1, JSON.stringify(o))
            }
        })
    }

    it('WColorPickHsv, 父層回寫: 每次點擊與每次拖曳之移動各送出2次, 內容皆為游標處之顏色', async function() {
        await mount({ comp: 'WColorPickHsv', props: { value: '#C04040', color: '#FF0000' }, n: 1, mode: 'model' })
        for (let p of [[0.3, 0.4], [0.3, 0.4], [0.77, 0.13]]) {
            let r = await click(0, 0, ...p)
            assert.equal(r.length, 2, `點擊${p}`)
            assert.deepEqual(r[0], r[1])
            near(r[0][1], colorAt('#FF0000', ...p), 2, `點擊${p}`)
        }
        let pts = [[0.2, 0.2], [0.4, 0.3], [0.6, 0.9], [0.5, 0.5]]
        let r = await drag(0, 0, pts)
        assert.deepEqual(r.map((l) => l.length), [2, 2, 2, 2, 0], '拖曳')
        pts.forEach((p, i) => {
            assert.deepEqual(r[i][0], r[i][1])
            near(r[i][0][1], colorAt('#FF0000', ...p), 2, `拖曳${p}`)
        })
    })

    for (let n of [1, 4, 10]) {
        it(`WColorPickHsv, 同頁${n}個之處理函數讀寫同一清單: 每次操作之次數同單一實例, 無無限更新警告`, async function() {
            let ks = Array.from({ length: n }, (v, k) => k)
            let r = await mount({ comp: 'WColorPickHsv', props: { value: HSV_REDS, color: '#FF0000', width: 80, height: 80 }, n, mode: 'list' })
            assert.deepEqual(r, ks.map((k) => [k, HSV_REDS[k % HSV_REDS.length]]), '掛載')
            r = await set({ value: '#905050' })
            assert.deepEqual(r, ks.map((k) => [k, '#905050']), '外部改值')
            for (let k of ks) {
                await cursorIs(k, '#905050', 80, `第${k}個`)
            }
            r = await click(n - 1, 0, 0.3, 0.4)
            assert.deepEqual(r.map(([k]) => k), [n - 1, n - 1], '點擊')
            near(r[0][1], colorAt('#FF0000', 0.3, 0.4), 4, '點擊')
            r = await drag(0, 0, [[0.2, 0.2], [0.7, 0.3]])
            assert.deepEqual(r.map((l) => l.map(([k]) => k)), [[0, 0], [0, 0], []], '拖曳')
            near(r[1][0][1], colorAt('#FF0000', 0.7, 0.3), 4, '拖曳')
            for (let k of ks.slice(1, -1)) {
                await cursorIs(k, '#905050', 80, `未操作之第${k}個`)
            }
        })
    }


    //================ WColorSelectPanelHsva ================
    //  其選色面依序為: 0為飽和度與明度, 1為色相, 2為透明度

    let ALPHA = 2
    let HUE = 1
    let SV = 0

    //alphaOf, 透明度面上比例fx處之透明度(送出者取至小數3位)
    let alphaIs = (c, fx, msg) => {
        assert.ok(Math.abs(parts(c)[3] - fx) < 0.01, `${msg}: ${c} 之透明度應近${fx}`)
    }

    it('WColorSelectPanelHsva: 掛載與外部改值皆不送出, 游標同步', async function() {
        assert.deepEqual(await mount({ comp: 'WColorSelectPanelHsva', props: { value: '#C04040' }, n: 1, mode: 'model' }), [], '掛載')
        await cursorIs(0, '#C04040', 200, '掛載')
        for (let v of ['#336699', '#404080', '#888888', '#203040']) {
            assert.deepEqual(await set({ value: v }), [], v)
            await cursorIs(0, v, 200, v)
        }
    })

    it('WColorSelectPanelHsva: 顏色名稱與其他寫法同樣處理, 掛載與外部改值皆不送出且無無限更新警告, 其後操作之次數不變', async function() {
        for (let [v, hex] of [['red', '#F44336'], ['blue darken-2', '#1976D2'], ['white', '#FFFFFF'], ['black', '#000000'], ['steelblue', '#4682B4']]) {
            assert.deepEqual(await mount({ comp: 'WColorSelectPanelHsva', props: { value: v }, n: 1, mode: 'model' }), [], `掛載${v}`)
            await cursorIs(0, hex, 200, `掛載${v}`)
        }
        for (let [v, hex] of [['navy', '#000080'], ['#336699', '#336699'], ['tomato', '#FF6347']]) {
            assert.deepEqual(await set({ value: v }), [], v)
            await cursorIs(0, hex, 200, v)
        }
        let r = await click(0, ALPHA, 0.6, 0.5)
        assert.equal(r.length, 1, '其後調透明度')
        near(r[0][1], [255, 99, 71], 1, '其後調透明度')
        alphaIs(r[0][1], 0.6, '其後調透明度')
    })

    for (let comp of ['WColorPickHsv', 'WColorSelectPanelHsva', 'WColorSelectPanel']) {
        for (let bad of ['', 'zz']) {
            it(`${comp}: value給不可辨識之${JSON.stringify(bad)}(如資料未到): 照常顯示而不送出, 父層之值不變; 給有效值後同步; 執行期再改為不可辨識亦同`, async function() {
                let more = { WColorPickHsv: { color: '#FF0000' }, WColorSelectPanel: { type: 'HSVA' } }[comp] || {}
                let now = async () => page.evaluate(() => window.vm.values[0])
                assert.deepEqual(await mount({ comp, props: { value: bad, ...more }, n: 1, mode: 'list' }), [], '掛載')
                assert.equal(await now(), bad)
                await cursorIs(0, '#FFFFFF', 200, '掛載')
                let r = await set({ value: '#C04040' })
                assert.ok(r.every(([, c]) => c === '#C04040'), `給有效值: ${JSON.stringify(r)}`)
                await cursorIs(0, '#C04040', 200, '給有效值')
                assert.deepEqual(await set({ value: bad }), [], '再改為不可辨識')
                assert.equal(await now(), bad)
                await cursorIs(0, '#FFFFFF', 200, '再改為不可辨識')
                r = await click(0, SV, 1, 0)
                assert.ok(r.length > 0, '操作時照常送出')
                near(r[0][1], [255, 0, 0], 2, '操作時照常送出')
            })
        }
    }

    it('WColorPickHsv: color、colorLeftTop、colorBottom任一不可辨識者以其預設顯示而不自行送出, 改為可辨識後送出一次目前之顏色', async function() {
        for (let k of ['color', 'colorLeftTop', 'colorBottom']) {
            let full = { color: '#FF0000', colorLeftTop: '#FFFFFF', colorBottom: '#000000' }
            assert.deepEqual(await mount({ comp: 'WColorPickHsv', props: { value: '#C04040', ...full, [k]: '' }, n: 1, mode: 'list' }), [], `${k}: 掛載`)
            await cursorIs(0, '#C04040', 200, `${k}: 掛載`)
            let r = await set({ [k]: full[k] })
            assert.ok(r.length <= 1 && r.every(([, c]) => c === '#C04040'), `${k}: 改為可辨識 ${JSON.stringify(r)}`)
        }
    })

    it('WColorSelectPanelHsva: 外部只改透明度、改為同色之另一寫法、或同色相者, 其後改值仍同步, 操作仍送出', async function() {
        await mount({ comp: 'WColorSelectPanelHsva', props: { value: 'rgba(51, 102, 153, 0.5)' }, n: 1, mode: 'model' })
        for (let v of ['rgba(51, 102, 153, 0.8)', 'rgba(51,102,153,0.8)', 'rgb(51, 102, 153)', '#336699']) {
            assert.deepEqual(await set({ value: v }), [], v)
            assert.deepEqual(await page.evaluate(() => window.stateOf(0).hsva[0]), false, `${v}: 不得仍上鎖`)
            await cursorIs(0, '#336699', 200, v)
        }
        assert.deepEqual(await set({ value: '#804040' }), [], '其後改值')
        await cursorIs(0, '#804040', 200, '其後改值')
        let r = await click(0, ALPHA, 0.6, 0.5)
        assert.equal(r.length, 1, '其後調透明度')
        near(r[0][1], [128, 64, 64], 1, '其後調透明度')
        alphaIs(r[0][1], 0.6, '其後調透明度')
    })

    it('WColorSelectPanelHsva: 各操作之送出次數與內容', async function() {
        await mount({ comp: 'WColorSelectPanelHsva', props: { value: '#C04040' }, n: 1, mode: 'model' })
        let last = null
        let does = async (name, r, count) => {
            assert.equal(r.length, count, `${name}之次數`)
            assert.ok(r.every((e) => e[1] === r[0][1]), `${name}: 同一次操作所送出者須相同 ${JSON.stringify(r)}`)
            last = r[0][1]
        }
        await does('掛載後調透明度', await click(0, ALPHA, 0.6, 0.5), 1)
        near(last, [192, 64, 64], 1, '掛載後調透明度')
        alphaIs(last, 0.6, '掛載後調透明度')

        await does('調色相', await click(0, HUE, 0.6, 0.5), 2)
        assert.ok(Math.abs(oc.toHsva(last).h - 216) < 3, `調色相: ${last}`)
        alphaIs(last, 0.6, '調色相')

        let hue = oc.toHexString({ h: oc.toHsva(last).h, s: 1, v: 1 }).toUpperCase()
        await does('點選飽和度與明度', await click(0, SV, 0.3, 0.4), 2)
        near(last, colorAt(hue, 0.3, 0.4), 3, '點選飽和度與明度')
        alphaIs(last, 0.6, '點選飽和度與明度')

        let sv = parts(last).slice(0, 3)
        await does('點選後調透明度', await click(0, ALPHA, 0.3, 0.5), 2)
        near(last, sv, 1, '點選後調透明度')
        alphaIs(last, 0.3, '點選後調透明度')

        await does('點選後調色相', await click(0, HUE, 0.3, 0.5), 3)
        assert.ok(Math.abs(oc.toHsva(last).h - 108) < 3, `點選後調色相: ${last}`)

        let r = await drag(0, SV, [[0.2, 0.2], [0.4, 0.3], [0.5, 0.5]])
        assert.deepEqual(r.map((l) => l.length), [2, 2, 2, 0], '拖曳飽和度與明度')
        r = await drag(0, ALPHA, [[0.2, 0.5], [0.5, 0.5], [0.8, 0.5]])
        assert.deepEqual(r.map((l) => l.length), [2, 2, 2, 0], '拖曳透明度')
        alphaIs(r[2][0][1], 0.8, '拖曳透明度')

        assert.deepEqual(await set({ value: '#203040' }), [], '操作後外部改值')
        await cursorIs(0, '#203040', 200, '操作後外部改值')
        await does('外部改值後調透明度', await click(0, ALPHA, 0.7, 0.5), 1)
    })

    it('WColorSelectPanelHsva: 點選游標原處(座標與顏色皆不變)只送出1次, 其後調透明度之次數同未點選時', async function() {
        await mount({ comp: 'WColorSelectPanelHsva', props: { value: '#FF0000' }, n: 1, mode: 'model' })
        assert.deepEqual(await click(0, SV, 1, 0), [[0, 'rgba(255, 0, 0, 1)']], '點選游標原處')
        await cursorIs(0, '#FF0000', 200, '點選游標原處')
        let r = await click(0, ALPHA, 0.6, 0.5)
        assert.equal(r.length, 1, '其後調透明度')
        alphaIs(r[0][1], 0.6, '其後調透明度')
    })

    it('WColorSelectPanelHsva, 父層不回寫: 各操作各送出1次', async function() {
        await mount({ comp: 'WColorSelectPanelHsva', props: { value: '#C04040' }, n: 1, mode: 'none' })
        for (let [i, fx] of [[ALPHA, 0.6], [HUE, 0.6], [SV, 0.3], [ALPHA, 0.3], [HUE, 0.3]]) {
            assert.equal((await click(0, i, fx, 0.5)).length, 1, `面${i}之${fx}`)
        }
        await cursorIs(0, '#C04040', 200, '仍顯示父層之值')
    })

    for (let n of [4, 10]) {
        it(`WColorSelectPanelHsva, 同頁${n}個之處理函數讀寫同一清單: 只有所操作者送出, 無無限更新警告`, async function() {
            assert.deepEqual(await mount({ comp: 'WColorSelectPanelHsva', props: { value: ['#C04040', '#40C040', '#4040C0'], size: 80 }, n, mode: 'list' }), [], '掛載')
            assert.deepEqual(await set({ value: '#336699' }), [], '外部改值')
            for (let [i, fx, count] of [[ALPHA, 0.6, 1], [HUE, 0.6, 2], [SV, 0.3, 2], [ALPHA, 0.3, 2]]) {
                let r = await click(n - 1, i, fx, 0.5)
                assert.deepEqual(r.map(([k]) => k), Array(count).fill(n - 1), `面${i}之${fx}`)
            }
            for (let k = 0; k < n - 1; k++) {
                await cursorIs(k, '#336699', 80, `未操作之第${k}個`)
            }
        })
    }


    //================ WColorSelect ================

    for (let panelMode of ['boxed', 'flat']) {
        it(`WColorSelect(panelMode為${panelMode}), 同頁4個之處理函數讀寫同一清單: 於彈窗內拖曳並確認, 只該個送出1次所選顏色`, async function() {
            assert.deepEqual(await mount({ comp: 'WColorSelect', props: { value: ['#C04040', '#40C040', '#4040C0', '#C04040'], panelMode }, n: 4, mode: 'list' }), [], '掛載')
            await page.locator('#n3 .WTooltipTrigger').click()
            await page.waitForSelector('.WPopperFix[state="opened"]', { timeout: 10000 })
            await page.waitForFunction(() => window.surfaceRect(3, 0).width > 0, null, { timeout: 10000 })
            assert.deepEqual((await drag(3, 0, [[0.2, 0.2], [0.6, 0.7], [0.3, 0.4]])).flat(), [], '確認前不送出')
            let btn = page.locator('.WPopperFix[state="opened"] .WButtonChipBtn').last()
            await btn.click()
            let r = await take()
            assert.deepEqual(r.map(([k]) => k), [3], '確認')
            near(r[0][1], colorAt('#FF0000', 0.3, 0.4), 3, '確認')
        })
    }


})
