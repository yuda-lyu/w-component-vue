<template>
    <div
        :style="`display:inline-block; width:${width}px; height:${height}px;`"
        :changeValue="changeValue"
    >

        <div style="display:flex;">
            <WColorPickHexagonGray
                :size="useSize"
                :space="useSpaceGray"
                :value="colorPure"
                @input="(v)=>{colorPure=v;updateColor(colorPure,colorAlpha,'hexagonGray')}"
            ></WColorPickHexagonGray>
        </div>

        <div :style="`height:${useSpaceAlpha}px;`"></div>

        <div style="display:flex;">
            <WColorPickAlpha
                :width="alphaWidth"
                :height="alphaHeight"
                :cursorSize="7"
                :value="colorAlpha"
                :color="colorPure"
                @input="(v)=>{colorAlpha=v;updateColor(colorPure,colorAlpha,'alpha')}"
            ></WColorPickAlpha>
        </div>

    </div>
</template>

<script>
import oc from 'wsemi/src/color.mjs'
import { colorOr } from '../js/colorSelectValue.mjs'
import WColorPickHexagonGray from './WColorPickHexagonGray.vue'
import WColorPickAlpha from './WColorPickAlpha.vue'
import numOr from '../js/numOr.mjs'


/**
 * @vue-prop {String} [value='#FFFFFF'] 輸入顏色字串，預設'#FFFFFF'
 * @vue-prop {Number} [size=200] 輸入尺寸數字，代表組件基礎寬度與將自動計算高度，單位px，預設200
 * @vue-prop {Number} [spaceGray=5] 輸入六角型選色區與灰階選色區之間距數字，單位px，預設5
 * @vue-prop {Number} [spaceAlpha=8] 輸入灰階選色區與選透明度區之間距數字，單位px，預設8
 */
export default {
    components: {
        WColorPickHexagonGray,
        WColorPickAlpha,
    },
    props: {
        value: {
            type: String,
            default: '#FFFFFF',
        },
        size: {
            type: Number,
            default: 200,
        },
        spaceGray: {
            type: Number,
            default: 5,
        },
        spaceAlpha: {
            type: Number,
            default: 8,
        },
    },
    data: function() {
        return {

            colorPure: '#fff',
            colorAlpha: 1,

            pick: null,

        }
    },
    computed: {

        useSize: function() {
            return numOr(this.size, 200)
        },

        useSpaceGray: function() {
            return numOr(this.spaceGray, 5)
        },

        useSpaceAlpha: function() {
            return numOr(this.spaceAlpha, 8)
        },

        changeValue: function() {
            let vo = this

            let color = colorOr(vo.value, '#FFFFFF')

            let t = oc.toRgba(color)
            // console.log('t', t)

            let c = {
                r: t.r,
                g: t.g,
                b: t.b,
            }
            let colorPure = oc.toRgbString(c)
            // console.log('colorPure', colorPure)

            //colorAlpha
            let colorAlpha = t.a
            // console.log('colorAlpha', colorAlpha)

            //save
            vo.colorPure = colorPure
            vo.colorAlpha = colorAlpha

            return ''
        },

        hexagonGrayWidth: function() {
            let vo = this
            return vo.useSize
        },

        hexagonGrayHeight: function() {
            let vo = this
            return vo.hexagonGrayWidth + vo.useSpaceGray
        },

        alphaWidth: function() {
            let vo = this
            return vo.useSize
        },

        alphaHeight: function() {
            let vo = this
            return vo.alphaWidth / 10
        },

        width: function() {
            let vo = this
            return vo.useSize
        },

        height: function() {
            let vo = this
            return vo.hexagonGrayHeight + vo.useSpaceAlpha + vo.alphaHeight
        },

    },
    methods: {

        updateColor: function(c, a, from) {
            // console.log('updateColor', c, a, from)
            let vo = this
            let t = oc.toRgba(c)
            t.a = a
            let color = oc.toRgbaString(t)
            // console.log('color', color)
            vo.$emit('input', color)
        },

    },
}
</script>

<style scoped>
</style>
