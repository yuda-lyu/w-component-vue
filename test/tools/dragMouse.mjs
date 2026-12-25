//dragMouse, 以真滑鼠按下起點、依序移至各點後放開, 座標為頁面之px
//  按下與每次移動後各待兩個影格, 使提示窗與過場等隨指標改變之畫面於下一步之前已更新(同真人操作); 不待者, 結果隨機器快慢而異
async function dragMouse(page, from, ...tos) {
    let frames = () => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    await page.mouse.move(...from)
    await page.mouse.down()
    await frames()
    for (let to of tos) {
        await page.mouse.move(...to)
        await frames()
    }
    await page.mouse.up()
}


export default dragMouse
