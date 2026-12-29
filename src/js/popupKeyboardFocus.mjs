//popupKeyboardFocus, 彈窗與對話框之焦點處理
//  彈窗(WPopup, createPopupKeyboardFocus): 僅於觸發層內以鍵盤啟動(Enter、空白鍵, 或鍵盤觸發之click)而開啟者,
//    開啟後焦點移入內容第一個可聚焦處(無則內容容器), Tab與Shift+Tab於內容內循環, 關閉時焦點交回觸發層; 滑鼠、觸控與程式開啟者不受影響
//  對話框(WDialog, createDialogKeyboardFocus): 不限開啟方式皆移焦, 見該函數


//selCandidate, 可能可聚焦之元素, 能否由Tab到達另以tabIndex、disabled與可見性判定
let selCandidate = 'a[href], area[href], button, input, select, textarea, iframe, summary, audio[controls], video[controls], [tabindex], [contenteditable]:not([contenteditable="false"])'

//selFocusable, 觸發層本身不可聚焦時改聚焦其內之元素(同buildPopper之focusTrigger)
let selFocusable = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

//nonTextTypes, 按Enter或空白鍵非輸入文字之input類型
let nonTextTypes = ['button', 'submit', 'reset', 'checkbox', 'radio', 'image', 'file', 'color', 'range']

//timeLimit, 鍵盤啟動後彈窗須於此時間(ms)內開啟始視為由該次啟動開啟(涵蓋v-model由父層非同步寫回與組件內以setTimeout延後者)
let timeLimit = 1000


function isKey(key) {
    return key === 'Enter' || key === ' ' || key === 'Spacebar'
}


function isTextEntry(el) {
    if (!el || !el.tagName) {
        return false
    }
    if (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') {
        return true
    }
    if (el.tagName === 'INPUT') {
        return nonTextTypes.indexOf(String(el.type).toLowerCase()) < 0
    }
    return el.isContentEditable === true
}


function isTabbable(el) {
    //可編輯區未給tabindex者之tabIndex為-1, 瀏覽器仍列入Tab順序
    let inOrder = el.tabIndex >= 0 || (el.isContentEditable && !el.hasAttribute('tabindex'))
    return inOrder && !el.matches(':disabled') && !el.closest('[inert]') && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'
}


//isSameGroup, 兩元素是否屬同一組radio(同name且同form), 瀏覽器之Tab於一組內只停一個, 其餘以方向鍵切換
function isSameGroup(a, b) {
    let isGrouped = (el) => el.tagName === 'INPUT' && el.type === 'radio' && el.name !== ''
    return isGrouped(a) && isGrouped(b) && a.name === b.name && a.form === b.form
}


//getTabbables, 取root內可由Tab到達之元素, 依瀏覽器之Tab順序(正整數tabindex依值在前, 其餘依文件順序), 一組radio只列停駐之一個
function getTabbables(root) {
    if (!root) {
        return []
    }
    let list = Array.from(root.querySelectorAll(selCandidate)).filter(isTabbable)
    //同組radio之停駐者為已勾選者, 無勾選者取文件順序第一個
    let stop = (el) => list.find((o) => isSameGroup(o, el) && o.checked) || list.find((o) => isSameGroup(o, el)) || el
    let rank = (el) => el.tabIndex > 0 ? el.tabIndex : Number.MAX_SAFE_INTEGER
    return list.filter((el) => stop(el) === el).sort((a, b) => rank(a) - rank(b))
}


function isTabKey(e) {
    return e.key === 'Tab' && !e.altKey && !e.ctrlKey && !e.metaKey && !e.defaultPrevented
}


//isInView, 元素中心點是否位於box(對話框傳屏蔽層, 即視窗可視區)及其間各裁切容器(overflow非visible)之矩形內, 不計遮蔽;
//  開啟過場中本體為縮放狀態, 故移焦當下之判定於過場落定時再覆核
function isInView(el, box) {
    let r = el.getBoundingClientRect()
    let x = r.left + r.width / 2
    let y = r.top + r.height / 2
    let holds = (b) => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom
    for (let p = el.parentElement; p && p !== box; p = p.parentElement) {
        let s = getComputedStyle(p)
        if ((s.overflowX !== 'visible' || s.overflowY !== 'visible') && !holds(p.getBoundingClientRect())) {
            return false
        }
    }
    return holds(box.getBoundingClientRect())
}


//cycleTab, Tab與Shift+Tab於box內循環(供彈窗與對話框)
function cycleTab(e, box) {
    let list = getTabbables(box)
    if (list.length === 0) {
        e.preventDefault()
        return
    }
    let ae = document.activeElement
    let i = list.findIndex((el) => el === ae || isSameGroup(el, ae))
    let tar = null
    if (i >= 0) {
        //僅首末之邊界攔下, 其餘交由瀏覽器; 含正整數tabindex者瀏覽器之順序為全頁正整數先走完才回到其餘, 邊界攔截圈不住焦點, 故每次皆自行循環
        let atEnd = e.shiftKey ? i === 0 : i === list.length - 1
        if (atEnd || list.some((el) => el.tabIndex > 0)) {
            tar = list[(i + (e.shiftKey ? list.length - 1 : 1)) % list.length]
        }
    }
    else {
        //焦點在box內之非停駐元素(如容器本身)或box外之body: 依文件順序取下一個或上一個, 無則繞回
        let bit = e.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING
        let around = list.filter((el) => ae.compareDocumentPosition(el) & bit)
        tar = e.shiftKey ? (around[around.length - 1] || list[list.length - 1]) : (around[0] || list[0])
    }
    if (tar) {
        e.preventDefault()
        tar.focus()
    }
}


//dialogs, 已開啟之對話框焦點處理器, 供判斷最上層者
let dialogs = []


//handover, 尚未完成焦點交回之對話框{openers, cancel}; 其完成前開啟之對話框承接其開啟者候選(以一對話框之按鈕關閉自身並開啟另一對話框)
let handover = null


//鍵盤狀態, 自首個對話框建立時追蹤(故開啟前即按住之鍵亦可知):
//  keyboardSeen為本頁是否已有鍵盤操作; 瀏覽器於無任何互動時之程式移焦視為鍵盤聚焦(顯示輪廓與提示窗), 故自行開啟之對話框另行處理
//  heldKeys為目前按住之啟動鍵; 視窗失焦後收不到放開事件, 故失焦即清空
let keyboardSeen = false
let heldKeys = {}
let watchingKeyboard = false
function watchKeyboard() {
    if (watchingKeyboard) {
        return
    }
    watchingKeyboard = true
    window.addEventListener('keydown', (e) => {
        keyboardSeen = true
        let k = getKeyKind(e)
        if (k) {
            heldKeys[k] = true
        }
    }, true)
    window.addEventListener('keyup', (e) => {
        let k = getKeyKind(e)
        if (k) {
            heldKeys[k] = false
        }
    }, true)
    window.addEventListener('blur', () => {
        heldKeys = {}
    })
}


//getKeyKind, 啟動鍵之種類(輸入法組字中之keydown其key為Process, 另依code判定)
function getKeyKind(e) {
    if (e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter') {
        return 'enter'
    }
    if (e.key === ' ' || e.key === 'Spacebar' || e.code === 'Space') {
        return 'space'
    }
    return ''
}


//isCoarsePointer, 主要指標是否為觸控(自動聚焦文字輸入框會彈出螢幕鍵盤)
function isCoarsePointer() {
    return !!window.matchMedia && window.matchMedia('(pointer: coarse)').matches
}


/**
 * 建立對話框之焦點處理器(供WDialog使用): 開啟時移焦至彈窗本體內第一個可Tab元素(無則彈窗本體, 觸控裝置上第一個為文字輸入框者亦移至彈窗本體;
 * 第一個可Tab元素不在可視範圍內(長內容之下方按鈕)者改移至內容區(該元素不在內容區者移至本體), 免Enter啟動看不見之按鈕, 開啟完成時再覆核一次),
 * Tab與Shift+Tab於彈窗內循環, 開啟時仍按住之啟動鍵不作用於彈窗內, 關閉時待啟動鍵皆放開後焦點交回開啟者; 不限開啟方式.
 * 開啟者位於另一對話框內而隨其關閉移除者, 改交回該對話框之開啟者(逐層往上).
 * 無開啟者且本頁尚無鍵盤操作者(如載入即顯示)移至彈窗本體且不顯示焦點指示, 免首個元素(如儲存鈕)之提示窗與輪廓於無操作下出現, 其後Tab照常
 *
 * @param {Object} opt 輸入設定物件
 * @param {Function} opt.getShield 回傳屏蔽層元素(彈窗之最外層)
 * @param {Function} opt.getPanel 回傳彈窗本體元素
 * @param {Function} opt.getContent 回傳彈窗內容捲動區元素
 * @param {Function} opt.getZ 回傳目前z-index
 * @param {Number} [opt.waitTime=300] 等待內容出現可聚焦元素之時間上限(ms)
 * @returns {Object} 回傳物件{open,settle,close,contains,getOpeners,isVisible,getZ}
 */
function createDialogKeyboardFocus(opt) {
    watchKeyboard()
    let waitTime = opt.waitTime === undefined ? 300 : opt.waitTime
    let me = {}
    let on = false
    let openers = [] //開啟者候選: 開啟當下之焦點元素, 其後為其所在對話框之開啟者候選; 交回時取首個仍顯示者
    let unprompted = false //開啟時無開啟者且本頁尚無鍵盤操作
    let timer = null
    let auto = null //開啟時自動聚焦之元素, 開啟完成時覆核其是否仍在可視範圍
    let pending = {} //開啟時仍按住之啟動鍵, 其重複與放開事件不作用於彈窗內(例如開啟者以keydown開啟時, 放開Enter會觸發彈窗之儲存鈕)

    let isInShield = (el) => {
        let shield = opt.getShield()
        return !!shield && !!el && shield.contains(el)
    }

    let block = (e) => {
        if (isInShield(e.target)) {
            e.preventDefault()
            e.stopPropagation()
        }
    }

    let onKeydownCapture = (e) => {
        let k = getKeyKind(e)
        if (!k) {
            return
        }
        if (e.repeat) {
            if (pending[k]) {
                block(e)
            }
            return
        }
        pending[k] = false
    }

    let onKeyupCapture = (e) => {
        let k = getKeyKind(e)
        if (!k) {
            return
        }
        if (pending[k]) {
            pending[k] = false
            block(e)
        }
    }

    //onKeydownTab, 僅最上層對話框處理; 焦點在彈窗外之浮層(如彈窗內下拉選單)者不介入
    let onKeydownTab = (e) => {
        if (!isTabKey(e) || dialogs.some((o) => o !== me && o.isVisible() && o.getZ() > opt.getZ())) {
            return
        }
        let panel = opt.getPanel()
        let ae = document.activeElement
        if (!panel || !(ae === document.body || isInShield(ae))) {
            return
        }
        cycleTab(e, panel)
    }

    //focusBox, 焦點移至彈窗本體或內容區; 無開啟者且未操作鍵盤者不顯示焦點指示
    let focusBox = (box) => {
        box.setAttribute('tabindex', '-1')
        box.focus(unprompted ? { preventScroll: true, focusVisible: false } : { preventScroll: true })
    }

    //restBox, 首個可Tab元素不在可視範圍時之落點: 其位於內容區者為內容區(方向鍵可捲動閱讀), 否則(如標題列超出視窗)為本體
    let restBox = (el) => {
        let content = opt.getContent()
        return content && content.contains(el) ? content : opt.getPanel()
    }

    //move, 移焦至彈窗內; start為開啟當下之焦點元素
    let move = (start) => {
        let t0 = Date.now()
        let step = () => {
            timer = null
            let panel = opt.getPanel()
            let ae = document.activeElement
            if (panel) {
                //內容已自行取得焦點者不另移; 程式或使用者已移往他處者不搶
                if (panel.contains(ae) || !(ae === start || ae === document.body || isInShield(ae))) {
                    return
                }
                let tar = getTabbables(panel)[0]
                let usable = !unprompted && tar && !(isCoarsePointer() && isTextEntry(tar))
                if (usable && isInView(tar, opt.getShield())) {
                    tar.focus({ preventScroll: true })
                    auto = tar
                    return
                }
                if (unprompted || tar || Date.now() - t0 >= waitTime) {
                    focusBox(usable ? restBox(tar) : panel)
                    return
                }
            }
            timer = setTimeout(step, 20)
        }
        //延至下一個macrotask: 內容組件掛載時自行聚焦者屆時已執行
        timer = setTimeout(step, 0)
    }

    //giveBack, 啟動鍵皆放開(或視窗失焦)且內容移除後焦點落至body者交回開啟者, 免開啟者收到放開或重複事件而再次啟動;
    //  程式或使用者已移往他處者不搶; 取backs中首個仍顯示者; 完成前開啟之對話框承接backs(handover)
    let giveBack = (backs) => {
        let t = null
        let h = null
        let done = () => {
            if (heldKeys.enter || heldKeys.space) {
                return
            }
            window.removeEventListener('keyup', done, true)
            window.removeEventListener('blur', done)
            t = setTimeout(() => {
                if (handover === h) {
                    handover = null
                }
                let ae = document.activeElement
                let tar = backs.find((el) => el.getClientRects().length > 0)
                if ((!ae || ae === document.body) && tar) {
                    tar.focus({ preventScroll: true })
                }
            }, 0)
        }
        let cancel = () => {
            window.removeEventListener('keyup', done, true)
            window.removeEventListener('blur', done)
            clearTimeout(t)
        }
        h = { openers: backs, cancel }
        handover = h
        window.addEventListener('keyup', done, true)
        window.addEventListener('blur', done)
        done()
    }

    me.open = () => {
        if (on) {
            return
        }
        on = true
        let ae = document.activeElement
        let opener = ae && ae !== document.body && !isInShield(ae) ? ae : null
        openers = []
        if (opener) {
            let d = dialogs.find((o) => o.contains(opener))
            openers = [opener, ...(d ? d.getOpeners() : [])]
        }
        else if (handover) {
            //正在交回中之對話框(以其按鈕關閉自身並開啟本對話框): 承接其開啟者候選
            openers = handover.openers
            handover.cancel()
            handover = null
        }
        unprompted = openers.length === 0 && !keyboardSeen
        auto = null
        pending = { enter: true, space: true }
        dialogs.push(me)
        document.addEventListener('keydown', onKeydownCapture, true)
        document.addEventListener('keyup', onKeyupCapture, true)
        document.addEventListener('keydown', onKeydownTab)
        move(ae)
    }

    //settle, 開啟過場結束時覆核: 自動聚焦之元素仍持焦點而已不在可視範圍(開啟後版面才定, 如內容高度上限套用或非同步內容)者改聚焦內容區或本體
    me.settle = () => {
        let tar = auto
        auto = null
        if (tar && document.activeElement === tar && !isInView(tar, opt.getShield())) {
            focusBox(restBox(tar))
        }
    }

    me.close = () => {
        if (!on) {
            return
        }
        on = false
        clearTimeout(timer)
        timer = null
        dialogs.splice(dialogs.indexOf(me), 1)
        document.removeEventListener('keydown', onKeydownCapture, true)
        document.removeEventListener('keyup', onKeyupCapture, true)
        document.removeEventListener('keydown', onKeydownTab)
        let backs = openers
        openers = []
        if (backs.length > 0) {
            giveBack(backs)
        }
    }

    me.contains = (el) => isInShield(el)

    me.getOpeners = () => openers

    me.isVisible = () => {
        let shield = opt.getShield()
        return !!shield && shield.getClientRects().length > 0
    }

    me.getZ = () => opt.getZ()

    return me
}


/**
 * 建立鍵盤開啟彈窗之焦點處理器, 由WPopup將觸發層之鍵盤、click、pointerdown事件與彈窗之show、hide事件送入
 *
 * @param {Object} opt 輸入設定物件
 * @param {Function} opt.getTrigger 回傳觸發層元素
 * @param {Function} opt.getPanel 回傳彈窗本體元素(.WPopperFix), 其第一個子元素為內容容器
 * @param {Function} opt.isShown 回傳彈窗是否顯示中
 * @param {Function} opt.getWaitTime 回傳等待內容出現可聚焦元素之時間上限(ms)
 * @returns {Object} 回傳物件{keydown,keyup,click,pointerdown,show,hide,destroy}
 */
function createPopupKeyboardFocus(opt) {
    let act = null //觸發層內之鍵盤啟動{held,time}
    let opened = false //本次開啟是否由鍵盤啟動
    let waiting = false //等啟動鍵放開後再移焦, 避免新焦點元素收到該鍵之keyup而被觸發
    let panelOn = null //已掛Tab監聽之彈窗本體
    let timer = null

    let getContent = () => {
        let panel = opt.getPanel()
        return panel ? panel.firstElementChild : null
    }

    let focusTrigger = () => {
        let tr = opt.getTrigger()
        if (!tr) {
            return
        }
        tr.focus({ preventScroll: true })
        if (document.activeElement === tr) {
            return
        }
        let el = tr.querySelector(selFocusable)
        if (el) {
            el.focus({ preventScroll: true })
        }
    }

    //onTabKeydown, Tab與Shift+Tab於內容內循環
    let onTabKeydown = (e) => {
        if (!isTabKey(e)) {
            return
        }
        let box = getContent()
        if (!box) {
            return
        }
        cycleTab(e, box)
    }

    //move, 移焦至內容第一個可聚焦處, 內容於時限內仍無可聚焦元素者移至內容容器
    let move = () => {
        let t0 = Date.now()
        let step = () => {
            timer = null
            if (!opened || !opt.isShown()) {
                return
            }
            let box = getContent()
            let tr = opt.getTrigger()
            let ae = document.activeElement
            //內容已自行取得焦點者不另移; 使用者已移往他處者不搶
            if (box && box.contains(ae)) {
                return
            }
            if (!(ae === document.body || (tr && tr.contains(ae)))) {
                return
            }
            let tar = getTabbables(box)[0]
            if (tar) {
                tar.focus({ preventScroll: true })
                return
            }
            if (Date.now() - t0 < opt.getWaitTime()) {
                timer = setTimeout(step, 20)
                return
            }
            if (box) {
                box.setAttribute('tabindex', '-1')
                box.classList.add('WPopupContentFocus')
                box.focus({ preventScroll: true })
            }
        }
        //延至下一個macrotask: 內容組件於show事件內才掛載之元素(如WPopupEditText之輸入框)屆時已渲染
        timer = setTimeout(step, 0)
    }

    let clear = () => {
        act = null
        opened = false
        waiting = false
        if (timer !== null) {
            clearTimeout(timer)
            timer = null
        }
        if (panelOn) {
            panelOn.removeEventListener('keydown', onTabKeydown)
            panelOn = null
        }
    }

    let keydown = (e) => {
        if (!isKey(e.key) || e.altKey || e.ctrlKey || e.metaKey || e.isComposing || isTextEntry(e.target)) {
            act = null
            return
        }
        if (opt.isShown()) {
            return
        }
        act = { held: true } //按住期間不計時限, 放開(keyup)時起算
    }

    let keyup = (e) => {
        if (!isKey(e.key)) {
            return
        }
        if (act) {
            act.held = false
            act.time = Date.now()
        }
        if (waiting) {
            waiting = false
            move()
        }
    }

    let click = (e) => {
        //程式呼叫click()所生者(isTrusted為false)非使用者操作, 不記錄亦不取消先前之鍵盤啟動
        if (e.isTrusted === false) {
            return
        }
        //鍵盤啟動原生按鈕等所生之click其detail為0, 滑鼠與觸控之click為1以上
        if (e.detail !== 0) {
            act = null
            return
        }
        if (opt.isShown() || isTextEntry(e.target)) {
            return
        }
        let tr = opt.getTrigger()
        if (!tr || !tr.contains(document.activeElement)) {
            return
        }
        act = { held: !!act && act.held, time: Date.now() }
    }

    let pointerdown = () => {
        act = null
    }

    let show = () => {
        let a = act
        act = null
        if (!a || (!a.held && Date.now() - a.time > timeLimit)) {
            return
        }
        let panel = opt.getPanel()
        if (!panel) {
            return
        }
        let tr = opt.getTrigger()
        let ae = document.activeElement
        //inside, 內容於顯示事件前已自行取得焦點(如組件掛載時focus): 仍屬鍵盤開啟, 保留其焦點
        let inside = panel.contains(ae)
        if (!(inside || ae === document.body || (tr && tr.contains(ae)))) {
            return
        }
        opened = true
        panelOn = panel
        panel.addEventListener('keydown', onTabKeydown)
        if (inside) {
            return
        }
        if (a.held) {
            waiting = true
        }
        else {
            move()
        }
    }

    //giveBack, 焦點仍在內容內或因內容移除而落至body者交回觸發層; 使用者已移往他處者(如點擊外部之可聚焦元素)不搶
    let giveBack = (panel) => {
        let ae = document.activeElement
        if (!ae || ae === document.body || (panel && panel.contains(ae))) {
            focusTrigger()
        }
    }

    //confirm, 由內容之確認操作關閉彈窗前呼叫: 不限開啟方式皆交回焦點(與Esc相同)
    let confirm = () => {
        giveBack(opt.getPanel())
    }

    let hide = () => {
        let was = opened
        let panel = panelOn
        clear()
        if (!was) {
            return
        }
        giveBack(panel)
    }

    return {
        keydown,
        keyup,
        click,
        pointerdown,
        show,
        hide,
        confirm,
        destroy: clear,
    }
}


export { getTabbables, isTextEntry, createDialogKeyboardFocus }
export default createPopupKeyboardFocus
