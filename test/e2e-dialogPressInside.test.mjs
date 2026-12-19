import assert from 'assert'
import path from 'path'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-dialogPressInside: WDialog內容之子元素攔截按下事件時, 按下起於彈窗內而於遮罩上放開不視為點外側之真瀏覽器測試(Gitea #357同型站點; 規則帳本十三)
//  成因: 遮罩以冒泡階段之mousedown記錄按下之處, 內容之子元素stopPropagation(或對pointerdown呼叫preventDefault而不發出相容mousedown)時記錄不更新,
//        沿用前一次按於遮罩之記錄, 於是放開於遮罩時非強制模式直接隱藏、強制模式播放點外側之提示動畫
//  修正: 改於捕獲階段以pointerdown記錄
//  每案先於遮罩上按下一次(使記錄為「按於外側」)再測; 以根節點state屬性與彈窗本體之style變化為觀察點
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包, 預設工作區之src


let NAME = 'e2e-dialogPressInside'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null
let WAIT_MS = Number(process.env.W_WAIT_MS) > 0 ? Number(process.env.W_WAIT_MS) : 15000
//否定斷言之觀察窗(ms): 須長於隱藏過場與提示動畫(各300ms級以內)
let OBSERVE_MS = 700
//遮罩上之點(視窗1400寬, 大於maxWidth而不轉全螢幕)
let MASK = [50, 400]


describe(NAME, function() {
    this.timeout(180000)

    let bundle = ''
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-dialogPressInside.mjs', { srcDir: SRC })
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

    let curLogs = null
    let checkLogs = () => {
        assert.deepStrictEqual(curLogs.pageerror, [])
        assert.deepStrictEqual(curLogs.error, [])
        assert.deepStrictEqual(curLogs.warn, [])
    }

    let waitState = async (page, state) => {
        await page.waitForFunction((s) => {
            let e = document.querySelector('#host [state]')
            return (e ? e.getAttribute('state') : 'hidden') === s
        }, state, { timeout: WAIT_MS, polling: 'raf' })
    }

    //openDialog, 開頁掛載已開啟之WDialog, 並記錄彈窗本體放大之提示動畫次數(window.shakes)
    let openDialog = async (cfg) => {
        let { page, logs } = await openPage(browser, bundle, { viewport: { width: 1400, height: 800 } })
        curLogs = logs
        await page.evaluate((c) => window.mountCase(c), cfg)
        await waitState(page, 'opened')
        await page.evaluate(() => {
            window.shakes = 0
            new MutationObserver((ms) => {
                for (let m of ms) {
                    if (m.target.classList.contains('WDialogPanel') && /scale\(1\.0[0-9]*[1-9]/.test(m.target.style.transform)) {
                        window.shakes++
                    }
                }
            }).observe(document, { attributes: true, attributeFilter: ['style'], subtree: true })
        })
        return page
    }

    let at = async (page, sel) => {
        let b = await page.locator(sel).boundingBox()
        return [b.x + 4, b.y + b.height / 2]
    }

    //drag, 先清除選取(於既有選取上按下拖曳會啟動原生拖放, 不產生click), 以真滑鼠自from按下、分段移至to放開
    let drag = async (page, from, to) => {
        await page.evaluate(() => window.getSelection().removeAllRanges())
        await page.mouse.move(from[0], from[1])
        await page.mouse.down()
        await page.mouse.move(to[0], to[1], { steps: 10 })
        await page.mouse.up()
    }

    let shown = (page) => page.evaluate(() => window.vm.show)
    let shakes = (page) => page.evaluate(() => window.shakes)

    //primeOutside, 使按下之記錄為「按於遮罩上」: 非強制模式點遮罩關閉後重新開啟; 強制模式點遮罩播放提示動畫
    let primeOutside = async (page, isModal) => {
        await page.mouse.click(MASK[0], MASK[1])
        await page.waitForTimeout(OBSERVE_MS)
        if (isModal) {
            assert.strictEqual(await shown(page), true)
            assert.ok(await shakes(page) > 0, '強制模式點遮罩須有提示動畫(量測本身有效)')
        }
        else {
            assert.strictEqual(await shown(page), false, '非強制模式點遮罩須隱藏')
            await page.evaluate(() => {
                window.vm.show = true
            })
            await waitState(page, 'opened')
        }
        await page.evaluate(() => {
            window.shakes = 0
        })
    }

    for (let [sel, name] of [['#stop', '攔截pointerdown、mousedown傳遞之子元素'], ['#prevent', '對pointerdown呼叫preventDefault之子元素']]) {

        it(`非強制模式: 於${name}上按下、拖曳至遮罩上放開: 彈窗不隱藏`, async function() {
            let page = await openDialog({ isModal: false })
            await primeOutside(page, false)
            await drag(page, await at(page, sel), MASK)
            await page.waitForTimeout(OBSERVE_MS)
            assert.strictEqual(await shown(page), true)
            assert.strictEqual(await page.locator(sel).isVisible(), true)
            checkLogs()
        })

        it(`強制模式: 於${name}上按下、拖曳至遮罩上放開: 不播放點外側之提示動畫`, async function() {
            let page = await openDialog({ isModal: true })
            await primeOutside(page, true)
            await drag(page, await at(page, sel), MASK)
            await page.waitForTimeout(OBSERVE_MS)
            assert.strictEqual(await shakes(page), 0)
            assert.strictEqual(await shown(page), true)
            checkLogs()
        })

    }

    describe('按下起於遮罩者與一般內容照舊(修前亦須為綠)', function() {

        it('非強制模式: 拖曳選取內容文字至遮罩上放開: 彈窗不隱藏; 其後點遮罩照常隱藏', async function() {
            let page = await openDialog({ isModal: false })
            await primeOutside(page, false)
            await drag(page, await at(page, '#plain'), MASK)
            await page.waitForTimeout(OBSERVE_MS)
            assert.strictEqual(await shown(page), true)
            await page.mouse.click(MASK[0], MASK[1])
            await page.waitForFunction(() => window.vm.show === false, null, { timeout: WAIT_MS })
            checkLogs()
        })

        it('非強制模式: 於遮罩上按下、拖曳至彈窗內放開: 彈窗不隱藏', async function() {
            let page = await openDialog({ isModal: false })
            await drag(page, MASK, await at(page, '#plain'))
            await page.waitForTimeout(OBSERVE_MS)
            assert.strictEqual(await shown(page), true)
            checkLogs()
        })

    })

})
