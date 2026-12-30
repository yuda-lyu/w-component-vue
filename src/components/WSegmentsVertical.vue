<template>
    <div :style="`width:${useWidth}px; height:${useHeight}px;`">

        <div :style="`padding:${paddingTop}px ${paddingRight}px ${paddingBottom}px ${paddingLeft}px;`">

            <!-- plot區, 寬度內要含左側垂直線軸之邊線1px(useTextWidthMax亦按此扣除), 故須box-sizing:border-box -->
            <div :style="`position:relative; width:${plotWidth}px; height:${plotHeight}px; border-left:1px solid ${useAxisColor}; box-sizing:border-box;`">

                <div
                    :style="`position:absolute; top:50%; left:0%; color:${useTitleColor}; font-size:${titleFontSize}; text-align:center; transform-origin:center; transform:translate(-50%,-50%) rotate(-90deg) translateY(${useTitleShift}px);`"
                    v-if="title"
                >
                    <div>{{title}}</div>
                    <!-- <div>{{titleSub}}</div> -->
                </div>

                <div
                    :style="`position:absolute; top:${l.y}px; left:0px; transform:translate( calc( ${getLabelShift(l.align)} ), -50% );`"
                    :key="'label'+kl"
                    v-for="(l,kl) in useLabelsLocs"
                >
                    <div :style="`color:${useTickLabelColor}; font-size:${tickLabelFontSize};`">
                        {{l.label}}
                    </div>
                </div>

                <!-- 刻度, 絕對定位之包含塊原點在垂直線軸(1px)之右緣, 故left需再左推1px, 使刻度以線軸為中心左右各tickSize -->
                <div
                    :style="`position:absolute; top:${l.y}px; left:-${useTickSize+1}px;`"
                    :key="'tick'+kl"
                    v-for="(l,kl) in useLabelsLocs"
                >
                    <div :style="`width:${useTickSize*2+1}px; border-top:1px solid ${useTickColor};`"></div>
                </div>

                <!-- 區塊, 與刻度同規則: 以垂直線軸為中心左右各segmentSize, 總寬segmentSize*2+1(含邊框, 故須box-sizing:border-box) -->
                <!-- 附popup時另包一層定位div, 區塊本身即為WPopup之驅動區, 彈窗才會錨定於該區塊而非plot區左上角 -->
                <!-- 定位div須用display:flex, 因WPopup根元素為display:inline-block, 於行內脈絡下較矮之區塊會被行框基線往下推擠 -->
                <template v-if="segmentWithPopup">
                    <div
                        :style="`position:absolute; top:${s.y}px; left:-${useSegmentSize+1}px; display:flex;`"
                        :key="'sample-block'+s.index"
                        v-for="s in useSamplesLocs"
                    >
                        <!-- placement為right-start, 使彈窗出現於區塊右側且上緣對齊區塊上緣(即起始刻度線) -->
                        <WPopup
                            :isolated="true"
                            :placement="'right-start'"
                            :labelContent="labelContentForSegment"
                            :cmpZIndex="cmpZIndex"
                        >

                            <template v-slot:trigger>
                                <div
                                    :style="`width:${useSegmentSize*2+1}px; height:${s.height}px; box-sizing:border-box; ${getSegmentBackground(s.index)} ${getSegmentBorder(s.index)} ${useSegmentCursor}`"
                                    @click="(ev)=>{clickSegment(ev,s.data)}"
                                ></div>
                            </template>

                            <template v-slot:content>
                                <slot
                                    name="segment-popup"
                                    :item="s.data"
                                    :index="s.index"
                                ></slot>
                            </template>

                        </WPopup>
                    </div>
                </template>
                <template v-else>
                    <div
                        :style="`position:absolute; top:${s.y}px; left:-${useSegmentSize+1}px; width:${useSegmentSize*2+1}px; height:${s.height}px; box-sizing:border-box; ${getSegmentBackground(s.index)} ${getSegmentBorder(s.index)} ${useSegmentCursor}`"
                        :key="'sample-block'+s.index"
                        v-for="s in useSamplesLocs"
                        @click="(ev)=>{clickSegment(ev,s.data)}"
                    >
                    </div>
                </template>

                <div :style="`position:absolute; top:0px; left:0px; transform:translateX(-${paddingLeft}px);`">
                    <slot
                        name="support-left"
                        :convertValueToY="convertValueToY"
                    ></slot>
                </div>

                <div :style="`position:absolute; top:0px; left:${useTickOuter}px;`">
                    <slot
                        name="support-right"
                        :convertValueToY="convertValueToY"
                    ></slot>
                </div>

                <div
                    :style="`position:absolute; top:${s.yc}px; left:${useTextShift}px;`"
                    :key="'sample-text'+s.index"
                    v-for="s in useSamplesLocs"
                >

                    <!-- 內容區依照定位點垂直置中 -->
                    <div style="position:relative;">
                        <!-- 內容有傳高度100%才有辦法top:-50%依照定位點再置中 -->
                        <div style="position:absolute; top:-50%; left:0px; height:100%;">
                            <!-- 靠display:flex與align-items:center置中並把高度100%傳出 -->
                            <div style="display:flex; align-items:center; height:100%;">

                                <slot
                                    name="text"
                                    :item="s.data"
                                    :index="s.index"
                                >

                                    <template v-if="textWithPopup">

                                        <!-- 使用display:flex去除WPopup內display:inline-block導致間隙 -->
                                        <div :style="`display:flex;`">

                                            <WPopup
                                                :isolated="true"
                                                :labelContent="labelContentForText"
                                                :cmpZIndex="cmpZIndex"
                                            >

                                                <template v-slot:trigger>
                                                    <div
                                                        :style="`display:flex; ${useTextCursor}`"
                                                        @click="(ev)=>{clickText(ev,s.data)}"
                                                    >

                                                        <!-- 三角形 -->
                                                        <div :style="`width:0; height:0; border-top:${useTextTriangularSizeHalf}px solid transparent; border-right:${useTextTriangularSizeHalf*useTextTriangularRatio}px solid ${useTextBackgroundColor}; border-bottom:${useTextTriangularSizeHalf}px solid transparent;`"></div>

                                                        <!-- 文字區, 寬度內要含padding, 故須box-sizing:border-box -->
                                                        <div :style="`padding-right:5px; max-width:${useTextWidthMax}px; box-sizing:border-box; background:${useTextBackgroundColor};`">
                                                            <div :style="`height:100%; display:flex; align-items:center;`">
                                                                <div
                                                                    :style="`color:${useTextColor}; font-size:${textFontSize}; white-space:nowrap; text-overflow:ellipsis; overflow:hidden;`"
                                                                    :title="s.text"
                                                                >
                                                                    {{s.text}}
                                                                </div>
                                                            </div>
                                                        </div>

                                                    </div>
                                                </template>

                                                <template v-slot:content>
                                                    <slot
                                                        name="text-popup"
                                                        :item="s.data"
                                                        :index="s.index"
                                                    ></slot>
                                                </template>

                                            </WPopup>

                                        </div>

                                    </template>
                                    <template v-else>

                                        <div
                                            :style="`display:flex; ${useTextCursor}`"
                                            @click="(ev)=>{clickText(ev,s.data)}"
                                        >

                                            <!-- 三角形 -->
                                            <div :style="`width:0; height:0; border-top:${useTextTriangularSizeHalf}px solid transparent; border-right:${useTextTriangularSizeHalf*useTextTriangularRatio}px solid ${useTextBackgroundColor}; border-bottom:${useTextTriangularSizeHalf}px solid transparent;`"></div>

                                            <!-- 文字區, 寬度內要含padding, 故須box-sizing:border-box -->
                                            <div :style="`padding-right:5px; max-width:${useTextWidthMax}px; box-sizing:border-box; background:${useTextBackgroundColor};`">
                                                <div :style="`height:100%; display:flex; align-items:center;`">
                                                    <div
                                                        :style="`color:${useTextColor}; font-size:${textFontSize}; white-space:nowrap; text-overflow:ellipsis; overflow:hidden;`"
                                                        :title="s.text"
                                                    >
                                                        {{s.text}}
                                                    </div>
                                                </div>
                                            </div>

                                        </div>

                                    </template>

                                </slot>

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
import each from 'lodash-es/each.js'
import filter from 'lodash-es/filter.js'
import map from 'lodash-es/map.js'
import isNumber from 'lodash-es/isNumber.js'
import min from 'lodash-es/min.js'
import max from 'lodash-es/max.js'
import size from 'lodash-es/size.js'
import groupBy from 'lodash-es/groupBy.js'
import values from 'lodash-es/values.js'
import isestr from 'wsemi/src/isestr.mjs'
import isfun from 'wsemi/src/isfun.mjs'
import isobj from 'wsemi/src/isobj.mjs'
import replace from 'wsemi/src/replace.mjs'
import WPopup from './WPopup.vue'
import parseSpace from '../js/parseSpace.mjs'
import parseDirection from '../js/parseDirection.mjs'
import convertColor from '../js/convertColor.mjs'
import cssUrl from '../js/cssUrl.mjs'
import numOr from '../js/numOr.mjs'
import emitImageError from '../js/emitImageError.mjs'


/**
 * @vue-prop {Array} [items=[]] 輸入項目的物件陣列，起始值或結束值非有效數字之項目不繪製(區塊、刻度、標籤、文字)且不計入範圍，其他項目之索引不變，預設[]
 * @vue-prop {Number} [width=230] 輸入組件寬度數字，單位為px，預設230
 * @vue-prop {Number} [height=600] 輸入組件寬度數字，單位為px，預設600
 * @vue-prop {Object} [paddingStyle={top:10,bottom:10,left:50,right:0}] 輸入內寬距離設定物件，可用鍵值為v、h、left、right、top、bottom，v代表同時設定top與bottom，h代表設定left與right，若有重複設定時後面鍵值會覆蓋前面，各鍵值為寬度數字，但因組件無法自動計算text寬度故right無效。單位為px，預設{top:10,bottom:10,left:50,right:0}
 * @vue-prop {String} [keyValueStart='valueStart'] 輸入項目物件存放起始值之欄位字串，預設'valueStart'
 * @vue-prop {String} [keyValueEnd='valueEnd'] 輸入項目物件存放結束值之欄位字串，預設'valueEnd'
 * @vue-prop {String} [keyText='text'] 輸入項目物件存放顯示文字之欄位字串，預設'text'
 * @vue-prop {Number} [valueMin=null] 輸入項目陣列內全部值之最小值數字，非有效數字時由項目推算，仍無法取得時不繪製刻度與標籤，預設null
 * @vue-prop {Number} [valueMax=null] 輸入項目陣列內全部值之最大值數字，非有效數字時由項目推算，仍無法取得時不繪製刻度與標籤，預設null
 * @vue-prop {String} [title=''] 輸入軸標題文字字串，可選'left'與'right'，預設''
 * @vue-prop {String} [titleColor='#444'] 輸入軸標題文字顏色字串，預設'#444'
 * @vue-prop {String} [titleFontSize='1rem'] 輸入軸標題文字字型大小字串，預設'1rem'
 * @vue-prop {Number} [titleShift=null] 輸入軸標題與左側軸距離數字，單位為px，若給null則自動使用值為-paddingStyle.left+12，預設null
 * @vue-prop {String} [alignStart='left'] 輸入項目起始值刻度文字對齊字串，可選'left'與'right'，預設'left'
 * @vue-prop {String} [alignEnd='right'] 輸入項目結束值刻度文字對齊字串，可選'left'與'right'，預設'right'
 * @vue-prop {Function} [funFormatTickValue=null] 輸入處理項目數據之刻度值用以顯示函數，預設null
 * @vue-prop {String} [axisColor='#666'] 輸入軸顏色字串，預設'#666'
 * @vue-prop {String} [tickColor='#666'] 輸入刻度顏色字串，預設'#666'
 * @vue-prop {Number} [tickSize=5] 輸入刻度尺寸(為單側寬度)數字，單位為px，預設5
 * @vue-prop {String} [tickLabelColor='#666'] 輸入刻度文字顏色字串，預設'#666'
 * @vue-prop {String} [tickLabelFontSize='0.7rem'] 輸入刻度文字字型大小字串，預設'0.7rem'
 * @vue-prop {Boolean} [segmentWithPopup=false] 輸入區塊是否可點擊顯示popup彈窗布林值，彈窗內容由slot之segment-popup提供，預設false
 * @vue-prop {String} [segmentBackgroundType='color'] 輸入區塊背景類型字串，可選'color'或'image'，預設'color'
 * @vue-prop {String} [segmentBackgroundImage=''] 輸入區塊背景圖片字串，通過background-image:url(...)設定，預設''
 * @vue-prop {Function} [funSegmentBackgroundImage=null] 輸入處理項目數據之區塊背景圖片函數，預設null
 * @vue-prop {String} [segmentBackgroundImageSize='75%'] 輸入區塊背景圖片尺寸字串，預設'75%'
 * @vue-prop {String} [segmentBackgroundColor='#FFB74D'] 輸入區塊背景顏色字串，預設'#FFB74D'
 * @vue-prop {Function} [funSegmentBackgroundColor=null] 輸入處理項目數據之區塊背景函數，預設null
 * @vue-prop {String|Object} [segmentBorderColor='#FB8C00'] 輸入區塊邊框顏色字串或物件，給予物件時可用鍵值為v、h、left、right、top、bottom，v代表同時設定top與bottom，h代表設定left與right，預設'#FB8C00'
 * @vue-prop {Function} [funSegmentBorderColor=null] 輸入處理項目數據之區塊邊框函數，預設null
 * @vue-prop {Number} [segmentSize=3] 輸入區塊尺寸(為單側寬度，不含垂直線軸)數字，區塊以垂直線軸為中心左右各segmentSize，含線軸之總寬為segmentSize*2+1，單位為px，預設3
 * @vue-prop {Boolean} [segmentCanClick=false] 輸入區塊是否可點擊布林值，預設false
 * @vue-prop {Boolean} [textWithPopup=false] 輸入項目文字是否可點擊顯示popup彈窗布林值，彈窗內容由slot之text-popup提供，預設false
 * @vue-prop {String} [textFontSize='0.7rem'] 輸入項目文字區之文字字型大小字串，預設'0.7rem'
 * @vue-prop {String} [textColor='#222'] 輸入項目文字區之文字顏色字串，預設'#222'
 * @vue-prop {String} [textBackgroundColor='#ddd'] 輸入項目文字區之背景顏色字串，預設'#ddd'
 * @vue-prop {Number} [textTriangularSize=15] 輸入項目文字區之箭頭長度數字，單位為px，若textTriangularSize/textTriangularRatio*2小於項目文字區高度時則會破圖，預設15
 * @vue-prop {Number} [textTriangularRatio=1.5] 輸入項目文字區之箭頭長寬比值數字，若textTriangularSize/textTriangularRatio*2小於項目文字區高度時則會破圖，預設1.5
 * @vue-prop {Number} [textShift=null] 輸入項目文字區與左側軸距離數字，單位為px，若給null則自動使用值為1+segmentSize+paddingStyle.left，預設null
 * @vue-prop {Boolean} [textCanClick=false] 輸入項目文字是否可點擊布林值，預設false
 * @vue-prop {String} [labelContentForSegment=null] 輸入針對區塊之popup彈窗teleport至body內之內容div所給予之wtlp屬性值字串，供查找使用，預設null
 * @vue-prop {String} [labelContentForText=null] 輸入針對項目文字之popup彈窗teleport至body內之內容div所給予之wtlp屬性值字串，供查找使用，預設null
 * @vue-prop {Number} [cmpZIndex=2000] 輸入彈窗使用z-index之基準數字，實際z-index為本數字加上顯示順序層級，與WDialog共用同一層級池並同基準值，後顯示者z-index必大於先顯示者，預設2000
 * @vue-event {Error} error 區塊背景圖片無法載入時發射，第一參數為Error物件，其message不含網址，第二參數為{ url }，url為該圖片網址；數個區塊使用同一網址者只發射一次，其後不再使用該網址而又改回者重新計算；畫面不變；父元件未監聽此事件時，改以console.error輸出一行錯誤訊息
 */
export default {
    components: {
        WPopup,
    },
    props: {
        items: {
            type: Array,
            default: () => [],
        },
        width: {
            type: Number,
            default: 230,
        },
        height: {
            type: Number,
            default: 600,
        },
        paddingStyle: {
            type: Object,
            default: () => {
                return {
                    top: 10,
                    right: 0, //因無法自動計算text寬度, 故right無效
                    bottom: 10,
                    left: 50,
                }
            },
        },
        keyValueStart: {
            type: String,
            default: 'valueStart',
        },
        keyValueEnd: {
            type: String,
            default: 'valueEnd',
        },
        keyText: {
            type: String,
            default: 'text',
        },
        valueMin: {
            type: Number,
            default: null,
        },
        valueMax: {
            type: Number,
            default: null,
        },
        title: {
            type: String,
            default: '',
        },
        titleColor: {
            type: String,
            default: '#444',
        },
        titleFontSize: {
            type: String,
            default: '1rem',
        },
        titleShift: {
            type: Number,
            default: null,
        },
        alignStart: {
            type: String,
            default: 'left',
        },
        alignEnd: {
            type: String,
            default: 'right',
        },
        funFormatTickValue: {
            type: Function,
            default: null,
        },
        axisColor: {
            type: String,
            default: '#666',
        },
        tickColor: {
            type: String,
            default: '#666',
        },
        tickSize: {
            type: Number,
            default: 5,
        },
        tickLabelColor: {
            type: String,
            default: '#666',
        },
        tickLabelFontSize: {
            type: String,
            default: '0.7rem',
        },
        segmentBackgroundType: {
            type: String,
            default: 'color', //color image
        },
        segmentBackgroundColor: {
            type: String,
            default: '#FFB74D',
        },
        funSegmentBackgroundColor: {
            type: Function,
            default: null,
        },
        segmentBackgroundImage: {
            type: String,
            default: '',
        },
        funSegmentBackgroundImage: {
            type: Function,
            default: null,
        },
        segmentBackgroundImageSize: {
            type: String,
            default: '75%',
        },
        segmentBorderColor: {
            type: [String, Object],
            default: '#FB8C00',
        },
        funSegmentBorderColor: {
            type: Function,
            default: null,
        },
        segmentSize: {
            type: Number,
            default: 3,
        },
        textWithPopup: {
            type: Boolean,
            default: false,
        },
        textFontSize: {
            type: String,
            default: '0.7rem',
        },
        textColor: {
            type: String,
            default: '#222',
        },
        textBackgroundColor: {
            type: String,
            default: '#ddd',
        },
        textTriangularSize: {
            type: Number,
            default: 15,
        },
        textTriangularRatio: {
            type: Number,
            default: 1.5,
        },
        textShift: {
            type: Number,
            default: null,
        },
        textCanClick: {
            type: Boolean,
            default: false,
        },
        segmentCanClick: {
            type: Boolean,
            default: false,
        },
        segmentWithPopup: {
            type: Boolean,
            default: false,
        },
        labelContentForText: {
            type: String,
            default: null,
        },
        labelContentForSegment: {
            type: String,
            default: null,
        },
        cmpZIndex: {
            type: Number,
            default: 2000, //與WDialog之dialogZIndex同基準值, 因內部WPopup與其共用'dialog+popup'層級池
        },
    },
    data: function() {
        return {
        }
    },
    created: function() {
        this.___segmentImages___ = new Map() //使用中之區塊背景圖片網址 → 供偵測之圖片元素; 不宣告於data使其為非響應式
    },
    mounted: function() {
        this.checkSegmentImages()
    },
    beforeDestroy: function() {
        this.releaseSegmentImages([])
    },
    watch: {
        useSegmentImages: function() {
            this.checkSegmentImages()
        },
    },
    computed: {

        //useSegmentImages, 使用中之區塊背景圖片網址, 不重複, 未給予者不列入
        useSegmentImages: function() {
            let vo = this
            if (vo.segmentBackgroundType !== 'image') {
                return []
            }
            let imgs = new Set()
            each(vo.useSamplesLocs, (s) => {
                try {
                    imgs.add(vo.getSegmentBackgroundImage(s.index))
                }
                catch (err) {} //處理函數拋錯者, 於繪製時已由Vue輸出
            })
            return filter([...imgs], isestr)
        },

        useWidth: function() {
            return numOr(this.width, 230)
        },

        useHeight: function() {
            return numOr(this.height, 600)
        },

        useTickSize: function() {
            return numOr(this.tickSize, 5)
        },

        useSegmentSize: function() {
            return numOr(this.segmentSize, 3)
        },

        useTextTriangularSize: function() {
            return numOr(this.textTriangularSize, 15)
        },

        useTextTriangularRatio: function() {
            return numOr(this.textTriangularRatio, 1.5)
        },

        paddingFormat: function() {
            let vo = this

            //parseSpace
            let cs = parseSpace(vo.paddingStyle, { returnObj: true })
            // console.log('paddingFormat', JSON.stringify(cs))

            return cs
        },

        paddingTop: function() {
            let vo = this

            return get(vo, 'paddingFormat.top', 0)
        },

        paddingRight: function() {
            let vo = this

            return get(vo, 'paddingFormat.right', 0)
        },

        paddingBottom: function() {
            let vo = this

            return get(vo, 'paddingFormat.bottom', 0)
        },

        paddingLeft: function() {
            let vo = this

            return get(vo, 'paddingFormat.left', 0)
        },

        plotWidth: function() {
            let vo = this

            let pw = vo.useWidth - vo.paddingLeft - vo.paddingRight
            // console.log('vo.width', vo.width)
            // console.log('vo.paddingLeft', vo.paddingLeft)
            // console.log('vo.paddingRight', vo.paddingRight)
            // console.log('pw', pw)
            pw = Math.max(pw, 0)
            // console.log('pw2', pw)

            return pw
        },

        plotHeight: function() {
            let vo = this

            let ph = vo.useHeight - vo.paddingTop - vo.paddingBottom
            ph = Math.max(ph, 0)

            return ph
        },

        useTextTriangularSizeHalf: function() {
            let vo = this
            let s = vo.useTextTriangularSize
            let r = vo.useTextTriangularRatio
            let t = s / r
            // console.log('useTextTriangularSizeHalf', t)
            return t
        },

        useAlignStart: function() {
            let vo = this

            let c = vo.alignStart
            if (c !== 'left' && c !== 'right') {
                c = 'left'
            }

            return c
        },

        useAlignEnd: function() {
            let vo = this

            let c = vo.alignEnd
            if (c !== 'left' && c !== 'right') {
                c = 'right'
            }

            return c
        },

        useItemsOri: function() {
            let vo = this

            let rs = []
            each(vo.items, (v, k) => {

                //vs
                let vsOri = get(v, vo.keyValueStart, '')
                let vs = numOr(vsOri, null)
                if (vs === null) {
                    console.log(`value[${vsOri}] at items[${k}].${vo.keyValueStart} is not a number`)
                }

                //ve
                let veOri = get(v, vo.keyValueEnd, '')
                let ve = numOr(veOri, null)
                if (ve === null) {
                    console.log(`value[${veOri}] at items[${k}].${vo.keyValueEnd} is not a number`)
                }

                //t
                let t = get(v, vo.keyText, '')
                if (!isestr(t)) {
                    t = ''
                }

                //push, 無效項只帶標記而不剔除, 使長度與索引同items
                rs.push({
                    index: k,
                    valid: vs !== null && ve !== null,
                    valueStart: vs,
                    valueEnd: ve,
                    text: t,
                    data: v,
                })

            })
            // console.log('useItemsOri', rs)

            return rs
        },

        vsve: function() {
            let vo = this

            let its = filter(vo.useItemsOri, 'valid')
            let tvs = map(its, 'valueStart')
            let tve = map(its, 'valueEnd')

            return [...tvs, ...tve]
        },

        useValueMin: function() {
            let vo = this

            //無有效項目時min為undefined, 代表無法取得
            let r = numOr(vo.valueMin, min(vo.vsve))
            // console.log('useValueMin', r)

            return r
        },

        useValueMax: function() {
            let vo = this

            //無有效項目時max為undefined, 代表無法取得
            let r = numOr(vo.valueMax, max(vo.vsve))
            // console.log('useValueMax', r)

            return r
        },

        hasValueRange: function() {
            let vo = this

            //任一端無法取得時, 值無從換算位置
            return isNumber(vo.useValueMin) && isNumber(vo.useValueMax)
        },

        userValueRange: function() {
            let vo = this

            let r = vo.useValueMax - vo.useValueMin

            return r
        },

        useItems: function() {
            let vo = this

            //rs
            let rs = []
            each(vo.useItemsOri, (v) => {

                //check, 無效項照列
                if (!v.valid) {
                    rs.push(v)
                    return true //跳下一個
                }

                let vs = v.valueStart
                vs = Math.min(Math.max(vs, vo.useValueMin), vo.useValueMax)
                let ve = v.valueEnd
                ve = Math.min(Math.max(ve, vo.useValueMin), vo.useValueMax)
                rs.push({
                    ...v,
                    valueStart: vs,
                    valueEnd: ve,
                })
            })
            // console.log('useItems', rs)

            return rs
        },

        useLabels: function() {
            let vo = this

            //check
            if (!vo.hasValueRange) {
                return []
            }

            let rs = []
            each(filter(vo.useItems, 'valid'), (v) => {
                rs.push({
                    value: v.valueStart,
                    align: vo.useAlignStart,
                })
                rs.push({
                    value: v.valueEnd,
                    align: vo.useAlignEnd,
                })
            })
            // console.log('useLabels rs', rs)

            //merge
            let rmin = {
                value: vo.useValueMin,
                align: vo.useAlignStart,
            }

            let rmax = {
                value: vo.useValueMax,
                align: vo.useAlignEnd,
            }
            rs = [
                rmin,
                ...rs,
                rmax,
            ]

            //若出現重複值, 且align剛好相反, 則取align=left者
            let gs = groupBy(rs, 'value')
            // console.log('gs', gs)
            let rst = []
            each(gs, (vs) => {
                // console.log(size(vs), vs)
                if (size(vs) === 1) {
                    rst.push(vs[0])
                    // console.log('vs[0]', vs[0])
                }
                else { //vs.length>1
                    let gvs = groupBy(vs, 'align')
                    // console.log('groupBy rs', gvs)
                    gvs = values(gvs)
                    // console.log('values gvs', gvs)
                    if (size(gvs) === 1) {
                        //只有1種align
                        rst.push(gvs[0][0])
                        // console.log('gvs[0][0]', gvs[0][0])
                    }
                    else { //gvs.length>1
                        //2種align, 直接生成align=left項目
                        let r = {
                            value: vs[0].value, //取組內原值, groupBy之鍵為字串
                            align: 'left',
                        }
                        rst.push(r)
                        // console.log('r', r)
                    }
                }
            })
            rs = rst
            // console.log('useLabels 剔除重複值', rs)

            return rs
        },

        useLabelsLocs: function() {
            let vo = this

            //locs
            let locs = map(vo.useLabels, (v) => {

                //y
                let y = vo.convertValueToY(v.value)

                //label
                let label = v.value
                if (isfun(vo.funFormatTickValue)) {
                    label = vo.funFormatTickValue(v.value)
                }

                //r
                let r = {
                    y,
                    align: v.align,
                    label,
                }

                return r
            })
            // console.log('useLabelsLocs', locs)

            return locs
        },

        useSamplesLocs: function() {
            let vo = this

            //locs, 只含有效項
            let locs = map(filter(vo.useItems, 'valid'), (v) => {

                //top
                let top = vo.convertValueToY(v.valueStart)

                //bottom
                let bottom = vo.convertValueToY(v.valueEnd)

                //r, height需含結束刻度線自身之1px, 使區塊上下緣邊框各自正好疊在起訖刻度線上,
                //且相鄰區塊(前者valueEnd等於後者valueStart)於交界處共用同一條1px邊框, 不會疊成2px
                let r = {
                    index: v.index,
                    y: top,
                    yc: (top + bottom) / 2,
                    height: bottom - top + 1,
                    text: v.text,
                    data: v.data,
                }

                return r
            })
            // console.log('useSamplesLocs', locs)

            return locs
        },

        useTitleColor: function() {
            let vo = this
            return convertColor(vo.titleColor)
        },

        useAxisColor: function() {
            let vo = this
            return convertColor(vo.axisColor)
        },

        useTickColor: function() {
            let vo = this
            return convertColor(vo.tickColor)
        },

        useTickLabelColor: function() {
            let vo = this
            return convertColor(vo.tickLabelColor)
        },

        useSegmentCursor: function() {
            let vo = this
            let b = vo.segmentWithPopup || vo.segmentCanClick
            return b ? 'cursor:pointer;' : ''
        },

        useTitleShift: function() {
            let vo = this

            //titleShift
            let titleShift = numOr(vo.titleShift, null)
            if (titleShift !== null) {
                return titleShift
            }

            //自動計算
            let s = -vo.paddingLeft + 12

            return s
        },

        useTickOuter: function() {
            let vo = this

            let s = vo.useTickSize
            s += 4

            return s
        },

        useTextShift: function() {
            let vo = this

            //textShift
            let textShift = numOr(vo.textShift, null)
            if (textShift !== null) {
                return textShift
            }

            //自動計算, 區塊右緣位於segmentSize處, 再留1px間距
            let s = 1 + vo.useSegmentSize
            if (vo.useAlignStart === 'right' || vo.useAlignEnd === 'right') {
                s += vo.paddingLeft
            }

            return s
        },

        useTextWidthMax: function() {
            let vo = this

            //w, 14.4是三角形理論寬度, -1是plot區左側為垂直線軸使用邊線1px
            let w = vo.plotWidth - vo.useTextShift - 14.4 - 1
            w = Math.max(w, 0)
            // console.log('vo.plotWidth', vo.plotWidth)
            // console.log('vo.useTextShift', vo.useTextShift)
            // console.log('w', w)

            return w
        },

        useTextColor: function() {
            let vo = this
            return convertColor(vo.textColor)
        },

        useTextBackgroundColor: function() {
            let vo = this
            return convertColor(vo.textBackgroundColor)
        },

        useTextCursor: function() {
            let vo = this
            let b = vo.textWithPopup || vo.textCanClick
            return b ? 'cursor:pointer;' : ''
        },

    },
    methods: {

        /**
         * 值轉為於plot區內之縱向位置，供插槽support-left與support-right使用
         *
         * @param {Number} v 輸入值數字
         * @returns {Number} 回傳位置數字，單位px；v非有效數字，或最小值與最大值任一無法取得時回傳NaN；最小值等於最大值時回傳0
         */
        convertValueToY: function(v) {
            let vo = this

            //check
            let t = numOr(v, null)
            if (t === null || !vo.hasValueRange) {
                return NaN
            }

            //check, 兩端相等時無從換算比例, 皆置於起點
            if (vo.userValueRange === 0) {
                return 0
            }

            let y = (t - vo.useValueMin) / vo.userValueRange * vo.plotHeight

            return y
        },

        getLabelShift: function(align) {
            let vo = this

            let t = ''
            if (align === 'left') {
                t = '-100% - '
            }
            let s = vo.useTickOuter
            let c = `${t}${s}px`

            return c
        },

        getSegmentBackground: function(k) {
            let vo = this

            let bg = ''
            if (vo.segmentBackgroundType === 'color') {
                bg = `background:${vo.getSegmentBackgroundColor(k)};`
            }
            else if (vo.segmentBackgroundType === 'image') {
                let segmentBackgroundImageSize = vo.segmentBackgroundImageSize
                segmentBackgroundImageSize = replace(segmentBackgroundImageSize, ';', '')
                bg = `background-image:${cssUrl(vo.getSegmentBackgroundImage(k))}; background-size:${segmentBackgroundImageSize}; background-repeat:repeat;`
            }
            else {
                throw new Error(`segmentBackgroundType[${vo.segmentBackgroundType}] need to set 'color' or 'image'`)
            }

            return bg
        },

        getSegmentBackgroundColor: function(k) {
            let vo = this

            //convertColor
            let c = convertColor(vo.segmentBackgroundColor)

            //check
            if (isfun(vo.funSegmentBackgroundColor)) {

                //item
                let item = get(vo, `useItems.${k}.data`, {})

                //funSegmentBackgroundColor
                c = vo.funSegmentBackgroundColor(item)

            }

            return c
        },

        getSegmentBackgroundImage: function(k) {
            let vo = this

            //img
            let img = vo.segmentBackgroundImage

            //check
            if (isfun(vo.funSegmentBackgroundImage)) {

                //item
                let item = get(vo, `useItems.${k}.data`, {})

                //funSegmentBackgroundImage
                img = vo.funSegmentBackgroundImage(item)

            }

            return img
        },

        //checkSegmentImages, 背景圖片無載入事件, 故另以圖片元素載入同一網址偵測; 使用中而已偵測者不重複
        checkSegmentImages: function() {
            let vo = this
            let kp = vo.___segmentImages___

            //releaseSegmentImages, 不再使用者
            vo.releaseSegmentImages(vo.useSegmentImages)

            each(vo.useSegmentImages, (url) => {

                //check
                if (kp.has(url)) {
                    return true //跳下一個
                }

                //img
                let img = new Image()
                img.onerror = () => {
                    emitImageError(vo, 'WSegmentsVertical', url)
                }
                img.src = url
                kp.set(url, img)

            })

        },

        //releaseSegmentImages, 解除不列於urls者之偵測, 其後無法載入亦不通知
        releaseSegmentImages: function(urls) {
            let kp = this.___segmentImages___
            each([...kp.keys()], (url) => {
                if (!urls.includes(url)) {
                    kp.get(url).onerror = null
                    kp.delete(url)
                }
            })
        },

        getSegmentBorder: function(k) {
            let vo = this

            //cv
            let cv = (color) => {

                //convertColor
                let c = convertColor(color)

                //check
                if (isfun(vo.funSegmentBorderColor)) {

                    //item
                    let item = get(vo, `useItems.${k}.data`, {})

                    //funSegmentBorderColor
                    c = vo.funSegmentBorderColor(item)

                }

                return c
            }

            let c
            if (isobj(vo.segmentBorderColor)) {
                let r = parseDirection(vo.segmentBorderColor, { def: '', type: 'text' })
                let cl = cv(r.left)
                let cr = cv(r.right)
                let ct = cv(r.top)
                let cb = cv(r.bottom)
                c = `border-left:1px solid ${cl}; border-right:1px solid ${cr}; border-top:1px solid ${ct}; border-bottom:1px solid ${cb};`
            }
            else {
                c = `border:1px solid ${cv(vo.segmentBorderColor)};`
            }

            return c
        },

        clickText: function(ev, item) {
            let vo = this

            //check
            if (!vo.textCanClick) {
                return
            }

            //msg
            let msg = {
                ev,
                item,
            }

            //emit
            vo.$emit('click-text', msg)

        },

        clickSegment: function(ev, item) {
            let vo = this

            //check
            if (!vo.segmentCanClick) {
                return
            }

            //msg
            let msg = {
                ev,
                item,
            }

            //emit
            vo.$emit('click-segment', msg)

        },

    }
}
</script>

<style scoped>
</style>
