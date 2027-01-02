import get from 'lodash-es/get.js'


//ended, 已結束掛載階段之元件
let ended = new WeakSet()


/**
 * 結束元件之掛載階段, 每一元件只結束一次
 *
 * 元件以資料noTrans(初始為true)表示仍在掛載階段, 其間之版面改變立即到位而不過場, 結束後才有過場.
 * 須量得尺寸才能定位者, 於第一次尺寸事件處理後呼叫; 沒有尺寸事件者於掛載後呼叫
 *
 * 呼叫後經兩次requestAnimationFrame才解除: 第1次時本次之改動已套用, 第2次時已以不過場之樣式繪製過1幀
 *
 * @param {Object} vo 輸入Vue元件實例物件, 須有資料noTrans
 * @returns {Undefined} 無回傳
 */
function endMountTrans(vo) {

    //check
    if (ended.has(vo)) {
        return
    }
    ended.add(vo)

    //noTrans
    let raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (f) => setTimeout(f, 16)
    raf(() => {
        raf(() => {

            //兩次之間才改變者已套用而尚未繪製, 先讀版面使其以不過場之樣式生效, 否則解除後自舊值過場
            get(vo, '$el.offsetWidth')

            vo.noTrans = false
        })
    })

}


export default endMountTrans
