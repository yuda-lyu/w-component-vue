import fs from 'fs'
import assert from 'assert/strict'
import settle from './settlePage.mjs'
import dragMouse from './dragMouse.mjs'


//colorSelectPlain: WColorSelect原版面(boxed)之守門情境與擷取, 供unit-colorSelect.test.mjs(比對)與genPlainFixtures.mjs(產製夾具)共用, 使兩端操作逐一相同
//  頁面為test/tools/e2e-entry-colorSelect.mjs; 操作一律真滑鼠與真鍵盤


//readFixture, 讀取夾具fixture-colorSelectPlain.json; 夾具紀錄時選擇區誤傳子元件沒有之prop而成為無作用之HTML屬性者(menuIcon*六個與colorNum)予以剔除, 其後之元件不得再輸出這些屬性
function readFixture() {
    let r = JSON.parse(fs.readFileSync('test/tools/fixture-colorSelectPlain.json', 'utf8'))
    let cut = (h) => (h === null ? null : h.replace(/ (menuicon(lump|hsva|color|colorhover|coloractive|size)|colornum)="[^"]*"/g, ''))
    r.html = r.html.map((v) => ({ ...v, closed: cut(v.closed), open: cut(v.open) }))
    return r
}


//VIEW, 開啟分區版面時所用之視窗大小
//  高600時, 彈窗下方可用高度比內容高只少3px, 小於開啟過場之位移量, 故量測落在過場中或過場後會得到不同之高度限制; 高700時恆不需限制
let VIEW = { width: 800, height: 700 }


//ALL_COLORS, 全部顏色props各給一個互異且不等於任何預設之值(看值即知來自哪一鍵)
let ALL_COLORS = {
    colorBlockBorderColor: '#a00001',
    colorTextColor: '#a00002',
    panelBackgroundColor: '#fff0f3',
    toolBackgroundColor: '#ffe0f4',
    menuIconColor: '#a00005',
    menuIconColorHover: '#a00006',
    menuIconColorActive: '#a00007',
    borderColor: '#a00008',
    borderColorHover: '#a00009',
    borderColorActive: '#a00010',
    menuTextColor: '#a00011',
    menuTextColorHover: '#a00012',
    menuTextColorActive: '#a00013',
    menuBackgroundColor: '#ffd014',
    menuBackgroundColorHover: '#ffd015',
    menuBackgroundColorActive: '#ffd016',
    inputBorderColor: '#a00017',
    inputBorderColorHover: '#a00018',
    inputBorderColorActive: '#a00019',
    inputBackgroundColor: '#ffd020',
    inputBackgroundColorHover: '#ffd021',
    inputBackgroundColorActive: '#ffd022',
    inputTextColor: '#a00023',
    inputLabelColor: '#a00024',
    barProgColor: '#a00025',
    barProgBackgroundColor: '#ffd026',
    barSliderBackgroundColor: '#a00027',
    barSliderBackgroundColorHover: '#a00028',
    btnRippleColor: 'rgba(160,0,41,0.4)',
    btnTextColor: '#a00030',
    btnTextColorHover: '#a00031',
    btnTextColorActive: '#a00032',
    btnBackgroundColor: '#ffd033',
    btnBackgroundColorHover: '#ffd034',
    btnBackgroundColorActive: '#ffd035',
}


//CASES, HTML守門情境: closed為收合時之觸發區, open為展開後之觸發區與彈窗; onlyClosed者不可展開
let CASES = [
    { name: '預設', props: { value: 'rgba(121, 51, 255, 0.53)' } },
    { name: 'type為LUMP', props: { value: 'rgba(121, 51, 255, 0.53)', type: 'LUMP' } },
    { name: '全部顏色自訂', props: { value: 'rgba(121, 51, 255, 0.53)', ...ALL_COLORS } },
    { name: 'showColorText為false', props: { value: 'rgba(121, 51, 255, 0.53)', showColorText: false } },
    { name: '全部props未給', props: {} },
    { name: 'editable為false', props: { value: 'rgba(121, 51, 255, 0.53)', editable: false }, onlyClosed: true },
]


//mount, 掛載並等靜止; 滑鼠先移至左上角以外之空白處, 免停在前一案之元件上
async function mount(page, cfg) {
    await page.mouse.move(795, 595)
    await page.evaluate((c) => window.mountCase(c), cfg)
    await settle(page)
}


//openPanel, 以真滑鼠點觸發區展開第k個實例之彈窗, 等過場結束(state為opened)後移開滑鼠並等靜止
async function openPanel(page, k = 0) {
    await page.locator(`#cs${k} .WTooltipTrigger`).click()
    await page.waitForFunction((i) => window.panelOf(i).getAttribute('state') === 'opened', k, { timeout: 10000 })
    await page.mouse.move(795, 595)
    await settle(page)
}


//closePanel, 以真滑鼠點彈窗外空白處收合
async function closePanel(page, k = 0) {
    await page.mouse.click(795, 595)
    await page.waitForFunction((i) => window.panelOf(i).getAttribute('state') === 'hidden', k, { timeout: 10000 })
    await settle(page)
}


//captureHtml, 取一情境之HTML
async function captureHtml(page, c) {
    await mount(page, { list: [c.props] })
    let r = { name: c.name, closed: await page.evaluate(() => window.htmlTrigger(0)), open: null }
    if (!c.onlyClosed) {
        await openPanel(page)
        r.open = await page.evaluate(() => window.htmlTrigger(0) + window.htmlPanel(0))
    }
    return r
}


//rectOf, 彈窗內元素之範圍
let rectOf = (page, sel, i = 0) => page.evaluate(([s, n]) => {
    let q = window.panelOf(0).querySelectorAll(s)[n].getBoundingClientRect()
    return { x: q.left, y: q.top, w: q.width, h: q.height }
}, [sel, i])


//clickIcon, 點工具列第i個圖示(0為HSVA, 1為LUMP, 2為取色)
async function clickIcon(page, i) {
    let q = await page.evaluate((n) => {
        let b = window.ctOf(0).children[0].querySelectorAll('svg')[n].getBoundingClientRect()
        return { x: b.left + b.width / 2, y: b.top + b.height / 2 }
    }, i)
    await page.mouse.click(q.x, q.y)
    await page.mouse.move(795, 595)
    await settle(page)
}


//clickSwatch, 點第i個六角形色票
async function clickSwatch(page, i) {
    let q = await rectOf(page, 'polygon', i)
    await page.mouse.click(q.x + q.w / 2, q.y + q.h / 2)
    await page.mouse.move(795, 595)
    await settle(page)
}


//dragField, 於色域內以真滑鼠由(fx0, fy0)拖至(fx1, fy1), 座標為色域寬高之比例
async function dragField(page, fx0, fy0, fx1, fy1) {
    let q = await rectOf(page, '[style*="touch-action: none"]')
    let at = (fx, fy) => [q.x + fx * q.w, q.y + fy * q.h]
    await dragMouse(page, at(fx0, fy0), at((fx0 + fx1) / 2, (fy0 + fy1) / 2), at(fx1, fy1))
    await page.mouse.move(795, 595)
    await settle(page)
}


//typeChannel, 於第i個數值框全選後以真鍵盤輸入
async function typeChannel(page, i, text) {
    let q = await rectOf(page, 'input', i)
    await page.mouse.click(q.x + q.w / 2, q.y + q.h / 2)
    await page.keyboard.press('Control+a')
    await page.keyboard.type(text)
    await settle(page)
}


//setNumMode, 切換數值區之模式('RGBA'或'HSVA'); 數值框依序為RGBA之4個、HSVA之4個
async function setNumMode(page, name) {
    let q = await page.evaluate((s) => {
        let e = Array.from(window.panelOf(0).querySelectorAll('.WButtonChipBtn')).find((v) => v.textContent.trim() === s)
        let b = e.getBoundingClientRect()
        return { x: b.left + b.width / 2, y: b.top + b.height / 2 }
    }, name)
    await page.mouse.click(q.x, q.y)
    await page.mouse.move(795, 595)
    await settle(page)
}


//dragPanelBar, 於選擇區內色域下方第i條(0為色相, 1為透明度)以真滑鼠由中央拖至寬度比例fx處
async function dragPanelBar(page, i, fx) {
    let q = await rectOf(page, '[style*="touch-action: none"]', i + 1)
    await dragMouse(page, [q.x + q.w / 2, q.y + q.h / 2], [q.x + fx * q.w, q.y + q.h / 2])
    await page.mouse.move(795, 595)
    await settle(page)
}


//POINTERS, 供firePointers使用之指標: 觸控第一指、第二指、另一次操作之第一指(觸控每次按下為新id), 滑鼠(id恆為1), 觸控筆, 觸控筆使用中落下之手掌
let POINTERS = {
    f1: { pointerType: 'touch', pointerId: 11, isPrimary: true },
    f2: { pointerType: 'touch', pointerId: 12, isPrimary: false },
    f3: { pointerType: 'touch', pointerId: 13, isPrimary: true },
    mouse: { pointerType: 'mouse', pointerId: 1, isPrimary: true },
    pen: { pointerType: 'pen', pointerId: 5, isPrimary: true },
    palm: { pointerType: 'touch', pointerId: 21, isPrimary: true },
}


//firePointers, 於分區版面之選擇區依序派發指標事件, 每項之後等畫面更新; 用於真滑鼠做不到之多指與小數座標
//  steps: [指標鍵, 'down'|'move'|'up'|'cancel', 位置, fx, fy], 位置為'field'、'hue'、'alpha'(fx、fy為其寬高之比例, 1為末1px)或'blank'(色域與色相間之空白)
async function firePointers(page, steps) {
    await page.evaluate(async ([list, ptrs]) => {
        for (let [who, type, where, fx = 0.5, fy = 0.5] of list) {
            let es = Array.from(window.panelOf(0).querySelectorAll('[style*="touch-action: none"]'))
            let q = es[{ field: 0, hue: 1, alpha: 2, blank: 0 }[where]].getBoundingClientRect()
            let x = q.left + fx * (q.width - 1)
            let y = where === 'blank' ? q.bottom + 4 : q.top + fy * (q.height - 1)
            let e = document.elementFromPoint(x, y)
            e.dispatchEvent(new PointerEvent(`pointer${type}`, {
                ...ptrs[who],
                bubbles: true,
                cancelable: true,
                composed: true,
                clientX: x,
                clientY: y,
                button: type === 'move' ? -1 : 0,
                buttons: type === 'down' || type === 'move' ? 1 : 0,
            }))
            await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        }
    }, [steps, POINTERS])
    await settle(page)
}


//clickConfirm, 點確認鈕
async function clickConfirm(page) {
    let q = await rectOf(page, '.WButtonChipBtn', -1 + await page.evaluate(() => window.panelOf(0).querySelectorAll('.WButtonChipBtn').length))
    await page.mouse.click(q.x + q.w / 2, q.y + q.h / 2)
    await page.waitForFunction(() => window.panelOf(0).getAttribute('state') === 'hidden', null, { timeout: 10000 })
    await page.mouse.move(795, 595)
    await settle(page)
}


//newColor, 面板內之待選色
let newColor = (page) => page.evaluate(() => window.colorsOf(0).panelBlocks[1])


//EVENT_STEPS, 事件守門情境: 依序操作, 每步之後記錄至當下為止之全部事件與待選色(彈窗已收合者為null)
let EVENT_STEPS = [
    ['開啟', (page) => openPanel(page)],
    ['切至色票', (page) => clickIcon(page, 1)],
    ['再點一次色票圖示', (page) => clickIcon(page, 1)],
    ['點一個色票', (page) => clickSwatch(page, 30)],
    ['切回色域', (page) => clickIcon(page, 0)],
    ['拖色域', (page) => dragField(page, 0.2, 0.3, 0.75, 0.5)],
    ['改數值', (page) => typeChannel(page, 0, '99')],
    ['確認', (page) => clickConfirm(page)],
    ['再開啟並拖色域後點外側', async (page) => {
        await openPanel(page)
        await dragField(page, 0.5, 0.5, 0.1, 0.9)
        await closePanel(page)
    }],
    ['由外部改value', async (page) => {
        await page.evaluate(() => window.setProps(0, { value: '#1565c0' }))
        await settle(page)
    }],
    ['開啟後未改即確認', async (page) => {
        await openPanel(page)
        await clickConfirm(page)
    }],
]


//captureEvents, 走完EVENT_STEPS, 回傳各步之{ step, log, now }
async function captureEvents(page, props) {
    await mount(page, { list: [props] })
    let rs = []
    for (let [step, fun] of EVENT_STEPS) {
        await fun(page)
        let log = await page.evaluate(() => window.log)
        let now = await page.evaluate(() => (window.ctOf(0) ? window.colorsOf(0).panelBlocks : null))
        rs.push({ step, log, now })
    }
    return rs
}


//EVENT_CASES, 事件守門之起始props
let EVENT_CASES = [
    { name: '預設', props: { value: 'rgba(121, 51, 255, 0.53)' } },
    { name: '全部顏色自訂且不顯示文字', props: { value: '#33cc66', showColorText: false, ...ALL_COLORS } },
]


//captureAll, 擷取全部守門情境(夾具內容)
async function captureAll(page) {
    let html = []
    for (let c of CASES) {
        html.push(await captureHtml(page, c))
    }
    let events = []
    for (let c of EVENT_CASES) {
        events.push({ name: c.name, steps: await captureEvents(page, c.props) })
    }
    //自檢: 展開之HTML含面板內容, 事件非空(空夾具比對恆過)
    assert.ok(html.every((h, i) => CASES[i].onlyClosed || h.open.length > 10000), 'panel not captured')
    assert.ok(events.every((e) => e.steps[e.steps.length - 1].log.length >= 5), 'events not captured')
    return { html, events }
}


export {
    readFixture,
    rectOf,
    VIEW,
    ALL_COLORS,
    CASES,
    EVENT_CASES,
    settle,
    mount,
    openPanel,
    closePanel,
    captureHtml,
    captureEvents,
    captureAll,
    clickIcon,
    clickSwatch,
    dragField,
    typeChannel,
    setNumMode,
    dragPanelBar,
    firePointers,
    clickConfirm,
    newColor
}
