<template>
    <div
        :style="`user-select:none;`"
        :changeParam="changeParam"
        v-domresize
        @domresize="resizePanel"
    >

        <!-- 按下此列即定值: 手勢通道(domDragPointer)掛於本列容器(高度為sliderSize), 不可掛於根層, 因提示窗divContent為根層子節點, 掛根會導致點提示窗也改值 -->
        <!-- touch-action:none為觸控可拖曳之必要條件, 否則瀏覽器於手指移動數px後接手捲動並以pointercancel中斷事件流 -->
        <!-- 代價: 本列(高度sliderSize)上起手之垂直捲動手勢會失效 -->
        <div
            ref="divRow"
            :style="`position:relative; width:100%; height:${useSliderSize}px; touch-action:none; ${editable?'cursor:pointer;':''}`"
        >

            <div :style="`position:absolute; top:${useSliderSize/2-useProgHeight/2}px; left:${useSliderSize/2}px; width:${progWidth}px;`">

                <div
                    ref="divPanel"
                    :style="`position:relative; width:${progWidth}px;`"
                >

                    <div
                        :style="`${useProgBorderRadius} overflow:hidden; width:${progWidth}px; height:${useProgHeight}px;`"
                    >
                        <div
                            ref="divBarTrack"
                            :style="`background:${useProgBackgroundColor}; height:${useProgHeight}px;`"

                        >
                            <div
                                ref="divBarProgress"
                                :style="`background:${useProgColor}; width:${(rt)*progWidth}px; height:${useProgHeight}px;`"
                            ></div>
                        </div>
                    </div>

                    <div
                        ref="divTriggerOuter"
                        :style="`position:absolute; left:${(rt)*progWidth-widthCir/2}px; top:${useProgHeight/2-heightCir/2}px; z-index:1; ${editable?'cursor:pointer;':''}`"
                    >

                        <div
                            ref="divTrigger"
                            class="ts bs"
                            :style="`width:${widthCir}px; height:${heightCir}px; border-radius:50%; background:${useSliderBackgroundColor}; outline:none;`"
                        ></div>

                    </div>

                    <div
                        ref="divBar"
                        :style="`position:absolute; left:${(r)*progWidth-widthCir/2}px; top:${useProgHeight/2-heightCir/2}px; z-index:2; ${editable?'cursor:pointer;':''}`"
                    >

                        <div
                            :style="`width:${widthCir}px; height:${heightCir}px; border-radius:50%; opacity:0; outline:none;`"
                            @mouseenter="hoverTrans=true"
                            @mouseleave="hoverTrans=false"
                        ></div>

                    </div>

                </div>

            </div>

        </div>

        <!-- 不能給予position因會被popupjs洗掉, 但可給z-index, 且popupjs會改用transform:translate定位 -->
        <!-- 若使用minWidth, 會使popupjs重算給予minWidth用以自動撐開彈窗寬度失效, 若於其內slot外添加div給予minWidth, 亦會使popupjs給予minWidth機制失效, 待研究 -->
        <div
            ref="divContent"
            class="WPopperFix"
            :style="`z-index:${cmpZIndex};`"
            v-show="effecting"
            v-domresize
            @domresize="updatePopper"
        >
            <!-- 不使用v-if來重產dom, 因開啟arrow會有顯示後來不及定位問題 -->
            <div
                :style="`padding:2px 5px; font-size:0.8rem; ${useTooltipTextFontSize} color:${useTooltipTextColor}; background:${useTooltipBackgroundColor}; ${useTooltipBorderRadius}`"
            >
                {{valueDig}}
                <div class="arrow" data-popper-arrow></div>
            </div>
        </div>

    </div>
</template>

<script>
import get from 'lodash-es/get.js'
import dig from 'wsemi/src/dig.mjs'
import round from 'wsemi/src/round.mjs'
import cdbl from 'wsemi/src/cdbl.mjs'
import replace from 'wsemi/src/replace.mjs'
import domDragPointer from 'wsemi/src/domDragPointer.mjs'
import domResize from '../js/domResize.mjs'
import recheckResize from '../js/recheckResize.mjs'
import convertColor from '../js/convertColor.mjs'
import numOr from '../js/numOr.mjs'
import { createPopper } from '@popperjs/core/lib/popper-lite.js' //不用安裝@popperjs/core, 因wsemi安裝tippy.js內有依賴@popperjs/core
import flip from '@popperjs/core/lib/modifiers/flip.js'
import offset from '@popperjs/core/lib/modifiers/offset.js'
import arrow from '@popperjs/core/lib/modifiers/arrow.js'
import hide from '@popperjs/core/lib/modifiers/hide.js'
//import preventOverflow from '@popperjs/core/lib/modifiers/preventOverflow.js'
//import computeStyles from '@popperjs/core/lib/modifiers/computeStyles'


/**
 * @vue-prop {Number} [value=0] 輸入值數字，介於valueMin與valueMax之間，非有效數字時視同未給，預設0
 * @vue-prop {Number} [valueMin=0] 輸入最小值數字，非有效數字時視同未給，預設0
 * @vue-prop {Number} [valueMax=100] 輸入最大值數字，與valueMin相等時拖曳球固定於最左，非有效數字時視同未給，預設100
 * @vue-prop {Number} [valueStep=1] 輸入間隔數字，非有效數字或為0時視同未給，預設1
 * @vue-prop {Number} [valueDecimal=0] 輸入值取小數位數字，用於可拖選值具有小數時，預設0
 * @vue-prop {Number} [progBorderRadius=5] 輸入值域條框圓角度數字，單位為px，預設5
 * @vue-prop {Number} [progHeight=4] 輸入值域條高度數字，單位為px，預設4
 * @vue-prop {String} [progColor='#74a4d9'] 輸入值域條顏色字串，預設'#74a4d9'
 * @vue-prop {String} [progColorDisabled='#c5c5c5'] 輸入不可編輯時值域條顏色字串，預設'#c5c5c5'
 * @vue-prop {String} [progBackgroundColor='#eee'] 輸入值域條背景顏色字串，預設'#eee'
 * @vue-prop {String} [progBackgroundColorDisabled='#f2f2f2'] 輸入不可編輯時值域條背景顏色字串，預設'#f2f2f2'
 * @vue-prop {Number} [sliderSize=20] 輸入拖曳球尺寸數字，單位為px，預設20
 * @vue-prop {String} [sliderBackgroundColor='blue darken-3'] 輸入拖曳球背景顏色字串，預設'blue darken-3'
 * @vue-prop {String} [sliderBackgroundColorHover='blue darken-2'] 輸入滑鼠移入時拖曳球背景顏色字串，預設'blue darken-2'
 * @vue-prop {String} [sliderBackgroundColorDisabled='#aaa'] 輸入不可編輯時拖曳球背景顏色字串，預設'#aaa'
 * @vue-prop {Number} [cmpZIndex=3000] 輸入提示窗使用z-index數字，預設3000
 * @vue-prop {Number} [tooltipPlacementDist=5] 輸入提示窗距離觸發元素距離數字，單位為px，預設5
 * @vue-prop {Number} [tooltipBorderRadius=4] 輸入提示窗框圓角度數字，單位為px，預設4
 * @vue-prop {String} [tooltipTextFontSize='0.85rem'] 輸入提示窗框文字字型大小字串，預設'0.85rem'
 * @vue-prop {String} [tooltipTextColor='white'] 輸入提示窗框文字顏色字串，預設'white'
 * @vue-prop {String} [tooltipBackgroundColor='#666'] 輸入值域條背景顏色字串，預設'#666'
 * @vue-prop {Boolean} [editable=true] 輸入是否為編輯模式布林值，預設true
 */
export default {
    directives: {
        domresize: domResize(),
    },
    components: {
    },
    props: {
        value: {
            type: Number,
            default: 0,
        },
        valueMin: {
            type: Number,
            default: 0,
        },
        valueMax: {
            type: Number,
            default: 100,
        },
        valueStep: {
            type: Number,
            default: 1,
        },
        valueDecimal: {
            type: Number,
            default: 0,
        },
        progBorderRadius: {
            type: Number,
            default: 5,
        },
        progHeight: {
            type: Number,
            default: 4,
        },
        progColor: {
            type: String,
            default: '#74a4d9',
        },
        progColorDisabled: {
            type: String,
            default: '#c5c5c5',
        },
        progBackgroundColor: {
            type: String,
            default: '#eee',
        },
        progBackgroundColorDisabled: {
            type: String,
            default: '#f2f2f2',
        },
        sliderSize: {
            type: Number,
            default: 20,
        },
        sliderBackgroundColor: {
            type: String,
            default: 'blue darken-3',
        },
        sliderBackgroundColorHover: {
            type: String,
            default: 'blue darken-2',
        },
        sliderBackgroundColorDisabled: {
            type: String,
            default: '#aaa',
        },
        cmpZIndex: {
            type: Number,
            default: 3000,
        },
        tooltipPlacementDist: {
            type: Number,
            default: 5,
        },
        tooltipBorderRadius: {
            type: Number,
            default: 4,
        },
        tooltipTextFontSize: {
            type: String,
            default: '0.85rem',
        },
        tooltipTextColor: {
            type: String,
            default: 'white',
        },
        tooltipBackgroundColor: {
            type: String,
            default: '#666', //rgba(60,60,60,0.75) //因arrow是通過div與旋轉成菱形來繪製, 因此可支援外部指定背景色, 但若有透明就會出現arrow的菱形問題
        },
        editable: {
            type: Boolean,
            default: true,
        },
    },
    data: function() {
        return {

            panelWidth: 0,
            panelHeight: 0,

            dragPointer: null,

            hoverTrans: false,
            dragTrans: false,

            popperInstance: null,
            popperShow: false,

            r: null,
            rt: null,

        }
    },
    mounted: function() {
        //console.log('mounted')

        let vo = this

        //dragPointer, 整列(divRow)單一指標通道, 滑鼠/觸控/觸控筆同一套規則, 把手與軌道共用同一把鎖:
        //  按於軌道: 按下即定值並接續拖曳, 與原生input[type=range]及各家滑桿一致
        //  按於把手: 只起手不定值(見pressRow), 否則「按住鈕不動即放開」會跳值; 其後拖曳以絕對座標定值
        //  canPress於每次按下讀取即時之editable, 唯讀時不上鎖; dragBar內另保留editable重檢, 因拖曳中editable轉false時只有它擋得住
        let dragPointer = domDragPointer(vo.$refs.divRow, { canPress: () => vo.editable })
        dragPointer.on('press', vo.pressRow)
        dragPointer.on('drag', vo.dragBar)
        dragPointer.on('free', vo.freeBar)

        //save
        vo.dragPointer = dragPointer

    },
    beforeDestroy: function() {
        //console.log('beforeDestroy')

        let vo = this

        //clear, 宿主WColorSelectPanel與WPopup皆以v-if切換, 可能於拖曳中被銷毀; clear內含解鎖與移除window監聽, 不補發free
        if (vo.dragPointer) {
            vo.dragPointer.clear()
        }

    },
    computed: {

        useValueMin: function() {
            let vo = this
            return numOr(vo.valueMin, 0)
        },

        useValueRange: function() {
            let vo = this
            //valueMin大於valueMax(反向範圍)時為負, 兩者相等時為0
            return numOr(vo.valueMax, 100) - vo.useValueMin
        },

        useValueStep: function() {
            let vo = this
            return numOr(vo.valueStep, 1) || 1 //0無法作為間隔, 視同未給
        },

        changeParam: function() {
            // console.log('computed changeParam')

            let vo = this

            //ratio, 兩端相等時無從換算比例, 固定於最左
            let r = 0
            if (vo.useValueRange !== 0) {
                r = (numOr(vo.value, 0) - vo.useValueMin) / vo.useValueRange
            }

            //limitRatio
            r = vo.limitRatio(r)

            //rt
            let rt = vo.tickRatio(r)

            //save
            vo.r = r
            vo.rt = rt

            return ''
        },

        useSliderSize: function() {
            let vo = this
            return numOr(vo.sliderSize, 20)
        },

        useProgHeight: function() {
            let vo = this
            return numOr(vo.progHeight, 4)
        },

        heightCir: function() {
            let vo = this
            return vo.useSliderSize
        },

        widthCir: function() {
            let vo = this
            return vo.heightCir
        },

        effecting: function() {
            //console.log('computed effecting')

            let vo = this

            //check, 拖曳中轉為不可編輯者提示窗隨即隱藏, 一併釋放其定位器
            if (!vo.editable) {
                vo.hidePopper()
                return
            }

            //b
            let b = vo.hoverTrans || vo.dragTrans

            if (b) {

                //showPopper
                vo.showPopper()

            }
            else {

                //hidePopper
                vo.hidePopper()

                //同步
                vo.r = vo.rt

            }

            return b
        },

        progWidth: function() {
            let vo = this
            return vo.panelWidth - vo.useSliderSize
        },

        useProgBorderRadius: function() {
            let vo = this
            return `border-radius:${vo.progBorderRadius}px;`
        },

        effProgColor: function() {
            let vo = this
            return convertColor(vo.progColor)
        },

        effProgColorDisabled: function() {
            let vo = this
            return convertColor(vo.progColorDisabled)
        },

        useProgColor: function() {
            let vo = this
            if (!vo.editable) {
                return vo.effProgColorDisabled
            }
            return vo.effProgColor
        },

        effProgBackgroundColor: function() {
            let vo = this
            return convertColor(vo.progBackgroundColor)
        },

        effProgBackgroundColorDisabled: function() {
            let vo = this
            return convertColor(vo.progBackgroundColorDisabled)
        },

        useProgBackgroundColor: function() {
            let vo = this
            if (!vo.editable) {
                return vo.effProgBackgroundColorDisabled
            }
            return vo.effProgBackgroundColor
        },

        effSliderBackgroundColor: function() {
            let vo = this
            return convertColor(vo.sliderBackgroundColor)
        },

        effSliderBackgroundColorHover: function() {
            let vo = this
            return convertColor(vo.sliderBackgroundColorHover)
        },

        effSliderBackgroundColorDisabled: function() {
            let vo = this
            return convertColor(vo.sliderBackgroundColorDisabled)
        },

        useSliderBackgroundColor: function() {
            let vo = this
            if (!vo.editable) {
                return vo.effSliderBackgroundColorDisabled
            }
            if (vo.effecting) {
                return vo.effSliderBackgroundColorHover
            }
            return vo.effSliderBackgroundColor
        },

        useTooltipBorderRadius: function() {
            //console.log('computed useTooltipBorderRadius')

            let vo = this

            return `border-radius:${numOr(vo.tooltipBorderRadius, 4)}px;`
        },

        useTooltipTextFontSize: function() {
            let vo = this
            let s = vo.tooltipTextFontSize
            s = replace(s, ';', '')
            return `font-size:${s};`
        },

        useTooltipTextColor: function() {
            //console.log('computed useTooltipTextColor')

            let vo = this

            return convertColor(vo.tooltipTextColor)
        },

        useTooltipBackgroundColor: function() {
            //console.log('computed useTooltipBackgroundColor')

            let vo = this

            return convertColor(vo.tooltipBackgroundColor)
        },

        valueDig: function() {
            // console.log('computed valueDig')

            let vo = this

            //t
            let t = (vo.rt) * vo.useValueRange + vo.useValueMin

            //dig
            let c = dig(t, numOr(vo.valueDecimal, 0))

            return c
        },

    },
    methods: {

        resizePanel: function(msg) {
            //console.log('methods resizePanel', msg)

            let vo = this

            //update
            vo.panelWidth = msg.snew.offsetWidth
            vo.panelHeight = msg.snew.offsetHeight

            // //emit
            // vo.$emit('resize', msg)

        },

        limitRatio: function(r) {
            // console.log('methods limitRatio', r)

            // let vo = this

            r = Math.min(r, 1)
            r = Math.max(r, 0)

            return r
        },

        tickRatio: function(r) {
            // console.log('methods tickRatio', r)

            let vo = this

            //check, 兩端相等時固定於最左
            if (vo.useValueRange === 0) {
                return 0
            }

            //rtk
            let rtk = vo.useValueStep / vo.useValueRange

            //round
            let i = round(r / rtk)

            //rt
            let rt = i * rtk
            // console.log('r', r, 'rt', rt)

            return rt
        },

        dragBar: function(msg) {
            // console.log('methods dragBar', msg)

            let vo = this

            //___dragAt___, 最後一次收到之指標位置(非響應式), 供放開時判斷是否移動過
            vo.___dragAt___ = msg.clientX

            //check
            if (!vo.editable) {
                return
            }

            //r
            let bd = vo.$el.getBoundingClientRect()
            let x = msg.clientX - vo.useSliderSize / 2
            let w = vo.progWidth //vo.$el.offsetWidth
            let r = 0
            if (w > 0) {
                r = (x - bd.left) / w //clientX需扣除元件的left位置
            }

            //limitRatio
            r = vo.limitRatio(r)
            // console.log(vo.r, 'r', r)

            //rt
            let rt = vo.tickRatio(r)

            //save
            vo.r = r
            vo.rt = rt

            //v
            let v = cdbl(vo.valueDig)

            //updatePopper
            vo.updatePopper()

            //emit
            vo.$emit('input', v)

        },

        pressRow: function(msg) {
            let vo = this

            //dragTrans, 使提示窗顯示, 並讓放開時effecting之else分支把r收斂回rt
            vo.dragTrans = true

            //___dragAt___, 按於把手者不定值, 亦須記錄按下處
            vo.___dragAt___ = msg.clientX

            //check, 按於把手上只起手不定值, 否則「按住鈕不動即放開」會跳值(Radix Slider同法: thumbs.has(target)時不onSlideStart)
            //須用contains不可用===, 因按於鈕中心時target為divBar內之透明圓子節點, 按於20x20方框四角時target才為divBar自身
            let target = msg.event.target
            let divBar = vo.$refs.divBar
            if (divBar && divBar.contains(target)) {
                return
            }

            //check, 可視圓divTriggerOuter以rt定位而感應方塊divBar以r定位, 兩者於rt與r不一致時會錯開而露出, 故一併視為把手
            let divTriggerOuter = vo.$refs.divTriggerOuter
            if (divTriggerOuter && divTriggerOuter.contains(target)) {
                return
            }

            //按下即定值, 與原生input[type=range]及各家滑桿一致
            vo.dragBar(msg)

        },

        freeBar: function(msg) {
            let vo = this

            //以放開處定值: 最後之移動事件可能未送達. 僅限正常放開, 取消、接手、移出視窗後才得知已放開者, 其座標非放開處;
            //  差不到1px視為未移動: 移動事件之座標可帶小數而放開事件為整數, 按住把手不動即放開者不得改值. 拖曳中轉為不可編輯者由dragBar擋下
            if (msg.reason === 'up' && Math.abs(msg.event.clientX - vo.___dragAt___) >= 1) {
                vo.dragBar({ clientX: msg.event.clientX })
            }

            vo.dragTrans = false
        },

        showPopper: function(from) {
            // console.log('methods showPopper', from)

            let vo = this

            //check
            if (!vo.editable) {
                return
            }

            //divTrigger
            let divTrigger = get(vo, '$refs.divTrigger', null)
            if (divTrigger === null) {
                return //console.log('無法找到點擊區元素')
            }

            //divContent
            let divContent = get(vo, '$refs.divContent', null)

            //check
            if (divContent === null) {
                return //console.log('無法找到顯示元素')
            }

            //@popperjs/core 2.x
            let opt = {
                strategy: 'fixed', //盡量使用'fixed'而不用'absolute', 否則位於多層dialog或多層drawer內popup顯示會異常
                placement: 'top', //預設top, 因arrow不好給故僅提供top
                modifiers: [
                    // preventOverflow,
                    // computeStyles,
                    // {
                    //     name: 'computeStyles',
                    //     options: {
                    //         gpuAcceleration: false, //預設true, 可關閉GPU加速
                    //     },
                    // },
                    arrow,
                    {
                        name: 'arrow',
                        options: {
                            padding: 5,
                        },
                    },
                    flip,
                    {
                        name: 'flip',
                        options: {
                            fallbackPlacements: ['top', 'top-start', 'top-end', 'bottom', 'bottom-start', 'bottom-end'],
                        },
                    },
                    offset,
                    {
                        name: 'offset',
                        options: {
                            // offset: [0, vo.tooltipPlacementDist], //[Skidding, Distance]
                            // offset: [0, 5], //因popperjs會自動調位置, 故得通過callback函數處理指定位置時的偏移量
                            offset: ({ placement, reference, popper }) => {
                                // console.log('offset', placement, reference, popper, vo.tooltipPlacementDist)
                                // if (placement === 'bottom-start' || placement === 'bottom' || placement === 'bottom-end') {
                                //     return [0, vo.tooltipPlacementDist]
                                // }
                                // else if (placement === 'top-start' || placement === 'top' || placement === 'top-end') {
                                //     return [0, vo.tooltipPlacementDist]
                                // }
                                // else if (placement === 'left-start' || placement === 'left' || placement === 'left-end') {
                                //     return [0, vo.tooltipPlacementDist]
                                // }
                                // else if (placement === 'right-start' || placement === 'right' || placement === 'right-end') {
                                //     return [0, vo.tooltipPlacementDist]
                                // }
                                // else {
                                //     return []
                                // }
                                return [0, numOr(vo.tooltipPlacementDist, 5)] //[Skidding, Distance]
                            },
                        },
                    },
                    hide,
                ],
            }
            vo.popperInstance = createPopper(divTrigger, divContent, opt)
            // console.log('popperInstance', vo.popperInstance)

        },

        updatePopper: function(msg) {
            //console.log('methods updatePopper', msg)

            let vo = this

            //check
            if (!vo.editable) {
                return
            }

            //update
            if (vo.popperInstance) {
                vo.popperInstance.update()
            }

            //recheckResize, 事件待送期間尺寸又變者, 於恢復為所報之尺寸後再處理一次
            recheckResize(vo, 'popper', msg, () => {
                vo.updatePopper()
            })

            // //emit
            // vo.$emit('resize', msg)

        },

        hidePopper: function(from) {
            // console.log('methods hidePopper', from, this.mmkey)

            let vo = this

            //check
            if (vo.popperInstance) {

                //destroy
                vo.popperInstance.destroy()
                vo.popperInstance = null

            }

        },

    },
}
</script>

<style scoped>
.ts {
    transition:all 0.3s;
}
.bs {
    box-shadow: 0px 2px 4px -1px rgb(0 0 0 / 20%), 0px 4px 5px 0px rgb(0 0 0 / 14%), 0px 1px 10px 0px rgb(0 0 0 / 12%);
}
.WPopperFix[data-popper-reference-hidden] {
    visibility: hidden;
    pointer-events: none;
}
.arrow,
.arrow::before {
    position: absolute;
    width: 5px;
    height: 5px;
    background: inherit;
}
.arrow {
    visibility: hidden;
}
.arrow::before {
    visibility: visible;
    content: '';
    transform: rotate(45deg);
}
/* .arrow::after {
    content: "";
    position: absolute;
    top: 100%;
    left: 50%;
    margin-left: -5px;
    border-width: 5px;
    border-style: solid;
    border-color: black transparent transparent transparent;
} */
</style>
