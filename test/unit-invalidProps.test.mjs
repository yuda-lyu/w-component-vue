import path from 'path'
import assert from 'assert/strict'
import chunk from 'lodash-es/chunk.js'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'
import settlePage from './tools/settlePage.mjs'


//unit-invalidProps: 數值、毫秒與CSS長度參數於無效值時取宣告預設(規則帳本〈R-NUM〉), 數字字串視同數字; 與unit-invalidNumber之10個元件分開
//  真瀏覽器(headless)掛載, 見test/tools/e2e-entry-invalidProps.mjs
//  分辨力驗證用: 環境變數W_SRC_DIR可改由他處之src資料夾打包(改動前副本、變異副本)


let NAME = 'unit-invalidProps'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null


//BADS, 無效值; 可給CSS字串之參數以BADS_LEN(非數字之字串如'abc'原樣作為CSS值, 不在其內)
let BADS = [null, undefined, '', ' ', true, NaN, Infinity, -Infinity, 'Infinity', 'abc', '0x10', {}, []]
let BADS_LEN = BADS.filter((v) => v !== 'abc')


let svg = (h, c) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="100" height="${h}"><rect width="100" height="${h}" fill="${c}"/></svg>`)}`
let IMAGES = [svg(40, 'red'), svg(80, 'green'), svg(60, 'blue'), svg(100, 'gray')]
let ROWS = Array.from({ length: 60 }, (v, k) => `row-${k}`)
let TREE = [{ id: 'a', text: 'a', children: [{ id: 'b', text: 'b', children: [{ id: 'c', text: 'c' }] }, { id: 'd', text: 'd' }] }]
let TREE60 = ROWS.map((v) => ({ id: v, text: v }))
let GRADES = [{ low: 0, up: 2.345, text: 'a', color: 'red' }, { low: 2.345, up: 5.678, text: 'b', color: 'blue' }]
let FILES = [{ type: 'folder', path: '/a' }, { type: 'folder', path: '/a/b' }, { type: 'file', path: '/a/b/x.txt' }, { type: 'file', path: '/a/y.txt' }]
let SEGS = [{ valueStart: 0, valueEnd: 5, title: 't1', text: 'x1' }, { valueStart: 5, valueEnd: 10, title: 't2', text: 'x2' }]


//PARAMS, [元件, 其他props, 參數, 無效時所取之值, 一個有效值, 選項]; 有效值之比對內容須與預設不同
//  選項: bads為無效值清單, still為true時元件不於執行中採用該參數之改變(只於資料或尺寸改變時讀取), 不驗執行中改寫
//        chunk為同頁所掛之無效值個數: 列高須重新量測之清單須在可視範圍內
//        tell為給無效值時依文件於主控台提示之文字
let still = { still: true }
let tellLayout = { tell: '回退為1:1' }
let len = { bads: BADS_LEN }
let few = { chunk: 3 }
let FLAT = {
    value: '#FF0000',
    valueOri: '#FF0000',
    colors: { borderColor: 'gray' },
    texts: Object.fromEntries(['menuIconEyeDropperTooltip', 'menuIconHsvaTooltip', 'menuIconLumpTooltip', 'colorBlockOriTooltip', 'colorBlockNewTooltip', 'hueTooltip', 'alphaTooltip'].map((k) => [k, { tip: '', label: k }])),
}
let PARAMS = [
    ['WTimeminuteCore', {}, 'hourMin', 8, 16],
    ['WTimeminuteCore', {}, 'hourMax', 18, 9],
    ['WTimeminuteCore', {}, 'minuteInter', 15, 30],
    ['WDynamicList', { rows: ROWS }, 'viewHeightMax', 400, 200, still],
    ['WDynamicList', { rows: ROWS }, 'itemMinHeight', 24, 60, still],
    ['WDynamicList', { rows: ROWS }, 'itemsPreload', 5, 15, still],
    ['WPanelScrollyCore', {}, 'viewHeightMax', 400, 200],
    ['WDialog', {}, 'ratioHeightMax', 0.9, 0.5],
    ['WColorPickStripe', {}, 'colorNum', 10, 4],
    ['WExplorer', {}, 'treeDefItemHeight', 30, 50],
    ['WTree', { data: TREE }, 'defaultDisplayLevel', null, 1, still],
    ['WPanelBulge', {}, 'contentPadding', 0, 12, len],
    ['WPanelBulge', {}, 'contentPadding', '0px', '2rem', len],
    ['WTextCore', {}, 'height', '', 40, len],
    ['WTextCore', {}, 'height', '', '3rem', len],
    ['WTextareaCore', {}, 'height', '', 80, len],
    ['WTextareaCore', {}, 'height', '', '5rem', len],
    ['WButtonCircle', {}, 'borderRadius', '50%', 6, len],
    ['WButtonCircle', {}, 'borderRadius', '50%', '1rem', len],
    ['WTooltip', {}, 'minWidth', null, 100],
    ['WTooltip', {}, 'maxWidth', null, 100],
    ['WTooltip', {}, 'borderRadius', 4, 9],
    ['WSlider', {}, 'tooltipBorderRadius', 4, 9],
    ['WPanelLabelItem', { label: 'L' }, 'labelWidth', null, 80],
    ['WPanelLabelItem', { label: 'L' }, 'labelHeight', null, 40],
    ['WSegmentsVertical', { items: SEGS, title: 'S' }, 'titleShift', null, 37],
    ['WSegmentsVertical', { items: SEGS }, 'textShift', null, 37],
    ['WButtonChip', { text: 'T' }, 'prog', null, 40],
    ['WGroupBaggage', { items: [{ tag: 'g1', text: 'x1' }, { tag: 'g2', text: 'x2' }] }, 'connLineZoneWidth', 120, 60],
    ['WGroupBaggage', { items: [{ tag: 'g1', text: 'x1' }, { tag: 'g2', text: 'x2' }] }, 'tagDistBetweenTopAndBaseline', 24, 40],
    ['WGroupBaggage', { items: [{ tag: 'g1', text: 'x1' }, { tag: 'g2', text: 'x2' }] }, 'contentShiftTopFromBaseline', 11, 3],
    ['WImageCascading', { images: IMAGES }, 'imageWidthSoft', null, 100, still],
    ['WImageCascading', { images: IMAGES }, 'imageWidth', 300, 150, still],
    ['WPanelDivideHorizontal', { ratio: 0.3 }, 'leftWidthMin', null, 200, still],
    ['WPanelDivideHorizontal', {}, 'leftWidthMax', null, 60, still],
    ['WPanelDivideHorizontal', {}, 'rightWidthMin', null, 200, still],
    ['WPanelDivideHorizontal', {}, 'rightWidthMax', null, 60, still],
    ['WPanelDivideVertical', {}, 'topHeightMin', null, 90, still],
    ['WPanelDivideVertical', {}, 'topHeightMax', null, 30, still],
    ['WPanelDivideVertical', {}, 'bottomHeightMin', null, 90, still],
    ['WPanelDivideVertical', {}, 'bottomHeightMax', null, 30, still],
    ['WPanelDivideMulti', { cols: 2, rows: 2, ratiosX: [0.1] }, 'sectionWidthMin', null, 100],
    ['WPanelDivideMulti', { cols: 2, rows: 2, ratiosX: [0.1] }, 'sectionWidthMax', null, 200],
    ['WPanelDivideMulti', { cols: 2, rows: 2, ratiosY: [[0.1], [0.1]] }, 'sectionHeightMin', null, 40],
    ['WPanelDivideMulti', { cols: 2, rows: 2, ratiosY: [[0.1], [0.1]] }, 'sectionHeightMax', null, 80],
    ['WPanelDivideMulti', { cols: 2, rows: 2, scrollable: true }, 'sectionWidthMin', null, 400],
    ['WPanelDivideMulti', { cols: 2, rows: 2, scrollable: true }, 'sectionHeightMin', null, 200],
    ['WColorPickAlpha', {}, 'width', 200, 90],
    ['WColorPickAlpha', {}, 'height', 20, 34],
    ['WColorPickHexagon', {}, 'size', 200, 120],
    ['WColorPickHexagonGray', {}, 'size', 200, 120],
    ['WColorPickHexagonGray', {}, 'space', 5, 11],
    ['WColorPickHsv', {}, 'width', 200, 90],
    ['WColorPickHsv', {}, 'height', 200, 90],
    ['WColorPickHsv', {}, 'cursorSize', 14, 9],
    ['WColorPickHue', {}, 'width', 200, 90],
    ['WColorPickHue', {}, 'height', 20, 34],
    ['WPickSurface', {}, 'width', 200, 90],
    ['WPickSurface', {}, 'height', 20, 34],
    ['WPickSurface', {}, 'cursorSize', 7, 12],
    ['WColorSelectFlatCore', FLAT, 'menuBorderRadius', 4, 9],
    ['WColorSelectInput', {}, 'size', 200, 320],
    ['WColorSelectInput', {}, 'inputTextWidth', 48, 66],
    ['WColorSelectInput', {}, 'inputLabelWidth', 12, 25],
    ['WColorSelectInput', {}, 'barSliderSize', 10, 16],
    ['WColorSelectPanelBlock', {}, 'size', 200, 120],
    ['WColorSelectPanelBlock', {}, 'spaceGray', 5, 11],
    ['WColorSelectPanelBlock', {}, 'spaceAlpha', 8, 13],
    ['WColorSelectPanelHsva', {}, 'size', 200, 120],
    ['WColorSelectPanelHsva', {}, 'space', 10, 17],
    ['WConfirm', {}, 'maxWidth', 500, 300],
    ['WDialog', {}, 'dialogZIndex', 2000, 2500],
    ['WDialog', {}, 'maxWidth', 1000, 300],
    ['WDialog', {}, 'headerHeight', 56, 80],
    ['WDrawer', { value: true }, 'drawerWidth', 200, 120, still],
    ['WDrawer', { value: true }, 'drawerZIndex', 1000, 1100],
    ['WDrawer', { value: true, afloat: true }, 'overlayOpacity', 0.45, 0.3],
    ['WDrawer', { value: true, dragDrawerWidth: true }, 'drawerBarSize', 2, 7],
    ['WDrawer', { value: true, dragDrawerWidth: true }, 'drawerBarBorderSize', 3, 5],
    ['WExplorer', { items: FILES }, 'treeWidth', 250, 180],
    ['WExplorer', { items: FILES }, 'treeIndent', 0.7, 2],
    ['WExplorer', { items: FILES }, 'treeToggleIconSize', 24, 36, few],
    ['WExplorer', { items: FILES }, 'btnDisplayTreeIconSize', 20, 31],
    ['WGroupChipCheck', { items: ['a', 'b', 'c'], value: 'a' }, 'shiftLeft', 0, 9],
    ['WGroupChipCheck', { items: ['a', 'b', 'c'], value: 'a' }, 'shiftRight', 0, 9],
    ['WGroupChipCheck', { items: ['a', 'b', 'c'], value: 'a', group: true }, 'groupShift', 5, 12],
    ['WImageCascading', { images: IMAGES }, 'space', 15, 40, still],
    ['WInputCheckbox', { items: ['a', 'b'] }, 'inputSize', 16, 24],
    ['WInputCheckbox', { items: ['a', 'b'] }, 'inputShiftTop', 0, 6],
    ['WJsonView', { data: { a: 1, b: [1, 2] } }, 'iconSize', 24, 36],
    ['WJsonView', { data: { a: 1, b: [1, 2] } }, 'defItemHeight', 24, 40],
    ['WListHorizontal', { items: ['a', 'b', 'c'], itemActive: 'c' }, 'space', 0, 12],
    ['WPanelAvatar', {}, 'avatarOuterPadding', 15, 25],
    ['WPanelAvatar', {}, 'shiftVFromAvaterCenter', 20, 5],
    ['WPanelAvatar', {}, 'spaceHBetweenAvatarAndHeader', 20, 45],
    ['WPanelAvatar', {}, 'spaceVBetweenHeaderAndContent', 0, 15],
    ['WPanelDivideHorizontal', {}, 'barSize', 2, 8],
    ['WPanelDivideHorizontal', {}, 'barBorderSize', 3, 7],
    ['WPanelDivideVertical', {}, 'barSize', 2, 8],
    ['WPanelDivideVertical', {}, 'barBorderSize', 3, 7],
    ['WPanelDivideHorizontalTriple', {}, 'barSize', 2, 8],
    ['WPanelDivideHorizontalTriple', {}, 'barBorderSize', 3, 7],
    ['WPanelDivideVerticalTriple', {}, 'barSize', 2, 8],
    ['WPanelDivideVerticalTriple', {}, 'barBorderSize', 3, 7],
    ['WPanelDivideMulti', { cols: 2, rows: 2 }, 'barSize', 2, 8],
    ['WPanelDivideMulti', { cols: 2, rows: 2 }, 'barBorderSize', 3, 7],
    ['WPanelLabelItem', { label: 'L' }, 'space', 0, 9],
    ['WPanelScrollyCore', {}, 'scrollTop', 0, 60],
    ['WPanelScrollyCore', { direction: 'x' }, 'scrollLeft', 0, 40],
    ['WPopup', {}, 'cmpZIndex', 2000, 2300],
    ['WProgressBar', { value: 12.3456 }, 'decimal', 1, 3],
    ['WProgressCircle', { value: 30 }, 'size', 120, 80],
    ['WProgressCircle', { value: 30 }, 'width', 6, 11],
    ['WSegmentsVertical', { items: SEGS }, 'width', 230, 300],
    ['WSegmentsVertical', { items: SEGS }, 'height', 600, 400],
    ['WSegmentsVertical', { items: SEGS }, 'tickSize', 5, 9],
    ['WSegmentsVertical', { items: SEGS }, 'segmentSize', 3, 8],
    ['WSegmentsVertical', { items: SEGS }, 'textTriangularSize', 15, 24],
    ['WSegmentsVertical', { items: SEGS }, 'textTriangularRatio', 1.5, 2],
    ['WSlider', { value: 30 }, 'sliderSize', 20, 30],
    ['WSlider', { value: 30 }, 'progHeight', 4, 9],
    ['WSlider', { value: 30 }, 'valueMax', 100, 60],
    ['WSwitch', {}, 'switchSize', 24, 36],
    ['WTextSuggestCore', {}, 'maxHeight', 200, 120],
    ['WTextSuggestCore', {}, 'defItemHeight', 43, 60],
    ['WTooltip', {}, 'cmpZIndex', 3000, 3300],
    ['WTree', { data: TREE }, 'indent', 1, 2],
    ['WTree', { data: TREE }, 'iconSize', 24, 40],
    ['WTree', { data: TREE }, 'defItemHeight', 34, 50],
    ['WTree', { data: TREE, operatable: true }, 'operateBtnIconSize', 22, 35],
    ['WTree', { data: TREE }, 'dgPreviewOpacity', 1, 0.5],
    ['WTree', { data: TREE }, 'dgPreviewDisabledOpacity', 1, 0.5],
    ['WTree', { data: TREE }, 'dgPreviewBorderWidth', 0, 3],
    ['WTreeIconCheckbox', {}, 'iconSize', 24, 36],
    ['WTreeIconToggle', {}, 'iconSize', 24, 36],
    ['WTree', { data: TREE60, viewHeightMax: 200 }, 'itemsPreload', 5, 15, still],
    ['WTree', { data: TREE, operatable: true }, 'operatePanelHeight', null, 90, len],
    ['WTree', { data: TREE, operatable: true }, 'operateItemHeight', 42, 30],
    ['WButtonChip', { text: 'T' }, 'shiftLeft', 0, 9],
    ['WButtonChip', { text: 'T' }, 'shiftRight', 0, 9],
    ['WColorSelectFlatCore', FLAT, 'size', 200, 260],
    ['WColorSelectFlatCore', FLAT, 'space', 10, 17],
    ['WColorSelectFlatCore', FLAT, 'colorBlockSize', 20, 31],
    ['WColorSelectFlatCore', FLAT, 'colorBlockBorderWidth', 1, 3],
    ['WColorSelectFlatCore', FLAT, 'menuIconSize', 20, 27],
    ['WDrawer', { value: true, autoSwitchToFloat: true }, 'switchWidth', 340, 500, still],
    ['WImageCascading', { images: IMAGES }, 'colNum', null, 3, still],
    ['WLevelGrade', { levels: GRADES }, 'value', null, 3.5],
    ['WLevelGrade', { levels: GRADES }, 'tickDig', null, 1],
    ['WPanelDivideMulti', {}, 'cols', 1, 2, tellLayout],
    ['WPanelDivideMulti', {}, 'rows', 1, 2, tellLayout],
    ['WSlider', { value: 30.567, valueStep: 0.001 }, 'valueDecimal', 0, 2],
    //以下為轉傳者, 由下層元件換算: 上下層之預設不同者, 無效值仍須為上層之宣告預設
    ['WColorPickAlpha', {}, 'cursorSize', 7, 12],
    ['WColorPickHue', {}, 'cursorSize', 7, 12],
    ['WColorSelectInput', {}, 'barProgHeight', 4, 9],
    ['WColorSelectPanel', { type: 'HSVA' }, 'size', 200, 120],
    ['WColorSelectPanel', { type: 'LUMP' }, 'size', 200, 120],
    ['WExplorer', { items: FILES }, 'treeDefaultDisplayLevel', null, 1, still],
    ['WExplorer', { items: FILES }, 'treeDrawerBarSize', 2, 7],
    ['WExplorer', { items: FILES }, 'dgPreviewOpacity', 1, 0.5],
    ['WExplorer', { items: FILES }, 'dgPreviewDisabledOpacity', 1, 0.5],
    ['WExplorer', { items: FILES }, 'dgPreviewBorderWidth', 0, 3],
    ['WExplorer', { items: FILES, operatable: true }, 'operatePanelHeight', null, 90, len],
    ['WExplorer', { items: FILES, operatable: true }, 'operateItemHeight', 42, 30],
    ['WGroupChipRadio', { items: ['a', 'b', 'c'], value: 'a' }, 'shiftLeft', 0, 9],
    ['WGroupChipRadio', { items: ['a', 'b', 'c'], value: 'a' }, 'shiftRight', 0, 9],
    ['WGroupChipRadio', { items: ['a', 'b', 'c'], value: 'a', group: true }, 'groupShift', 5, 12],
    ['WGroupTags', { value: ['aa', 'bb'] }, 'shiftLeft', 0, 9],
    ['WGroupTags', { value: ['aa', 'bb'] }, 'shiftRight', 0, 9],
    ['WInputRadio', { items: ['a', 'b'] }, 'inputSize', 16, 24],
    ['WInputRadio', { items: ['a', 'b'] }, 'inputShiftTop', 0, 6],
    ['WJsonView', { data: { a: 1, b: [1, 2] } }, 'indent', 1, 2],
    ['WJsonView', { data: { a: 1, b: [1, 2] } }, 'defaultDisplayLevel', null, 1, still],
    ['WJsonView', { data: ROWS, viewHeightMax: 200 }, 'itemsPreload', 5, 15, still],
    ['WPanelScrolly', {}, 'scrollTop', 0, 60],
    ['WPanelScrolly', { direction: 'x' }, 'scrollLeft', 0, 40],
    ['WPopupEditText', {}, 'cmpZIndex', 2000, 2300],
    ['WSegmentsVertical', { items: SEGS, segmentWithPopup: true, textWithPopup: true }, 'cmpZIndex', 2000, 2300],
    ['WTree', { data: TREE, operatable: true }, 'cmpZIndex', 2000, 2300],
    ['WTextSelect', {}, 'maxHeight', 200, 120],
    ['WTextSelect', {}, 'defItemHeight', 43, 60],
    ['WTextSuggest', {}, 'maxHeight', 200, 120],
    ['WTextSuggest', {}, 'defItemHeight', 43, 60],
]
for (let comp of ['WTimeminute', 'WTimeminuteRangeCore', 'WTimeminuteRange']) {
    PARAMS.push([comp, {}, 'hourMin', 8, 16])
    PARAMS.push([comp, {}, 'hourMax', 18, 9])
    PARAMS.push([comp, {}, 'minuteInter', 15, 30])
}
for (let [comp, k, sides] of [['WPanelDivideHorizontalTriple', 'Width', ['left', 'center', 'right']], ['WPanelDivideVerticalTriple', 'Height', ['top', 'center', 'bottom']]]) {
    let [lo, hi] = k === 'Width' ? [150, 50] : [60, 20]
    PARAMS.push([comp, { ratio1: 0.05 }, `section${k}Min`, null, lo / 3, still])
    PARAMS.push([comp, { ratio1: 0.6 }, `section${k}Max`, null, lo, still])
    for (let side of sides) {
        PARAMS.push([comp, {}, `${side}${k}Min`, null, lo, still])
        PARAMS.push([comp, {}, `${side}${k}Max`, null, hi, still])
    }
}


describe(NAME, function() {
    this.timeout(60000)

    let bundle = null
    let browser = null
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-invalidProps.mjs', { srcDir: SRC })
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


    let mount = async (list) => {
        await page.evaluate((q) => window.mountCase(q), list)
        await page.waitForFunction(() => window.readyAll(), null, { timeout: 20000 })
        await settlePage(page)
    }
    let apply = async (list) => {
        await page.evaluate((q) => {
            q.forEach((o, i) => window.setProps(i, o))
        }, list)
        await settlePage(page)
    }
    let probes = () => page.evaluate(() => window.vm.list.map((c, k) => window.probeOf(k)))
    let events = (name) => page.evaluate((n) => window.log.filter((e) => e.name === n).map((e) => e.v), name)
    let fmt = (v) => (typeof v === 'number' || v === undefined ? String(v) : JSON.stringify(v))

    //noError, 除Vue之prop型別檢查(給予者之型別不符, 原即有之)外無任何錯誤
    //  tell為文件所載之提示文字, 含此文字者不計
    let noError = async (tell) => {
        assert.deepEqual(await page.evaluate(() => window.renderErrors), [])
        assert.deepEqual({ error: logs.error.filter((c) => !c.includes('Invalid prop') && !(tell && c.includes(tell))), pageerror: logs.pageerror, external: logs.external }, { error: [], pageerror: [], external: [] })
    }


    describe('無效值: 視同未給而取宣告預設; 數字字串視同數字', function() {

        PARAMS.forEach(([comp, base, key, def, good, opt = {}]) => {
            let bads = opt.bads || BADS
            it(`${comp}之${key}(${fmt(good)}, ${Object.keys(base).join(',') || '無其他參數'}): 初始即無效${opt.still ? '' : '、有效改無效、無效改有效'}, 以及數字字串`, async function() {
                let one = (v) => ({ comp, props: { ...base, [key]: v } })

                //基準: 明給預設值與有效值, 兩者須不同, 否則以下比對無分辨力; 不給亦同明給預設值
                await mount([one(def), one(good), { comp, props: base }, one(String(good))])
                let [hd, hg, hn, hs] = await probes()
                assert.notEqual(hd, hg)
                assert.equal(hn, hd)
                assert.equal(hs, hg, 'numeric string')

                for (let part of chunk(bads, opt.chunk || bads.length)) {

                    //初始即無效; 首個實例全程給有效值, 供以下比對執行中之改變
                    await mount([one(def), ...part.map(one)])
                    let check = async (msg) => {
                        let [ref, ...ps] = await probes()
                        ps.forEach((p, i) => {
                            assert.equal(p, ref, `${msg} ${fmt(part[i])}`)
                        })
                        return ref
                    }
                    assert.equal(await check('initial'), hd)

                    //無效改有效, 再改無效
                    if (!opt.still) {
                        await apply([good, ...part.map(() => good)].map((v) => ({ [key]: v })))
                        assert.notEqual(await check('to valid from'), hd)
                        await apply([def, ...part].map((v) => ({ [key]: v })))
                        await check('to invalid')
                    }

                    assert.deepEqual(await events('error'), [])
                    await noError(opt.tell)
                }
            })
        })

        it('WColorPickStripe之colorNum大於10000時取預設10', async function() {
            await mount([undefined, 10001, 1e12, 200].map((colorNum) => ({ comp: 'WColorPickStripe', props: { colorNum } })))
            //色塊之外另有標示選取位置之2個無填色方框
            assert.deepEqual(await page.evaluate(() => window.vm.list.map((c, k) => [...document.querySelectorAll(`#n${k} rect`)].filter((e) => e.style.fill !== 'transparent').length)), [10, 10, 10, 200])
            await noError()
        })

        it('WTimeminuteCore: 有限而不成立者(負數、小數、起迄顛倒、間隔0)照舊無選項, 不取預設', async function() {
            let list = [{ hourMin: -1 }, { hourMin: 1.5 }, { hourMin: 20 }, { minuteInter: 0 }, { hourMin: '9', hourMax: '10', minuteInter: '30' }]
            await mount(list.map((props) => ({ comp: 'WTimeminuteCore', props })))
            assert.deepEqual(await probes(), [undefined, undefined, undefined, undefined, '["09:00","09:30","10:00","10:30"]'])
        })

        it('WTree之viewHeightMax: 非數字為自動調整高度(文件所載), 數字字串同該數字', async function() {
            let data = Array.from({ length: 40 }, (v, k) => ({ id: `i${k}`, text: `t${k}` }))
            await mount([100, '100', NaN, 'abc', Infinity, null].map((viewHeightMax) => ({ comp: 'WTree', props: { data, viewHeightMax } })))
            let hs = await page.evaluate(() => window.vm.list.map((c, k) => document.getElementById(`n${k}`).firstElementChild.offsetHeight))
            assert.equal(hs[0], 100)
            assert.equal(hs[1], 100)
            assert.ok(hs[5] >= 40 * 34, `auto ${hs[5]}`)
            assert.deepEqual(hs.slice(2, 5), [hs[5], hs[5], hs[5]])
            await noError()
        })

        it('WTree之viewHeightMax: 執行中由數字改為非數字者回到自動高度, 改回數字者再限高', async function() {
            let data = Array.from({ length: 40 }, (v, k) => ({ id: `i${k}`, text: `t${k}` }))
            let bads = [null, NaN, 'abc', undefined, Infinity]
            await mount([...bads.map(() => 100), null].map((viewHeightMax) => ({ comp: 'WTree', props: { data, viewHeightMax } })))
            let heights = () => page.evaluate(() => window.vm.list.map((c, k) => document.getElementById(`n${k}`).firstElementChild.offsetHeight))
            let hs = await heights()
            let auto = hs[5]
            assert.ok(auto >= 40 * 34, `auto ${auto}`)
            assert.deepEqual(hs.slice(0, 5), Array(5).fill(100))
            await apply(bads.map((viewHeightMax) => ({ viewHeightMax })))
            hs = await heights()
            assert.deepEqual(hs.filter((v, k) => k !== bads.indexOf(undefined)), Array(5).fill(auto), String(hs)) //undefined即未給, 採宣告預設400
            assert.equal(hs[3], 400)
            await apply(bads.map(() => ({ viewHeightMax: 120 })))
            assert.deepEqual((await heights()).slice(0, 5), Array(5).fill(120))
            await noError()
        })

        it('WJsonView之viewHeightMax: 非數字為自動調整高度(文件所載), 執行中改變亦同, 數字字串同該數字', async function() {
            let data = Array.from({ length: 40 }, (v, k) => k)
            let list = [100, '100', NaN, 'abc', '', Infinity, true, null]
            let heights = () => page.evaluate(() => window.vm.list.map((c, k) => window.belowRect(k, 'WTree', 0).height))
            let check = async (msg) => {
                let hs = await heights()
                assert.deepEqual(hs.slice(0, 2), [100, 100], msg)
                assert.ok(hs[7] >= 40 * 24, `${msg} auto ${hs[7]}`)
                assert.deepEqual(hs.slice(2, 7), Array(5).fill(hs[7]), msg)
            }
            await mount(list.map((viewHeightMax) => ({ comp: 'WJsonView', props: { data, viewHeightMax } })))
            await check('initial')
            await apply(list.map(() => ({ viewHeightMax: 130 })))
            assert.deepEqual(await heights(), Array(8).fill(130))
            await apply(list.map((viewHeightMax) => ({ viewHeightMax })))
            await check('changed')
            await noError()
        })

        it('WTimeminuteCore: hourMax極大時止於23時, 不拋錯; 起點大於23者無選項', async function() {
            let list = [{ hourMin: 22, hourMax: 23 }, { hourMin: 22, hourMax: 1e9 }, { hourMin: 22, hourMax: '1e300' }, { hourMin: 22, hourMax: 24 }, { hourMin: 24, hourMax: 1e9 }, { hourMin: 1e9, hourMax: 1e9 }]
            await mount(list.map((props) => ({ comp: 'WTimeminuteCore', props: { minuteInter: 30, ...props } })))
            let r = '["22:00","22:30","23:00","23:30"]'
            let ps = await probes()
            assert.deepEqual(ps.slice(0, 4), [r, r, r, r])
            assert.deepEqual(ps.slice(4).map((v) => v === undefined || v === '[]'), [true, true], String(ps.slice(4)))
            await noError()
        })

        it('WPopup之placementDistX、placementDistY: 無效值之位置同未給, 有效值與數字字串照用', async function() {
            let at = async (props) => {
                await mount([{ comp: 'WPopup', props }])
                await page.click('#n0 b')
                await page.waitForFunction(() => document.querySelector('.WPopperFix').getAttribute('state') === 'opened', null, { timeout: 10000 })
                return page.evaluate(() => {
                    let q = document.querySelector('.WPopperFix').getBoundingClientRect()
                    let t = document.querySelector('#n0 b').getBoundingClientRect()
                    return [Math.round(q.left - t.left), Math.round(q.top - t.bottom)]
                })
            }
            let ref = await at({})
            assert.deepEqual(await at({ placementDistX: 12 }), [ref[0] + 12, ref[1]])
            assert.deepEqual(await at({ placementDistY: '25' }), [ref[0], ref[1] + 20])
            for (let v of BADS) {
                assert.deepEqual(await at({ placementDistX: v, placementDistY: v }), ref, fmt(v))
            }
            await noError()
        })

        it('WTree之操作選單高度: operatePanelHeight無效時由operateItemHeight換算, 後者無效時為42', async function() {
            let list = [
                [{ operatePanelHeight: 90 }, '90px'],
                [{ operatePanelHeight: '90' }, '90px'],
                [{ operatePanelHeight: '50%' }, '50%'],
                [{ operateItemHeight: 30 }, 30],
                [{ operateItemHeight: '30' }, 30],
                ...BADS_LEN.map((v) => [{ operatePanelHeight: v, operateItemHeight: 30 }, 30]),
                ...BADS.map((v) => [{ operateItemHeight: v }, 42]),
            ]
            await mount(list.map(([props]) => ({ comp: 'WTree', props: { data: TREE, operatable: true, ...props } })))
            let rs = await page.evaluate(() => window.vm.list.map((c, k) => [window.refOf(k).operateItems.length, window.refOf(k).getOperatePanelHeight({})]))
            assert.ok(rs[0][0] > 0)
            assert.deepEqual(rs.map((r) => r[1]), list.map(([props, v], k) => `height:${typeof v === 'number' ? `${rs[k][0] * v}px` : v};`))
            await noError()
        })

    })


    describe('WButtonCircle之圓角', function() {

        //radii, 按鈕本體四角之計算後半徑: 左上、右上、左下、右下
        let radii = () => page.evaluate(() => window.vm.list.map((c, k) => {
            let s = getComputedStyle(document.querySelector(`#n${k} .WButtonCircleBtn`))
            return [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomLeftRadius, s.borderBottomRightRadius].join(' ')
        }))

        it('borderRadius為數字或字串皆依borderRadiusStyle只套用於所指之角', async function() {
            let corners = [
                [{ left: true }, [1, 0, 1, 0]],
                [{ right: true }, [0, 1, 0, 1]],
                [{ top: true }, [1, 1, 0, 0]],
                [{ bottom: true }, [0, 0, 1, 1]],
                [{ topLeft: true }, [1, 0, 0, 0]],
                [{ topRight: true }, [0, 1, 0, 0]],
                [{ bottomLeft: true }, [0, 0, 1, 0]],
                [{ bottomRight: true }, [0, 0, 0, 1]],
                [{ 'top-left': true, 'bottom-right': true }, [1, 0, 0, 1]],
                [undefined, [1, 1, 1, 1]],
            ]
            for (let [borderRadius, text] of [[6, '6px'], ['6', '6px'], ['1rem', '16px'], ['30%', '30%']]) {
                await mount(corners.map(([borderRadiusStyle]) => ({ comp: 'WButtonCircle', props: { borderRadius, borderRadiusStyle } })))
                assert.deepEqual(await radii(), corners.map(([, cs]) => cs.map((c) => (c ? text : '0px')).join(' ')), String(borderRadius))
            }
            await noError()
        })

        it('樣式字串無多餘分號, 亦無蓋過各角之border-radius宣告', async function() {
            await mount([6, '6', '1rem', '50%', undefined].map((borderRadius) => ({ comp: 'WButtonCircle', props: { borderRadius } })))
            let ps = await page.evaluate(() => window.vm.list.map((c, k) => window.refOf(k).useBorderRadius))
            assert.deepEqual(ps, ['6px', '6px', '1rem', '50%', '50%'].map((r) => `border-top-left-radius:${r}; border-top-right-radius:${r}; border-bottom-left-radius:${r}; border-bottom-right-radius:${r};`))
            await noError()
        })

    })


    describe('WTree.setData與WJsonView之列號寬', function() {

        it('setData回傳promise, 完成時列已備妥; 無效資料者亦完成而不拒絕', async function() {
            await mount([{ comp: 'WTree', props: { data: TREE } }])
            let r = await page.evaluate(async (data) => {
                let vm = window.refOf(0)
                let pm = vm.setData(data)
                let isPm = pm instanceof Promise
                await pm
                let n = vm.getRows().length
                let bad = await vm.setData('abc').then(() => 'done', () => 'rejected')
                return [isPm, n, bad]
            }, Array.from({ length: 12 }, (v, k) => ({ id: `i${k}`, text: `t${k}` })))
            assert.deepEqual(r, [true, 12, 'done'])
            await noError()
        })

        it('列號區寬依實際列數之位數: 2、9、10、100、1000列為12、12、20、28、36px, 且容得下最大列號', async function() {
            //陣列本身佔一列, 故n列為n-1個元素; 空陣列不顯示任何列, 故最少為2列
            let ns = [2, 9, 10, 100, 1000]
            await mount(ns.map((n) => ({ comp: 'WJsonView', props: { data: Array.from({ length: n - 1 }, (v, k) => k) } })))
            await page.waitForFunction((q) => window.vm.list.every((c, k) => window.refOf(k).lineNumberWidth > 0), null, { timeout: 20000 })
            await settlePage(page)
            let rs = await page.evaluate((q) => window.vm.list.map((c, k) => {
                let vm = window.refOf(k)
                let row = [...document.querySelectorAll(`#n${k} [style*="justify-content: end"]`)][0]
                let num = row.firstElementChild
                let probe = num.cloneNode()
                probe.textContent = '0'.repeat(String(q[k]).length)
                probe.style.position = 'absolute'
                row.appendChild(probe)
                let w = probe.getBoundingClientRect().width
                probe.remove()
                return [vm.$refs.wt.getRows().length, parseFloat(row.style.minWidth), row.getBoundingClientRect().width, w <= row.getBoundingClientRect().width]
            }), ns)
            assert.deepEqual(rs, [[2, 12, 12, true], [9, 12, 12, true], [10, 20, 20, true], [100, 28, 28, true], [1000, 36, 36, true]])
            await noError()
        })

    })


    describe('毫秒: 無效值與超過計時器上限者取宣告預設', function() {

        //BADS_MS, 2147483648超過計時器上限, 瀏覽器視為0而立即觸發; 負數亦不是有效時間
        let BADS_MS = [...BADS, -5, 2147483648]

        it('WImageLazy之delay: 預設300, 數字字串視同數字', async function() {
            for (let [v, ms] of [[450, 450], ['450', 450], [0, 0], ...BADS_MS.map((q) => [q, 300])]) {
                await mount([{ comp: 'WImageLazy', props: { width: 20, height: 20, url: IMAGES[0], delay: v } }])
                let ds = await page.evaluate(() => window.delays)
                assert.ok(ds.includes(ms), `${fmt(v)} => ${ms}: ${ds}`)
                assert.ok([300, 450].filter((q) => q !== ms).every((q) => !ds.includes(q)), `${fmt(v)} => only ${ms}: ${ds}`)
                assert.ok(ds.every((q) => q === undefined || (Number.isFinite(q) && q >= 0)), `${fmt(v)}: ${ds}`)
            }
            await noError()
        })

        it('v-domripple之timeDuration: 預設1000, 數字字串視同數字', async function() {
            for (let [v, s] of [[450, '0.45s'], ['450', '0.45s'], ...BADS_MS.map((q) => [q, '1s'])]) {
                let r = await page.evaluate((q) => window.rippleOf({ color: 'rgba(255,0,0,0.5)', timeDuration: q }), v)
                assert.ok(String(r).startsWith(`${s} linear`) || String(r) === `all ${s} linear`, `${fmt(v)} => ${s}: ${r}`)
            }
            assert.equal(await page.evaluate(() => window.rippleOf({ timeDuration: 450 })), null, '未給顏色者不作漣漪')
            await noError()
        })

        it('WProgressBar之continuousPeriod: 預設100, 計時與過場同值', async function() {
            for (let [v, ms] of [[250, 250], ['250', 250], ...BADS_MS.map((q) => [q, 100])]) {
                await page.evaluate((q) => window.mountCase(q), [{ comp: 'WProgressBar', props: { enableContinuous: true, continuousPeriod: v } }])
                await page.waitForFunction((q) => window.transOf('#n0').includes(q / 1000), ms, { timeout: 10000 }).catch(() => {
                    assert.fail(`${fmt(v)} => ${ms}`)
                })
                assert.ok((await page.evaluate(() => window.delays)).includes(ms), fmt(v))
            }
            await noError()
        })

        it('WPopup之transitionTime: 開啟後之過場時間預設200, 且最終進入opened', async function() {
            for (let [v, ms] of [[50, 50], ['50', 50], ...BADS_MS.map((q) => [q, 200])]) {
                await mount([{ comp: 'WPopup', props: { transitionTime: v } }])
                await page.click('#n0 b')
                await page.waitForFunction((q) => window.transOf('.WPopperFix').includes(q / 1000), ms, { timeout: 10000 }).catch(() => {
                    assert.fail(`${fmt(v)} => ${ms}`)
                })
                await page.waitForFunction(() => document.querySelector('.WPopperFix').getAttribute('state') === 'opened', null, { timeout: 10000 })
            }
            await noError()
        })

    })


    describe('須操作才看得到之參數: 無效值(初始即無效、有效改無效)同未給, 數字字串同該數字', function() {

        let BADS_OP = [null, '', 'abc', NaN, Infinity, true]
        let rect = (tag, i, ref) => page.evaluate(([t, k, r]) => window.belowRect(0, t, k, r), [tag, i, ref])

        //open, 掛載comp(from之後再改為props), 點擊其下第i個彈窗之觸發區並等開啟
        let open = async (comp, props, i, from) => {
            await page.mouse.move(1, 1)
            await page.evaluate((q) => window.mountCase(q), [{ comp, props: from || props }])
            if (from) {
                await page.evaluate((o) => window.setProps(0, o), props)
            }
            await page.evaluate(() => window.vm.$nextTick())
            let t = await rect('WPopup', i)
            await page.mouse.click(t.left + t.width / 2, t.top + t.height / 2)
            await page.waitForFunction(() => document.querySelector('.WPopperFix[state="opened"]'), null, { timeout: 10000 })
        }

        //POPS, 轉傳彈窗位移之元件: 其他props、其下彈窗數、可給之參數
        let XY = ['placementDistX', 'placementDistY']
        let POPS = [
            ['WTextSuggestCore', { items: ['a', 'b'] }, 1, XY],
            ['WTextSelect', { items: ['a', 'b'] }, 1, ['placementDistX']],
            ['WTimedayCore', {}, 1, XY],
            ['WTimeday', {}, 1, XY],
            ['WTimedayRangeCore', {}, 2, XY],
            ['WTimedayRange', {}, 2, XY],
            ['WTimeminuteCore', {}, 2, XY],
            ['WTimeminute', {}, 2, XY],
            ['WTimeminuteRangeCore', {}, 4, XY],
            ['WTimeminuteRange', {}, 4, XY],
        ]
        POPS.forEach(([comp, base, n, keys]) => {
            it(`${comp}之${keys.join('、')}: ${n}個彈窗之位置`, async function() {
                let at = async (v, i, from) => {
                    let pick = (o) => ({ ...base, ...Object.fromEntries(keys.map((k) => [k, o[k]])) })
                    await open(comp, v ? pick(v) : base, i, from && pick(from))
                    let t = await rect('WPopup', i)
                    let q = await page.evaluate(() => {
                        let { left, top } = document.querySelector('.WPopperFix[state="opened"]').getBoundingClientRect()
                        return { left, top }
                    })
                    return [Math.round(q.left - t.left), Math.round(q.top - t.bottom)]
                }
                await mount([{ comp, props: base }])
                assert.equal(await page.evaluate(() => window.belowCount(0, 'WPopup')), n)
                let good = { placementDistX: 12, placementDistY: 25 }
                for (let i = 0; i < n; i++) {
                    let ref = await at(null, i)
                    let r = await at(good, i)
                    assert.equal(r[0] - ref[0], 12, `popup ${i} x`)
                    if (keys.length > 1) {
                        assert.equal(r[1] - ref[1], 25 - (comp.startsWith('WTime') ? 7 : 5), `popup ${i} y`)
                    }
                    assert.deepEqual(await at({ placementDistX: '12', placementDistY: '25' }, i), r, `popup ${i} numeric string`)
                    for (let v of BADS_OP) {
                        let bad = { placementDistX: v, placementDistY: v }
                        assert.deepEqual(await at(bad, i), ref, `popup ${i} initial ${fmt(v)}`)
                        if (i === 0) {
                            assert.deepEqual(await at(bad, i, good), ref, `popup ${i} to ${fmt(v)}`)
                        }
                    }
                }
                await noError()
            })
        })

        //inputTextWidth、inputLabelWidth、barProgHeight、barSliderSize依文件僅boxed使用
        let KEYS_CS = { size: 260, space: 17, colorBlockSize: 31, popupPlacementDist: 20, cmpZIndex: 2300 }
        for (let [panelMode, goods] of [
            ['boxed', { ...KEYS_CS, inputTextWidth: 66, inputLabelWidth: 25, barProgHeight: 9, barSliderSize: 16 }],
            ['flat', { ...KEYS_CS, colorBlockBorderWidth: 3, menuIconSize: 27, menuBorderRadius: 9 }],
        ]) {
            it(`WColorSelect(${panelMode})之${Object.keys(goods).join('、')}: 開啟後之彈窗內容與位置`, async function() {
                let base = { value: '#FF0000', panelMode }
                let view = async (props, from) => {
                    await open('WColorSelect', { ...base, ...props }, 0, from && { ...base, ...from })
                    await page.mouse.move(1, 1)
                    await settlePage(page)
                    return (await probes())[0]
                }
                let ref = await view({})
                assert.equal(await view({}), ref, 'repeatable')
                for (let key of Object.keys(goods)) {
                    let r = await view({ [key]: goods[key] })
                    assert.notEqual(r, ref, key)
                    assert.equal(await view({ [key]: String(goods[key]) }), r, `${key} numeric string`)
                }
                for (let v of BADS_OP) {
                    let bad = Object.fromEntries(Object.keys(goods).map((key) => [key, v]))
                    assert.equal(await view(bad), ref, `initial ${fmt(v)}`)
                    assert.equal(await view(bad, goods), ref, `to ${fmt(v)}`)
                }
                await noError()
            })
        }

        for (let [comp, tag, base, kmin, kmax] of [
            ['WDrawer', null, { value: true, dragDrawerWidth: true }, 'drawerWidthMin', 'drawerWidthMax'],
            ['WExplorer', 'WDrawer', { items: FILES }, 'treeWidthMin', 'treeWidthMax'],
        ]) {
            it(`${comp}之${kmin}、${kmax}: 拖曳寬度分隔條至兩側盡頭之寬`, async function() {
                let range = async (lo, hi, from) => {
                    await mount([{ comp, props: { ...base, ...(from || { [kmin]: lo, [kmax]: hi }) } }])
                    if (from) {
                        await apply([{ [kmin]: lo, [kmax]: hi }])
                    }
                    let b = await rect(tag, 0, 'divBar')
                    let y = b.top + b.height / 2
                    let to = async (x) => {
                        await page.mouse.move(x, y, { steps: 3 })
                        await page.evaluate(() => new Promise((resolve) => window.requestAnimationFrame(() => window.requestAnimationFrame(resolve)))) //拖曳之移動事件至多一幀後套用
                        return await page.evaluate((t) => window.belowGet(0, t, 0, 'drawerWidthTrans'), tag)
                    }
                    await page.mouse.move(b.left + b.width / 2, y)
                    await page.mouse.down()
                    let r = [await to(1), await to(1200)]
                    await page.mouse.up()
                    return r
                }
                let wMax = (await (async () => {
                    await mount([{ comp, props: base }])
                    return await rect(tag, 0, 'divPanel')
                })()).width
                let ref = await range(null, null)
                assert.deepEqual(ref, [0, wMax])
                let good = { [kmin]: 90, [kmax]: 310 }
                assert.deepEqual(await range(90, 310), [90, 310])
                assert.deepEqual(await range('90', '310'), [90, 310])
                for (let v of BADS_OP) {
                    assert.deepEqual(await range(v, v), ref, `initial ${fmt(v)}`)
                    assert.deepEqual(await range(v, v, good), ref, `to ${fmt(v)}`)
                }
                await noError()
            })
        }

        it('WSlider之tooltipPlacementDist: 按住把手時提示框與把手之間距', async function() {
            let gap = async (v, from) => {
                await page.mouse.move(1, 1)
                await mount([{ comp: 'WSlider', props: { value: 30, tooltipPlacementDist: from === undefined ? v : from } }])
                if (from !== undefined) {
                    await apply([{ tooltipPlacementDist: v }])
                }
                let t = await rect(null, 0, 'divTrigger')
                await page.mouse.move(t.left + t.width / 2, t.top + t.height / 2)
                await page.mouse.down()
                await page.waitForFunction(() => window.belowRect(0, null, 0, 'divContent').height > 0, null, { timeout: 10000 })
                await settlePage(page)
                t = await rect(null, 0, 'divTrigger')
                let q = await rect(null, 0, 'divContent')
                await page.mouse.up()
                return Math.round(q.bottom <= t.top ? t.top - q.bottom : q.top - t.bottom)
            }
            let ref = await gap(undefined)
            assert.equal(await gap(5), ref)
            let r = await gap(21)
            assert.equal(r - ref, 16)
            assert.equal(await gap('21'), r)
            for (let v of BADS_OP) {
                assert.equal(await gap(v), ref, `initial ${fmt(v)}`)
                assert.equal(await gap(v, 21), ref, `to ${fmt(v)}`)
            }
            await noError()
        })

        for (let comp of ['WTooltip', 'WPopup']) {
            it(`${comp}之triggerTabindex: null為不帶(文件所載), 其餘非整數者同未給而為0`, async function() {
                let list = [[undefined, '0'], [null, null], [3, '3'], [-1, '-1'], ...BADS_OP.filter((v) => v !== null).map((v) => [v, '0'])]
                let tabs = () => page.evaluate(() => window.vm.list.map((c, k) => {
                    let e = document.querySelector(`#n${k} [tabindex]`)
                    return e ? e.getAttribute('tabindex') : null
                }))
                await mount(list.map(([triggerTabindex]) => ({ comp, props: { triggerTabindex } })))
                assert.deepEqual(await tabs(), list.map((v) => v[1]))
                await apply(list.map(() => ({ triggerTabindex: 5 })))
                assert.deepEqual(await tabs(), list.map(() => '5'))
                await apply(list.map(([triggerTabindex]) => ({ triggerTabindex })))
                assert.deepEqual(await tabs(), list.map((v) => v[1]))
                await noError()
            })
        }

    })


    describe('WProgressBar之continuousIncrease', function() {

        it('無效值以預設12前進, 位置恆為有限數', async function() {
            await page.evaluate((q) => window.mountCase(q), [NaN, 'abc', Infinity, null, '12', 12].map((continuousIncrease) => ({ comp: 'WProgressBar', props: { enableContinuous: true, continuousIncrease } })))
            await page.waitForFunction(() => window.vm.list.every((c, k) => window.refOf(k).continuousRatio !== 0), null, { timeout: 10000 })
            let rs = await page.evaluate(() => window.vm.list.map((c, k) => window.refOf(k).continuousRatio))
            assert.ok(rs.every((r) => Number.isFinite(r) && Math.abs(r % 12) === 0), String(rs))
            await noError()
        })

    })


    describe('WImageLazy之尺寸與重試', function() {

        let size = () => page.evaluate(() => window.vm.list.map((c, k) => {
            let e = document.getElementById(`n${k}`).firstElementChild
            return [e.style.width, e.style.height]
        }))

        it('寬高與比例: 數字字串視同數字, 無效者視同未給而由另兩者換算', async function() {
            await mount([
                { width: 40, height: 20 },
                { width: '40', height: '20' },
                { width: 40, ratio: 2 },
                { width: 40, height: NaN, ratio: '2' },
                { width: Infinity, height: 20, ratio: 2 },
                { width: 40, height: 'Infinity', ratio: 2 },
            ].map((props) => ({ comp: 'WImageLazy', props: { url: IMAGES[0], ...props } })))
            assert.deepEqual(await size(), Array(6).fill(['40px', '20px']))
            await noError()
        })

        it('只給寬度與不大於0之比例: 不得出現無限大之高度, 照舊於主控台說明須給兩項', async function() {
            await mount([0, -1].map((ratio) => ({ comp: 'WImageLazy', props: { url: IMAGES[0], width: 40, ratio } })))
            assert.deepEqual((await size()).map((v) => v[1]), ['0px', '0px'])
            await noError()
        })

        it('重試上限: 數字字串視同數字, 0為不重試, 無效值取預設10', async function() {
            let list = [[3, 3], ['3', 3], [0, 0], ...BADS.map((v) => [v, 10])]
            await mount(list.map(([numRetryMax]) => ({ comp: 'WImageLazy', props: { width: 20, height: 20, url: IMAGES[0], numRetryMax } })))
            //已重試n次而再失敗時是否再試一次: 再試者先清空網址
            let rs = await page.evaluate((ms) => ms.map((m, k) => {
                let vm = window.refOf(k)
                let again = (n) => {
                    vm.useUrl = 'x'
                    vm.numRetry = n
                    vm.onError()
                    return vm.useUrl === ''
                }
                return [again(m - 1), again(m)]
            }), list.map((v) => v[1]))
            assert.deepEqual(rs, list.map(() => [true, false]))
            await noError()
        })

    })


    let describeIntMax = (comp) => describe(`${comp}之valueMax`, function() {

        //key, 以真鍵盤於輸入框重打並離開
        let key = async (k, text) => {
            await page.click(`#n${k} input`, { clickCount: 3 })
            await page.keyboard.press('Control+A')
            await page.keyboard.type(text)
            await page.keyboard.press('Tab')
            await settlePage(page)
        }

        it('上限為0時生效; 數字字串以數值比較且發出之值為Number; 無效者不設限', async function() {
            let cases = [[0, 0], ['50', 50], [50, 50], [NaN, 999], ['abc', 999], [null, 999], ['', 999], [Infinity, 999], [true, 999]]
            let values = () => page.evaluate(() => window.vm.list.map((c) => c.props.value))
            await mount(cases.map(([valueMax]) => ({ comp, props: { value: 3, valueMax } })))
            for (let k = 0; k < cases.length; k++) {
                await key(k, '999')
            }
            assert.deepEqual(await values(), cases.map((c) => c[1]))

            //執行中由有效改為上列各值
            await mount(cases.map(() => ({ comp, props: { value: 3, valueMax: 20 } })))
            await key(0, '999')
            assert.equal((await values())[0], 20)
            await apply(cases.map(([valueMax]) => ({ valueMax })))
            for (let k = 0; k < cases.length; k++) {
                await key(k, '999')
            }
            assert.deepEqual(await values(), cases.map((c) => c[1]))
            await noError()
        })

        it('數字字串上限不以字串順序比較: 上限\'100\'時9不受限', async function() {
            await mount([{ comp, props: { value: 3, valueMax: '100' } }])
            await key(0, '9')
            assert.deepEqual(await page.evaluate(() => window.vm.list[0].props.value), 9)
        })

    })
    describeIntMax('WTextIntCore')
    describeIntMax('WTextInt')


    describe('WGroupTags之重複檢查', function() {

        let add = async (text) => {
            await page.click('#n0 input')
            await page.keyboard.type(text)
            await page.keyboard.press('Enter')
            await settlePage(page)
        }

        it('以去空白後之值查重: 前後帶空白者不得重複加入', async function() {
            await mount([{ comp: 'WGroupTags', props: { value: ['aa'], addMode: 'input' } }])
            await add(' aa ')
            assert.deepEqual(await events('error'), ['duplicate values'])
            assert.deepEqual(await events('input'), [])
            await add(' bb ')
            assert.deepEqual(await events('input'), [['aa', 'bb']])
            assert.deepEqual(await events('click-add'), [' bb '])
            await noError()
        })

    })


    describe('WLevelGrade之界值', function() {

        it('上下界為Infinity時顯示原值, 有限數仍依tickDig取位', async function() {
            let value = [{ low: -Infinity, up: 1.234, text: 'a', color: 'red' }, { low: 1.234, up: '5.678', text: 'b', color: 'blue' }, { low: 5.678, up: Infinity, text: 'c', color: 'green' }]
            await mount([{ comp: 'WLevelGrade', props: { levels: value, tickDig: 2 } }, { comp: 'WLevelGrade', props: { levels: value } }])
            let ts = await page.evaluate(() => [0, 1].map((k) => [...document.querySelectorAll(`#n${k} tr`)].map((tr) => [...tr.querySelectorAll('td')].map((td) => td.textContent.trim()).filter((t) => t !== ''))))
            assert.deepEqual(ts[0].map((r) => r.filter((t) => !/^[abc]$/.test(t))), [['-Infinity', '1.23'], ['1.23', '5.68'], ['5.68', 'Infinity']])
            assert.deepEqual(ts[1].map((r) => r.filter((t) => !/^[abc]$/.test(t))), [['-Infinity', '1.234'], ['1.234', '5.678'], ['5.678', 'Infinity']])
            await noError()
        })

    })


    describe('WTree與WJsonView: data改為無效時清除', function() {

        let texts = (k) => page.evaluate((q) => document.getElementById(`n${q}`).innerText, k)

        for (let [comp, good, next, word, word2] of [['WTree', TREE, [{ id: 'z', text: 'zz' }], 'b', 'zz'], ['WJsonView', { kk: 'vv' }, { yy: 'zz' }, 'vv', 'zz']]) {

            it(`${comp}: 有資料後改為null、字串、undefined者清除, 再給資料可再顯示; 連續更換以最後一次為準`, async function() {
                await mount([{ comp, props: { data: good } }])
                await page.waitForFunction((w) => document.getElementById('n0').innerText.includes(w), word, { timeout: 20000 })
                for (let bad of [null, 'abc', 5]) {
                    await apply([{ data: bad }])
                    await page.waitForFunction((w) => !document.getElementById('n0').innerText.includes(w), word, { timeout: 20000 }).catch(() => {
                        assert.fail(`not cleared by ${fmt(bad)}`)
                    })
                    await apply([{ data: good }])
                    await page.waitForFunction((w) => document.getElementById('n0').innerText.includes(w), word, { timeout: 20000 })
                }

                //連續更換: 無效、有效(未及完成)、無效, 最後為無效
                await page.evaluate(async ([a, b]) => {
                    window.setProps(0, { data: a })
                    await window.vm.$nextTick()
                    window.setProps(0, { data: b })
                    await window.vm.$nextTick()
                    window.setProps(0, { data: 'bad' })
                    await window.vm.$nextTick()
                    window.setProps(0, { data: null })
                }, [null, next])
                await settlePage(page)
                await page.waitForFunction(([w, w2]) => {
                    let t = document.getElementById('n0').innerText
                    return !t.includes(w) && !t.includes(w2)
                }, [word, word2], { timeout: 20000 })
                await noError()
            })

            it(`${comp}: 初始即無效者畫面同空資料, 不報錯, 之後給有效資料可顯示`, async function() {
                await mount([{ comp, props: { data: null } }])
                assert.ok(!(await texts(0)).includes(word))
                await apply([{ data: good }])
                await page.waitForFunction((w) => document.getElementById('n0').innerText.includes(w), word, { timeout: 20000 })
                await noError()
            })

        }

    })

})
