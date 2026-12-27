<template>
    <!-- changeParams與changeColor為原計算屬性所留之空屬性, 已無作用, 保留使輸出之DOM不變 -->
    <!-- 本元件之根節點必須直接是WPickSurface, 不得再包div, 否則版面高度會多出inline-block之descender -->
    <WPickSurface
        changeParams=""
        changeColor=""
        :width="useWidth"
        :height="useHeight"
        :cursorSize="useCursorSize"
        :axis="'xy'"
        :locLeft="curLocLeft"
        :locTop="curLocTop"
        @pick="pickCur"
    >

            <div :style="`
                position:absolute; left:0px; top:0px;
                width:${useWidth}px; height:${useHeight}px;
                background:linear-gradient(to right, ${colorLeftTop}, ${colorTrans});
            `"></div>

            <div :style="`
                position:absolute; left:0px; top:0px;
                width:${useWidth}px; height:${useHeight}px;
                background:linear-gradient(to top, ${colorBottom}, transparent);
            `"></div>

    </WPickSurface>
</template>

<script>
import every from 'lodash-es/every.js'
import oc from 'wsemi/src/color.mjs'
import { colorOr } from '../js/colorSelectValue.mjs'
import WPickSurface from './WPickSurface.vue'
import numOr from '../js/numOr.mjs'


/**
 * @vue-prop {String} [value='#FFFFFF'] 輸入選擇顏色字串，預設'#FFFFFF'
 * @vue-prop {String} [color='#FFFFFF'] 輸入右上角指定色顏色字串，預設'#FFFFFF'
 * @vue-prop {String} [colorLeftTop='#FFFFFF'] 輸入左上角顏色字串，預設'#FFFFFF'
 * @vue-prop {String} [colorBottom='#000000'] 輸入下方顏色字串，預設'#000000'
 * @vue-prop {Number} [width=200] 輸入寬度數字，單位px，預設200
 * @vue-prop {Number} [height=200] 輸入高度數字，單位px，預設200
 * @vue-prop {Number} [cursorSize=14] 輸入游標寬度數字，單位px，預設14
 */
export default {
    components: {
        WPickSurface,
    },
    props: {
        value: {
            type: String,
            default: '#FFFFFF',
        },
        color: { //colorRightTop
            type: String,
            default: '#FFFFFF',
        },
        colorLeftTop: {
            type: String,
            default: '#FFFFFF',
        },
        colorBottom: {
            type: String,
            default: '#000000',
        },
        width: {
            type: Number,
            default: 200,
        },
        height: {
            type: Number,
            default: 200,
        },
        cursorSize: {
            type: Number,
            default: 14,
        },
    },
    data: function() {
        return {

            valueTrans: '#fff',
            colorTrans: '#fff',

            colorLeftTopTrans: '#fff',
            colorBottomTrans: '#fff',

            curRatioLeft: 0, //游標位置, 以寬高之比例保存, 使改變寬高時所指之顏色不變
            curRatioTop: 0,

            resendKey: 0, //見resend

        }
    },
    created: function() {
        let vo = this

        //以監看而非計算屬性送出input: 於計算屬性(繪製中)送出時, 父層處理函數所讀之響應式資料會成為該計算屬性之相依, 父層寫回即又送出,
        //  同頁多個實例之處理函數讀寫同一清單者, 會互相觸發而不止
        //兩監看之先後為正確性條件, 不可對調: 同一次更新中先建立者先執行, 前者由值寫座標, 後者讀座標; 對調時單擊之input由2次變3次
        vo.$watch(() => [vo.value, vo.color, vo.colorLeftTop, vo.colorBottom], vo.updateParams, { immediate: true })
        vo.$watch(() => [vo.color, vo.colorTrans, vo.colorLeftTopTrans, vo.colorBottomTrans, vo.curRatioLeft, vo.curRatioTop, vo.resendKey], () => {
            if (vo.isReady) {
                vo.updateColor()
            }
        }, { immediate: true })

    },
    computed: {

        useWidth: function() {
            return numOr(this.width, 200)
        },

        useHeight: function() {
            return numOr(this.height, 200)
        },

        useCursorSize: function() {
            return numOr(this.cursorSize, 14)
        },

        curLocLeft: function() {
            let vo = this
            return vo.curRatioLeft * (vo.useWidth - 1)
        },

        curLocTop: function() {
            let vo = this
            return vo.curRatioTop * (vo.useHeight - 1)
        },

    },
    methods: {

        updateParams: function() {
            let vo = this

            //isReady(非響應式), 各顏色是否皆可辨識: 有不可辨識者(如資料未到時之空字串)以其預設代替而顯示, 但不自行送出, 否則會以預設之色蓋掉父層之值; 使用者操作時照常送出
            vo.isReady = every([vo.value, vo.color, vo.colorLeftTop, vo.colorBottom], (v) => colorOr(v, null) !== null)

            //valueTrans
            vo.valueTrans = colorOr(vo.value, '#FFFFFF')

            let c = colorOr(vo.color, '#FFFFFF')

            //colorTrans
            let t = oc.toHsv(c)
            // console.log('t', t)
            c = {
                h: t.h,
                s: 1,
                v: 1,
            }
            // console.log('c1', c)
            c = oc.toHexString(c)
            // console.log('c2', c)
            vo.colorTrans = c

            //colorLeftTopTrans, colorBottomTrans
            vo.colorLeftTopTrans = colorOr(vo.colorLeftTop, '#FFFFFF')
            vo.colorBottomTrans = colorOr(vo.colorBottom, '#000000')

            //updateCurLocByValue
            vo.updateCurLocByValue()

        },

        //pickCur, 承接WPickSurface之pick事件, 等同原updateCurLocByEvent之後半段
        //  座標之真值必須留在本元件: 其同時被本路徑與updateCurLocByValue(值反算, 帶色相守門)兩個寫入者更新, 且座標改變即須再送出(見created)
        //  isPicking(非響應式)供父層分辨所收到之input是否為操作當下所送出者, 見WColorSelectPanelHsva之trackHsv
        pickCur: function(msg) {
            let vo = this
            vo.curRatioLeft = msg.ratioLeft
            vo.curRatioTop = msg.ratioTop
            // console.log('pickCur curRatio', msg.ratioLeft, msg.ratioTop)
            vo.isPicking = true
            vo.updateColor()
            vo.isPicking = false
        },

        //resend, 於本次更新內再送出一次目前之顏色, 與其他原因所致之送出合併為一次; 供WColorSelectPanelHsva使用
        resend: function() {
            this.resendKey++
        },

        updateCurLocByValue: function() {
            let vo = this

            let r = oc.toHsv(vo.valueTrans)
            // console.log('updateCurLocByValue value toHsv', r, vo.valueTrans)

            let t = oc.toHsv(vo.colorTrans)
            // console.log('updateCurLocByValue color toHsv', r, vo.colorTrans)

            if (r.h === t.h) {
                vo.curRatioLeft = r.s
                vo.curRatioTop = 1 - r.v
                // console.log('updateCurLocByValue curRatio', vo.curRatioLeft, vo.curRatioTop)
            }

        },

        updateColor: function() {
            let vo = this
            let rx = vo.curRatioLeft
            let ry = vo.curRatioTop
            // console.log('rx', rx, 'ry', ry)
            let c1
            let c2
            let c
            c1 = vo.colorTrans
            c2 = vo.colorLeftTopTrans
            c = oc.mix(c1, rx, c2, (1 - rx), 'toRgbString')
            c1 = c
            c2 = vo.colorBottomTrans
            c = oc.mix(c1, (1 - ry), c2, ry, 'toHexString')
            c = c.toUpperCase()
            // console.log('updateColor', c)
            vo.$emit('input', c)
        },

    },
}
</script>

<style scoped>
</style>
