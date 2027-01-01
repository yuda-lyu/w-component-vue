import get from 'lodash-es/get.js'
import each from 'lodash-es/each.js'
import maxBy from 'lodash-es/maxBy.js'
import haskey from 'wsemi/src/haskey.mjs'
import isfun from 'wsemi/src/isfun.mjs'
import isEle from 'wsemi/src/isEle.mjs'
import evem from 'wsemi/src/evem.mjs'
import evEmit from 'wsemi/src/evEmit.mjs'
import domIsClientXYIn from 'wsemi/src/domIsClientXYIn.mjs'
import { createPopper } from '@popperjs/core/lib/popper-lite.js' //不用安裝@popperjs/core, 因wsemi安裝tippy.js內有依賴@popperjs/core
import flip from '@popperjs/core/lib/modifiers/flip.js'
import offset from '@popperjs/core/lib/modifiers/offset.js'
import hide from '@popperjs/core/lib/modifiers/hide.js'
import preventOverflow from '@popperjs/core/lib/modifiers/preventOverflow.js'
import computeStyles from '@popperjs/core/lib/modifiers/computeStyles'
import createTransitionState from './createTransitionState.mjs'
import numOr from './numOr.mjs'
import recheckResize from './recheckResize.mjs'


//最後一次指標類型(mouse, pen, touch), 全部實例共用, 以引用計數掛載window捕獲階段監聽(由指標事件本身更新, 供無pointerType之滑鼠相容事件與捲動判斷參考)
//  wheel事件無pointerType, 但僅由滑鼠滾輪或觸控板產生(觸控螢幕之捲動不產生wheel), 故視為滑鼠, 供混合裝置於觸控後改用滾輪捲動時回復滑鼠判斷
let lastPointerType = 'mouse'

//pointerIdNow, 最近一次按下或放開之指標; pointerIdsPressed, 按著中之指標. 與最後一次指標類型同由共用監聽更新
//  滑鼠事件(mousedown, mouseup)不帶pointerId, 以pointerIdNow得知屬於哪一指標: 滑鼠與筆之mousedown、mouseup緊接於其pointerdown、pointerup之後, 觸控點擊則於其pointerup之後連續補發兩者
let pointerIdNow = null
let pointerIdsPressed = new Set()

let pointerTrackerCount = 0
let pointerTrackerTypes = ['pointerdown', 'pointermove', 'pointerover', 'pointerup', 'pointercancel', 'wheel']
let updatePointerType = (e) => {
    let type = get(e, 'type', '')
    if (type === 'wheel') {
        lastPointerType = 'mouse'
        return
    }
    if (type === 'pointerdown') {
        pointerIdNow = e.pointerId
        pointerIdsPressed.add(e.pointerId)
    }
    if (type === 'pointerup' || type === 'pointercancel') {
        pointerIdNow = e.pointerId
        pointerIdsPressed.delete(e.pointerId)
        return
    }
    if (type === 'pointermove' && e.buttons === 0) {
        pointerIdsPressed.delete(e.pointerId) //於視窗外放開者收不到pointerup, 回到視窗內移動時得知
    }
    let pt = get(e, 'pointerType', '')
    if (pt === 'touch' || pt === 'mouse' || pt === 'pen') {
        lastPointerType = pt
    }
}
let acquirePointerTracker = () => {
    pointerTrackerCount++
    if (pointerTrackerCount === 1) {
        each(pointerTrackerTypes, (type) => {
            window.addEventListener(type, updatePointerType, { capture: true, passive: true })
        })
    }
}
let releasePointerTracker = () => {
    pointerTrackerCount = Math.max(pointerTrackerCount - 1, 0)
    if (pointerTrackerCount === 0) {
        each(pointerTrackerTypes, (type) => {
            window.removeEventListener(type, updatePointerType, true)
        })
        lastPointerType = 'mouse'
        pointerIdNow = null
        pointerIdsPressed.clear()
    }
}

//Esc鍵登錄, 全部實例(提示窗、彈窗與WDialog)共用單一window keydown監聽, 先關閉全部已顯示提示窗, 無提示窗時才關閉最上層彈窗或對話框, 不阻止事件預設行為與傳遞
//  登錄項為{isShown(mode), isTop(), getZ(), escHide(mode, e)}, mode為'tooltip'、'popup'或'dialog'
let escItems = []
let windowKeydownEsc = (e) => {

    //check, 僅處理Esc, 已被他處處理(defaultPrevented)或輸入法組字中時不處理
    if (e.key !== 'Escape' && e.key !== 'Esc') {
        return
    }
    if (e.defaultPrevented || e.isComposing) {
        return
    }

    //tooltip, 有已顯示之提示窗時只關閉提示窗
    let tips = escItems.filter((o) => {
        return o.isShown('tooltip')
    })
    if (tips.length > 0) {
        each(tips, (o) => {
            o.escHide('tooltip')
        })
        return
    }

    //popup, 無提示窗時只關閉最上層彈窗
    let pops = escItems.filter((o) => {
        return o.isShown('popup') && o.isTop()
    })

    //dialog, 有顯示中之對話框時, 彈窗與對話框共用同一z-index層級池, 只由z-index最高者處理
    let dlgs = escItems.filter((o) => {
        return o.isShown('dialog')
    })
    if (dlgs.length > 0) {
        let top = maxBy(pops.concat(dlgs), (o) => o.getZ())
        top.escHide(dlgs.indexOf(top) >= 0 ? 'dialog' : 'popup', e)
        return
    }

    each(pops, (o) => {
        o.escHide('popup')
    })

}
let acquireEsc = (item) => {
    escItems.push(item)
    if (escItems.length === 1) {
        window.addEventListener('keydown', windowKeydownEsc, false)
    }
}
let releaseEsc = (item) => {
    let i = escItems.indexOf(item)
    if (i >= 0) {
        escItems.splice(i, 1)
    }
    if (escItems.length === 0) {
        window.removeEventListener('keydown', windowKeydownEsc, false)
    }
}


/**
 * 建立彈出層(提示窗或彈窗)控制器, 以vo(Vue組件實例)為載體, 驅動popper.js定位與顯示隱藏, 回傳事件物件供組件呼叫與監聽
 *
 * vo須預先宣告mode, mmkey, keyShow所指鍵, triggerWidth, placement, placementDistX, placementDistY, transitionTime, isolated, editable, contentStyle, 缺少時拋錯, 另須提供$emit與$nextTick
 * vo可選宣告touchLongPress(觸控長按顯示提示窗是否啟用, 預設false)、touchLongPressTime(長按判定時間ms, 預設700)與touchHideTime(放開後隱藏時間ms, 預設1500), 未宣告時採預設值, 不拋錯
 *
 * 觸發區事件(由組件於觸發區元素綁定, 皆為evXxx函數, 提示窗與彈窗之差異以vo.mode區分):
 *   evEnter/evLeave: pointerenter與pointerleave(或相容之mouseenter與mouseleave), 觸控(pointerType為touch)時不顯示也不隱藏, 滑鼠與手寫筆照舊
 *   evPointerdown/evPointerup: 觸控長按顯示提示窗(須touchLongPress為true), pointerup與pointercancel皆交由evPointerup
 *   evFocusin/evFocusout: 提示窗於焦點進入觸發區且符合:focus-visible時顯示, 焦點離開觸發區時隱藏
 *   evKeydown: 彈窗於觸發區元素本身取得焦點時按Enter或空白鍵開啟, 事件來自觸發區內其他元素時不處理(其click會冒泡開啟)
 *   Esc鍵: 本函數自行於window監聽, 先關閉已顯示之提示窗, 無提示窗時關閉最上層彈窗
 *
 * state(hidden, opening, opened)由本函數擁有, 初值與每次變更皆由本函數決定, vo宣告與否皆可運作:
 *   hidden: 未顯示, 建構後即為hidden
 *   opening: 開啟中, 內層內容(funGetDivContent之第一個子元素)經transitionTime淡入與滑入至原位期間
 *   opened: 已開啟, 內層內容過場結束(以其自身transitionend為主, 逾時後備落定, 詳createTransitionState)
 *   關閉無過場, 由opening或opened直接成為hidden, 不使用hiding
 * 取值: 回傳物件之getState()
 * 變更訊號: 值有變更時發出, 事件名為'state', 回傳物件之on('state', (state)=>{})接收, 另於vo.$emit('state', state)發出(同placement-change等事件之雙發慣例), 建構時之初值不發出(取值用getState), 同值不重複發出
 * 監聽器(全部事件, 含placement-change、resize、show、hide、evNameValue與state)拋錯, 或其回傳之Promise被拒絕時, 以console.error輸出該錯誤, 不影響其他監聽器, 亦不影響定位、狀態追蹤與內容之顯示; vo.$emit之處理函式拋錯或拒絕由Vue處理
 * vo已宣告state(含宣告為其他值)時, 本函數於建構時與每次變更同步寫入vo.state供其樣板綁定(建構時會校正宣告為非語彙之值), vo未宣告state時略過寫入且不拋錯; 寫入vo.state為單向輸出, 以getState()為準
 *
 * @param {Object} vo 輸入Vue組件實例, 須預先宣告之鍵詳上
 * @param {Function} funGetDivTrigger 輸入取得觸發區Element之函數
 * @param {Function} funGetDivContent 輸入取得浮層內容區Element之函數, 其第一個子元素為過場追蹤對象
 * @param {String} keyShow 輸入vo內代表是否顯示之鍵字串
 * @param {String} evNameValue 輸入顯示狀態改變時發出之事件名字串
 * @param {Object} [opt={}] 輸入設定物件, 可用鍵為funAddTrigger、funCheckTrigger、funRemoveTrigger(組件內巢狀顯示之遞層取消機制用函數)與modeHide(點擊外部關閉模式, 可選'click'與'mousedown', 預設'click')
 * @returns {Object} 回傳事件物件(evem), 可用on、off監聽placement-change、resize、show、hide、evNameValue與state事件, 另有函數mounted、destroy、showPopper、hidePopper、updatePopper、displayPopper、updateValue、triggerEvent、evShow、evHide、getState(回傳當前state字串)、evEnter、evLeave、evPointerdown、evPointerup、evFocusin、evFocusout與evKeydown
 */
function buildPopper(vo, funGetDivTrigger, funGetDivContent, keyShow, evNameValue, opt = {}) {

    //ev
    let ev = evem()

    //emit, 經evEmit逐一呼叫ev之監聽器: 監聽器由使用端登記, 其拋錯或拒絕只以console.error輸出, 不得中斷其他監聽器與發出事件後之步驟(過場追蹤、定位器、contentStyle之計時器)
    let emit = (name, ...args) => {
        evEmit(ev, name, args, {
            funError: (err) => {
                console.error(err)
            },
        })
    }

    //check, vo須預先宣告參數, state由本函數擁有, 不在此列
    let _keys = [
        'mode',
        'mmkey',
        keyShow,
        'triggerWidth',
        'placement',
        'placementDistX',
        'placementDistY',
        'transitionTime',
        'isolated',
        'editable',
        'contentStyle',
    ]
    each(_keys, (key) => {
        if (!haskey(vo, key)) {
            throw new Error(`invalid vo.${key}`)
        }
    })

    //check
    if (!isfun(funGetDivTrigger)) {
        throw new Error(`funGetDivTrigger is not a function`)
    }
    if (!isfun(funGetDivContent)) {
        throw new Error(`funGetDivContent is not a function`)
    }

    //組件內巢狀顯示之遞層取消機制用函數
    let funAddTrigger = get(opt, 'funAddTrigger')
    let funCheckTrigger = get(opt, 'funCheckTrigger')
    let funRemoveTrigger = get(opt, 'funRemoveTrigger')

    //modeHide, 'click'為mouseup才關閉, 'mousedown'為mousedown關閉
    let modeHide = get(opt, 'modeHide', null)
    if (modeHide !== 'click' && modeHide !== 'mousedown') {
        modeHide = 'click'
    }

    //state, 當前狀態(hidden, opening, opened), 由本函數擁有, 建構時即為hidden
    let state = 'hidden'

    let getState = () => {
        return state
    }

    //setState, 更新state, vo已宣告state時同步寫入vo.state(供樣板綁定), 值有變更時發出變更訊號
    let setState = (s) => {
        let changed = s !== state
        state = s

        //vo.state, 未宣告時略過寫入
        if (haskey(vo, 'state')) {
            vo.state = s
        }

        //emit
        if (changed) {
            vo.$emit('state', s)
            emit('state', s)
        }

    }

    //ts, 過場狀態追蹤器, 經setState寫入state(hidden, opening, opened); 事件自內層內容冒泡至divContent(.WPopperFix), 內層內容自身之過場結束才落定
    let ts = createTransitionState({
        getRoot: () => funGetDivContent(),
        getTargets: () => {
            let divContent = funGetDivContent()
            return isEle(divContent) ? [divContent.firstElementChild] : []
        },
        setState,
    })

    //初值, vo已宣告state時校正為hidden(不發出變更訊號)
    setState(state)

    let _vo = {
        mouseClientX: 0,
        mouseClientY: 0,
        presses: new Map(), //各指標按下之處之記錄, 鍵為pointerId, 值為{cursorTriggerInner,clickContentInner,hideSent}
        touchesInner: new Set(), //自內容區內按下之觸控之pointerId, 於pointerdown當下記錄: 觸控之mousedown於放開後才補發, 拖曳者不補發
        popperShow: false,
        popperInstance: null,
        removeTriggerTimer: null,
        hover: false, //滑鼠或手寫筆是否位於觸發區內(觸控不計)
        hoverByPointer: false, //hover最近一次是否由指標事件(帶pointerType)設定, 供略過其後重複之滑鼠相容事件
        focusVisible: false, //觸發區內是否有符合:focus-visible之焦點(鍵盤操作)
        escDismissed: false, //提示窗是否被Esc關閉, 直到游標與焦點皆離開觸發區才再允許顯示
        touchShown: false, //提示窗是否由觸控長按顯示
        touchPressTimer: null, //觸控長按計時器
        touchHideTimer: null, //觸控放開後隱藏計時器
        noSelectSaved: null, //長按期間暫停文字選取前之觸發區樣式值
        tracked: false, //是否已掛載window監聽與登錄(mounted後為true)
    }

    let mounted = () => {

        //pointer type tracker
        acquirePointerTracker()
        _vo.tracked = true

        //isInContent, 事件座標是否於顯示中之內容區內
        let isInContent = (e) => {
            let divContent = funGetDivContent()
            return !!(vo[keyShow] && divContent) && domIsClientXYIn(e.clientX, e.clientY, divContent)
        }

        //windowPointerdown, 捕獲階段, 記錄觸控之按下處; 觸控長按顯示之提示窗於下一次任何pointerdown時隱藏(點擊於內容區內除外)
        _vo.windowPointerdown = (e) => {

            //touchesInner, 已放開或取消者先移除
            _vo.touchesInner.forEach((id) => {
                if (!pointerIdsPressed.has(id)) {
                    _vo.touchesInner.delete(id)
                }
            })
            if (e.pointerType === 'touch') {
                if (isInContent(e)) {
                    _vo.touchesInner.add(e.pointerId)
                }
                else {
                    _vo.touchesInner.delete(e.pointerId)
                }
            }

            //check
            if (!_vo.touchShown) {
                return
            }

            //divContent
            let divContent = funGetDivContent()
            if (isEle(divContent) && divContent.contains(e.target)) {
                return
            }

            //hide
            hideTouchShown('windowPointerdown')

        }
        window.addEventListener('pointerdown', _vo.windowPointerdown, true)

        //Esc
        acquireEsc(escItem)

        //windowMousemove
        _vo.windowMousemove = (e) => {
            // console.log(_vo.mmkey, 'windowMousemove', e)

            //save
            _vo.mouseClientX = e.clientX
            _vo.mouseClientY = e.clientY

        }
        window.addEventListener('mousemove', _vo.windowMousemove, false)

        //isClickOutside, 當前為顯示, 且該次按下(press, 無記錄者視為外側)非於觸發區與內容區內
        //  另一指標自內容區內按下而仍按著(拖曳中)時不視為點外側: 拖曳途中另有手指點一下, 不得使彈窗收合而失去該次拖曳
        let isClickOutside = (press) => {
            if (!vo[keyShow] || get(press, 'cursorTriggerInner') || get(press, 'clickContentInner')) {
                return false
            }
            let idsInner = [..._vo.touchesInner]
            _vo.presses.forEach((p, id) => {
                if (p.clickContentInner) {
                    idsInner.push(id)
                }
            })
            return !idsInner.some((id) => id !== pointerIdNow && pointerIdsPressed.has(id))
        }

        //windowMousedown
        _vo.windowMousedown = (e) => {
            // console.log(vo.mmkey, 'windowMousedown', e)

            //divTrigger
            let divTrigger = funGetDivTrigger()

            //cursorTriggerInner, 滑鼠游標是否點擊於觸發區內
            let cursorTriggerInner = domIsClientXYIn(e.clientX, e.clientY, divTrigger)

            //clickContentInner, 是否當前為顯示且擊於內容區內
            let clickContentInner = isInContent(e)

            //save, 依指標分別記錄; 已放開而未收到mouseup之其他指標(取消, 或mouseup被攔截)其記錄不再有用
            _vo.presses.forEach((p, id) => {
                if (!pointerIdsPressed.has(id)) {
                    _vo.presses.delete(id)
                }
            })
            let press = { cursorTriggerInner, clickContentInner }
            _vo.presses.set(pointerIdNow, press)

            //modeHide為mousedown時, 不等mouseup直接判斷關閉
            if (modeHide === 'mousedown') {

                //check
                if (!checkTriggerEff()) {
                    return
                }

                //當前為顯示時, 非點擊於觸發區與內容區, 才觸發隱藏事件
                if (isClickOutside(press)) {

                    //hideSent, 此次按下已要求關閉, 放開時不再要求: 父層延後回填時放開當下仍為顯示
                    press.hideSent = true

                    //evHide
                    vo.evHide('popup', 'windowMousedown')

                }

            }

        }
        window.addEventListener('mousedown', _vo.windowMousedown, false)

        //windowMouseup
        _vo.windowMouseup = (e) => {
            // console.log(vo.mmkey, 'windowMouseup', e, checkTriggerEff())

            //check
            if (!checkTriggerEff()) {
                return
            }

            //press, 同一指標按下時之記錄, 只用一次
            let press = _vo.presses.get(pointerIdNow)
            _vo.presses.delete(pointerIdNow)

            //當前為顯示時, 非點擊於觸發區與內容區, 才觸發隱藏事件; 無記錄者(按下事件被攔截)照舊於此關閉
            if (!get(press, 'hideSent') && isClickOutside(press)) {
                //console.log(vo.mmkey, 'click隱藏')

                //evHide
                vo.evHide('popup', 'windowMouseup')

            }

        }
        window.addEventListener('mouseup', _vo.windowMouseup, false)

        //windowScroll
        _vo.windowScroll = (e) => {
            // console.log(vo.mmkey, 'windowScroll', e, checkTriggerEff())

            // //check, 不能偵測checkTriggerEff, 因須支援由隱藏但通過捲動而滑鼠進入組件而顯示機制
            // if (!checkTriggerEff()) {
            //     return
            // }

            //check, 只針對tooltip做處理
            if (vo.mode !== 'tooltip') {
                return
            }

            //divTrigger
            let divTrigger = funGetDivTrigger()

            //check
            if (!isEle(divTrigger)) {
                return
            }

            //觸控, 最後一次指標為觸控時不以游標座標重判(座標為點擊當下之相容滑鼠座標, 會誤顯示點擊處之提示窗), 僅隱藏已顯示之提示窗, 鍵盤焦點所致之顯示不隱藏(Tab切換會連帶捲動)
            if (lastPointerType === 'touch') {
                if (vo[keyShow] && !_vo.focusVisible) {
                    hideTouchShown('windowScroll')
                }
                return
            }

            //hover, 與游標位置同步(捲動使觸發區移至游標下或移離游標時, 不一定有enter與leave事件)
            _vo.hover = domIsClientXYIn(_vo.mouseClientX, _vo.mouseClientY, divTrigger)

            if (_vo.hover) {
                //滑鼠位於於觸發區

                if (vo[keyShow]) {
                    //當前為顯示

                    //不處理

                }
                else {
                    //當前為隱藏
                    // console.log(vo.mmkey, 'scroll顯示')

                    //已被Esc關閉者不再顯示, 直到游標與焦點皆離開
                    if (!_vo.escDismissed) {

                        //evShow
                        evShow('tooltip', 'windowScroll')

                    }

                }

            }
            else {
                //滑鼠非位於於觸發區

                //游標與焦點皆不在觸發區時, 解除Esc關閉之抑制
                if (!_vo.focusVisible) {
                    _vo.escDismissed = false
                }

                if (vo[keyShow]) {
                    //當前為顯示
                    // console.log(vo.mmkey, 'scroll隱藏')

                    //鍵盤焦點所致之顯示不隱藏
                    if (!_vo.focusVisible) {

                        //evHide
                        evHide('tooltip', 'windowScroll')

                    }

                }
                else {
                    //當前為隱藏

                    //不處理

                }

            }

        }
        window.addEventListener('scroll', _vo.windowScroll, false)

    }

    let destroy = () => {

        //window remove mousemove, mousedown, mouseup, scroll
        window.removeEventListener('mousemove', _vo.windowMousemove, false)
        window.removeEventListener('mousedown', _vo.windowMousedown, false)
        window.removeEventListener('mouseup', _vo.windowMouseup, false)
        window.removeEventListener('scroll', _vo.windowScroll, false)
        window.removeEventListener('pointerdown', _vo.windowPointerdown, true)

        //Esc, pointer type tracker, 僅於mounted過時釋放, 避免引用計數失衡
        if (_vo.tracked) {
            _vo.tracked = false
            releaseEsc(escItem)
            releasePointerTracker()
        }

        //觸控長按之計時器與暫停選取
        clearTouchTimers()
        restoreSelect()

        //顯示中被移除者, 直接銷毀定位物件並移出顯示清單(R-OUT-4): 非isolated者須由父層改value才會收起, 元件已移除即不會再收到;
        //  定位物件不銷毀者留下window之監聽, 未移出顯示清單者使其外層之彈窗一直不是最上層而無法以點外側或Esc關閉
        if (_vo.popperShow) {
            hidePopper('destroy')
        }

        //triggerEvent for hide
        triggerEvent(false)

        //ts destroy
        ts.destroy()

    }

    let addTrigger = () => {
        if (isfun(funAddTrigger)) {
            return funAddTrigger(vo.mode, vo.mmkey)
        }
        return null
    }

    let checkTriggerEff = () => {
        if (isfun(funCheckTrigger)) {
            return funCheckTrigger(vo.mode, vo.mmkey)
        }
        return true
    }

    let removeTrigger = () => {
        if (isfun(funRemoveTrigger)) {
            return funRemoveTrigger(vo.mode, vo.mmkey)
        }
        return null
    }

    let showPopper = (from) => {

        //divTrigger
        let divTrigger = funGetDivTrigger()

        //check
        if (!isEle(divTrigger)) {
            return
        }

        //$nextTick, 因顯示後popperjs會用divContent撐開導致divTrigger寬度等同於divContent, 需延遲取得offsetWidth才是正確寬度
        vo.$nextTick(() => {

            //update triggerWidth
            vo.triggerWidth = divTrigger.offsetWidth

        })

        //divContent
        let divContent = funGetDivContent()

        //check
        if (!isEle(divContent)) {
            return
        }

        //cancelRemoveTrigger, 若hidePopper的非同步removeTrigger尚未執行, 先取消以防止競態條件
        if (_vo.removeTriggerTimer !== null) {
            clearTimeout(_vo.removeTriggerTimer)
            _vo.removeTriggerTimer = null
        }

        //addTrigger, 採同步方式添加, popup顯示前就會mmkey就會進清單
        addTrigger()

        //@popperjs/core 2.x
        let opt = {
            strategy: 'fixed', //盡量使用'fixed'而不用'absolute', 否則位於多層dialog或多層drawer內popup顯示會異常
            placement: vo.placement,
            modifiers: [
                preventOverflow,
                computeStyles,
                {
                    name: 'computeStyles',
                    options: {
                        gpuAcceleration: false, //預設true, 可關閉GPU加速
                    },
                },
                flip,
                {
                    name: 'flip',
                    options: {
                        //fallbackPlacements: ['bottom-start', 'bottom-end', 'top-start', 'top-end', 'top', 'right-start', 'right-end', 'right', 'left-start', 'left-end', 'left'],
                    },
                },
                offset,
                {
                    name: 'offset',
                    options: {
                        offset: [numOr(vo.placementDistX, 0), numOr(vo.placementDistY, 5)], //無效值依WTooltip與WPopup之預設
                        //因popperjs會自動調位置, 故得通過callback函數處理指定位置時的偏移量
                        // offset: ({ placement, reference, popper }) => {
                        //     console.log('offset', placement, reference, popper, vo.placementDistY)
                        //     if (placement === 'bottom-start' || placement === 'bottom' || placement === 'bottom-end') {
                        //         return [0, vo.placementDistY]
                        //     }
                        //     else if (placement === 'top-start' || placement === 'top' || placement === 'top-end') {
                        //         return [0, vo.placementDistY]
                        //     }
                        //     else if (placement === 'left-start' || placement === 'left' || placement === 'left-end') {
                        //         return [0, vo.placementDistY]
                        //     }
                        //     else if (placement === 'right-start' || placement === 'right' || placement === 'right-end') {
                        //         return [0, vo.placementDistY]
                        //     }
                        //     else {
                        //         return []
                        //     }
                        //     // return [0, vo.placementDistY] //[Skidding, Distance]
                        // },
                    },
                },
                hide,
                {
                    name: 'emitPlacement',
                    enabled: true,
                    phase: 'afterWrite',
                    fn: ({ state }) => {
                        let pmt = get(state, 'placement', null)
                        if (pmt !== null) {
                            vo.$emit('placement-change', pmt)
                            emit('placement-change', pmt)
                        }
                    },
                },
            ],
        }
        _vo.popperInstance = createPopper(divTrigger, divContent, opt)
        // console.log('popperInstance', vo.popperInstance)

    }

    let hidePopper = (from) => {

        //check
        if (_vo.popperInstance) {

            //destroy
            _vo.popperInstance.destroy()
            _vo.popperInstance = null

        }

        //非同步移除用nextTick會太快, 得使用setTimeout
        //不管有沒有popperInstance都進行移除, 於開發階段避免熱更新問題
        _vo.removeTriggerTimer = setTimeout(() => {

            _vo.removeTriggerTimer = null

            //removeTrigger, 需採非同步移除, 避免window事件結束後, 此時會繼續觸發前面popup內的window事件, 若採同步移除就無法讓前面popup判斷是否需屏蔽
            removeTrigger()

        }, 20)

    }

    let updatePopper = (msg, from) => {

        //update
        let update = () => {
            if (_vo.popperInstance) {
                _vo.popperInstance.update()
            }
        }
        update()

        //recheckResize, 事件待送期間尺寸又變者, 於恢復為所報之尺寸後再定位一次, 不另發出事件
        recheckResize(vo, 'popper', msg, update)

        //emit
        vo.$emit('resize', msg)
        emit('resize', msg)

    }

    let displayPopper = (from) => {

        //showPopper or hidePopper
        vo.$nextTick(() => {

            //b
            let b = vo.editable && vo[keyShow] //顯示時valueTrans=true與可編輯時才顯示, 否則一律隱藏

            if (b && !_vo.popperShow) {
                // console.log('call showPopper', vo.mmkey)

                //shift, 暫時無法取得popper自動變更的placement, shift無法即時連動, 待研究
                let shift = -15
                // if (vo.placement.indexOf('top') >= 0) {
                //     shift = 15
                // }
                // console.log('vo.placement', vo.placement, vo.placement.indexOf('top'))
                // console.log('shift', shift)

                //contentStyle, 初始化使用pointer-events:none避免彈出區遮蔽驅動區導致觸發隱藏
                vo.contentStyle = `opacity:0; pointer-events:none; transform:translateY(${shift}px);`

                //state, 內層內容經transitionTime過場至原位, 期間位置與透明度仍在變動, 過場結束才為opened; 關閉無過場, 不使用hiding
                let transitionTime = getMs('transitionTime', 200)
                ts.begin('opening', 'opened', transitionTime)

                showPopper('displayPopper')
                _vo.popperShow = true
                vo.$emit('show')
                emit('show')
                // console.log('emit show')

                //contentStyle, 顯示才給予transition用以驅動動畫, 動畫期間使用pointer-events:none避免彈出區遮蔽驅動區導致觸發隱藏
                setTimeout(() => {
                    vo.contentStyle = `transition:all ${transitionTime}ms ease-out; opacity:1; pointer-events:none;`
                }, 1)

                //contentStyle, 動畫結束清除pointer-events:none, 使內部能接收事件
                setTimeout(() => {
                    vo.contentStyle = ``
                }, transitionTime)

            }
            else if (!b && _vo.popperShow) {
                // console.log('call hidePopper', vo.mmkey)

                hidePopper('displayPopper')
                _vo.popperShow = false
                _vo.touchShown = false
                clearTouchHideTimer()
                ts.stop('hidden')
                vo.$emit('hide')
                emit('hide')
                // console.log('emit hide')

            }

        })

    }

    let updateValue = (value, from) => {

        //check, 不可編輯時跳出
        if (!vo.editable) {
            return
        }

        //save
        vo[keyShow] = value
        // console.log('updateValue', keyShow, vo[keyShow], from, vo.mmkey)

        //displayPopper
        displayPopper('updateValue')

    }

    let triggerEvent = (value, from) => {

        //check, 不可編輯時跳出
        if (!vo.editable) {
            return
        }

        //check
        if (vo.isolated) {

            //updateValue
            updateValue(value, 'triggerEvent')

        }

        //$nextTick, 不論是否isolated都須emit
        vo.$nextTick(() => {

            //emit
            vo.$emit(evNameValue, value)
            emit(evNameValue, value)

        })

    }

    let evShow = (mode, from) => {

        //check, 不可編輯時跳出
        if (!vo.editable) {
            return
        }

        //check, 已經顯示就不再顯示
        if (vo[keyShow]) {
            return
        }

        //check, 只允許限制模式
        if (vo.mode !== mode) {
            return
        }

        //triggerEvent for show
        triggerEvent(true)

    }

    let evHide = (mode, from) => {

        //check, 不可編輯時跳出
        if (!vo.editable) {
            return
        }

        //check, 已經隱藏就不再隱藏
        if (!vo[keyShow]) {
            return
        }

        //check, 只允許限制模式
        if (vo.mode !== mode) {
            return
        }

        //triggerEvent for hide
        triggerEvent(false)

    }

    //getMs, 取vo上之毫秒設定, 未給、不合法或超出計時器範圍(0至2147483647)時採預設值
    let getMs = (key, def) => {
        return numOr(get(vo, key), def, { use: 'timer' })
    }

    //getPointerType, 取事件之指標類型: 指標事件取其pointerType, 無pointerType之滑鼠相容事件(觸控後補發之mouseenter等)依最後一次指標類型, 手寫筆視同滑鼠
    let getPointerType = (e) => {
        let pt = get(e, 'pointerType', '')
        if (pt === 'touch' || pt === 'mouse' || pt === 'pen') {
            lastPointerType = pt
            return pt === 'touch' ? 'touch' : 'mouse'
        }
        return lastPointerType === 'touch' ? 'touch' : 'mouse'
    }

    //hasPointerType, 事件是否帶有效pointerType(指標事件), 無者為滑鼠相容事件(mouseenter等)
    let hasPointerType = (e) => {
        let pt = get(e, 'pointerType', '')
        return pt === 'touch' || pt === 'mouse' || pt === 'pen'
    }

    let clearTouchPressTimer = () => {
        if (_vo.touchPressTimer !== null) {
            clearTimeout(_vo.touchPressTimer)
            _vo.touchPressTimer = null
        }
    }

    let clearTouchHideTimer = () => {
        if (_vo.touchHideTimer !== null) {
            clearTimeout(_vo.touchHideTimer)
            _vo.touchHideTimer = null
        }
    }

    let clearTouchTimers = () => {
        clearTouchPressTimer()
        clearTouchHideTimer()
    }

    //長按期間暫停觸發區之文字選取與iOS長按選單, 放開後還原
    let selectProps = ['user-select', '-webkit-user-select', '-webkit-touch-callout']

    let setNoSelect = () => {
        let divTrigger = funGetDivTrigger()
        if (!isEle(divTrigger) || _vo.noSelectSaved !== null) {
            return
        }

        //先全部記錄再設定: user-select與-webkit-user-select於Chromium互為別名, 逐一記錄並設定會把設定後之none記為原值
        let saved = {}
        each(selectProps, (p) => {
            saved[p] = divTrigger.style.getPropertyValue(p)
        })
        _vo.noSelectSaved = saved
        each(selectProps, (p) => {
            divTrigger.style.setProperty(p, 'none')
        })

    }

    let restoreSelect = () => {
        let divTrigger = funGetDivTrigger()
        if (_vo.noSelectSaved === null) {
            return
        }
        if (isEle(divTrigger)) {
            each(selectProps, (p) => {
                if (_vo.noSelectSaved[p] === '') {
                    divTrigger.style.removeProperty(p)
                }
                else {
                    divTrigger.style.setProperty(p, _vo.noSelectSaved[p])
                }
            })
        }
        _vo.noSelectSaved = null
    }

    //hideTouchShown, 隱藏提示窗並清除觸控長按狀態
    let hideTouchShown = (from) => {
        clearTouchHideTimer()
        _vo.touchShown = false
        evHide('tooltip', from)
    }

    //evEditableOff, editable由true轉false時由元件呼叫(watch): 收回顯示中之提示窗或彈窗並清除觸控長按狀態,
    //  updateValue、triggerEvent與evHide於不可編輯時皆直接跳出, 顯示中者不會自行收回(焦點在觸發區而其tabindex被移除時, Chromium於其後一幀才送出focusout, 他引擎未驗, 故下列狀態清除不依賴它);
    //  顯示狀態改回false後須發出input事件, 否則非isolated之外部值仍為true, 之後再顯示時外部值不變而無法再次顯示; 轉為true時不自動顯示
    let evEditableOff = (from) => {
        if (vo.editable) {
            return
        }
        clearTouchTimers()
        restoreSelect()

        //鍵盤焦點之狀態一併清除(同evFocusout之收尾): focusout於tabindex移除後才送出(或不送出), 其前殘留之focusVisible會使游標離開不隱藏、殘留之escDismissed(Esc之抑制)使其後聚焦不顯示
        _vo.focusVisible = false
        if (!_vo.hover) {
            _vo.escDismissed = false
        }

        if (!vo[keyShow]) {
            return
        }
        vo[keyShow] = false
        displayPopper(from)
        vo.$nextTick(() => {
            vo.$emit(evNameValue, false)
            emit(evNameValue, false)
        })
    }

    //focusTrigger, 將焦點交回觸發區(觸發區本身不可聚焦時改交給其內第一個可聚焦元素)
    let focusTrigger = () => {
        let divTrigger = funGetDivTrigger()
        if (!isEle(divTrigger)) {
            return
        }
        divTrigger.focus({ preventScroll: true })
        if (document.activeElement === divTrigger) {
            return
        }
        let el = divTrigger.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
        if (isEle(el)) {
            el.focus({ preventScroll: true })
        }
    }

    //evEnter, pointerenter與mouseenter, 觸控時不顯示, 已被Esc關閉者不再顯示
    //  真滑鼠進入時瀏覽器先送pointerenter再補送無pointerType之mouseenter, 樣板兩者皆綁定; 已由指標事件處理過者略過其後之相容事件,
    //  否則非isolated模式下(顯示狀態待外部寫回, 同一工作內未更新)會重複發出input事件
    let evEnter = (e) => {
        if (getPointerType(e) === 'touch') {
            return
        }
        let byPointer = hasPointerType(e)
        if (!byPointer && _vo.hover && _vo.hoverByPointer) {
            return
        }
        _vo.hover = true
        _vo.hoverByPointer = byPointer
        if (_vo.escDismissed) {
            return
        }
        evShow('tooltip', 'pointerenter')
    }

    //evLeave, pointerleave與mouseleave, 觸控時不隱藏, 觸發區內仍有鍵盤焦點時維持顯示, 已由指標事件處理過者略過其後之相容事件(同evEnter)
    let evLeave = (e) => {
        if (getPointerType(e) === 'touch') {
            return
        }
        let byPointer = hasPointerType(e)
        if (!byPointer && !_vo.hover && _vo.hoverByPointer) {
            return
        }
        _vo.hover = false
        _vo.hoverByPointer = byPointer
        if (_vo.focusVisible) {
            return
        }
        _vo.escDismissed = false
        evHide('tooltip', 'pointerleave')
    }

    //evPointerdown, 觸控長按顯示提示窗(須啟用touchLongPress), 按住期間暫停文字選取
    let evPointerdown = (e) => {
        if (getPointerType(e) !== 'touch') {
            return
        }
        if (vo.mode !== 'tooltip' || !vo.editable || !get(vo, 'touchLongPress', false)) {
            return
        }
        clearTouchTimers()
        setNoSelect()
        _vo.touchPressTimer = setTimeout(() => {
            _vo.touchPressTimer = null
            _vo.touchShown = true
            evShow('tooltip', 'longpress')
        }, getMs('touchLongPressTime', 700))
    }

    //evPointerup, pointerup與pointercancel, 未達長按時間則取消, 已由長按顯示者於放開後延時隱藏
    let evPointerup = (e) => {
        if (getPointerType(e) !== 'touch') {
            return
        }
        clearTouchPressTimer()
        restoreSelect()
        if (_vo.touchShown) {
            clearTouchHideTimer()
            _vo.touchHideTimer = setTimeout(() => {
                _vo.touchHideTimer = null
                hideTouchShown('touchHide')
            }, getMs('touchHideTime', 1500))
        }
    }

    //evFocusin, 提示窗於焦點進入觸發區且符合:focus-visible(鍵盤操作)時顯示, 滑鼠點擊取得焦點者不顯示
    let evFocusin = (e) => {
        if (vo.mode !== 'tooltip') {
            return
        }
        let b = false
        try {
            b = e.target.matches(':focus-visible')
        }
        catch (err) {
            b = false //不支援:focus-visible之瀏覽器不以焦點顯示
        }
        if (!b) {
            return
        }
        _vo.focusVisible = true
        if (_vo.escDismissed) {
            return
        }
        evShow('tooltip', 'focusin')
    }

    //evFocusout, 焦點離開觸發區時隱藏提示窗, 焦點於觸發區內移動時不處理, 游標仍在觸發區內時維持顯示
    let evFocusout = (e) => {
        if (vo.mode !== 'tooltip') {
            return
        }
        let divTrigger = funGetDivTrigger()
        let rt = get(e, 'relatedTarget', null)
        if (isEle(divTrigger) && isEle(rt) && divTrigger.contains(rt)) {
            return
        }
        _vo.focusVisible = false
        if (_vo.hover) {
            return
        }
        _vo.escDismissed = false
        evHide('tooltip', 'focusout')
    }

    //evKeydown, 彈窗於觸發區本身取得焦點時按Enter或空白鍵開啟, 事件來自觸發區內其他元素者不處理(按鈕等之click會冒泡至觸發區開啟, 避免重複)
    let evKeydown = (e) => {
        if (vo.mode !== 'popup') {
            return
        }
        if (e.target !== funGetDivTrigger()) {
            return
        }
        if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing) {
            return
        }
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
            if (e.key !== 'Enter') {
                e.preventDefault() //空白鍵預設行為為捲動頁面
            }
            if (e.repeat) {
                return //按住不放之重複事件不開啟, 否則於清單項目按住選取後, 焦點交回觸發區即再次開啟
            }
            evShow('popup', 'keydown')
        }
    }

    //escItem, Esc鍵登錄項
    let escItem = {
        isShown: (mode) => {
            return vo.mode === mode && !!vo.editable && !!vo[keyShow]
        },
        isTop: () => {
            return checkTriggerEff()
        },
        getZ: () => {
            let divContent = funGetDivContent()
            return isEle(divContent) ? Number(divContent.style.zIndex) || 0 : 0
        },
        escHide: (mode) => {
            if (mode === 'tooltip') {

                //游標或焦點仍在觸發區內時, 抑制再次顯示直到皆離開
                if (_vo.hover || _vo.focusVisible) {
                    _vo.escDismissed = true
                }

                //hide
                hideTouchShown('escape')

            }
            else {

                //焦點位於彈窗內容區內時, 先交回觸發區, 避免內容移除後焦點遺失
                let divContent = funGetDivContent()
                let ae = document.activeElement
                if (isEle(divContent) && isEle(ae) && divContent.contains(ae)) {
                    focusTrigger()
                }

                //hide
                evHide('popup', 'escape')

            }
        },
    }

    //save
    ev.mounted = mounted
    ev.destroy = destroy
    ev.showPopper = showPopper
    ev.hidePopper = hidePopper
    ev.updatePopper = updatePopper
    ev.displayPopper = displayPopper
    ev.updateValue = updateValue
    ev.triggerEvent = triggerEvent
    ev.evShow = evShow
    ev.evHide = evHide
    ev.getState = getState
    ev.evEnter = evEnter
    ev.evLeave = evLeave
    ev.evPointerdown = evPointerdown
    ev.evPointerup = evPointerup
    ev.evFocusin = evFocusin
    ev.evFocusout = evFocusout
    ev.evKeydown = evKeydown
    ev.evEditableOff = evEditableOff

    return ev
}


export { acquireEsc, releaseEsc }
export default buildPopper
