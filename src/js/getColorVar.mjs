import isestr from 'wsemi/src/isestr.mjs'
import convertColor from './convertColor.mjs'


//norm, 供比對是否為同一顏色字串: 不分大小寫與空白
let norm = (c) => c.replace(/\s+/g, '').toLowerCase()


/**
 * 由顏色prop產生行內樣式用之CSS變數宣告字串，樣式表內以var(變數, 預設色)取用
 *
 * 給予之值與預設色相同，或未給予(非字串、空字串)時回傳空字串，使該元素之行內樣式與未提供此prop時完全相同
 *
 * @param {String} name 輸入CSS變數名稱字串，須以--開頭
 * @param {*} color 輸入顏色字串，可用convertColor所收之名稱(例如'blue darken-2')，非字串或空字串視為未給予
 * @param {String} def 輸入預設色字串，須與樣式表內之後備色相同
 * @returns {String} 回傳宣告字串，例如'--c:#1976d2;'，不需輸出時為空字串
 * @example
 *
 * console.log(getColorVar('--c', 'blue darken-2', '#1e88e5'))
 * // => '--c:#1976d2;'
 *
 * console.log(getColorVar('--c', '#1E88E5', '#1e88e5'))
 * // => ''
 *
 * console.log(getColorVar('--c', null, '#1e88e5'))
 * // => ''
 *
 */
function getColorVar(name, color, def) {

    //check
    if (!isestr(color)) {
        return ''
    }

    //c, 去分號以免併入樣式字串後成為另一個宣告
    let c = convertColor(color).replace(/;/g, '')

    //check
    if (norm(c) === norm(def)) {
        return ''
    }

    return `${name}:${c};`
}


export default getColorVar
