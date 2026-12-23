import assert from 'assert'
import { near, setupPanel } from './tools/e2ePanelDivideMulti.mjs'


//e2e-panelDivideMultiOverlay: WPanelDivideMulti之格內放全螢幕層(本套件之彈窗、浮動抽屜, 或z-index為2以上之position:fixed元素)與格內聚焦之真瀏覽器測試
//  規格(R-PD-STACK): 格子不自成堆疊環境亦不成為position:fixed之定位基準, 格內之全螢幕層(z-index為2以上)須蓋住鄰格與分隔條, 鄰格收不到點擊; 關閉後恢復
//  規格(R-PD-CLIP): 格子只裁切而不可被捲動


let NAME = 'e2e-panelDivideMultiOverlay'


describe(NAME, function() {
    this.timeout(180000)

    let { mount, until, drag, noErr } = setupPanel(NAME)

    //tops, 於面板範圍內取樣39x19點, 計最上層屬於鄰格按鈕、分隔條或其他(全螢幕層)之點數; 另計內容區內各點由該內容命中之數
    let tops = (page) => page.evaluate(() => {
        let c = { nb: 0, bar: 0, other: 0, body: 0, bodyAll: 0 }
        let o = document.querySelector('#cmp').getBoundingClientRect()
        for (let i = 1; i < 40; i++) {
            for (let j = 1; j < 20; j++) {
                let e = document.elementFromPoint(o.left + o.width * i / 40, o.top + o.height * j / 20)
                c[e.classList.contains('nb') ? 'nb' : (e.closest('[data-panel-bar]') || ['col-resize', 'row-resize'].includes(getComputedStyle(e).cursor) ? 'bar' : 'other')] += 1
            }
        }
        let b = document.querySelector('#overBody')
        if (b) {
            let r = b.getBoundingClientRect()
            for (let i = 1; i < 20; i++) {
                for (let j = 1; j < 10; j++) {
                    c.bodyAll += 1
                    c.body += b.contains(document.elementFromPoint(r.left + r.width * i / 20, r.top + r.height * j / 10)) ? 1 : 0
                }
            }
        }
        return c
    })

    //settled, 等開關之過場結束: 各點之最上層符合條件且連續數次取樣不變; 條件須寫終態, 只等取樣不變者於過場遲開始時會把尚未開始當成已結束
    let settled = async (page, ok) => {
        let t0 = Date.now()
        let prev = ''
        let same = 0
        while (Date.now() - t0 < (Number(process.env.W_WAIT_MS) || 15000)) {
            let r = await tops(page)
            let s = JSON.stringify(r)
            same = s === prev ? same + 1 : 0
            prev = s
            if (same >= 3 && ok(r)) {
                return r
            }
            await page.waitForTimeout(60)
        }
        throw new Error(`未達條件: ${prev}`)
    }

    //open, close, 開關第0格內之全螢幕層並等過場結束; 抽屜之內容於開啟前與關閉後皆在DOM內, 故以命中判定
    let toggle = async (page, b, ok) => {
        await page.evaluate((b) => {
            window.vm.open = b
        }, b)
        return await settled(page, ok)
    }
    let open = (page) => toggle(page, true, (c) => c.bodyAll > 0 && c.body === c.bodyAll && c.nb === 0 && c.bar === 0)
    let close = (page) => toggle(page, false, (c) => c.body === 0 && c.nb > 0 && c.bar > 0)

    //鄰格內之點擊位置: 第1格(1x2、2x2之右格)或第1格(2x1之下格)中不屬全螢幕層關閉鈕之處
    let pts = { '1:2': [780, 200], '2:1': [100, 380], '2:2': [780, 380] }

    for (let [kind, overZ] of [['WDialog'], ['WConfirm'], ['WDrawer'], ['fixed', 10], ['fixed', 2]]) {
        for (let [rows, cols] of [[1, 2], [2, 1], [2, 2]]) {
            it(`第0格開啟${kind}${overZ ? `, z-index ${overZ}` : ''}(${rows}x${cols}): 蓋住鄰格與分隔條, 鄰格收不到點擊; 關閉後鄰格可點、分隔條可拖`, async function() {
                let page = await mount({ over: kind, overZ, sync: true, props: { rows, cols } })
                let [x, y] = pts[`${rows}:${cols}`]

                //開啟前: 鄰格可點
                await page.mouse.click(x, y)
                assert.strictEqual(await page.evaluate(() => window.vm.nb), 1)

                let r = await open(page)
                assert.deepStrictEqual([r.nb, r.bar], [0, 0], JSON.stringify(r))
                assert.strictEqual(r.body, r.bodyAll, JSON.stringify(r))

                //開啟中: 以真滑鼠點鄰格, 鄰格不得收到點擊
                await page.mouse.click(x, y)
                assert.strictEqual(await page.evaluate(() => window.vm.nb), 1)

                //重開後以真滑鼠按住分隔條拖曳, 分隔條不得移動; 抽屜點其外側即關閉, 不重開而接著拖者, 過場結束後會拖到分隔條
                await close(page)
                await open(page)
                let bar = cols > 1 ? [[400, 30], [300, 30]] : [[700, 200], [700, 100]]
                await drag(page, ...bar)
                assert.deepStrictEqual(await page.evaluate(() => window.vm.evs.filter((e) => e[0].startsWith('update:ratios'))), [])

                //關閉後恢復
                await close(page)
                await page.mouse.click(x, y)
                assert.strictEqual(await page.evaluate(() => window.vm.nb), 2)
                await drag(page, ...bar)
                await until(page, (q) => cols > 1 ? near(q.panes[0].v[3], 300) : near(q.panes[0].v[4], 100))
                noErr()
            })
        }
    }

    it('全螢幕層之z-index為1時分隔條在其上, 沒帶z-index時後面之格在其上', async function() {
        for (let [overZ, nb] of [['1', 0], ['auto', 1]]) {
            let page = await mount({ over: 'fixed', overZ, sync: true, props: { rows: 1, cols: 2 } })
            await page.evaluate(() => {
                window.vm.open = true
            })
            let r = await settled(page, (c) => c.bodyAll > 0 && c.body > 0)
            assert.ok(r.bar > 0 && (r.nb > 0) === (nb > 0), JSON.stringify(r))
            await page.mouse.click(780, 200)
            assert.strictEqual(await page.evaluate(() => window.vm.nb), nb)
            noErr()
        }
    })

    it('疊在一起而置於下層之分隔條, 仍與其他分隔條同在z-index為1之全螢幕層之上', async function() {
        //最小寬3而比例皆為1: 第1條(790~798)可動, 第2條(792~800)不可動故在下層; 取只屬第2條之處
        let page = await mount({ over: 'fixed', overZ: '1', sync: true, props: { rows: 1, cols: 3, sectionWidthMin: 3, ratiosX: [1, 1] } })
        await page.evaluate(() => {
            window.vm.open = true
        })
        await page.waitForSelector('#overBody')
        let hit = await page.evaluate(() => [795, 799].map((x) => {
            let e = document.elementFromPoint(x, 200).closest('[data-panel-bar]')
            return e ? e.getAttribute('data-panel-bar') : ''
        }))
        assert.deepStrictEqual(hit, ['x-0', 'x-1'])
        noErr()
    })

    it('各格與其外之各層皆不自成堆疊環境, 亦不成為position:fixed之定位基準(含拖曳中與scrollable)', async function() {
        let bad = (page) => page.evaluate(() => {
            let out = []
            let root = document.querySelector('#cmp')
            for (let e = document.querySelector('#cmp .cont').parentElement; e !== root.parentElement; e = e.parentElement) {
                let c = getComputedStyle(e)
                let ok = c.isolation === 'auto' && c.zIndex === 'auto' && c.transform === 'none' && c.filter === 'none' && c.perspective === 'none' && c.contain === 'none' && c.opacity === '1' && c.willChange === 'auto' && c.mixBlendMode === 'normal' && c.clipPath === 'none' && c.maskImage === 'none' && (c.backdropFilter || 'none') === 'none' && (c.containerType || 'normal') === 'normal'
                if (!ok) {
                    out.push(e.getAttribute('style'))
                }
            }
            return out
        })
        let page = await mount({ slots: ['plain'], sync: true, props: { rows: 2, cols: 2 } })
        assert.deepStrictEqual(await bad(page), [])
        await page.mouse.move(400, 60)
        await page.mouse.down()
        await page.mouse.move(380, 60)
        assert.deepStrictEqual(await bad(page), [])
        await page.mouse.up()
        let page2 = await mount({ slots: ['plain'], sync: true, props: { rows: 2, cols: 2, scrollable: true, showToolbar: true, sectionWidthMin: 500 } })
        assert.deepStrictEqual(await bad(page2), [])
        noErr()
    })

    it('格內聚焦下方之輸入框: 格子與其外各層皆不被捲動; 內容仍被裁切於格內', async function() {
        let scrolled = (page) => page.evaluate(() => {
            let out = []
            for (let e = document.querySelector('#cmp .cont').parentElement; e !== document.querySelector('#host'); e = e.parentElement) {
                out.push([e.scrollTop, e.scrollLeft])
            }
            return out.filter((v) => v[0] !== 0 || v[1] !== 0)
        })
        for (let props of [{ rows: 1, cols: 2 }, { rows: 2, cols: 1 }, { rows: 2, cols: 2 }, { rows: 2, cols: 2, scrollable: true }]) {
            let page = await mount({ slots: ['tall'], sync: true, props })
            await page.evaluate(() => document.querySelector('.bot-0').focus())
            await page.waitForTimeout(100)
            assert.strictEqual(await page.evaluate(() => document.activeElement.className), 'bot-0')
            assert.deepStrictEqual(await scrolled(page), [], JSON.stringify(props))
            //輸入框(內容450px之下)位於格外, 不得出現於面板下方
            assert.strictEqual(await page.evaluate(() => {
                let r = document.querySelector('.bot-0').getBoundingClientRect()
                let e = document.elementFromPoint(r.left + 5, r.top + 5)
                return e ? e.className : ''
            }), '')
            noErr()
        }
    })

    it('不支援overflow:clip之瀏覽器: 各格退回overflow:hidden, 內容仍被裁切', async function() {
        let page = await mount({ slots: ['tall'], sync: true, props: { rows: 1, cols: 2 } })
        let ov = () => page.evaluate(() => getComputedStyle(document.querySelector('#cmp .cont').parentElement).overflowY)
        assert.strictEqual(await ov(), 'clip')
        await page.evaluate(() => {
            CSS.supports = () => false
            window.vm.p = { rows: 2, cols: 2 }
        })
        await until(page, (q) => q.panes.length === 4)
        assert.strictEqual(await ov(), 'hidden')
        noErr()
    })

})
