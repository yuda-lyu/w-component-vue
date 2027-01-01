import fs from 'fs'
import path from 'path'
import assert from 'assert/strict'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'
import settlePage from './tools/settlePage.mjs'


//unit-editableFalsy: editable給予false以外之假值(null、0、NaN)時, 與false相同: 滑鼠與鍵盤操作皆不發出事件(真瀏覽器掛載, 真滑鼠與真鍵盤)
//
//行為表:
//  E1 editable為false、null、0、NaN: 視為不可編輯, 滑鼠點擊、Enter與空白鍵皆不發出事件
//  E2 editable為true: 各操作皆發出事件(對照, 證明操作確實送達)
//  E3 editable為空字串: Vue將Boolean屬性之空字串轉為true(同只寫屬性名<WTextInt editable>), 故同E2
//  E4 src內不以「=== false」等只認單一值之寫法判定editable(以掃描守住)
//  頁面: test/tools/e2e-entry-mountTemplate.mjs; 環境變數W_SRC_DIR可改由他處之src資料夾打包(改動前副本、變異副本)


let NAME = 'unit-editableFalsy'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null


//comps, [元件名, 模板, 滑鼠點擊之處, 取得鍵盤焦點之處]; e為父層之editable; 鍵盤焦點處為null者沒有可聚焦之處
let ITEMS = `:items="['aaa','bbb']"`
let comps = [
    ['WInputCheckbox', `<WInputCheckbox ${ITEMS} :value="[]" :editable="e" @input="v=>rec('input',v)" @click="v=>rec('click',v)"/>`, 'text=aaa', 'input'],
    ['WInputRadio', `<WInputRadio ${ITEMS} value="bbb" :editable="e" @input="v=>rec('input',v)" @click="v=>rec('click',v)"/>`, 'text=aaa', 'input'],
    ['WShellEllipse', `<WShellEllipse leftIcon="M0 0h24v24H0z" :editable="e" @click-left="rec('click-left')">x</WShellEllipse>`, '.WShellEllipseIcon', '.WShellEllipseIcon'],
    ['WTextInt', `<WTextInt :value="5" :editable="e" @input="v=>rec('input',v)"/>`, '.WShellEllipseIcon', '.WShellEllipseIcon'],
    ['WGroupChipCheck', `<WGroupChipCheck ${ITEMS} :selects="[]" :editable="e" @input="v=>rec('input',v)" @update:selects="v=>rec('selects',v)" @click="v=>rec('click',v)"/>`, 'text=aaa', '[tabindex="0"]'],
    ['WGroupIconCheck', `<WGroupIconCheck :items="[{icon:'M0 0h24v24H0z',text:'aaa'},{icon:'M0 0h12v12H0z',text:'bbb'}]" :selects="[]" :editable="e" @input="v=>rec('input',v)" @update:selects="v=>rec('selects',v)" @click="v=>rec('click',v)"/>`, 'svg', '[tabindex="0"]'],
]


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
    beforeEach(async function() {
        let r = await openPage(browser, bundle)
        ctx = r.ctx
        page = r.page
    })
    afterEach(async function() {
        await ctx.close()
    })

    //mount, 值以名稱傳入頁面後才還原: NaN不能經JSON傳遞
    let mount = async (tpl, ename) => {
        await page.evaluate(([t, n]) => {
            let e = [true, false, null, 0, NaN, ''][['true', 'false', 'null', '0', 'NaN', '\'\''].indexOf(n)]
            window.mountCase({ template: `<div style="padding:30px; width:400px;">${t}</div>`, data: { e } })
        }, [tpl, ename])
        await settlePage(page)
    }

    //operate, 依序以滑鼠點擊、Enter、空白鍵操作; 鍵盤焦點以focus()交給該元素(不可編輯者依規格不佔Tab停駐點, 故不以Tab取得), 其不可聚焦者先加上tabindex
    //  回傳各操作所發之事件名; 事件於nextTick發出, 每次操作後等兩幀
    let operate = async (selClick, selFocus) => {
        let out = {}
        let take = async (name) => {
            await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
            out[name] = await page.evaluate(() => {
                let r = window.log.map((v) => v.name)
                window.log = []
                return r
            })
        }
        await page.evaluate(() => {
            window.log = []
        })
        await page.locator(selClick).first().click({ force: true }) //停用之原生輸入框由外層接收點擊, 故不等其可用
        await take('click')
        for (let key of ['Enter', 'Space']) {
            await page.evaluate((s) => {
                let el = document.querySelector(s) || document.querySelector('.WButtonChip') || document.querySelector('svg').parentElement
                if (el.tabIndex < 0) {
                    el.setAttribute('tabindex', '0')
                }
                el.focus()
            }, selFocus)
            await page.keyboard.press(key)
            await take(key)
        }
        return out
    }

    let sum = (r) => r.click.length + r.Enter.length + r.Space.length

    for (let [name, tpl, selClick, selFocus] of comps) {

        it(`${name}: editable為true與空字串時, 滑鼠與鍵盤操作發出事件(對照)`, async function() { //E2, E3
            for (let ename of ['true', '\'\'']) {
                await mount(tpl, ename)
                let r = await operate(selClick, selFocus)
                assert.ok(r.click.length > 0, `${ename}: ${JSON.stringify(r)}`)
                assert.ok(r.Enter.length + r.Space.length > 0, `${ename}: ${JSON.stringify(r)}`)
                await page.evaluate(() => {
                    window.vm.$destroy()
                    window.vm.$el.remove()
                })
            }
        })

        for (let ename of ['false', 'null', '0', 'NaN']) {
            it(`${name}: editable為${ename}時, 滑鼠點擊、Enter與空白鍵皆不發出事件`, async function() { //E1
                await mount(tpl, ename)
                let r = await operate(selClick, selFocus)
                assert.equal(sum(r), 0, JSON.stringify(r))
            })
        }

    }

    it('src內沒有以單一值比較editable之判定', function() { //E4
        let root = SRC || path.resolve('src')
        let re = /\beditable\b['"\])]*\s*(===|!==|==|!=)\s*(true|false)\b|\b(true|false)\s*(===|!==|==|!=)\s*[\w.$]*\beditable\b/
        //樣式自測: 命中已知之寫法, 不命中以真假值判定者
        for (let s of ['if (vo.editable === false) {', 'vo.editable !== true', 'this.editable == false', 'false === vo.editable', `vo['editable'] === false`]) {
            assert.ok(re.test(s), s)
        }
        for (let s of ['if (!vo.editable) {', `:tabindex="editable?0:null"`, `get(item, 'editable', true)`]) {
            assert.ok(!re.test(s), s)
        }
        let files = ['components', 'js'].flatMap((d) => fs.readdirSync(path.join(root, d)).map((f) => path.join(d, f))).filter((f) => /\.(vue|mjs)$/.test(f))
        assert.ok(files.length > 100, `掃描檔數${files.length}`)
        let hits = files.flatMap((f) => fs.readFileSync(path.join(root, f), 'utf8').split(/\r?\n/).map((line, k) => [f, k + 1, line.trim()]).filter((v) => re.test(v[2])))
        assert.deepEqual(hits, [])
    })

})
