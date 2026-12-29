<template>
    <!-- 以觸發層之鍵盤、click、pointerdown事件與彈窗之show、hide事件處理鍵盤開啟之焦點; 內容傳送至body, 其事件不經本層 -->
    <WTooltip
        ref="wtt"
        v-bind="{...$props,cmpZIndex:useCmpZIndex,mode:'popup'}"
        v-on="$listeners"
        @show="evShowPopup"
        @hide="evHidePopup"
        @keydown.native.capture="evKeydownTrigger"
        @keyup.native.capture="evKeyupTrigger"
        @click.native.capture="evClickTrigger"
        @pointerdown.native.capture="evPointerdownTrigger"
    >
        <template v-slot:trigger>
            <slot
                name="trigger"
            ></slot>
        </template>
        <template v-slot:content="props">
            <slot
                name="content"
                :funHide="props.funHide"
            ></slot>
        </template>
    </WTooltip>
</template>

<script>
import WTooltip from './WTooltip.vue'
import createPopupKeyboardFocus from '../js/popupKeyboardFocus.mjs'
import numOr from '../js/numOr.mjs'


/**
 * 彈窗本體(teleport至body之.WPopperFix)提供可偵測之state屬性(hidden、opening、opened), 詳見WTooltip, 內層內容淡入與滑入結束才為opened
 *
 * 以鍵盤開啟者(於觸發層或其內之按鈕等按Enter或空白鍵): 開啟後焦點移入內容第一個可聚焦處(無可聚焦元素者移至內容容器), Tab與Shift+Tab於內容內循環,
 *   按Esc或以其他方式關閉時焦點交回觸發層(焦點已由使用者移往他處者不搶回); 以滑鼠、觸控或程式開啟者焦點行為不受影響
 *
 * @vue-prop {Boolean} [value=false] 輸入是否顯示布林值，預設false
 * @vue-prop {String} [displayType='block'] 輸入display設定字串，可選'block'與'line'，預設'block'
 * @vue-prop {Number} [cmpZIndex=2000] 輸入彈窗使用z-index之基準數字，實際z-index為本數字加上顯示順序層級，且與WDialog共用同一層級池並同基準值，故彈窗與對話框不論何者先開，後開者z-index必大於先開者，預設2000
 * @vue-prop {Boolean} [isolated=false] 輸入彈窗當mode為'popup'時是否為獨立顯引狀態布林值，也就是不接收外部傳入value值，預設false
 * @vue-prop {Number} [minWidth=null] 輸入彈窗最小寬度數字，不含paddingStyle的寬度，單位為px，預設null
 * @vue-prop {Number} [maxWidth=null] 輸入彈窗最大寬度數字，不含paddingStyle的寬度，單位為px，預設null
 * @vue-prop {Boolean} [autoFitMinWidth=false] 輸入是否使用驅動區寬度作為彈窗之最小寬度布林值，不含paddingStyle的寬度，預設false
 * @vue-prop {Boolean} [autoFitMaxWidth=false] 輸入是否使用驅動區寬度作為彈窗之最大寬度布林值，不含paddingStyle的寬度，預設false
 * @vue-prop {String} [placement='bottom-start'] 輸入彈窗出現位置字串，可選'top-start'、'top'、'top-end'、'bottom-start'、'bottom'、'bottom-end'、'left-start'、'left'、'left-end'、'right-start'、'right'、'right-end'、，預設'bottom-start'
 * @vue-prop {Number} [placementDistX=0] 輸入彈窗距離觸發元素之水平向右平移數字，單位為px，預設0
 * @vue-prop {Number} [placementDistY=5] 輸入彈窗距離觸發元素之垂直向下平移數字，單位為px，預設5
 * @vue-prop {Number} [borderRadius=4] 輸入彈窗框圓角度數字，單位為px，預設4
 * @vue-prop {String} [textFontSize='inherit'] 輸入彈窗文字字型大小字串，預設'inherit'
 * @vue-prop {String} [textColor='black'] 輸入彈窗文字顏色字串，預設'black'
 * @vue-prop {String} [backgroundColor='white'] 輸入彈窗背景顏色字串，預設'white'
 * @vue-prop {Object} [paddingStyle={v:0,h:0}] 輸入彈窗內寬距離設定物件，可用鍵值為v、h、left、right、top、bottom，v代表同時設定top與bottom，h代表設定left與right，若有重複設定時後面鍵值會覆蓋前面，各鍵值為寬度數字，單位為px，預設{v:0,h:0}
 * @vue-prop {String} [modeHide='click'] 輸入點擊外部關閉模式字串，可選'click'與'mousedown'，'click'為mouseup時才關閉，'mousedown'為mousedown時關閉，預設'click'
 * @vue-prop {Boolean} [shadow=true] 輸入彈窗是否顯示陰影布林值，預設true
 * @vue-prop {String} [shadowStyle=''] 輸入彈窗陰影顏色字串，預設值詳見props
 * @vue-prop {Number} [transitionTime=200] 輸入彈窗淡入出現時間數字，單位為ms，預設200
 * @vue-prop {String} [labelContent=null] 輸入針對teleport至body內之內容div所給予之wtlp屬性值字串，供查找使用，預設null
 * @vue-prop {Boolean} [editable=true] 輸入是否為編輯模式布林值，預設true。為false時不開啟彈窗，觸發層亦不帶tabindex(不佔Tab停駐點，同原生disabled之控制項；不論triggerTabindex為何)，由true轉false時已開啟之彈窗隨即收回(發出input(false)與hide事件)，由false轉true時恢復tabindex、不自動開啟
 * @vue-prop {Number} [triggerTabindex=0] 輸入觸發層(包住trigger插槽之div)之tabindex整數，預設0(可用Tab鍵聚焦，聚焦時按Enter或空白鍵開啟彈窗；按Esc關閉最上層彈窗，焦點在彈窗內時交回觸發層)。給null則觸發層不帶tabindex，用於trigger插槽內已有可聚焦元素(如按鈕、輸入框)時避免同一控制項出現兩個Tab停駐點。非整數時視同0。editable為false時一律不帶tabindex
 * @vue-prop {String} [outlineColorFocus='#1e88e5'] 輸入觸發層以鍵盤取得焦點時之輪廓顏色字串，鍵盤開啟而內容無可聚焦元素時之內容容器輪廓亦同色，未給或給空字串時為預設，預設'#1e88e5'
 * @vue-slot {Object} trigger 觸發區之渲染slot
 * @vue-slot {Object} content 彈窗內容之渲染slot，slot props為{ funHide }，funHide()為收起彈窗，同點擊外側與Esc一併發出input(false)，故以v-model綁定者之值亦為false；已收起時不動作
 */
export default {
    components: {
        WTooltip,
    },
    props: {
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
            default: 2000, //與WDialog之dialogZIndex同基準值, 因兩者共用'dialog+popup'層級池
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
            default: 'bottom-start',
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
            default: 'inherit',
        },
        textColor: {
            type: String,
            default: 'black',
        },
        backgroundColor: {
            type: String,
            default: 'white',
        },
        paddingStyle: {
            type: Object,
            default: () => {
                return {
                    v: 0,
                    h: 0,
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
            default: 0, //給null則觸發層不帶tabindex, 由WTooltip處理
        },
        outlineColorFocus: {
            type: String,
            default: '#1e88e5', //由WTooltip處理
        },
    },
    data: function() {
        return {
        }
    },
    created: function() {
        let vo = this

        //kbf, 鍵盤開啟彈窗之焦點處理, 不需響應式
        vo.kbf = createPopupKeyboardFocus({
            getTrigger: () => vo.$refs.wtt ? vo.$refs.wtt.$refs.divTrigger : null,
            getPanel: () => vo.$refs.wtt ? vo.$refs.wtt.$refs.divContent : null,
            isShown: () => !!(vo.$refs.wtt && vo.$refs.wtt.valueTrans),
            getWaitTime: () => numOr(vo.transitionTime, 200, { use: 'timer' }) + 100,
        })

    },
    mounted: function() {
    },
    beforeDestroy: function() {
        let vo = this
        vo.kbf.destroy()
    },
    computed: {

        useCmpZIndex: function() {
            //預設與WTooltip(3000)不同, 無效值須於此轉換
            return numOr(this.cmpZIndex, 2000)
        },

    },
    methods: {

        evShowPopup: function() {
            this.kbf.show()
        },

        evHidePopup: function() {
            this.kbf.hide()
        },

        returnFocus: function() {
            //供套件內元件於使用者按確認而關閉彈窗前呼叫, 將焦點交回觸發層
            this.kbf.confirm()
        },

        evKeydownTrigger: function(ev) {
            this.kbf.keydown(ev)
        },

        evKeyupTrigger: function(ev) {
            this.kbf.keyup(ev)
        },

        evClickTrigger: function(ev) {
            this.kbf.click(ev)
        },

        evPointerdownTrigger: function(ev) {
            this.kbf.pointerdown(ev)
        },

    },
}
</script>

<style>
/* 彈窗內容容器: 鍵盤開啟而內容無可聚焦元素時由容器承接焦點, 以套件焦點色顯示輪廓(僅鍵盤焦點); 給outlineColorFocus時由WTooltip於彈窗本體(.WPopperFix)設變數 */
.WPopupContentFocus:focus-visible {
    outline: 2px solid #1e88e5;
    outline-color: var(--w-outline-color-focus, #1e88e5);
    outline-offset: 1px;
}
</style>
