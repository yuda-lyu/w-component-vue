import isstr from 'wsemi/src/isstr.mjs'
import isestr from 'wsemi/src/isestr.mjs'
import cdbl from 'wsemi/src/cdbl.mjs'
import dig from 'wsemi/src/dig.mjs'
import oc from 'wsemi/src/color.mjs'
import convertColor from './convertColor.mjs'
import numOr from './numOr.mjs'


//colorSelectValue: WColorSelect待選色之狀態與換算, 兩版面共用, 不碰DOM(toCssColor另以CSS.supports查詢瀏覽器)
//  狀態st為{ h: 0~360, s: 0~1, v: 0~1, a: 0~1 }, h、s、v不取整: 取整後之hsv多半轉不回原本之rgb
//  RGB與HSV之公式一律用wsemi之color, 不得於本檔或元件內自寫


//channels, 各通道之上限(下限皆為0)與顯示及操作所用之小數位數
let channels = {
    r: { max: 255, digits: 0 },
    g: { max: 255, digits: 0 },
    b: { max: 255, digits: 0 },
    h: { max: 360, digits: 0 },
    s: { max: 1, digits: 2 },
    v: { max: 1, digits: 2 },
    a: { max: 1, digits: 2 },
}


//isRgb, 是否為須由狀態換算之通道
let isRgb = (key) => key === 'r' || key === 'g' || key === 'b'


/**
 * 是否為有效顏色字串，以解析顏色所用之wsemi color為準，可解析即有效
 *
 * @param {*} c 輸入任意值
 * @returns {Boolean} 回傳是否有效布林值
 */
function isColor(c) {
    if (!isestr(c)) {
        return false
    }
    try {
        oc.toRgba(c)
        return true
    }
    catch (err) {
        return false
    }
}


/**
 * 元件之顏色參數: 本套件之色名先換算(見convertColor), 不可辨識者(含空字串與非字串)以預設代替
 *
 * @param {*} c 輸入任意值
 * @param {*} def 輸入不可辨識時之回傳值
 * @returns {*} 回傳可辨識之顏色字串，或def
 */
function colorOr(c, def) {
    let r = isestr(c) ? convertColor(c) : null //convertColor不收空字串與非字串
    return isColor(r) ? r : def
}


/**
 * 通道值依該通道之小數位數取整
 *
 * @param {String} key 輸入通道字串，可選'r'、'g'、'b'、'h'、's'、'v'、'a'
 * @param {Number} v 輸入通道值數字
 * @param {Number} [digits=channels[key].digits] 輸入小數位數，預設為該通道者
 * @returns {Number} 回傳取整後數字
 */
function roundChannel(key, v, digits = channels[key].digits) {
    return cdbl(dig(v, digits))
}


/**
 * 顏色轉為狀態
 *
 * 灰階(s為0)之色相與黑色(v為0)之色相及飽和度無法由顏色得知，沿用目前狀態者，使滑桿與游標不跳動
 *
 * @param {String|Object} c 輸入有效顏色字串或物件(例如{ r, g, b, a })，無效時拋錯
 * @param {Object} [prev=null] 輸入目前狀態物件，給null時不沿用，預設null
 * @returns {Object} 回傳新狀態物件
 */
function parseValue(c, prev = null) {
    let { h, s, v, a } = oc.toHsva(c, { useRound: false })
    if (prev !== null) {
        if (v === 0) {
            h = prev.h
            s = prev.s
        }
        else if (s === 0) {
            h = prev.h
        }
    }
    return { h, s, v, a }
}


/**
 * 狀態轉為顏色字串
 *
 * @param {Object} st 輸入狀態物件
 * @returns {String} 回傳'rgba(r, g, b, a)'字串，r、g、b為整數，a至多3位小數
 */
function toValue(st) {
    return oc.toRgbaString(st)
}


/**
 * 顏色字串轉為可供CSS使用者
 *
 * 可解析而非CSS顏色之字串(例如'#12'、'hsv(210, 50%, 60%)')直接用於樣式時會被瀏覽器忽略，故先換算；無CSS.supports之環境一律換算
 *
 * @param {*} c 輸入任意值
 * @returns {*} 回傳'rgba(r, g, b, a)'字串，c已為CSS顏色或無法解析時原樣回傳
 */
function toCssColor(c) {
    if (!isColor(c)) {
        return c
    }
    if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('color', c)) {
        return c
    }
    return toValue(parseValue(c))
}


/**
 * 解析色碼文字，收3、6、8碼，不分大小寫，頭尾空白與開頭之半形或全形井字號不計
 *
 * @param {*} text 輸入任意值
 * @returns {Object|null} 回傳{ r, g, b, a, short }，3與6碼時a為null，8碼時a為0至1，short僅3碼時為true；無法解析時回傳null
 */
function parseHex(text) {

    //check
    if (!isstr(text)) {
        return null
    }

    //hex
    let hex = text.trim().replace(/^[#＃]/, '')
    if (!/^([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(hex)) {
        return null
    }

    let short = hex.length === 3
    if (short) {
        hex = hex.replace(/./g, '$&$&')
    }

    let { r, g, b, a } = oc.toRgba(`#${hex}`)

    return { r, g, b, a: hex.length === 8 ? a : null, short }
}


/**
 * 狀態轉為色碼文字
 *
 * @param {Object} st 輸入狀態物件
 * @returns {String} 回傳含#之大寫色碼，透明度小於1時為8碼，否則為6碼
 */
function formatHex(st) {
    let hex = st.a < 1 ? oc.toHex8String(st) : oc.toHexString(st)
    return hex.toUpperCase()
}


/**
 * 改變狀態之一個通道
 *
 * 超出該通道範圍者夾到範圍；r、g、b取整數，a取至指定之小數位數，h、s、v不取整
 *
 * @param {Object} st 輸入狀態物件
 * @param {String} key 輸入通道字串，可選'r'、'g'、'b'、'h'、's'、'v'、'a'
 * @param {*} v 輸入通道值，為有效數字或數字字串，無效時回傳原狀態
 * @param {Number} [digitsAlpha=2] 輸入透明度之小數位數，預設2
 * @returns {Object} 回傳新狀態物件，無效時為原狀態物件
 */
function setChannel(st, key, v, digitsAlpha = channels.a.digits) {

    //check
    v = numOr(v, null)
    if (v === null) {
        return st
    }

    v = Math.min(Math.max(v, 0), channels[key].max)

    if (isRgb(key)) {
        return parseValue({ ...oc.toRgba(st), [key]: roundChannel(key, v), a: st.a }, st)
    }
    if (key === 'a') {
        v = roundChannel(key, v, digitsAlpha)
    }
    return { ...st, [key]: v }
}


/**
 * 狀態之一個通道轉為顯示文字
 *
 * @param {Object} st 輸入狀態物件
 * @param {String} key 輸入通道字串，可選'r'、'g'、'b'、'h'、's'、'v'、'a'
 * @returns {String} 回傳文字，r、g、b、h為整數，s、v、a至多2位小數且不留尾零
 */
function formatChannel(st, key) {
    let v = isRgb(key) ? oc.toRgba(st)[key] : st[key]
    return String(roundChannel(key, v))
}


export {
    channels,
    isColor,
    roundChannel,
    colorOr,
    parseValue,
    toValue,
    toCssColor,
    parseHex,
    formatHex,
    setChannel,
    formatChannel
}
