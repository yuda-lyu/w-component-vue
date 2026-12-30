import get from 'lodash-es/get.js'
import isarr from 'wsemi/src/isarr.mjs'
import setOwnKey from 'wsemi/src/setOwnKey.mjs'
import getRowValue from './getRowValue.mjs'
import createCallErrorOnce from './createCallErrorOnce.mjs'


/**
 * 依keys由各列取出欄位，回傳新列物件陣列
 *
 * 表格元件下載、上傳與輸出時，須只保留顯示中欄位並使各列皆具完整之keys。規則：
 * 1. rows或keys不是陣列，或keys為空陣列，回傳[]
 * 2. key為字面鍵名，含'.'者(如'a.b')亦為一個鍵名，不解析為路徑，要輸出巢狀值者請先展開為列之欄位；取不到或值為undefined者為''，null則維持null。key為物件之內建成員名(如'constructor'、'toString'、'__proto__')者，只認列之自有欄位，列無此欄位即為''。列為原始值(字串、數字等)、null或undefined者沒有欄位，各鍵皆為''
 * 3. 取得之值以「自有鍵」寫入新列物件，含鍵名為'__proto__'者，故結果物件之原型恆為Object.prototype
 * 4. 結果之各列為新物件，不改動輸入之rows與其各列；結果之鍵序同keys，重複之key只留一個
 * 5. 讀取欄位值拋錯者，該欄為''，該列其餘欄與其他列照常取值
 *
 * @param {Array} rows 輸入列物件陣列
 * @param {Array} keys 輸入欄位key陣列
 * @param {Object} [opt={}] 輸入設定物件，預設{}
 * @param {Function} [opt.onError=null] 輸入讀取欄位值拋錯時之回呼函數，傳入(err,{key,row})，每次呼叫本函數至多呼叫1次(第一個拋錯之欄)，其自身拋錯不影響結果；預設null
 * @returns {Array} 回傳新列物件陣列
 * @example
 *
 * let rows = [{ a: 1, 'b.c': 2, d: { e: 4 } }, { a: 3 }]
 * console.log(pickRowsByKeys(rows, ['a', 'b.c', 'd.e']))
 * // => [{ a: 1, 'b.c': 2, 'd.e': '' }, { a: 3, 'b.c': '', 'd.e': '' }]
 *
 * console.log(pickRowsByKeys(rows, ['a', 'constructor']))
 * // => [{ a: 1, constructor: '' }, { a: 3, constructor: '' }]
 *
 * console.log(pickRowsByKeys(rows, []))
 * // => []
 *
 * let row = { a: 1, get b() { throw new Error('no b') } }
 * console.log(pickRowsByKeys([row], ['a', 'b'], { onError: (err, { key }) => console.log(key, err.message) }))
 * // => b no b
 * // => [{ a: 1, b: '' }]
 *
 */
function pickRowsByKeys(rows, keys, opt = {}) {

    //check
    if (!isarr(rows) || !isarr(keys) || keys.length === 0) {
        return []
    }

    //names, 結果之鍵名, setOwnKey只收字串與Symbol
    let names = keys.map((key) => (typeof key === 'symbol' ? key : String(key)))

    //callError, 只通知第一個拋錯之欄
    let callError = createCallErrorOnce(get(opt, 'onError', null))

    //getCell, 取欄位值, 無值與讀取拋錯者為''
    let getCell = (row, key) => {
        try {
            let v = getRowValue(row, key)
            return v === undefined ? '' : v
        }
        catch (err) {
            callError(err, { key, row })
            return ''
        }
    }

    let rs = new Array(rows.length)
    for (let i = 0; i < rows.length; i++) {
        let row = rows[i]
        let r = {}
        for (let j = 0; j < keys.length; j++) {
            setOwnKey(r, names[j], getCell(row, keys[j]))
        }
        rs[i] = r
    }

    return rs
}


export default pickRowsByKeys
