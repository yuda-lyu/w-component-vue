<template>
    <div
        :style="`box-sizing:content-box;${hasX?' min-width:0;':''}`"
        v-domresize
        @domresize="resizePanel"
        @mouseenter="mouseEntering=true"
        @mouseleave="mouseEntering=false"
        :changeScrollTop="changeScrollTop"
        :changeScrollLeft="changeScrollLeft"
    >

        <!-- 計算nativeBarWidth, 需使用overflow:scroll否則firefox無法順利顯示右側捲軸 -->
        <div style="position:relative; width:0px; height:0px; opacity:0;">
            <div style="position:absolute; left:0; top:0;">
                <div ref="divDetect" tabindex="-1" style="width:50px; height:50px; overflow:scroll;">
                    <div style="width:100px; height:100px;"></div>
                </div>
            </div>
        </div>

        <!-- 含水平軸時(direction為'x'或'xy')外層須裁切上下左右並自成疊層環境(z-index:0), 使內容之z-index不蓋過自訂捲軸; 滾輪轉橫捲之監聽掛於外層, 涵蓋內容區與水平捲軸 -->
        <div
            :style="styleOuter"
            v-on="listenersOuter"
        >

            <!-- 加寬(含水平軸時併加高)divShell把原生捲軸推出外層裁切殼以隱藏之, 尺寸見computed styleShell -->
            <div
                ref="divShell"
                :style="styleShell"
                v-domresize
                @domresize="resizeShell"
                @scroll="scrollShell"
            >

                <!-- 偵測divContent尺寸: divShell高度由contentHeight設定, 內容於無DOM變動下改變高度(如圖片載入)時divShell尺寸不變而偵測不到 -->
                <!-- 容差須給0, 否則contentHeight(取整數offsetHeight)可停在差1px之舊值而面板少1px裁切內容: wsemi 1.9.8起預設容差內之同向逐px變化雖照常回報, 惟同向連續第11次(RUN_MAX)不判定以阻斷單向回授, 內容高度動畫恰於該步結束時末值不回報; 本元件之單向增長受viewHeightMax封頂(panelHeight), 不需該防護 -->
                <div
                    ref="divContent"
                    :style="styleContent"
                    v-dommutation
                    @dommutation="mutation"
                    v-domvisible
                    @domvisible="visible"
                    v-domresize="{tolerancePixel:0}"
                    @domresize="resizeContent"
                >
                    <slot></slot>
                </div>

            </div>

            <!-- isMobile時divBar仍要存在, 因通用檢測時才會有效, 故isMobile時需於移至右側之外 -->
            <div
                v-if="hasY"
                :style="`
                    position:absolute; top:0px; right:${isMobile?-8:0}px;
                    width:${contentHeightEff>0?8:0}px;
                    overflow-x:hidden;${hasX?' z-index:1;':''}
                `"
            >

                <!-- 自訂捲軸為原生可捲元素, 瀏覽器會使其可經Tab聚焦(Chromium之鍵盤可聚焦捲動容器、Firefox), 故帶tabindex=-1不為Tab停點(同原生捲軸); 鍵盤捲動經內容(divShell或其內可聚焦之元素), 滑鼠拖曳與點擊照舊 -->
                <div
                    ref="divBar"
                    class="sb"
                    tabindex="-1"
                    :style="`
                        width:8px; height:${barHeightY}px;
                        box-sizing:content-box;
                        overflow-x:hidden; overflow-y:auto;
                        opacity:${mouseEntering?barOpacityHover:barOpacity};
                        ${useBarColorVar}
                    `"
                    @scroll="scrollBar"
                >

                    <div :style="`width:1px; height:${barLengthY}px;`"></div>

                </div>

            </div>

            <!-- 水平捲軸, 同縱向為獨立之原生捲動元素並與divShell雙向同步; 兩軸皆可捲時兩捲軸皆讓出右下角, 見computed corner -->
            <div
                v-if="hasX"
                :style="`
                    position:absolute; left:0px; top:${barTopX}px; z-index:1;
                    width:calc( 100% - ${corner}px ); height:${contentWidthEff>0?8:0}px;
                    overflow:hidden;
                `"
            >

                <!-- 同divBar不在Tab順序; 覆蓋式捲軸(isMobile)時本捲軸置於外層裁切殼之外, 外層不可被捲動(見styleOuter)故聚焦亦不使內容位移 -->
                <div
                    ref="divBarX"
                    class="sb"
                    tabindex="-1"
                    :style="`
                        width:100%; height:8px;
                        box-sizing:content-box;
                        overflow-x:auto; overflow-y:hidden;
                        opacity:${mouseEntering?barOpacityHover:barOpacity};
                        ${useBarColorVar}
                    `"
                    @scroll="scrollBarX"
                >

                    <div :style="`width:${barLengthX}px; height:1px;`"></div>

                </div>

            </div>

        </div>

    </div>
</template>

<script>
import get from 'lodash-es/get.js'
import isEqual from 'lodash-es/isEqual.js'
import isNumber from 'lodash-es/isNumber.js'
// import cloneDeep from 'lodash-es/cloneDeep.js'
import waitFun from 'wsemi/src/waitFun.mjs'
import genID from 'wsemi/src/genID.mjs'
import debounce from 'wsemi/src/debounce.mjs'
import isestr from 'wsemi/src/isestr.mjs'
import domResize from '../js/domResize.mjs'
import recheckResize from '../js/recheckResize.mjs'
import domMutation from '../js/domMutation.mjs'
import domVisible from '../js/domVisible.mjs'
import supportsOverflowClip from '../js/supportsOverflowClip.mjs'
import getColorVar from '../js/getColorVar.mjs'
import numOr from '../js/numOr.mjs'


//自訂捲軸之粗細(px), 同.sb之樣式
let barThickness = 8

//各軸之設定: ref為自訂捲軸元素, prop為捲動值屬性, evName為回寫事件, from為scroll事件之來源, 其餘為非響應式實例欄位名(待套用之值、代號、是否遮蔽過尺寸偵測之回寫)
let AXES = {
    y: { ref: 'divBar', prop: 'scrollTop', evName: 'update:scrollTop', from: 'bar', wait: '___scrollTopWait___', tag: '___tagScrollTopNow___', held: '___scrollTopHeld___' },
    x: { ref: 'divBarX', prop: 'scrollLeft', evName: 'update:scrollLeft', from: 'barX', wait: '___scrollLeftWait___', tag: '___tagScrollLeftNow___', held: '___scrollLeftHeld___' },
}


//canScrollY, 元素是否尚可於d方向(正值向下)縱向捲動
function canScrollY(ele, d) {
    if (ele.scrollHeight <= ele.clientHeight || !/(auto|scroll)/.test(window.getComputedStyle(ele).overflowY)) {
        return false
    }
    return d < 0 ? ele.scrollTop > 0 : ele.scrollTop < ele.scrollHeight - ele.clientHeight - 1
}


//nearest, 一維之最近捲動位置: 可視範圍[s,s+v]已含[lo,hi]者不動, 否則移至可見之最近位置; 目標比可視範圍長者對齊其起點
function nearest(s, v, lo, hi) {
    if (lo < s) {
        return lo
    }
    if (hi > s + v) {
        return Math.min(hi - v, lo)
    }
    return s
}


/**
 * 捲動面板核心元件, 以原生可捲元素為殼並隱藏原生捲軸, 另以自訂細捲軸與殼雙向同步
 *
 * direction決定捲動軸向: 'y'(預設)為縱向, 高度隨內容並以viewHeightMax封頂; 'x'為水平, 寬度隨父層、高度隨內容(不套用viewHeightMax);
 * 'xy'為兩向, 寬度隨父層、高度以viewHeightMax封頂, 兩捲軸皆存在時讓出右下角。
 * 'x'與'xy'之內容寬度取其最大內容寬度(max-content, 不自動換行), 不足面板寬時撐滿面板寬。
 * 父層以內容寬度決定自身寬度者(如inline-block、絕對定位之未設寬度容器)須另給寬度; 本元件僅解除自身作為flex項目時之最小寬度(min-width:0)。
 * 水平軸之手勢: 觸控與觸控板橫滑為原生; 滑鼠滾輪於'x'預設轉為橫捲(見wheelToX), 於'xy'滾輪縱捲、Shift加滾輪橫捲(原生)。
 * 鍵盤: 自訂捲軸帶tabindex=-1, 不為Tab停點(同原生捲軸); 內容無可聚焦元素時內容殼為停點並可用方向鍵捲動, 內容有可聚焦元素時聚焦即捲入可見。
 * 外層裁切殼以overflow:clip(不支援之瀏覽器退回hidden)使焦點、scrollIntoView與錨點導向不致捲動它而令內容整體位移, 位移由內容殼吸收。
 *
 * @vue-prop {Number} [viewHeightMax=400] 輸入顯示區最大高度，單位為px，預設400；direction為'x'時不套用
 * @vue-prop {Number} [scrollTop=0] 輸入目前捲動值數字，預設0；direction為'x'時不套用
 * @vue-prop {Number} [scrollLeft=0] 輸入目前水平捲動值數字，預設0；direction為'y'時不套用
 * @vue-prop {String} [direction='y'] 輸入捲動軸向字串，可選'y'、'x'、'xy'，其他值視為'y'，預設'y'
 * @vue-prop {Object} [clipPadding={top:0,bottom:0}] 輸入水平或兩向時內容上下之預留邊距物件，使子元素之陰影不被裁切，鍵為top與bottom，單位為px，非有限非負數之值視為0；direction為'y'時不套用；左右需預留者請自行於內容加內距
 * @vue-prop {String} [barAt='content'] 輸入水平捲軸位置字串，'content'為置於內容下緣(clipPadding.bottom之上緣)並疊在內容之上，'panel'為面板最底，其他值視為'content'，預設'content'；面板有縱向溢出時一律置於面板最底
 * @vue-prop {Boolean} [wheelToX=true] 輸入direction為'x'時是否將滑鼠滾輪之縱向捲動轉為橫捲布林值，已達該方向盡頭或無橫向可捲時不攔截(由頁面接手)，預設true
 * @vue-prop {Number} [barOpacity=0.6] 輸入捲軸透明度數字，預設0.6
 * @vue-prop {Number} [barOpacityHover=1] 輸入滑鼠移入時捲軸透明度數字，預設1
 * @vue-prop {String} [barColor='rgba(0,0,0,0.3)'] 輸入捲軸顏色字串，縱橫捲軸同色，顯示時另乘barOpacity或barOpacityHover，未給或給空字串時為預設，深色底可給'rgba(255,255,255,0.6)'，預設'rgba(0,0,0,0.3)'
 * @vue-prop {String} [barColorHover=''] 輸入滑鼠移入時捲軸顏色字串，未給或給空字串時同barColor，預設''
 *
 * 事件: resize, mutation, visible, scroll(from為'shell'、'bar'或'barX'), change-infor, update:scrollTop, update:scrollLeft
 * 方法: scrollToElement(ele, opt) 將內容區之子元素捲入可見範圍, 回傳是否已處理布林值(ele非本面板內容區之子元素或面板未繪製時為false); 須於面板尺寸偵測完成後呼叫。opt.margin為{top,right,bottom,left}之預留距離(px, 非有限非負數視為0), 目標連同預留距離捲入可見, 供子元素之陰影不被裁切
 */
export default {
    directives: {
        domresize: domResize(),
        dommutation: domMutation(),
        domvisible: domVisible(),
    },
    components: {
    },
    props: {
        viewHeightMax: {
            type: Number,
            default: 400,
        },
        scrollTop: {
            type: Number,
            default: 0,
        },
        scrollLeft: {
            type: Number,
            default: 0,
        },
        direction: {
            type: String,
            default: 'y',
        },
        clipPadding: {
            type: Object,
            default: () => ({ top: 0, bottom: 0 }),
        },
        barAt: {
            type: String,
            default: 'content',
        },
        wheelToX: {
            type: Boolean,
            default: true,
        },
        barOpacity: {
            type: Number,
            default: 0.6,
        },
        barOpacityHover: {
            type: Number,
            default: 1,
        },
        barColor: {
            type: String,
            default: 'rgba(0,0,0,0.3)',
        },
        barColorHover: {
            type: String,
            default: '',
        },
    },
    data: function() {
        return {
            dbc: debounce(),

            nativeBarWidth: 16, //預設bar寬度, 先給大值避免初始化時會顯示原本bar條
            nativeBarHeight: 16, //水平原生捲軸厚度, 同上

            useEmitEvent: true, //是否可觸發事件
            mouseEntering: false,
            mouseLoc: '',

            viewHeight: 0, //外框區高度px
            contentHeight: 2, //內容區高度px, 一定要給>=2值(至少可能渲染2border)才能避免初始化無高度導致無法觸發後續事件
            viewWidth: 0, //可視區寬度px, 僅含水平軸時偵測
            contentWidth: 0, //可捲內容寬度px, 僅含水平軸時偵測

            ratio: 0,
            scrollInfor: null,

        }
    },
    computed: {

        dirEff: function() {
            let d = this.direction
            return (d === 'x' || d === 'xy') ? d : 'y'
        },

        hasX: function() {
            return this.dirEff !== 'y'
        },

        useBarColorVar: function() {
            //縱橫捲軸共用; 與預設色相同或未給時為空字串, 捲軸之行內樣式與未提供此prop時相同
            let vo = this
            let c = vo.barColor
            if (vo.mouseEntering && isestr(vo.barColorHover)) {
                c = vo.barColorHover
            }
            return getColorVar('--w-scrolly-bar-color', c, 'rgba(0,0,0,0.3)')
        },

        hasY: function() {
            return this.dirEff !== 'x'
        },

        barAtEff: function() {
            return this.barAt === 'panel' ? 'panel' : 'content'
        },

        padTop: function() {
            return numOr(get(this, 'clipPadding.top'), 0, { use: 'nonnegative' })
        },

        padBottom: function() {
            return numOr(get(this, 'clipPadding.bottom'), 0, { use: 'nonnegative' })
        },

        useScrollTop: function() {
            return numOr(this.scrollTop, 0)
        },

        useScrollLeft: function() {
            return numOr(this.scrollLeft, 0)
        },

        changeScrollTop: function () {
            //console.log('computed changeScrollTop')

            let vo = this

            //updateScrollTop
            if (vo.hasY) {
                vo.updateScrollTop(vo.useScrollTop)
            }

            return ''
        },

        changeScrollLeft: function () {
            let vo = this

            //不含水平軸時回傳null, 不於根元素加屬性
            if (!vo.hasX) {
                return null
            }

            //updateScrollLeft
            vo.updateScrollLeft(vo.useScrollLeft)

            return ''
        },

        useViewHeightMax: function() {
            return numOr(this.viewHeightMax, 400)
        },

        panelHeight: function () {
            //console.log('computed panelHeight')

            let vo = this

            if (!vo.hasY) {
                return vo.contentHeight
            }

            return Math.min(vo.contentHeight, vo.useViewHeightMax)
        },

        isMobile: function() {
            //console.log('computed isMobile')

            let vo = this

            return vo.nativeBarWidth <= 0
        },

        contentHeightEff: function() {
            let vo = this
            return Math.max(vo.contentHeight - vo.panelHeight, 0)
        },

        contentWidthEff: function() {
            let vo = this
            return vo.hasX ? Math.max(vo.contentWidth - vo.viewWidth, 0) : 0
        },

        //corner, 兩向且兩軸皆可捲時兩捲軸讓出之右下角邊長
        corner: function() {
            let vo = this
            if (!vo.hasX || !vo.hasY || vo.isMobile) {
                return 0
            }
            return (vo.contentWidthEff > 0 && vo.contentHeightEff > 0) ? barThickness : 0
        },

        barHeightY: function() {
            let vo = this
            return vo.corner > 0 ? Math.max(vo.panelHeight - vo.corner, 0) : vo.panelHeight
        },

        //捲軸內之撐開元素與捲軸本身同減corner, 使捲軸與殼之可捲範圍相同
        barLengthY: function() {
            let vo = this
            return vo.contentHeight - vo.corner
        },

        barLengthX: function() {
            let vo = this
            return Math.max(vo.contentWidth - vo.corner, 0)
        },

        barTopX: function() {
            let vo = this

            //覆蓋式捲軸(isMobile)時置於面板外由外層裁切, 同縱向捲軸
            if (vo.isMobile) {
                return vo.panelHeight
            }

            let bottom = Math.max(vo.panelHeight - barThickness, 0)
            if (vo.barAtEff === 'panel' || vo.contentHeightEff > 0) {
                return bottom
            }

            //內容下緣(預留區之上緣), 預留不足捲軸厚度時貼面板底部
            return Math.max(Math.min(vo.contentHeight - vo.padBottom, bottom), 0)
        },

        styleOuter: function() {
            let vo = this

            //外層只負責裁切, 不可被捲動: overflow:hidden之外層仍是捲動容器, 子孫被聚焦、scrollIntoView或錨點導向時瀏覽器會捲動它(覆蓋式捲軸置於其外, 原生捲軸被推出其外), 使內容整體位移且不復原; overflow:clip不是捲動容器, 任何路徑皆不能捲動它, 位移改由殼(divShell)吸收
            //display:flow-root使外層仍為區塊格式化脈絡(同hidden: 不與浮動元素重疊、不與子元素之邊距合併); 瀏覽器不支援clip時退回hidden(同先前, 外層可被捲動)
            let clip = supportsOverflowClip()

            if (!vo.hasX) {
                return clip ? `position:relative; width:100%; overflow-x:clip; display:flow-root;` : `position:relative; width:100%; overflow-x:hidden;`
            }
            return `position:relative; z-index:0; width:100%; height:${vo.panelHeight}px; ${clip ? 'overflow:clip; display:flow-root;' : 'overflow:hidden;'}`
        },

        styleShell: function() {
            let vo = this
            if (!vo.hasX) {
                return `position:relative; width:calc( 100% + ${vo.nativeBarWidth}px ); height:${vo.panelHeight}px; box-sizing:content-box; overflow-x:hidden; overflow-y:scroll;`
            }
            let h = vo.panelHeight + vo.nativeBarHeight
            if (!vo.hasY) {
                return `position:relative; z-index:0; width:100%; height:${h}px; box-sizing:content-box; overflow-x:scroll; overflow-y:hidden;`
            }
            return `position:relative; z-index:0; width:calc( 100% + ${vo.nativeBarWidth}px ); height:${h}px; box-sizing:content-box; overflow-x:scroll; overflow-y:scroll;`
        },

        styleContent: function() {
            let vo = this
            if (!vo.hasX) {
                return ``
            }
            //flow-root使子元素之邊距計入offsetHeight
            return `display:flow-root; width:max-content; min-width:100%; padding-top:${vo.padTop}px; padding-bottom:${vo.padBottom}px;`
        },

        listenersOuter: function() {
            let vo = this
            return (vo.dirEff === 'x' && vo.wheelToX !== false) ? { wheel: vo.wheelShell } : {}
        },

        viewTop: function() {
            let vo = this
            return vo.ratio * vo.contentHeightEff
        },

        viewBottom: function() {
            let vo = this
            return vo.viewTop + vo.useViewHeightMax
        },

    },
    watch: {

        dirEff: function() {
            let vo = this

            //切換軸向後清除非作用軸之捲動量並重新量測
            vo.$nextTick(() => {
                let divShell = vo.$refs.divShell
                if (!divShell) {
                    return
                }
                if (!vo.hasX) {
                    divShell.scrollLeft = 0
                }
                if (!vo.hasY) {
                    divShell.scrollTop = 0
                }
                if (vo.hasX) {
                    vo.updateContentSize()
                    vo.syncBars()
                }
            })

        },

    },
    methods: {

        getScrollKeys: function() {
            let vo = this
            let keys = []
            if (vo.hasY) {
                keys.push('y')
            }
            if (vo.hasX) {
                keys.push('x')
            }
            return keys
        },

        resizePanel: function(msg) {
            // console.log('methods resizePanel', msg)

            let vo = this

            //nativeBarWidth, nativeBarHeight
            let divDetect = get(vo, '$refs.divDetect')
            if (divDetect) {

                //save nativeBarWidth
                let w = divDetect.offsetWidth - divDetect.clientWidth
                if (vo.nativeBarWidth !== w) {
                    // console.log('resizePanel 需更新nativeBarWidth', w, '<-', vo.nativeBarWidth)
                    vo.nativeBarWidth = w
                }

                //save nativeBarHeight
                let h = divDetect.offsetHeight - divDetect.clientHeight
                if (vo.nativeBarHeight !== h) {
                    vo.nativeBarHeight = h
                }

            }

            //save
            if (vo.viewHeight !== msg.snew.offsetHeight) {
                // console.log('resizePanel 需更新viewHeight', msg.snew.offsetHeight, '<-', vo.viewHeight)
                vo.viewHeight = msg.snew.offsetHeight
            }

            //divShell
            let divShell = get(vo, '$refs.divShell')
            if (divShell) {

                //emit scrollTop與scrollLeft, 有待套用之值且與目前不同時不發出, 見emitScrollByResize
                vo.emitScrollByResize(divShell)

            }

            //emit
            vo.triggerEvent('resize', { ...msg, from: 'panel' })

        },

        updateContentSize: function() {
            let vo = this

            //divContent
            let divContent = get(vo, '$refs.divContent')
            if (!divContent) {
                return
            }

            //changed
            let changed = false

            //check, 若為隱藏則不偵測與更新
            if (divContent.offsetHeight !== 0 && vo.contentHeight !== divContent.offsetHeight) {
                // console.log('updateContentSize 需更新contentHeight', divContent.offsetHeight, '<-', vo.contentHeight)
                vo.contentHeight = divContent.offsetHeight
                changed = true
            }

            //check, 寬度僅含水平軸時偵測, 可視區寬為0(隱藏中)時不更新; 內容清空者照常更新使捲軸收起
            let divShell = get(vo, '$refs.divShell')
            if (vo.hasX && divShell && divShell.clientWidth > 0) {
                if (vo.contentWidth !== divShell.scrollWidth) {
                    vo.contentWidth = divShell.scrollWidth
                    changed = true
                }
                if (vo.viewWidth !== divShell.clientWidth) {
                    vo.viewWidth = divShell.clientWidth
                    changed = true
                }
            }

            //尺寸改變後捲軸之可捲範圍於重繪後才更新, 屆時對齊殼之捲動量
            if (changed && vo.hasX) {
                vo.$nextTick(() => {
                    vo.syncBars()
                })
            }

        },

        syncBars: function() {
            let vo = this

            //divShell
            let divShell = get(vo, '$refs.divShell')
            if (!divShell) {
                return
            }

            vo.getScrollKeys().forEach((key) => {
                let a = AXES[key]
                let divBar = vo.$refs[a.ref]
                if (divBar && divBar[a.prop] !== divShell[a.prop]) {
                    divBar[a.prop] = divShell[a.prop]
                }
            })

        },

        resizeShell: function(msg) {
            // console.log('methods resizeShell', msg)

            let vo = this

            //updateContentSize
            vo.updateContentSize()

            //divShell
            let divShell = get(vo, '$refs.divShell')
            if (divShell) {

                //emit scrollTop與scrollLeft, 有待套用之值且與目前不同時不發出, 見emitScrollByResize
                vo.emitScrollByResize(divShell)

            }

            //emit
            vo.triggerEvent('resize', { ...msg, from: 'shell' })

            //recheckResize, 事件待送期間尺寸又變者, 於恢復為所報之尺寸後再處理一次
            recheckResize(vo, 'shell', msg, vo.updateContentSize)

        },

        resizeContent: function(msg) {
            // console.log('methods resizeContent', msg)

            let vo = this

            //updateContentSize
            vo.updateContentSize()

            //updateRatio
            vo.updateRatio()

            //recheckResize, 事件待送期間尺寸又變者, 於恢復為所報之尺寸後再處理一次
            recheckResize(vo, 'content', msg, () => {
                vo.resizeContent(msg)
            })

        },

        mutation: function(msg) {
            // console.log('methods mutation', msg)

            let vo = this

            //updateContentSize
            vo.updateContentSize()

            //updateRatio
            vo.updateRatio()

            //emit
            vo.triggerEvent('mutation', { ...msg, from: 'content' })

        },

        visible: function(v) {
            // console.log('methods visible', v)

            let vo = this

            //updateContentSize
            vo.updateContentSize()

            //updateRatio
            vo.updateRatio()

            //emit
            vo.triggerEvent('visible', { visible: v, from: 'content' })

        },

        updateRatio: function() {
            // console.log('methods updateRatio')

            let vo = this

            //check
            if (!vo.$refs.divShell) { //於async中組件切換時還是有可能消失
                return
            }

            //ratio
            let ratio = 0
            if (vo.contentHeightEff > 0) {
                ratio = vo.$refs.divShell.scrollTop / vo.contentHeightEff
            }

            //save
            vo.ratio = ratio

        },

        // updateScrollTopByRatio: function(r) {
        //     // console.log('methods updateScrollTopByRatio', r)

        //     let vo = this

        //     //divShell
        //     let divShell = get(vo, '$refs.divShell')

        //     //check
        //     if (!divShell) {
        //         return
        //     }

        //     //divBar
        //     let divBar = get(vo, '$refs.divBar')

        //     //check
        //     if (!divBar) {
        //         return
        //     }

        //     //scrollTop
        //     let h = vo.contentHeight - vo.panelHeight
        //     let scrollTop = 0
        //     if (h > 0) {
        //         scrollTop = r * h
        //     }

        //     //update scrollTop
        //     vo.$refs.divShell.scrollTop = scrollTop
        //     vo.$refs.divBar.scrollTop = scrollTop

        // },

        emitScrollByResize: function(divShell) {
            // console.log('methods emitScrollByResize', divShell.scrollTop, divShell.scrollLeft)

            let vo = this

            vo.getScrollKeys().forEach((key) => {
                let a = AXES[key]

                //待套用之捲動值(見updateScrollPos)與目前divShell之值不同時, 目前值尚非父層給定者, 不可當成捲動值發出(首次渲染時divShell與捲軸尚未存在, 給定值須等待才能套用, 其間resizePanel與resizeShell會以未套用之目前值回寫父層, 蓋掉給定值), 並記錄有遮蔽, 待套用後見clearScrollWait
                let w = vo[a.wait]
                if (isNumber(w) && w !== divShell[a.prop]) {
                    vo[a.held] = true
                    return
                }

                //emit
                vo.$emit(a.evName, divShell[a.prop])

            })

        },

        clearScrollWait: function(key, value, changed) {
            // console.log('methods clearScrollWait', key, value, changed)

            let vo = this
            let a = AXES[key]

            //clear, 待套用之值不再持有, 並取出遮蔽記錄
            let held = vo[a.held]
            vo[a.wait] = null
            vo[a.held] = false

            //有發出被遮蔽且捲動值未改變(如內容不可捲動, 套用後被夾限而與原值相同, 不會有捲動事件)又與給定值不同時, 補發目前值使父層與實際一致(修前由被遮蔽之發出達成); 捲動值有改變者之後會有捲動事件, 不補發
            let divShell = vo.$refs.divShell
            if (held && !changed && divShell && divShell[a.prop] !== value) {
                vo.$emit(a.evName, divShell[a.prop])
            }

        },

        applyScrollWait: function() {
            let vo = this

            //套用全部軸之待套用值(同步一次完成, 使兩向時不因一軸先套用而令另一軸以未套用之值回寫)
            vo.getScrollKeys().forEach((key) => {
                let a = AXES[key]
                if (!vo[a.tag]) {
                    return
                }
                let value = vo[a.wait]

                //update
                let before = null
                let divShell = vo.$refs.divShell
                if (divShell) { //於async中組件切換時還是有可能消失
                    before = divShell[a.prop]
                    divShell[a.prop] = value
                }
                let divBar = vo.$refs[a.ref]
                if (divBar) { //於async中組件切換時還是有可能消失
                    divBar[a.prop] = value
                }

                //clear, 已套用
                let changed = divShell ? divShell[a.prop] !== before : false
                vo[a.tag] = null
                vo.clearScrollWait(key, value, changed)

            })

            //含水平軸時捲軸之可捲範圍可能尚未重繪而使寫入被夾限, 重繪後對齊
            if (vo.hasX) {
                vo.$nextTick(() => {
                    vo.syncBars()
                })
            }

        },

        updateScrollTop: function(scrollTop) {
            // console.log('methods updateScrollTop', scrollTop)
            this.updateScrollPos('y', scrollTop)
        },

        updateScrollLeft: function(scrollLeft) {
            // console.log('methods updateScrollLeft', scrollLeft)
            this.updateScrollPos('x', scrollLeft)
        },

        updateScrollPos: function(key, value) {
            let vo = this
            let a = AXES[key]

            //此次更新之代號, 於await之前取得並記於實例(刻意不宣告於data使其為非響應式), 供await之後比對; 首次渲染時divShell與捲軸尚未存在須等待, 期間較晚之更新(如掛載後隨即改scrollTop)已先完成, 較早之更新後到不得覆寫(以最後一次為準)
            let tag = genID()
            vo[a.tag] = tag

            //待套用之值, 記於實例(非響應式), 僅最後一次之更新持有, 套用後清除, 供emitScrollByResize判斷
            vo[a.wait] = value

            //isActive, 此軸是否仍啟用(等待期間direction可能改變)
            let isActive = () => key === 'x' ? vo.hasX : vo.hasY

            async function core() {

                //wait divShell與捲軸, 組件初始化時會先觸發computed才會有實體元素出現, 故得用waitFun等待
                await waitFun(() => {
                    return vo._isDestroyed || !isActive() || (vo.$refs.divShell !== undefined && vo.$refs[a.ref] !== undefined) //元件已移除者不再等待
                }, { timeInterval: 20 })

                //check, 元件已移除, 或已被較晚之更新取代或已套用則放棄(以最後一次為準), 不改捲動值亦不改待套用之值
                if (vo._isDestroyed || vo[a.tag] !== tag) {
                    return
                }

                //check, 此軸已停用
                if (!isActive()) {
                    vo[a.tag] = null
                    vo.clearScrollWait(key, value, true)
                    return
                }

                //apply
                vo.applyScrollWait()

            }

            //core
            core()
                .catch((err) => {
                    console.log(err)

                    //clear, 等待失敗(如逾時)時不再持有待套用值, 僅最後一次之更新清除
                    if (vo[a.tag] === tag) {
                        vo[a.tag] = null
                        vo.clearScrollWait(key, value, false)
                    }

                })

        },

        writeShellPos: function(values) {
            let vo = this

            //divShell
            let divShell = get(vo, '$refs.divShell')
            if (!divShell) {
                return
            }

            //接管同步鎖: 拖捲軸後300ms內鎖仍在捲軸側, 不接管則殼之捲動事件被略過而捲軸不同步
            vo.mouseLoc = 'enter shell'

            if (isNumber(values.x)) {
                divShell.scrollLeft = values.x
            }
            if (isNumber(values.y)) {
                divShell.scrollTop = values.y
            }

            //clear mouseLoc
            vo.dbc(() => {
                vo.mouseLoc = ''
            })

        },

        scrollToElement: function(ele, opt) {
            let vo = this

            //getMargin, opt.margin之預留距離(px), 使目標之陰影等繪製範圍一併捲入可見; 非有限非負數者視為0
            let getMargin = (side) => {
                return numOr(get(opt, `margin.${side}`), 0, { use: 'nonnegative' })
            }

            //check
            let divShell = get(vo, '$refs.divShell')
            let divContent = get(vo, '$refs.divContent')
            if (!divShell || !divContent || !ele || ele === divContent || !divContent.contains(ele)) {
                return false
            }

            //先套用待套用之值, 免其後到而覆寫本次捲動
            vo.applyScrollWait()

            //check, 未被繪製
            let rs = divShell.getBoundingClientRect()
            if (rs.width <= 0 || rs.height <= 0) {
                return false
            }
            let re = ele.getBoundingClientRect()

            //祖先transform縮放時矩形含縮放, 換回版面px
            let kx = rs.width / divShell.offsetWidth
            let ky = rs.height / divShell.offsetHeight

            //values, 可視範圍扣除自訂捲軸覆蓋處
            let values = {}
            if (vo.hasX) {
                let lo = (re.left - rs.left) / kx + divShell.scrollLeft
                let cover = (vo.hasY && vo.contentHeightEff > 0 && !vo.isMobile) ? barThickness : 0
                let s = nearest(divShell.scrollLeft, divShell.clientWidth - cover, lo - getMargin('left'), lo + re.width / kx + getMargin('right'))
                if (s !== divShell.scrollLeft) {
                    values.x = s
                }
            }
            if (vo.hasY) {
                let lo = (re.top - rs.top) / ky + divShell.scrollTop
                let cover = (vo.hasX && vo.contentWidthEff > 0 && !vo.isMobile) ? barThickness : 0
                let s = nearest(divShell.scrollTop, divShell.clientHeight - cover, lo - getMargin('top'), lo + re.height / ky + getMargin('bottom'))
                if (s !== divShell.scrollTop) {
                    values.y = s
                }
            }

            //write
            if (isNumber(values.x) || isNumber(values.y)) {
                vo.writeShellPos(values)
            }

            return true
        },

        wheelShell: function(ev) {
            let vo = this

            //divShell
            let divShell = get(vo, '$refs.divShell')

            //check, 修飾鍵(含Shift橫捲、Ctrl縮放)交給瀏覽器
            if (!divShell || ev.defaultPrevented || ev.ctrlKey || ev.shiftKey || ev.metaKey || ev.altKey) {
                return
            }

            //check, 橫向為主(觸控板橫滑)者為原生捲動
            if (Math.abs(ev.deltaY) <= Math.abs(ev.deltaX)) {
                return
            }

            //check, 游標下之子元素仍可於該方向縱向捲動者不搶其滾輪
            for (let e = ev.target; e && e !== divShell && e !== ev.currentTarget; e = e.parentElement) {
                if (canScrollY(e, ev.deltaY)) {
                    return
                }
            }

            //d, 依deltaMode換算為px
            let unit = ev.deltaMode === 1 ? 40 : (ev.deltaMode === 2 ? divShell.clientWidth : 1)
            let d = ev.deltaY * unit

            //check, 無橫向可捲或已達該方向盡頭者不攔, 由頁面接手
            let max = divShell.scrollWidth - divShell.clientWidth
            if (max <= 0 || (d < 0 && divShell.scrollLeft <= 0) || (d > 0 && divShell.scrollLeft >= max - 1)) {
                return
            }

            ev.preventDefault()
            vo.writeShellPos({ x: divShell.scrollLeft + d })

        },

        updateScrollInfor: function() {
            //console.log('methods updateScrollInfor')

            let vo = this

            //check
            if (!vo.$refs.divShell) { //於async中組件切換時還是有可能消失
                return
            }

            //scrollInfor
            let scrollInfor = {
                r: vo.ratio,
                sti: vo.useScrollTop, //輸入給予scrollTop
                stn: vo.$refs.divShell.scrollTop, //目前scrollTop, 要等emit scrollTop出去後才會與sti同值
                dir: vo.useScrollTop > vo.$refs.divShell.scrollTop ? 'up' : 'down', //判斷是往上還往下捲
                t: vo.viewTop,
                b: vo.viewBottom,
                ch: vo.contentHeight,
                che: vo.contentHeightEff,
                // ph: vo.panelHeight,
            }

            //含水平軸時另附水平資訊
            if (vo.hasX) {
                scrollInfor = {
                    ...scrollInfor,
                    sli: vo.useScrollLeft, //輸入給予scrollLeft
                    sln: vo.$refs.divShell.scrollLeft, //目前scrollLeft
                    cw: vo.contentWidth,
                    cwe: vo.contentWidthEff,
                }
            }

            //save
            if (!isEqual(vo.scrollInfor, scrollInfor)) {
                vo.scrollInfor = scrollInfor
            }

        },

        scrollShell: function(ev) {
            // console.log('methods scrollShell', ev)

            let vo = this

            //check
            if (vo.mouseLoc === '') {
                vo.mouseLoc = 'enter shell'
            }
            if (vo.mouseLoc !== 'enter shell') {
                return
            }
            // console.log('scrollShell')

            //divShell
            let divShell = get(vo, '$refs.divShell')

            //check
            if (!divShell) {
                return
            }

            //check, 各軸捲軸
            let keys = vo.getScrollKeys()
            if (keys.some((key) => !vo.$refs[AXES[key].ref])) {
                return
            }

            //sync 捲軸
            keys.forEach((key) => {
                let a = AXES[key]
                vo.$refs[a.ref][a.prop] = divShell[a.prop]
            })

            //emit scrollTop與scrollLeft
            keys.forEach((key) => {
                let a = AXES[key]
                vo.$emit(a.evName, divShell[a.prop])
            })

            //updateRatio
            vo.updateRatio()

            //emit
            vo.triggerEvent('scroll', { ev, from: 'shell' })

            // //updateScrollInfor
            // vo.updateScrollInfor()

            // //emit
            // vo.triggerEvent('scroll-infor', { ...vo.scrollInfor, from: 'shell' })

            //clear mouseLoc
            vo.dbc(() => {
                // console.log('scrollShell clear mouseLoc')
                vo.mouseLoc = ''
            })

        },

        scrollBar: function(ev) {
            // console.log('methods scrollBar', ev)
            this.scrollByBar(ev, 'y')
        },

        scrollBarX: function(ev) {
            // console.log('methods scrollBarX', ev)
            this.scrollByBar(ev, 'x')
        },

        scrollByBar: function(ev, key) {
            let vo = this
            let a = AXES[key]

            //divShell
            let divShell = get(vo, '$refs.divShell')

            //divBar
            let divBar = get(vo, `$refs.${a.ref}`)

            if (vo.hasX) {

                //check
                if (!divShell || !divBar) {
                    return
                }

                //check, 程式對齊捲軸造成之捲動事件(與殼相同)不發事件, 亦不佔同步鎖
                if (Math.abs(divBar[a.prop] - divShell[a.prop]) < 1) {
                    return
                }

                //check, 僅殼持有鎖時略過; 兩捲軸可互相接手
                if (vo.mouseLoc === 'enter shell') {
                    return
                }
                vo.mouseLoc = `enter ${a.from}`

            }
            else {

                //check
                if (vo.mouseLoc === '') {
                    vo.mouseLoc = 'enter bar'
                }
                if (vo.mouseLoc !== 'enter bar') {
                    return
                }
                // console.log('scrollBar')

                //check
                if (!divShell || !divBar) {
                    return
                }

            }

            //sync divShell
            divShell[a.prop] = divBar[a.prop]

            //emit
            vo.$emit(a.evName, divShell[a.prop])

            //updateRatio
            vo.updateRatio()

            //emit
            vo.triggerEvent('scroll', { ev, from: a.from })

            // //updateScrollInfor
            // vo.updateScrollInfor()

            // //emit
            // vo.triggerEvent('scroll-infor', { ...vo.scrollInfor, from: 'bar' })

            //clear mouseLoc
            vo.dbc(() => {
                // console.log('scrollByBar clear mouseLoc')
                vo.mouseLoc = ''
            })

        },

        triggerEvent: function(name, msg) {
            // console.log('methods triggerEvent', name, msg)

            let vo = this

            //check
            if (!vo.useEmitEvent) {
                return
            }

            //emit
            vo.$emit(name, msg)

            //updateScrollInfor
            vo.updateScrollInfor()

            //emit
            vo.$emit('change-infor', {
                evName: name,
                evMsg: msg,
                ...vo.scrollInfor,
            })

        },

    },
}
</script>

<style scoped>
.sb {
    transition: opacity 0.3s;
    /* Works on Firefox */
    scrollbar-width: thin;
    scrollbar-color: var(--w-scrolly-bar-color, rgba(0,0,0,0.3)) transparent;
}
/* Works on Chrome, Edge, and Safari */
.sb::-webkit-scrollbar {
    width: 8px;
    height: 8px;
}
.sb::-webkit-scrollbar-track {
    background: transparent;
}
.sb::-webkit-scrollbar-thumb {
    background: var(--w-scrolly-bar-color, rgba(0,0,0,0.3));
    border-radius: 20px;
    border: 3px solid transparent;
}
</style>
