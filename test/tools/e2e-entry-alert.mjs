import WAlert from '@src/components/WAlert.mjs'


//e2e-entry-alert: e2e-alert.test.mjs之測試頁入口, 以套件之WAlert(即範例中之this.$alert)顯示訊息
//  window.callAlert(msg, opt)呼叫WAlert並回傳序號; window.resolved記錄已resolve之序號(依resolve先後)
//  window.alerts()讀取畫面上之訊息元素(div#alt-*), 依元素於body內之順序


let seq = 0

window.resolved = []

window.callAlert = (msg, opt) => {
    seq += 1
    let id = seq
    let p = WAlert(msg, opt)
    window.returnedPromise = !!(p && typeof p.then === 'function')
    p.then(() => {
        window.resolved.push(id)
    })
    return id
}

window.alerts = () => Array.from(document.querySelectorAll('div[id^="alt-"]')).map((el) => {
    let r = el.getBoundingClientRect()
    let s = getComputedStyle(el)
    return {
        text: el.innerText.trim(),
        rect: { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom },
        position: s.position,
        zIndex: s.zIndex,
    }
})
