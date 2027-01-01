import domDetect from 'wsemi/src/domDetect.mjs'
import createDetectDirective from './createDetectDirective.mjs'


//keys, 可用設定鍵: event為轉發之事件, refreshKey為重新比較鍵, 其餘原樣作為domDetect之opt
let keys = ['event', 'refreshKey', 'mode', 'timeInterval', 'tolerancePixel', 'toleranceBounce', 'sync', 'watchIdentity', 'emitHide', 'getSize', 'getBase', 'throttle', 'onTrace']


//normalize, event未給為'resizeWithWindow'(元素或視窗尺寸改變皆觸發), 只需元素尺寸者給'resize', 其他值視同未給並警告
function normalize(cfg) {
    let event = cfg.event
    let warns = []
    if (event === undefined) {
        event = 'resizeWithWindow'
    }
    else if (event !== 'resize' && event !== 'resizeWithWindow') {
        warns.push(`event須為'resize'或'resizeWithWindow', 目前為${String(event)}, 視同未給(resizeWithWindow)`)
        event = 'resizeWithWindow'
    }
    return {
        cfg: {
            ...cfg,
            event,
        },
        warns,
    }
}


//create
function create(el, cfg, emit) {
    let { event, ...opt } = cfg

    //de
    let de = domDetect(() => {
        return el
    }, opt)
    de.on(event, (msg) => {
        // console.log(event, msg)

        //emit
        emit(msg)

    })

    //hide, 只於emitHide為true時由domDetect發出; 補from使處理函式得與尺寸事件區分
    de.on('hide', (msg) => {
        emit({
            ...msg,
            from: 'hide',
        })
    })

    return {
        clear: () => {
            de.clear()
        },
        refresh: () => {
            de.refresh()
        },
    }
}


/**
 * 自訂指令v-domresize, 元素尺寸或視窗尺寸改變時觸發@domresize
 *
 * 指令值: 未給或true為啟用並使用預設設定; false或null為停用(不建立偵測器、不觸發); 其他型別視同未給並警告
 * 指令值為物件時為設定: event給'resize'時只轉發元素尺寸之事件(不含視窗事件), 未給為'resizeWithWindow'; refreshKey見下;
 * mode、timeInterval、tolerancePixel、toleranceBounce、sync、watchIdentity、emitHide、getSize、getBase、throttle、onTrace原樣作為wsemi domDetect之opt, 意義與預設見domDetect; 其他鍵不採用並警告
 * onTrace為選用之觀察回調(格式(e)=>{}, e為凍結之事件物件{type,...}, 事件種類check、emit、skip、inline見wsemi(1.9.30起)domDetect之opt.onTrace; 視窗事件為視窗resize之同步派發, 不產生觀察事件), 供測試與診斷以事件而非等待時間同步; 未給時行為同前, 回調之拋錯與回傳值(含rejection)一律忽略且完全靜默(不影響偵測、不以console.error提示, 與wsemi domDetect一致); 同getSize、getBase一律呼叫最新指令值中之同名函數, 惟有無onTrace之改變(由無到有或由有到無)亦重建偵測器
 * 宿主重繪後: 設定改變(啟停、event、設定之值、getSize或getBase之有無)則重建偵測器, 重建後之首次量測必觸發(sold為0、該軸smode為'larger'); 物件字面值每次重繪產生新物件, 內容相同者不重建
 * getSize、getBase一律呼叫最新指令值中之同名函數; getBase須回傳該實例自身目前套用之尺寸, 並於處理函式內更新, 不可跨實例共用
 * 比較基準因尺寸以外之原因改變時(例如getBase之固定寬度被取消), 改變refreshKey之值(任意值, 以內容比較), 即於本批更新之後重新量測比較(不重建); 宿主重繪不會自動重新比較
 * 設定物件原地修改時, Vue 2會因指令讀過該鍵而重繪宿主並生效, 惟建議以新物件取代(Vue 3不追蹤指令內之讀取)
 *
 * 事件內容為domDetect之事件物件: sold、snew、smode、ele(視窗事件無), from為'dom'或'window'(僅resizeWithWindow)
 * emitHide給true時(預設false, 隱藏不觸發), 元素由可見變為寬或高為0(如display:none、尺寸改為0、keep-alive停用)時亦觸發一次@domresize, event為兩種值皆同; 其from為'hide', 另有sold(隱藏前之尺寸)、snew(隱藏後之尺寸)、ele, 無smode。
 *   處理函式以msg.from === 'hide'判別; 隱藏期間不重複觸發, 恢復顯示時照常觸發尺寸事件; 非sync者約延後1ms送出, 其間恢復顯示則不觸發
 * 處理函式經Vue之監聽器(invoker)呼叫: 多個處理函式依序執行, 同步錯誤與Promise拒絕交Vue之錯誤處理(自處理函式所屬元件之$parent起經errorCaptured, 再Vue.config.errorHandler), 與原生v-on相同
 * 監聽之新增、移除或改名於宿主重繪後跟隨; 元件標籤上同時有@domresize與@domresize.native時只呼叫前者, 無前者時呼叫後者; 解除綁定後不再觸發; keep-alive停用期間元素移出頁面, 不觸發尺寸事件(emitHide為true者於停用時觸發一次from為'hide'之事件)
 * 不支援.once、.capture、.passive, 事件名須小寫(@domresize), 元素上之.native無效, 以上於綁定時警告; .ctrl、.shift、.alt、.meta使處理函式不被呼叫, .stop、.prevent、.left、.right與按鍵修飾字使處理函式拋錯, 皆無法於執行期警告
 * 綁定時於元素設ev-resize屬性, 解除時改為'null'
 *
 * @returns {Object} 回傳Vue 2自訂指令定義物件, 以Vue.directive('domresize', domResize())或元件directives註冊
 */
function domResize() {
    return createDetectDirective({
        name: 'domresize',
        attr: 'ev-resize',
        keys,
        quietKeys: ['onTrace'],
        refreshKey: 'refreshKey',
        normalize,
        create,
    })
}


export default domResize
