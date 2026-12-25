/**
 * 追蹤以指標主鍵(含觸控筆之橡皮擦端)按住元素之期間，按下時以fun(true)通知，結束時以fun(false)通知
 *
 * 放開可能發生於元素之外，故按住期間於window以捕獲階段監聽pointerup與pointercancel。
 * 多指時以pointerId分辨：只計入按下時經press受理之指標，其全部放開或取消才算結束，其他指標之放開不影響。
 * 事件無pointerId(合成事件)時無從分辨，視為同一指標；無button屬性者視為可按下。
 * 放開事件遺失時，由同型指標(pointerType)之下一次主要按下(isPrimary為true，代表按下時無其他同型指標在場)恢復：同型之舊指標不再計入，因此無指標按住者先以fun(false)通知結束，再以fun(true)通知重新按下。
 * 離開元素、所在彈窗收合、元件銷毀等提早結束之情形由呼叫端呼叫release。
 *
 * @param {Function} fun 輸入通知函數，傳入是否按住布林值
 * @returns {Object} 回傳物件，press為pointerdown之處理函數，release為結束函數，未按住時呼叫release無作用
 */
function trackPress(fun) {
    let pressed = false

    //ids, 按住中各指標之pointerId(無者為undefined)對應其pointerType
    let ids = new Map()

    let release = () => {
        if (!pressed) {
            return
        }
        pressed = false
        ids.clear()
        window.removeEventListener('pointerup', end, true)
        window.removeEventListener('pointercancel', end, true)
        fun(false)
    }

    let end = (ev) => {
        ids.delete(ev.pointerId)
        if (ids.size === 0 || ids.has(undefined) || ev.pointerId === undefined) {
            release()
        }
    }

    let press = (ev) => {
        if ('button' in ev && ev.button !== 0 && ev.button !== 5) {
            return
        }
        if (ev.isPrimary === true) {
            ids.forEach((type, id) => {
                if (type === ev.pointerType) {
                    ids.delete(id)
                }
            })
            if (ids.size === 0) {
                release()
            }
        }
        ids.set(ev.pointerId, ev.pointerType)
        if (pressed) {
            return
        }
        pressed = true
        window.addEventListener('pointerup', end, true)
        window.addEventListener('pointercancel', end, true)
        fun(true)
    }

    return { press, release }
}


export default trackPress
