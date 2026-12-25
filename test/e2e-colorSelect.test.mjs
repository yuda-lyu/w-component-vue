import path from 'path'
import assert from 'assert/strict'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'
import { shotStable, assertBaseline } from './tools/e2eShots.mjs'
import { VIEW, settle, mount, openPanel, closePanel, clickIcon, clickSwatch, setNumMode, rectOf, clickConfirm, newColor } from './tools/colorSelectPlain.mjs'


//e2e-colorSelect: WColorSelect以真滑鼠與真鍵盤操作, 驗畫面、事件與螢幕取色之各種時序, 並比對標準圖
//  頁面見test/tools/e2e-entry-colorSelect.mjs; 螢幕取色以替身取代, 使取色鈕固定存在且可由測試控制其回傳時機
//  標準圖: test/pics/color-select/; 只於win32比對像素(字型外觀隨平台而異), 其他平台只作語意斷言
//    產製: 環境變數E2E_REGEN=1改為寫檔; E2E_PICS_DIR改寫入或讀取之資料夾; boxed-light由改動前之src(W_SRC_DIR)產製
//    比對: 同尺寸, 任一色版差大於25之像素數不得超過100; 相近之淺色分不出, 故顏色另於unit-colorSelect以計算後樣式斷言


let NAME = 'e2e-colorSelect'
let fdPics = path.resolve(process.env.E2E_PICS_DIR || 'test/pics/color-select')
let regen = process.env.E2E_REGEN === '1'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null


//CLIP, 截圖範圍: 含觸發區與整個彈窗
let CLIP = { x: 0, y: 0, width: 360, height: 600 }


describe(NAME, function() {
    this.timeout(60000)

    let bundle = null
    let browser = null
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-colorSelect.mjs', { srcDir: SRC })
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
        let r = await openPage(browser, bundle, { viewport: VIEW })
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


    //panelBox, 彈窗範圍, 供確認截圖範圍含整個彈窗
    let panelBox = () => page.evaluate(() => {
        let q = window.panelOf(0).getBoundingClientRect()
        return { l: q.left, t: q.top, r: q.right, b: q.bottom }
    })

    //assertPic, 彈窗完整落於截圖範圍後截圖比對
    let assertPic = async (name) => {
        let q = await panelBox()
        assert.ok(q.l >= 0 && q.t >= 0 && q.r <= CLIP.width && q.b <= CLIP.height, `panel out of clip ${JSON.stringify(q)}`)
        await assertBaseline(page, await shotStable(page, CLIP), name, { fdPics, regen })
    }


    describe('畫面', function() {

        let views = [
            { key: 'boxed-light', props: {} },
            { key: 'boxed-dark', props: { theme: 'dark' }, hostStyle: 'height:600px; box-sizing:border-box; background:#141517;' }, //深色底, 觸發區文字方可讀
        ]

        views.forEach(({ key, props, hostStyle }) => {

            it(`${key}: 開啟後為色域、色相、透明度與四列數值`, async function() {
                await mount(page, { list: [{ value: 'rgba(121, 51, 255, 0.53)', ...props }], hostStyle })
                await openPanel(page)
                assert.equal(await page.evaluate(() => Array.from(window.panelOf(0).querySelectorAll('input')).filter((e) => e.offsetWidth > 0).length), 4)
                await assertPic(`color-select-${key}-1-hsva`)
            })

            it(`${key}: 切至色票並點一色, 待選色改為該色而透明度不變`, async function() {
                await mount(page, { list: [{ value: 'rgba(121, 51, 255, 0.53)', ...props }], hostStyle })
                await openPanel(page)
                await clickIcon(page, 1)
                await clickSwatch(page, 30)
                assert.deepEqual(await page.evaluate(() => window.colorsOf(0).panelBlocks), ['rgba(121, 51, 255, 0.53)', 'rgba(102, 153, 255, 0.53)'])
                assert.deepEqual(await page.evaluate(() => window.log), [{ k: 0, name: 'update:type', v: 'LUMP' }])
                await assertPic(`color-select-${key}-2-lump`)
            })

            it(`${key}: 數值區切至HSVA, 四列為色相、飽和度、明度與透明度, 三位小數之文字未被裁切`, async function() {
                await mount(page, { list: [{ value: 'rgba(245, 25, 225, 0.533)', ...props }], hostStyle })
                await openPanel(page)
                await setNumMode(page, 'HSVA')
                let rs = await page.evaluate(() => Array.from(window.panelOf(0).querySelectorAll('input')).filter((e) => e.offsetWidth > 0).map((e) => ({ v: e.value, cut: e.scrollWidth > e.clientWidth })))
                assert.deepEqual(rs, [{ v: '305', cut: false }, { v: '0.898', cut: false }, { v: '0.961', cut: false }, { v: '0.533', cut: false }])
                await assertPic(`color-select-${key}-3-hsva-mode`)
            })

        })

    })


    describe('拖曳途中另有手指觸碰', function() {

        //PRESSES, [拖曳所用者, 手指之結束方式]; 事件皆由瀏覽器產生(CDP), 觸控筆同滑鼠之送法
        let PRESSES = [
            ['mouse', 'touchEnd'],
            ['pen', 'touchCancel'],
        ]

        for (let [pointerType, end] of PRESSES) {

            it(`以${pointerType}拖色域途中, 手指於空白處按下並${end === 'touchEnd' ? '放開' : '被系統取消'}: 其後之拖曳仍有效, 待選色與選擇區一致`, async function() {
                await ctx.close()
                let r = await openPage(browser, bundle, { viewport: VIEW, hasTouch: true })
                ctx = r.ctx
                page = r.page
                logs = r.logs
                await mount(page, { list: [{ value: '#F519E1' }] })
                await openPanel(page)
                let q = await rectOf(page, '[style*="touch-action: none"]')
                let cdp = await ctx.newCDPSession(page)
                let pick = async (type, fx, fy, buttons) => {
                    await cdp.send('Input.dispatchMouseEvent', { type, x: q.x + fx * (q.w - 1), y: q.y + fy * (q.h - 1), button: 'left', buttons, clickCount: type === 'mouseMoved' ? 0 : 1, pointerType })
                    await settle(page)
                }
                let touch = async (type, ...touchPoints) => {
                    await cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
                    await settle(page)
                }
                let check = async () => {
                    let area = await page.evaluate(() => window.areaOf(0))
                    assert.deepEqual([area.at[0], area.color, await newColor(page)], [[0.9, 0.1], 'rgba(229, 22, 212, 1)', 'rgb(229, 22, 212)'])
                }
                await pick('mousePressed', 0.5, 0.5, 1)
                await pick('mouseMoved', 0.6, 0.4, 1)
                await touch('touchStart', { id: 1, x: q.x + 0.5 * q.w, y: q.y + q.h + 4 })
                await touch(end)
                await pick('mouseMoved', 0.7, 0.3, 1)
                await pick('mouseMoved', 0.9, 0.1, 1)
                await check()
                if (end === 'touchCancel') {
                    //放開後確認送出; 手指放開者瀏覽器會補發滑鼠事件, 使彈窗於放開拖曳時收合(WPopup之點外側判定, 非本案所驗), 故不驗其後
                    await pick('mouseReleased', 0.9, 0.1, 0)
                    await check()
                    await clickConfirm(page)
                    assert.deepEqual(await page.evaluate(() => window.log), [{ k: 0, name: 'input', v: 'rgba(229, 22, 212, 1)' }])
                }
            })

        }

    })


    describe('螢幕取色', function() {

        let V = 'rgba(121, 51, 255, 0.53)'
        let msgs = null
        beforeEach(async function() {
            msgs = []
            page.on('console', (m) => {
                //略過Vue開發版載入後固定印出之兩則提示
                if (!/^(Download the Vue Devtools|You are running Vue in development mode)/.test(m.text())) {
                    msgs.push(m.text())
                }
            })
            await mount(page, { list: [{ value: V }] })
            await openPanel(page)
        })

        //look, 是否顯示載入圖示, 以及各次啟動是否帶signal與是否已中止
        let look = () => page.evaluate(() => ({
            loading: window.panelOf(0).querySelectorAll('.icon-spinner').length,
            eyes: window.eyeState().map((e) => `${e.hasSignal ? 'signal' : 'none'}/${e.aborted ? 'aborted' : 'active'}`),
        }))

        //finish, 使第i次啟動以成功或拒絕結束, 並等其後續回呼執行完
        let finish = async (i, kind, v) => {
            await page.evaluate(async ([n, t, c]) => {
                if (t === 'resolve') {
                    window.eyes[n].resolve(c)
                }
                else {
                    window.eyes[n].reject(new Error(c))
                }
                await new Promise((resolve) => setTimeout(resolve, 0))
            }, [i, kind, v])
            await settle(page)
        }

        it('成功: 取色中顯示載入圖示, 取得後待選色為該色而不對外發出, 確認後發出該色', async function() {
            await clickIcon(page, 2)
            assert.deepEqual(await look(), { loading: 1, eyes: ['signal/active'] })
            await finish(0, 'resolve', { sRGBHex: '#1565c0' })
            assert.deepEqual(await look(), { loading: 0, eyes: ['signal/active'] })
            assert.equal(await newColor(page), 'rgb(21, 101, 192)')
            assert.deepEqual(await page.evaluate(() => window.log), [])
            await clickConfirm(page)
            assert.deepEqual(await page.evaluate(() => window.log), [{ k: 0, name: 'input', v: '#1565c0' }])
            assert.deepEqual(msgs, [])
        })

        it('拒絕: 顏色不變, 載入圖示恢復, 可再次啟動', async function() {
            await clickIcon(page, 2)
            await finish(0, 'reject', 'canceled')
            assert.deepEqual(await look(), { loading: 0, eyes: ['signal/active'] })
            assert.equal(await newColor(page), V)
            assert.equal(msgs.length, 1)
            await clickIcon(page, 2)
            assert.deepEqual(await look(), { loading: 1, eyes: ['signal/active', 'signal/active'] })
            await finish(1, 'resolve', { sRGBHex: '#1565c0' })
            assert.equal(await newColor(page), 'rgb(21, 101, 192)')
        })

        it('取色中再按: 不重複啟動', async function() {
            await clickIcon(page, 2)
            await clickIcon(page, 2)
            await clickIcon(page, 2)
            assert.deepEqual(await look(), { loading: 1, eyes: ['signal/active'] })
        })

        for (let kind of ['resolve', 'reject']) {

            it(`取色中關閉彈窗: 立即中止; 其後才${kind === 'resolve' ? '成功' : '拒絕'}者不改顏色, 不輸出訊息`, async function() {
                await clickIcon(page, 2)
                await closePanel(page)
                assert.deepEqual((await look()).eyes, ['signal/aborted'])
                await finish(0, kind, kind === 'resolve' ? { sRGBHex: '#1565c0' } : 'late')
                await openPanel(page)
                assert.deepEqual(await look(), { loading: 0, eyes: ['signal/aborted'] })
                assert.equal(await newColor(page), V)
                assert.deepEqual(await page.evaluate(() => window.log), [])
                assert.deepEqual(msgs, [])
            })

            it(`取色中關閉、再開啟、再取色: 前一次此時才${kind === 'resolve' ? '成功' : '拒絕'}, 不改載入狀態與顏色, 後一次照常取得`, async function() {
                await clickIcon(page, 2)
                await closePanel(page)
                await openPanel(page)
                assert.deepEqual(await look(), { loading: 0, eyes: ['signal/aborted'] })
                await clickIcon(page, 2)
                assert.deepEqual(await look(), { loading: 1, eyes: ['signal/aborted', 'signal/active'] })
                await finish(0, kind, kind === 'resolve' ? { sRGBHex: '#1565c0' } : 'late')
                assert.deepEqual(await look(), { loading: 1, eyes: ['signal/aborted', 'signal/active'] })
                assert.equal(await newColor(page), V)
                assert.deepEqual(msgs, [])
                await finish(1, 'resolve', { sRGBHex: '#33cc66' })
                assert.deepEqual(await look(), { loading: 0, eyes: ['signal/aborted', 'signal/active'] })
                assert.equal(await newColor(page), 'rgb(51, 204, 102)')
            })

            it(`取色中元件銷毀: 立即中止; 其後才${kind === 'resolve' ? '成功' : '拒絕'}者不輸出訊息`, async function() {
                await clickIcon(page, 2)
                await page.evaluate(async () => {
                    window.vm.alive = false
                    await window.vm.$nextTick()
                })
                assert.deepEqual(await page.evaluate(() => window.eyeState()), [{ hasSignal: true, aborted: true }])
                await finish(0, kind, kind === 'resolve' ? { sRGBHex: '#1565c0' } : 'late')
                assert.deepEqual(msgs, [])
            })

        }

        it('取色已結束後關閉彈窗: 不中止', async function() {
            await clickIcon(page, 2)
            await finish(0, 'resolve', { sRGBHex: '#1565c0' })
            await closePanel(page)
            assert.deepEqual((await look()).eyes, ['signal/active'])
        })

    })

})
