import http from 'http'
import path from 'path'
import assert from 'assert/strict'
import { isDeepStrictEqual } from 'util'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//unit-imageError: 圖片無法載入時之顯示與通知(規則帳本二十七: R-IME-*); WImageLazy與WImageCascading真瀏覽器(headless)掛載, 見test/tools/unit-entry-imageError.mjs
//  圖片由本檔自起之本機伺服器(127.0.0.1)回應, 依名稱開頭: bad為404, late為第1次404而其後成功, text為200但內容不是圖片, 其餘成功; hold(名稱)者扣住回應直到release
//  網址一律帶查詢參數key=secretKey, 供驗證訊息與主控台不含網址
//  WImageLazy之案以假時鐘推進(顯示前延時、重試間隔2秒), 不等真實時間; WImageCascading之案以事件與狀態同步
//  「其後不再有事件」以原生事件確已發生(window.natives)為前提, 不以固定秒數等待
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(改動前副本、變異副本)


let NAME = 'unit-imageError'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null
let SECRET = 'secretKey'
let MS_RETRY = 2000 //重試間隔
let HOST = '' //伺服器起動後才得知埠, 於before設定


let u = (name) => `${HOST}${name}.svg?key=${SECRET}`
let nameOf = (url) => url.split('/').pop().split('.')[0]


describe(NAME, function() {
    this.timeout(60000)

    let bundle = null
    let browser = null
    let reqs = [] //依序記錄之請求(圖片名稱)
    let holds = new Map() //扣住之圖片名稱 → { pm, release }

    let server = http.createServer(async (req, res) => {
        let name = nameOf(req.url)
        reqs.push(name)
        let n = count(name)
        if (holds.has(name)) {
            await holds.get(name).pm
        }
        if (name.startsWith('bad') || (name.startsWith('late') && n === 1)) {
            res.writeHead(404, { 'cache-control': 'no-store' }).end()
            return
        }
        if (name.startsWith('text')) {
            res.writeHead(200, { 'content-type': 'image/png', 'cache-control': 'no-store' }).end('not an image')
            return
        }
        res.writeHead(200, { 'content-type': 'image/svg+xml', 'cache-control': 'no-store' }).end('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="400" height="200" fill="#7a9"/></svg>')
    })
    let count = (name) => reqs.filter((v) => v === name).length

    before(async function() {
        this.timeout(600000)
        await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
        HOST = `http://127.0.0.1:${server.address().port}/img/`
        bundle = await bundleEntry(NAME, 'test/tools/unit-entry-imageError.mjs', { srcDir: SRC })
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
    let open = async (cfg, opt = {}) => {
        let r = await openPage(browser, bundle, opt)
        ctx = r.ctx
        page = r.page
        logs = r.logs
        if (opt.clock) {
            await page.clock.pauseAt(await page.evaluate(() => Date.now()) + 1000)
        }
        await page.evaluate((c) => window.mountCase(c), cfg)
    }
    beforeEach(function() {
        reqs = []
        holds = new Map()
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

    let hold = (name) => {
        let h = {}
        h.pm = new Promise((resolve) => {
            h.release = resolve
        })
        holds.set(name, h)
    }
    let release = (name) => holds.get(name).release()

    let call = (name, ...args) => page.evaluate(([name, args]) => window[name](...args), [name, args])
    let get = (name) => page.evaluate((name) => window[name], name)

    //until, 等條件成立; 逾時者以目前之值失敗
    let until = async (f, exp, msg = '等候逾時') => {
        let t = Date.now()
        while (true) {
            let r = await f()
            if (isDeepStrictEqual(r, exp)) {
                return
            }
            if (Date.now() - t > 8000) {
                assert.fail(`${msg}: 應為${JSON.stringify(exp)}, 實為${JSON.stringify(r)}`)
            }
            await new Promise((resolve) => setTimeout(resolve, 10))
        }
    }

    //outs, 該元件輸出於主控台者
    let outs = async () => await get('outs')

    let noErrors = async () => {
        assert.deepEqual(await get('renderErrors'), [])
        assert.deepEqual(logs.pageerror, [])
        assert.deepEqual(logs.external, [])
    }


    describe('WImageLazy', function() {

        let MSG = (n) => `can not load image after ${n} retries`
        let ST_LOADING = { icon: true, img: null, text: '', size: [200, 100] } //等待重試
        let ST_BLANK = { icon: false, img: null, text: '', size: [200, 100] } //已放棄而未給slot
        let ST_SHOW = { icon: false, img: 'show', text: '', size: [200, 100] }

        let state = () => call('stateLazy')
        let timers = () => call('timers')

        //openLazy, 掛載並推進至顯示前延時結束
        let openLazy = async (props, cfg = {}) => {
            await open({ comp: 'WImageLazy', listen: true, ...cfg, props: { width: 200, height: 100, delay: 300, ...props } }, { clock: true })
            await until(timers, [300], '顯示前延時')
            assert.deepEqual(await state(), ST_LOADING, '顯示前')
            await page.clock.runFor(300)
        }

        //waitFail, 等一次失敗後排定重試
        let waitFail = () => until(timers, [MS_RETRY], '等待重試')
        let retry = async () => {
            await waitFail()
            await page.clock.runFor(MS_RETRY)
        }
        let quiet = async (n) => { //其後不再有請求、計時與事件
            let nr = reqs.length
            await page.clock.runFor(60000)
            assert.deepEqual(await timers(), [])
            assert.equal(reqs.length, nr)
            assert.equal((await get('errors')).length, n)
        }


        describe('一直無法載入(R-IME-LAZY)', function() {

            for (let n of [0, 1, 3]) {
                it(`numRetryMax為${n}, 有監聽: 請求${n + 1}次後送出error恰1次, 移除圖片與載入中圖示, 主控台無輸出`, async function() {
                    let url = u('bad')
                    await openLazy({ url, numRetryMax: n })
                    for (let i = 1; i <= n; i++) {
                        await waitFail()
                        assert.equal(count('bad'), i)
                        assert.deepEqual(await state(), ST_LOADING, '重試期間')
                        assert.deepEqual(await get('errors'), [], '重試期間')
                        await page.clock.runFor(MS_RETRY - 1)
                        assert.deepEqual(await timers(), [MS_RETRY], '未滿間隔者不重試')
                        await page.clock.runFor(1)
                    }
                    await until(state, ST_BLANK)
                    assert.equal(count('bad'), n + 1)
                    assert.deepEqual(await get('errors'), [
                        { n: 2, isError: true, message: MSG(n), info: { url, numRetry: n } },
                    ])
                    await quiet(1)
                    assert.deepEqual(await state(), ST_BLANK)
                    assert.deepEqual(await outs(), [])
                    await noErrors()
                })
            }

            for (let n of [0, 1]) {
                it(`numRetryMax為${n}, 未監聽: 主控台恰1行錯誤訊息, 不含網址`, async function() {
                    await openLazy({ url: u('bad'), numRetryMax: n }, { listen: false })
                    for (let i = 1; i <= n; i++) {
                        await retry()
                    }
                    await until(state, ST_BLANK)
                    await quiet(0)
                    assert.deepEqual(await outs(), [['error', `WImageLazy: ${MSG(n)}`]])
                    await noErrors()
                })
            }

            it('回應成功而內容不是圖片: 同樣視為失敗', async function() {
                let url = u('text')
                await openLazy({ url, numRetryMax: 0 })
                await until(state, ST_BLANK)
                assert.deepEqual((await get('errors')).map((v) => v.info), [{ url, numRetry: 0 }])
                await noErrors()
            })

            it('給slot[error]: 重試期間不顯示, 用盡後顯示, slot props為url', async function() {
                let url = u('bad')
                await openLazy({ url, numRetryMax: 1 }, { slot: true })
                await waitFail()
                assert.deepEqual(await state(), ST_LOADING)
                await page.clock.runFor(MS_RETRY)
                await until(state, { ...ST_BLANK, text: JSON.stringify({ url }) })
                await noErrors()
            })

        })


        describe('改變url(R-IME-RELOAD)', function() {

            it('失敗後換成可載入者: 清除失敗狀態並顯示圖片, 不再有新的error', async function() {
                await openLazy({ url: u('bad'), numRetryMax: 0 }, { slot: true })
                await until(state, { ...ST_BLANK, text: JSON.stringify({ url: u('bad') }) })
                hold('good')
                await call('setProps', { url: u('good') })
                await until(state, { ...ST_LOADING, img: 'hide' }, '下載中為載入中圖示')
                release('good')
                await until(state, ST_SHOW)
                await quiet(1)
                await noErrors()
            })

            it('失敗後換成另一個一直失敗者: 重新計算重試次數, 再送出1次', async function() {
                await openLazy({ url: u('bad1'), numRetryMax: 1 })
                await retry()
                await until(async () => (await get('errors')).length, 1)
                await call('setProps', { url: u('bad2') })
                await retry()
                await until(async () => (await get('errors')).map((v) => v.info), [
                    { url: u('bad1'), numRetry: 1 },
                    { url: u('bad2'), numRetry: 1 },
                ])
                assert.deepEqual(reqs, ['bad1', 'bad1', 'bad2', 'bad2'])
                await quiet(2)
                await noErrors()
            })

            it('等待重試期間換成另一個一直失敗者, 其回應晚於舊網址原定之重試: 新網址仍重試足numRetryMax次', async function() {
                await openLazy({ url: u('bad1'), numRetryMax: 1 })
                await waitFail()
                await page.clock.runFor(1500)
                hold('bad2')
                await call('setProps', { url: u('bad2') })
                await until(() => count('bad2'), 1)
                await call('watchNative')
                await page.clock.runFor(MS_RETRY - 1500) //舊網址原定重試之時刻
                release('bad2')
                await until(() => get('natives'), ['error'])
                assert.deepEqual(await get('errors'), [], '新網址第1次失敗時尚未用盡')
                await retry()
                await until(async () => (await get('errors')).map((v) => v.info), [{ url: u('bad2'), numRetry: 1 }])
                assert.deepEqual(reqs, ['bad1', 'bad2', 'bad2'])
                await quiet(1)
                await noErrors()
            })

            it('等待重試期間換成另一個隨即失敗者: 新網址重試足numRetryMax次', async function() { //守門, 改前亦如此
                await openLazy({ url: u('bad1'), numRetryMax: 1 })
                await waitFail()
                await page.clock.runFor(1500)
                await call('setProps', { url: u('bad2') })
                await until(() => count('bad2'), 1)
                await until(state, ST_LOADING)
                await retry()
                await until(() => reqs, ['bad1', 'bad2', 'bad2'])
                await noErrors()
            })

            for (let name of ['good', '']) {
                it(`等待重試期間換成${name === '' ? '空字串' : '可載入者'}: 舊網址之重試隨即取消`, async function() {
                    await openLazy({ url: u('bad'), numRetryMax: 3 })
                    await waitFail()
                    await call('setProps', { url: name === '' ? '' : u(name) })
                    assert.deepEqual(await timers(), [])
                    await until(state, name === '' ? ST_LOADING : ST_SHOW)
                    await quiet(0)
                    assert.deepEqual(reqs, name === '' ? ['bad'] : ['bad', 'good'])
                    await noErrors()
                })
            }

            it('url為空字串: 初始與失敗後改為空字串, 皆顯示載入中圖示而不請求、不送事件', async function() {
                await openLazy({ url: '', numRetryMax: 0 }, { slot: true })
                await until(state, ST_LOADING)
                await quiet(0)
                await call('setProps', { url: u('bad') })
                await until(async () => (await state()).text !== '', true)
                await call('setProps', { url: '' })
                await until(state, ST_LOADING)
                await quiet(1)
                assert.deepEqual(reqs, ['bad'])
                await noErrors()
            })

        })


        describe('可載入者之行為不變(R-IME-KEEP)', function() {

            it('可載入: 顯示圖片, 無error與主控台輸出; 點擊送出click, 帶出url與圖片元素', async function() {
                await openLazy({ url: u('good'), numRetryMax: 1 }, { slot: true })
                await until(state, ST_SHOW)
                await quiet(0)
                await page.mouse.click(100, 50)
                assert.deepEqual(await get('clicks'), [{ url: u('good'), ele: 'IMG' }])
                assert.deepEqual(await outs(), [])
                await noErrors()
            })

            it('重試後才載入: 顯示圖片, 無error', async function() {
                await openLazy({ url: u('late'), numRetryMax: 1 }, { slot: true })
                await retry()
                await until(state, ST_SHOW)
                assert.deepEqual(reqs, ['late', 'late'])
                await quiet(0)
                await noErrors()
            })

            it('重試後才載入者, 重試期間主控台無輸出', async function() {
                await openLazy({ url: u('late'), numRetryMax: 1 }, { listen: false })
                await retry()
                await until(state, ST_SHOW)
                assert.deepEqual(await outs(), [])
            })

            it('載入成功後換成一直失敗者: 重試次數自0起算', async function() {
                await openLazy({ url: u('late'), numRetryMax: 1 })
                await retry()
                await until(state, ST_SHOW)
                await call('setProps', { url: u('bad') })
                await retry()
                await until(async () => (await get('errors')).map((v) => v.info), [{ url: u('bad'), numRetry: 1 }])
                assert.equal(count('bad'), 2)
                await noErrors()
            })

        })


        describe('移除與於處理函數內操作(R-IME-GONE)', function() {

            for (let act of ['remove', 'destroy']) {

                it(`顯示前之延時內${act}: 清除計時, 不請求`, async function() {
                    await open({ comp: 'WImageLazy', listen: true, props: { width: 200, height: 100, delay: 300, url: u('bad') } }, { clock: true })
                    await until(timers, [300])
                    await call(act)
                    assert.deepEqual(await timers(), [])
                    await quiet(0)
                    assert.deepEqual(reqs, [])
                    await noErrors()
                })

                it(`等待重試期間${act}: 清除計時, 不再請求, 不送事件`, async function() {
                    await openLazy({ url: u('bad'), numRetryMax: 1 })
                    await waitFail()
                    await call(act)
                    assert.deepEqual(await timers(), [])
                    await quiet(0)
                    assert.deepEqual(reqs, ['bad'])
                    await noErrors()
                })

                it(`下載期間${act}, 其後才失敗: 不送事件, 主控台無輸出`, async function() {
                    hold('bad')
                    await openLazy({ url: u('bad'), numRetryMax: 0 }, { listen: false })
                    await until(() => count('bad'), 1)
                    await call('watchNative')
                    await call(act)
                    release('bad')
                    await until(() => get('natives'), ['error'])
                    await quiet(0)
                    assert.deepEqual(await outs(), [])
                    await noErrors()
                })

                it(`於error之處理函數內${act}: 無錯誤`, async function() {
                    await openLazy({ url: u('bad'), numRetryMax: 0 }, { act: { [act]: true } })
                    await until(async () => (await get('errors')).length, 1)
                    await quiet(1)
                    assert.deepEqual(await outs(), [])
                    await noErrors()
                })

            }

            it('於error之處理函數內改為可載入者: 顯示圖片, 無錯誤', async function() {
                await openLazy({ url: u('bad'), numRetryMax: 0 }, { act: { props: { url: u('good') } }, slot: true })
                await until(state, ST_SHOW)
                await quiet(1)
                assert.deepEqual(reqs, ['bad', 'good'])
                assert.deepEqual(await outs(), [])
                await noErrors()
            })

        })

    })


    describe('WImageCascading', function() {

        let MSG = 'can not load image'
        let openCas = (names, cfg = {}) => open({ comp: 'WImageCascading', listen: true, ...cfg, props: { colNum: 2, images: names.map(u), ...cfg.props } }) //415: 2欄各200, 間距15
        let urls = async () => (await get('errors')).map((v) => v.info.url)
        let cards = async () => (await call('cards')).map(nameOf).sort()
        let hiddens = () => call('hiddens')


        describe('載入失敗之通知(R-IME-CASCADING)', function() {

            it('部分失敗, 有監聽: 每張失敗者送出error恰1次, 其餘照列, 改變寬度不再送出, 主控台無輸出', async function() {
                await openCas(['a', 'bad1', 'b', 'text'])
                await until(cards, ['a', 'b'])
                await until(async () => (await urls()).sort(), [u('bad1'), u('text')])
                assert.deepEqual((await get('errors')).map((v) => ({ ...v, info: Object.keys(v.info) })), Array(2).fill({ n: 2, isError: true, message: MSG, info: ['url'] }))
                await page.evaluate(() => {
                    window.vm.width = 615 //615: 2欄各300
                })
                await until(() => call('cardWidth'), 300)
                assert.equal((await urls()).length, 2)
                assert.deepEqual(await cards(), ['a', 'b'])
                assert.deepEqual(await outs(), [])
                await noErrors()
            })

            it('全部失敗且有同一網址者, 有監聽: 逐張各送出1次, 一次只下載1張時依images之順序', async function() {
                await openCas(['bad1', 'bad2', 'bad1'], { props: { numParallel: 1 } })
                await until(urls, ['bad1', 'bad2', 'bad1'].map(u))
                assert.deepEqual(await cards(), [])
                assert.equal(await hiddens(), 0)
                assert.deepEqual(await outs(), [])
                await noErrors()
            })

            it('未監聽而1張失敗: 主控台恰1行錯誤訊息, 不含網址', async function() {
                await openCas(['a', 'bad1'], { listen: false })
                await until(outs, [['error', `WImageCascading: ${MSG}`]])
                await until(cards, ['a'])
                assert.equal((await outs()).length, 1)
                await noErrors()
            })

            it('未監聽而多張失敗: 全部了結後合併為1行並寫明張數, 不含網址', async function() {
                hold('a')
                await openCas(['bad1', 'a', 'bad2', 'bad3'], { listen: false })
                await until(async () => [reqs.length, await hiddens()], [4, 1], '前提: 3張已失敗, a仍在下載')
                assert.deepEqual(await outs(), [])
                release('a')
                await until(outs, [['error', `WImageCascading: ${MSG} (3 images)`]])
                await until(cards, ['a'])
                assert.equal((await outs()).length, 1)
                await noErrors()
            })

            it('未監聽而每次載入各有失敗: 各輸出1行, 張數不累計', async function() {
                await openCas(['bad1', 'bad2'], { listen: false })
                await until(outs, [['error', `WImageCascading: ${MSG} (2 images)`]])
                await call('setProps', { images: [u('bad3')] })
                await until(outs, [['error', `WImageCascading: ${MSG} (2 images)`], ['error', `WImageCascading: ${MSG}`]])
                await noErrors()
            })

            for (let listen of [true, false]) {
                it(`全部可載入, ${listen ? '有' : '未'}監聽: 無error與主控台輸出`, async function() {
                    await openCas(['a', 'b'], { listen })
                    await until(cards, ['a', 'b'])
                    assert.deepEqual(await get('errors'), [])
                    assert.deepEqual(await outs(), [])
                    await noErrors()
                })
            }

        })


        describe('作廢之載入與於處理函數內操作(R-IME-CASCADING)', function() {

            for (let [name, act, exp] of [
                ['換images', () => call('setProps', { images: [u('a')] }), ['a']],
                ['移除元件', () => call('remove'), []],
                ['銷毀元件', () => call('destroy'), []],
            ]) {
                for (let listen of [true, false]) {
                    it(`部分已失敗而另有一張仍在下載時${name}, ${listen ? '有' : '未'}監聽: 其後才失敗者不通知`, async function() {
                        hold('bad2')
                        await openCas(['bad1', 'bad2'], { listen })
                        await until(async () => [reqs.length, await hiddens()], [2, 1], '前提: bad1已失敗, bad2仍在下載')
                        await until(urls, listen ? [u('bad1')] : [])
                        await page.evaluate(() => {
                            document.querySelectorAll('body > [id^="img-g"] img').forEach((img) => img.addEventListener('error', () => window.natives.push('error')))
                        })
                        await act()
                        await until(hiddens, 0)
                        release('bad2')
                        await until(() => get('natives'), ['error'])
                        await until(cards, exp)
                        assert.deepEqual(await urls(), listen ? [u('bad1')] : [])
                        assert.deepEqual(await outs(), [])
                        await noErrors()
                    })
                }
            }

            for (let arrangeWhenFinish of [false, true]) {
                for (let actAt of [1, 2]) {
                    let last = actAt === 2 ? '最後一張' : '尚有未載入者'
                    let name = `arrangeWhenFinish為${arrangeWhenFinish}, ${last}`
                    let props = { numParallel: 1, arrangeWhenFinish }

                    for (let act of ['remove', 'destroy']) {
                        it(`於error之處理函數內${act}(${name}): 無錯誤, 其後者不通知`, async function() {
                            await openCas(['bad1', 'bad2'], { props, act: { [act]: true }, actAt })
                            await until(urls, ['bad1', 'bad2'].slice(0, actAt).map(u))
                            await until(hiddens, 0)
                            await until(() => call('timers'), [])
                            assert.equal((await urls()).length, actAt)
                            assert.deepEqual(reqs, ['bad1', 'bad2'].slice(0, actAt))
                            assert.deepEqual(await outs(), [])
                            await noErrors()
                        })
                    }

                    it(`於error之處理函數內換images(${name}): 顯示新圖, 無錯誤`, async function() {
                        await openCas(['bad1', 'bad2'], { props, act: { props: { images: [u('a')] } }, actAt })
                        await until(cards, ['a'])
                        assert.deepEqual(await outs(), [])
                        await noErrors()
                    })
                }
            }

        })

    })

})
