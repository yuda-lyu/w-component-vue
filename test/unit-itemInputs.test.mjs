import path from 'path'
import assert from 'assert/strict'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'
import settlePage from './tools/settlePage.mjs'
import dragMouse from './tools/dragMouse.mjs'


//unit-itemInputs: 選項與清單類元件之值、顯示文字與內容重複之項目(真瀏覽器掛載)
//
//行為表:
//  I1 多選元件之現值不是陣列者視為沒有選取任何項: 各項顯示為未選取, 首次點擊送出只含該項之陣列, 不拋錯
//  I2 項目為物件時顯示keyText之值: 0顯示'0', false顯示'false', 空字串、null與無此鍵者為空白; 不顯示整個物件
//  I3 WGroupTags與WGroupDragdrop之項目內容重複者: Vue不報key重複, 各筆可分別刪除與移動
//  I4 WListCheck與WListRadio以內容比對勾選, 物件鍵序不同者亦為相等; 比對之耗時不隨項目數平方成長
//  I5 WGroupTags之suggectItemFontSize為輸入框下拉項目之字級, 未給者為0.8rem
//  頁面: test/tools/e2e-entry-mountTemplate.mjs; 環境變數W_SRC_DIR可改由他處之src資料夾打包(改動前副本、變異副本)


let NAME = 'unit-itemInputs'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null


//MULTIS, 各多選元件之模板與項目之定位方式; 項目皆為兩項
let MULTIS = {
    WGroupChipCheck: {
        template: `<div style="padding:20px;"><WGroupChipCheck :items="items" :value="v" @input="x=>{rec('input',x)}"/></div>`,
        items: ['aaa', 'bbb'],
        at: (page, i) => page.getByText(['aaa', 'bbb'][i], { exact: true }),
    },
    WGroupIconCheck: {
        template: `<div style="padding:20px;"><WGroupIconCheck :items="items" :value="v" @input="x=>{rec('input',x)}"/></div>`,
        items: [{ icon: 'M0 0h24v24H0z' }, { icon: 'M0 0h12v24H0z' }],
        at: (page, i) => page.locator('svg').nth(i),
    },
    WInputCheckbox: {
        template: `<div style="padding:20px;"><WInputCheckbox :items="items" :value="v" @input="x=>{rec('input',x)}"/></div>`,
        items: ['aaa', 'bbb'],
        at: (page, i) => page.getByText(['aaa', 'bbb'][i], { exact: true }),
    },
    WListExpand: {
        template: `<div style="width:300px; height:300px;"><WListExpand style="height:300px;" activeMode="multi" :items="items" :itemActive="v" @update:itemActive="x=>{rec('input',x)}"/></div>`,
        items: ['aaa', 'bbb'],
        at: (page, i) => page.getByText(['aaa', 'bbb'][i], { exact: true }).first(), //標題與其內容預設皆顯示項目文字, 取標題
    },
}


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
        await ctx.close()
    })

    let mount = async (cfg) => {
        await page.evaluate((c) => window.mountCase(c), cfg)
        await settlePage(page)
    }
    let inputs = () => page.evaluate(() => window.log.filter((v) => v.name === 'input').map((v) => v.args[0]))
    let words = () => page.evaluate(() => document.body.innerText.split(/\s+/).filter((t) => t !== ''))
    let assertNoError = async () => {
        assert.deepEqual(await page.evaluate(() => window.vueErrors), [])
        assert.deepEqual(logs.error, [])
        assert.deepEqual(logs.pageerror, [])
    }


    describe('多選元件之現值不是陣列', function() {

        it('WListExpand: 項目為單一字元而現值為含各項之字串或物件時, 不逐字或逐值比對, 各項皆未展開', async function() { //I1
            let items = ['a', 'b']
            let shots = []
            for (let v of [[], items, 'ab', { x: 'a', y: 'b' }]) {
                await page.evaluate(() => document.body.replaceChildren())
                await mount({ template: MULTIS.WListExpand.template, data: { items, v } })
                shots.push(await page.screenshot())
            }
            assert.ok(!shots[1].equals(shots[0]), '前提: 展開與未展開之畫面不同')
            assert.ok(shots[2].equals(shots[0]), '現值為字串時皆未展開')
            assert.ok(shots[3].equals(shots[0]), '現值為物件時皆未展開')
            assert.deepEqual(logs.pageerror, [])
        })

        it('WListExpand: 現值為含某項文字之字串時, 點擊該項送出只含該項之陣列, 不把字串拆成單字', async function() { //I1
            await mount({ template: MULTIS.WListExpand.template, data: { items: ['b', 'c'], v: 'abc' } })
            await page.getByText('b', { exact: true }).first().click()
            assert.deepEqual(await inputs(), [['b']])
            assert.deepEqual(logs.pageerror, [])
        })

        for (let [name, c] of Object.entries(MULTIS)) {

            it(`${name}: 現值為某項之值而不是陣列時, 顯示同空陣列, 點擊該項送出只含該項之陣列`, async function() { //I1
                let shots = []
                for (let v of [[], [c.items[0]], c.items[0]]) {
                    await page.evaluate(() => document.body.replaceChildren())
                    await mount({ template: c.template, data: { items: c.items, v } })
                    await page.mouse.move(700, 500)
                    await settlePage(page)
                    shots.push(await page.screenshot())
                }
                assert.ok(!shots[1].equals(shots[0]), '前提: 選取與未選取之畫面不同')
                assert.ok(shots[2].equals(shots[0]), '顯示為未選取')
                await c.at(page, 0).click()
                assert.deepEqual((await inputs()).slice(-1), [[c.items[0]]])
                await assertNoError()
            })

            it(`${name}: 現值為null時, 點擊第二項送出只含該項之陣列`, async function() { //I1
                await mount({ template: c.template, data: { items: c.items, v: null } })
                await c.at(page, 1).click()
                assert.deepEqual(await inputs(), [[c.items[1]]])
                await assertNoError()
            })

            it(`${name}: 現值為字串時, 點擊另一項送出只含該項之陣列`, async function() { //I1
                await mount({ template: c.template, data: { items: c.items, v: 'aaa' } })
                logs.error.length = 0 //型別不符之提示由Vue於掛載時發出, 只看其後之點擊
                await c.at(page, 1).click()
                assert.deepEqual(await inputs(), [[c.items[1]]])
                await assertNoError()
            })

            it(`${name}: 現值為陣列時, 點擊未選者加入, 點擊已選者移除`, async function() { //I1之對照
                await mount({ template: c.template, data: { items: c.items, v: [c.items[0]] } })
                await c.at(page, 1).click()
                await page.evaluate((v) => {
                    window.vm.v = v
                }, c.items)
                await settlePage(page)
                await c.at(page, 0).click()
                assert.deepEqual(await inputs(), [c.items, [c.items[1]]])
                await assertNoError()
            })

        }

    })


    describe('項目之顯示文字', function() {

        for (let name of ['WInputCheckbox', 'WInputRadio', 'WGroupChipCheck', 'WGroupChipRadio']) {

            it(`${name}: 物件項目之文字為0、false、空字串、null與無此鍵`, async function() { //I2
                await mount({
                    template: `<div style="padding:20px;"><${name} :items="items" :value="v"/></div>`,
                    data: { items: [{ text: 0 }, { text: false }, { text: '' }, { text: null }, { id: 9 }, { text: 'zz' }], v: name.includes('Radio') ? null : [] },
                })
                assert.deepEqual(await words(), ['0', 'false', 'zz'])
                await assertNoError()
            })

            it(`${name}: 項目不是物件者顯示其本身`, async function() { //I2
                await mount({
                    template: `<div style="padding:20px;"><${name} :items="items" :value="v"/></div>`,
                    data: { items: ['aa', 0, 12], v: name.includes('Radio') ? null : [] },
                })
                assert.deepEqual(await words(), ['aa', '0', '12'])
            })

        }

        it('WGroupTags: 物件項目之文字為0與無此鍵', async function() { //I2
            await mount({ template: `<div style="padding:20px;"><WGroupTags :value="v" :editable="false"/></div>`, data: { v: [{ text: 0 }, { id: 9 }, { text: 'zz' }] } })
            assert.deepEqual(await words(), ['0', 'zz'])
        })

        for (let [title, attr, size] of [
            ['給20px者', ` suggectItemFontSize="20px"`, 20],
            ['未給者為0.8rem', '', 12.8],
        ]) {

            it(`WGroupTags之suggectItemFontSize${title}: 輸入框下拉項目之字級隨之`, async function() { //I5
                await mount({ template: `<div style="padding:20px;"><WGroupTags :value="v" :suggests="s"${attr}/></div>`, data: { v: ['aa'], s: ['bbb', 'ccc'] } })
                await page.locator('input').first().click()
                await page.getByText('ccc', { exact: true }).waitFor()
                assert.deepEqual(await page.getByText(/^(bbb|ccc)$/).evaluateAll((es) => es.map((e) => parseFloat(getComputedStyle(e).fontSize))), [size, size])
                await assertNoError()
            })

        }

    })


    describe('內容重複之項目', function() {

        it('WGroupTags: 三個標籤中兩個相同, 不報key重複; 刪除後一個, 其餘依序保留', async function() { //I3
            await mount({ template: `<div style="padding:20px;"><WGroupTags v-model="v" :editableInput="false" @input="x=>{rec('input',x)}"/></div>`, data: { v: ['aa', 'bb', 'aa'] } })
            assert.deepEqual(await words(), ['aa', 'bb', 'aa'])
            await page.locator('.WGroupTags-Trans').nth(2).locator('svg').last().click()
            await page.waitForFunction(() => document.querySelectorAll('.WGroupTags-Trans').length === 2)
            assert.deepEqual(await inputs(), [['aa', 'bb']])
            assert.deepEqual(await words(), ['aa', 'bb'])
            await assertNoError()
        })

        for (let [name, tpl] of [
            ['WGroupTags', `<WGroupTags v-model="v" :draggable="true" :editableInput="false" @input="x=>{rec('input',x)}"/>`],
            ['WGroupDragdrop', `<WGroupDragdrop v-model="v" @input="x=>{rec('input',x)}"><template v-slot="p"><div style="padding:10px 30px;">{{p.item}}</div></template></WGroupDragdrop>`],
        ]) {

            it(`${name}: 以滑鼠把末項(與首項相同)拖至中間項之前, 順序改變而數量不變, 不報key重複`, async function() { //I3
                await mount({ template: `<div style="padding:20px;">${tpl}</div>`, data: { v: ['aa', 'bb', 'aa'] } })
                let box = (i) => page.locator(`.${name}-Trans`).nth(i).boundingBox()
                let from = await box(2)
                let to = await box(1)
                let y = from.y + from.height / 2
                await dragMouse(page, [from.x + from.width / 2, y], [to.x + to.width * 0.5, y], [to.x + to.width * 0.2, y])
                await page.waitForFunction(() => window.log.length > 0)
                await settlePage(page)
                assert.deepEqual((await inputs()).pop(), ['aa', 'aa', 'bb'])
                assert.deepEqual(await words(), ['aa', 'aa', 'bb'])
                await assertNoError()
            })

        }

    })


    describe('WListCheck與WListRadio之內容比對', function() {

        //clickText, 以真滑鼠點清單中之一項
        let clickText = (t) => page.getByText(t, { exact: true }).click()

        it('WListCheck: 現值之鍵序與項目不同者亦為已勾選, 點擊即取消; 送出之值依項目順序', async function() { //I4
            await mount({
                template: `<div style="width:300px; height:200px;"><WListCheck style="height:200px;" :items="items" :value="v" @input="x=>{v=x;rec('input',x)}" @click="m=>{rec('click',m.check,m.kitem)}"/></div>`,
                data: { items: [{ id: 1, text: 'aa' }, { id: 2, text: 'bb' }, { id: 3, text: 'cc' }], v: [{ text: 'cc', id: 3 }, { text: 'bb', id: 2 }] },
            })
            await clickText('bb')
            await clickText('aa')
            assert.deepEqual(await inputs(), [[{ id: 3, text: 'cc' }], [{ id: 1, text: 'aa' }, { id: 3, text: 'cc' }]])
            assert.deepEqual(await page.evaluate(() => window.log.filter((v) => v.name === 'click').map((v) => v.args)), [[false, 1], [true, 0]])
            await assertNoError()
        })

        it('WListRadio: 點擊另一項只送出該項, 點擊已選者仍為該項', async function() { //I4
            await mount({
                template: `<div style="width:300px; height:200px;"><WListRadio style="height:200px;" :items="items" :value="v" @input="x=>{v=x;rec('input',x)}"/></div>`,
                data: { items: [{ id: 1, text: 'aa' }, { id: 2, text: 'bb' }], v: { text: 'aa', id: 1 } },
            })
            await clickText('bb')
            await clickText('bb')
            assert.deepEqual(await inputs(), [{ id: 2, text: 'bb' }, { id: 2, text: 'bb' }])
            await assertNoError()
        })

        for (let name of ['WListCheck', 'WListRadio']) {

            it(`${name}: 300項全部相異時, 勾選一項所讀取欄位與登記相依之次數不隨項目數平方成長`, async function() { //I4
                await page.evaluate((name) => {
                    window.nRead = 0
                    window.nDepend = 0
                    //id置於首位, 使逐一比對內容者每次皆讀取之
                    let items = Array.from({ length: 300 }, (_, i) => {
                        let o = {}
                        Object.defineProperty(o, 'id', {
                            get: () => {
                                window.nRead++
                                return i
                            },
                            enumerable: true,
                            configurable: true,
                        })
                        o.text = `t${i}`
                        return o
                    })
                    window.mountCase({
                        template: `<div style="width:300px; height:200px;"><${name} style="height:200px;" :items="items" :value="v" @input="x=>{v=x;hits++}"/></div>`,
                        data: { items, v: name === 'WListCheck' ? items.slice(0, 250).map((o) => ({ id: o.id, text: o.text })) : null, hits: 0 },
                    })
                    //計次Vue對第一個項目登記相依之次數: 逐項重新讀取整個清單者, 每次皆登記全部項目
                    let dep = window.vm.items[0].__ob__.dep
                    let depend = dep.depend
                    dep.depend = function(...args) {
                        window.nDepend++
                        return depend.apply(this, args)
                    }
                }, name)
                await settlePage(page)
                await page.evaluate(() => {
                    window.nRead = 0
                    window.nDepend = 0
                })
                await clickText('t2')
                await settlePage(page)
                let r = await page.evaluate(() => [window.vm.hits, window.nRead, window.nDepend])
                assert.equal(r[0], 1)
                assert.ok(r[1] > 0 && r[1] < 300 * 60, `讀取${r[1]}次`)
                assert.ok(r[2] > 0 && r[2] < 300, `登記${r[2]}次`)
            })

        }

    })

})
