import isenum from 'wsemi/src/isenum.mjs'
import cdbl from 'wsemi/src/cdbl.mjs'


/**
 * 取有效數字，無效時取預設值，供元件之數值prop使用，使無效值視同未給
 *
 * 有效數字依wsemi之isenum判定：有限數字與十進位寫法之數字字串(含科學記號，前後空白不計)為有效；
 * null、undefined、''、空白、布林、NaN、Infinity、'0x10'、非數字字串、陣列、物件皆為無效
 *
 * 不可以cdbl代替：cdbl於無效時一律回0，且收Infinity(轉為極大值)，無法區分「給0」與「無效」
 *
 * @param {*} v 輸入任意值
 * @param {*} def 輸入無效時之回傳值
 * @param {Object} [opt] 輸入範圍設定物件，鍵值同isenum(min、max、gt、lt)，超出範圍視為無效，預設不限範圍
 * @returns {*} 回傳數字，或無效時之def
 * @example
 *
 * console.log(numOr(12.5, 1))
 * // => 12.5
 *
 * console.log(numOr('12.5', 1))
 * // => 12.5
 *
 * console.log(numOr(null, 1))
 * // => 1
 *
 * console.log(numOr(Infinity, 1))
 * // => 1
 *
 * console.log(numOr(-3, 1, { min: 0 }))
 * // => 1
 *
 */
function numOr(v, def, opt) {
    return isenum(v, opt) ? cdbl(v) : def
}


export default numOr
