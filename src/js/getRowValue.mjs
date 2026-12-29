import get from 'lodash-es/get.js'
import has from 'lodash-es/has.js'
import toPath from 'lodash-es/toPath.js'


//getRowValue, 依key取列之欄位值, 供表格類函數共用; 取不到為undefined
//  1.key可為路徑(如'a.b'), 規則同lodash之get
//  2.key(路徑則為其任一層)為物件之內建成員名(如'constructor'、'toString'、'__proto__')者, 只認列之自有欄位, 避免把內建成員當成資料
//  3.其餘鍵照常取值, 含由類別所定義之getter
function getRowValue(row, key) {
    if (has(row, key)) {
        return get(row, key)
    }
    let isBuiltin = (k) => k in Object.prototype
    if (isBuiltin(key) || toPath(key).some(isBuiltin)) {
        return undefined
    }
    return get(row, key)
}


export default getRowValue
