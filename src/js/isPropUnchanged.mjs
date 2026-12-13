import isEqual from 'lodash-es/isEqual.js'
import isobj from 'wsemi/src/isobj.mjs'


/**
 * 判斷prop新舊值是否視為未變更，供watcher略過無實質變化之觸發
 *
 * 父組件於模板以物件字面值傳入prop時(例如:options="{ a: [1, 2] }")，每次重繪皆產生新物件(參照不同)，故內容相同時視為未變更；
 * 新舊值為同一物件時，代表由deep watcher偵測到物件內部異動(例如push資料點)，視為已變更
 *
 * 判定順序：
 * 1. 新舊值為同一參照(===)：物件視為已變更(回傳false)，原始值視為未變更(回傳true)
 * 2. 新舊值為不同參照且皆為物件：以lodash之isEqual比對內容，相同視為未變更
 * 3. 其餘一律視為已變更(回傳false)，含不同之原始值、物件與原始值(含null、undefined)、NaN對NaN(因NaN !== NaN)
 *
 * 「物件」依wsemi之isobj判定(內部標籤為[object Object]者，即一般物件與類別實例)，陣列、Date、Map、Set、函數等不屬物件：
 * 同一參照者回傳true，不同參照者回傳false(即使內容相同)，故本函數宜用於物件或原始值之prop
 *
 * @param {*} nv 輸入新值
 * @param {*} ov 輸入舊值
 * @returns {Boolean} 回傳是否視為未變更布林值
 * @example
 *
 * console.log(isPropUnchanged({ a: [1, 2] }, { a: [1, 2] }))
 * // => true
 *
 * console.log(isPropUnchanged({ a: [1, 2] }, { a: [1, 3] }))
 * // => false
 *
 * let o = { a: [1, 2] }
 * console.log(isPropUnchanged(o, o))
 * // => false
 *
 * console.log(isPropUnchanged('dark', 'dark'))
 * // => true
 *
 * console.log(isPropUnchanged('dark', ''))
 * // => false
 *
 */
function isPropUnchanged(nv, ov) {

    //同一參照: 物件代表內部異動視為已變更, 原始值相同視為未變更
    if (nv === ov) {
        return !isobj(nv)
    }

    //不同參照之物件: 內容相同視為未變更
    if (isobj(nv) && isobj(ov)) {
        return isEqual(nv, ov)
    }

    return false
}


export default isPropUnchanged
