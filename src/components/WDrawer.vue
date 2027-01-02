<template>
    <div
        :state="state"
        :changeValue="changeValue"
        :changeDrawerWidth="changeDrawerWidth"
        :changeAfloat="changeAfloat"
        v-domresize
        @domresize="resizePanel"
    >

        <!-- 因拖曳寬度bar現放置於divPanel下並且浮動定位, 左右側之拖曳區會超出divPanel, 故須使用overflow:hidden -->
        <div
            ref="divPanel"
            style="position:relative; width:100%; height:100%; overflow:hidden;"
            :style="useUnmeasuredStyle"
        >

            <!-- 因右側抽屜會無法被內容區裁切遮蔽, 故須使用overflow:hidden -->
            <div style="width:100%; height:100%; display:flex; overflow:hidden;">

                <!-- 撐開區, 需使用min-width避免被壓縮 -->
                <div
                    class="ts"
                    :style="`${useNoTransStyle} width:${virtualZoneWidth}px; min-width:${virtualZoneWidth}px;`"
                    v-if="isAtLeft"
                ></div>

                <!-- 因內容區具有無法崩塌元素, 故也須使用overflow:hidden進行裁切 -->
                <div :style="`width:100%; height:100%; overflow:hidden;`">

                    <slot
                        name="content"
                        :width="panelWidth-virtualZoneWidth"
                        :height="panelHeight"
                    ></slot>

                </div>

                <!-- 撐開區, 需使用min-width避免被壓縮 -->
                <div
                    class="ts"
                    :style="`${useNoTransStyle} width:${virtualZoneWidth}px; min-width:${virtualZoneWidth}px;`"
                    v-if="!isAtLeft"
                ></div>

            </div>

            <!-- overlay半透明灰色層 -->
            <div
                class="ts"
                :style="`${useNoTransOverlayStyle} position:${useAniPosition}; ${useDrawerDetectLoction} top:0px; bottom:0px; z-index:${useDrawerZIndex+1}; width:${useDrawerDetectWidth}; height:100%; opacity:${useAniOpacity}; background:${useAniColor}; ${useLayerPointerStyle}`"
                v-if="showAni1Basic"
            >
            </div>

            <!-- overlay關閉事件監聽層, 與隱藏內層之向外陰影 -->
            <!-- 於捕獲階段記錄按下之處(抽屜內之子元件攔截pointerdown傳遞時仍記得到), 供click判斷是否起於抽屜內 -->
            <div
                :style="`position:${useAniPosition}; ${useDrawerDetectLoction} top:0px; bottom:0px; z-index:${useDrawerZIndex+2}; width:${useDrawerDetectWidth}; height:100%; ${useLayerPointerStyle}`"
                @pointerdown.capture="ckDown"
                @click="(ev)=>{ckToggle(ev,false)}"
                v-show="showAni2Detect"
            >

                <!-- drawer平移層 -->
                <div
                    :style="`width:100%; height:100%; display:flex; justify-content:${ isAtLeft ? 'start' : 'end' };`"
                >

                    <div
                        ref="divDrawer"
                        :class="`ts ${useDrawerClassShadow}`"
                        :style="`${useNoTransStyle} width:${useDrawerWidthTrans}px; height:100%; transform:translateX(${useDrawerTranslateX}%); ${useDrawerPointerStyle}`"
                        v-domstable
                        @domstable="getStableDrawer"
                    >

                        <div
                            class="ts"
                            :style="`${useNoTransStyle} position:relative; width:${useDrawerWidthTrans}px; height:100%; display:flex;`"
                        >

                            <div :style="`padding-left:${useDrawerBarSize/2}px;`" v-if="dragDrawerWidth && !isAtLeft"></div>

                            <div
                                class="ts"
                                :style="`${useNoTransStyle} width:${useEffDrawerWidthTrans}px;`"
                            >

                                <slot
                                    name="drawer"
                                    :width="useEffDrawerWidthTrans"
                                    :height="panelHeight"
                                ></slot>

                            </div>

                            <div :style="`padding-left:${useDrawerBarSize/2}px;`" v-if="dragDrawerWidth && isAtLeft"></div>

                            <!-- 拖曳寬度bar, 須放置於drawer內, 才能避免drawer內有position顯示之dom(例如tooltip)被拖曳寬度bar遮蔽 -->
                            <!-- 延遲至抽屜出現後才通過opacity=1顯示, 否則於浮動模式時會在外側陰影層馬上看到拖曳寬度bar, 使用者體驗不佳 -->
                            <!-- 寬度內要含border, 故須box-sizing:border-box -->
                            <div
                                ref="divBar"
                                :style="`position:${useAniPosition}; top:0px; ${isAtLeft?'left':'right'}:${useDrawerWidthTrans-useDrawerBarWidth/2}px; width:${useDrawerBarWidth}px; height:100%; border-left:${useBarBorderSize}px solid ${useDrawerBarBorderColor}; border-right:${useBarBorderSize}px solid ${useDrawerBarBorderColor}; box-sizing:border-box; opacity:${showAni5DragDrawerBar?1:0}; cursor:col-resize; user-select:none; touch-action:none;`"
                                v-show="valueTrans && dragDrawerWidth"
                            >
                                <div :style="`width:${useDrawerBarSize}px; height:100%; background:${useDrawerBarColor};`"></div>
                            </div>

                        </div>

                    </div>

                </div>

            </div>

        </div>

    </div>
</template>

<script>
import get from 'lodash-es/get.js'
import isNumber from 'lodash-es/isNumber.js'
import genID from 'wsemi/src/genID.mjs'
import isfun from 'wsemi/src/isfun.mjs'
import domIsClientXYIn from 'wsemi/src/domIsClientXYIn.mjs'
import domGetWindowSize from 'wsemi/src/domGetWindowSize.mjs'
import domDragBarAndScroll from 'wsemi/src/domDragBarAndScroll.mjs'
import waitFun from 'wsemi/src/waitFun.mjs'
import pmTimeout from 'wsemi/src/pmTimeout.mjs'
import domResize from '../js/domResize.mjs'
import domStable from '../js/domStable.mjs'
import endMountTrans from '../js/endMountTrans.mjs'
import convertColor from '../js/convertColor.mjs'
import numOr from '../js/numOr.mjs'


/**
 * @vue-prop {Boolean} [value=false] 輸入是否顯示布林值，掛載時即為true者直接以已開啟顯示而無滑入與淡入過場，其後改變時才有過場，預設false
 * @vue-prop {String} [mode='from-left'] 輸入抽屜顯示位置字串，可使用'from-left'與'from-right'，預設'from-left'
 * @vue-prop {Number} [drawerWidth=200] 輸入抽屜寬度數字，單位為px，預設200
 * @vue-prop {Number} [drawerWidthMin=null] 輸入使用拖曳抽屜寬度分隔條(dragDrawerWidth=true)時，拖曳抽屜寬度分隔條最小值數字，預設null
 * @vue-prop {Number} [drawerWidthMax=null] 輸入使用拖曳抽屜寬度分隔條(dragDrawerWidth=true)時，拖曳抽屜寬度分隔條最大值數字，預設null
 * @vue-prop {Boolean} [afloat=false] 輸入是否為浮動顯示布林值，設為true時浮在內容區上故不壓縮內容區寬度，搭配autoSwitchToFloat或autoSwitchToFix時會由組件改寫，建議使用.sync綁定，預設false
 * @vue-prop {Boolean} [afloatByFix=false] 輸入浮動顯示時是否使用fixed布林值，若為true使用'fixed'反之使用'absolute'，預設false
 * @vue-prop {Number} [overlayOpacity=0.45] 輸入浮動顯示時抽屜外側陰影層之透明度數字，非有效數字視同未給，數字字串轉為數字，預設0.45
 * @vue-prop {String} [overlayColor='grey darken-2'] 輸入浮動顯示時抽屜外側陰影層背景顏色字串，預設'grey darken-2'
 * @vue-prop {Number} [drawerZIndex=1000] 輸入浮動顯示時抽屜使用z-index數字，預設1000
 * @vue-prop {Boolean} [dragDrawerWidth=false] 輸入是否使用拖曳抽屜寬度分隔條布林值，預設false
 * @vue-prop {String} [drawerBarColor='#ddd'] 輸入分隔條顏色字串，預設'#ddd'
 * @vue-prop {Number} [drawerBarSize=2] 輸入分隔條尺寸數字，為分隔條寬度，單位為px，預設2
 * @vue-prop {String} [drawerBarBorderColor='transparent'] 輸入分隔條框線顏色字串，預設'transparent'
 * @vue-prop {Number} [drawerBarBorderSize=3] 輸入分隔條框線寬度數字，單位為px，預設3，通常配合barBorderColor='transparent'使可拖曳區加大又不遮蔽可視區
 * @vue-prop {Boolean} [autoSwitchToHide=false] 輸入是否自動切換至隱藏布林值，當抽屜顯示時，於初次量得有效寬度(組件可見且寬高皆大於0；afloatByFix為true時為視窗可視寬度，不論組件是否可見)即小於switchWidth、或變窄至小於switchWidth時隱藏，並發出input為false，由隱藏(例如display:none)恢復顯示者與前次可見時之寬度比較，每次開啟時不判定，故使用者其後於窄寬自行開啟者不再隱藏，直到再次變窄，預設false
 * @vue-prop {Boolean} [autoSwitchToShow=false] 輸入是否自動切換至顯示布林值，當抽屜隱藏時，於初次量得有效寬度(組件可見且寬高皆大於0；afloatByFix為true時為視窗可視寬度，不論組件是否可見)即大於等於switchWidth、或變寬至大於等於switchWidth時顯示，並發出input為true，由隱藏(例如display:none)恢復顯示者與前次可見時之寬度比較，單獨使用時不分由誰關閉皆會顯示，與autoSwitchToHide同開時只恢復由autoSwitchToHide隱藏者，使用者或呼叫端關閉者(含掛載時value為false)維持關閉，預設false
 * @vue-prop {Boolean} [autoSwitchToFloat=false] 輸入是否自動切換至浮動布林值，當抽屜顯示且為佔版時，於初次量得有效寬度(組件可見且寬高皆大於0；afloatByFix為true時為視窗可視寬度，不論組件是否可見)即小於switchWidth、或變窄至小於switchWidth、或每次開啟而寬度小於switchWidth時浮動，並發出update:afloat為true，由隱藏(例如display:none)恢復顯示者與前次可見時之寬度比較，與autoSwitchToHide同開而於同一次判定被隱藏者不浮動，待下次開啟時判定，每次開啟時亦判定，故窄寬下以afloat=false改回佔版者，關閉再開啟時會再改為浮動，要維持佔版者不開啟本選項，須搭配autoSwitchToFix才會於變寬後自動回復佔版，預設false
 * @vue-prop {Boolean} [autoSwitchToFix=false] 輸入是否自動切換至佔版布林值，當抽屜為浮動時，於變寬至大於等於switchWidth、或每次開啟而寬度大於等於switchWidth時佔版，由隱藏(例如display:none)恢復顯示者與前次可見時之寬度比較，為autoSwitchToFloat之回程故須搭配其使用，僅回復由autoSwitchToFloat造成之浮動而不覆寫呼叫端以afloat明確指定之浮動，與Float不同之處為變寬時不論抽屜顯示與否皆會判斷，每次開啟時亦判定，切換時發出update:afloat為false故建議afloat使用.sync綁定，另此處之Fix代表佔版(非浮動)，與afloatByFix之fixed定位無關，預設false
 * @vue-prop {Number} [switchWidth=340] 輸入當自動切換顯示、隱藏、浮動、佔版時判斷組件寬度過小之門檻寬度數字，小於此值為窄而隱藏或浮動，大於等於此值為寬而顯示或佔版，判定時點為初次量得有效寬度、變窄或變寬、每次開啟(各選項適用之時點見各選項)，由隱藏(例如display:none)恢復顯示者與前次可見時之寬度比較，執行中改變本值時不立即判定而於下一個判定時點採用新值，當afloatByFix為true時比較的是視窗可視寬度，非有效數字視同未給，數字字串轉為數字，單位為px，預設340
 */
export default {
    directives: {
        domresize: domResize(),
        domstable: domStable(),
    },
    props: {
        value: {
            type: Boolean,
            default: false,
        },
        mode: {
            type: String,
            default: 'from-left', //from-left, from-right
        },
        drawerWidth: {
            type: Number,
            default: 200,
        },
        drawerWidthMin: {
            type: Number,
            default: null,
        },
        drawerWidthMax: {
            type: Number,
            default: null,
        },
        afloat: {
            type: Boolean,
            default: false,
        },
        afloatByFix: {
            type: Boolean,
            default: false,
        },
        overlayOpacity: {
            type: Number,
            default: 0.45,
        },
        overlayColor: {
            type: String,
            default: 'grey darken-2',
        },
        drawerZIndex: {
            type: Number,
            default: 1000,
        },
        dragDrawerWidth: {
            type: Boolean,
            default: false,
        },
        drawerBarColor: {
            type: String,
            default: '#ddd',
        },
        drawerBarSize: {
            type: Number,
            default: 2,
        },
        drawerBarBorderColor: {
            type: String,
            default: 'transparent',
        },
        drawerBarBorderSize: {
            type: Number,
            default: 3,
        },
        autoSwitchToHide: {
            type: Boolean,
            default: false,
        },
        autoSwitchToShow: {
            type: Boolean,
            default: false,
        },
        autoSwitchToFloat: {
            type: Boolean,
            default: false,
        },
        autoSwitchToFix: {
            type: Boolean,
            default: false,
        },
        switchWidth: {
            type: Number,
            default: 340,
        },
    },
    data: function() {

        //opened, 掛載時即開啟者初始渲染即為已開啟(無過場, 同WListExpandItem), 否則撐開區第1幀已到位而抽屜本體才滑入, 兩者不同步
        let opened = !!this.value

        return {

            panelWidth: 0,
            panelHeight: 0,
            tagPanelEffWidth: '', //使useDrawerWidthTrans重算之標記, 其上限取自計算當下之版面寬度, 該寬度其後改變而無尺寸事件者由recheckWidth更新

            das: null,

            state: opened ? 'opened' : 'hidden', //hidden, hiding, opened, opening

            valueTrans: this.value,

            dragging: false,
            downInDrawer: false,

            drawerWidthTrans: 200,
            afloatTrans: false,

            widthReady: false, //是否已量得過有效寬度(即已做過初次判定)
            noTrans: true, //是否不過場, 掛載階段(至endMounting為止)之版面改變皆立即到位

            drawerStable: true,
            drawerTransitionDone: false, //divDrawer自身transform過場是否已結束(transitionend或transitioncancel), 為落定state之主要訊號
            hdDrawerTransition: null, //divDrawer過場事件監聽之handler, 供移除

            timerAni1Basic: null,
            showAni1Basic: opened,
            effAni1Basic: opened,

            timerAni2Detect: null,
            showAni2Detect: opened,
            // effAni2Detect: false,

            timerAni3Shadow: null,
            showAni3Shadow: opened,
            // effAni3Shadow: false,

            timerAni4Translate: null,
            // showAni4Translate: false,
            effAni4Translate: opened,

            timerAni5DragDrawerBar: null,
            showAni5DragDrawerBar: opened,

            timerAni6State: null,
            tagStateNow: '',

        }
    },
    mounted: function() {
        //console.log('mounted')

        let vo = this

        //das
        let das = domDragBarAndScroll(vo.$refs.divPanel, vo.$refs.divBar, { useTouchDragForPanel: false })
        das.on('dragBar', vo.dragBar)
        das.on('pressBar', () => {
            // console.log('pressBar')
            vo.dragging = true
        })
        das.on('freeBar', () => {
            setTimeout(() => { //因拖曳寬度bar現在位於overlay關閉事件監聽層之內, 故會優先觸發點擊事件後才冒泡出去, 導致放掉拖曳時會觸發點擊關閉事件, 故改採通過delay脫勾與上鎖機制避免關閉
                // console.log('freeBar')
                vo.dragging = false
            }, 1)
        })

        //save
        vo.das = das

        //endMountingNoSize
        vo.endMountingNoSize()

        //抽屜寬以組件寬為限, 初始渲染時$el尚未存在而未限制, 於第一次繪製前重算; 高為0者亦須重算(其後給高時先繪製而尺寸事件後到), 寬為0者(隱藏)留待尺寸事件
        let w = vo.getPanelEffWidth()
        if (w > 0 && w < vo.useDrawerWidthTrans) {
            vo.tagPanelEffWidth = genID()
        }

        //初次判定, v-domresize之事件經setTimeout發出而晚於第一次繪製, 故於此先量一次使第一幀即為判定後之版面; 用$nextTick待父層之mounted完成; 量不到者(高為0或隱藏)由resizePanel於量得時判定
        vo.$nextTick(vo.switchByWidth)

    },
    beforeDestroy: function() {
        //console.log('beforeDestroy')

        let vo = this

        //clear
        if (vo.das) {
            vo.das.clear()
        }

        //unwatch
        vo.unwatchDrawerTransition()
        vo.unwatchRecheckWidth()

    },
    watch: {

        afloatByFix: function() {
            // console.log('watch afloatByFix')

            let vo = this

            //endMountingNoSize, 掛載後才改為true者同mounted
            vo.endMountingNoSize()

        },

    },
    computed: {

        useBarSize: function() {
            return numOr(this.drawerBarSize, 2)
        },

        useBarBorderSize: function() {
            return numOr(this.drawerBarBorderSize, 3)
        },

        changeValue: function () {
            // console.log('computed changeValue')

            let vo = this

            //check
            if (vo.valueTrans !== vo.value) {

                //toggleValue
                vo.toggleValue(vo.value)

            }
            // console.log('vo.value', vo.value, 'vo.valueTrans', vo.valueTrans)

            //update
            vo.valueTrans = vo.value

            // //trigger
            // let value = vo.value
            // // console.log('computed changeValue')

            return ''
        },

        changeDrawerWidth: function() {
            let vo = this
            vo.drawerWidthTrans = numOr(vo.drawerWidth, 200)
            return ''
        },

        changeAfloat: function() {
            let vo = this

            //___afloatFromAuto___, 記錄當前浮動是否由autoSwitchToFloat所造成, 供autoSwitchToFix判斷可否自動恢復佔版
            //刻意不宣告於data使其為非響應式, 否則本computed讀取後會成為依賴, 於autoSwitchToFloat寫入時被標髒而重算, 使afloatTrans被prop值覆寫
            //afloat由外部改變(非自動浮動後經.sync之回寫)時視為呼叫端明確指定, 清除標記後autoSwitchToFix便不覆寫該指定
            if (!(vo.___afloatFromAuto___ === true && vo.afloat === true)) {
                vo.___afloatFromAuto___ = false
            }

            vo.afloatTrans = vo.afloat
            return ''
        },

        useDrawerWidthTrans: function() {
            let vo = this

            //監聽drawerWidthTrans, panelWidth與tagPanelEffWidth有變化則重算

            //trigger
            vo.___drawerWidthTrans___ = vo.drawerWidthTrans
            vo.___panelWidth___ = vo.panelWidth
            vo.___tagPanelEffWidth___ = vo.tagPanelEffWidth

            //getPanelEffWidth, 記錄計算當下所量得者(非響應式), 供recheckWidth比對
            let dwMax = vo.getPanelEffWidth()
            vo.___panelEffWidth___ = dwMax
            // console.log('getPanelEffWidth dwMax', dwMax)

            //check
            let r = null
            if (isNumber(dwMax)) {
                r = Math.min(vo.drawerWidthTrans, dwMax)
            }
            else {
                r = vo.drawerWidthTrans
            }
            // console.log('useDrawerWidthTrans', r)

            return r
        },

        useEffDrawerWidthTrans: function() {
            let vo = this
            let r = Math.max(vo.useDrawerWidthTrans - vo.useDrawerBarSize / 2, 0)
            // console.log('useEffDrawerWidthTrans', r)
            return r
        },

        virtualZoneWidth: function() {
            if (!this.valueTrans) {
                return 0
            }
            if (this.afloatTrans) {
                return 0
            }
            return this.useDrawerWidthTrans
        },

        isAtLeft: function() {
            return this.mode !== 'from-right'
        },

        useDrawerZIndex: function() {
            let i = numOr(this.drawerZIndex, 1000)
            if (this.afloatTrans) {
                i += 1
            }
            if (this.afloatByFix) {
                i += 500 //drawer, dialog, tooltip分配z-index值差為1000, 故內部分配給500
            }
            return i
        },

        useAniColor: function() {
            if (!this.afloatTrans) {
                return 'transparent'
            }
            return convertColor(this.overlayColor)
        },

        useAniPosition: function() {
            return this.afloatByFix ? 'fixed' : 'absolute'
        },

        useLayerPointerStyle: function() {
            //關閉過場中(hiding)半透明層與偵測層不攔截滑鼠, 浮動時淡出期間即可操作下方內容, 非浮動時(半透明層全透明)展開中之內容區同; 其餘狀態不設(沿用繼承值)
            return this.state === 'hiding' ? 'pointer-events:none;' : ''
        },

        useDrawerPointerStyle: function() {
            //抽屜本體位於偵測層內, 偵測層不攔截時須自行設回, 滑出中之抽屜才仍可點
            return this.useLayerPointerStyle ? 'pointer-events:auto;' : ''
        },

        useAniOpacity: function() {
            if (!this.afloatTrans) {
                return 0
            }
            return this.effAni1Basic ? numOr(this.overlayOpacity, 0.45) : 0
        },

        useDrawerTranslateX: function() {
            if (this.effAni4Translate) {
                return 0
            }
            let s0 = this.isAtLeft ? -100 : 100
            return s0
        },

        useDrawerDetectLoction: function() {
            if (this.isAtLeft) {
                return 'left:0px;'
            }
            return 'right:0px;'
        },

        useDrawerDetectWidth: function() {
            if (this.afloatTrans) {
                return '100%'
            }
            return `${this.useDrawerWidthTrans}px`
        },

        useDrawerClassShadow: function() {
            return this.afloatTrans && this.showAni3Shadow ? 'bs' : ''
        },

        useDrawerBarWidth: function() {
            let vo = this
            return vo.useBarSize + vo.useBarBorderSize * 2
        },

        useDrawerBarSize: function() {
            let vo = this
            return vo.dragDrawerWidth ? vo.useBarSize : 0
        },

        useDrawerBarColor: function() {
            return convertColor(this.drawerBarColor)
        },

        useDrawerBarBorderColor: function() {
            return convertColor(this.drawerBarBorderColor)
        },

        useNoTransStyle: function() {
            let vo = this
            //拖曳寬度bar時關閉寬度transition, 避免bar位置瞬間更新而抽屜邊緣慢動畫追趕造成的視覺錯位; 掛載階段之版面改變(noTrans, 見endMounting)亦不過場
            return vo.dragging || vo.noTrans ? 'transition:none;' : ''
        },

        useNoTransOverlayStyle: function() {
            let vo = this
            //掛載階段之開啟與收合, 半透明層立即到位
            return vo.noTrans ? 'transition:none;' : ''
        },

        useUnmeasuredStyle: function() {
            let vo = this
            //先以高0或隱藏掛載者, 第一次尺寸事件晚於其第一個可見幀, 初次判定前先不顯示, 避免閃過判定前之版面
            //afloatByFix為true者於掛載時即依視窗寬判定, 且根元素高可為0(只作浮層)而永無尺寸事件, 故不得遮; 不用visibility:hidden, 否則呼叫端於mounted對內容聚焦會失敗
            //三選項皆未開啟者不讀widthReady, 不因其改變而重繪
            let b = vo.autoSwitchToHide === true || vo.autoSwitchToShow === true || vo.autoSwitchToFloat === true
            return b && !vo.afloatByFix && !vo.widthReady ? 'opacity:0;' : ''
        },

    },
    methods: {

        resizePanel: function(msg) {
            // console.log('methods resizePanel', msg)

            let vo = this
            if (!vo.afloatByFix) {
                //抽屜浮動於組件panel

                //update
                vo.panelWidth = msg.snew.offsetWidth
                vo.panelHeight = msg.snew.offsetHeight

            }
            else {
                //抽屜浮動於body

                //domGetWindowSize
                let ws = domGetWindowSize()

                //update
                vo.panelWidth = ws.width
                vo.panelHeight = ws.height

            }
            // console.log('vo.panelWidth', vo.panelWidth)
            // console.log('vo.panelHeight', vo.panelHeight)

            //endMounting, 呼叫端常於第一次得知寬度時依其開關(如窄寬時收合), 仍屬掛載階段故不過場
            if (vo.getWidthNow() !== null) {
                vo.endMounting()
            }

            //switchByWidth
            vo.switchByWidth()

            //emit
            vo.$emit('resize', msg)

        },

        getWidthNow: function() {
            // console.log('methods getWidthNow')

            let vo = this

            //目前寬度: 組件寬須組件可見(寬高皆大於0)才有效; afloatByFix為true時為視窗可視寬, 與組件是否可見無關; 無效時為null
            if (!vo.afloatByFix && !(get(vo, '$el.offsetHeight', 0) > 0)) {
                return null
            }
            let w = vo.getPanelEffWidth()
            return w > 0 ? w : null
        },

        saveWidthPre: function(w) {
            // console.log('methods saveWidthPre', w)

            let vo = this

            //___widthPre___, 前次寬度: 上一次有效之目前寬度與其量測對象, undefined為從未量得; 刻意不宣告於data使其為非響應式, 與___afloatFromAuto___同
            vo.___widthPre___ = { w, byWindow: vo.afloatByFix === true }

            //與最近一次尺寸事件所報者不同, 為事件待送期間寬度又變: 若於下一幀繪製前改回所報之寬度, 偵測器視為未變而不再發事件, 故須自行再量
            if (w !== vo.panelWidth) {
                vo.recheckWidth()
            }

        },

        recheckWidth: function() {
            // console.log('methods recheckWidth')

            let vo = this

            //___tagRecheckWidth___, 重複排定者只有最後一次有效(非響應式, 與___tagToggleNow___同)
            let tag = genID()
            vo.___tagRecheckWidth___ = tag

            //look, 組件之寬度與是否有高度, 寬或高為0者皆視為不可見
            let look = () => {
                let w = get(vo, '$el.offsetWidth', 0)
                return get(vo, '$el.offsetHeight', 0) > 0 ? w : 0
            }

            //seen, 該幀尺寸偵測器所見者: 偵測器以ResizeObserver量測, 故於同一時點以同法記錄; 不支援者不記錄
            let seen = null
            vo.unwatchRecheckWidth()
            if (typeof ResizeObserver === 'function' && vo.$el) {
                vo.___roRecheckWidth___ = new ResizeObserver(() => {
                    seen = look()
                })
                vo.___roRecheckWidth___.observe(vo.$el)
            }

            //下一幀繪製後(requestAnimationFrame之後之巨任務)再量, 此時偵測器已比較過該幀之寬度
            let raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (f) => setTimeout(f, 16)
            raf(() => {
                setTimeout(() => {
                    if (vo._isDestroyed || vo.___tagRecheckWidth___ !== tag) {
                        return
                    }
                    vo.unwatchRecheckWidth()

                    //計算抽屜寬時所量得者與目前寬度不同, 須重算, 否則抽屜寬停在依暫時寬度所得之值
                    let w = vo.getWidthNow()
                    if (w !== null && w !== vo.___panelEffWidth___) {
                        vo.tagPanelEffWidth = genID()
                    }

                    //endMounting, 第一次尺寸事件(panelWidth大於0即已收到)送達當下寬或高暫為0者, 復原後偵測器不再發事件, 故於此結束
                    if (w !== null && vo.panelWidth > 0) {
                        vo.endMounting()
                    }

                    //與前次寬度不同才重新判定
                    if (w !== null && w !== get(vo, '___widthPre___.w', null)) {
                        vo.switchByWidth()

                        //check, 監聽者可能於switchByWidth所發之事件內銷毀本元件, 已銷毀者不得再掛上觀察器
                        if (vo._isDestroyed) {
                            return
                        }

                    }

                    //與該幀偵測器所見者不同, 為繪製後又變: 若於下一幀前改回, 偵測器不再發事件, 故再排定一次; 相同即停止, 不逐幀重複
                    if (seen !== null && look() !== seen) {
                        vo.recheckWidth()
                    }

                }, 0)
            })

        },

        unwatchRecheckWidth: function() {
            // console.log('methods unwatchRecheckWidth')

            let vo = this

            //___roRecheckWidth___, 再量期間之尺寸觀察(非響應式, 與___tagRecheckWidth___同)
            if (vo.___roRecheckWidth___) {
                vo.___roRecheckWidth___.disconnect()
                vo.___roRecheckWidth___ = null
            }

        },

        switchByWidth: function() {
            // console.log('methods switchByWidth')

            let vo = this

            //w
            let w = vo.getWidthNow()
            if (w === null) {
                vo.recheckWidth() //高或寬可能只於事件送達當下暫為0, 於下一幀繪製前復原者偵測器不再發事件, 故亦須再量
                return
            }

            //pre, 變窄或變寬一律以前次寬度與目前寬度比較, 不取尺寸事件之smode: 由隱藏恢復顯示者其基準已歸0而恆為larger, afloatByFix而組件寬不變者恆為''
            let pre = vo.___widthPre___
            vo.saveWidthPre(w)
            vo.widthReady = true

            //check, 量測對象(組件或視窗)已改變者基準不同而不可相比, 只更新前次寬度
            if (pre && pre.byWindow !== vo.___widthPre___.byWindow) {
                return
            }

            //toNarrow, toWide, 初次量得者窄視同變窄, 寬視同變寬
            let isNarrow = vo.isNarrow(w)
            let toNarrow = isNarrow && (!pre || w < pre.w)
            let toWide = !isNarrow && (!pre || w > pre.w)

            //___hideFromAuto___, 記錄當前隱藏是否由autoSwitchToHide所造成(非響應式, 與___afloatFromAuto___同), 供兩者同開時autoSwitchToShow判斷可否恢復; 抽屜一經開啟即由toggleValue清除
            let bHide = toNarrow && vo.autoSwitchToHide === true && vo.valueTrans
            let bShow = toWide && vo.autoSwitchToShow === true && !vo.valueTrans && (vo.autoSwitchToHide !== true || vo.___hideFromAuto___ === true)
            let bFloat = toNarrow && !bHide && vo.valueTrans && vo.canSwitchToFloat() //同一次判定已隱藏者不再浮動, 待下次開啟時判定

            //autoSwitchToHide
            if (bHide) {

                //toggleValue
                vo.toggleValue(false)
                vo.___hideFromAuto___ = true

                //emit
                vo.$emit('input', false)

            }

            //autoSwitchToShow
            if (bShow) {

                //toggleValue
                vo.toggleValue(true)

                //emit
                vo.$emit('input', true)

            }

            //autoSwitchToFloat
            if (bFloat) {
                vo.switchToFloat()
            }

            //autoSwitchToFix, 不檢核valueTrans, 因toggleValue不寫入valueTrans(唯一寫入處為changeValue), autoSwitchToShow於同輪發出input後valueTrans可能仍為舊值, 檢核會使抽屜自動顯示時無法同時恢復佔版
            if (toWide && vo.canSwitchToFix()) {
                vo.switchToFix()
            }

        },

        switchByOpen: function() {
            // console.log('methods switchByOpen')

            let vo = this

            //w, 開啟當下之目前寬度, 並記為前次寬度(寬度改變與開啟同時發生者, 其後才到之尺寸事件不再視為變窄而隱藏剛開啟之抽屜); 組件不可見者依前次寬度, 從未量得者留待初次判定
            let w = vo.getWidthNow()
            if (w !== null) {
                vo.saveWidthPre(w)
            }
            else if (vo.___widthPre___) {
                w = vo.___widthPre___.w
            }
            else {
                return
            }

            //switch
            if (vo.isNarrow(w)) {
                if (vo.canSwitchToFloat()) {
                    vo.switchToFloat()
                }
            }
            else if (vo.canSwitchToFix()) {
                vo.switchToFix()
            }

        },

        isNarrow: function(w) {
            // console.log('methods isNarrow', w)
            return w < numOr(this.switchWidth, 340)
        },

        canSwitchToFloat: function() {
            // console.log('methods canSwitchToFloat')
            return this.autoSwitchToFloat === true && !this.afloatTrans
        },

        canSwitchToFix: function() {
            // console.log('methods canSwitchToFix')
            //僅回復由autoSwitchToFloat造成之浮動, 呼叫端以afloat明確指定之浮動不覆寫
            return this.autoSwitchToFix === true && this.afloatTrans && this.___afloatFromAuto___ === true
        },

        switchToFloat: function() {
            // console.log('methods switchToFloat')

            let vo = this

            //save afloatTrans, 並標記此浮動為自動切換所造成, 供autoSwitchToFix回復
            vo.___afloatFromAuto___ = true
            vo.afloatTrans = true

            //emit
            vo.$emit('update:afloat', true)

        },

        switchToFix: function() {
            // console.log('methods switchToFix')

            let vo = this

            //save afloatTrans
            vo.___afloatFromAuto___ = false
            vo.afloatTrans = false

            //emit
            vo.$emit('update:afloat', false)

        },

        endMounting: function() {
            // console.log('methods endMounting')

            let vo = this

            //掛載階段: 自掛載起至第一次有效之尺寸事件(不會有尺寸事件者見endMountingNoSize), 其間之開啟與收合不分由呼叫端或組件皆立即到位, 其後才有過場; 只結束一次
            //toggleValue於await之後才改狀態, 且呼叫端回寫value後才改撐開區寬, 皆於微任務內完成, 故endMountTrans之第1次requestAnimationFrame時已套用
            endMountTrans(vo)

        },

        endMountingNoSize: function() {
            // console.log('methods endMountingNoSize')

            let vo = this

            //afloatByFix為true者根元素之寬或高可為0(只作浮層)而抽屜仍可見, 此時不會有尺寸事件, 故於此結束掛載階段; 量得到者同其餘抽屜, 由resizePanel於第一次尺寸事件結束
            let hasSize = get(vo, '$el.offsetWidth') > 0 && get(vo, '$el.offsetHeight') > 0
            if (vo.afloatByFix && !hasSize) {
                vo.endMounting()
            }

        },

        ckDown: function(ev) {
            // console.log('methods ckDown', ev)

            let vo = this

            //按下之處是否於抽屜內, 判定同ckToggle(先contains, 再以座標)
            let b = false
            try {
                b = vo.$refs.divDrawer.contains(ev.target) || domIsClientXYIn(ev.clientX, ev.clientY, vo.$refs.divDrawer)
            }
            catch (err) {}
            vo.downInDrawer = b

        },

        ckToggle: function(ev, value) {
            // console.log('methods ckToggle', ev, value)

            let vo = this

            //check, 固定時(非浮動)禁止關閉
            if (!vo.afloatTrans) {
                return
            }

            //check, 上鎖時禁止觸發
            if (vo.dragging) {
                return
            }

            //check, 按下起於抽屜內者不視為點外側(如拖曳選字而於遮罩上放開, 此時click之目標為偵測層); 每次按下之記錄只用於其後之一次click
            let downIn = vo.downInDrawer
            vo.downInDrawer = false
            if (downIn) {
                return
            }

            //check, 已要求關閉(含關閉過場中與已關閉)者不再重複關閉與發出input(如程式對偵測層派發之click); 以toggleValue同步記下之要求值判定, 因state須待其await之後才成為hiding
            if (vo.___valueToggleNow___ === false) {
                return
            }

            //偵測點擊為抽屜區之外
            let b = false
            try {
                b = !vo.$refs.divDrawer.contains(ev.target)
                // if (b) {
                //     console.log('偵測點擊為抽屜區之外 domContains')
                // }
            }
            catch (err) {}
            // console.log('vo.$refs.divDrawer', vo.$refs.divDrawer)
            // console.log('ev.target', ev.target)
            // console.log(vo.$refs.divDrawer.contains(ev.target))

            //若為點擊為抽屜區之外, 可能是按鈕表層虛擬層、ripple層或下拉選單彈窗內容區, 此可能用position定位而導致用contains檢測會為false, 故改用事件座標再檢測一次
            if (b) {
                try {
                    b = !domIsClientXYIn(ev.clientX, ev.clientY, vo.$refs.divDrawer)
                    // console.log(`domIsClientXYIn(ev.clientX, ev.clientY, vo.$refs.divPanel)`,domIsClientXYIn(ev.clientX, ev.clientY, vo.$refs.divPanel))
                    // if (b) {
                    //     console.log('偵測點擊為抽屜區之外: domIsClientXYIn')
                    // }
                }
                catch (err) {}
            }

            //check
            if (b) {

                //toggleValue
                vo.toggleValue(value)

                //emit
                vo.$emit('input', value)

            }

        },

        toggleValue: async function (value) {
            // console.log('methods toggleValue', value)

            let vo = this

            //此次切換之代號, 於await之前取得並記於實例(刻意不宣告於data使其為非響應式, 與___afloatFromAuto___同), 供await之後比對; await期間較晚之切換已先完成者, 較早之切換後到不得覆寫
            let tagToggle = genID()
            vo.___tagToggleNow___ = tagToggle

            //此次要求之開關值, 同樣於await之前記下(非響應式), 供ckToggle判定是否已在關閉中
            vo.___valueToggleNow___ = value

            //抽屜一經開啟(不論由誰), 由autoSwitchToHide隱藏之記錄即清除, 其後由使用者關閉者視為使用者關閉
            if (value) {
                vo.___hideFromAuto___ = false
            }

            //wait $el
            await waitFun(() => {
                return vo.$el !== undefined
            }, { attemptNum: 800, timeInterval: 250 })

            //check, 已被較晚之切換取代則放棄(以最後一次為準), 不設任何旗標、不清計時器、不改state
            if (vo.___tagToggleNow___ !== tagToggle) {
                return
            }

            //開啟時依目前寬度判定浮動或佔版
            if (value) {

                //從未量得者, 先依寬度判定; 因此隱藏者已另行切換, 本次放棄
                if (!vo.___widthPre___) {
                    vo.switchByWidth()
                    if (vo.___tagToggleNow___ !== tagToggle) {
                        return
                    }
                }

                //switchByOpen
                vo.switchByOpen()

            }

            //clearTimeout
            clearTimeout(vo.timerAni1Basic)
            clearTimeout(vo.timerAni2Detect)
            clearTimeout(vo.timerAni3Shadow)
            clearTimeout(vo.timerAni4Translate)
            clearTimeout(vo.timerAni5DragDrawerBar)
            clearTimeout(vo.timerAni6State)

            //切換即標記為未穩定, 待divDrawer(及子樹)動畫真正結束(directive偵測)後才翻true; 避免waitFun讀到殘留true而過早落定
            vo.drawerStable = false

            //監聽divDrawer自身transform過場之結束, 作為落定state之主要訊號; directive為邊緣觸發, 高負載下可能整段位移皆未取樣到而不再回呼, 若只依賴它會卡在opening/hiding, 詳settleState
            vo.watchDrawerTransition()

            //endMountingNoSize, 掛載時量得到而於第一次尺寸偵測之前變為量不到者亦不會有尺寸事件, 於此再判定, 本次仍立即到位而其後照常過場
            vo.endMountingNoSize()

            //掛載階段之隱藏為立即到位, 不會有過場事件, 視為過場已結束, 否則落定state須等至逾時; 投影會超出抽屜範圍而露於組件邊緣, 亦立即隱藏
            let isNoTrans = vo.noTrans
            if (isNoTrans && !value) {
                vo.drawerTransitionDone = true
                vo.showAni3Shadow = false
            }

            //此次切換的tag(genID唯一值), 供下方延遲落定的waitFun回呼比對, 避免快速切換時舊的waitFun誤落定
            let tagStateNew = genID()
            vo.tagStateNow = tagStateNew

            //清除按下之記錄, 上一次開啟期間留下而未被click取用者(如按右鍵, 或於關閉過場中按於抽屜內)不帶入本次
            if (value) {
                vo.downInDrawer = false
            }

            //掛載階段之開啟, 與掛載時即開啟者同: 不過場, 直接為已開啟
            if (isNoTrans && value) {
                vo.unwatchDrawerTransition()
                vo.showAni1Basic = true
                vo.effAni1Basic = true
                vo.showAni2Detect = true
                vo.showAni3Shadow = true
                vo.effAni4Translate = true
                vo.showAni5DragDrawerBar = true
                vo.state = 'opened'
                return
            }

            let sec

            //check
            if (value) {
                //顯示

                // vo.fsmShowAni.showAni()
                // vo.fsmShowStateAni.showAni()
                sec = 20

                //state
                vo.state = 'opening'

                // showAni1Basic: false,
                // effAni1Basic: false,
                vo.showAni1Basic = true
                vo.timerAni1Basic = setTimeout(() => {
                    vo.effAni1Basic = true
                }, sec)

                // showAni2Detect: false,
                // effAni2Detect: false,
                vo.showAni2Detect = true

                // showAni3Shadow: false,
                // effAni3Shadow: false,
                vo.showAni3Shadow = true

                // showAni4Translate: false,
                // effAni4Translate: false,
                // vo.showAni4Translate = true
                vo.timerAni4Translate = setTimeout(() => {
                    vo.effAni4Translate = true
                }, sec)

                // showAni5DragDrawerBar: false,
                // vo.showAni5DragDrawerBar = true
                vo.timerAni5DragDrawerBar = setTimeout(() => {
                    vo.showAni5DragDrawerBar = true
                }, 300)

                //待動畫時長後落定state, 詳settleState
                vo.timerAni6State = setTimeout(() => {
                    vo.settleState('opened', sec, tagStateNew)
                }, 300)

            }
            else {
                //隱藏

                // vo.fsmShowAni.hideAni()
                // vo.fsmShowStateAni.hideAni()
                sec = 300

                //state
                vo.state = 'hiding'

                // showAni1Basic: false,
                // effAni1Basic: false,
                vo.effAni1Basic = false
                vo.timerAni1Basic = setTimeout(() => {
                    vo.showAni1Basic = false
                }, sec)

                // showAni2Detect: false,
                // effAni2Detect: false,
                vo.timerAni2Detect = setTimeout(() => {
                    vo.showAni2Detect = false
                }, sec)

                // showAni3Shadow: false,
                // effAni3Shadow: false,
                vo.timerAni3Shadow = setTimeout(() => {
                    vo.showAni3Shadow = false
                }, sec / 2) //提前隱藏陰影

                // showAni4Translate: false,
                // effAni4Translate: false,
                vo.effAni4Translate = false
                // vo.timerAni4Translate = setTimeout(() => {
                //     vo.showAni4Translate = false
                // }, sec)

                // showAni5DragDrawerBar: false,
                vo.showAni5DragDrawerBar = false

                //待動畫時長後落定state, 詳settleState
                vo.timerAni6State = setTimeout(() => {
                    vo.settleState('hidden', sec, tagStateNew)
                }, 300)

            }

        },

        watchDrawerTransition: function() {
            // console.log('methods watchDrawerTransition')

            let vo = this

            //unwatch, 快速切換時先移除前次監聽
            vo.unwatchDrawerTransition()

            //el
            let el = get(vo, '$refs.divDrawer', null)
            if (!el) {
                return
            }

            //reset
            vo.drawerTransitionDone = false

            //fn, 過場事件會自子樹冒泡, 須限定為divDrawer自身之transform; 收合時divDrawer會因外層轉為display:none而取消過場, 故transitioncancel亦視為結束
            let fn = (ev) => {
                if (ev.target !== el || ev.propertyName !== 'transform') {
                    return
                }
                vo.drawerTransitionDone = true
            }
            el.addEventListener('transitionend', fn)
            el.addEventListener('transitioncancel', fn)

            //save
            vo.hdDrawerTransition = { el, fn }

        },

        unwatchDrawerTransition: function() {
            // console.log('methods unwatchDrawerTransition')

            let vo = this

            //check
            let hd = vo.hdDrawerTransition
            if (!hd) {
                return
            }

            //removeEventListener
            hd.el.removeEventListener('transitionend', hd.fn)
            hd.el.removeEventListener('transitioncancel', hd.fn)

            //clear
            vo.hdDrawerTransition = null

        },

        settleState: function(stateEnd, sec, tagStateNew) {
            // console.log('methods settleState', stateEnd, sec, tagStateNew)

            let vo = this

            //settle, 比對tag避免快速切換時舊的落定誤寫
            let settle = () => {
                if (vo.tagStateNow !== tagStateNew) {
                    return
                }
                vo.unwatchDrawerTransition()
                vo.state = stateEnd
            }

            //以位準判斷落定: divDrawer自身transform過場已結束(drawerTransitionDone), 或directive回報divDrawer及子樹已穩定(drawerStable), 任一成立即落定; 最長等sec+1000ms
            let timeInterval = 50
            let attemptNum = Math.ceil((sec + 1000) / timeInterval)
            waitFun(() => vo.drawerTransitionDone === true || vo.drawerStable === true, { attemptNum, timeInterval })
                .then(settle)
                .catch(async () => {

                    //兜底: 兩訊號皆未到達(如不位移或無過場時), 若divDrawer此時仍存在transform過場(含尚未開始之pending, 高負載下過場可能延後開始)則等其結束, 上限3000ms, 避免過場中即落定
                    let anims = []
                    try {
                        anims = vo.$refs.divDrawer.getAnimations().filter((a) => a.transitionProperty === 'transform')
                    }
                    catch (err) {}
                    if (anims.length > 0) {
                        await pmTimeout(Promise.allSettled(anims.map((a) => a.finished)), 3000)
                            .catch(() => {})
                    }

                    //settle
                    settle()

                })

        },

        getStableDrawer: function(b) {
            // console.log('methods getStableDrawer', b)

            let vo = this

            //更新drawerStable: divDrawer(及子樹)動畫是否已穩定, 由v-domstable(domStable directive)偵測後回呼; 為落定state之輔助訊號, 主要訊號為divDrawer自身之過場事件, 詳settleState
            vo.drawerStable = b

        },

        getPanelBounding: function() {
            // console.log('methods getPanelBounding')

            let vo = this

            //bd
            let bd = null
            if (!vo.afloatByFix) {
                //抽屜浮動於組件panel

                //getBoundingClientRect
                let func = get(vo, '$el.getBoundingClientRect')
                if (isfun(func)) {
                    // bd = func() //不能執行func, 會造成非法調用Illegal invocation
                    bd = vo.$el.getBoundingClientRect()
                    // console.log(vo.$el.getBoundingClientRect, isfun(vo.$el.getBoundingClientRect))
                }
                else {
                    // console.log('vo.$el.getBoundingClientRect is not a function')
                    bd = {
                        left: 0,
                        width: 0,
                    }
                }

            }
            else {
                //抽屜浮動於body

                //getWindowWidth
                let windowWidth = get(domGetWindowSize(), 'width')

                bd = {
                    left: 0,
                    width: windowWidth,
                }

            }

            return bd
        },

        getPanelEffWidth: function() {
            // console.log('methods getPanelEffWidth')

            let vo = this

            //effWidth
            let effWidth = null
            if (!vo.afloatByFix) {
                //抽屜浮動於組件panel

                //offsetWidth, 若於mounted之前呼叫因無$el, 故會回傳null
                effWidth = get(vo, '$el.offsetWidth', null)
                // console.log('vo.$el.offsetWidth', vo.$el.offsetWidth, 'effWidth', effWidth)

            }
            else {
                //抽屜浮動於body

                //getWindowWidth
                effWidth = get(domGetWindowSize(), 'width')

            }
            // console.log('effWidth', effWidth)

            return effWidth
        },

        dragBar: function({ clientX }) {
            // console.log('methods dragBar', clientX)

            let vo = this

            //check dragDrawerWidth
            if (!vo.dragDrawerWidth) {
                return
            }

            //check valueTrans
            if (!vo.valueTrans) {
                return
            }

            //bd
            let bd = vo.getPanelBounding()

            //x
            let x = clientX

            //dw
            let dw = null
            if (vo.isAtLeft) {
                //抽屜在左
                dw = x - bd.left
            }
            else {
                //抽屜在右
                dw = bd.width - (x - bd.left)
            }
            // console.log(bd, 'x', x, 'dw', dw)

            //dwMax
            let dwMax = numOr(vo.drawerWidthMax, vo.getPanelEffWidth())
            // console.log('dwMax', dwMax)

            //dwMin
            let dwMin = numOr(vo.drawerWidthMin, 0)

            //min, max
            if (isNumber(dwMax)) {
                dw = Math.min(dw, dwMax)
            }
            dw = Math.max(dw, dwMin)

            //update
            vo.drawerWidthTrans = dw
            // console.log('drawerWidthTrans', dw)

            //emit
            vo.$emit('update:drawerWidth', dw)

        },

    },
}
</script>

<style scoped>
.ts {
    transition:all 0.3s cubic-bezier(.25,.8,.5,1);
}
.bs {
    box-shadow:rgba(0, 0, 0, 0.3) 0px 8px 2px -8px, rgba(0, 0, 0, 0.3) 0px 16px 24px 2px, rgba(0, 0, 0, 0.3) 0px 6px 30px 5px;
}
</style>

