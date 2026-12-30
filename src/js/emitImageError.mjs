import hasListener from './hasListener.mjs'


//MSG_IMAGE_ERROR, 圖片無法載入之訊息, 不含網址
let MSG_IMAGE_ERROR = 'can not load image'


/**
 * 圖片無法載入時由元件發送error事件，第一參數為Error物件，第二參數為{ url }；父元件未監聽error時以console.error輸出一行
 *
 * 訊息與輸出皆不含網址，因網址之查詢參數可能帶有權杖
 *
 * @param {Object} vo 輸入Vue元件實例物件
 * @param {String} name 輸入元件名稱字串，用於輸出至主控台之訊息
 * @param {String} url 輸入無法載入之圖片網址字串
 */
function emitImageError(vo, name, url) {

    //console.error, 父元件未監聽error時才輸出一行
    if (!hasListener(vo, 'error')) {
        console.error(`${name}: ${MSG_IMAGE_ERROR}`)
    }

    //emit
    vo.$emit('error', new Error(MSG_IMAGE_ERROR), { url })

}


export default emitImageError
export {
    MSG_IMAGE_ERROR
}
