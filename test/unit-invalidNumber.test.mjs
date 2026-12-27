import path from 'path'
import fs from 'fs'
import assert from 'assert/strict'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'
import settlePage from './tools/settlePage.mjs'
import { ITEMS, CASES, DRAGS, mount, htmls, rectOf, dragOf } from './tools/numberPlain.mjs'


//unit-invalidNumber: 收數值參數之10個元件, 於無效值時視同未給而取宣告預設(numOr), 有效值之輸出則與改動前逐字相同
//  真瀏覽器(headless)掛載, 見test/tools/e2e-entry-invalidNumber.mjs; 情境與操作見test/tools/numberPlain.mjs
//  基準test/tools/fixture-numberPlain.json由改動前之src打包紀錄(test/tools/genPlainFixtures.mjs)
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(改動前副本、變異副本)


let NAME = 'unit-invalidNumber'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null
let FIXTURE = JSON.parse(fs.readFileSync('test/tools/fixture-numberPlain.json', 'utf8'))


//BADS, 無效值
let BADS = [null, undefined, '', ' ', true, NaN, Infinity, 'abc', -Infinity, '0x10', {}, []]


//PARAMS, [元件, 其他props, 參數, 無效時所取之值, 一個有效值]; 有效值之畫面須與預設不同
let PARAMS = [
    ['WProgressBar', {}, 'value', 0, 33],
    ['WProgressBar', { enableIconWaiting: false }, 'value', 0, 33],
    ['WProgressCircle', {}, 'value', 0, 33],
    ['WSlider', {}, 'value', 0, 37],
    ['WSlider', { value: 30 }, 'valueMin', 0, 12],
    ['WSlider', { value: 30 }, 'valueMax', 100, 70],
    ['WSlider', { value: 30 }, 'valueStep', 1, 7],
    ['WColorPickAlpha', {}, 'value', 1, 0.37],
    ['WPickSurface', { locTop: 5 }, 'locLeft', 0, 50.5],
    ['WPickSurface', { axis: 'xy', locLeft: 5 }, 'locTop', 0, 12],
    ['WPanelDivideHorizontal', {}, 'ratio', 0.5, 0.3],
    ['WPanelDivideHorizontal', { ratio: 0.1 }, 'ratioMin', 0, 0.2],
    ['WPanelDivideHorizontal', { ratio: 0.9 }, 'ratioMax', 1, 0.7],
    ['WPanelDivideVertical', {}, 'ratio', 0.5, 0.3],
    ['WPanelDivideVertical', { ratio: 0.1 }, 'ratioMin', 0, 0.2],
    ['WPanelDivideVertical', { ratio: 0.9 }, 'ratioMax', 1, 0.7],
]
for (let comp of ['WPanelDivideHorizontalTriple', 'WPanelDivideVerticalTriple']) {
    PARAMS.push([comp, {}, 'ratio1', 1 / 3, 0.2])
    PARAMS.push([comp, {}, 'ratio2', 2 / 3, 0.9])
    PARAMS.push([comp, { ratio1: 0.05 }, 'ratio1Min', 0, 0.1])
    PARAMS.push([comp, { ratio1: 0.6 }, 'ratio1Max', 1, 0.4])
    PARAMS.push([comp, { ratio2: 0.4 }, 'ratio2Min', 0, 0.7])
    PARAMS.push([comp, { ratio2: 0.95 }, 'ratio2Max', 1, 0.85])
}


describe(NAME, function() {
    this.timeout(60000)

    let bundle = null
    let browser = null
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-invalidNumber.mjs', { srcDir: SRC })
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


    describe('有效值: 輸出與改動前逐字相同', function() {

        for (let name of Object.keys(CASES)) {
            it(`${name}: ${CASES[name].length}種有效值(含端點與超界)之HTML`, async function() {
                await mount(page, CASES[name])
                let hs = await htmls(page)
                assert.equal(hs.length, FIXTURE.html[name].length)
                hs.forEach((h, i) => {
                    assert.equal(h, FIXTURE.html[name][i], JSON.stringify(CASES[name][i].props))
                })
                assert.deepEqual(logs, { warn: [], error: [], pageerror: [], external: [] })
            })
        }

        DRAGS.forEach((d, i) => {
            it(`${d.comp}拖曳(${JSON.stringify(d.props)}): 事件與放開後之HTML`, async function() {
                let r = await dragOf(page, d)
                assert.deepEqual(r.log, FIXTURE.drags[i].log)
                assert.equal(r.html, FIXTURE.drags[i].html)
                assert.deepEqual(logs, { warn: [], error: [], pageerror: [], external: [] })
            })
        })

    })


    //noError, 除Vue之prop型別檢查(給予者之型別不符, 原即有之)外無任何警告與錯誤
    let noError = () => {
        assert.deepEqual({ ...logs, error: logs.error.filter((c) => !c.includes('Invalid prop')) }, { warn: [], error: [], pageerror: [], external: [] })
    }

    //apply, 依序改寫各實例之props並等靜止
    let apply = async (list) => {
        await page.evaluate((q) => {
            q.forEach((o, i) => window.setProps(i, o))
        }, list)
        await settlePage(page)
    }

    let events = () => page.evaluate(() => window.log)

    let fmt = (v) => (typeof v === 'number' || v === undefined ? String(v) : JSON.stringify(v))


    describe('無效值: 視同未給而取宣告預設, 不發出事件', function() {

        PARAMS.forEach(([comp, base, key, def, good]) => {
            it(`${comp}(${JSON.stringify(base)})之${key}: 初始即無效、有效改無效、無效改有效, 以及數字字串`, async function() {
                let one = (v) => ({ comp, props: { ...base, [key]: v } })

                //基準: 明給預設值與有效值, 兩者畫面須不同, 否則以下比對無分辨力; 不給亦同明給預設值
                await mount(page, [one(def), one(good), { comp, props: base }, one(String(good))])
                let [hd, hg, hn, hs] = await htmls(page)
                assert.notEqual(hd, hg)
                assert.equal(hn, hd)
                assert.equal(hs, hg, 'numeric string')

                //初始即無效; 首個實例全程給有效值, 供以下比對執行中之改變(執行中更新時行內樣式各屬性之次序可與初次繪製不同, 故不與初次繪製者比)
                await mount(page, [one(def), ...BADS.map(one)])
                let check = async (msg) => {
                    let [ref, ...hs] = await htmls(page)
                    hs.forEach((h, i) => {
                        assert.equal(h, ref, `${msg} ${fmt(BADS[i])}`)
                    })
                    return ref
                }
                assert.equal(await check('initial'), hd)

                //無效改有效, 再改無效
                await apply([good, ...BADS.map(() => good)].map((v) => ({ [key]: v })))
                assert.notEqual(await check('to valid from'), hd)
                await apply([def, ...BADS].map((v) => ({ [key]: v })))
                await check('to invalid')

                assert.deepEqual(await events(), [])
                noError()
            })
        })

        it('WProgressBar: 無效時顯示等待圖示; 不顯示等待圖示時文字為0.0%', async function() {
            await mount(page, BADS.map((value) => ({ comp: 'WProgressBar', props: { value, enableIconWaiting: false } })).concat(BADS.map((value) => ({ comp: 'WProgressBar', props: { value } }))))
            let rs = await page.evaluate(() => window.vm.list.map((c, i) => {
                let e = document.getElementById(`n${i}`)
                return `${e.textContent.trim()}/${e.querySelectorAll('svg').length}`
            }))
            assert.deepEqual(rs, [...BADS.map(() => '0.0%/0'), ...BADS.map(() => '/1')])
        })

        it('WProgressCircle: 無效時文字為0%, 有效而超界者文字照舊', async function() {
            await mount(page, [...BADS, 150, -20].map((value) => ({ comp: 'WProgressCircle', props: { value } })))
            let rs = await page.evaluate(() => window.vm.list.map((c, i) => document.getElementById(`n${i}`).textContent.trim()))
            assert.deepEqual(rs, [...BADS.map(() => '0%'), '150%', '-20%'])
        })

    })


    describe('WSlider: 範圍與間隔之退化情形', function() {

        //look, 第i個滑桿之球中心位置(軌道寬之比例)與提示文字
        let look = (i = 0) => page.evaluate((n) => {
            let e = document.getElementById(`n${n}`).firstElementChild
            let track = e.querySelector('[style*="overflow"]').getBoundingClientRect()
            let ball = e.querySelector('.ts.bs')
            let left = parseFloat(ball.parentElement.style.left) + parseFloat(ball.style.width) / 2
            return { at: Math.round(left / track.width * 1000) / 1000, text: e.querySelector('.WPopperFix').textContent.trim() }
        }, i)

        it('value無效時取0再夾到兩端之間, 含反向範圍', async function() {
            let list = [
                [{ valueMin: 10, valueMax: 20 }, { at: 0, text: '10' }],
                [{ valueMin: -20, valueMax: -10 }, { at: 1, text: '-10' }],
                [{ valueMin: -10, valueMax: 10 }, { at: 0.5, text: '0' }],
                [{ valueMin: 100, valueMax: 0 }, { at: 1, text: '0' }],
                [{ valueMin: 100, valueMax: 50 }, { at: 1, text: '50' }],
            ]
            await mount(page, list.map(([props]) => ({ comp: 'WSlider', props: { ...props, value: 'abc' } })))
            for (let i = 0; i < list.length; i++) {
                assert.deepEqual(await look(i), list[i][1], JSON.stringify(list[i][0]))
            }
            assert.deepEqual(await events(), [])
        })

        it('上下限為數字字串時與同值之數字相同', async function() {
            let list = [{ value: 15, valueMin: 10, valueMax: 20 }, { value: '15', valueMin: '10', valueMax: '20', valueStep: '1' }]
            await mount(page, list.map((props) => ({ comp: 'WSlider', props })))
            let [a, b] = await htmls(page)
            assert.equal(b, a)
            assert.deepEqual(await look(1), { at: 0.5, text: '15' })
        })

        for (let step of [0, '0', null, 'abc']) {
            it(`valueStep為${JSON.stringify(step)}時間隔為1: 顯示該值, 拖曳可改變`, async function() {
                let base = await dragOf(page, { comp: 'WSlider', props: { value: 20, valueStep: 1 }, from: [0.6, 0.5], to: [[0.9, 0.5], [0.33, 0.5]] })
                assert.equal(new Set(base.log.map((e) => e.v)).size, 3)
                let r = await dragOf(page, { comp: 'WSlider', props: { value: 20, valueStep: step }, from: [0.6, 0.5], to: [[0.9, 0.5], [0.33, 0.5]] })
                assert.deepEqual(r.log, base.log)
                assert.equal(r.html, base.html)
                await mount(page, [{ comp: 'WSlider', props: { value: 37, valueStep: step } }])
                assert.deepEqual(await look(), { at: 0.37, text: '37' })
            })
        }

        for (let value of [5, 0, 9, null]) {
            it(`兩端皆為5而value為${value}: 球在最左、顯示5, 拖曳發出5且球不動`, async function() {
                await mount(page, [{ comp: 'WSlider', props: { value, valueMin: 5, valueMax: 5 } }])
                assert.deepEqual(await look(), { at: 0, text: '5' })
                assert.equal(/NaN|undefined|null/.test((await htmls(page))[0]), false)
                let q = await rectOf(page, 0)
                await page.mouse.move(q.x + q.w * 0.7, q.y + q.h / 2)
                await page.mouse.down()
                await page.mouse.move(q.x + q.w * 0.9, q.y + q.h / 2)
                await settlePage(page)
                assert.deepEqual(await look(), { at: 0, text: '5' })
                await page.mouse.up()
                await settlePage(page)
                assert.deepEqual(await look(), { at: 0, text: '5' })
                let vs = (await events()).map((e) => `${e.name}:${e.v}`)
                assert.ok(vs.length >= 1)
                assert.deepEqual([...new Set(vs)], ['input:5'])
                noError()
            })
        }

        it('上下限無效時拖曳所發之值同預設範圍', async function() {
            let d = { comp: 'WSlider', props: { value: 20 }, from: [0.6, 0.5], to: [[0.9, 0.5], [0.33, 0.5]] }
            let base = await dragOf(page, d)
            for (let bad of [null, 'abc', Infinity]) {
                let r = await dragOf(page, { ...d, props: { value: 20, valueMin: bad, valueMax: bad, valueStep: bad } })
                assert.deepEqual(r.log, base.log, fmt(bad))
            }
        })

    })


    describe('WSegmentsVertical: 無效之項目與兩端', function() {

        //view, 各區塊(位置、高、底色、框色)、文字插槽(索引:文字)、標籤文字與刻度數
        let view = (i = 0) => page.evaluate((n) => {
            let plot = document.getElementById(`n${n}`).querySelector('[style*="position: relative"]')
            let kids = Array.from(plot.children)
            let labels = kids.filter((e) => e.style.transform.includes('calc'))
            let ticks = kids.filter((e) => e.firstElementChild && e.firstElementChild.style.borderTopStyle === 'solid' && e.children.length === 1 && !e.firstElementChild.children.length && !e.textContent.trim())
            let blocks = kids.filter((e) => e.style.height !== '' && e.style.border !== '')
            return {
                blocks: blocks.map((e) => [e.style.top, e.style.height, e.style.backgroundColor, e.style.borderTopColor]),
                texts: Array.from(plot.querySelectorAll('b')).map((e) => e.textContent),
                labels: labels.map((e) => e.textContent.trim()),
                ticks: ticks.length,
                y5: plot.querySelector('i') ? plot.querySelector('i').textContent : null,
            }
        }, i)

        let mountSeg = (list) => mount(page, list.map((props) => ({ comp: 'WSegmentsVertical', props: { height: 120, paddingStyle: { v: 10, left: 50, right: 0 }, ...props }, fun: true })))

        //五項, 中間各夾一項無效; 有效者範圍5至25
        let items = (bad, side) => [
            { valueStart: 5, valueEnd: 10, text: 'seg-0', color: '#a10000', border: '#a10011' },
            { valueStart: side === 'end' ? 11 : bad, valueEnd: side === 'start' ? 12 : bad, text: 'seg-1', color: '#b20000', border: '#b20022' },
            { valueStart: 15, valueEnd: 25, text: 'seg-2', color: '#c30000', border: '#c30033' },
        ]

        let GOOD = {
            blocks: [
                ['0px', '26px', 'rgb(161, 0, 0)', 'rgb(161, 0, 17)'],
                ['50px', '51px', 'rgb(195, 0, 0)', 'rgb(195, 0, 51)'],
            ],
            texts: ['0:seg-0', '2:seg-2'],
            labels: ['5', '10', '15', '25'],
            ticks: 4,
            y5: '0',
        }

        for (let side of ['start', 'end', 'both']) {
            it(`項目之${side}值無效: 該項不畫亦不計入範圍, 其後項目之顏色、插槽與點擊仍為原項目`, async function() {
                await mountSeg(BADS.map((bad) => ({ items: items(bad, side), segmentCanClick: true })))
                for (let i = 0; i < BADS.length; i++) {
                    assert.deepEqual(await view(i), GOOD, fmt(BADS[i]))
                }
                let q = await page.evaluate(() => {
                    let el = document.getElementById('n0').querySelectorAll('[style*="border: 1px solid"]')
                    let e = el[el.length - 1]
                    e.scrollIntoView({ block: 'center' })
                    let b = e.getBoundingClientRect()
                    return [b.left + b.width / 2, b.top + b.height / 2]
                })
                await page.mouse.click(...q)
                assert.deepEqual((await events()).map((e) => [e.name, e.v.text]), [['click-segment', 'seg-2']])
                noError()
            })
        }

        it('相接、重疊與兩端重合之刻度: 格式函數收到之值皆為Number, 可直接用數值方法', async function() {
            let items = [
                { valueStart: 0, valueEnd: 5, text: 'a' },
                { valueStart: 5, valueEnd: 10.25, text: 'b' },
                { valueStart: 10.25, valueEnd: 20, text: 'c' },
            ]
            await mountSeg([{ items }])
            let labels = async () => (await view()).labels.sort() //各刻度以絕對位置呈現, 節點之先後不拘
            assert.deepEqual(await labels(), ['0', '10.25', '20', '5'])
            let r = await page.evaluate(async () => {
                let got = []
                window.setProps(0, {
                    funFormatTickValue: (v) => {
                        got.push(`${typeof v}:${v}`)
                        return v.toFixed(1)
                    },
                })
                await window.vm.$nextTick()
                return [...new Set(got)]
            })
            assert.deepEqual(r.sort(), ['number:0', 'number:10.25', 'number:20', 'number:5'])
            assert.deepEqual(await labels(), ['0.0', '10.3', '20.0', '5.0'])
            noError()
        })

        it('附彈窗時無效項之後之區塊與文字仍為原項目', async function() {
            let props = { items: items(null, 'both'), segmentWithPopup: true, textWithPopup: true }
            await mountSeg([props])
            let r = await page.evaluate(() => Array.from(document.getElementById('n0').querySelectorAll('.WTooltipTrigger [style*="box-sizing: border-box"]')).map((e) => `${e.style.backgroundColor}|${e.style.borderTopColor}`))
            assert.deepEqual(r, ['rgb(161, 0, 0)|rgb(161, 0, 17)', 'rgb(195, 0, 0)|rgb(195, 0, 51)'])
        })

        it('項目執行中由有效改無效、再改有效', async function() {
            await mountSeg([{ items: items(12, 'end') }])
            let r0 = await view()
            assert.deepEqual(r0.texts, ['0:seg-0', '1:seg-1', '2:seg-2'])
            await apply([{ items: items(null, 'end') }])
            assert.deepEqual(await view(), GOOD)
            await apply([{ items: items(12, 'end') }])
            assert.deepEqual(await view(), r0)
            assert.deepEqual(await events(), [])
        })

        it('項目之值為數字字串時與同值之數字相同', async function() {
            await mountSeg([{ items: items(null, 'both') }, { items: items(null, 'both').map((e) => ({ ...e, valueStart: e.valueStart && String(e.valueStart), valueEnd: e.valueEnd && String(e.valueEnd) })) }])
            assert.deepEqual(await view(0), GOOD)
            assert.deepEqual(await view(1), GOOD)
        })

        it('非數字之值照舊於主控台列出所在項目與欄位', async function() {
            let msgs = []
            page.on('console', (m) => {
                if (m.type() === 'log') {
                    msgs.push(m.text())
                }
            })
            await mountSeg([{ items: items('abc', 'both') }])
            assert.deepEqual([...new Set(msgs)], ['value[abc] at items[1].valueStart is not a number', 'value[abc] at items[1].valueEnd is not a number'])
        })

        it('valueMin、valueMax無效時由有效項目推算, 數字字串同該數字; 執行中切換亦同', async function() {
            let its = items(null, 'both')
            await mountSeg([...BADS.map((bad) => ({ items: its, valueMin: bad, valueMax: bad })), { items: its, valueMin: '0', valueMax: '50' }, { items: its, valueMin: 0, valueMax: 50 }])
            for (let i = 0; i < BADS.length; i++) {
                assert.deepEqual(await view(i), GOOD, fmt(BADS[i]))
            }
            let exp = { ...GOOD, blocks: [['10px', '11px', ...GOOD.blocks[0].slice(2)], ['30px', '21px', ...GOOD.blocks[1].slice(2)]], labels: ['0', '5', '10', '15', '25', '50'], ticks: 6, y5: '10' }
            assert.deepEqual(await view(BADS.length + 1), exp)
            assert.deepEqual(await view(BADS.length), exp)
            await apply(BADS.map(() => ({ valueMin: 0, valueMax: 50 })))
            for (let i = 0; i < BADS.length; i++) {
                assert.deepEqual(await view(i), exp, `valid after ${fmt(BADS[i])}`)
            }
            await apply(BADS.map((bad) => ({ valueMin: bad, valueMax: bad })))
            for (let i = 0; i < BADS.length; i++) {
                assert.deepEqual(await view(i), GOOD, `invalid ${fmt(BADS[i])}`)
            }
            noError()
        })

        it('任一端無法取得(含只給一端而無有效項目)時不畫標籤與刻度, 兩端皆給而無項目時照畫兩端', async function() {
            let none = { blocks: [], texts: [], labels: [], ticks: 0, y5: 'NaN' }
            await mountSeg([{ items: [] }, { items: [], valueMin: 0 }, { items: [], valueMax: 10 }, { items: [{ valueStart: null, valueEnd: 3 }], valueMin: 0 }, { items: [], valueMin: 0, valueMax: 10 }])
            for (let i = 0; i < 4; i++) {
                assert.deepEqual(await view(i), none, `${i}`)
            }
            assert.deepEqual(await view(4), { ...none, labels: ['0', '10'], ticks: 2, y5: '50' })
        })

        it('兩端相等: 位置皆0, 區塊高1px', async function() {
            let it0 = { valueStart: 5, valueEnd: 5, text: 'same', color: '#a10000', border: '#a10011' }
            await mountSeg([{ items: [it0] }, { items: [{ ...it0, valueStart: 1, valueEnd: 9 }], valueMin: 5, valueMax: 5 }])
            for (let i = 0; i < 2; i++) {
                assert.deepEqual(await view(i), { blocks: [['0px', '1px', 'rgb(161, 0, 0)', 'rgb(161, 0, 17)']], texts: ['0:same'], labels: ['5'], ticks: 1, y5: '0' })
            }
        })

        it('convertValueToY: 有效數字與數字字串回位置, 無效值回NaN', async function() {
            await mountSeg([{ items: items(null, 'both') }])
            let rs = await page.evaluate((vs) => vs.map((v) => window.refOf(0).convertValueToY(v)), [5, 15, '15', 30, ...BADS])
            assert.deepEqual(rs, [0, 50, 50, 125, ...BADS.map(() => NaN)])
        })

        it('自檢: 守門情境所用之項目皆為有效', function() {
            assert.ok(ITEMS.every((v) => Number.isFinite(v.valueStart) && Number.isFinite(v.valueEnd)))
        })

    })

})
