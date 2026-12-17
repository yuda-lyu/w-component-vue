import get from 'lodash-es/get.js'
import isarr from 'wsemi/src/isarr.mjs'


/**
 * 依keys由各列取出欄位，回傳新列物件陣列
 *
 * 表格元件下載、上傳與輸出時，須只保留顯示中欄位並使各列皆具完整之keys。規則：
 * 1. rows或keys不是陣列，或keys為空陣列，回傳[]
 * 2. 各列以lodash之get(row, key, '')取值，故key可為路徑(如'a.b')；取不到(結果為undefined)時為''，null則維持null
 * 3. 取得之值以「自有鍵」寫入新列物件，含鍵名為'__proto__'者(以賦值寫入會改設原型而非建立自有鍵，值遺失或改變原型)，故結果物件之原型恆為Object.prototype
 * 4. 結果之各列為新物件，不改動輸入之rows與其各列；結果之鍵序同keys，重複之key只留一個
 *
 * 注意：列不具自有'__proto__'鍵時，get(row, '__proto__', '')依lodash之規則取得row之原型(Object.prototype)，故keys含'__proto__'者宜自行避免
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
 * console.log(pickRowsByKeys(rows, []))
 * // => []
 *
 */
function pickRowsByKeys(rows, keys) {

    //check
    if (!isarr(rows) || !isarr(keys) || keys.length === 0) {
        return []
    }

    let rs = new Array(rows.length)
    for (let i = 0; i < rows.length; i++) {
        let row = rows[i]
        let r = {}
        for (let j = 0; j < keys.length; j++) {
            let key = keys[j]
            let v = get(row, key, '')
            if (key === '__proto__') {
                //賦值會改設原型, 故以defineProperty建立自有鍵
                Object.defineProperty(r, key, { value: v, writable: true, enumerable: true, configurable: true })
            }
            else {
                r[key] = v
            }
        }
        rs[i] = r
    }

    return rs
}


export default pickRowsByKeys
