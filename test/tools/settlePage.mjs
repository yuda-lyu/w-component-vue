//settlePage, 等頁面靜止: 頁面之window.snapAll()(各實例正規化HTML之串接, 由入口檔提供)連續300ms不變, 且無進行中之CSS過場、WDynamicList已量得各列之高, 即回傳
//  HTML不變時過場仍可在進行, 其間計算後樣式非終值; 無限次之動畫(如載入圖示)不等
//  WDynamicList於列之內容改變後, 須經去抖動與延遲才重新量測, 負載高時其間HTML可超過300ms不變; 故以各列所記之高(h屬性)等於實際高度判定已量得
//  以內容判定而不等固定時間; 300ms大於尺寸偵測之輪詢間隔與元件內過場登記之時差
async function settlePage(page) {
    await page.evaluate(() => {
        window.__snap = null
    })
    await page.waitForFunction(() => {
        let v = window.snapAll()
        let moving = document.getAnimations().some((a) => a instanceof window.CSSTransition && a.playState !== 'finished')
        let measuring = [...document.querySelectorAll('[nowshow][h]')].some((e) => {
            let c = e.firstElementChild
            return c && c.getClientRects().length > 0 && String(c.offsetHeight) !== e.getAttribute('h') //未被繪製者不量測
        })
        if (window.__snap !== v || moving || measuring) {
            window.__snap = v
            window.__since = performance.now()
            return false
        }
        return performance.now() - window.__since >= 300
    }, null, { timeout: 20000, polling: 'raf' })
}


export default settlePage
