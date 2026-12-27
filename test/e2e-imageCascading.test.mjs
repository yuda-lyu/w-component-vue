import http from 'http'
import path from 'path'
import assert from 'assert/strict'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//e2e-imageCascading: WImageCascading之載入與排列(規則帳本二十二: R-IMC-*)
//  圖片由本檔自起之本機伺服器(127.0.0.1)供應, 不連網; 各圖尺寸相異, 由網址決定
//  不以route攔截: 有攔截時瀏覽器停用快取, 自Chromium 161起同一張圖之第二個img會再請求一次, 量到的不是使用者之情形(真伺服器下新舊版皆只請求一次)
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(改動前副本、變異副本)


let NAME = 'e2e-imageCascading'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null
let HOST = '' //伺服器起動後才得知埠, 於before設定, 下列圖片網址同


//u, 圖片網址: 名稱與原始高度(原始寬度一律400)
let u = (name, h) => `${HOST}${name}-${h}.svg`
let A, B, C, D, BAD
let nameOf = (src) => src.split('/').pop()


describe(NAME, function() {
    this.timeout(60000)

    let bundle = null
    let browser = null
    let reqs = [] //依序記錄之請求(圖片名稱)
    let holds = new Map() //扣住之圖片名稱 → 放行函數

    let server = http.createServer(async (req, res) => {
        let name = nameOf(req.url)
        reqs.push(name)
        if (holds.has(name)) {
            await holds.get(name).pm
        }
        let h = Number(name.match(/-(\d+)\.svg$/)?.[1] ?? 0)
        if (h === 0) {
            res.writeHead(404).end()
            return
        }
        res.writeHead(200, { 'content-type': 'image/svg+xml' }).end(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="${h}"><rect width="400" height="${h}" fill="#7a9"/></svg>`)
    })

    before(async function() {
        this.timeout(600000)
        await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
        HOST = `http://127.0.0.1:${server.address().port}/img/`
        A = u('a', 200)
        B = u('b', 120)
        C = u('c', 160)
        D = u('d', 240)
        BAD = u('bad', 0)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-imageCascading.mjs', { srcDir: SRC })
        browser = await launchBrowser()
    })
    after(async function() {
        this.timeout(600000)
        if (browser) {
            await browser.close()
        }
        server.closeAllConnections()
        await new Promise((resolve) => server.close(resolve))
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
        reqs = []
        holds = new Map()
        //取消openPage之攔截(有攔截即停用快取, 見檔首), 對外請求改為記錄網址, 由noErrors斷言為0
        await ctx.unrouteAll()
        ctx.on('request', (req) => {
            if (/^https?:/.test(req.url()) && !req.url().startsWith(HOST)) {
                logs.external.push(req.url())
            }
        })
    })
    afterEach(async function() {
        for (let h of holds.values()) {
            h.release()
        }
        if (ctx) {
            await ctx.close()
            ctx = null
        }
    })

    let hold = (src) => {
        let h = {}
        h.pm = new Promise((resolve) => {
            h.release = resolve
        })
        holds.set(nameOf(src), h)
    }
    let release = (src) => holds.get(nameOf(src)).release()
    let mount = (cfg) => page.evaluate((c) => window.mountCase(c), { width: 415, props: { colNum: 2 }, ...cfg }) //415: 2欄各200, 間距15
    let set = (o) => page.evaluate((o) => Object.assign(window.vm, o), o)
    let cards = () => page.evaluate(() => window.cards())
    //waitNames, 等目前顯示之圖片集合恰為所列者
    let waitNames = (srcs) => page.waitForFunction((names) => JSON.stringify(window.cards().flat().sort()) === names, JSON.stringify(srcs.map(nameOf).sort()), { timeout: 8000 })
    let waitCardWidth = (w) => page.waitForFunction((w) => window.cardWidth() === w, w, { timeout: 8000 })
    let waitReqs = async (n) => {
        let t = Date.now()
        while (reqs.length < n) {
            assert.ok(Date.now() - t < 8000, `請求數應達${n}, 實為${reqs.length}`)
            await page.waitForTimeout(20)
        }
    }
    let noErrors = async () => {
        assert.deepEqual(await page.evaluate(() => window.renderErrors), [])
        assert.deepEqual(logs.pageerror, [])
        assert.deepEqual(logs.external, [])
    }


    describe('images改變(R-IMC-RELOAD)', function() {

        it('首次載入: 逐張請求一次並全部顯示', async function() {
            await mount({ images: [A, B, C] })
            await waitNames([A, B, C])
            assert.deepEqual([...reqs].sort(), [A, B, C].map(nameOf))
            assert.equal(await page.evaluate(() => window.hiddens()), 0)
            await noErrors()
        })

        it('換成另一組: 只顯示新圖, 舊圖不留', async function() {
            await mount({ images: [A, B] })
            await waitNames([A, B])
            await set({ images: [C, D] })
            await waitNames([C, D])
            assert.deepEqual([...reqs].sort(), [A, B, C, D].map(nameOf))
            await noErrors()
        })

        it('張數減少為0再給新圖: 先清空, 再顯示新圖', async function() {
            await mount({ images: [A, B] })
            await waitNames([A, B])
            await set({ images: [] })
            await waitNames([])
            await set({ images: [D] })
            await waitNames([D])
            await noErrors()
        })

        it('就地push與splice: 同樣重新載入', async function() {
            await mount({ images: [A, B] })
            await waitNames([A, B])
            await page.evaluate((s) => window.vm.images.push(s), C)
            await waitNames([A, B, C])
            await page.evaluate((s) => window.vm.images.splice(0, 1, s), D)
            await waitNames([B, C, D])
            await noErrors()
        })

        it('內容相同之新陣列: 不重新請求, 畫面不變', async function() {
            await mount({ images: [A, B, C] })
            await waitNames([A, B, C])
            let before = await cards()
            let n = reqs.length
            await set({ images: [A, B, C] })
            await set({ width: 615 }) //615: 2欄各300, 以卡片寬度得知此次刷新已執行
            await waitCardWidth(300)
            assert.equal(reqs.length, n)
            assert.deepEqual((await cards()).flat().sort(), before.flat().sort())
            await noErrors()
        })

        it('連續更換: 以最後一次為準, 先前者之隱藏容器於更換時即移除, 較晚下載完成亦不採用', async function() {
            hold(A)
            await mount({ images: [A, B] })
            await waitNames([B])
            assert.equal(await page.evaluate(() => window.hiddens()), 1, '前提: A仍在下載')
            await set({ images: [C, D] })
            await waitNames([C, D])
            assert.equal(await page.evaluate(() => window.hiddens()), 0, 'A尚未回應時')
            release(A)
            await page.waitForTimeout(300) //否定斷言之觀察窗: A之回應於放行後數毫秒內即到
            assert.deepEqual((await cards()).flat().sort(), [C, D].map(nameOf))
            assert.equal(await page.evaluate(() => window.hiddens()), 0)
            await noErrors()
        })

        it('連續更換而佇列尚未開始者: 不再請求', async function() {
            hold(A)
            await mount({ images: [A, B], props: { colNum: 2, numParallel: 1 } })
            await waitReqs(1)
            await set({ images: [C] })
            await waitNames([C])
            release(A)
            await page.waitForTimeout(300)
            assert.deepEqual(reqs, [A, C].map(nameOf))
            await noErrors()
        })

    })


    describe('載入失敗與改變寬度(R-IMC-SETTLE)', function() {

        it('其中一張失敗: 其餘照列, 改變寬度不重新請求', async function() {
            await mount({ images: [A, BAD, C] })
            await waitNames([A, C])
            assert.equal(reqs.length, 3)
            for (let [w, cw] of [[615, 300], [515, 250], [415, 200]]) {
                await set({ width: w })
                await waitCardWidth(cw)
            }
            assert.equal(reqs.length, 3)
            assert.deepEqual((await cards()).flat().sort(), [A, C].map(nameOf))
            await noErrors()
        })

        it('全部失敗: 改變寬度不重新請求; 換成有效者即顯示', async function() {
            await mount({ images: [BAD] })
            await waitReqs(1)
            await page.waitForFunction(() => window.hiddens() === 0)
            await set({ width: 615 })
            await page.waitForTimeout(700) //否定斷言之觀察窗: 大於刷新之防抖300ms
            assert.equal(reqs.length, 1)
            await set({ images: [A] })
            await waitNames([A])
            await noErrors()
        })

        it('依原順序排列而其中一張失敗: 其餘依原順序顯示, 無繪製錯誤', async function() {
            hold(A)
            await mount({ images: [A, BAD, C, D], props: { colNum: 1, arrangeWhenFinish: true }, width: 200 })
            await waitNames([C, D])
            release(A)
            await waitNames([A, C, D])
            assert.deepEqual(await cards(), [[A, C, D].map(nameOf)])
            await noErrors()
        })

        it('載入期間改變寬度: 已完成者不重新請求, 全部以新寬度排列', async function() {
            hold(B)
            await mount({ images: [A, B, C, D] })
            await waitNames([A, C, D])
            await set({ width: 815 }) //815: 2欄各400
            await waitCardWidth(400)
            assert.equal(reqs.length, 4)
            release(B)
            await waitNames([A, B, C, D])
            assert.equal(reqs.length, 4)
            //各欄高度以新寬度之圖高計: 每張之累計高度(圖高+間距15+文字區53)須與所記相符
            let r = await page.evaluate(() => {
                let cmp = window.vm.$refs.cmp
                return {
                    locs: [...cmp.imageLocs],
                    cols: cmp.imageCols.map((col) => col.map((img) => [img.w, img.h])),
                }
            })
            assert.deepEqual(r.cols.flat().map((v) => v[0]), [400, 400, 400, 400])
            assert.deepEqual(r.cols.flat().map((v) => v[1]).sort(), [120, 160, 200, 240])
            assert.deepEqual(r.locs, r.cols.map((col) => col.reduce((s, v) => s + v[1] + 15 + 53, 0)))
            await noErrors()
        })

    })


    describe('同時下載數numParallel', function() {

        it('無效值取預設5, 數字與數字字串照用: 首批請求數', async function() {
            let i = 0
            for (let [numParallel, n] of [[5, 5], [2, 2], ['2', 2], [null, 5], ['', 5], ['abc', 5], [NaN, 5], [Infinity, 5], [true, 5]]) {
                i++
                let srcs = Array.from({ length: 8 }, (v, k) => u(`p${i}x${k}`, 40)) //各輪網址不同: 同一頁面已載入之圖不再請求
                reqs = []
                holds = new Map()
                srcs.forEach((s) => hold(s))
                await page.evaluate(([c, v]) => {
                    document.body.innerHTML = ''
                    window.mountCase({ ...c, props: { colNum: 2, numParallel: v } })
                }, [{ images: srcs, width: 415 }, numParallel])
                await waitReqs(n)
                await page.waitForTimeout(150)
                assert.equal(reqs.length, n, String(numParallel))
                await set({ show: false })
                srcs.forEach((s) => release(s))
                await page.waitForFunction(() => window.hiddens() === 0, null, { timeout: 8000 })
            }
        })

    })


    describe('銷毀(R-IMC-DESTROY)', function() {

        it('下載期間銷毀: 移除隱藏容器, 其後之回應不再動作', async function() {
            hold(A)
            await mount({ images: [A, B, C], props: { colNum: 2, numParallel: 1 } })
            await waitReqs(1)
            assert.equal(await page.evaluate(() => window.hiddens()), 1)
            await set({ show: false })
            await page.waitForFunction(() => !document.querySelector('[changeImages]'), null, { timeout: 8000 })
            assert.equal(await page.evaluate(() => window.hiddens()), 0)
            release(A)
            await page.waitForTimeout(300)
            assert.deepEqual(reqs, [A].map(nameOf))
            await noErrors()
        })

        it('第一張剛完成而佇列尚未續行時銷毀: 下一張不再請求', async function() {
            //佇列於前一張完成後隔一個計時器才執行下一張; 卡片一出現即於同一批微任務內銷毀, 早於該計時器
            await page.evaluate(() => {
                window.acted = 0
                let mo = new MutationObserver(() => {
                    if (document.querySelector('.WImageCascadingCard')) {
                        mo.disconnect()
                        window.acted++
                        window.vm.show = false
                    }
                })
                mo.observe(document.body, { childList: true, subtree: true })
            })
            await mount({ images: [A, B, C], props: { colNum: 2, numParallel: 1 } })
            await page.waitForFunction(() => window.acted === 1, null, { timeout: 8000 })
            await page.waitForTimeout(500) //否定斷言之觀察窗
            assert.deepEqual(reqs, [A].map(nameOf))
            assert.equal(await page.evaluate(() => window.hiddens()), 0)
            await noErrors()
        })

        it('換圖後尚未刷新即銷毀: 不請求新圖', async function() {
            await mount({ images: [A] })
            await waitNames([A])
            await page.evaluate(async (s) => {
                window.vm.images = [s]
                await window.vm.$nextTick()
                window.vm.show = false
            }, B)
            await page.waitForTimeout(700) //否定斷言之觀察窗: 大於刷新之防抖300ms
            assert.deepEqual(reqs, [A].map(nameOf))
            assert.equal(await page.evaluate(() => window.hiddens()), 0)
            await noErrors()
        })

    })

})
