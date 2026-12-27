import path from 'path'
import assert from 'assert/strict'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './tools/e2e-setup.mjs'
import { light } from '../src/js/colorSelectColors.mjs'


//unit-propsDeclaration: 使用端可讀取之宣告型別與宣告預設(component.props.x), 為公開介面
//  WColorSelect之顏色與btnPaddingStyle預設為null(實際預設依panelMode與theme, 見unit-colorSelectColors與unit-colorSelect), 其餘為README與JSDoc所載之值


let NAME = 'unit-propsDeclaration'
let SRC = process.env.W_SRC_DIR ? path.resolve(process.env.W_SRC_DIR) : null


describe(NAME, function() {
    this.timeout(60000)

    let bundle = null
    let browser = null
    let ctx = null
    let page = null
    before(async function() {
        this.timeout(600000)
        bundle = await bundleEntry(NAME, 'test/tools/e2e-entry-propsDeclaration.mjs', { srcDir: SRC })
        browser = await launchBrowser()
        let r = await openPage(browser, bundle)
        ctx = r.ctx
        page = r.page
    })
    after(async function() {
        this.timeout(600000)
        if (ctx) {
            await ctx.close()
        }
        if (browser) {
            await browser.close()
        }
        removeBundle(NAME)
    })


    let declOf = (comp) => page.evaluate((c) => window.declOf(c), comp)


    //pick, 只取指定鍵
    let pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k]]))


    it('WColorSelect: 顏色表之每一鍵皆有對應prop, 型別為String而宣告預設為null; 名稱帶Color之prop皆在顏色表內', async function() {
        let r = await declOf('WColorSelect')
        let keys = Object.keys(light)
        assert.equal(keys.length, 39)
        assert.deepEqual(pick(r, keys), Object.fromEntries(keys.map((k) => [k, ['String', null]])))
        let others = Object.keys(r).filter((k) => /color(hover|active|focus)?$/i.test(k) && !keys.includes(k))
        assert.deepEqual(others, ['outlineColorFocus'])
    })

    it('WColorSelect: theme、type、outlineColorFocus、尺寸與btnPaddingStyle之宣告', async function() {
        let r = await declOf('WColorSelect')
        assert.deepEqual(pick(r, ['value', 'type', 'theme', 'size', 'space', 'colorBlockSize', 'btnPaddingStyle', 'outlineColorFocus']), {
            value: ['String', '#FFFFFF'],
            type: ['String', 'HSVA'],
            theme: ['String', 'light'],
            size: ['Number', 200],
            space: ['Number', 10],
            colorBlockSize: ['Number', 20],
            btnPaddingStyle: ['Object', null],
            outlineColorFocus: ['String', '#1e88e5'],
        })
    })

    it('WColorSelect: panelMode、panelBorderRadius與7個提示文字之宣告; 名稱帶Tooltip之prop即此7個', async function() {
        let r = await declOf('WColorSelect')
        let tips = {
            menuIconHsvaTooltip: ['String', 'Color field'],
            menuIconLumpTooltip: ['String', 'Palette'],
            menuIconEyeDropperTooltip: ['String', 'Pick from screen'],
            hueTooltip: ['String', 'Hue'],
            alphaTooltip: ['String', 'Alpha'],
            colorBlockOriTooltip: ['String', 'Current'],
            colorBlockNewTooltip: ['String', 'New'],
        }
        assert.deepEqual(pick(r, ['panelMode', 'panelBorderRadius', ...Object.keys(tips)]), {
            panelMode: ['String', 'boxed'],
            panelBorderRadius: ['Number', 4],
            ...tips,
        })
        assert.deepEqual(Object.keys(r).filter((k) => k.endsWith('Tooltip')).sort(), Object.keys(tips).sort())
    })

    it('WTooltip與WPopup之outlineColorFocus, WPanelScrolly與WPanelScrollyCore之barColor、barColorHover, WText與WTextCore之inputAttrs', async function() {
        for (let c of ['WTooltip', 'WPopup']) {
            assert.deepEqual((await declOf(c)).outlineColorFocus, ['String', '#1e88e5'], c)
        }
        for (let c of ['WPanelScrolly', 'WPanelScrollyCore']) {
            assert.deepEqual(pick(await declOf(c), ['barColor', 'barColorHover']), { barColor: ['String', 'rgba(0,0,0,0.3)'], barColorHover: ['String', ''] }, c)
        }
        for (let c of ['WText', 'WTextCore']) {
            assert.deepEqual((await declOf(c)).inputAttrs, ['Object', {}], c)
        }
    })

    it('WPanelScrolly不宣告viewHeightMax(顯示區高度取自外框), WPanelScrollyCore仍有', async function() {
        assert.equal('viewHeightMax' in await declOf('WPanelScrolly'), false)
        assert.deepEqual((await declOf('WPanelScrollyCore')).viewHeightMax, ['Number', 400])
    })


})
