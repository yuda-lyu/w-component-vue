import assert from 'assert/strict'
import settlePage from './settlePage.mjs'


//numberPlain: 收數值參數之10個元件於有效值(Number型別, 含端點與超界)之守門情境與擷取, 供unit-invalidNumber.test.mjs(比對)與genPlainFixtures.mjs(產製夾具)共用
//  頁面為test/tools/e2e-entry-invalidNumber.mjs; 退化情形(步為0、兩端相等)不在此列, 由unit-invalidNumber.test.mjs另行斷言


//ITEMS, WSegmentsVertical之項目, 各欄逐筆相異
let ITEMS = [
    { valueStart: 0, valueEnd: 2.5, text: 'seg-a', color: '#a10000', border: '#a10011' },
    { valueStart: 2.5, valueEnd: 6, text: 'seg-b', color: '#b20000', border: '#b20022' },
    { valueStart: 7, valueEnd: 10, text: 'seg-c', color: '#c30000', border: '#c30033' },
]


let seg = (props, fun = false) => ({ comp: 'WSegmentsVertical', props: { height: 200, ...props }, fun })


//CASES, 各元件之有效值情境
let CASES = {
    WProgressBar: [
        {}, { value: -5 }, { value: 0 }, { value: 0.04 }, { value: 33.333 }, { value: 100 }, { value: 150 },
        { value: 0, enableIconWaiting: false }, { value: -5, enableIconWaiting: false }, { value: 100, enableIconFinish: false }, { value: 150, enableIconFinish: false },
    ].map((props) => ({ comp: 'WProgressBar', props })),
    WProgressCircle: [
        {}, { value: -20 }, { value: 0 }, { value: 33.3 }, { value: 100 }, { value: 150 },
    ].map((props) => ({ comp: 'WProgressCircle', props })),
    WSlider: [
        {}, { value: -10 }, { value: 0 }, { value: 37 }, { value: 100 }, { value: 120 },
        { value: 37, valueStep: 7 }, { value: 37, valueStep: -7 }, { value: 30, valueStep: 1000 },
        { value: 30, valueMin: 100, valueMax: 0 }, { value: 130, valueMin: 100, valueMax: 0 },
        { value: 5, valueMin: -10, valueMax: 10, valueStep: 0.25, valueDecimal: 2 },
        { value: 37, editable: false },
    ].map((props) => ({ comp: 'WSlider', props })),
    WColorPickAlpha: [
        {}, { value: 0 }, { value: 0.37 }, { value: 1 }, { value: -0.5 }, { value: 1.5 },
    ].map((props) => ({ comp: 'WColorPickAlpha', props })),
    WPickSurface: [
        {}, { locLeft: 0, locTop: 0 }, { locLeft: 50.5, locTop: 20 }, { locLeft: 199, locTop: 19 }, { locLeft: 260, locTop: 90 }, { locLeft: -10, locTop: -15 },
        { axis: 'x', locLeft: 60, locTop: 30 },
        { axis: 'xy' }, { axis: 'xy', locLeft: 50.5, locTop: 12 }, { axis: 'xy', locLeft: 260, locTop: 90 }, { axis: 'xy', locLeft: -10, locTop: -15 },
    ].map((props) => ({ comp: 'WPickSurface', props })),
    WPanelDivideHorizontal: [
        {}, { ratio: 0 }, { ratio: 0.3 }, { ratio: 1 }, { ratio: 1.5 }, { ratio: -1 },
        { ratio: 0.1, ratioMin: 0.2, ratioMax: 0.7 }, { ratio: 0.9, ratioMin: 0.2, ratioMax: 0.7 }, { ratio: 0.5, ratioMin: 0.8, ratioMax: 0.3 },
        { ratio: 0.1, leftWidthMin: 90 },
    ].map((props) => ({ comp: 'WPanelDivideHorizontal', props })),
    WPanelDivideVertical: [
        {}, { ratio: 0 }, { ratio: 0.3 }, { ratio: 1 }, { ratio: 1.5 }, { ratio: -1 },
        { ratio: 0.1, ratioMin: 0.2, ratioMax: 0.7 }, { ratio: 0.9, ratioMin: 0.2, ratioMax: 0.7 }, { ratio: 0.5, ratioMin: 0.8, ratioMax: 0.3 },
        { ratio: 0.1, topHeightMin: 40 },
    ].map((props) => ({ comp: 'WPanelDivideVertical', props })),
    WPanelDivideHorizontalTriple: [
        {}, { ratio1: 0, ratio2: 1 }, { ratio1: 0.2, ratio2: 0.45 }, { ratio1: -1, ratio2: 3 }, { ratio1: 0.8, ratio2: 0.2 },
        { ratio1: 0.05, ratio2: 0.95, ratio1Min: 0.1, ratio2Max: 0.85 }, { ratio1: 0.6, ratio2: 0.65, ratio1Max: 0.4, ratio2Min: 0.7 },
    ].map((props) => ({ comp: 'WPanelDivideHorizontalTriple', props })),
    WPanelDivideVerticalTriple: [
        {}, { ratio1: 0, ratio2: 1 }, { ratio1: 0.2, ratio2: 0.45 }, { ratio1: -1, ratio2: 3 }, { ratio1: 0.8, ratio2: 0.2 },
        { ratio1: 0.05, ratio2: 0.95, ratio1Min: 0.1, ratio2Max: 0.85 }, { ratio1: 0.6, ratio2: 0.65, ratio1Max: 0.4, ratio2Min: 0.7 },
    ].map((props) => ({ comp: 'WPanelDivideVerticalTriple', props })),
    WSegmentsVertical: [
        seg({ items: ITEMS }),
        seg({ items: ITEMS }, true),
        seg({ items: ITEMS, valueMin: -2, valueMax: 14 }, true),
        seg({ items: ITEMS, valueMin: 1, valueMax: 8 }),
        seg({ items: ITEMS, valueMin: 20, valueMax: -5 }),
        seg({ items: ITEMS, valueMax: 14 }),
        seg({ items: ITEMS, valueMin: -2 }),
        seg({ items: [{ valueStart: 6, valueEnd: 2, text: 'rev' }], valueMin: 0, valueMax: 10 }),
        seg({ items: [], valueMin: 0, valueMax: 10 }),
        seg({ items: ITEMS, segmentWithPopup: true, textWithPopup: true }),
        seg({ items: ITEMS, alignStart: 'right', alignEnd: 'left' }),
    ],
}


//DRAGS, 拖曳守門: 自(x0, y0)按下拖至各點, 座標為元件外框寬高之比例
let DRAGS = [
    { comp: 'WSlider', props: { value: 20 }, from: [0.6, 0.5], to: [[0.9, 0.5], [1.2, 0.5], [-0.2, 0.5], [0.33, 0.5]] },
    { comp: 'WSlider', props: { value: 30, valueMin: 100, valueMax: 0 }, from: [0.6, 0.5], to: [[0.9, 0.5], [1.2, 0.5], [-0.2, 0.5]] },
    { comp: 'WSlider', props: { value: 30, valueStep: -7 }, from: [0.6, 0.5], to: [[0.9, 0.5], [0.1, 0.5]] },
    { comp: 'WColorPickAlpha', props: { value: 0.2 }, from: [0.5, 0.5], to: [[0.8, 0.5], [1.5, 0.5], [-0.5, 0.5]] },
    { comp: 'WPickSurface', props: { locLeft: 10, locTop: 10 }, from: [0.5, 0.5], to: [[0.8, 0.2], [1.5, 1.5], [-0.5, -0.5]] },
    { comp: 'WPanelDivideHorizontal', props: { ratio: 0.5, ratioMin: 0.2, ratioMax: 0.8 }, from: [0.5, 0.5], to: [[0.6, 0.5], [0.95, 0.5], [0.05, 0.5]] },
    { comp: 'WPanelDivideVertical', props: { ratio: 0.5, ratioMin: 0.2, ratioMax: 0.8 }, from: [0.5, 0.5], to: [[0.5, 0.6], [0.5, 0.95], [0.5, 0.05]] },
    { comp: 'WPanelDivideHorizontalTriple', props: { ratio1: 0.3, ratio2: 0.7, ratio1Min: 0.1 }, from: [0.3, 0.5], to: [[0.4, 0.5], [0.95, 0.5], [0.02, 0.5]] },
    { comp: 'WPanelDivideVerticalTriple', props: { ratio1: 0.3, ratio2: 0.7, ratio2Max: 0.9 }, from: [0.5, 0.7], to: [[0.5, 0.6], [0.5, 0.05], [0.5, 0.99]] },
]


//mount, 掛載並等靜止
async function mount(page, list) {
    await page.mouse.move(795, 5)
    await page.evaluate((q) => window.mountCase(q), list)
    await settlePage(page)
}


//htmls, 各實例之正規化HTML
let htmls = (page) => page.evaluate(() => window.vm.list.map((c, k) => window.htmlOf(k)))


//rectOf, 第k個實例內元素之範圍(未給選擇器時為元件外框), 先捲入可視範圍
let rectOf = (page, k, sel) => page.evaluate(([i, s]) => {
    let el = document.getElementById(`n${i}`).firstElementChild
    el = s ? el.querySelector(s) : el
    el.scrollIntoView({ block: 'center' })
    let q = el.getBoundingClientRect()
    return { x: q.left, y: q.top, w: q.width, h: q.height }
}, [k, sel])


//dragOf, 依DRAGS之一項掛載並以真滑鼠拖曳, 回傳全部事件與放開後之HTML
async function dragOf(page, d) {
    await mount(page, [{ comp: d.comp, props: d.props }])
    let q = await rectOf(page, 0)
    let at = ([fx, fy]) => [q.x + fx * q.w, q.y + fy * q.h]
    await page.mouse.move(...at(d.from))
    await page.mouse.down()
    for (let p of d.to) {
        await page.mouse.move(...at(p))
        await settlePage(page)
    }
    await page.mouse.up()
    await page.mouse.move(795, 5)
    await settlePage(page)
    return { log: await page.evaluate(() => window.log), html: (await htmls(page))[0] }
}


//captureCases, 各元件於有效值之HTML
async function captureCases(page) {
    let r = {}
    for (let name of Object.keys(CASES)) {
        await mount(page, CASES[name])
        r[name] = await htmls(page)
        assert.ok(r[name].every((h) => h.length > 100), `${name} not captured`)
    }
    return r
}


//captureDrags, 各拖曳情境之事件與HTML
async function captureDrags(page) {
    let rs = []
    for (let d of DRAGS) {
        let r = await dragOf(page, d)
        assert.ok(r.log.length > 0, `${d.comp} drag not captured`)
        rs.push(r)
    }
    return rs
}


//captureAll, 夾具內容
async function captureAll(page) {
    let html = await captureCases(page)
    let drags = await captureDrags(page)
    return { html, drags }
}


export {
    ITEMS,
    CASES,
    DRAGS,
    mount,
    htmls,
    rectOf,
    dragOf,
    captureCases,
    captureDrags,
    captureAll
}
