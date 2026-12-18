//popupKeyboardFocus, 鍵盤開啟彈窗之焦點處理(供WPopup使用): 僅於觸發層內以鍵盤啟動(Enter、空白鍵, 或鍵盤觸發之click)而開啟者,
//  開啟後焦點移入內容第一個可聚焦處(無則內容容器), Tab與Shift+Tab於內容內循環, 關閉時焦點交回觸發層; 滑鼠、觸控與程式開啟者不受影響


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
        if (e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) {
            return
        }
        let box = getContent()
        if (!box) {
            return
        }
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
            //焦點在內容內之非停駐元素(如容器本身): 依文件順序取下一個或上一個, 無則繞回
            let bit = e.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING
            let around = list.filter((el) => ae.compareDocumentPosition(el) & bit)
            tar = e.shiftKey ? (around[around.length - 1] || list[list.length - 1]) : (around[0] || list[0])
        }
        if (tar) {
            e.preventDefault()
            tar.focus()
        }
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

    let hide = () => {
        let was = opened
        let panel = panelOn
        clear()
        if (!was) {
            return
        }
        //焦點仍在內容內或因內容移除而落至body者交回觸發層; 使用者已移往他處者(如點擊外部之可聚焦元素)不搶
        let ae = document.activeElement
        if (!ae || ae === document.body || (panel && panel.contains(ae))) {
            focusTrigger()
        }
    }

    return {
        keydown,
        keyup,
        click,
        pointerdown,
        show,
        hide,
        destroy: clear,
    }
}


export { getTabbables, isTextEntry }
export default createPopupKeyboardFocus
