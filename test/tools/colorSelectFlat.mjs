import { settle, mount, openPanel } from './colorSelectPlain.mjs'
import dragMouse from './dragMouse.mjs'


//colorSelectFlat: WColorSelect直式版面(panelMode為'flat')之操作與讀值, 供e2e-colorSelectFlat與unit-colorSelectFlat共用
//  頁面為test/tools/e2e-entry-colorSelect.mjs; 操作一律真滑鼠與真鍵盤; 停點以讀屏名稱定位, 頁面只掛載一個實例


//V, 慣用起始色; SIZE, 建議尺寸(外寬250、高476)
let V = 'rgba(51, 102, 204, 0.4)'
let SIZE = { size: 224, space: 12, colorBlockSize: 22 }


//mountFlat, 掛載一個直式版面
async function mountFlat(page, props = {}, cfg = {}) {
    await mount(page, { list: [{ value: V, panelMode: 'flat', ...SIZE, ...props }], ...cfg })
}


//openFlat, 掛載並以滑鼠展開
async function openFlat(page, props = {}, cfg = {}) {
    await mountFlat(page, props, cfg)
    await openPanel(page)
}


//look, 直式版面之現況
let look = (page) => page.evaluate(() => window.flatOf(0))


//logOf, 對外事件
let logOf = (page) => page.evaluate(() => window.log)


//各停點
let sliderOf = (page, name) => page.locator(`[role="slider"][aria-label="${name}"]`)
let inputOf = (page, name) => page.locator(`input[aria-label="${name}"]`)
let radioOf = (page, name) => page.locator('[role="radiogroup"] label').filter({ hasText: name })
let iconOf = (page, name) => page.locator(`input[type="radio"][aria-label="${name}"]`)
let confirmOf = (page) => page.locator('.WColorSelectFlatCore .WButtonChipBtn')


//away, 滑鼠移至左下角空白處並等靜止
async function away(page) {
    let v = page.viewportSize()
    await page.mouse.move(2, v.height - 2)
    await settle(page)
}


//dragSlider, 於滑桿(或色域)內自(0.5,0.5)以真滑鼠拖至(fx,fy), 座標為其寬高之比例, 可超出0至1
async function dragSlider(page, name, fx, fy = 0.5) {
    let q = await sliderOf(page, name).boundingBox()
    let at = (x, y) => [q.x + x * q.width, q.y + y * q.height]
    await dragMouse(page, at(0.5, 0.5), at((0.5 + fx) / 2, (0.5 + fy) / 2), at(fx, fy))
    await away(page)
}


//typeInto, 點輸入框並全選後以真鍵盤輸入, 不離焦
async function typeInto(page, name, text) {
    await inputOf(page, name).click()
    await page.keyboard.press('Control+a')
    if (text === '') {
        await page.keyboard.press('Delete')
    }
    else {
        await page.keyboard.type(text)
    }
    await away(page)
}


//press, 按鍵並等靜止
async function press(page, ...keys) {
    for (let k of keys) {
        await page.keyboard.press(k)
    }
    await settle(page)
}


//setMode, 切換數值模式
async function setMode(page, name) {
    await radioOf(page, name).click()
    await away(page)
}


//setType, 切換選色方式, name為讀屏名稱
async function setType(page, name) {
    await iconOf(page, name).click()
    await away(page)
}


//confirm, 點確認鈕並等收合
async function confirm(page) {
    await confirmOf(page).click()
    await page.waitForFunction(() => window.panelOf(0).getAttribute('state') === 'hidden', null, { timeout: 10000 })
    await away(page)
}


//openByKey, 以鍵盤展開: 焦點至觸發區後按Enter, 焦點即移至第1停點; 滑鼠留在左下角
async function openByKey(page) {
    await page.mouse.move(2, page.viewportSize().height - 2)
    await page.locator('#cs0 .WTooltipTrigger').focus()
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => window.panelOf(0).getAttribute('state') === 'opened', null, { timeout: 10000 })
    await settle(page)
}


//tab, 按Tab鍵n次, 回傳每次之後焦點所在停點
async function tab(page, n, key = 'Tab') {
    let rs = []
    for (let i = 0; i < n; i++) {
        await page.keyboard.press(key)
        rs.push(await page.evaluate(() => window.stopOf()))
    }
    return rs
}


//stateOf, 彈窗狀態('opened'、'hidden'或過場中)
let stateOf = (page) => page.evaluate(() => window.panelOf(0).getAttribute('state'))


export {
    V,
    SIZE,
    mountFlat,
    openFlat,
    look,
    logOf,
    sliderOf,
    inputOf,
    radioOf,
    iconOf,
    confirmOf,
    away,
    dragSlider,
    typeInto,
    press,
    setMode,
    setType,
    confirm,
    openByKey,
    tab,
    stateOf
}
