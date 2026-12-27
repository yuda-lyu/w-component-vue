<template>
    <!-- 整棵樹只能有一個display:inline-block且須在最外層: 呼叫端之根節點必須直接是本元件, 不得再包div,
         否則inline-block內含inline-level子會產生line box, 版面高度會多出strut之descender -->
    <!-- 手勢隔離: touch-action避免瀏覽器接手捲動, user-select與touch-callout避免選字與長按選單 -->
    <div
        :style="`display:inline-block; touch-action:none; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none;`"
    >

        <!-- 座標基準為本層而非根層: 根層會吃到呼叫端傳入之style與class, 一旦有padding或border, 座標即整體偏移 -->
        <div
            ref="divSurface"
            :style="`position:relative; width:${getWidth()}px; height:${getHeight()}px;`"
        >

            <!-- 背景層之滿版外框由本元件自備, 故slot內容不需自行position:absolute;
                 本層須為相對定位容器之第一個子節點, 因四層皆無z-index, 疊層與命中順序純由樹序決定;
                 本層不可加overflow:hidden, 呼叫端若需裁切應自行於slot內處理 -->
            <div :style="`position:absolute; left:0px; top:0px; width:${getWidth()}px; height:${getHeight()}px;`">
                <slot
                    :width="getWidth()"
                    :height="getHeight()"
                    :locLeft="curLocLeft"
                    :locTop="curLocTop"
                    :editable="editable"
                ></slot>
            </div>

            <!-- 游標外框. 其上下各溢出感應區1px, 該1px帶之命中元素為本層而非感應區; 本層為divSurface之子孫, pointerdown冒泡至掛於divSurface之手勢通道(DOM包含而非幾何), 故不需自行綁定 -->
            <div :style="`
                position:absolute; left:${curLocLeft-Math.floor(curCursorSize/2)-1}px; top:${isPlanar?(curLocTop-Math.floor(curCursorSize/2)-1):-1}px;
                width:${curCursorSize+2}px; height:${isPlanar?(curCursorSize+2):(getHeight()+2)}px;
                box-sizing:border-box;
                background:transparent;
                ${isPlanar?'border-radius:50%;':''}
                border:1px solid ${useCursorBorderColor};
                ${editable?'cursor:pointer;':''}
                user-select:none;
                _pointer-events:none;
                `"
            ></div>

            <div :style="`
                position:absolute; left:${curLocLeft-Math.floor(curCursorSize/2)}px; top:${isPlanar?(curLocTop-Math.floor(curCursorSize/2)):0}px;
                width:${curCursorSize}px; height:${isPlanar?curCursorSize:getHeight()}px;
                box-sizing:border-box;
                background:transparent;
                ${isPlanar?'border-radius:50%;':''}
                border:1px solid ${useCursorColor};
                ${editable?'cursor:pointer;':''}
                user-select:none;
                _pointer-events:none;
                `"
            ></div>

            <!-- 滿版感應區, 須為最後一個子節點 -->
            <div :style="`
                position:absolute; left:0px; top:0px;
                width:${getWidth()}px; height:${getHeight()}px;
                ${editable?'cursor:pointer;':''}
                user-select:none;
                _pointer-events:none;
                `"
            ></div>

        </div>

    </div>
</template>

<script>
import domDragPointer from 'wsemi/src/domDragPointer.mjs'
import convertColor from '../js/convertColor.mjs'
import numOr from '../js/numOr.mjs'


/**
 * 拾取面，於一個平面上以指標(滑鼠、觸控、觸控筆)挑選一個位置
 *
 * 本元件與顏色無關，只負責承載背景、繪製游標、接手勢並回報座標，背景由呼叫端以default slot傳入。
 * 可用於色票選色、影像熱點標註、XY參數控制盤等任何「於平面上挑一點」之場景。
 *
 * 為完全受控元件：自身不保存座標，游標位置一律由locLeft與locTop決定，不綁定事件即不會有任何反應。
 * 按下當下即發出一次pick，其後拖曳期間持續發出，放開或手勢被取消時發出pick-end。亦發出update:locLeft與update:locTop，故可用.sync綁定。
 * 放開處與最後一次pick之處不同時(最後之移動事件未送達)，於pick-end之前以放開處補發一次pick；手勢被取消者其座標不可信，不補發。
 * 拖曳途中editable轉為false者，其後不再發出pick，放開時仍發出pick-end。
 *
 * 座標以px計，原點為感應面左上角，範圍為0至width-1與0至height-1(非width與height)，payload另附已換算之0至1比例。
 * axis為'x'時，pick之top與ratioTop恆為0，locTop亦不使用。
 *
 * 呼叫端之根節點必須直接是本元件，不得再包任何div，否則版面高度會多出inline-block之descender。
 *
 * @vue-prop {Number} [width=200] 輸入寬度數字，單位px，預設200
 * @vue-prop {Number} [height=20] 輸入高度數字，單位px，預設20
 * @vue-prop {Number} [cursorSize=7] 輸入游標尺寸數字，單位px，預設7
 * @vue-prop {String} [axis='x'] 輸入追蹤維度字串，可選'x'、'xy'，'x'為滿高直條游標且只追蹤橫向，'xy'為圓點游標且追蹤橫縱向，預設'x'
 * @vue-prop {Number} [locLeft=0] 輸入游標橫向位置數字，單位px，可用.sync雙向綁定，非有效數字時視同未給，預設0
 * @vue-prop {Number} [locTop=0] 輸入游標縱向位置數字，單位px，僅axis為'xy'時使用，可用.sync雙向綁定，非有效數字時視同未給，預設0
 * @vue-prop {String} [cursorColor='#fff'] 輸入游標內框顏色字串，預設'#fff'
 * @vue-prop {String} [cursorBorderColor='#666'] 輸入游標外框顏色字串，預設'#666'
 * @vue-prop {Boolean} [editable=true] 輸入是否為編輯模式布林值，預設true
 * @vue-event {Object} pick 使用者按下或拖曳時發射，帶出位置物件，格式為{left,top,ratioLeft,ratioTop,pointerType}，left與top單位px且已夾擠於0至width-1與0至height-1之間，ratioLeft與ratioTop為換算之0至1比例，pointerType為'mouse'、'touch'或'pen'，axis為'x'時top與ratioTop恆為0
 * @vue-event {Number} update:locLeft 使用者按下或拖曳時發射，帶出游標橫向位置數字，供.sync使用
 * @vue-event {Number} update:locTop 使用者按下或拖曳時發射，帶出游標縱向位置數字，供.sync使用，axis為'x'時不發射此事件
 * @vue-event {Object} pick-end 使用者放開或手勢被系統取消時發射，不帶參數；元件銷毀時不發射
 * @vue-slot {Object} default 輸入背景層，slot props為{ width, height, locLeft, locTop, editable }，本元件已提供滿版外框，slot內容不需自行定位
 */
export default {
    components: {
    },
    props: {
        width: {
            type: Number,
            default: 200,
        },
        height: {
            type: Number,
            default: 20,
        },
        cursorSize: {
            type: Number,
            default: 7,
        },
        axis: {
            type: String,
            default: 'x',
        },
        locLeft: {
            type: Number,
            default: 0,
        },
        locTop: {
            type: Number,
            default: 0,
        },
        cursorColor: {
            type: String,
            default: '#fff',
        },
        cursorBorderColor: {
            type: String,
            default: '#666',
        },
        editable: {
            type: Boolean,
            default: true,
        },
    },
    data: function() {
        return {

            dragPointer: null,

        }
    },
    mounted: function() {
        //console.log('mounted')

        let vo = this

        //dragPointer, 手勢通道掛於divSurface: 游標外框、游標、滿版感應區與slot背景皆為其子孫, pointerdown冒泡至此(含游標外框溢出感應區之1px帶, DOM包含而非幾何);
        //  canPress於每次按下讀取即時之editable, 唯讀時不上鎖, 故不會發出無pick之pick-end; 須於mounted建立, 因domDragPointer於呼叫當下即掛window監聽
        let dragPointer = domDragPointer(vo.$refs.divSurface, { canPress: () => vo.editable })
        dragPointer.on('press', vo.pickByEvent)
        dragPointer.on('drag', vo.pickByEvent)
        dragPointer.on('free', (msg) => {

            //以放開處定值, 僅限正常放開: 取消、接手、移出視窗後才得知已放開者, 其座標非放開處
            if (msg.reason === 'up' && vo.isMovedFromPick(msg.event)) {
                vo.pickByEvent({ clientX: msg.event.clientX, clientY: msg.event.clientY, pointerType: msg.pointerType })
            }

            //事件名須為kebab-case: 公開範例頁為in-DOM template, 瀏覽器會把屬性名全部小寫,
            //  camelCase之事件名於該處會靜默失效(本庫已有一例: AppZoneWTextSuggest之@update:showPanel於產出頁變成@update:show-panel)
            vo.$emit('pick-end')
        })

        //save
        vo.dragPointer = dragPointer

    },
    beforeDestroy: function() {
        //console.log('beforeDestroy')

        let vo = this

        //clear, 宿主可能以v-if於拖曳中被銷毀; clear內含解鎖與移除window監聽, 且不補發free(故不發pick-end)
        if (vo.dragPointer) {
            vo.dragPointer.clear()
        }

    },
    computed: {

        isPlanar: function() {
            let vo = this
            return vo.axis === 'xy'
        },

        curCursorSize: function() {
            let vo = this
            return numOr(vo.cursorSize, 7)
        },

        curLocLeft: function() {
            let vo = this
            return numOr(vo.locLeft, 0)
        },

        curLocTop: function() {
            let vo = this
            return numOr(vo.locTop, 0)
        },

        useCursorColor: function() {
            let vo = this
            return convertColor(vo.cursorColor)
        },

        useCursorBorderColor: function() {
            let vo = this
            return convertColor(vo.cursorBorderColor)
        },

    },
    methods: {

        //getWidth, getHeight, 感應面之寬高, 非有效數字時取預設
        getWidth: function() {
            let vo = this
            return numOr(vo.width, 200)
        },

        getHeight: function() {
            let vo = this
            return numOr(vo.height, 20)
        },

        //isMovedFromPick, 事件之座標與最後一次pick者是否不同, 只比較追蹤之維度; 差不到1px視為相同: 移動事件之座標可帶小數而放開事件為整數, 不因此多發一次
        //  以視窗座標比較而非換算後之位置: 版面因pick而移動者, 原地放開不得改值
        isMovedFromPick: function(e) {
            let vo = this
            let p = vo.___pickAt___
            return Math.abs(e.clientX - p.x) >= 1 || (vo.isPlanar && Math.abs(e.clientY - p.y) >= 1)
        },

        pickByEvent: function(msg) {
            let vo = this

            //check, 按下時已由canPress判定, 此處另處理拖曳中轉為不可編輯: 不再改值, 放開時仍照常發出pick-end
            if (!vo.editable) {
                return
            }

            //___pickAt___, 最後一次pick之視窗座標(非響應式)
            vo.___pickAt___ = { x: msg.clientX, y: msg.clientY }

            //ele, 座標基準為內層定位容器, 不可用$el: 根層會吃到呼叫端fallthrough之style與class,
            //  一旦根層有padding或border, 以$el換算之座標便會整體偏移且無任何徵兆
            let ele = vo.$refs.divSurface
            if (!ele) {
                return
            }
            let rt = ele.getBoundingClientRect()

            //最大位置
            let leftMax = vo.getWidth() - 1
            let topMax = vo.getHeight() - 1

            let left = msg.clientX - rt.left
            left = Math.min(Math.max(left, 0), leftMax)

            let top = 0
            if (vo.isPlanar) {
                top = msg.clientY - rt.top
                top = Math.min(Math.max(top, 0), topMax)
            }

            //ratio, 上限為width-1與height-1, 與夾擠一致
            let ratioLeft = 0
            if (leftMax > 0) {
                ratioLeft = left / leftMax
            }
            let ratioTop = 0
            if (vo.isPlanar && topMax > 0) {
                ratioTop = top / topMax
            }

            //pointerType, 由手勢通道正規化為'mouse'、'touch'或'pen'
            let pointerType = msg.pointerType

            //emit, 必須同步發出, 不得改為nextTick、setTimeout或debounce:
            //  呼叫端可能於本次事件內回吐值以解除其上鎖機制(如WColorSelectPanelHsva之lock), 延後會使其卡死
            vo.$emit('pick', { left, top, ratioLeft, ratioTop, pointerType })
            vo.$emit('update:locLeft', left)

            //update:locTop僅於二維時發出: 一維時top恆為0, 若無條件發出, 呼叫端以.sync綁定locTop之變數會被靜默歸零
            if (vo.isPlanar) {
                vo.$emit('update:locTop', top)
            }

        },

    },
}
</script>

<style scoped>
</style>
