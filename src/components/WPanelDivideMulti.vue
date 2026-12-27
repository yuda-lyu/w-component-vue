<template>
    <div
        v-domresize
        @domresize="resizeRoot"
    >

        <!-- 外層包裝: 顯示工具列時為直向排列; 版面樣式不放根元素, 使父層之v-show不受本組件重繪影響 -->
        <div :style="useWrapStyle">

            <!-- 工具列: 左slot、佈局下拉選單、右slot; 寬度不足時換行, 面板區高度隨之縮短 -->
            <div
                :style="useToolbarStyle"
                v-if="showToolbar"
            >

                <div
                    :style="`display:flex; flex-wrap:wrap; align-items:center; gap:${toolbarSpace}px;`"
                    v-if="$scopedSlots['toolbar-left']"
                >
                    <slot
                        name="toolbar-left"
                        :rows="useLayout.rows"
                        :cols="useLayout.cols"
                        :setLayout="setLayout"
                    ></slot>
                </div>

                <!-- 下拉選單寬度: 以同格重疊之隱藏文字撐出最長選項之寬, 不隨目前選項改變 -->
                <div
                    :style="`display:inline-grid; flex:0 0 auto; ${useSelectWidth?`width:${useSelectWidth}px;`:''}`"
                    v-domresize="{event:'resize'}"
                    @domresize="resizeSelect"
                    v-if="showSelect"
                >
                    <template v-if="!useSelectWidth">
                        <div
                            :key="'size-'+k"
                            :style="useSelectSizeStyle"
                            aria-hidden="true"
                            v-for="(item, k) in useSelectSizeItems"
                        >{{item.text}}</div>
                    </template>
                    <WTextSelect
                        style="grid-area:1/1; min-width:0;"
                        v-bind="useSelectBind"
                        :items="useSelectItems"
                        :value="useSelectItem"
                        :keyText="'text'"
                        @input="(item)=>{setLayout(item.rows, item.cols)}"
                    >

                        <template v-slot:select>
                            <slot
                                name="select-text"
                                :rows="useLayout.rows"
                                :cols="useLayout.cols"
                                :text="useSelectItem.text"
                            >{{useSelectItem.text}}</slot>
                        </template>

                        <template v-slot:item="props">
                            <div :style="getSelectItemStyle(props.item)">
                                <slot
                                    name="select-item"
                                    :rows="props.item.rows"
                                    :cols="props.item.cols"
                                    :text="props.item.text"
                                    :active="isLayoutNow(props.item)"
                                >{{props.item.text}}</slot>
                            </div>
                        </template>

                    </WTextSelect>
                </div>

                <div
                    :style="`flex:1 1 0; min-width:min-content; display:flex; flex-wrap:wrap; align-items:center; gap:${toolbarSpace}px;`"
                    v-if="$scopedSlots['toolbar-right']"
                >
                    <slot
                        name="toolbar-right"
                        :rows="useLayout.rows"
                        :cols="useLayout.cols"
                        :setLayout="setLayout"
                    ></slot>
                </div>

            </div>

            <div :style="useZoneStyle">

                <!-- 量測層: 絕對定位占滿面板區之可視範圍(不含捲軸); 同步發出, 使各格與容器同一幀更新 -->
                <div
                    ref="divPanel"
                    style="position:absolute; left:0; top:0; width:100%; height:100%; visibility:hidden; pointer-events:none;"
                    v-domresize="{sync:true}"
                    @domresize="resizePanel"
                ></div>

                <div
                    ref="divArea"
                    :style="useAreaStyle"
                >

                    <!-- 各格: 以格序為key, 切換佈局或開關拖曳時仍存在之格不重建 -->
                    <div
                        :key="'pane-'+p.index"
                        :style="p.style"
                        v-for="p in usePanes"
                    >
                        <slot
                            :name="'pane-'+p.index"
                            :index="p.index"
                            :row="p.row"
                            :col="p.col"
                            :width="p.width"
                            :height="p.height"
                        >
                            <slot
                                name="pane"
                                :index="p.index"
                                :row="p.row"
                                :col="p.col"
                                :width="p.width"
                                :height="p.height"
                            ></slot>
                        </slot>
                    </div>

                    <!-- 分隔條: 滑鼠移入之變色由子組件自理, 不使各格之slot重算 -->
                    <DivideBars
                        ref="cmpBars"
                        :bars="useBars"
                        :barDrag="barDrag"
                        :draggable="draggable"
                        :allCols="dragRowMode==='all-cols'"
                        :color="useBarColor"
                        :colorHover="useBarColorHover"
                        :keyLayout="keyLayout"
                        v-if="useBars.length>0"
                    ></DivideBars>

                </div>

            </div>

        </div>

    </div>
</template>

<script>
import isEqual from 'lodash-es/isEqual.js'
import isArray from 'lodash-es/isArray.js'
import isUndefined from 'lodash-es/isUndefined.js'
import omitBy from 'lodash-es/omitBy.js'
import isestr from 'wsemi/src/isestr.mjs'
import iseint from 'wsemi/src/iseint.mjs'
import domDragPointer from 'wsemi/src/domDragPointer.mjs'
import domResize from '../js/domResize.mjs'
import convertColor from '../js/convertColor.mjs'
import parseDirection from '../js/parseDirection.mjs'
import parseSpace from '../js/parseSpace.mjs'
import numOr from '../js/numOr.mjs'
import supportsOverflowClip from '../js/supportsOverflowClip.mjs'
import { toCount, parseLayouts, evenBounds, normalizeBounds, limitBounds, dragBound, moveBound } from '../js/panelDivideLayout.mjs'
import WTextSelect from './WTextSelect.vue'


//defSelectProps, 下拉選單之預設(淺色)樣式, 由selectProps逐項覆寫
let defSelectProps = {
    width: null,
    shadow: false,
    borderRadius: 4,
    paddingStyle: { v: 0, h: 9 },
    textFontSize: '0.8rem',
    textColor: '#333',
    backgroundColor: '#fff',
    backgroundColorHover: '#f6f7f8',
    backgroundColorFocus: '#f6f7f8',
    borderColor: '#ccc',
    borderColorHover: '#999',
    borderColorFocus: '#999',
    expansionIconSize: 14,
    expansionIconColor: '#777',
    itemTextFontSize: '0.8rem',
    itemTextColor: '#444',
    itemTextColorHover: '#222',
    itemTextColorActive: '#1565c0',
    itemBackgroundColor: '#fff',
    itemBackgroundColorHover: '#f2f2f2',
    itemBackgroundColorActive: '#e8f1fb',
    itemPaddingStyle: { v: 0, h: 0 },
    defItemHeight: 28,
    maxHeight: 240,
}


//getClipStyle, 只裁切而不可被捲動之樣式: overflow:hidden者子孫被聚焦時會被瀏覽器捲動, 使用者捲不回來; 瀏覽器不支援clip時退回hidden
function getClipStyle() {
    return supportsOverflowClip() ? 'overflow:clip; display:flow-root;' : 'overflow:hidden;'
}


//DivideBars, 全部分隔條: 滑鼠移入之狀態記於此, 使移入移出只重繪分隔條
//  根元素無寬高而自成堆疊環境(z-index:1), 使分隔條彼此間之上下次序不影響與格內容之上下關係
let DivideBars = {
    props: ['bars', 'barDrag', 'draggable', 'allCols', 'color', 'colorHover', 'keyLayout'],
    data: function() {
        return {
            barHover: null,
        }
    },
    watch: {

        keyLayout: function() {
            //切換佈局時, 原分隔條已不存在或已為他條
            this.barHover = null
        },

    },
    methods: {

        isActive: function(b) {
            let vo = this
            let q = vo.barDrag || vo.barHover
            if (!vo.draggable || !q || q.dir !== b.dir || q.kb !== b.kb) {
                return false
            }
            return q.kc === b.kc || vo.allCols
        },

    },
    render: function(h) {
        let vo = this
        return h('div', { style: 'position:absolute; left:0; top:0; z-index:1;' }, vo.bars.map((b) => {
            return h('div', {
                key: b.key,
                attrs: { 'data-panel-bar': b.key },
                style: b.style,
                on: {
                    pointerenter: () => {
                        vo.barHover = b
                    },
                    pointerleave: () => {
                        vo.barHover = null
                    },
                },
            }, [
                h('div', { style: `${b.styleLine} background:${vo.isActive(b) ? vo.colorHover : vo.color};` }),
            ])
        }))
    },
}


/**
 * 多切分面板組件，將面板切為rows列x cols欄(任意正整數)，先水平切為cols欄，各欄再各自垂直切為rows列(各欄比例獨立)，
 * 各格內容以具名scoped slot(pane)帶出，pane帶出index(格序=row*cols+col)、row(列序)、col(欄序)、width(格寬px)、height(格高px)，單獨指定某一格時用pane-格序(例如pane-0)，優先於pane，
 * 分隔條可拖曳調整各格大小，切換佈局或開關拖曳時，格序仍存在之格不重建，
 * showToolbar為true時於上方顯示工具列，中間為佈局下拉選單，左右側以slot(toolbar-left、toolbar-right)擴充，皆帶出rows、cols、setLayout，此時元件須有確定之高度，
 * 下拉選單顯示文字與選項內容可用slot(select-text、select-item)自訂，select-text帶出rows、cols、text，select-item另帶出active
 *
 * @vue-prop {Number} [cols=1] 輸入水平切分欄數正整數，可用.sync，小數捨去、小於1者為1、Infinity視為1、非數字者整個佈局回退為1:1；無上限，極大值會產生等量之DOM，由使用端自負，預設1
 * @vue-prop {Number} [rows=1] 輸入各欄垂直切分列數正整數，可用.sync，其餘規則同cols，預設1
 * @vue-prop {Array} [layouts=null] 輸入支援佈局清單陣列，元素為'rows:cols'字串(如'2:2')或{ rows, cols, text }物件，rows與cols組合不在清單內時回退為1:1並提示錯誤，亦為下拉選單之選項，預設null表示不限制，此時下拉選單之選項為1:1、1:2、2:1、2:2
 * @vue-prop {Array} [ratiosX=null] 輸入直向分隔條(欄邊界)位置比例陣列，長度需為cols-1且為遞增於0~1之數字，無效時自動均分，可用.sync；拖曳後父層給回與先前內容相同之陣列(例如於update:ratiosX內固定或取整)時不視為改變，畫面停在拖曳處，須復原時呼叫resetRatios或給不同之值，預設null
 * @vue-prop {Array} [ratiosY=null] 輸入橫向分隔條(列邊界)位置比例陣列之陣列，外層長度需為cols，各欄內層長度需為rows-1且為遞增於0~1之數字，無效時自動均分，可用.sync；拖曳後父層給回與先前內容相同之陣列時不視為改變，畫面停在拖曳處，同ratiosX，預設null
 * @vue-prop {Boolean} [draggable=true] 輸入分隔條是否可拖曳布林值，為false時分隔條只供顯示，預設true
 * @vue-prop {String} [dragRowMode='each-col'] 輸入橫向分隔條拖曳方式字串，可選'each-col'與'all-cols'，'each-col'為只移動該欄，'all-cols'為各欄同序之分隔條一起移至指標處，各欄停於自己之可動範圍內(此時各欄之線可不對齊)，預設'each-col'
 * @vue-prop {Boolean} [scrollable=false] 輸入各格最小寬高之總和大於面板時是否以捲軸捲動布林值，為false時各格壓縮於面板內，放不下最小寬高時自最後一格起各給足最小寬高、第一格收其餘(列欄多時前幾格之寬或高可為0)，且分隔條固定不可拖曳，此時建議設為true，預設false
 * @vue-prop {Number} [sectionWidthMin=null] 輸入各欄最小寬度數字，單位為px，預設null
 * @vue-prop {Number} [sectionWidthMax=null] 輸入各欄最大寬度數字，單位為px，預設null
 * @vue-prop {Number} [sectionHeightMin=null] 輸入各格最小高度數字，單位為px，預設null
 * @vue-prop {Number} [sectionHeightMax=null] 輸入各格最大高度數字，單位為px，預設null
 * @vue-prop {String} [paneBackgroundColor='transparent'] 輸入各格背景顏色字串，預設'transparent'
 * @vue-prop {String} [barColor='#ddd'] 輸入分隔條顏色字串，預設'#ddd'
 * @vue-prop {String} [barColorHover=''] 輸入滑鼠移入與拖曳中之分隔條顏色字串，空字串表示同barColor，預設''
 * @vue-prop {Number} [barSize=2] 輸入分隔條尺寸數字，為分隔條寬(高)度，單位為px，預設2
 * @vue-prop {String} [barBorderColor='transparent'] 輸入分隔條框線顏色字串，預設'transparent'
 * @vue-prop {Number} [barBorderSize=3] 輸入分隔條框線寬度數字，單位為px，預設3，通常配合barBorderColor='transparent'使可拖曳區加大又不遮蔽可視區
 * @vue-prop {Boolean} [showToolbar=false] 輸入是否顯示工具列布林值，預設false
 * @vue-prop {Number} [toolbarHeight=36] 輸入工具列最小高度數字，單位為px，內容換行時自動增高，預設36
 * @vue-prop {Object} [toolbarPaddingStyle={v:3,h:10}] 輸入工具列內寬距離設定物件，可用鍵值為v、h、left、right、top、bottom，v代表同時設定top與bottom，h代表設定left與right，若有重複設定時後面鍵值會覆蓋前面，各鍵值為寬度數字，單位為px，預設{v:3,h:10}
 * @vue-prop {Number} [toolbarSpace=10] 輸入工具列各項之間距數字，單位為px，預設10
 * @vue-prop {String} [toolbarBackgroundColor='#fff'] 輸入工具列背景顏色字串，預設'#fff'
 * @vue-prop {String} [toolbarBorderColor='#ddd'] 輸入工具列下緣線顏色字串，預設'#ddd'
 * @vue-prop {Boolean} [showSelect=true] 輸入工具列是否顯示佈局下拉選單布林值，預設true
 * @vue-prop {Object} [selectProps={}] 輸入下拉選單之屬性物件，只需給予要改之項目，值為undefined者視同未給、其餘(含null)照傳，可用WTextSelect之屬性(items、value、keyText與選取事件由本組件控制)，另有width(寬度數字，單位為px，未給時依最長選項文字自動計算)、itemTextColorActive與itemBackgroundColorActive(目前佈局之選項文字與背景顏色字串)，預設{}
 *
 * @vue-event update:rows 由下拉選單或setLayout切換佈局且列數改變時發射，帶出新的列數；setLayout與下拉選單須搭配rows與cols之.sync使用，未用者父層之值停在舊值，其後父層再給原值不會改變佈局
 * @vue-event update:cols 由下拉選單或setLayout切換佈局且欄數改變時發射，帶出新的欄數
 * @vue-event change-layout 由下拉選單或setLayout切換佈局時發射，帶出含rows與cols之物件，與目前佈局相同者不發射；給setLayout清單外之佈局或非有效正整數(數字字串可)時佈局不變、不發射並提示錯誤；於update:rows、update:cols之處理函式內再呼叫setLayout改變佈局者，只發射後一次之change-layout
 * @vue-event update:ratiosX 拖曳直向分隔條時發射，帶出畫面上各欄邊界之比例陣列；呼叫resetRatios而欄寬尚未均分時亦發射，帶出均分之比例，單欄時不發射
 * @vue-event update:ratiosY 拖曳橫向分隔條時發射，帶出畫面上各欄列邊界之比例陣列之陣列；呼叫resetRatios而列高尚未均分時亦發射，帶出均分之比例，單列時不發射
 * @vue-event drag-end 拖曳分隔條後放開時發射，帶出含ratiosX與ratiosY之物件，為畫面上各分隔條之位置
 * @vue-event resize 面板尺寸變更時發射，帶出domresize訊息物件，showToolbar或scrollable為true時為面板區之尺寸，執行中開關兩者使面板區尺寸改變者亦發射一次；sold為上次發射時之尺寸(首次為0)，smode為與其相比之方向，尺寸與上次發射時相同者不發射，惟視窗尺寸改變與隱藏後重新顯示時照發；showToolbar或scrollable為true時於繪製前同步發射，處理函式若改變本組件之高度，瀏覽器會於window回報「ResizeObserver loop completed with undelivered notifications」，最終尺寸仍正確，不需要該訊息者於處理函式內延後改變高度
 */
export default {
    directives: {
        domresize: domResize(),
    },
    components: {
        WTextSelect,
        DivideBars,
    },
    props: {
        cols: {
            type: Number,
            default: 1,
        },
        rows: {
            type: Number,
            default: 1,
        },
        layouts: {
            type: Array,
            default: null,
        },
        ratiosX: {
            type: Array,
            default: null,
        },
        ratiosY: {
            type: Array,
            default: null,
        },
        draggable: {
            type: Boolean,
            default: true,
        },
        dragRowMode: {
            type: String,
            default: 'each-col',
        },
        scrollable: {
            type: Boolean,
            default: false,
        },
        sectionWidthMin: {
            type: Number,
            default: null,
        },
        sectionWidthMax: {
            type: Number,
            default: null,
        },
        sectionHeightMin: {
            type: Number,
            default: null,
        },
        sectionHeightMax: {
            type: Number,
            default: null,
        },
        paneBackgroundColor: {
            type: String,
            default: 'transparent',
        },
        barColor: {
            type: String,
            default: '#ddd',
        },
        barColorHover: {
            type: String,
            default: '',
        },
        barSize: {
            type: Number,
            default: 2,
        },
        barBorderColor: {
            type: String,
            default: 'transparent',
        },
        barBorderSize: {
            type: Number,
            default: 3,
        },
        showToolbar: {
            type: Boolean,
            default: false,
        },
        toolbarHeight: {
            type: Number,
            default: 36,
        },
        toolbarPaddingStyle: {
            type: Object,
            default: () => {
                return {
                    v: 3,
                    h: 10,
                }
            },
        },
        toolbarSpace: {
            type: Number,
            default: 10,
        },
        toolbarBackgroundColor: {
            type: String,
            default: '#fff',
        },
        toolbarBorderColor: {
            type: String,
            default: '#ddd',
        },
        showSelect: {
            type: Boolean,
            default: true,
        },
        selectProps: {
            type: Object,
            default: () => {
                return {}
            },
        },
    },
    data: function() {
        return {
            rowsTrans: this.rows,
            colsTrans: this.cols,
            rootWidth: 0,
            rootHeight: 0,
            panelWidth: 0,
            panelHeight: 0,
            selectWidth: 0,
            kpMoveX: {}, //拖曳後之欄邊界, 鍵為欄數(與列數無關, 只改列數時欄寬不變); 優先於ratiosX, ratiosX內容改變時清除
            kpMoveY: {}, //拖曳後之各欄列邊界, 鍵為'rows:cols'; 優先於ratiosY, ratiosY內容改變時清除
            barDrag: null,
            dp: null,
        }
    },
    mounted: function() {
        //console.log('mounted')

        let vo = this

        //dp, 全部分隔條共用一個拖曳器, 按下時依目標判定分隔條; 觸控捲動由分隔條之touch-action:none擋下, 不於整個面板掛非被動監聽
        let dp = domDragPointer(vo.$refs.divArea, {
            canPress: (e) => {
                return vo.findBar(e) !== null
            },
            cancelTouchMove: false,
        })
        dp.on('press', ({ event }) => {
            vo.barDrag = { ...vo.findBar(event), moved: false }
        })
        dp.on('drag', vo.dragBar)
        dp.on('free', vo.freeBar)

        //save
        vo.dp = Object.freeze(dp)

    },
    beforeDestroy: function() {
        //console.log('beforeDestroy')

        let vo = this

        //clear
        if (vo.dp) {
            vo.dp.clear()
        }

    },
    watch: {

        rows: function(v) {
            this.rowsTrans = v
        },

        cols: function(v) {
            this.colsTrans = v
        },

        ratiosX: function(nv, ov) {
            this.clearMove('kpMoveX', nv, ov)
        },

        ratiosY: function(nv, ov) {
            this.clearMove('kpMoveY', nv, ov)
        },

        keyLayout: function() {
            //拖曳中切換佈局時, 原分隔條已不存在或已為他條, 放棄該次拖曳
            this.barDrag = null
        },

        isPlain: function() {
            //resize事件之量測對象改變, 待DOM更新後檢查
            this.$nextTick(this.checkResize)
        },

    },
    computed: {

        useBarSize: function() {
            return numOr(this.barSize, 2)
        },

        useBarBorderSize: function() {
            return numOr(this.barBorderSize, 3)
        },

        useLayout: function() {
            let vo = this
            return vo.checkLayout(vo.rowsTrans, vo.colsTrans)
        },

        keyLayout: function() {
            return `${this.useLayout.rows}:${this.useLayout.cols}`
        },

        //isPlain, 未顯示工具列且不可捲動, 此時單格之slot寬高與resize事件取根元素(含其框線與內寬)
        isPlain: function() {
            return !this.showToolbar && !this.scrollable
        },

        //useLimits, 各欄寬與各格高之限制, 非有效數字者為不限制
        useLimits: function() {
            let vo = this
            return {
                widthMin: numOr(vo.sectionWidthMin, null),
                widthMax: numOr(vo.sectionWidthMax, null),
                heightMin: numOr(vo.sectionHeightMin, null),
                heightMax: numOr(vo.sectionHeightMax, null),
            }
        },

        useSize: function() {
            let vo = this

            //w, h, 面板區可捲動時不小於各格最小寬高之總和
            let w = vo.panelWidth
            let h = vo.panelHeight
            if (vo.scrollable) {
                if (vo.useLimits.widthMin > 0) {
                    w = Math.max(w, vo.useLimits.widthMin * vo.useLayout.cols)
                }
                if (vo.useLimits.heightMin > 0) {
                    h = Math.max(h, vo.useLimits.heightMin * vo.useLayout.rows)
                }
            }

            return { w, h }
        },

        rxRaw: function() {
            let vo = this

            //欄邊界, 未套用尺寸限制
            return vo.kpMoveX[vo.useLayout.cols] || normalizeBounds(vo.ratiosX, vo.useLayout.cols)
        },

        ryRaw: function() {
            let vo = this

            //各欄之列邊界, 未套用尺寸限制
            let m = vo.kpMoveY[vo.keyLayout]
            if (m) {
                return m
            }
            let ry = []
            for (let kc = 0; kc < vo.useLayout.cols; kc++) {
                ry.push(normalizeBounds(isArray(vo.ratiosY) ? vo.ratiosY[kc] : null, vo.useLayout.rows))
            }
            return ry
        },

        rxUse: function() {
            let vo = this
            return limitBounds(vo.rxRaw, vo.useSize.w, vo.useLimits.widthMin, vo.useLimits.widthMax)
        },

        ryUse: function() {
            let vo = this
            return vo.ryRaw.map((bs) => {
                return limitBounds(bs, vo.useSize.h, vo.useLimits.heightMin, vo.useLimits.heightMax)
            })
        },

        usePanes: function() {
            let vo = this

            let { rows, cols } = vo.useLayout
            let { w, h } = vo.useSize
            let bg = `background:${convertColor(vo.paneBackgroundColor)};`

            //1:1, 無分割, 占滿面板區; 面板高度未定時由內容撐開
            if (rows === 1 && cols === 1) {
                let width = vo.isPlain ? vo.rootWidth : w
                let height = vo.isPlain ? vo.rootHeight : h
                return [{ index: 0, row: 0, col: 0, width, height, style: `position:relative; width:100%; height:100%; ${bg}` }]
            }

            //各格不得有z-index、isolation、transform、contain、filter、will-change等: 會使格內之全螢幕層(position:fixed)被鄰格與分隔條蓋住, 或改以格為定位基準
            let clip = getClipStyle()
            let bx = [0, ...vo.rxUse, 1]
            let ps = []
            for (let kr = 0; kr < rows; kr++) {
                for (let kc = 0; kc < cols; kc++) {
                    let by = [0, ...vo.ryUse[kc], 1]
                    let width = (bx[kc + 1] - bx[kc]) * w
                    let height = (by[kr + 1] - by[kr]) * h
                    ps.push({
                        index: kr * cols + kc,
                        row: kr,
                        col: kc,
                        width,
                        height,
                        style: `position:absolute; left:${bx[kc] * w}px; top:${by[kr] * h}px; width:${width}px; height:${height}px; ${clip} ${bg} ${vo.barDrag ? 'pointer-events:none;' : ''}`,
                    })
                }
            }
            return ps
        },

        useBars: function() {
            let vo = this

            let { rows, cols } = vo.useLayout
            let { w, h } = vo.useSize
            let bw = vo.useBarSize + vo.useBarBorderSize * 2
            let bc = convertColor(vo.barBorderColor)
            let bx = [0, ...vo.rxUse, 1]
            let base = 'position:absolute; user-select:none; touch-action:none;'
            let cur = (c) => {
                return vo.draggable ? `cursor:${c};` : 'pointer-events:none;'
            }

            //pos, 分隔條以格界為中心, 惟貼齊面板邊緣時整條留在面板內, 使線完整可見可抓且不使父層出現捲軸
            let pos = (r, size) => {
                return Math.max(Math.min(r * size - bw / 2, size - bw), 0)
            }

            //order, 一組分隔條(同軸同欄)之上下次序: 已無可動空間(不足1px)而與可動者重疊者置於下層, 使疊在一起時仍可抓到可動者拖開
            let order = (rs, size, min, max) => {
                let ps = rs.map((r) => pos(r, size))
                let ables = rs.map((r, i) => {
                    return [0, 1].some((v) => Math.abs(pos(dragBound(rs, i, v, size, min, max), size) - ps[i]) >= 1)
                })
                return rs.map((r, i) => {
                    let b = !ables[i] && ps.some((p, k) => ables[k] && Math.abs(p - ps[i]) < bw)
                    return b ? 0 : 1
                })
            }
            let ox = order(vo.rxUse, w, vo.useLimits.widthMin, vo.useLimits.widthMax)

            //逐欄先列橫向再列其右側之直向
            let bs = []
            for (let kc = 0; kc < cols; kc++) {
                let width = (bx[kc + 1] - bx[kc]) * w
                let oy = order(vo.ryUse[kc], h, vo.useLimits.heightMin, vo.useLimits.heightMax)
                for (let kb = 0; kb < rows - 1; kb++) {
                    bs.push({
                        key: `y-${kc}-${kb}`,
                        dir: 'y',
                        kc,
                        kb,
                        style: `${base} z-index:${oy[kb]}; left:${bx[kc] * w}px; top:${pos(vo.ryUse[kc][kb], h)}px; width:${width}px; height:${vo.useBarSize}px; border-top:${vo.useBarBorderSize}px solid ${bc}; border-bottom:${vo.useBarBorderSize}px solid ${bc}; ${cur('row-resize')}`,
                        styleLine: `width:100%; height:${vo.useBarSize}px;`,
                    })
                }
                if (kc < cols - 1) {
                    bs.push({
                        key: `x-${kc}`,
                        dir: 'x',
                        kc: null,
                        kb: kc,
                        style: `${base} z-index:${ox[kc]}; left:${pos(vo.rxUse[kc], w)}px; top:0; width:${vo.useBarSize}px; height:${h}px; border-left:${vo.useBarBorderSize}px solid ${bc}; border-right:${vo.useBarBorderSize}px solid ${bc}; ${cur('col-resize')}`,
                        styleLine: `width:${vo.useBarSize}px; height:100%;`,
                    })
                }
            }
            return bs
        },

        useBarColor: function() {
            return convertColor(this.barColor)
        },

        useBarColorHover: function() {
            return convertColor(isestr(this.barColorHover) ? this.barColorHover : this.barColor)
        },

        useWrapStyle: function() {
            return `width:100%; height:100%; ${this.showToolbar ? 'display:flex; flex-direction:column;' : ''}`
        },

        useZoneStyle: function() {
            let vo = this
            return `position:relative; width:100%; ${vo.showToolbar ? 'flex:1 1 0; min-height:0;' : 'height:100%;'} ${vo.scrollable ? 'overflow:auto;' : ''}`
        },

        useAreaStyle: function() {
            let vo = this

            let r = 'position:relative; width:100%; height:100%;'
            if (vo.scrollable) {
                //不以量測值設定寬高, 由瀏覽器隨面板區調整; 量測值為整數, 各格合計可能比實際多不到1px, 裁切之以免撐出捲軸
                r += ` ${getClipStyle()}`
                if (vo.useLimits.widthMin > 0) {
                    r += ` min-width:${vo.useLimits.widthMin * vo.useLayout.cols}px;`
                }
                if (vo.useLimits.heightMin > 0) {
                    r += ` min-height:${vo.useLimits.heightMin * vo.useLayout.rows}px;`
                }
            }
            return r
        },

        useToolbarStyle: function() {
            let vo = this
            return `flex:0 0 auto; box-sizing:border-box; min-height:${vo.toolbarHeight}px; padding:${parseSpace(vo.toolbarPaddingStyle)} display:flex; flex-wrap:wrap; align-items:center; gap:3px ${vo.toolbarSpace}px; background:${convertColor(vo.toolbarBackgroundColor)}; border-bottom:1px solid ${convertColor(vo.toolbarBorderColor)};`
        },

        useSelectItems: function() {
            let vo = this
            if (isArray(vo.layouts) && vo.layouts.length > 0) {
                let items = parseLayouts(vo.layouts)
                items.filter((v) => {
                    return v.conflict
                }).forEach((v) => {
                    console.warn(`WPanelDivideMulti: 佈局[${v.rows}:${v.cols}]重複而顯示文字不同, 以'${v.text}'顯示`)
                })
                return items
            }
            return parseLayouts(['1:1', '1:2', '2:1', '2:2'])
        },

        useSelectItem: function() {
            let vo = this

            //目前佈局不在選項內時, 以'rows:cols'顯示
            return vo.useSelectItems.find(vo.isLayoutNow) || { ...vo.useLayout, text: vo.keyLayout }
        },

        useSelectSizeItems: function() {
            return [...this.useSelectItems, this.useSelectItem]
        },

        useSelectProps: function() {
            return { ...defSelectProps, ...omitBy(this.selectProps, isUndefined) }
        },

        useSelectWidth: function() {
            return numOr(this.useSelectProps.width, null, { use: 'positive' })
        },

        useSelectSizeStyle: function() {
            let vo = this

            //左右內寬, 框線, 展開圖標與其間隙
            let { left, right } = parseDirection(vo.useSelectProps.paddingStyle, { def: 0 })
            return `grid-area:1/1; height:0; overflow:hidden; visibility:hidden; white-space:nowrap; font-size:${vo.useSelectProps.textFontSize}; padding:0 ${right + 1 + vo.useSelectProps.expansionIconSize + 6}px 0 ${left + 1}px;`
        },

        useSelectBind: function() {
            let vo = this

            //清單與觸發框左右緣對齊
            let { left } = parseDirection(vo.useSelectProps.paddingStyle, { def: 0 })
            let r = {
                placementDistX: -left - 1,
                minWidth: vo.selectWidth,
                maxWidth: vo.selectWidth,
                autoFitMinWidth: false,
                autoFitMaxWidth: false,
                ...vo.useSelectProps,
            }

            //非WTextSelect之屬性
            delete r.width
            delete r.itemTextColorActive
            delete r.itemBackgroundColorActive

            return r
        },

    },
    methods: {

        judgeLayout: function(rowsIn, colsIn) {
            let vo = this

            //check, 無法轉為數字
            if (Number.isNaN(Math.floor(rowsIn)) || Number.isNaN(Math.floor(colsIn))) {
                return { err: `佈局[${rowsIn}:${colsIn}]無效` }
            }

            //rows, cols
            let rows = toCount(rowsIn)
            let cols = toCount(colsIn)

            //check, 有給支援清單而不在其內
            if (isArray(vo.layouts) && vo.layouts.length > 0) {
                let lys = parseLayouts(vo.layouts)
                let b = lys.some((ly) => {
                    return ly.rows === rows && ly.cols === cols
                })
                if (!b) {
                    let c = lys.map((ly) => {
                        return `${ly.rows}:${ly.cols}`
                    })
                    return { err: `佈局[${rows}:${cols}]不在支援清單[${c.join(', ')}]內` }
                }
            }

            return { rows, cols, err: '' }
        },

        checkLayout: function(rowsIn, colsIn) {
            let vo = this

            //check, 傳入值不可用時回退為1:1
            let { rows, cols, err } = vo.judgeLayout(rowsIn, colsIn)
            if (err) {
                console.error(`WPanelDivideMulti: ${err}, 回退為1:1`)
                return { rows: 1, cols: 1 }
            }

            return { rows, cols }
        },

        isLayoutNow: function(ly) {
            return ly.rows === this.useLayout.rows && ly.cols === this.useLayout.cols
        },

        setLayout: function(rowsIn, colsIn) {
            //console.log('methods setLayout', rowsIn, colsIn)

            let vo = this

            //check, 不可用(非有效正整數或清單外)時佈局不變, 只提示; 屬性rows與cols另依checkLayout, 小數捨去而小於1者為1
            let ok = iseint(rowsIn, { min: 1 }) && iseint(colsIn, { min: 1 })
            let { rows, cols, err } = ok ? vo.judgeLayout(rowsIn, colsIn) : { err: `佈局[${rowsIn}:${colsIn}]無效` }
            if (err) {
                console.error(`WPanelDivideMulti: ${err}, setLayout不改變佈局`)
                return
            }

            //check, 與目前佈局相同時不發任何事件
            if (vo.isLayoutNow({ rows, cols })) {
                return
            }

            //rest, 尚未告知父層之項目, 非響應式; 於事件處理函式內再改佈局時, 前一次未及發出者由後一次一併帶出
            //  與目前傳入值比較, 傳入值因不支援而回退時亦發射使父層一致
            let rest = new Set(vo.___layoutRest___)
            if (toCount(vo.rowsTrans) !== rows) {
                rest.add('rows')
            }
            if (toCount(vo.colsTrans) !== cols) {
                rest.add('cols')
            }

            //save
            vo.___layoutRest___ = rest
            vo.rowsTrans = rows
            vo.colsTrans = cols

            //emit, 處理函式內已再改佈局(rest已換)時停止, 其餘事件由後一次發出
            let ly = { rows, cols }
            for (let k of ['rows', 'cols']) {
                if (rest.delete(k)) {
                    vo.$emit(`update:${k}`, ly[k])
                }
                if (vo.___layoutRest___ !== rest) {
                    return
                }
            }
            vo.$emit('change-layout', ly)

        },

        resetRatios: function() {
            //console.log('methods resetRatios')

            let vo = this

            //x, y
            let { rows, cols } = vo.useLayout
            let x = evenBounds(cols)
            let y = Array.from({ length: cols }, () => evenBounds(rows))

            //bX, bY, 只處理有分隔條且尚未均分之軸, 單列或單欄時不得以空陣列蓋掉父層為其他佈局保存之比例
            let bX = cols > 1 && !isEqual(vo.rxRaw, x)
            let bY = rows > 1 && !isEqual(vo.ryRaw, y)

            //save
            if (bX) {
                vo.$set(vo.kpMoveX, cols, x)
            }
            if (bY) {
                vo.$set(vo.kpMoveY, vo.keyLayout, y)
            }

            //emit
            if (bX) {
                vo.$emit('update:ratiosX', x.slice())
            }
            if (bY) {
                vo.$emit('update:ratiosY', y.map((bs) => bs.slice()))
            }

        },

        clearMove: function(key, nv, ov) {
            let vo = this

            //check, 內容相同之新陣列(例如模板內之陣列字面值)不視為改變; 同一參照為內部異動, 視為改變
            if (nv !== ov && isEqual(nv, ov)) {
                return
            }

            //clear
            vo[key] = {}

        },

        emitResize: function(msg) {
            let vo = this

            //save, 本次之面板區尺寸(供checkResize判斷)與所發之尺寸, 非響應式
            let ele = vo.$refs.divPanel
            let sent = vo.___resizeSent___
            vo.___resizeSent___ = { w: ele.offsetWidth, h: ele.offsetHeight, snew: msg.snew }

            //sold, smode, 前次尺寸一律為上次發出者: 量測對象會隨showToolbar與scrollable改變, 偵測器之前次尺寸未必曾發出; 首次發出者照偵測器
            if (sent) {
                let diff = (key) => {
                    return msg.snew[key] - sent.snew[key]
                }

                //check, 尺寸與上次發出者相同時不發, 惟視窗事件與隱藏後重新顯示(偵測器之前次尺寸為0)照發
                if (diff('offsetWidth') === 0 && diff('offsetHeight') === 0 && msg.from !== 'window' && msg.sold.offsetWidth > 0) {
                    return
                }

                let mode = (d) => {
                    return d > 0 ? 'larger' : (d < 0 ? 'smaller' : '')
                }
                msg = { ...msg, sold: sent.snew, smode: { width: mode(diff('width')), height: mode(diff('height')) } }
            }

            //emit
            vo.$emit('resize', msg)

        },

        checkResize: function(isAgain) {
            //console.log('methods checkResize')

            let vo = this

            //check, 已銷毀或尚未發過
            let ele = vo.$refs.divPanel
            let sent = vo.___resizeSent___
            if (!ele || !sent) {
                return
            }

            //check, 隱藏中: 同一幀內即恢復顯示者偵測器不會回報, 於下一幀再檢查一次; 其後才恢復顯示者由偵測器回報
            if (!(ele.offsetWidth > 0 && ele.offsetHeight > 0)) {
                if (!isAgain) {
                    requestAnimationFrame(() => {
                        vo.checkResize(true)
                    })
                }
                return
            }

            //check, 面板區尺寸未變
            if (ele.offsetWidth === sent.w && ele.offsetHeight === sent.h) {
                return
            }

            //msg, 目前量測對象之最近一次偵測結果; 其尺寸與現況不同者, 偵測器隨後會自行回報
            let msg = vo.isPlain ? vo.___msgRoot___ : vo.___msgPanel___
            if (!msg || msg.ele.offsetWidth !== msg.snew.offsetWidth || msg.ele.offsetHeight !== msg.snew.offsetHeight) {
                return
            }

            //emit, 該次偵測可能為重新顯示(前次尺寸為0), 此處非重新顯示
            vo.emitResize({ ...msg, sold: sent.snew })

        },

        resizeRoot: function(msg) {
            //console.log('methods resizeRoot', msg)

            let vo = this

            //update
            vo.rootWidth = msg.snew.offsetWidth
            vo.rootHeight = msg.snew.offsetHeight
            if (msg.ele) {
                vo.___msgRoot___ = msg
            }

            //emit
            if (vo.isPlain) {
                vo.emitResize(msg)
            }

        },

        resizePanel: function(msg) {
            //console.log('methods resizePanel', msg)

            let vo = this

            //update
            vo.panelWidth = msg.snew.offsetWidth
            vo.panelHeight = msg.snew.offsetHeight
            if (msg.ele) {
                vo.___msgPanel___ = msg
            }

            //emit
            if (!vo.isPlain) {
                vo.emitResize(msg)
            }

        },

        resizeSelect: function(msg) {
            this.selectWidth = msg.snew.offsetWidth
        },

        getSelectItemStyle: function(item) {
            let vo = this
            let ps = vo.useSelectProps
            let { left, right } = parseDirection(ps.paddingStyle, { def: 0 })
            let active = ''
            if (vo.isLayoutNow(item)) {
                active = `color:${convertColor(ps.itemTextColorActive)}; background:${convertColor(ps.itemBackgroundColorActive)};`
            }
            return `line-height:${ps.defItemHeight}px; padding:0 ${right + 1}px 0 ${left + 1}px; white-space:nowrap; ${active}`
        },

        findBar: function(e) {
            let vo = this

            //ele, 格內另有本組件時, 內層之分隔條不屬於本層
            let ele = e.target && e.target.closest ? e.target.closest('[data-panel-bar]') : null
            if (!ele || !vo.$refs.cmpBars || ele.parentElement !== vo.$refs.cmpBars.$el) {
                return null
            }

            let key = ele.getAttribute('data-panel-bar')
            let b = vo.useBars.find((v) => {
                return v.key === key
            })
            return b ? { dir: b.dir, kc: b.kc, kb: b.kb } : null
        },

        dragBar: function({ clientX, clientY }) {
            //console.log('methods dragBar', clientX, clientY)

            let vo = this

            //check, 不可拖曳時分隔條不接收指標事件故不會按下, 此處另處理拖曳中改為不可拖曳
            let q = vo.barDrag
            if (!q || !vo.draggable) {
                return
            }
            q.moved = true

            //move, 該組邊界之第kb條移至指標處, 停於其可動範圍內
            let bd = vo.$refs.divArea.getBoundingClientRect()
            let { w, h } = vo.useSize
            let move = (raw, shown, r, size, min, max) => {
                return moveBound(raw, shown, q.kb, dragBound(shown, q.kb, r, size, min, max), size, min, max)
            }

            //save, emit, 記住者盡量維持給定值, 發出者為畫面上各分隔條之位置
            if (q.dir === 'x') {
                let r = w > 0 ? (clientX - bd.left) / w : 0
                vo.$set(vo.kpMoveX, vo.useLayout.cols, move(vo.rxRaw, vo.rxUse, r, w, vo.useLimits.widthMin, vo.useLimits.widthMax))
                vo.$emit('update:ratiosX', vo.rxUse.slice())
            }
            else {
                //各欄一起移動時, 各依指標位置夾於自己之可動範圍, 互不影響
                let r = h > 0 ? (clientY - bd.top) / h : 0
                let all = vo.dragRowMode === 'all-cols'
                vo.$set(vo.kpMoveY, vo.keyLayout, vo.ryRaw.map((bs, kc) => {
                    return all || kc === q.kc ? move(bs, vo.ryUse[kc], r, h, vo.useLimits.heightMin, vo.useLimits.heightMax) : bs.slice()
                }))
                vo.$emit('update:ratiosY', vo.ryUse.map((bs) => bs.slice()))
            }

        },

        freeBar: function() {
            //console.log('methods freeBar')

            let vo = this

            //q
            let q = vo.barDrag
            vo.barDrag = null

            //emit
            if (q && q.moved) {
                vo.$emit('drag-end', {
                    ratiosX: vo.rxUse.slice(),
                    ratiosY: vo.ryUse.map((bs) => bs.slice()),
                })
            }

        },

    }
}
</script>

<style scoped>
</style>
