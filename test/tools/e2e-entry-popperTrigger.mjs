import buildPopper from '@src/js/buildPopper.mjs'


//e2e-entry-popperTrigger: unit-buildPopperTrigger.test.mjs之測試頁(@src為待測之src資料夾, 預設工作區之src)
//  以普通物件模擬Vue組件實例vo, 觸發區與浮層為真DOM, 觸發區上之指標、焦點與鍵盤事件綁定與WTooltip.vue樣板相同(pointerenter與mouseenter同接evEnter等)
//  同一頁可建立多個實例(window.insts[id]), 共用提示窗與彈窗各自之已出現清單(同WTooltip之funAddTrigger等), 供Esc只關最上層彈窗之判斷
//  window.mkT(opt)建立一個實例並回傳其id
//    opt.id: 實例名, 預設't1'
//    opt.mode: 'tooltip'(預設)或'popup'
//    opt.editable: 預設true
//    opt.touchLongPress、opt.touchLongPressTime、opt.touchHideTime: 觸控長按設定, 未給則vo不宣告該鍵(驗buildPopper採預設值)
//    opt.tabindex: 觸發區tabindex屬性, 預設'0', 給null則不帶
//    opt.inner: 'none'(預設)、'button'(觸發區內有兩個按鈕#<id>-b1與#<id>-b2)、'link'(觸發區內有連結)
//    opt.userSelect: 觸發區預設之inline user-select值(驗放開後還原)
//    opt.top: 觸發區之top(px), 預設60, 多個實例時錯開
//    opt.isolated: 預設true(顯示狀態同步切換); 給false則同非isolated組件, 顯示狀態只在nextTick發出input事件, 待測試端寫回vo.show
//  內容區為.WPopperFix內一個含input(#<id>-in)之div; 顯示狀態讀vo.show
//  window.destroyT(id)呼叫ev.destroy並移除DOM


let kpRespList = {
    tooltip: [],
    popup: [],
}
let funAddTrigger = (mode, mmkey) => {
    kpRespList[mode].push(mmkey)
}
let funCheckTrigger = (mode, mmkey) => {
    return kpRespList[mode][kpRespList[mode].length - 1] === mmkey
}
let funRemoveTrigger = (mode, mmkey) => {
    let i = kpRespList[mode].indexOf(mmkey)
    if (i >= 0) {
        kpRespList[mode].splice(i, 1)
    }
}


window.insts = {}
window.emittedAll = []

//addEdges, 於body前後各加一個按鈕(#before與#after), 供以真鍵盤Tab進出觸發區(DOM順序即Tab順序)
window.addEdges = function() {
    let b = document.createElement('button')
    b.id = 'before'
    b.textContent = 'before'
    b.style.cssText = 'position:absolute; left:10px; top:5px;'
    document.body.insertBefore(b, document.body.firstChild)
    let a = document.createElement('button')
    a.id = 'after'
    a.textContent = 'after'
    a.style.cssText = 'position:absolute; left:300px; top:5px;'
    document.body.appendChild(a)
    //浮層內容區移至body末端(同WTooltip之Teleport to body), 不插在觸發區與#after之間而成為Tab順序之一環
    for (let c of document.querySelectorAll('.WPopperFix')) {
        document.body.appendChild(c)
    }
}

window.mkT = function(opt = {}) {
    let id = opt.id || 't1'
    let mode = opt.mode || 'tooltip'

    //DOM
    let trigger = document.createElement('div')
    trigger.id = `${id}-trigger`
    trigger.style.cssText = `position:absolute; left:100px; top:${opt.top === undefined ? 60 : opt.top}px; width:120px; height:30px; background:#eee;${opt.userSelect ? ' user-select:' + opt.userSelect + ';' : ''}`
    if (opt.tabindex !== null) {
        trigger.setAttribute('tabindex', opt.tabindex === undefined ? '0' : opt.tabindex)
    }
    if (opt.inner === 'button') {
        trigger.innerHTML = `<button id="${id}-b1">b1</button><button id="${id}-b2">b2</button>`
    }
    else if (opt.inner === 'link') {
        trigger.innerHTML = `<a id="${id}-a" href="#${id}">link</a>`
    }
    else {
        trigger.textContent = 'trigger'
    }
    let content = document.createElement('div')
    content.className = 'WPopperFix'
    content.id = `${id}-content`
    content.style.display = 'none'
    let inner = document.createElement('div')
    inner.innerHTML = `content <input id="${id}-in">`
    content.appendChild(inner)
    document.body.appendChild(trigger)
    document.body.appendChild(content)

    let emitted = []
    let vo = {
        mode,
        mmkey: id,
        triggerWidth: 0,
        placement: 'bottom-start',
        placementDistX: 0,
        placementDistY: 0,
        transitionTime: 50,
        isolated: opt.isolated === undefined ? true : opt.isolated,
        editable: opt.editable === undefined ? true : opt.editable,
        $emit: (name, ...args) => {
            emitted.push([name, ...args])
            window.emittedAll.push([id, name, ...args])
        },
        $nextTick: (f) => {
            Promise.resolve().then(f)
        },
    }
    if (opt.touchLongPress !== undefined) {
        vo.touchLongPress = opt.touchLongPress
    }
    if (opt.touchLongPressTime !== undefined) {
        vo.touchLongPressTime = opt.touchLongPressTime
    }
    if (opt.touchHideTime !== undefined) {
        vo.touchHideTime = opt.touchHideTime
    }

    //show, 同WTooltip之v-show
    let show = false
    Object.defineProperty(vo, 'show', {
        enumerable: true,
        configurable: true,
        get: () => show,
        set: (v) => {
            show = v
            content.style.display = v ? '' : 'none'
        },
    })
    let contentStyle = ''
    Object.defineProperty(vo, 'contentStyle', {
        enumerable: true,
        configurable: true,
        get: () => contentStyle,
        set: (v) => {
            contentStyle = v
            inner.style.cssText = v
        },
    })

    let ev = buildPopper(vo, () => trigger, () => content, 'show', 'input', { funAddTrigger, funCheckTrigger, funRemoveTrigger })

    //綁定, 同WTooltip.vue樣板
    trigger.addEventListener('click', () => ev.evShow('popup', 'click'))
    trigger.addEventListener('pointerenter', (e) => ev.evEnter(e))
    trigger.addEventListener('pointerleave', (e) => ev.evLeave(e))
    trigger.addEventListener('mouseenter', (e) => ev.evEnter(e))
    trigger.addEventListener('mouseleave', (e) => ev.evLeave(e))
    trigger.addEventListener('pointerdown', (e) => ev.evPointerdown(e))
    trigger.addEventListener('pointerup', (e) => ev.evPointerup(e))
    trigger.addEventListener('pointercancel', (e) => ev.evPointerup(e))
    trigger.addEventListener('focusin', (e) => ev.evFocusin(e))
    trigger.addEventListener('focusout', (e) => ev.evFocusout(e))
    trigger.addEventListener('keydown', (e) => ev.evKeydown(e))

    ev.mounted()
    window.insts[id] = { vo, ev, trigger, content, inner, emitted }
    return id
}

window.destroyT = function(id) {
    let o = window.insts[id]
    o.ev.destroy()
    o.trigger.remove()
    o.content.remove()
}

//isShown, 實例之顯示狀態
window.isShown = function(id) {
    return window.insts[id].vo.show
}

//cnt, 實例發出之事件名計數
window.cnt = function(id, name, val) {
    return window.insts[id].emitted.filter((a) => a[0] === name && (val === undefined || a[1] === val)).length
}

//fire, 於指定元素派發事件(指標事件含pointerType)
window.fire = function(sel, type, init = {}) {
    let el = typeof sel === 'string' ? document.querySelector(sel) : sel
    let e
    if (type.startsWith('pointer')) {
        e = new PointerEvent(type, { bubbles: type !== 'pointerenter' && type !== 'pointerleave', cancelable: true, ...init })
    }
    else if (type.startsWith('key')) {
        e = new KeyboardEvent(type, { bubbles: true, cancelable: true, ...init })
    }
    else if (type === 'mouseenter' || type === 'mouseleave') {
        e = new MouseEvent(type, { bubbles: false, cancelable: true, ...init })
    }
    else {
        e = new MouseEvent(type, { bubbles: true, cancelable: true, ...init })
    }
    el.dispatchEvent(e)
    return { defaultPrevented: e.defaultPrevented }
}

//fireWindow, 於window派發事件(scroll、wheel、mousemove等)
window.fireWindow = function(type, init = {}) {
    let e
    if (type === 'scroll') {
        e = new Event('scroll')
    }
    else if (type === 'wheel') {
        e = new WheelEvent(type, { bubbles: true, cancelable: true, ...init })
    }
    else {
        e = new MouseEvent(type, { bubbles: true, ...init })
    }
    window.dispatchEvent(e)
}

//center, 元素中心座標
window.center = function(sel) {
    let r = document.querySelector(sel).getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
}
