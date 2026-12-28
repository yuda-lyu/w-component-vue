<template>
    <div
        :style="`${useDisplayType}`"
        :changeValue="changeValue"
        :changeValueTrans="changeValueTrans"
    >

        <!-- 觸發層: tabindex由triggerTabindex決定(預設0, 給null則不帶tabindex), editable為false時一律不帶; 輪廓僅鍵盤焦點(:focus-visible)顯示, 滑鼠點擊取得焦點不顯示 -->
        <!-- 指標事件以pointerenter/pointerleave為主(依pointerType區分觸控), 另保留mouseenter/mouseleave供無pointerType之相容事件, 真滑鼠時兩者皆會觸發, 由buildPopper略過已被指標事件處理過之相容事件 -->
        <div
            ref="divTrigger"
            class="WTooltipTrigger"
            :class="useOutlineColorFocusVar?'WTooltipTriggerOutlineColor':''"
            :style="useOutlineColorFocusVar"
            :tabindex="useTriggerTabindex"
            @click="evShow('popup','click')"
            @pointerenter="evEnter"
            @pointerleave="evLeave"
            @mouseenter="evEnter"
            @mouseleave="evLeave"
            @pointerdown="evPointerdown"
            @pointerup="evPointerup"
            @pointercancel="evPointerup"
            @focusin="evFocusin"
            @focusout="evFocusout"
            @keydown="evKeydown"
        >

            <slot name="trigger"></slot>

        </div>

        <!-- 不能給予position因會被popupjs洗掉, 但可給z-index, 且popupjs會改用transform:translate定位 -->
        <!-- 若使用minWidth, 會使popupjs重算給予minWidth用以自動撐開彈窗寬度失效, 若於其內slot外添加div給予minWidth, 亦會使popupjs給予minWidth機制失效, 待研究 -->
        <Teleport to="body">
            <div
                ref="divContent"
                class="WPopperFix"
                :style="`z-index:${useCmpZIndex};${mode==='popup'?useOutlineColorFocusVar:''}`"
                :state="state"
                :wtlp="labelContent"
                v-show="valueTrans"
                v-domresize
                @domresize="updatePopper"
            >
                <div
                    :style="`${contentStyle} ${usePadding} ${useTextFontSize} color:${useTextColor}; background:${useBackgroundColor}; ${useMinWidth} ${useMaxWidth} ${useBorderRadius} ${useShadow}`"
                    v-if="valueTrans"
                >
                    <slot
                        name="content"
                        :funHide="hideBySlot"
                    ></slot>
                </div>
            </div>
        </Teleport>

    </div>
</template>

<script>
import get from 'lodash-es/get.js'
import last from 'lodash-es/last.js'
import pull from 'lodash-es/pull.js'
import genID from 'wsemi/src/genID.mjs'
import replace from 'wsemi/src/replace.mjs'
import isfun from 'wsemi/src/isfun.mjs'
import Teleport from './Teleport.vue'
import convertColor from '../js/convertColor.mjs'
import getColorVar from '../js/getColorVar.mjs'
import domZIndex from '../js/domZIndex.mjs'
import parseSpace from '../js/parseSpace.mjs'
import numOr from '../js/numOr.mjs'
import domResize from '../js/domResize.mjs'
import BuildPopper from '../js/buildPopper.mjs'


//tootip與popup不共用已出現項目清單, 避免互相影響
let kpRespList = {
    tooltip: [],
    popup: [],
}
function funAddTrigger(mode, mmkey) {
    kpRespList[mode].push(mmkey)
}
function funCheckTrigger(mode, mmkey) {
    return last(kpRespList[mode]) === mmkey
}
function funRemoveTrigger(mode, mmkey) {
    pull(kpRespList[mode], mmkey)
}


/**
 * 浮層本體(teleport至body之.WPopperFix)提供可偵測之state屬性(語彙同WDrawer), 供使用端與e2e判斷浮層是否已靜止, 以此為基礎之組件(WPopup、WTextSelect、WTextSuggest、WTimeday、WColorSelect等)一併提供, WSlider提示自建.WPopperFix且無過場, 不提供:
 *   hidden: 未顯示
 *   opening: 開啟中, 自顯示起, 至內層內容經transitionTime淡入與滑入至原位為止, 期間.WPopperFix之位置與透明度恆定, 但內層內容(.WPopperFix之子元素)之位置與透明度仍在變動
 *   opened: 已開啟, 內層內容過場已結束且位置不再變動
 * 以內層內容自身之transitionend為主要落定訊號, 事件未觸發(如高負載)時由逾時後備落定, 故state必定會落定; 關閉無過場, 由opened直接成為hidden, 不使用hiding
 *
 * @vue-prop {String} [mode='tooltip'] 輸入組件模式字串，可選'tooltip'與'popup'，預設'tooltip'
 * @vue-prop {Boolean} [value=false] 輸入是否顯示布林值，預設false
 * @vue-prop {String} [displayType='block'] 輸入display設定字串，可選'block'與'line'，預設'block'
 * @vue-prop {Number} [cmpZIndex=3000] 輸入提示窗或彈窗使用z-index之基準數字，實際z-index為本數字加上顯示順序層級，故後顯示者z-index必大於先顯示者，預設3000。層級池依mode區分，mode為'tooltip'時自成一池；mode為'popup'時與WDialog共用'dialog+popup'池，此時本數字須與WDialog之dialogZIndex同基準(即2000)排序才會正確，故建議改用WPopup組件(其預設即2000)
 * @vue-prop {Boolean} [isolated=false] 輸入提示窗或彈窗當mode為'popup'時是否為獨立顯引狀態布林值，也就是不接收外部傳入value值，預設false
 * @vue-prop {Number} [minWidth=null] 輸入提示窗或彈窗最小寬度數字，不含paddingStyle的寬度，單位為px，預設null
 * @vue-prop {Number} [maxWidth=null] 輸入提示窗或彈窗最大寬度數字，不含paddingStyle的寬度，單位為px，預設null
 * @vue-prop {Boolean} [autoFitMinWidth=false] 輸入是否使用驅動區寬度作為提示窗或彈窗之最小寬度布林值，不含paddingStyle的寬度，預設false
 * @vue-prop {Boolean} [autoFitMaxWidth=false] 輸入是否使用驅動區寬度作為提示窗或彈窗之最大寬度布林值，不含paddingStyle的寬度，預設false
 * @vue-prop {String} [placement='bottom'] 輸入提示窗或彈窗出現位置字串，可選'top-start'、'top'、'top-end'、'bottom-start'、'bottom'、'bottom-end'、'left-start'、'left'、'left-end'、'right-start'、'right'、'right-end'、，預設'bottom'
 * @vue-prop {Number} [placementDistX=0] 輸入提示窗或彈窗距離觸發元素之水平向右平移數字，單位為px，預設0
 * @vue-prop {Number} [placementDistY=5] 輸入提示窗或彈窗距離觸發元素之垂直向下平移數字，單位為px，預設5
 * @vue-prop {Number} [borderRadius=4] 輸入提示窗或彈窗框圓角度數字，單位為px，預設4
 * @vue-prop {String} [textFontSize='0.85rem'] 輸入提示窗或彈窗文字字型大小字串，預設'0.85rem'
 * @vue-prop {String} [textColor='white'] 輸入提示窗或彈窗文字顏色字串，預設'white'
 * @vue-prop {String} [backgroundColor='rgba(60,60,60,0.75)'] 輸入提示窗或彈窗背景顏色字串，預設'rgba(60,60,60,0.75)'
 * @vue-prop {Object} [paddingStyle={v:2,h:10}] 輸入提示窗或彈窗內寬距離設定物件，可用鍵值為v、h、left、right、top、bottom，v代表同時設定top與bottom，h代表設定left與right，若有重複設定時後面鍵值會覆蓋前面，各鍵值為寬度數字，單位為px，預設{v:2,h:10}
 * @vue-prop {String} [modeHide='click'] 輸入點擊外部關閉模式字串，可選'click'與'mousedown'，'click'為mouseup時才關閉，'mousedown'為mousedown時關閉，預設'click'
 * @vue-prop {Boolean} [shadow=true] 輸入提示窗或彈窗是否顯示陰影布林值，預設true
 * @vue-prop {String} [shadowStyle=''] 輸入提示窗或彈窗陰影顏色字串，預設值詳見props
 * @vue-prop {Number} [transitionTime=200] 輸入提示窗或彈窗淡入出現時間數字，單位為ms，預設200
 * @vue-prop {String} [labelContent=null] 輸入針對teleport至body內之內容div所給予之wtlp屬性值字串，供查找使用，預設null
 * @vue-prop {Boolean} [editable=true] 輸入是否為編輯模式布林值，預設true。為false時不顯示提示窗與彈窗，觸發層亦不帶tabindex(不佔Tab停駐點，同原生disabled之控制項；不論triggerTabindex為何)，由true轉false時已顯示之提示窗或彈窗隨即收回(發出input(false)與hide事件)，由false轉true時恢復tabindex、不自動顯示
 * @vue-prop {Number} [triggerTabindex=0] 輸入觸發層(包住trigger插槽之div)之tabindex整數，預設0(可用Tab鍵聚焦；提示窗於鍵盤聚焦時顯示，彈窗於聚焦時按Enter或空白鍵開啟)。給null則觸發層不帶tabindex，用於trigger插槽內已有可聚焦元素(如按鈕、輸入框)時避免同一控制項出現兩個Tab停駐點。非整數時視同0。editable為false時一律不帶tabindex
 * @vue-prop {Boolean} [touchLongPress=false] 輸入mode為'tooltip'時，觸控裝置是否以長按顯示提示窗布林值，預設false(觸控點擊與觸控捲動不顯示提示窗)。啟用後按住觸發層達touchLongPressTime顯示，放開後經touchHideTime隱藏，亦會於下一次任何pointerdown或捲動時隱藏，按住期間暫停觸發層之文字選取。限制：觸發層內為連結時，長按亦會跳出瀏覽器之連結選單，本組件不處理
 * @vue-prop {Number} [touchLongPressTime=700] 輸入觸控長按判定時間數字，單位為ms，預設700，僅touchLongPress為true時有效
 * @vue-prop {Number} [touchHideTime=1500] 輸入觸控長按顯示之提示窗於放開後之隱藏時間數字，單位為ms，預設1500，僅touchLongPress為true時有效
 * @vue-prop {String} [outlineColorFocus='#1e88e5'] 輸入觸發層以鍵盤取得焦點時之輪廓顏色字串，未給或給空字串時為預設，預設'#1e88e5'
 * @vue-slot {Object} trigger 觸發區之渲染slot
 * @vue-slot {Object} content 提示窗或彈窗內容之渲染slot，slot props為{ funHide }，funHide()為收起提示窗或彈窗，同點擊外側與Esc一併發出input(false)，故以v-model綁定者之值亦為false；已收起時不動作
 */
export default {
    directives: {
        domresize: domResize(),
    },
    components: {
        Teleport,
    },
    props: {
        mode: {
            type: String,
            default: 'tooltip', //tooltip, popup
        },
        value: {
            type: Boolean,
            default: false,
        },
        displayType: {
            type: String,
            default: 'block', //line, block
        },
        cmpZIndex: {
            type: Number,
            default: 3000,
        },
        isolated: {
            type: Boolean,
            default: false,
        },
        minWidth: {
            type: Number,
            default: null,
        },
        maxWidth: {
            type: Number,
            default: null,
        },
        autoFitMinWidth: {
            type: Boolean,
            default: false,
        },
        autoFitMaxWidth: {
            type: Boolean,
            default: false,
        },
        placement: {
            type: String,
            default: 'bottom',
        },
        placementDistX: {
            type: Number,
            default: 0,
        },
        placementDistY: {
            type: Number,
            default: 5,
        },
        borderRadius: {
            type: Number,
            default: 4,
        },
        textFontSize: {
            type: String,
            default: '0.85rem',
        },
        textColor: {
            type: String,
            default: 'white',
        },
        backgroundColor: {
            type: String,
            default: 'rgba(60,60,60,0.75)',
        },
        paddingStyle: {
            type: Object,
            default: () => {
                return {
                    v: 2,
                    h: 10,
                }
            },
        },
        modeHide: {
            type: String,
            default: 'click',
        },
        shadow: {
            type: Boolean,
            default: true,
        },
        shadowStyle: {
            type: String,
            default: '0 5px 5px -3px rgba(0,0,0,.2), 0 8px 10px 1px rgba(0,0,0,.14), 0 3px 14px 2px rgba(0,0,0,.12)',
        },
        transitionTime: {
            type: Number,
            default: 200,
        },
        labelContent: {
            type: String,
            default: null,
        },
        editable: {
            type: Boolean,
            default: true,
        },
        triggerTabindex: {
            type: Number,
            default: 0, //給null則觸發層不帶tabindex
        },
        touchLongPress: {
            type: Boolean,
            default: false,
        },
        touchLongPressTime: {
            type: Number,
            default: 700,
        },
        touchHideTime: {
            type: Number,
            default: 1500,
        },
        outlineColorFocus: {
            type: String,
            default: '#1e88e5',
        },
    },
    data: function() {
        return {

            mmkey: genID(), //beforeMount內無法變更data, mounted內會晚於computed, 故優先放於data生成
            // mmkey: (() => {
            //     let id = genID()
            //     console.log('data gen mmkey', id)
            //     return id
            // })(),
            zind: 0,

            valueTrans: false,

            triggerWidth: null, //會由BuildPopper內更新
            contentStyle: '',
            state: 'hidden', //hidden, opening, opened, 由BuildPopper決定初值並更新(BuildPopper不要求宣告, 此處宣告供樣板綁定至.WPopperFix之state屬性)

            bp: null,

        }
    },
    mounted: function() {
        //console.log('mounted')

        let vo = this

        //BuildPopper
        let keyShow = 'valueTrans'
        let evNameValue = 'input'
        vo.bp = new BuildPopper(vo,
            vo.funGetDivTrigger,
            vo.funGetDivContent,
            keyShow,
            evNameValue,
            {
                funAddTrigger,
                funCheckTrigger,
                funRemoveTrigger,
                modeHide: vo.modeHide,
            })

        //mounted
        vo.bp.mounted()

    },
    beforeDestroy: function() {
        //console.log('beforeDestroy')

        let vo = this

        //destroyLevel, 顯示中被銷毀時仍須釋放層級, 否則該號碼永不回收
        domZIndex.destroyLevel(vo.useCmpLevelType, vo.mmkey)

        //destroy
        vo.bp.destroy()

    },
    watch: {

        editable: function(v) {
            //console.log('watch editable', v)

            let vo = this

            //editable轉false時收回顯示中之提示窗或彈窗, 轉true時不自動顯示(tabindex由useTriggerTabindex恢復)
            if (!v && vo.bp) {
                vo.bp.evEditableOff('editable')
            }

        },

    },
    computed: {

        useOutlineColorFocusVar: function() {
            //與預設色相同或未給時為空字串, 觸發層與彈窗本體之DOM皆與未提供此prop時相同
            let vo = this
            return getColorVar('--w-outline-color-focus', vo.outlineColorFocus, '#1e88e5')
        },

        changeValueTrans: function () {
            //console.log('computed changeValueTrans')

            //與WDialog之changeParam同款computed驅動; 不可併入changeValue, 因changeValue內有updateValue(vo.value),
            //若其依賴valueTrans, 當內部自關(如slot之funHide)致valueTrans與value分歧時, 重算會把value灌回而重新開啟

            let vo = this

            if (vo.valueTrans) {

                //getLevel, tooltip自成一池, popup與WDialog共用一池, 後開者取得較大z-index
                vo.zind = domZIndex.getLevel(vo.useCmpLevelType, vo.mmkey)

            }
            else {

                //destroyLevel
                domZIndex.destroyLevel(vo.useCmpLevelType, vo.mmkey)

            }

            return ''
        },

        changeValue: function () {
            //console.log('computed changeValue')

            let vo = this

            //trigger
            let value = vo.value
            let isolated = vo.isolated

            //updateValue
            if (!isolated) {
                vo.updateValue(value, 'changeValue')
            }

            return ''
        },

        useCmpLevelType: function() {
            let vo = this

            //popup與WDialog共用同一層級池, 使兩者交互巢狀開啟時後開者必定蓋住先開者
            if (vo.mode === 'popup') {
                return 'dialog+popup'
            }

            return vo.mode
        },

        useCmpZIndex: function() {
            let vo = this
            let zind = numOr(vo.cmpZIndex, 3000) + vo.zind
            return zind
        },

        useTriggerTabindex: function() {
            let vo = this

            //不可編輯時不顯示提示窗與彈窗, 觸發層不佔Tab停駐點(鍵盤停在其上不會有任何反應)
            if (!vo.editable) {
                return null
            }

            //明確給null時觸發層不帶tabindex
            if (vo.triggerTabindex === null) {
                return null
            }

            //整數照用, 其餘(含NaN與小數)回預設0
            if (Number.isInteger(vo.triggerTabindex)) {
                return vo.triggerTabindex
            }
            return 0
        },

        useDisplayType: function() {
            let vo = this
            if (vo.displayType === 'line') {
                return 'display:block;'
            }
            return 'display:inline-block;'
        },

        useMinWidth: function() {
            //console.log('computed useMinWidth')

            let vo = this

            let minWidth = numOr(vo.minWidth, null)
            if (minWidth !== null) {
                return `min-width:${minWidth}px;`
            }
            else if (vo.autoFitMinWidth) {
                return `min-width:${vo.triggerWidth}px;`
            }
            return ''
        },

        useMaxWidth: function() {
            //console.log('computed useMaxWidth')

            let vo = this

            let maxWidth = numOr(vo.maxWidth, null)
            if (maxWidth !== null) {
                return `max-width:${maxWidth}px;`
            }
            else if (vo.autoFitMaxWidth) {
                return `max-width:${vo.triggerWidth}px;`
            }
            return ''
        },

        useBorderRadius: function() {
            //console.log('computed useBorderRadius')

            let vo = this

            return `border-radius:${numOr(vo.borderRadius, 4)}px;`
        },

        useTextFontSize: function() {
            let vo = this
            let s = vo.textFontSize
            s = replace(s, ';', '')
            return `font-size:${s};`
        },

        useTextColor: function() {
            //console.log('computed useTextColor')

            let vo = this

            return convertColor(vo.textColor)
        },

        useBackgroundColor: function() {
            //console.log('computed useBackgroundColor')

            let vo = this

            return convertColor(vo.backgroundColor)
        },

        usePadding: function() {
            //console.log('computed usePadding')

            let vo = this

            //parseSpace
            let cs = parseSpace(vo.paddingStyle)

            //padding
            let padding = `padding:${cs};`

            return padding
        },

        useShadow: function() {
            //console.log('computed useShadow')

            let vo = this

            //check
            if (!vo.shadow) {
                return ''
            }

            //shadowStyle
            let s = replace(vo.shadowStyle, ';', '')
            if (s !== '') {
                return `box-shadow:${s};`
            }

            return ''
        },

    },
    methods: {

        funGetDivTrigger: function() {
            let vo = this
            let divTrigger = get(vo, '$refs.divTrigger', null)
            return divTrigger
        },

        funGetDivContent: function() {
            let vo = this
            let divContent = get(vo, '$refs.divContent', null)
            return divContent
        },

        evShow: function(kind, from) {
            let vo = this
            let f = get(vo, 'bp.evShow')
            if (isfun(f)) {
                vo.bp.evShow(kind, from)
            }
        },

        evHide: function(kind, from) {
            let vo = this
            let f = get(vo, 'bp.evHide')
            if (isfun(f)) {
                vo.bp.evHide(kind, from)
            }
        },

        evEnter: function(e) {
            let vo = this
            let f = get(vo, 'bp.evEnter')
            if (isfun(f)) {
                vo.bp.evEnter(e)
            }
        },

        evLeave: function(e) {
            let vo = this
            let f = get(vo, 'bp.evLeave')
            if (isfun(f)) {
                vo.bp.evLeave(e)
            }
        },

        evPointerdown: function(e) {
            let vo = this
            let f = get(vo, 'bp.evPointerdown')
            if (isfun(f)) {
                vo.bp.evPointerdown(e)
            }
        },

        evPointerup: function(e) {
            let vo = this
            let f = get(vo, 'bp.evPointerup')
            if (isfun(f)) {
                vo.bp.evPointerup(e)
            }
        },

        evFocusin: function(e) {
            let vo = this
            let f = get(vo, 'bp.evFocusin')
            if (isfun(f)) {
                vo.bp.evFocusin(e)
            }
        },

        evFocusout: function(e) {
            let vo = this
            let f = get(vo, 'bp.evFocusout')
            if (isfun(f)) {
                vo.bp.evFocusout(e)
            }
        },

        evKeydown: function(e) {
            let vo = this
            let f = get(vo, 'bp.evKeydown')
            if (isfun(f)) {
                vo.bp.evKeydown(e)
            }
        },

        updatePopper: function(msg, from) {
            let vo = this
            let f = get(vo, 'bp.updatePopper')
            if (isfun(f)) {
                vo.bp.updatePopper(msg, from)
            }
        },

        updateValue: function(value, from) {
            let vo = this
            let f = get(vo, 'bp.updateValue')
            if (isfun(f)) {
                vo.bp.updateValue(value, from)
            }
        },

        hideBySlot: function() {
            let vo = this

            //check, 已收起者不重複回報
            if (!vo.valueTrans) {
                return
            }

            //先於內部收起, 使value固定為true者亦會收起
            vo.updateValue(false, 'slot')

            //回報input為false, 使以v-model綁定者之值同步(R-OUT-5): 否則其值停在true, 下一次點擊觸發區不會開啟
            vo.bp.triggerEvent(false, 'slot')

        },

    },
}
</script>

<style scoped>
/* 觸發層輪廓: 預設不顯示(同原inline outline:none, 不支援:focus-visible之瀏覽器亦維持不顯示), 僅鍵盤焦點時以套件焦點色(blue darken-1)顯示, 滑鼠點擊取得焦點不顯示 */
.WTooltipTrigger {
    outline: none;
}
.WTooltipTrigger:focus-visible {
    outline: 2px solid #1e88e5;
    outline-offset: 1px;
}
/* 自訂輪廓顏色(outlineColorFocus): 變數與本class同在觸發層, 觸發層內之其他提示窗未給者無本class故仍為預設色; 只覆寫顏色, 使無效之顏色字串不致令輪廓消失 */
.WTooltipTriggerOutlineColor:focus-visible {
    outline-color: var(--w-outline-color-focus, #1e88e5);
}
.WPopperFix[data-popper-reference-hidden] {
    visibility: hidden;
    pointer-events: none;
}
</style>

