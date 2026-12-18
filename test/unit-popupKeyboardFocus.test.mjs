import assert from 'assert'
import path from 'path'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'


//unit-popupKeyboardFocus: 鍵盤開啟彈窗之焦點處理模組(src/js/popupKeyboardFocus.mjs, 供WPopup使用)
//  規格(使用端Gitea #353同案之第1318項): 只限以鍵盤啟動而開啟者, 開啟後焦點移入內容第一個可聚焦處(無則內容容器), Tab與Shift+Tab於內容內循環,
//    關閉時焦點交回觸發層; 滑鼠、觸控、程式開啟者之焦點行為不變
//  模組以真瀏覽器(需真DOM焦點與可見性)直接呼叫, 時間以page.clock假時鐘推進; 環境變數W_SRC_DIR可改由他處之src打包(分辨力驗證用)


let NAME = 'unit-popupKeyboardFocus'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null


//setup, 於頁面建立: #other與#outside按鈕、觸發層#tr(內有按鈕#inner)、彈窗本體#panel(其第一子元素#box為內容容器), 與處理器window.kbf
//  cfg.content: 內容容器之innerHTML; cfg.wait: 等待上限(ms); cfg.triggerTabindex: 觸發層tabindex屬性(null為不帶); cfg.noTrigger: getTrigger回傳null
let setup = (cfg) => {
    let tabAttr = cfg.triggerTabindex === null ? '' : `tabindex="${cfg.triggerTabindex === undefined ? 0 : cfg.triggerTabindex}"`
    document.body.innerHTML = `
        <button id="other">other</button>
        <div id="tr" ${tabAttr}><button id="inner">inner</button><input id="text"></div>
        <div id="panel"><div id="box">${cfg.content === undefined ? '<button id="c1">c1</button><input id="c2"><a id="c3" href="#x">c3</a>' : cfg.content}</div></div>
        <button id="outside">outside</button>`
    window.state = { shown: false }
    window.kbf = window.createPopupKeyboardFocus({
        getTrigger: () => cfg.noTrigger ? null : document.querySelector('#tr'),
        getPanel: () => document.querySelector('#panel'),
        isShown: () => window.state.shown,
        getWaitTime: () => cfg.wait === undefined ? 100 : cfg.wait,
    })
    window.el = (id) => document.querySelector(`#${id}`)
    window.kd = (id, more = {}) => window.kbf.keydown({ key: 'Enter', target: window.el(id), ...more })
    window.ku = (key = 'Enter') => window.kbf.keyup({ key, target: window.el('tr') })
    window.ck = (id, detail = 0) => window.kbf.click({ detail, target: window.el(id) })
    window.show = () => {
        window.state.shown = true
        window.kbf.show()
    }
    window.hide = () => {
        window.state.shown = false
        window.kbf.hide()
    }
    window.ae = () => document.activeElement === document.body ? 'body' : document.activeElement.id
}


describe(NAME, function() {
    this.timeout(180000)

    let bundle = ''
    let browser = null
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/unit-entry-popupKeyboardFocus.mjs', { srcDir: SRC })
        browser = await launchBrowser()
    })
    after(async function() {
        if (browser) {
            await browser.close()
        }
        removeBundle(NAME)
    })

    let ctxs = []
    afterEach(async function() {
        for (let c of ctxs) {
            await c.close()
        }
        ctxs = []
    })

    //open, 開新頁並建立情境
    let open = async (cfg = {}) => {
        let { ctx, page } = await openPage(browser, bundle, { clock: true })
        ctxs.push(ctx)
        //凍結虛擬時刻, 僅由run推進, 使1000ms界線之判定不受實際耗時影響
        await page.clock.pauseAt(new Date(Date.now() + 60000))
        await page.evaluate(setup, cfg)
        return page
    }
    let run = async (page, ms = 0) => {
        await page.clock.runFor(ms)
    }
    let ae = async (page) => await page.evaluate(() => window.ae())
    //openByKey, 焦點於觸發層按下啟動鍵並顯示彈窗(未放開)
    let pressShow = async (page, key = 'Enter') => {
        await page.evaluate((k) => {
            window.el('tr').focus()
            window.kd('tr', { key: k })
            window.show()
        }, key)
    }

    describe('getTabbables', function() {

        it('依瀏覽器Tab順序列出可聚焦者, 排除disabled、tabindex=-1、隱藏、inert、無href之連結與hidden輸入框; 可編輯區未給tabindex者納入', async function() {
            let page = await open({ content: '<button id="a">a</button><button id="b" disabled>b</button><div id="c" tabindex="-1">c</div><button id="d" style="display:none">d</button><button id="e" style="visibility:hidden">e</button><div inert><button id="f">f</button></div><a id="g">g</a><input id="h" type="hidden"><div id="i" contenteditable="true">i</div><div id="j" tabindex="2">j</div><div id="k" tabindex="1">k</div><select id="l"><option>1</option></select><textarea id="m"></textarea><div id="n" tabindex="0">n</div><fieldset disabled><input id="o"></fieldset><div id="p" contenteditable="false">p</div><div id="q" contenteditable="true" tabindex="-1">q</div>' })
            let ids = await page.evaluate(() => window.getTabbables(window.el('box')).map((e) => e.id))
            assert.deepStrictEqual(ids, ['k', 'j', 'a', 'i', 'l', 'm', 'n'])
            assert.deepStrictEqual(await page.evaluate(() => window.getTabbables(null)), [], '無root回傳空陣列')
        })

        it('同name且同form之radio為一組只列一個(已勾選者, 無勾選者取第一個); 無name、不同name、不同form者各自列出', async function() {
            let page = await open({ content: '<input type="radio" name="g" id="a1"><input type="radio" name="g" id="a2"><input type="radio" name="h" id="b1"><input type="radio" name="h" id="b2" checked><input type="radio" id="n1"><input type="radio" id="n2"><form><input type="radio" name="g" id="f1"><input type="radio" name="g" id="f2"></form><input type="checkbox" name="g" id="c1"><input type="checkbox" name="g" id="c2">' })
            let ids = await page.evaluate(() => window.getTabbables(window.el('box')).map((e) => e.id))
            assert.deepStrictEqual(ids, ['a1', 'b2', 'n1', 'n2', 'f1', 'c1', 'c2'])
        })

    })

    describe('isTextEntry', function() {

        it('文字類輸入為true, 按鈕與勾選類為false', async function() {
            let page = await open()
            let r = await page.evaluate(() => {
                let mk = (tag, type) => {
                    let e = document.createElement(tag)
                    if (type) {
                        e.setAttribute('type', type)
                    }
                    document.body.appendChild(e)
                    return window.isTextEntry(e)
                }
                let edit = document.createElement('div')
                edit.contentEditable = 'true'
                document.body.appendChild(edit)
                return {
                    text: ['text', 'password', 'email', 'number', 'search', ''].map((t) => mk('input', t)),
                    nonText: ['button', 'submit', 'reset', 'checkbox', 'radio', 'image', 'file', 'color', 'range'].map((t) => mk('input', t)),
                    textarea: mk('textarea'),
                    select: mk('select'),
                    editable: window.isTextEntry(edit),
                    div: mk('div'),
                    button: mk('button'),
                    none: window.isTextEntry(null),
                    plain: window.isTextEntry({}),
                }
            })
            assert.deepStrictEqual(r.text, [true, true, true, true, true, true])
            assert.deepStrictEqual(r.nonText, [false, false, false, false, false, false, false, false, false])
            assert.deepStrictEqual([r.textarea, r.select, r.editable, r.div, r.button, r.none, r.plain], [true, true, true, false, false, false, false])
        })

    })

    describe('鍵盤啟動之判定與移焦', function() {

        it('觸發層按Enter開啟: 按住期間焦點不移動, 放開後移至內容第一個可聚焦處', async function() {
            let page = await open()
            await pressShow(page)
            await run(page, 500)
            assert.strictEqual(await ae(page), 'tr', '啟動鍵未放開')
            await page.evaluate(() => window.ku())
            await run(page, 50)
            assert.strictEqual(await ae(page), 'c1')
        })

        it('空白鍵(含舊名Spacebar)與Enter相同; 其他鍵之keyup不放行', async function() {
            for (let key of [' ', 'Spacebar']) {
                let page = await open()
                await pressShow(page, key)
                await page.evaluate(() => window.ku('a'))
                await run(page, 50)
                assert.strictEqual(await ae(page), 'tr', `${key}: 非啟動鍵之keyup不移焦`)
                await page.evaluate((k) => window.ku(k), key)
                await run(page, 50)
                assert.strictEqual(await ae(page), 'c1', `${key}: 放開後移焦`)
            }
        })

        it('啟動鍵已放開才顯示(v-model非同步): 顯示時即移焦', async function() {
            let page = await open()
            await page.evaluate(() => {
                window.el('tr').focus()
                window.kd('tr')
                window.ku()
            })
            await run(page, 300)
            await page.evaluate(() => window.show())
            await run(page, 50)
            assert.strictEqual(await ae(page), 'c1')
        })

        it('放開後超過1000ms才顯示者不視為鍵盤開啟, 未超過者(含恰1000ms)仍視為', async function() {
            for (let [ms, expected] of [[999, 'c1'], [1000, 'c1'], [1001, 'tr']]) {
                let page = await open()
                await page.evaluate(() => {
                    window.el('tr').focus()
                    window.kd('tr')
                    window.ku()
                })
                await run(page, ms)
                await page.evaluate(() => window.show())
                await run(page, 50)
                assert.strictEqual(await ae(page), expected, `${ms}ms`)
            }
        })

        it('啟動鍵按住超過1000ms仍有效', async function() {
            let page = await open()
            await page.evaluate(() => {
                window.el('tr').focus()
                window.kd('tr')
            })
            await run(page, 5000)
            await page.evaluate(() => window.show())
            await page.evaluate(() => window.ku())
            await run(page, 50)
            assert.strictEqual(await ae(page), 'c1')
        })

        it('帶修飾鍵(Alt、Ctrl、Meta)或組字中不視為啟動', async function() {
            for (let more of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }, { isComposing: true }]) {
                let page = await open()
                await page.evaluate((m) => {
                    window.el('tr').focus()
                    window.kd('tr', m)
                    window.show()
                    window.ku()
                }, more)
                await run(page, 200)
                assert.strictEqual(await ae(page), 'tr', JSON.stringify(more))
            }
        })

        it('於文字輸入框按Enter或空白鍵不視為啟動(打字開啟之建議清單不搶焦點)', async function() {
            let page = await open()
            await page.evaluate(() => {
                window.el('text').focus()
                window.kd('text', { key: ' ' })
                window.show()
                window.ku(' ')
            })
            await run(page, 200)
            assert.strictEqual(await ae(page), 'text')
        })

        it('啟動後按其他鍵、或以指標按下, 即取消啟動', async function() {
            for (let act of ['other', 'pointer']) {
                let page = await open()
                await page.evaluate((a) => {
                    window.el('tr').focus()
                    window.kd('tr')
                    window.ku()
                    if (a === 'other') {
                        window.kbf.keydown({ key: 'ArrowDown', target: window.el('tr') })
                    }
                    else {
                        window.kbf.pointerdown({})
                    }
                    window.show()
                }, act)
                await run(page, 200)
                assert.strictEqual(await ae(page), 'tr', act)
            }
        })

        it('彈窗已顯示時按Enter不記錄啟動', async function() {
            let page = await open()
            await page.evaluate(() => {
                window.el('tr').focus()
                window.state.shown = true
                window.kd('tr')
                window.ku()
                window.state.shown = false
                window.show()
            })
            await run(page, 200)
            assert.strictEqual(await ae(page), 'tr')
        })

        it('顯示時焦點已在觸發層以外之可聚焦元素者不移焦; 焦點於body者視為鍵盤開啟', async function() {
            let page = await open()
            await page.evaluate(() => {
                window.el('tr').focus()
                window.kd('tr')
                window.ku()
                window.el('other').focus()
                window.show()
            })
            await run(page, 200)
            assert.strictEqual(await ae(page), 'other')
            await page.evaluate(() => {
                window.el('other').blur()
                window.hide()
            })
            assert.strictEqual(await ae(page), 'body', '未視為鍵盤開啟者關閉時不交回')
            let page2 = await open()
            await page2.evaluate(() => {
                window.el('tr').focus()
                window.kd('tr')
                window.ku()
                window.el('tr').blur()
                window.show()
            })
            await run(page2, 200)
            assert.strictEqual(await ae(page2), 'c1')
        })

        it('click: detail為0且焦點在觸發層內視為鍵盤啟動, 滑鼠click(detail 1)、焦點在外、點在文字框、彈窗已顯示者皆否', async function() {
            let page = await open()
            await page.evaluate(() => {
                window.el('inner').focus()
                window.ck('inner', 0)
                window.show()
            })
            await run(page, 50)
            assert.strictEqual(await ae(page), 'c1', '鍵盤click')

            for (let [name, fn] of [['mouse', 'detail1'], ['outside', 'outside'], ['text', 'text'], ['shown', 'shown']]) {
                let p = await open()
                await p.evaluate((f) => {
                    window.el('inner').focus()
                    if (f === 'detail1') {
                        window.kd('inner')
                        window.ck('inner', 1)
                    }
                    else if (f === 'outside') {
                        window.el('other').focus()
                        window.ck('inner', 0)
                        window.el('inner').focus()
                    }
                    else if (f === 'text') {
                        window.ck('text', 0)
                    }
                    else {
                        window.state.shown = true
                        window.ck('inner', 0)
                        window.state.shown = false
                    }
                    window.show()
                }, fn)
                await run(p, 200)
                assert.strictEqual(await ae(p), 'inner', name)
            }
        })

        it('click啟動亦有1000ms時限: 超過後才顯示者不視為鍵盤開啟', async function() {
            let page = await open()
            await page.evaluate(() => {
                window.el('inner').focus()
                window.ck('inner', 0)
            })
            await run(page, 1001)
            await page.evaluate(() => window.show())
            await run(page, 50)
            assert.strictEqual(await ae(page), 'inner')
        })

        it('移焦排程中隱藏後又以鍵盤重開: 舊排程不生效, 啟動鍵放開前不移焦', async function() {
            let page = await open()
            await pressShow(page)
            await page.evaluate(() => {
                window.ku()
                window.hide()
                window.el('tr').focus()
                window.kd('tr')
                window.show()
            })
            await run(page, 200)
            assert.strictEqual(await ae(page), 'tr')
            await page.evaluate(() => window.ku())
            await run(page, 50)
            assert.strictEqual(await ae(page), 'c1')
        })

        it('移焦、移至內容容器與交回觸發層皆不捲動頁面', async function() {
            let top = () => window.scrollY
            for (let content of [undefined, '<span>text</span>']) {
                let page = await open({ content })
                await page.evaluate(() => {
                    window.el('panel').style.cssText = 'position:absolute; top:3000px'
                })
                await pressShow(page)
                await page.evaluate(() => window.ku())
                await run(page, 400)
                assert.strictEqual(await ae(page), content ? 'box' : 'c1')
                assert.strictEqual(await page.evaluate(top), 0, `移焦(${content ? '容器' : '首項'})`)
            }
            for (let [triggerTabindex, expected] of [[0, 'tr'], [null, 'inner']]) {
                let page = await open({ triggerTabindex })
                await pressShow(page)
                await page.evaluate(() => window.ku())
                await run(page, 400)
                await page.evaluate(() => {
                    window.el('tr').style.cssText = 'position:absolute; top:3000px'
                    window.scrollTo(0, 0)
                    window.hide()
                })
                assert.strictEqual(await ae(page), expected)
                assert.strictEqual(await page.evaluate(top), 0, `交回(${expected})`)
            }
        })

        it('原生按鈕按Enter(keydown→click→顯示→keyup): 放開前不移焦', async function() {
            let page = await open()
            await page.evaluate(() => {
                window.el('inner').focus()
                window.kd('inner')
                window.ck('inner', 0)
                window.show()
            })
            await run(page, 500)
            assert.strictEqual(await ae(page), 'inner')
            await page.evaluate(() => window.ku())
            await run(page, 50)
            assert.strictEqual(await ae(page), 'c1')
        })

        it('內容元素晚於顯示才出現: 於等待上限內仍移至該元素', async function() {
            let page = await open({ content: '<span id="s">loading</span>', wait: 300 })
            await pressShow(page)
            await page.evaluate(() => window.ku())
            await run(page, 100)
            await page.evaluate(() => {
                window.el('box').innerHTML = '<button id="late">late</button>'
            })
            await run(page, 100)
            assert.strictEqual(await ae(page), 'late')
        })

        it('等待上限內無可聚焦元素: 移至內容容器(補tabindex=-1與輪廓樣式類), 超過上限前不移', async function() {
            let page = await open({ content: '<span>text only</span>', wait: 200 })
            await pressShow(page)
            await page.evaluate(() => window.ku())
            await run(page, 150)
            assert.strictEqual(await ae(page), 'tr', '上限內')
            await run(page, 100)
            assert.strictEqual(await ae(page), 'box')
            let r = await page.evaluate(() => [window.el('box').getAttribute('tabindex'), window.el('box').classList.contains('WPopupContentFocus')])
            assert.deepStrictEqual(r, ['-1', true])
        })

        it('等待上限之界線: 上限前一毫秒焦點仍在觸發層, 到達上限即移至內容容器', async function() {
            let page = await open({ content: '<span>text only</span>', wait: 200 })
            await pressShow(page)
            await page.evaluate(() => window.ku())
            await run(page, 199)
            assert.strictEqual(await ae(page), 'tr', '上限前')
            await run(page, 1)
            assert.strictEqual(await ae(page), 'box', '到達上限')
        })

        it('彈窗本體尚無內容容器: 鍵盤開啟後焦點留在觸發層, 不拋錯', async function() {
            let page = await open({ wait: 100 })
            let errors = []
            page.on('pageerror', (e) => errors.push(e.message))
            await page.evaluate(() => window.el('box').remove())
            await pressShow(page)
            await page.evaluate(() => window.ku())
            await run(page, 300)
            assert.strictEqual(await ae(page), 'tr')
            assert.deepStrictEqual(errors, [])
        })

        it('內容已自行取得焦點者不另移', async function() {
            let page = await open()
            await pressShow(page)
            await page.evaluate(() => {
                window.el('c2').focus()
                window.ku()
            })
            await run(page, 200)
            assert.strictEqual(await ae(page), 'c2')
        })

        it('內容於顯示事件前已自行取得焦點(如掛載時focus): 不另移焦, Tab仍於內容內循環, 關閉時交回觸發層', async function() {
            let page = await open()
            await page.evaluate(() => {
                window.el('tr').focus()
                window.kd('tr')
                window.el('c2').focus()
                window.show()
                window.ku()
            })
            await run(page, 400)
            assert.strictEqual(await ae(page), 'c2')
            let r = await page.evaluate(() => {
                window.el('c3').focus()
                let ok = window.el('c3').dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
                return [!ok, window.ae()]
            })
            assert.deepStrictEqual(r, [true, 'c1'])
            await page.evaluate(() => window.hide())
            assert.strictEqual(await ae(page), 'tr')
        })

        it('程式呼叫click()(isTrusted為false)不視為鍵盤啟動, 且不取消先前之鍵盤啟動', async function() {
            let page = await open()
            await page.evaluate(() => {
                window.el('inner').focus()
                window.kbf.click({ detail: 0, isTrusted: false, target: window.el('inner') })
                window.show()
            })
            await run(page, 200)
            assert.strictEqual(await ae(page), 'inner', '只有程式click')

            let p2 = await open()
            await p2.evaluate(() => {
                window.el('inner').focus()
                window.kd('inner')
                window.kbf.click({ detail: 1, isTrusted: false, target: window.el('inner') })
                window.show()
                window.ku()
            })
            await run(p2, 200)
            assert.strictEqual(await ae(p2), 'c1', 'Enter後之程式click不取消')
        })

        it('移焦前使用者已移往他處者不搶回; 顯示中已轉隱藏者不移焦', async function() {
            let page = await open()
            await pressShow(page)
            await page.evaluate(() => {
                window.el('other').focus()
                window.ku()
            })
            await run(page, 200)
            assert.strictEqual(await ae(page), 'other')

            let p2 = await open()
            await pressShow(p2)
            await p2.evaluate(() => {
                window.ku()
                window.state.shown = false
            })
            await run(p2, 200)
            assert.strictEqual(await ae(p2), 'tr')
        })

        it('移焦排程中隱藏或銷毀: 不再移焦', async function() {
            for (let f of ['hide', 'destroy']) {
                let page = await open()
                await pressShow(page)
                await page.evaluate((m) => {
                    window.ku()
                    if (m === 'hide') {
                        window.kbf.hide()
                    }
                    else {
                        window.kbf.destroy()
                    }
                }, f)
                await run(page, 200)
                assert.strictEqual(await ae(page), 'tr', f)
            }
        })

    })

    describe('Tab於內容內循環', function() {

        //openContent, 以鍵盤開啟並完成移焦
        let openContent = async (cfg) => {
            let page = await open(cfg)
            await pressShow(page)
            await page.evaluate(() => window.ku())
            await run(page, 400)
            return page
        }
        //tab, 於焦點元素派發Tab之keydown(瀏覽器不因派發之事件移焦, 僅處理器移焦), 回傳是否被攔下與落點
        let tab = async (page, more = {}) => {
            return await page.evaluate((m) => {
                let ev = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true, ...m })
                if (m.prevented) {
                    ev.preventDefault()
                }
                let t = document.activeElement
                let ok = t.dispatchEvent(ev)
                return { prevented: !ok, at: window.ae() }
            }, more)
        }

        it('末項Tab繞回首項, 首項Shift+Tab繞至末項, 中間項交由瀏覽器(不攔)', async function() {
            let page = await openContent()
            assert.strictEqual(await ae(page), 'c1')
            assert.deepStrictEqual(await tab(page, { shiftKey: true }), { prevented: true, at: 'c3' })
            assert.deepStrictEqual(await tab(page), { prevented: true, at: 'c1' })
            assert.deepStrictEqual(await tab(page), { prevented: false, at: 'c1' }, '首項按Tab交由瀏覽器')
            await page.evaluate(() => window.el('c2').focus())
            assert.deepStrictEqual(await tab(page), { prevented: false, at: 'c2' })
            assert.deepStrictEqual(await tab(page, { shiftKey: true }), { prevented: false, at: 'c2' })
        })

        it('內容含正整數tabindex者: 每次Tab與Shift+Tab皆由處理器依內容之順序循環(不交由瀏覽器之全頁順序)', async function() {
            let page = await openContent({ content: '<button id="a">a</button><div id="p" tabindex="1">p</div><button id="b">b</button>' })
            assert.strictEqual(await ae(page), 'p')
            assert.deepStrictEqual(await tab(page), { prevented: true, at: 'a' })
            assert.deepStrictEqual(await tab(page), { prevented: true, at: 'b' })
            assert.deepStrictEqual(await tab(page), { prevented: true, at: 'p' })
            assert.deepStrictEqual(await tab(page, { shiftKey: true }), { prevented: true, at: 'b' })
            assert.deepStrictEqual(await tab(page, { shiftKey: true }), { prevented: true, at: 'a' })
        })

        it('同組radio視為同一停駐點: 焦點在組內任一者時依該停駐點判定首末', async function() {
            let page = await openContent({ content: '<input type="radio" name="g" id="r1"><input type="radio" name="g" id="r2"><button id="x">x</button>' })
            assert.strictEqual(await ae(page), 'r1')
            assert.deepStrictEqual(await tab(page), { prevented: false, at: 'r1' }, '其後尚有停駐點')
            await page.evaluate(() => window.el('r2').focus())
            assert.deepStrictEqual(await tab(page, { shiftKey: true }), { prevented: true, at: 'x' }, '組為首項')
            assert.deepStrictEqual(await tab(page), { prevented: true, at: 'r1' }, '末項繞回組之停駐者')

            let p2 = await openContent({ content: '<input type="radio" name="g" id="r1"><input type="radio" name="g" id="r2">' })
            await p2.evaluate(() => window.el('r2').focus())
            assert.deepStrictEqual(await tab(p2), { prevented: true, at: 'r1' }, '只有一組: 不離開內容')
        })

        it('焦點在非停駐元素(tabindex=-1)時, 依文件順序取下一個或上一個, 無則繞回', async function() {
            let page = await openContent({ content: '<button id="a">a</button><div id="m" tabindex="-1">m</div><button id="b">b</button><div id="z" tabindex="-1">z</div>' })
            await page.evaluate(() => window.el('m').focus())
            assert.deepStrictEqual(await tab(page), { prevented: true, at: 'b' })
            await page.evaluate(() => window.el('m').focus())
            assert.deepStrictEqual(await tab(page, { shiftKey: true }), { prevented: true, at: 'a' })
            await page.evaluate(() => window.el('z').focus())
            assert.deepStrictEqual(await tab(page), { prevented: true, at: 'a' }, '其後無停駐點: 繞回首項')
            await page.evaluate(() => window.el('z').focus())
            assert.deepStrictEqual(await tab(page, { shiftKey: true }), { prevented: true, at: 'b' })

            let p2 = await openContent({ content: '<div id="y" tabindex="-1">y</div><button id="a">a</button><button id="b">b</button>' })
            await p2.evaluate(() => window.el('y').focus())
            assert.deepStrictEqual(await tab(p2, { shiftKey: true }), { prevented: true, at: 'b' }, '其前無停駐點: 繞至末項')
        })

        it('內容容器取得焦點而內無可聚焦元素: Tab與Shift+Tab皆停在原處', async function() {
            let page = await openContent({ content: '<span>text</span>' })
            assert.strictEqual(await ae(page), 'box')
            assert.deepStrictEqual(await tab(page), { prevented: true, at: 'box' })
            assert.deepStrictEqual(await tab(page, { shiftKey: true }), { prevented: true, at: 'box' })
        })

        it('帶修飾鍵、已被內容自行處理(defaultPrevented)或非Tab鍵者不處理', async function() {
            let page = await openContent()
            await page.evaluate(() => window.el('c3').focus())
            for (let more of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }]) {
                assert.deepStrictEqual(await tab(page, more), { prevented: false, at: 'c3' }, JSON.stringify(more))
            }
            assert.deepStrictEqual(await tab(page, { prevented: true }), { prevented: true, at: 'c3' }, '焦點不動')
            assert.deepStrictEqual(await tab(page, { key: 'ArrowDown' }), { prevented: false, at: 'c3' })
        })

        it('關閉或銷毀後不再攔Tab', async function() {
            for (let f of ['hide', 'destroy']) {
                let page = await openContent()
                await page.evaluate((m) => {
                    window.state.shown = false
                    if (m === 'hide') {
                        window.kbf.hide()
                    }
                    else {
                        window.kbf.destroy()
                    }
                    window.el('c3').focus()
                }, f)
                assert.deepStrictEqual(await tab(page), { prevented: false, at: 'c3' }, f)
            }
        })

    })

    describe('關閉時焦點交回觸發層', function() {

        let openContent = async (cfg) => {
            let page = await open(cfg)
            await pressShow(page)
            await page.evaluate(() => window.ku())
            await run(page, 400)
            return page
        }

        it('焦點在內容內或已落至body者交回觸發層', async function() {
            let page = await openContent()
            await page.evaluate(() => window.hide())
            assert.strictEqual(await ae(page), 'tr')

            let p2 = await openContent()
            await p2.evaluate(() => {
                window.el('box').innerHTML = ''
                window.hide()
            })
            assert.strictEqual(await ae(p2), 'tr')
        })

        it('使用者已移往他處者不搶回', async function() {
            let page = await openContent()
            await page.evaluate(() => {
                window.el('other').focus()
                window.hide()
            })
            assert.strictEqual(await ae(page), 'other')
        })

        it('非鍵盤開啟者關閉時焦點不動', async function() {
            let page = await open()
            await page.evaluate(() => {
                window.el('tr').focus()
                window.show()
                window.el('c1').focus()
                window.hide()
            })
            assert.strictEqual(await ae(page), 'c1')
        })

        it('觸發層不可聚焦時改聚焦其內之元素; 無觸發層時不處理', async function() {
            let page = await openContent({ triggerTabindex: null })
            await page.evaluate(() => window.hide())
            assert.strictEqual(await ae(page), 'inner')

            let p2 = await open({ noTrigger: true })
            await p2.evaluate(() => {
                window.kbf.hide()
            })
            assert.strictEqual(await ae(p2), 'body')
        })

    })

})
