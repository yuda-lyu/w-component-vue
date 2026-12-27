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

                //放開後確認送出; 手指放開者瀏覽器會補發滑鼠事件, 彈窗不得因此於放開拖曳時收合
                await pick('mouseReleased', 0.9, 0.1, 0)
                await check()
                await clickConfirm(page)
                assert.deepEqual(await page.evaluate(() => window.log), [{ k: 0, name: 'input', v: 'rgba(229, 22, 212, 1)' }])
            })

        }

    })


    describe('可視高不足(R-CS-BOXFIT)', function() {

        //原生捲軸佔寬時亦須成立
        let br = null
        before(async function() {
            this.timeout(600000)
            br = await launchBrowser({ showScrollbars: true })
        })
        after(async function() {
            this.timeout(600000)
            if (br) {
                await br.close()
            }
        })

        //FULL, 可視高足夠時之彈窗高(px, 實為528.3, 以四捨五入比對)
        let FULL = 528

        //layout, 彈窗、內容捲動層、確認鈕與最末輸入框之現況
        let layout = () => page.evaluate(() => {
            let ct = window.ctOf(0)
            let btn = Array.from(ct.querySelectorAll('.WButtonChipBtn')).pop()
            let at = (e) => {
                let q = e.getBoundingClientRect()
                return [q.top, q.bottom, q.left, q.right]
            }
            //hit, 元素中心點之最上層元素為其本身或其內容
            let hit = (e) => {
                let q = e.getBoundingClientRect()
                let h = document.elementFromPoint((q.left + q.right) / 2, (q.top + q.bottom) / 2)
                return !!h && e.contains(h)
            }
            //body, 可縱向捲動之內容層
            let body = Array.from(ct.querySelectorAll('div')).find((e) => getComputedStyle(e).overflowY === 'scroll')
            return {
                outer: at(ct),
                btn: at(btn),
                btnHit: hit(btn),
                last: hit(Array.from(ct.querySelectorAll('input')).filter((e) => e.offsetWidth > 0).pop()), //另一分頁內者無尺寸
                ct: [ct.scrollTop, ct.scrollHeight, ct.clientHeight],
                body: body ? [body.scrollTop, body.scrollHeight, body.clientHeight, body.scrollWidth, body.clientWidth] : null,
            }
        })

        let openAt = async (width, height, pad) => {
            await ctx.close()
            let r = await openPage(br, bundle, { viewport: { width, height } })
            ctx = r.ctx
            page = r.page
            logs = r.logs
            await page.evaluate((c) => window.mountCase(c), { list: [{ value: '#F519E1' }], hostStyle: `padding-top:${pad}px;` })
            await settle(page)
            await page.locator('#cs0 .WTooltipTrigger').click()
            await page.waitForFunction(() => window.panelOf(0).getAttribute('state') === 'opened', null, { timeout: 10000 })
            await page.mouse.move(width - 3, 3)
            await settle(page)
        }

        for (let height of [760, 600, 480, 360]) {
            for (let [at, pad] of [['上', 20], ['中', Math.round(height / 2) - 10], ['下', height - 60]]) {

                it(`可視高${height}、觸發區在${at}: 彈窗不超出視窗, 確認鈕恆可見可點, 放不下時其餘內容可捲動`, async function() {
                    await openAt(800, height, pad)
                    let r = await layout()
                    assert.ok(r.outer[0] >= 0 && r.outer[1] <= height, `out of viewport ${JSON.stringify(r)}`)
                    assert.equal(r.btnHit, true, `confirm ${JSON.stringify(r)}`)
                    assert.ok(r.btn[0] >= r.outer[0] && r.btn[1] <= r.outer[1], `confirm out of panel ${JSON.stringify(r)}`)
                    assert.equal(r.ct[1], r.ct[2], `container scrolls ${JSON.stringify(r)}`)
                    let full = Math.round(r.outer[1] - r.outer[0]) === FULL
                    assert.equal(r.body === null, full, JSON.stringify(r))

                    //滾輪於內容上: 可捲至最末輸入框, 確認鈕不動; 無水平捲動
                    if (!full) {
                        assert.ok(r.body[1] > r.body[2] && r.body[3] === r.body[4], JSON.stringify(r))
                        await page.mouse.move((r.outer[2] + r.outer[3]) / 2, (r.outer[0] + r.btn[0]) / 2)
                        await page.mouse.wheel(0, 900)
                        await settle(page)
                        let t = await layout()
                        assert.equal(t.body[0], t.body[1] - t.body[2], JSON.stringify(t))
                        assert.equal(t.last, true, `last input not reachable ${JSON.stringify(t)}`)
                        assert.deepEqual([t.outer, t.btn, t.btnHit], [r.outer, r.btn, true])
                    }
                    else {
                        assert.equal(r.last, true, JSON.stringify(r))
                    }

                    await clickConfirm(page)
                    assert.deepEqual(await page.evaluate(() => window.log), [{ k: 0, name: 'input', v: '#F519E1' }])
                })

            }
        }

        it('可視高360: 以Tab依序移焦, 停點皆不被確認鈕那一列蓋住', async function() {
            await openAt(800, 360, 20)
            let n = 0
            for (let k = 0; k < 24; k++) {
                await page.keyboard.press('Tab')
                await settle(page)
                let q = await page.evaluate(() => {
                    let e = document.activeElement
                    let ct = window.ctOf(0)
                    if (!ct.contains(e) || e.getBoundingClientRect().height > 60) {
                        return null //不在彈窗內, 或為高於可視區之選擇區
                    }
                    let btn = Array.from(ct.querySelectorAll('.WButtonChipBtn')).pop()
                    if (btn.contains(e) || e.contains(btn)) {
                        return null
                    }
                    return { name: e.tagName, top: e.getBoundingClientRect().top - ct.getBoundingClientRect().top, gap: btn.getBoundingClientRect().top - e.getBoundingClientRect().bottom }
                })
                if (q) {
                    n++
                    assert.ok(q.top >= 0 && q.gap >= 0, JSON.stringify(q))
                }
            }
            assert.ok(n >= 6, `stops ${n}`)
        })

        it('開啟中視窗變高: 恢復為完整高度而不捲動, 變矮再捲動', async function() {
            await openAt(800, 360, 20)
            assert.ok((await layout()).body)
            await page.setViewportSize({ width: 800, height: 760 })
            await page.waitForFunction((h) => Math.round(window.ctOf(0).getBoundingClientRect().height) === h, FULL, { timeout: 5000 })
            await settle(page)
            assert.equal((await layout()).body, null)
            await page.setViewportSize({ width: 800, height: 480 })
            await page.waitForFunction(() => window.ctOf(0).getBoundingClientRect().bottom <= 480, null, { timeout: 5000 })
            await settle(page)
            let r = await layout()
            assert.ok(r.body && r.btnHit, JSON.stringify(r))
        })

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
