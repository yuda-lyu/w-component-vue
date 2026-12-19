//evKeydownActivate, 鍵盤啟動自製控制項(原生button之空白鍵行為; 同WTooltip、WPopup觸發層之寫法), 供各組件共用:
//  略過修飾鍵與輸入法組字中; 阻止空白鍵預設之捲動頁面(停用者亦阻止, 由fun自行判定是否動作); 按住不放之重複事件不重複啟動


//isPlainKey, 事件未帶Alt、Ctrl、Meta且非組字中
//  組字中另以keyCode 229判定: 部分輸入法(Windows之微軟注音實測)確認字之Enter放開事件isComposing已為false, 惟keyCode仍為229
function isPlainKey(ev) {
    return !(ev.altKey || ev.ctrlKey || ev.metaKey || ev.isComposing || ev.keyCode === 229)
}


/**
 * 放開Enter(keyup)時呼叫fun, 供以keyup.enter啟動之停駐點守衛
 *
 * @param {KeyboardEvent} ev 輸入keyup事件(綁定端須以.enter修飾符限定按鍵)
 * @param {Function} fun 輸入啟動函數, 傳入ev
 * @param {Object} [opt={}] 輸入設定物件
 * @param {Boolean} [opt.anyTarget=false] 是否受理事件目標非監聽元素本身(其內僅有組件自身之元素)者, 預設false
 */
function evKeyupEnter(ev, fun, opt = {}) {
    if (!opt.anyTarget && ev.target !== ev.currentTarget) {
        return
    }
    if (!isPlainKey(ev)) {
        return
    }
    fun(ev)
}


/**
 * 按下空白鍵(可選含Enter)時呼叫fun
 *
 * @param {KeyboardEvent} ev 輸入keydown事件
 * @param {Function} fun 輸入啟動函數, 傳入ev
 * @param {Object} [opt={}] 輸入設定物件
 * @param {Boolean} [opt.enter=false] 是否Enter亦啟動(組件另以keyup.enter啟動者勿開啟), 預設false
 * @param {Boolean} [opt.anyTarget=false] 是否受理事件目標非監聽元素本身(其內僅有組件自身之元素)者, 預設false
 */
function evKeydownActivate(ev, fun, opt = {}) {
    if (!opt.anyTarget && ev.target !== ev.currentTarget) {
        return
    }
    if (!isPlainKey(ev)) {
        return
    }
    let isSpace = ev.key === ' ' || ev.key === 'Spacebar'
    if (!isSpace && !(opt.enter && ev.key === 'Enter')) {
        return
    }
    ev.preventDefault()
    if (ev.repeat) {
        return
    }
    fun(ev)
}


export { isPlainKey, evKeyupEnter }
export default evKeydownActivate
