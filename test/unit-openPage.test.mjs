import fs from 'fs'
import path from 'path'
import http from 'http'
import assert from 'assert/strict'
import { launchBrowser, openPage } from './tools/e2e-setup.mjs'


//unit-openPage: 共用層openPage攔下全部外部請求(主機不是localhost、127.0.0.1之http與https), 含由頁面另開之分頁
//  未送出之證據: 瀏覽器回報之失敗原因為被用戶端攔下(而非查無網域); 另以本機之127.0.0.2伺服器(不在放行主機內)計次, 頁面請求後仍為0


let NAME = 'unit-openPage'
let dirTmp = path.resolve('test/_tmp', NAME)


describe(NAME, function() {
    this.timeout(60000)

    let browser = null
    let ctx = null
    let page = null
    let logs = null
    let fails = []
    before(async function() {
        this.timeout(600000)
        fs.mkdirSync(dirTmp, { recursive: true })
        fs.writeFileSync(path.join(dirTmp, 'empty.js'), 'window.ready = true\n', 'utf8')
        browser = await launchBrowser()
    })
    after(async function() {
        this.timeout(600000)
        if (browser) {
            await browser.close()
        }
        fs.rmSync(dirTmp, { recursive: true, force: true })
    })
    beforeEach(async function() {
        let r = await openPage(browser, path.join(dirTmp, 'empty.js'))
        ctx = r.ctx
        page = r.page
        logs = r.logs
        fails = []
        ctx.on('requestfailed', (q) => {
            //errorText可帶後綴(如.Inspector), 只取錯誤代號
            fails.push([q.url(), q.failure().errorText.split('.')[0]])
        })
    })
    afterEach(async function() {
        if (ctx) {
            await ctx.close()
            ctx = null
        }
    })


    //serve, 於指定位址啟動計次用之伺服器
    let serve = async (host) => {
        let hits = []
        let server = http.createServer((req, res) => {
            hits.push(req.url)
            res.writeHead(200, { 'Access-Control-Allow-Origin': '*' })
            res.end('ok')
        })
        await new Promise((resolve) => server.listen(0, host, resolve))
        return { hits, port: server.address().port, close: () => new Promise((resolve) => server.close(resolve)) }
    }


    //get, 頁內fetch, 回傳狀態碼或'failed'
    let get = (url) => page.evaluate((u) => fetch(u).then((r) => r.status, () => 'failed'), url)


    it('頁內以window.open與fetch連外: 兩筆皆記入logs.external且皆被攔下而未送出', async function() {
        let [popup] = await Promise.all([
            ctx.waitForEvent('page'),
            page.evaluate(() => {
                window.open('https://example.invalid/')
            }),
        ])
        assert.notEqual(popup, page)
        assert.equal(await get('https://example.invalid/data'), 'failed')
        for (let i = 0; i < 100 && fails.length < 2; i++) {
            await page.waitForTimeout(50)
        }
        assert.deepEqual(logs.external.slice().sort(), ['https://example.invalid/', 'https://example.invalid/data'])
        assert.deepEqual(fails.slice().sort(), [
            ['https://example.invalid/', 'net::ERR_BLOCKED_BY_CLIENT'],
            ['https://example.invalid/data', 'net::ERR_BLOCKED_BY_CLIENT'],
        ])
    })

    it('伺服器端之對照: 127.0.0.1放行; 其他主機之伺服器收不到請求', async function() {
        let a = await serve('127.0.0.1')
        let b = await serve('127.0.0.2')
        try {
            assert.equal(await get(`http://127.0.0.1:${a.port}/x`), 200)
            assert.deepEqual([a.hits, logs.external], [['/x'], []])

            //該伺服器確實可連, 故收不到請求即為被攔下
            assert.equal((await fetch(`http://127.0.0.2:${b.port}/node`)).status, 200)
            assert.equal(await get(`http://127.0.0.2:${b.port}/page`), 'failed')
            assert.deepEqual([b.hits, logs.external], [['/node'], [`http://127.0.0.2:${b.port}/page`]])
        }
        finally {
            await a.close()
            await b.close()
        }
    })

    it('localhost放行, 主機名稱須完全相符', async function() {
        let a = await serve('localhost')
        try {
            assert.equal(await get(`http://localhost:${a.port}/x`), 200)
            assert.deepEqual(logs.external, [])
            assert.equal(await get(`http://localhost.example.invalid:${a.port}/`), 'failed')
            assert.equal(await get(`http://example.invalid:${a.port}/?h=localhost`), 'failed')
            assert.equal(logs.external.length, 2)
        }
        finally {
            await a.close()
        }
    })

    it('掛載範例頁之測試檔皆斷言無外部請求', function() {
        //範例頁為src/AppZone*.vue; 入口檔有匯入者, 其測試檔即屬之
        let tools = 'test/tools'
        let entries = fs.readdirSync(tools).filter((f) => /^e2e-entry-/.test(f) && /from '@src\/AppZone/.test(fs.readFileSync(path.join(tools, f), 'utf8')))
        assert.deepEqual(entries.sort(), ['e2e-entry-colorExamples.mjs', 'e2e-entry-groupChipScrollExamples.mjs', 'e2e-entry-panelScrollyExamples.mjs'])
        for (let entry of entries) {
            let tests = fs.readdirSync('test').filter((f) => f.endsWith('.test.mjs') && f !== `${NAME}.test.mjs` && fs.readFileSync(path.join('test', f), 'utf8').includes(entry))
            assert.equal(tests.length > 0, true, entry)
            for (let f of tests) {
                let s = fs.readFileSync(path.join('test', f), 'utf8')
                assert.equal(/afterEach\([\s\S]*?assert\.deep(Strict)?Equal\(l, \{ warn: \[\], error: \[\], pageerror: \[\], external: \[\] \}\)/.test(s), true, f)
            }
        }
    })

})
