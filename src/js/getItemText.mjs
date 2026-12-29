import get from 'lodash-es/get.js'
import isobj from 'wsemi/src/isobj.mjs'


/**
 * 取得選項之顯示文字
 *
 * 項目為物件時取其keyText之值，不是物件時取項目本身；規則：
 * 1. 值為數字、布林值時轉為字串，故0顯示'0'，false顯示'false'
 * 2. 值為null、undefined或物件無此鍵時為''
 * 3. 其餘(字串、物件、陣列等)原樣回傳
 *
 * @param {*} item 輸入項目，可為物件或字串等
 * @param {String} keyText 輸入項目為物件時，存放顯示文字之鍵值字串
 * @returns {*} 回傳顯示文字
 * @example
 *
 * console.log(getItemText({ id: 1, text: 'abc' }, 'text'))
 * // => 'abc'
 *
 * console.log(getItemText({ id: 1, text: 0 }, 'text'))
 * // => '0'
 *
 * console.log(getItemText({ id: 1 }, 'text'))
 * // => ''
 *
 * console.log(getItemText('abc', 'text'))
 * // => 'abc'
 *
 */
function getItemText(item, keyText) {
    let t = isobj(item) ? get(item, keyText, '') : item
    if (t === null || t === undefined) {
        return ''
    }
    if (typeof t === 'number' || typeof t === 'boolean') {
        return String(t)
    }
    return t
}


export default getItemText
