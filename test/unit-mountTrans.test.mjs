import path from 'path'
import assert from 'assert/strict'
import endMountTrans from '../src/js/endMountTrans.mjs'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//unit-mountTrans: 量得尺寸或載入後才定位之元件, 掛載時直接到位而不自未量得之位置過場, 其後之改變照常過場(規則帳本三, R-S9)
//  ①endMountTrans(src/js/endMountTrans.mjs)之解除時點, 於Node以替身之requestAnimationFrame驗; ②WListHorizontal、WPanelAvatar、WPanelBulge、WTree於真瀏覽器逐幀取樣, 見test/tools/unit-entry-mountTrans.mjs
//  WDrawer之掛載階段見e2e-drawerInitial
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(修前副本、變異副本), 只影響②


let NAME = 'unit-mountTrans'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null
//靜止之判定窗(ms): 須長於各元件之過場(300ms)
let QUIET_MS = 500


describe('unit-mountTrans: endMountTrans', function() {

    //withRaf, 以可逐次觸發之佇列取代requestAnimationFrame後執行fun, 結束後還原; raf為null時視為沒有requestAnimationFrame之環境
    let withRaf = async (hasRaf, fun) => {
        let pre = Object.getOwnPropertyDescriptor(globalThis, 'requestAnimationFrame')
        let queue = []
        if (hasRaf) {
            globalThis.requestAnimationFrame = (f) => queue.push(f)
        }
        else {
            delete globalThis.requestAnimationFrame
        }
        try {
            await fun(() => queue.splice(0).forEach((f) => f()), queue)
        }
        finally {
            delete globalThis.requestAnimationFrame
            if (pre) {
                Object.defineProperty(globalThis, 'requestAnimationFrame', pre)
            }
        }
    }

    //genVo, 記錄讀取版面與寫入noTrans之次序
    let genVo = () => {
        let log = []
        let noTrans = true
        return {
            log,
            $el: {
                get offsetWidth() {
                    log.push('layout')
                    return 1
                },
            },
            get noTrans() {
                return noTrans
            },
            set noTrans(v) {
                log.push(`noTrans=${v}`)
                noTrans = v
            },
        }
    }

    it('第2次requestAnimationFrame時才解除, 解除前先讀版面', async function() {
        await withRaf(true, (next) => {
            let vo = genVo()
            endMountTrans(vo)
            assert.deepEqual(vo.log, [])
            next()
            assert.deepEqual(vo.log, [])
            next()
            assert.deepEqual(vo.log, ['layout', 'noTrans=false'])
        })
    })

    it('同一元件只結束一次, 各元件互不影響', async function() {
        await withRaf(true, (next, queue) => {
            let a = genVo()
            let b = genVo()
            endMountTrans(a)
            endMountTrans(a)
            assert.equal(queue.length, 1)
            next()
            endMountTrans(b)
            endMountTrans(a)
            assert.equal(queue.length, 2)
            next()
            assert.equal(a.noTrans, false)
            assert.equal(b.noTrans, true)
            next()
            assert.equal(b.noTrans, false)
            endMountTrans(a)
            assert.equal(queue.length, 0)
        })
    })

    it('沒有requestAnimationFrame者以約1幀(16ms)之計時器代之; $el為null者不拋錯', async function() {
        let pre = globalThis.setTimeout
        let delays = []
        try {
            await withRaf(false, async () => {
                globalThis.setTimeout = (f, ms) => {
                    delays.push(ms)
                    return pre(f, ms)
                }
                let vo = { $el: null, noTrans: true }
                endMountTrans(vo)
                assert.equal(vo.noTrans, true)
                for (let i = 0; i < 200 && vo.noTrans; i++) {
                    await new Promise((resolve) => pre(resolve, 10))
                }
                assert.equal(vo.noTrans, false)
            })
        }
        finally {
            globalThis.setTimeout = pre
        }
        assert.deepEqual(delays, [16, 16])
    })

})


describe(NAME, function() {
    this.timeout(60000)

    let bundle = null
    let browser = null
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/unit-entry-mountTrans.mjs', { srcDir: SRC })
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

    //quiet, 等逐幀之版面連續QUIET_MS不變且無進行中之過場, 回傳各幀之相異版面(依出現先後)與定位所用元素之過場屬性
    let quiet = async () => {
        await page.evaluate(() => {
            window.__seen = null
        })
        await page.waitForFunction((ms) => {
            let v = window.rows.length > 0 ? window.rows[window.rows.length - 1] : ''
            let moving = document.getAnimations().some((a) => a instanceof window.CSSTransition && a.playState !== 'finished')
            if (v === '' || v !== window.__seen || moving) {
                window.__seen = v
                window.__since = performance.now()
                return false
            }
            return performance.now() - window.__since >= ms
        }, QUIET_MS, { timeout: 20000, polling: 50 }) //不用raf, 頁面之requestAnimationFrame可能已被攔下
        return await page.evaluate(() => ({ kinds: [...new Set(window.rows)].map((s) => JSON.parse(s)), runs: [...new Set(window.runs)].sort() }))
    }

    //restart, 清除紀錄, 其後只記新的改變
    let restart = () => page.evaluate(() => {
        window.rows = window.rows.slice(-1)
        window.runs = []
    })

    let change = async (o) => {
        await restart()
        await page.evaluate((c) => {
            for (let k of Object.keys(c)) {
                window.vm[k] = k === 'props' ? { ...window.vm.props, ...c[k] } : c[k]
            }
        }, o)
        return await quiet()
    }

    let items = [{ id: 1, text: 'one' }, { id: 2, text: 'second' }, { id: 3, text: 'third item' }]

    //cases, next為其後之改變; props為其過場之屬性; isPlaced判斷版面是否為已定位者(非未量得尺寸之起點); moves為其後之改變是否使版面有途中之幀
    let cases = [
        { name: 'WListHorizontal', what: '底線', props: { items, itemActive: items[1] }, next: { itemActive: items[2] }, runs: ['left', 'padding-left'], isPlaced: (k) => k[0] > 20 && k[1] > 20, moves: true },
        { name: 'WPanelAvatar', what: '內容區', props: { headerText: 'header' }, next: { avatarIconSize: 100 }, runs: ['min-height', 'min-width', 'padding-top'], isPlaced: (k) => k[0] > 20 && k[1] > k[0] && k[2] > 80, moves: true },
        { name: 'WPanelBulge', what: '內容區', props: { headerText: 'header' }, next: { headerText: 'header '.repeat(40) }, runs: ['height', 'margin-top'], isPlaced: (k) => k[0] > 5 && k[1] > k[0], moves: true },
    ]

    for (let c of cases) {

        it(`${c.name}掛載: 第一個可見幀起${c.what}即在其位置, 沒有過場`, async function() {
            //修前: 紅(自未量得尺寸之位置過場0.3秒)
            await page.evaluate((c) => window.mountCase(c), { name: c.name, props: c.props })
            let r = await quiet()
            assert.equal(r.kinds.length, 1, JSON.stringify(r.kinds))
            assert.ok(c.isPlaced(r.kinds[0]), JSON.stringify(r.kinds))
            assert.deepEqual(r.runs, [])
        })

        it(`${c.name}隱藏中掛載, 其後才顯示: ${c.what}直接到位, 沒有途中之幀`, async function() {
            //修前: 紅(顯示後自未量得尺寸之位置過場)
            await page.evaluate((c) => window.mountCase(c), { name: c.name, props: c.props, hidden: true })
            await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 200)))
            assert.equal(await page.evaluate(() => window.rows.length), 0)
            let r = await change({ hidden: false })
            //尺寸於顯示後才量得, 其前之幀為未定位者, 故相異版面至多2種
            assert.ok(r.kinds.length <= 2, JSON.stringify(r.kinds))
            assert.ok(c.isPlaced(r.kinds[r.kinds.length - 1]), JSON.stringify(r.kinds))
            assert.deepEqual(r.runs, [])
        })

        it(`${c.name}掛載後之改變: ${c.what}照常過場`, async function() {
            //修前: 綠, 守門
            await page.evaluate((c) => window.mountCase(c), { name: c.name, props: c.props })
            await quiet()
            let r = await change({ props: c.next })
            assert.deepEqual(r.runs, c.runs)
            assert.ok(r.kinds.length > 2, JSON.stringify(r.kinds))
        })

    }

    it('掛載時之位置: 底線與作用項目等寬對齊並依設定之粗細與顏色, 內容區依頭像與標題之尺寸及各間距', async function() {
        //修前: 綠, 守門
        let near = (a, b, msg) => assert.ok(Math.abs(a - b) <= 0.6, `${msg}: ${a}, ${b}`)
        let box = (fn) => page.evaluate(fn)

        await page.evaluate((c) => window.mountCase(c), { name: 'WListHorizontal', props: { items, itemActive: items[1], space: 10, borderBottomSize: 3, borderBottomColor: 'rgb(1, 2, 3)' } })
        let k = (await quiet()).kinds.at(-1)
        let r = await box(() => {
            let el = window.comp().$el
            let item = window.comp().$refs.wli[1].firstElementChild.getBoundingClientRect()
            let line = getComputedStyle(el.querySelector('[style*="border-bottom"][style*="left"]'))
            return { left: item.left - el.getBoundingClientRect().left, width: item.width, line: [line.borderBottomWidth, line.borderBottomStyle, line.borderBottomColor] }
        })
        near(k[0], r.left, '底線左緣')
        near(k[1], r.width, '底線寬')
        assert.deepEqual(r.line, ['3px', 'solid', 'rgb(1, 2, 3)'])

        //頭像: 圖標30, 內距10, 框線2, 故為54x54; 內容區上緣在頭像中線之上shiftVFromAvaterCenter; 標題左側留「外距、頭像寬、水平間距」; 內容在「頭像下緣、外距、垂直間距、分隔線」之下
        await page.evaluate((c) => window.mountCase(c), { name: 'WPanelAvatar', props: { headerText: 'h', avatarIconSize: 30, avatarInnerPadding: 10, avatarBorderWidth: 2, avatarOuterPadding: 11, shiftVFromAvaterCenter: 9, spaceHBetweenAvatarAndHeader: 7, spaceVBetweenHeaderAndContent: 5, sepLineWidth: 1, headerPadding: 0 } })
        k = (await quiet()).kinds.at(-1)
        assert.deepEqual(k.slice(0, 3), [54 / 2 - 9, 54 + 11 + 5 + 1, 11 + 54 + 7])

        //內容區上緣在標題區半高處, 內容在標題區之下(內容區邊寬8)
        await page.evaluate((c) => window.mountCase(c), { name: 'WPanelBulge', props: { headerText: 'header', contentPadding: 8 } })
        k = (await quiet()).kinds.at(-1)
        let h = await box(() => window.comp().$el.children[0].firstElementChild.getBoundingClientRect().height)
        near(k[0], h / 2, '內容區上緣')
        near(k[1], h + 8, '內容上緣')
    })

    it('WListHorizontal掛載時無項目, 其後才給: 底線直接到位; 掛載時無作用項目, 其後才給: 照常過場', async function() {
        //修前: 前者紅(自左緣過場), 後者綠
        await page.evaluate((c) => window.mountCase(c), { name: 'WListHorizontal', props: { items: [], itemActive: items[1] } })
        await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 200)))
        let r = await change({ props: { items } })
        assert.deepEqual(r.runs, [])
        assert.ok(r.kinds.every((k) => (k[0] === 0 && k[1] === 0) || cases[0].isPlaced(k)), JSON.stringify(r.kinds))
        assert.ok(cases[0].isPlaced(r.kinds[r.kinds.length - 1]))
        await change({ props: { itemActive: null } })
        r = await change({ props: { itemActive: items[2] } })
        assert.deepEqual(r.runs, ['left', 'padding-left'])
    })

    it('WListHorizontal: requestAnimationFrame不觸發(背景分頁)期間之改變立即到位, 恢復後照常過場', async function() {
        //修前: 紅(一律過場)
        await page.evaluate(() => {
            window.rafOff = true
        })
        await page.evaluate((c) => window.mountCase(c), { name: 'WListHorizontal', props: cases[0].props })
        await quiet()
        let r = await change({ props: { itemActive: items[2] } })
        assert.deepEqual(r.runs, [])
        assert.equal(r.kinds.length, 2, JSON.stringify(r.kinds))
        await page.evaluate(() => window.rafResume())
        await page.waitForFunction(() => window.comp().noTrans === false)
        r = await change({ props: { itemActive: items[1] } })
        assert.deepEqual(r.runs, ['left', 'padding-left'])
    })

    for (let [name, prop] of [['WPanelAvatar', 'avatarBorderWidth'], ['WPanelBulge', 'headerBorderRadius']]) {

        it(`${name}之${prop}於讀取時拋錯而無法渲染者: 只報該錯誤, 掛載後之量測不另拋錯`, async function() {
            //修前: 綠, 守門
            await page.evaluate((c) => {
                let bad = () => {
                    throw new Error('bad value')
                }
                window.mountCase({ name: c.name, props: { [c.prop]: { valueOf: bad, toString: bad } } })
            }, { name, prop })
            await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 200)))
            let errs = [...logs.warn, ...logs.error, ...logs.pageerror].filter((s) => !s.includes('Invalid prop'))
            assert.ok(errs.length > 0)
            assert.deepEqual(errs.filter((s) => !s.includes('bad value')), [])
            logs = null //已逐一核對, 不再於afterEach斷言
        })

    }

    describe('WTree: 依defaultDisplayLevel收合', function() {

        let data = [
            { id: '1', text: 'n1', children: [{ id: '2', text: 'n2', children: [{ id: '3', text: 'n3' }] }, { id: '6', text: 'n6', children: [{ id: '7', text: 'n7' }] }] },
            { id: '4', text: 'n4', children: [{ id: '5', text: 'n5' }] },
        ]

        //angles, 各幀出現過之圖標角度
        let angles = (r) => [...new Set(r.kinds.flatMap((k) => k[1]))].sort((a, b) => a - b)

        let mountTree = async () => {
            await page.evaluate((c) => window.mountCase(c), { name: 'WTree', props: { data, defaultDisplayLevel: 1 } })
            await page.waitForFunction(() => window.arrows().length > 0 && !window.comp().$el.innerText.includes('n3'))
            return await quiet()
        }

        it('第一次顯示: 收合之節點其圖標直接朝右, 不轉動', async function() {
            //修前: 紅(自朝下轉至朝右)
            let r = await mountTree()
            assert.ok(!r.runs.includes('transform'), r.runs.join())
            assert.deepEqual(angles(r), [0, 90], JSON.stringify(r.kinds))
            let last = r.kinds[r.kinds.length - 1]
            assert.equal(last[0], 'n1 n2 n6 n4 n5')
            //n1、n4展開而朝下(90), n2、n6收合而朝右(0); 其餘0為圖標按鈕內之其他容器
            assert.equal(last[1].filter((v) => v === 90).length, 2)
        })

        it('掛載時無資料, 其後才給: 第一次顯示之圖標亦直接到位', async function() {
            //修前: 紅(自朝下轉至朝右)
            await page.evaluate((c) => window.mountCase(c), { name: 'WTree', props: { data: [], defaultDisplayLevel: 1 } })
            await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 500))) //待空資料設定完成
            await page.evaluate((data) => {
                window.vm.props = { ...window.vm.props, data }
            }, data)
            await page.waitForFunction(() => window.arrows().length > 0 && !window.comp().$el.innerText.includes('n3'))
            let r = await quiet()
            assert.ok(!r.runs.includes('transform'), r.runs.join())
            assert.deepEqual(angles(r), [0, 90], JSON.stringify(r.kinds))
            assert.equal(r.kinds[r.kinds.length - 1][0], 'n1 n2 n6 n4 n5')
        })

        it('掛載時只有單一節點, 其後換成多層: 屬更換資料, 圖標照常轉動', async function() {
            //修前: 綠, 守門
            await page.evaluate((c) => window.mountCase(c), { name: 'WTree', props: { data: [{ id: '9', text: 'n9' }], defaultDisplayLevel: 1 } })
            await page.waitForFunction(() => window.comp().$el.innerText.includes('n9'))
            await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 500))) //待第一份資料設定完成
            await restart()
            await page.evaluate((data) => {
                window.vm.props = { ...window.vm.props, data }
            }, data)
            await page.waitForFunction(() => window.arrows().length > 0 && !window.comp().$el.innerText.includes('n3'))
            let r = await quiet()
            assert.ok(r.runs.includes('transform'), r.runs.join())
            assert.equal(r.kinds[r.kinds.length - 1][0], 'n1 n2 n6 n4 n5')
        })

        it('其後以真滑鼠展開與收合:圖標照常轉動, 且沿用同一按鈕', async function() {
            //修前: 綠, 守門
            await mountTree()
            let btn = await page.locator('.WTreeIconToggleBtn:visible').nth(1).elementHandle()
            for (let has of [true, false]) {
                await restart()
                await btn.click()
                await page.waitForFunction((has) => window.comp().$el.innerText.includes('n3') === has, has)
                let r = await quiet()
                assert.ok(r.runs.includes('transform'), r.runs.join()) //滑鼠移入另有文字顏色之過場
                assert.ok(await btn.evaluate((e) => window.arrows()[1] === e)) //只看所點者: 收合後不顯示之列可能移除, 按鈕總數不定
            }
        })

        it('其後更換資料: 節點照樣依層數收合, 沿用既有之圖標按鈕', async function() {
            //修前: 綠, 守門
            await mountTree()
            await page.evaluate(() => window.markArrows())
            let dataNew = JSON.parse(JSON.stringify(data))
            dataNew[1].text = 'n4new'
            await change({ props: { data: dataNew } })
            await page.waitForFunction(() => window.comp().$el.innerText.includes('n4new') && !window.comp().$el.innerText.includes('n3'))
            let r = await quiet()
            assert.equal(r.kinds[r.kinds.length - 1][0], 'n1 n2 n6 n4new n5')
            assert.ok(await page.evaluate(() => window.sameArrows()) > 0)
        })

    })

})
