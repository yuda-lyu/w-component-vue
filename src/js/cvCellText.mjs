import isnull from 'wsemi/src/isnull.mjs'
import isundefined from 'wsemi/src/isundefined.mjs'
import isstr from 'wsemi/src/isstr.mjs'
import isnum from 'wsemi/src/isnum.mjs'
import cstr from 'wsemi/src/cstr.mjs'


/**
 * 表格儲存格值轉顯示字串
 *
 * 表格元件須把任意型別之儲存格值顯示為文字，物件與陣列若直接交給DOM會被當成節點而拋錯，故統一轉為字串。
 * 規則依序判定：
 * 1. null與undefined回傳''
 * 2. 字串與數字(依wsemi之isstr、isnum判定，數字含Infinity，不含NaN與BigInt)經wsemi之cstr轉字串
 * 3. 其餘(物件、陣列、布林、Date、NaN等)以JSON.stringify轉字串，NaN因非isnum而得'null'；結果非字串(函數與Symbol得undefined)或轉換拋錯(循環參照、BigInt)回傳''
 *
 * 本函數不拋錯，且不改動輸入值
 *
 * @param {*} v 輸入任意值
 * @returns {String} 回傳顯示字串
 * @example
 *
 * console.log(cvCellText(null))
 * // => ''
 *
 * console.log(cvCellText(12.5))
 * // => '12.5'
 *
 * console.log(cvCellText('abc'))
 * // => 'abc'
 *
 * console.log(cvCellText({ a: 1 }))
 * // => '{"a":1}'
 *
 * console.log(cvCellText([1, 'b']))
 * // => '[1,"b"]'
 *
 * console.log(cvCellText(() => 1))
 * // => ''
 *
 * let o = {}
 * o.self = o
 * console.log(cvCellText(o))
 * // => ''
 *
 */
function cvCellText(v) {

    //null與undefined
    if (isnull(v) || isundefined(v)) {
        return ''
    }

    //字串與數字
    if (isstr(v) || isnum(v)) {
        return cstr(v)
    }

    //其餘, 結果非字串(函數與Symbol為undefined)或拋錯(循環參照與BigInt)皆為''
    try {
        let t = JSON.stringify(v)
        return isstr(t) ? t : ''
    }
    catch (err) {
        return ''
    }

}


export default cvCellText
