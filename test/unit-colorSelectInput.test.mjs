import path from 'path'
import assert from 'assert/strict'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'
import settle from './tools/settlePage.mjs'
import dragMouse from './tools/dragMouse.mjs'


//unit-colorSelectInput: WColorSelectInput單獨使用時之元件層測試, 頁面見test/tools/e2e-entry-colorSelectInput.mjs
//  於選色器內之行為見unit-colorSelect; 環境變數W_SRC_DIR可改由他處之src資料夾打包(改動前副本、變異副本)


let NAME = 'unit-colorSelectInput'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null


//C, 起始色與其各框之文字
let C = '#3366CC'
let TEXTS = ['51', '102', '204', '1', '220', '0.75', '0.8', '1']


describe(NAME, function() {
    this.timeout(60000)

    let bundle = null
    let browser = null
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-colorSelectInput.mjs', { srcDir: SRC })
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
        if (ctx) {
            await ctx.close()
            ctx = null
        }
    })


    let mount = async (cfg) => {
        await page.evaluate((c) => window.mountCase(c), cfg)
        await settle(page)
    }
    let set = async (o) => {
        await page.evaluate((v) => window.setProps(v), o)
        await settle(page)
    }
    let texts = async () => (await page.evaluate(() => window.look())).texts
    let log = () => page.evaluate(() => window.log)

    //type, 於第i個數值框全選後以真鍵盤輸入
    let type = async (i, text) => {
        await page.locator('#host input').nth(i).click()
        await page.keyboard.press('Control+a')
        await page.keyboard.type(text)
        await settle(page)
    }

    //paste, 於第i個數值框全選後一次輸入整段文字, 只產生一次input
    let paste = async (i, text) => {
        await page.locator('#host input').nth(i).click()
        await page.keyboard.press('Control+a')
        await page.keyboard.insertText(text)
        await settle(page)
    }

    //toHsva, 切換至HSVA之數值框
    let toHsva = async () => {
        await page.mouse.click(...await page.evaluate(() => window.modeAt('HSVA')))
        await settle(page)
    }

    //leave, 離開輸入框
    let leave = async () => {
        await page.keyboard.press('Tab')
        await settle(page)
    }

    //noError, 除Vue對props型別之警告外無錯誤
    let noError = () => {
        assert.deepEqual({ error: logs.error.filter((c) => !c.includes('Invalid prop')), pageerror: logs.pageerror }, { error: [], pageerror: [] })
    }


    describe('無效之value', function() {

        for (let bad of [null, '', ' ', 'abc', 123, {}]) {

            it(`起始為${JSON.stringify(bad)}: 顯示白色而不拋錯; 改為有效即為該色且可輸入; 再改為無效則不變, 再改為有效即為新色`, async function() {
                await mount({ props: { value: bad } })
                assert.deepEqual(await texts(), ['255', '255', '255', '1', '0', '0', '1', '1'])
                await set({ value: C })
                assert.deepEqual(await texts(), TEXTS)
                await type(0, '10')
                assert.deepEqual(await log(), ['rgba(1, 102, 204, 1)', 'rgba(10, 102, 204, 1)'])
                await leave()
                let r = await texts()
                await set({ value: bad })
                assert.deepEqual(await texts(), r)
                assert.equal(r[0], '10')
                await set({ value: '#00ff00' })
                assert.deepEqual(await texts(), ['0', '255', '0', '1', '120', '1', '1', '1'])
                noError()
            })

        }

        it('value恆為無效時仍可輸入, 所輸入者保留', async function() {
            await mount({ props: { value: 'abc' }, mode: 'fixed' })
            await type(0, '1')
            await leave()
            await type(1, '2')
            await leave()
            assert.deepEqual((await texts()).slice(0, 4), ['1', '2', '255', '1'])
            assert.deepEqual(await log(), ['rgba(1, 255, 255, 1)', 'rgba(1, 2, 255, 1)'])
            noError()
        })

        it('未給value時為白色', async function() {
            await mount({})
            assert.deepEqual((await texts()).slice(0, 4), ['255', '255', '255', '1'])
            assert.deepEqual(await log(), [])
            noError()
        })

    })


    describe('父層對送出值之處置', function() {

        it('不採用: 輸入中之文字照所打, 離焦後回到value; 其後改其他通道時只含該次之改變', async function() {
            await mount({ props: { value: C }, mode: 'fixed' })
            await type(0, '9')
            let r = await page.evaluate(() => window.look())
            assert.deepEqual([r.texts, r.focus], [['9', ...TEXTS.slice(1)], 0])
            await leave()
            assert.deepEqual(await texts(), TEXTS)
            await type(1, '8')
            await leave()
            assert.deepEqual(await texts(), TEXTS)
            assert.deepEqual(await log(), ['rgba(9, 102, 204, 1)', 'rgba(51, 8, 204, 1)'])
            noError()
        })

        //灰階之色相與黑色之色相、飽和度不能由value得知, 須回到送出前者; 先打一個會改變色相者, 再以HSVA之框送出
        for (let [name, value, to, texts0, [i0, t0, log0], [i1, t1, c1]] of [
            ['白', '#FFFFFF', 'rgb(255, 255, 255)', ['255', '255', '255', '1', '0', '0', '1', '1'], [0, '100', ['rgba(1, 255, 255, 1)', 'rgba(10, 255, 255, 1)', 'rgba(100, 255, 255, 1)']], [5, '0.5', 'rgba(255, 128, 128, 1)']],
            ['灰', '#808080', 'rgba(128, 128, 128, 1)', ['128', '128', '128', '1', '0', '0', '0.502', '1'], [2, '255', ['rgba(128, 128, 2, 1)', 'rgba(128, 128, 25, 1)', 'rgba(128, 128, 255, 1)']], [5, '0.5', 'rgba(128, 64, 64, 1)']],
            ['黑', '#000000', 'rgba(0, 0, 0, 1)', ['0', '0', '0', '1', '0', '0', '0', '1'], [2, '100', ['rgba(0, 0, 1, 1)', 'rgba(0, 0, 10, 1)', 'rgba(0, 0, 100, 1)']], [6, '0.5', 'rgba(128, 128, 128, 1)']],
        ]) {

            for (let mode of ['fixed', 'rewrite']) {

                it(`不採用而value為${name}${mode === 'rewrite' ? `, 父層以同一顏色之另一種寫法(${to})寫回` : ''}: 全部數值框回到value, 其後送出者不含先前未被採用者之色相與飽和度`, async function() {
                    await mount({ props: { value }, mode, to })
                    assert.deepEqual(await texts(), texts0)
                    await type(i0, t0)
                    await leave()
                    assert.equal(await page.evaluate(() => window.vm.props.value), mode === 'rewrite' ? to : value)
                    assert.deepEqual(await texts(), texts0)
                    await toHsva()
                    await type(i1, t1)
                    await leave()
                    assert.deepEqual(await texts(), texts0)
                    assert.deepEqual(await log(), [...log0, c1])
                    noError()
                })

            }

        }

        it('不採用而先前已改過灰階之色相: 該色相保留', async function() {
            await mount({ props: { value: '#808080' }, mode: 'fixed' })
            await page.mouse.click(...await page.evaluate(() => window.modeAt('HSVA')))
            await settle(page)
            await type(4, '30')
            await leave()
            await type(5, '0.5')
            await leave()
            assert.deepEqual((await texts()).slice(4), ['30', '0', '0.502', '1'])
            assert.deepEqual(await log(), ['rgba(128, 96, 64, 1)'])
            noError()
        })

        for (let [value, i, text] of [['#336699', 5, '0.9'], ['#030202', 4, '20']]) {

            it(`先採用一次(${value}之${'HS'[i - 4]}打${text})再不採用一次: 回到送出前之狀態, 先前所打者不變`, async function() {
                await mount({ props: { value } })
                await toHsva()
                await paste(i, text)
                await leave()
                let r = await texts()
                assert.equal(r[i], text)
                await page.evaluate(() => {
                    window.vm.mode = 'fixed'
                })
                let n = (await log()).length
                await paste(7, '0.5')
                assert.equal((await log()).length, n + 1, '前提: 已送出而未被採用')
                await leave()
                assert.deepEqual(await texts(), r)
                noError()
            })

        }

        it('不採用後才由外部改為另一個灰階: 沿用送出前之色相, 不出現未被採用者之色相', async function() {
            await mount({ props: { value: '#808080' }, mode: 'fixed' })
            await paste(0, '100')
            await leave()
            await set({ value: '#404040' })
            assert.deepEqual(await texts(), ['64', '64', '64', '1', '0', '0', '0.251', '1'])
            noError()
        })

        it('不採用後由外部改為另一顏色, 再改為送出前之灰階: 沿用目前之色相, 不還原送出前者', async function() {
            await mount({ props: { value: '#808080' }, mode: 'fixed' })
            await toHsva()
            await paste(4, '100')
            await paste(5, '0.5')
            await leave()
            assert.equal((await log()).length, 1)
            assert.deepEqual((await texts()).slice(4), ['100', '0', '0.502', '1'])
            await set({ value: '#336699' })
            await set({ value: '#808080' })
            assert.deepEqual((await texts()).slice(4), ['210', '0', '0.502', '1'])
            noError()
        })

        it('父層改給另一個灰階: 由value反算, 色相沿用剛輸入者', async function() {
            await mount({ props: { value: '#808080' }, mode: 'rewrite', to: '#404040' })
            await paste(0, '100')
            await leave()
            assert.deepEqual(await texts(), ['64', '64', '64', '1', '180', '0', '0.251', '1'])
            assert.deepEqual(await log(), ['rgba(100, 128, 128, 1)'])
            noError()
        })

        it('同一輪內連續改變兩次而皆不採用: 回到第一次改變前之狀態', async function() {
            await mount({ props: { value: '#808080' }, mode: 'fixed' })
            let texts0 = await texts()
            await page.evaluate(() => window.putAll([[0, '100'], [1, '77']]))
            await settle(page)
            assert.deepEqual(await log(), ['rgba(100, 128, 128, 1)', 'rgba(100, 77, 128, 1)'], '前提: 第二次改變時第一次尚未比對')
            await page.locator('#host input').nth(1).click()
            await leave()
            assert.deepEqual(await texts(), texts0)
            await toHsva()
            await paste(5, '0.5')
            assert.equal((await log())[2], 'rgba(128, 64, 64, 1)')
            noError()
        })

        it('同一輪內連續改變兩次而皆採用: 兩次所打者皆保留', async function() {
            await mount({ props: { value: '#336699' } })
            await toHsva()
            await page.evaluate(() => window.putAll([[5, '0.9'], [6, '0.33']]))
            await settle(page)
            assert.equal((await log()).length, 2)
            await page.locator('#host input').nth(6).click()
            await leave()
            assert.deepEqual((await texts()).slice(4), ['210', '0.9', '0.33', '1'])
            noError()
        })

        it('同一輪內連續改變兩次而父層只採用前一次: 為第一次送出時之狀態, 不由顏色反算', async function() {
            for (let [value, list, got] of [
                //灰階: 第一次將亮度改為0.7(色相30為先前所打, 灰階反算不出), 第二次改飽和度
                ['#808080', [[6, '0.7'], [5, '0.5']], ['30', '0', '0.7', '1']],
                //彩色: 第一次之飽和度0.9由顏色反算為0.902
                ['#336699', [[5, '0.9'], [6, '0.33']], ['210', '0.9', '0.6', '1']],
            ]) {
                await mount({ props: { value }, mode: 'once' })
                await toHsva()
                if (value === '#808080') {
                    await paste(4, '30')
                    await leave()
                    assert.deepEqual(await log(), [], '前提: 灰階只改色相不送出')
                }
                await page.evaluate((v) => window.putAll(v), list)
                await settle(page)
                assert.equal((await log()).length, 2)
                await page.locator('#host input').nth(6).click()
                await leave()
                assert.deepEqual((await texts()).slice(4), got, value)

                //其後父層才採用第二次者: 為第二次送出時之狀態
                await page.evaluate(() => window.adopt())
                await settle(page)
                assert.deepEqual((await texts()).slice(4), value === '#808080' ? ['30', '0.5', '0.7', '1'] : ['210', '0.9', '0.33', '1'], value)
            }
            noError()
        })

        it('灰階不採用後由外部改為另一顏色, 再改為該灰階: 沿用目前之色相, 不還原被拒絕者之色相', async function() {
            await mount({ props: { value: '#336699' }, mode: 'fixed' })
            await toHsva()
            await paste(5, '0')
            await leave()
            assert.deepEqual(await log(), ['rgba(153, 153, 153, 1)'])
            assert.deepEqual((await texts()).slice(4), ['210', '0.667', '0.6', '1'], '前提: 未採用而回到送出前')
            await set({ value: '#ff0000' })
            await set({ value: 'rgba(153, 153, 153, 1)' })
            assert.deepEqual((await texts()).slice(4), ['0', '0', '0.6', '1'])
            noError()
        })

        it('連續送出多次而皆未採用, 其後依序採用: 各為當時所送出之狀態', async function() {
            await mount({ props: { value: '#336699' }, mode: 'fixed' })
            await toHsva()
            for (let [i, text] of [[5, '0.9'], [5, '0.8'], [6, '0.33']]) {
                await paste(i, text)
                await leave()
            }
            let vs = await log()
            assert.equal(vs.length, 3)
            for (let [k, r] of [[0, ['210', '0.9', '0.6', '1']], [1, ['210', '0.8', '0.6', '1']], [2, ['210', '0.667', '0.33', '1']]]) {
                await set({ value: vs[k] })
                assert.deepEqual((await texts()).slice(4), r, vs[k])
            }
            noError()
        })

        it('不採用: 拖滑桿後數值與滑桿皆回到value', async function() {
            await mount({ props: { value: C }, mode: 'fixed' })
            let html = await page.evaluate(() => window.snapAll())
            let q = await page.evaluate(() => window.barAt(0))
            await dragMouse(page, [q.x + q.w * 0.5, q.y + q.h / 2], [q.x + q.w * 0.9, q.y + q.h / 2])
            await page.mouse.move(795, 595)
            await settle(page)
            assert.ok((await log()).length >= 2)
            assert.deepEqual(await texts(), TEXTS)
            assert.equal(await page.evaluate(() => window.snapAll()), html)
            noError()
        })

        it('立即採用: 各次輸入累加', async function() {
            await mount({ props: { value: C } })
            await type(0, '9')
            await leave()
            await type(1, '8')
            await leave()
            assert.deepEqual((await texts()).slice(0, 4), ['9', '8', '204', '1'])
            assert.deepEqual(await log(), ['rgba(9, 102, 204, 1)', 'rgba(9, 8, 204, 1)'])
            noError()
        })

        it('延後採用: 採用時更新為所送出者', async function() {
            await mount({ props: { value: C }, mode: 'delay' })
            await type(0, '9')
            await leave()
            assert.deepEqual(await texts(), TEXTS)
            await page.evaluate(() => window.adopt())
            await settle(page)
            assert.deepEqual((await texts()).slice(0, 4), ['9', '102', '204', '1'])
            await type(1, '8')
            await leave()
            await page.evaluate(() => window.adopt())
            await settle(page)
            assert.deepEqual((await texts()).slice(0, 4), ['9', '8', '204', '1'])
            noError()
        })

        for (let [value, i, text] of [['#336699', 5, '0.9'], ['#336699', 6, '0.33'], ['#112233', 4, '200']]) {

            it(`30毫秒後才採用(${value}之${'HSV'[i - 4]}打${text}): 離焦後所打者不變, 與立即採用者相同`, async function() {
                let rs = []
                for (let mode of ['sync', 'late']) {
                    await mount({ props: { value }, mode })
                    await toHsva()
                    await paste(i, text)
                    await page.waitForFunction(() => window.last !== undefined && window.vm.props.value === window.last)
                    await settle(page)
                    await leave()
                    rs.push(await texts())
                }
                assert.equal(rs[0][i], text)
                assert.deepEqual(rs[1], rs[0])
                noError()
            })

        }

        it('逐字輸入而各次送出者於其後依序採用: 最後一次之所打者不變', async function() {
            await mount({ props: { value: '#336699' }, mode: 'delay' })
            await toHsva()
            await type(5, '0.9')
            await leave()
            let vs = await log()
            assert.ok(vs.length >= 2 && vs[0] !== vs[vs.length - 1], JSON.stringify(vs))
            for (let value of vs) {
                await set({ value })
            }
            assert.deepEqual((await texts()).slice(4), ['210', '0.9', '0.6', '1'])
            noError()
        })

        it('送出後尚未採用之期間只改到灰階之色相(不送出): 採用後色相為剛輸入者, 先前所打者不變', async function() {
            await mount({ props: { value: '#808080' }, mode: 'delay' })
            await toHsva()
            await paste(6, '0.7')
            await leave()
            await paste(4, '30')
            await leave()
            assert.deepEqual((await texts()).slice(4), ['30', '0', '0.502', '1'])
            assert.deepEqual(await log(), ['rgba(179, 179, 179, 1)'])
            await page.evaluate(() => window.adopt())
            await settle(page)
            assert.deepEqual((await texts()).slice(4), ['30', '0', '0.7', '1'])
            noError()
        })

        it('送出黑色後尚未採用之期間改黑色之飽和度與色相(不送出): 採用後為剛輸入者', async function() {
            await mount({ props: { value: '#000000' }, mode: 'delay' })
            await toHsva()
            await paste(7, '0.5')
            await leave()
            await paste(5, '0.4')
            await leave()
            await paste(4, '30')
            await leave()
            assert.deepEqual((await texts()).slice(4), ['30', '0.4', '0', '1'])
            assert.deepEqual(await log(), ['rgba(0, 0, 0, 0.5)'])
            await page.evaluate(() => window.adopt())
            await settle(page)
            assert.deepEqual((await texts()).slice(4), ['30', '0.4', '0', '0.5'])
            noError()
        })

        it('送出後尚未採用之期間改彩色之色相: 稍後才採用者仍為當時所送出之顏色', async function() {
            await mount({ props: { value: '#808080' }, mode: 'delay' })
            await toHsva()
            await paste(5, '0.9')
            await leave()
            await paste(4, '30')
            await leave()
            assert.deepEqual(await log(), ['rgba(128, 13, 13, 1)'])
            await page.evaluate(() => window.adopt())
            await settle(page)
            assert.deepEqual(await texts(), ['128', '13', '13', '1', '0', '0.9', '0.502', '1'])
            noError()
        })

        for (let [n, hue] of [[99, '30'], [100, '210']]) {

            it(`連續送出而皆未被採用, 其後採用者之後另有${n}次: 送出紀錄留最近100次, 色相為${hue === '30' ? '送出時者' : '目前者'}`, async function() {
                //送出紀錄之上限: 父層恆不採用者不無限累積
                await mount({ props: { value: '#336699' }, mode: 'delay' })
                await toHsva()
                await page.evaluate(async (m) => {
                    window.putAll([[4, '30'], [5, '0']])
                    for (let k = 1; k <= m; k++) { //同一輸入框於同一輪內只送出最後一次, 故逐幀各改一次
                        await new Promise((resolve) => requestAnimationFrame(resolve))
                        window.putAll([[7, `0.${String(k).padStart(3, '0')}`]])
                    }
                }, n)
                await settle(page)
                let rs = await log()
                assert.equal(rs.length, n + 2, '前提: 每次皆已送出')
                assert.equal(rs[1], 'rgba(153, 153, 153, 1)')
                assert.equal((await texts())[4], '210', '前提: 皆未被採用, 已回到送出前')
                await set({ value: 'rgba(153, 153, 153, 1)' })
                assert.deepEqual((await texts()).slice(4, 7), [hue, '0', '0.6']) //透明度之輸入框仍在輸入中而顯示所打者, 不比
                noError()
            })

        }

        it('採用後由外部改回送出前之顏色: 由value反算, 灰階沿用剛輸入之色相', async function() {
            await mount({ props: { value: '#336699' } })
            let texts0 = await texts()
            await toHsva()
            await paste(5, '0.9')
            await leave()
            assert.equal((await texts())[5], '0.9')
            await set({ value: '#336699' })
            assert.deepEqual(await texts(), texts0)

            await mount({ props: { value: '#808080' } })
            await paste(0, '100')
            await leave()
            await set({ value: '#808080' })
            assert.deepEqual(await texts(), ['128', '128', '128', '1', '180', '0', '0.502', '1'])
            noError()
        })

        it('採用後由外部改為另一顏色, 再改為曾送出之灰階: 沿用目前之色相, 不還原先前送出時者', async function() {
            await mount({ props: { value: '#336699' } })
            await toHsva()
            await paste(5, '0')
            await leave()
            assert.deepEqual(await log(), ['rgba(153, 153, 153, 1)'])
            assert.equal((await texts())[4], '210')
            await set({ value: '#ff0000' })
            await set({ value: 'rgba(153, 153, 153, 1)' })
            assert.deepEqual((await texts()).slice(4), ['0', '0', '0.6', '1'])
            noError()
        })

        it('以相同顏色之另一寫法採用: 灰階之色相不遺失', async function() {
            await mount({ props: { value: '#808080' } })
            let q = await page.evaluate(() => window.modeAt('HSVA'))
            await page.mouse.click(...q)
            await settle(page)
            await type(4, '30')
            await set({ value: 'rgb(128, 128, 128)' })
            await leave()
            assert.deepEqual((await texts()).slice(4), ['30', '0', '0.502', '1'])
            noError()
        })

    })


    describe('數值框之寬度', function() {

        //WIDE, 各框皆為最長文字之情形: 透明度與s、v之3位小數
        let WIDE = ['rgba(245, 25, 225, 0.898)', 'rgba(228, 228, 107, 0.533)']

        it('預設寬時全部通道之文字皆完整顯示, 8個框同寬', async function() {
            for (let value of WIDE) {
                await mount({ props: { value } })
                let rs = await page.evaluate(() => window.boxes())
                await page.mouse.click(...await page.evaluate(() => window.modeAt('HSVA')))
                await settle(page)
                rs = [...rs, ...await page.evaluate(() => window.boxes())]
                assert.equal(rs.length, 8)
                assert.ok(rs.filter((r) => r.text.length === 5).length >= 3, JSON.stringify(rs))
                assert.deepEqual(rs.map((r) => r.over), Array(8).fill(0), JSON.stringify(rs))
                assert.deepEqual([...new Set(rs.map((r) => r.width))], [48]) //inputTextWidth之預設值: 上述最長文字不溢出之最小整數寬
            }
            noError()
        })

        it('給inputTextWidth者照其值, 滑桿寬為其餘', async function() {
            await mount({ props: { value: C } })
            let w0 = (await page.evaluate(() => window.boxes()))[0].width
            let s0 = (await page.evaluate(() => window.barAt(0))).w
            for (let w of [38, 60]) {
                await set({ inputTextWidth: w })
                assert.equal((await page.evaluate(() => window.boxes()))[0].width, w)
                assert.equal((await page.evaluate(() => window.barAt(0))).w, s0 + w0 - w)
            }
            noError()
        })

    })

})
