import size from 'lodash-es/size.js'
import iser from 'wsemi/src/iser.mjs'
import isnum from 'wsemi/src/isnum.mjs'
import isestr from 'wsemi/src/isestr.mjs'
import cdbl from 'wsemi/src/cdbl.mjs'


/**
 * 表格欄位排序用之自動轉型比較函數
 *
 * 可直接用於Array.prototype.sort，負數代表a排在b前，正數代表a排在b後，0代表視為相同。規則依序判定：
 * 1. 以wsemi之iser判無效(null、undefined、''、NaN、空物件、空陣列)：兩者皆無效回傳0，僅a無效回傳-1(無效者排前)，僅b無效回傳1
 * 2. 兩者皆為數字或數字字串(wsemi之isnum)：回傳cdbl(a) - cdbl(b)；Infinity經cdbl取Number.MAX_VALUE，故同號之Infinity相減為0而非NaN
 * 3. 兩者皆為非空字串：先比長度(lodash之size)，短者在前，回傳長度差；長度相同再回傳a.localeCompare(b)
 * 4. 其餘(數字對非數字字串、布林、函數等)回傳0，不比較
 *
 * 本函數不拋錯，且不改動輸入值
 *
 * @param {*} a 輸入值a
 * @param {*} b 輸入值b
 * @returns {Number} 回傳比較結果
 * @example
 *
 * console.log(['10', '9', 2, null, '1'].sort(autoComparator))
 * // => [null, '1', 2, '9', '10']
 *
 * console.log(['bb', 'a', 'ccc', 'aa'].sort(autoComparator))
 * // => ['a', 'aa', 'bb', 'ccc']
 *
 */
function autoComparator(a, b) {

    //若值無效
    let sa = iser(a)
    let sb = iser(b)
    if (sa && sb) {
        return 0
    }
    if (sa) {
        return -1
    }
    if (sb) {
        return 1
    }

    //若值為數字
    if (isnum(a) && isnum(b)) {
        return cdbl(a) - cdbl(b)
    }

    //若值為字串, 先比長度越小越前面, 長度相同則用localeCompare比較
    if (isestr(a) && isestr(b)) {
        let la = size(a)
        let lb = size(b)
        if (la !== lb) {
            return la - lb
        }
        return a.localeCompare(b)
    }

    //不比較
    return 0
}


export default autoComparator
