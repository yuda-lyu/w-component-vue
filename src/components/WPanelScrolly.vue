<template>
    <div
        :style="hasX?'min-width:0;':null"
        v-domresize
        @domresize="resizePanel"
    >
        <WPanelScrollyCore
            ref="core"
            :viewHeightMax="viewHeight"
            :scrollTop="scrollTop"
            :scrollLeft="scrollLeft"
            :direction="direction"
            :clipPadding="clipPadding"
            :barAt="barAt"
            :wheelToX="wheelToX"
            :barOpacity="barOpacity"
            :barOpacityHover="barOpacityHover"
            :barColor="barColor"
            :barColorHover="barColorHover"
            v-on="$listeners"
        >
            <slot></slot>
        </WPanelScrollyCore>
    </div>
</template>

<script>
// import get from 'lodash-es/get.js'
import WPanelScrollyCore from './WPanelScrollyCore.vue'
import domResize from '../js/domResize.mjs'


/**
 * 捲動面板元件, 以自身之尺寸封頂WPanelScrollyCore; 軸向、水平捲軸與邊距之行為見WPanelScrollyCore
 *
 * direction為'y'(預設)與'xy'時高度以自身高度封頂(須由外部給高度); 'x'時寬度隨父層、高度隨內容。
 * 父層以內容寬度決定自身寬度者(如inline-block、絕對定位之未設寬度容器)須另給寬度。
 *
 * @vue-prop {Number} [viewHeightMax=400] 輸入顯示區最大高度數字，單位為px，預設400
 * @vue-prop {Number} [scrollTop=0] 輸入目前捲動值數字，預設0
 * @vue-prop {Number} [scrollLeft=0] 輸入目前水平捲動值數字，預設0
 * @vue-prop {String} [direction='y'] 輸入捲動軸向字串，可選'y'、'x'、'xy'，其他值視為'y'，預設'y'
 * @vue-prop {Object} [clipPadding={top:0,bottom:0}] 輸入水平或兩向時內容上下之預留邊距物件，鍵為top與bottom，單位為px
 * @vue-prop {String} [barAt='content'] 輸入水平捲軸位置字串，可選'content'、'panel'，預設'content'
 * @vue-prop {Boolean} [wheelToX=true] 輸入direction為'x'時是否將滑鼠滾輪轉為橫捲布林值，預設true
 * @vue-prop {Number} [barOpacity=0.6] 輸入捲軸透明度數字，預設0.6
 * @vue-prop {Number} [barOpacityHover=1] 輸入滑鼠移入時捲軸透明度數字，預設1
 * @vue-prop {String} [barColor='rgba(0,0,0,0.3)'] 輸入捲軸顏色字串，縱橫捲軸同色，顯示時另乘barOpacity或barOpacityHover，未給或給空字串時為預設，深色底可給'rgba(255,255,255,0.6)'，預設'rgba(0,0,0,0.3)'
 * @vue-prop {String} [barColorHover=''] 輸入滑鼠移入時捲軸顏色字串，未給或給空字串時同barColor，預設''
 *
 * 方法: scrollToElement(ele, opt) 將內容區之子元素捲入可見範圍, 回傳是否已處理布林值; opt.margin之預留距離見WPanelScrollyCore
 */
export default {
    directives: {
        domresize: domResize(),
    },
    components: {
        WPanelScrollyCore,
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
            top: 0, //內容區top px
            viewHeight: 0, //外框區高度px
            viewHeightTemp: 0, //外框區上次偵測高度px
            contentHeight: 0, //內容區高度px
            contentHeightTemp: 0, //內容區上次偵測高度px
        }
    },
    computed: {

        hasX: function() {
            return this.direction === 'x' || this.direction === 'xy'
        },

    },
    methods: {

        resizePanel: function(msg) {
            //console.log('methods resizePanel', msg)

            let vo = this

            //save
            vo.viewHeight = msg.snew.offsetHeight

        },

        scrollToElement: function(ele, opt) {
            let core = this.$refs.core
            return core ? core.scrollToElement(ele, opt) : false
        },

        // resizeContent: function(msg) {
        //     //console.log('methods resizeContent', msg)

        //     let vo = this

        //     //save
        //     vo.contentHeight = msg.snew.offsetHeight

        //     // //triggerEvent
        //     // vo.triggerEvent('changeContentHeight')

        //     // //emit, 有triggerEvent故取消emit
        //     // vo.$emit('resize', { ...msg, from: 'content' })

        // },

        // scrollItems: async function(e) {
        //     //console.log('methods scrollItems', e)

        //     let vo = this

        //     //save
        //     vo.top = -e.t

        //     //emitEvent
        //     vo.emitEvent('scroll', e)
        //     vo.emitEvent('update:ratio', e.r)

        // },

        // emitEvent: function(name, value) {
        //     //console.log('methods emitEvent', name, value)

        //     let vo = this

        //     //$nextTick
        //     vo.$nextTick(() => {

        //         //emit
        //         vo.$emit(name, value)

        //     })

        // },

    },
}
</script>

<style scoped>
</style>

