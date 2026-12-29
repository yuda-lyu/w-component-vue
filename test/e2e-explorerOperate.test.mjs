import path from 'path'
import assert from 'assert/strict'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'
import settlePage from './tools/settlePage.mjs'
import dragMouse from './tools/dragMouse.mjs'


//e2e-explorerOperate: WExplorer之資料夾以真滑鼠鍵盤刪除、改名、拖曳移動後, 送出之items只有該資料夾與其下項目改變
//  規格: 名稱只是開頭相同之資料夾與檔案(如/data與/data2、/data.txt)不受影響; 拖曳至根目錄之前或之後者視為移入根目錄
//  測試頁: test/tools/e2e-entry-mountTemplate.mjs
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(改動前副本、變異副本)


let NAME = 'e2e-explorerOperate'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null


//ITEMS, /data之外皆為名稱以data開頭者或其他資料夾
let ITEMS = [
    { type: 'folder', path: '/data' },
    { type: 'file', path: '/data/a.txt' },
    { type: 'folder', path: '/data/sub' },
    { type: 'file', path: '/data/sub/b.txt' },
    { type: 'folder', path: '/data2' },
    { type: 'file', path: '/data2/x' },
    { type: 'folder', path: '/other' },
    { type: 'file', path: '/data.txt' },
]


//TPL, 控制選項之點擊依README用法交由operateItem處理
let TPL = `
    <div style="padding:10px;">
        <WExplorer
            style="width:760px; height:420px;"
            :items.sync="items"
            :operatable="op"
            :draggable="dg"
            operateBtnTooltip=""
            @click-operate-item="(m)=>{m.operateItem(m.rowItem.index, m.opItem.key, ()=>({text:'new',type:'folder'}))}"
            @change-item="(m)=>{rec('change-item',m.mode,m.kind)}"
            @error="(e)=>{rec('error',e.message)}"
        />
    </div>
`


describe(NAME, function() {
    this.timeout(60000)

    let bundle = null
    let browser = null
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-mountTemplate.mjs', { srcDir: SRC })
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

    let mount = async (data) => {
        await page.evaluate((c) => window.mountCase(c), { template: TPL, data: { items: ITEMS, op: false, dg: false, ...data } })
        await folder('data').waitFor()
        await settlePage(page)
    }

    //folder, 左側樹中名稱為text之資料夾列
    let folder = (text) => page.locator('[dragindex]').filter({ has: page.getByText(text, { exact: true }) })

    //operate, 點擊資料夾右側之控制按鈕, 再點擊選單之項目
    let operate = async (text, opText) => {
        await folder(text).locator('[role=button]').last().click()
        await page.getByText(opText, { exact: true }).click()
    }

    //items, 父層收到之項目, 依「種類:路徑」排序
    let items = () => page.evaluate(() => window.vm.items.map((v) => `${v.type}:${v.path}`).sort())

    //changed, 等送出change-item
    let changed = async (mode) => {
        await page.waitForFunction((m) => window.log.some((v) => v.name === 'change-item' && v.args[0] === m), mode, { timeout: 10000 })
        await settlePage(page)
        assert.deepEqual(await page.evaluate(() => window.log.filter((v) => v.name === 'error')), [])
    }

    it('刪除資料夾: 名稱開頭相同之資料夾與檔案保留', async function() {
        await mount({ op: true })
        await operate('data', 'Delete folder')
        await changed('delete')
        assert.deepEqual(await items(), ['file:/data.txt', 'file:/data2/x', 'folder:/data2', 'folder:/other'])
        assert.equal(await folder('data').count(), 0)
        assert.equal(await folder('data2').count(), 1)
    })

    it('改名資料夾: 只有該資料夾與其下項目之路徑改變', async function() {
        await mount({ op: true })
        await operate('data', 'Rename')
        let input = page.locator('input[type=text], input:not([type])').last()
        await input.click()
        await page.keyboard.press('Control+A')
        await page.keyboard.type('docs')
        await page.getByText('Save', { exact: true }).click()
        await changed('rename')
        assert.deepEqual(await items(), [
            'file:/data.txt', 'file:/data2/x', 'file:/docs/a.txt', 'file:/docs/sub/b.txt',
            'folder:/data2', 'folder:/docs', 'folder:/docs/sub', 'folder:/other',
        ])
        assert.equal(await folder('docs').count(), 1)
        assert.equal(await folder('data2').count(), 1)
    })

    //drag, 自資料夾from拖曳至資料夾to之列內, ry為列高之比例(上緣為之前, 中段為移入, 下緣為之後)
    let drag = async (from, to, ry) => {
        let a = await folder(from).getByText(from, { exact: true }).boundingBox()
        let b = await folder(to).boundingBox()
        let y = b.y + b.height * ry
        await dragMouse(page, [a.x + 5, a.y + a.height / 2], [a.x + 15, a.y + a.height / 2 + 5], [b.x + 80, y - 2], [b.x + 82, y])
    }

    it('拖曳移入資料夾: 只有該資料夾與其下項目之路徑改變', async function() {
        await mount({ dg: true })
        await drag('data', 'other', 0.5)
        await changed('move')
        assert.deepEqual(await items(), [
            'file:/data.txt', 'file:/data2/x', 'file:/other/data/a.txt', 'file:/other/data/sub/b.txt',
            'folder:/data2', 'folder:/other', 'folder:/other/data', 'folder:/other/data/sub',
        ])
    })

    for (let [name, ry] of [['之前', 0.1], ['之後', 0.9]]) {
        it(`拖曳至根目錄${name}: 視為移入根目錄`, async function() {
            await mount({ dg: true })
            await drag('sub', 'root', ry)
            await changed('move')
            assert.deepEqual(await items(), [
                'file:/data.txt', 'file:/data/a.txt', 'file:/data2/x', 'file:/sub/b.txt',
                'folder:/data', 'folder:/data2', 'folder:/other', 'folder:/sub',
            ])
            assert.equal(await folder('root').count(), 1)
        })
    }

})
