//settlePage, 等頁面靜止: 頁面之window.snapAll()(各實例正規化HTML之串接, 由入口檔提供)連續300ms不變, 且無進行中之CSS過場, 即回傳
//  HTML不變時過場仍可在進行, 其間計算後樣式非終值; 無限次之動畫(如載入圖示)不等
//  以內容判定而不等固定時間; 300ms大於尺寸偵測之輪詢間隔與元件內過場登記之時差
async function settlePage(page) {
    await page.evaluate(() => {
        window.__snap = null
    })
    await page.waitForFunction(() => {
        let v = window.snapAll()
        let moving = document.getAnimations().some((a) => a instanceof window.CSSTransition && a.playState !== 'finished')
        if (window.__snap !== v || moving) {
            window.__snap = v
            window.__since = performance.now()
            return false
        }
        return performance.now() - window.__since >= 300
    }, null, { timeout: 20000, polling: 'raf' })
}


export default settlePage
