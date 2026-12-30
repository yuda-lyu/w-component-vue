import get from 'lodash-es/get.js'
import isestr from 'wsemi/src/isestr.mjs'
import isarr from 'wsemi/src/isarr.mjs'
import isfun from 'wsemi/src/isfun.mjs'
import getRowValue from './getRowValue.mjs'
import createCallErrorOnce from './createCallErrorOnce.mjs'


//toText, 欄位值轉文字: null、undefined與無法轉換者(如無原型之物件、Symbol)為''
let toText = (v) => {
    if (v === null || v === undefined || typeof v === 'symbol') {
        return ''
    }
    try {
        return String(v)
    }
    catch (err) {
        return ''
    }
}


//toWords, 取出有效關鍵字: 非空字串, 或數字(以其文字比對); 其餘(null、undefined、''、NaN、布林、物件等)視同未給
let toWords = (filterall) => {
    let rs = []
    let vs = isarr(filterall) ? filterall : [filterall]
    vs.forEach((v) => {
        if (isestr(v)) {
            rs.push(v)
        }
        else if (typeof v === 'number' && !Number.isNaN(v)) {
            rs.push(String(v))
        }
    })
    return rs
}


/**
 * 依關鍵字對各列之欄位過濾列
 *
 * 表格元件之全表過濾(filterall)。規則：
 * 1. rows不是陣列，回傳[]
 * 2. filterall為''或其他無效值(null、undefined、NaN、布林、物件等)視同未給，不過濾，回傳輸入之同一陣列(同一參照)
 * 3. 否則各列逐欄比對，任一欄之文字含有關鍵字(字面比對，區分大小寫)即保留；各欄分開比對，不因相鄰兩欄之文字相接而命中，結果與鍵之順序無關；回傳保留之列所組成之新陣列(順序同輸入)
 * 4. filterall為數字者以其文字比對；為陣列者視為多個關鍵字，任一關鍵字於任一欄命中即保留，其內之無效值略去，全部無效者視同未給
 * 5. 欄位值之文字預設為轉字串之結果(null與undefined視為空)；比對之欄位預設為列之全部鍵
 * 6. 讀取欄位值或opt.getText拋錯者，該欄視為空文字，該列其餘欄與其他列照常比對
 *
 * 本函數不改動輸入之rows與其各列
 *
 * @param {Array} rows 輸入列物件陣列
 * @param {String|Number|Array} filterall 輸入關鍵字，或關鍵字陣列
 * @param {Object} [opt={}] 輸入設定物件，預設{}
 * @param {Array} [opt.keys=null] 輸入參與比對之欄位key陣列，其餘欄位不比對，key為字面鍵名(含'.'者不解析為路徑)，取值規則同pickRowsByKeys；空陣列代表無欄位參與，故有關鍵字時回傳[]；不是陣列時比對列之全部鍵，預設null
 * @param {Function} [opt.getText=null] 輸入取得欄位文字之函數，傳入(value,key,row)，回傳比對用文字，供以畫面顯示之文字比對；預設null
 * @param {Function} [opt.onError=null] 輸入讀取欄位值或opt.getText拋錯時之回呼函數，傳入(err,{key,row})，每次過濾至多呼叫1次(第一個拋錯之欄)，其自身拋錯不影響結果；預設null
 * @returns {Array} 回傳過濾後之陣列
 * @example
 *
 * let rows = [{ a: 'abc', b: 1 }, { a: 'xyz', b: 2 }]
 * console.log(filterRowsByAll(rows, 'y'))
 * // => [{ a: 'xyz', b: 2 }]
 *
 * console.log(filterRowsByAll(rows, 'c1'))
 * // => []
 *
 * console.log(filterRowsByAll(rows, '') === rows)
 * // => true
 *
 * console.log(filterRowsByAll(rows, '1', { keys: ['a'] }))
 * // => []
 *
 * console.log(filterRowsByAll(rows, 'No.2', { getText: (value, key) => key === 'b' ? `No.${value}` : value }))
 * // => [{ a: 'xyz', b: 2 }]
 *
 */
function filterRowsByAll(rows, filterall, opt = {}) {

    //check
    if (!isarr(rows)) {
        return []
    }

    //words
    let words = toWords(filterall)
    if (words.length === 0) {
        return rows
    }

    //keys, getText
    let keys = get(opt, 'keys', null)
    let getText = get(opt, 'getText', null)
    let useKeys = isarr(keys)
    let useText = isfun(getText)

    //callError, 只通知第一個拋錯之欄
    let callError = createCallErrorOnce(get(opt, 'onError', null))

    //getCellText, 取欄位文字, 拋錯者視為空文字
    let getCellText = (row, key) => {
        try {
            let value = useKeys ? getRowValue(row, key) : row[key]
            return toText(useText ? getText(value, key, row) : value)
        }
        catch (err) {
            callError(err, { key, row })
            return ''
        }
    }

    //isHit, 欄位文字含任一關鍵字
    let isHit = (row, key) => {
        let t = getCellText(row, key)
        return words.some((word) => t.includes(word))
    }

    return rows.filter((row) => {
        if (useKeys) {
            return keys.some((key) => isHit(row, key))
        }
        if (row === null || row === undefined) {
            return false
        }
        return Object.keys(row).some((key) => isHit(row, key))
    })
}


export default filterRowsByAll
