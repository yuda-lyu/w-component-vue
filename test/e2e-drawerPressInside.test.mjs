import assert from 'assert'
import path from 'path'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-drawerPressInside: WDrawer浮動時, 按下起於抽屜內而於遮罩上放開(拖曳選字、輸入區內選字、自行處理拖曳之子元件)不視為點外側之真瀏覽器測試(Gitea #357; 規則帳本十三)
//  成因: 抽屜位於監聽click之偵測層內, 按下與放開之目標不同時click之目標為兩者之共同祖先(偵測層本身), ckToggle以divDrawer.contains(ev.target)判為點在外側而關閉
//  修正: 偵測層於捕獲階段以pointerdown記錄按下之處是否於抽屜內, 起於抽屜內者其後之一次click不關閉; 起於遮罩者照舊(點遮罩關閉、自遮罩拖入抽屜放開不關閉)
//  測試頁沿用test/tools/e2e-entry-drawerOverlap.mjs(cfg.rich: 抽屜內為可選取之文字、輸入區與攔截事件傳遞之區塊), 以真src打包; 以根節點state屬性為同步點, 放開之後另設否定斷言用之觀察窗
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(修前副本、變異副本), 預設工作區之src, 不改動工作區


let NAME = 'e2e-drawerPressInside'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null
//等終態出現之上限(ms), 只影響失敗多久才報
let WAIT_MS = Number(process.env.W_WAIT_MS) > 0 ? Number(process.env.W_WAIT_MS) : 15000
//否定斷言之觀察窗(ms): 放開之後須長於關閉過場(300ms級)與落定之等待, 其間不得出現hiding
let OBSERVE_MS = 900
//遮罩上之點(視窗1000寬): 抽屜自左側滑出(寬200)者取右側, 自右側滑出者取左側
let MASK = [900, 300]
let MASK_FROM_RIGHT = [100, 300]
//WDrawer之外(視窗700高, WDrawer所在之#host高600)
let OUTSIDE = [500, 660]


describe(NAME, function() {
    this.timeout(180000)

    let bundle = ''
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-drawerOverlap.mjs', { srcDir: SRC })
    })
    after(function() {
        removeBundle(NAME)
    })

    let browser = null
    beforeEach(async function() {
        this.timeout(600000) //首次啟動時可能下載瀏覽器
        browser = await launchBrowser()
    })
    afterEach(async function() {
        if (browser) {
            await browser.close()
        }
        browser = null
    })

    //checkLogs, 頁面不得有未捕捉例外、console錯誤與警告
    let curLogs = null
    let checkLogs = () => {
        assert.deepStrictEqual(curLogs.pageerror, [])
        assert.deepStrictEqual(curLogs.error, [])
        assert.deepStrictEqual(curLogs.warn, [])
    }

    //openDrawer, 開頁並掛載已開啟之浮動抽屜(內容為cfg.rich), 等落定為opened; 另以window之捕獲階段記錄頁面收到之click(window.clicks, 各為是否落在抽屜內)
    let openDrawer = async (cfg = {}, opt = {}) => {
        let { page, logs } = await openPage(browser, bundle, { viewport: { width: 1000, height: 700 }, ...opt })
        curLogs = logs
        await page.evaluate(() => window.startRec())
        await page.evaluate((c) => window.mountCase(c), { initValue: true, afloat: true, rich: true, ...cfg })
        await page.waitForFunction(() => window.getRec()[window.getRec().length - 1] === 'opened', null, { timeout: WAIT_MS, polling: 'raf' })
        await page.evaluate(() => {
            window.clicks = []
            window.addEventListener('click', (ev) => {
                window.clicks.push(!!ev.target.closest && !!ev.target.closest('#drawerProbe'))
            }, true)
        })
        return page
    }

    //drag, 以真滑鼠自from按下、分段移至to放開
    let drag = async (page, from, to) => {
        await page.mouse.move(from[0], from[1])
        await page.mouse.down()
        await page.mouse.move(to[0], to[1], { steps: 12 })
        await page.mouse.up()
    }

    //touchDrag, 以CDP送出觸控: 自from按下、分段移至to、放開(to與from相同即為輕點); 移動後停住再放開, 避免形成慣性捲動(其後第一次輕點僅用於停止捲動, 瀏覽器不發出click)
    let touchDrag = async (page, from, to) => {
        let cdp = await page.context().newCDPSession(page)
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from[0], y: from[1] }] })
        if (from[0] !== to[0] || from[1] !== to[1]) {
            for (let i = 1; i <= 12; i++) {
                let x = from[0] + (to[0] - from[0]) * i / 12
                let y = from[1] + (to[1] - from[1]) * i / 12
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] })
            }
            await page.waitForTimeout(300)
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: to[0], y: to[1] }] })
        }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
        await cdp.detach()
    }

    //leftOf, 元素內左側之點(文字起點附近)
    let leftOf = async (page, sel) => {
        let b = await page.locator(sel).boundingBox()
        return [b.x + 4, b.y + b.height / 2]
    }

    //scriptClick, 對遮罩上之點發出不經pointerdown之click(程式觸發); 須帶座標(HTMLElement.click()之座標為0,0, 落在自左側滑出之抽屜內, 不能代表點遮罩)
    let scriptClick = async (page, pt) => {
        await page.evaluate(([x, y]) => {
            document.elementFromPoint(x, y).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y }))
        }, pt)
    }

    //probe, 使用者可觀察之畫面事實: 根節點state、state序列、抽屜是否在可視範圍、父層v-model值、WDrawer發出之input值、頁面收到之click、已選取之文字長度(頁面與輸入區)
    let probe = async (page) => {
        return await page.evaluate(() => {
            let dr = document.querySelector('#drawerProbe').getBoundingClientRect()
            let ta = document.querySelector('#drawerTa')
            return {
                state: document.querySelector('#host [state]').getAttribute('state'),
                seq: window.getRec(),
                drawerWidth: dr.width,
                drawerInView: dr.width > 0 && dr.right > 0 && dr.left < window.innerWidth,
                drawerValue: window.vm.drawer,
                inputs: window.inputs.slice(),
                clicks: window.clicks.slice(),
                selText: String(window.getSelection()).length,
                selTa: ta ? ta.selectionEnd - ta.selectionStart : 0,
            }
        })
    }

    //assertStillOpen, 放開後觀察窗內未關閉: state序列止於opened(無hiding)、抽屜在可視範圍、未發input
    let assertStillOpen = (r, what) => {
        assert.deepStrictEqual(r.seq, ['hidden', 'opening', 'opened'], `${what}: state序列=${JSON.stringify(r.seq)}, input=${JSON.stringify(r.inputs)}`)
        assert.strictEqual(r.state, 'opened')
        assert.strictEqual(r.drawerValue, true)
        assert.strictEqual(r.drawerInView, true, '抽屜仍在可視範圍')
        assert.deepStrictEqual(r.inputs, [], '未發input')
    }

    //waitClosed, 等落定為hidden並經觀察窗, 驗只關閉一次且只發一次input(false)
    let assertClosedOnce = async (page, what) => {
        await page.waitForFunction(() => window.getRec()[window.getRec().length - 1] === 'hidden', null, { timeout: WAIT_MS, polling: 'raf' })
        await page.waitForTimeout(OBSERVE_MS)
        let r = await probe(page)
        assert.deepStrictEqual(r.seq, ['hidden', 'opening', 'opened', 'hiding', 'hidden'], `${what}: state序列=${JSON.stringify(r.seq)}`)
        assert.strictEqual(r.drawerValue, false)
        assert.strictEqual(r.drawerInView, false)
        assert.deepStrictEqual(r.inputs, [false], `${what}: 只發一次input(false)`)
    }

    describe('按下起於抽屜內、於遮罩上放開: 不關閉', function() {

        it('拖曳選取抽屜內之文字至遮罩上放開: 抽屜不關閉, 文字已選取', async function() {
            let page = await openDrawer()
            await drag(page, await leftOf(page, '#drawerText'), MASK)
            await page.waitForTimeout(OBSERVE_MS)
            let r = await probe(page)
            assert.deepStrictEqual(r.clicks, [false], '頁面確實收到目標不在抽屜內之click(本案之成因)')
            assertStillOpen(r, '文字')
            assert.ok(r.selText > 0, `應已選取文字(拖曳確實為選字), 選取長度=${r.selText}`)
            checkLogs()
        })

        it('有拖曳寬度bar(dragDrawerWidth)時, 拖曳選取文字至遮罩上放開: 抽屜不關閉', async function() {
            let page = await openDrawer({ dragDrawerWidth: true })
            await drag(page, await leftOf(page, '#drawerText'), MASK)
            await page.waitForTimeout(OBSERVE_MS)
            let r = await probe(page)
            assertStillOpen(r, '文字(dragDrawerWidth)')
            assert.ok(r.selText > 0, `選取長度=${r.selText}`)
            checkLogs()
        })

        it('於輸入區(textarea)內按下、拖曳選字至遮罩上放開: 抽屜不關閉, 輸入區內已選取', async function() {
            let page = await openDrawer()
            await drag(page, await leftOf(page, '#drawerTa'), MASK)
            await page.waitForTimeout(OBSERVE_MS)
            let r = await probe(page)
            assert.ok(r.selTa > 0, `輸入區應已選取, 選取長度=${r.selTa}, state序列=${JSON.stringify(r.seq)}`)
            assertStillOpen(r, '輸入區')
            checkLogs()
        })

        it('於攔截pointerdown、mousedown傳遞之子元素上按下、拖曳至遮罩上放開: 抽屜不關閉(按下之處於捕獲階段記錄)', async function() {
            let page = await openDrawer()
            await drag(page, await leftOf(page, '#drawerStop'), MASK)
            await page.waitForTimeout(OBSERVE_MS)
            assertStillOpen(await probe(page), '攔截事件傳遞之子元素')
            checkLogs()
        })

        it('於抽屜內容中超出抽屜範圍之子元素(絕對定位, 如下拉清單)上按下、遮罩上放開: 抽屜不關閉(以DOM包含判定)', async function() {
            let page = await openDrawer()
            let b = await page.locator('#drawerOverflow').boundingBox()
            assert.ok(b.x > 200, `子元素位於抽屜範圍外, x=${b.x}`)
            await drag(page, [b.x + 10, b.y + 10], MASK)
            await page.waitForTimeout(OBSERVE_MS)
            assertStillOpen(await probe(page), '超出抽屜之子元素')
            checkLogs()
        })

        it('按下之事件目標不在抽屜DOM內而座標落於抽屜範圍者亦視為於抽屜內(判定同click: 先DOM包含, 再以座標)', async function() {
            let page = await openDrawer()
            //以派發之指標事件構成此情形: 目標為遮罩、座標在抽屜範圍內; 其後之click座標在遮罩上
            await page.evaluate(([x, y]) => {
                let mask = document.elementFromPoint(x, y)
                mask.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: 100, clientY: 300 }))
                mask.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y }))
            }, MASK)
            await page.waitForTimeout(OBSERVE_MS)
            assertStillOpen(await probe(page), '座標落於抽屜內之按下')
            checkLogs()
        })

        it('於抽屜內按下、遮罩上放開(不關閉)之後, 再點遮罩: 關閉且只發一次input(false)', async function() {
            let page = await openDrawer()
            await drag(page, await leftOf(page, '#drawerText'), MASK)
            await page.waitForTimeout(OBSERVE_MS)
            assertStillOpen(await probe(page), '拖曳後')
            await page.mouse.click(MASK[0], MASK[1])
            await assertClosedOnce(page, '拖曳後點遮罩')
            checkLogs()
        })

        it('於抽屜內按下、遮罩上放開(不關閉)之後, 對遮罩發出不經pointerdown之click(程式觸發): 關閉(按下之記錄只用於其後之一次click)', async function() {
            let page = await openDrawer()
            await drag(page, await leftOf(page, '#drawerText'), MASK)
            await page.waitForTimeout(OBSERVE_MS)
            assertStillOpen(await probe(page), '拖曳後')
            await scriptClick(page, MASK)
            await assertClosedOnce(page, '拖曳後之程式click')
            checkLogs()
        })

    })

    describe('自右側滑出(mode=from-right): 判定與方向無關', function() {

        it('拖曳選取抽屜內之文字至左側遮罩上放開: 抽屜不關閉; 其後點遮罩照常關閉', async function() {
            let page = await openDrawer({ mode: 'from-right' })
            let from = await leftOf(page, '#drawerText')
            assert.ok(from[0] > 500, `抽屜位於右側, 按下點x=${from[0]}`)
            await drag(page, from, MASK_FROM_RIGHT)
            await page.waitForTimeout(OBSERVE_MS)
            let r = await probe(page)
            assertStillOpen(r, 'from-right文字')
            assert.ok(r.selText > 0, `選取長度=${r.selText}`)
            await page.mouse.click(MASK_FROM_RIGHT[0], MASK_FROM_RIGHT[1])
            await assertClosedOnce(page, 'from-right拖曳後點遮罩')
            checkLogs()
        })

        it('於左側遮罩上按下、拖曳至抽屜內放開: 不關閉(修前亦須為綠)', async function() {
            let page = await openDrawer({ mode: 'from-right' })
            await drag(page, MASK_FROM_RIGHT, await leftOf(page, '#drawerText'))
            await page.waitForTimeout(OBSERVE_MS)
            assertStillOpen(await probe(page), 'from-right自遮罩拖入抽屜')
            checkLogs()
        })

    })

    describe('放開於WDrawer之外(click不落在偵測層)', function() {

        it('於抽屜內按下、WDrawer之外放開: 不關閉; 其後點遮罩照常關閉(每次按下重設記錄; 修前亦須為綠)', async function() {
            let page = await openDrawer()
            await drag(page, await leftOf(page, '#drawerText'), OUTSIDE)
            await page.waitForTimeout(OBSERVE_MS)
            assertStillOpen(await probe(page), '放開於WDrawer之外')
            await page.mouse.click(MASK[0], MASK[1])
            await assertClosedOnce(page, '其後點遮罩')
            checkLogs()
        })

        it('已知限制(規則帳本13.2): 上述放開之後, 不經pointerdown之click被略過一次, 再一次即關閉', async function() {
            let page = await openDrawer()
            await drag(page, await leftOf(page, '#drawerText'), OUTSIDE)
            await scriptClick(page, MASK)
            await page.waitForTimeout(OBSERVE_MS)
            assertStillOpen(await probe(page), '第1次程式click')
            await scriptClick(page, MASK)
            await assertClosedOnce(page, '第2次程式click')
            checkLogs()
        })

    })

    describe('觸控(指標事件之pointerType為touch)', function() {

        it('於抽屜內按下、拖曳至遮罩上放開: 瀏覽器不發出click, 抽屜不關閉(修前亦須為綠); 其後輕點遮罩照常關閉', async function() {
            let page = await openDrawer({}, { hasTouch: true })
            await touchDrag(page, await leftOf(page, '#drawerText'), MASK)
            await page.waitForTimeout(OBSERVE_MS)
            let r = await probe(page)
            assert.deepStrictEqual(r.clicks, [], '觸控拖曳放開後無click')
            assertStillOpen(r, '觸控拖曳')
            await touchDrag(page, MASK, MASK)
            await assertClosedOnce(page, '輕點遮罩')
            checkLogs()
        })

        it('於抽屜內近邊緣按下、於邊緣外數px放開(輕點之容許位移內): 不關閉', async function() {
            let page = await openDrawer({}, { hasTouch: true })
            await touchDrag(page, [196, 300], [204, 300])
            await page.waitForTimeout(OBSERVE_MS)
            assertStillOpen(await probe(page), '跨邊緣之輕點')
            checkLogs()
        })

    })

    describe('按下起於遮罩者與拖曳寬度照舊(修前亦須為綠)', function() {

        it('點遮罩(於遮罩上按下與放開): 關閉, 只發一次input(false)', async function() {
            let page = await openDrawer()
            await page.mouse.click(MASK[0], MASK[1])
            await assertClosedOnce(page, '點遮罩')
            checkLogs()
        })

        it('於遮罩上按下、拖曳至抽屜內放開: 不關閉(以放開之座標判為抽屜內)', async function() {
            let page = await openDrawer()
            await drag(page, MASK, await leftOf(page, '#drawerText'))
            await page.waitForTimeout(OBSERVE_MS)
            assertStillOpen(await probe(page), '自遮罩拖入抽屜')
            checkLogs()
        })

        it('於抽屜內點擊(按下與放開皆於抽屜內): 不關閉', async function() {
            let page = await openDrawer()
            let p = await leftOf(page, '#drawerText')
            await page.mouse.click(p[0], p[1])
            await page.waitForTimeout(OBSERVE_MS)
            assertStillOpen(await probe(page), '抽屜內點擊')
            checkLogs()
        })

        it('拖曳寬度bar至遮罩上放開: 抽屜加寬且不關閉; 其後點遮罩照常關閉', async function() {
            let page = await openDrawer({ dragDrawerWidth: true })
            let w0 = (await probe(page)).drawerWidth
            let bar = await page.locator('#host div[style*="col-resize"]').boundingBox()
            await drag(page, [bar.x + bar.width / 2, 300], [420, 300])
            await page.waitForTimeout(OBSERVE_MS)
            let r = await probe(page)
            assert.ok(r.drawerWidth > w0 + 100, `抽屜寬度 ${w0} → ${r.drawerWidth}`)
            assertStillOpen(r, '拖曳寬度bar')
            await page.mouse.click(MASK[0], MASK[1])
            await assertClosedOnce(page, '拖曳寬度後點遮罩')
            checkLogs()
        })

    })

})
