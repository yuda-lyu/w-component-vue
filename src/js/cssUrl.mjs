/**
 * 將網址組為CSS之url("...")，網址內之特殊字元以CSS跳脫表示，使其不提早結束字串
 *
 * 跳脫者為雙引號、反斜線、換行類字元與分號；分號於CSS字串內雖合法，但Vue以分號切割行內樣式字串，網址內另有括號(如未編碼之svg資料網址)時會切在網址中間
 * 其餘字元(含單引號、空白、括號)原樣保留
 *
 * @param {String} url 輸入網址字串
 * @returns {String} 回傳CSS之url字串
 * @example
 *
 * console.log(cssUrl('/img/a.png'))
 * // => url("/img/a.png")
 *
 * console.log(cssUrl('/img/a"b.png'))
 * // => url("/img/a\22 b.png")
 *
 */
function cssUrl(url) {
    let s = String(url).replace(/["\\\n\r\f;]/g, (c) => {
        return `\\${c.charCodeAt(0).toString(16)} ` //十六進位跳脫以空白結尾, 避免與其後之字元相連
    })
    return `url("${s}")`
}


export default cssUrl
