import get from 'lodash-es/get.js'


//ticks, 各元件各處理點最近一次尺寸事件之識別, 較新之事件使先前排定者作廢
let ticks = new WeakMap()


//getSize, 元素當下之尺寸, 與事件之snew.offsetWidth、offsetHeight同法
function getSize(w, h) {
    return `${w}x${h}`
}


/**
 * 尺寸事件(v-domresize)待送期間元素尺寸又改變者, 於其恢復為事件所報之尺寸後再處理一次
 *
 * v-domresize之事件於量得後延後送達. 送達前尺寸已變而於下一次偵測之前改回者, 偵測器視為未變, 不再觸發事件;
 * 處理函式讀取當下之尺寸(或讀取隨之改變之其他元素)者即停在中間之版面. 故處理函式於處理後呼叫本函數:
 *   送達時之尺寸與所報者相同: 不動作
 *   不同: 於下一幀繪製後(requestAnimationFrame之後之巨任務, 此時偵測器已比較過該幀之尺寸)再看一次, 已恢復為所報者即執行fun;
 *     仍不同而持續改變中者再看下一幀, 與前一次所見相同即停止(偵測器已見該尺寸, 由其事件處理)
 * 同一元件同一處理點有較新之事件, 或元件已銷毀者, 先前排定者不執行
 *
 * @param {Object} vo 輸入Vue元件實例物件
 * @param {String} key 輸入處理點名稱字串, 同一元件有多個處理點時各自分別
 * @param {Object} msg 輸入v-domresize之事件物件, 無ele者(視窗事件, 為同步送達)或未給者不動作
 * @param {Function} fun 輸入再處理之函數, 須可重複執行, 不得對外觸發尺寸事件
 * @returns {Undefined} 無回傳
 */
function recheckResize(vo, key, msg, fun) {

    //check
    let ele = get(msg, 'ele', null)
    let snew = get(msg, 'snew', null)
    if (!ele || !snew) {
        return
    }

    //tick
    let tick = {}
    if (!ticks.has(vo)) {
        ticks.set(vo, {})
    }
    let kp = ticks.get(vo)
    kp[key] = tick

    //reported, look
    let reported = getSize(snew.offsetWidth, snew.offsetHeight)
    let look = () => getSize(ele.offsetWidth, ele.offsetHeight)

    //wait, seen為前一次所見
    let raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (f) => setTimeout(f, 16)
    let wait = (seen) => {
        if (seen === reported) {
            return
        }
        raf(() => {
            setTimeout(() => {

                //check
                if (vo._isDestroyed || kp[key] !== tick) {
                    return
                }

                //now
                let now = look()
                if (now === reported) {
                    fun()
                }
                else if (now !== seen) {
                    wait(now)
                }

            }, 0)
        })
    }
    wait(look())

}


export default recheckResize
