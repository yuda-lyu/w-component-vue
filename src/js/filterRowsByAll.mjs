import join from 'lodash-es/join.js'
import values from 'lodash-es/values.js'
import isarr from 'wsemi/src/isarr.mjs'
import binstr from 'wsemi/src/binstr.mjs'


/**
 * 依字串對全部欄位過濾列
 *
 * 表格元件之全表過濾(filterall)。規則：
 * 1. rows不是陣列，回傳[]
 * 2. filterall為''，不過濾，回傳輸入之同一陣列(同一參照)
 * 3. 否則各列以join(values(row), '')把全部欄位值串接為一個字串(無分隔字元，故可跨欄位比對；null與undefined視為空)，經wsemi之binstr判斷是否含有filterall(區分大小寫)，含有者保留，回傳保留之列所組成之新陣列(順序同輸入)
 *
 * 本函數不改動輸入之rows與其各列
 *
 * @param {Array} rows 輸入列物件陣列
 * @param {String} filterall 輸入過濾字串
 * @returns {Array} 回傳過濾後之陣列
 * @example
 *
 * let rows = [{ a: 'abc', b: 1 }, { a: 'xyz', b: 2 }]
 * console.log(filterRowsByAll(rows, 'y'))
 * // => [{ a: 'xyz', b: 2 }]
 *
 * console.log(filterRowsByAll(rows, 'c1'))
 * // => [{ a: 'abc', b: 1 }]
 *
 * console.log(filterRowsByAll(rows, '') === rows)
 * // => true
 *
 */
function filterRowsByAll(rows, filterall) {

    //check
    if (!isarr(rows)) {
        return []
    }
    if (filterall === '') {
        return rows
    }

    return rows.filter((row) => {
        let c = join(values(row), '')
        return binstr(c, filterall)
    })
}


export default filterRowsByAll
