/**
 * 判斷父元件是否於模板監聽指定事件，供元件決定無人接收時改為輸出至主控台
 *
 * 事件修飾once、capture、passive編譯後於$listeners之鍵名前加上記號(依序為&、~、!，即passive、once、capture)，元件以$emit發送時皆會收到，故去除記號後比對
 * 以@事件.once監聽者，已觸發過一次之後仍視為有監聽
 *
 * 給予之處理函數為undefined或null者視為未監聽
 *
 * @param {Object} vo 輸入Vue元件實例物件
 * @param {String} name 輸入事件名稱字串
 * @returns {Boolean} 回傳是否監聽布林值
 * @example
 *
 * console.log(hasListener({ $listeners: { error: () => {} } }, 'error'))
 * // => true
 *
 * console.log(hasListener({ $listeners: { '~error': () => {} } }, 'error')) //@error.once
 * // => true
 *
 * console.log(hasListener({ $listeners: { error: undefined } }, 'error'))
 * // => false
 *
 * console.log(hasListener({ $listeners: { click: () => {} } }, 'error'))
 * // => false
 *
 */
function hasListener(vo, name) {
    let listeners = vo.$listeners
    return Object.keys(listeners).some((key) => {
        return key.replace(/^&?~?!?/, '') === name && Boolean(listeners[key])
    })
}


export default hasListener
