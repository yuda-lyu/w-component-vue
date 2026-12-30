import isObject from 'lodash-es/isObject.js'


//getRowValue, 依key取列之欄位值, 供表格類函數共用; 取不到為undefined
//  1.key為字面鍵名, 含'.'者(如'a.b')亦為一個鍵名, 不解析為路徑
//  2.key為物件之內建成員名(如'constructor'、'toString'、'__proto__')者, 只認列之自有欄位, 避免把內建成員當成資料
//  3.其餘鍵照常取值, 含由類別所定義之getter
//  4.列為原始值(字串、數字等)、null或undefined者沒有欄位, 一律取不到
function getRowValue(row, key) {
    if (!isObject(row)) {
        return undefined
    }
    if (key in Object.prototype && !Object.prototype.hasOwnProperty.call(row, key)) {
        return undefined
    }
    return row[key]
}


export default getRowValue
