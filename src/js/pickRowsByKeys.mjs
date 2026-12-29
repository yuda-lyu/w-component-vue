import isarr from 'wsemi/src/isarr.mjs'
import setOwnKey from 'wsemi/src/setOwnKey.mjs'
import getRowValue from './getRowValue.mjs'


/**
 * 依keys由各列取出欄位，回傳新列物件陣列
 *
 * 表格元件下載、上傳與輸出時，須只保留顯示中欄位並使各列皆具完整之keys。規則：
 * 1. rows或keys不是陣列，或keys為空陣列，回傳[]
 * 2. 各列以lodash之get(row, key, '')取值，key可為路徑(如'a.b')；取不到或值為undefined者為''，null則維持null。key(路徑則為其任一層)為物件之內建成員名(如'constructor'、'toString'、'__proto__')者，只認列之自有欄位，列無此欄位即為''
 * 3. 取得之值以「自有鍵」寫入新列物件，含鍵名為'__proto__'者，故結果物件之原型恆為Object.prototype
 * 4. 結果之各列為新物件，不改動輸入之rows與其各列；結果之鍵序同keys，重複之key只留一個
 *
 * @param {Array} rows 輸入列物件陣列
 * @param {Array} keys 輸入欄位key陣列
 * @returns {Array} 回傳新列物件陣列
 * @example
 *
 * let rows = [{ a: 1, b: { c: 2 } }, { a: 3 }]
 * console.log(pickRowsByKeys(rows, ['a', 'b.c', 'x']))
 * // => [{ a: 1, 'b.c': 2, x: '' }, { a: 3, 'b.c': '', x: '' }]
 *
 * console.log(pickRowsByKeys(rows, ['a', 'constructor']))
 * // => [{ a: 1, constructor: '' }, { a: 3, constructor: '' }]
 *
 * console.log(pickRowsByKeys(rows, []))
 * // => []
 *
 */
function pickRowsByKeys(rows, keys) {

    //check
    if (!isarr(rows) || !isarr(keys) || keys.length === 0) {
        return []
    }

    //names, 結果之鍵名, setOwnKey只收字串與Symbol
    let names = keys.map((key) => (typeof key === 'symbol' ? key : String(key)))

    let rs = new Array(rows.length)
    for (let i = 0; i < rows.length; i++) {
        let row = rows[i]
        let r = {}
        for (let j = 0; j < keys.length; j++) {
            let v = getRowValue(row, keys[j])
            setOwnKey(r, names[j], v === undefined ? '' : v)
        }
        rs[i] = r
    }

    return rs
}


export default pickRowsByKeys
