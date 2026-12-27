<template>
    <div style="display:inline-block;">

        <WTooltip
            :displayType="'line'"
            :isolated="true"
            :borderRadius="tooltipBorderRadius"
            :paddingStyle="tooltipPaddingStyle"
            :textFontSize="tooltipTextFontSize"
            :textColor="tooltipTextColor"
            :backgroundColor="tooltipBackgroundColor"
            :editable="hasTooltop"
        >

            <template v-slot:trigger>

                <div :style="`position:relative; width:${useSize}px; height:${useSize}px;`">

                    <svg
                        :style="`transform-origin:radius; transform:rotate(-90deg);`"
                        :width="useSize"
                        :height="useSize"
                        :viewPort="`0 0 ${useSize} ${useSize}`"
                        version="1.1"
                        xmlns="http://www.w3.org/2000/svg"
                    >

                        <circle
                            :r="radius"
                            :cx="sizeHalf"
                            :cy="sizeHalf"
                            fill="transparent"
                            :stroke-dasharray="progSdAll"
                            :stroke-dashoffset="0"
                            :stroke="useTrackColor"
                            :stroke-width="widthOuter"
                        ></circle>

                        <circle
                            style="transition:all 0.6s ease-in-out;"
                            :r="radius"
                            :cx="sizeHalf"
                            :cy="sizeHalf"
                            fill="transparent"
                            :stroke-dasharray="progSdAll"
                            :stroke-dashoffset="progSdNow"
                            :stroke="useColor"
                            :stroke-width="widthInner"
                        ></circle>

                    </svg>

                    <div :style="`position:absolute; top:50%; left:50%; width:${useSize}px; height:${useSize}px;`">

                        <div style="text-align:center; transform:translate(-50%,-50%);">
                            <div :style="[valueStyle]">{{useValue}}%</div>
                            <div :style="[textStyle]">{{text}}</div>
                        </div>

                    </div>

                </div>

            </template>

            <template v-slot:content>
                {{tooltip}}
            </template>

        </WTooltip>

    </div>
</template>

<script>
import isestr from 'wsemi/src/isestr.mjs'
import convertColor from '../js/convertColor.mjs'
import numOr from '../js/numOr.mjs'
import WTooltip from './WTooltip.vue'


/**
 * @vue-prop {String} [text=''] 輸入文字字串，預設''
 * @vue-prop {Number} [value=0] 輸入數值，介於0~100之間，非有效數字時視同未給，預設0
 * @vue-prop {String} [color='rgba(100,100,100,0.8)'] 輸入環狀圓條顏色字串，預設'rgba(100,100,100,0.8)'
 * @vue-prop {String} [trackColor='rgba(150,150,150,0.4)'] 輸入環狀軌道顏色字串，預設'rgba(150,150,150,0.4)'
 * @vue-prop {Number} [size=120] 輸入進度條外徑寬度，單位為px，預設120
 * @vue-prop {Number} [width=6] 輸入環狀圓條寬度，單位為px，預設6
 * @vue-prop {String} [textColor='#666'] 輸入文字顏色字串，預設'#666'
 * @vue-prop {String} [tooltip=''] 輸入提示文字字串，預設''
 * @vue-prop {Number} [tooltipBorderRadius=4] 輸入提示文字框圓角度數字，單位為px，預設4
 * @vue-prop {Object} [tooltipPaddingStyle={v:5,h:8}] 輸入提示文字內寬距離設定物件，可用鍵值為v、h、left、right、top、bottom，v代表同時設定top與bottom，h代表設定left與right，若有重複設定時後面鍵值會覆蓋前面，各鍵值為寬度數字，單位為px，預設{v:5,h:8}
 * @vue-prop {String} [tooltipTextFontSize='0.85rem'] 輸入提示文字字型大小字串，預設'0.85rem'
 * @vue-prop {String} [tooltipTextColor='white'] 輸入提示文字顏色字串，預設'white'
 * @vue-prop {String} [tooltipBackgroundColor='rgba(60,60,60,0.75)'] 輸入背景顏色字串，預設'rgba(60,60,60,0.75)'
 */
export default {
    components: {
        WTooltip,
    },
    props: {
        text: {
            type: String,
            default: '',
        },
        value: {
            type: Number,
            default: 0,
        },
        color: {
            type: String,
            default: 'rgba(100,100,100,0.8)',
        },
        trackColor: {
            type: String,
            default: 'rgba(150,150,150,0.4)',
        },
        size: {
            type: Number,
            default: 120,
        },
        width: {
            type: Number,
            default: 6,
        },
        textColor: {
            type: String,
            default: '#666',
        },
        tooltip: {
            type: String,
            default: '',
        },
        tooltipBorderRadius: {
            type: Number,
            default: 4,
        },
        tooltipPaddingStyle: {
            type: Object,
            default: () => {
                return {
                    v: 5,
                    h: 8,
                }
            },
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
            default: 'rgba(60,60,60,0.75)',
        },
    },
    data: function() {
        return {
        }
    },
    mounted: function() {
    },
    computed: {

        useSize: function() {
            return numOr(this.size, 120)
        },

        useWidth: function() {
            return numOr(this.width, 6)
        },

        radius: function() {
            let vo = this
            return vo.useSize / 2 - vo.useWidth / 2
        },

        sizeHalf: function() {
            let vo = this
            return vo.useSize / 2
        },

        widthOuter: function() {
            let vo = this
            return vo.useWidth * 1 //0.99
        },

        widthInner: function() {
            let vo = this
            return vo.useWidth
        },

        progSdAll: function() {
            //console.log('computed progSdAll')

            let vo = this

            //all
            let all = 2 * Math.PI * vo.radius

            return all
        },

        useValue: function() {
            //console.log('computed useValue')

            let vo = this

            return numOr(vo.value, 0)
        },

        progSdNow: function() {
            //console.log('computed progSdNow')

            let vo = this

            //val
            let val = vo.useValue
            if (val < 0) {
                val = 0
            }
            if (val > 100) {
                val = 100
            }

            //p
            let p = ((100 - val) / 100) * vo.progSdAll

            return p
        },

        valueStyle: function() {
            //console.log('computed valueStyle')

            let vo = this

            //size
            let fs = vo.useSize / 5.4
            let ts = (vo.useSize - 26) / (94) * (0.25) + 0.75
            let s = {
                'color': vo.useColor,
                'font-size': fs + 'pt',
                'transform': `scale(${ts})`
            }

            return s
        },

        textStyle: function() {
            //console.log('computed textStyle')

            let vo = this

            //size
            let fs = vo.useSize / 12
            let ts = 1.2
            let s = {
                'color': vo.useTextColor,
                'font-size': fs + 'pt',
                'transform': `scale(${ts})`
            }

            return s
        },

        useColor: function() {
            let vo = this
            return convertColor(vo.color)
        },

        useTrackColor: function() {
            let vo = this
            return convertColor(vo.trackColor)
        },

        useTextColor: function() {
            let vo = this
            return convertColor(vo.textColor)
        },

        hasTooltop: function() {
            let vo = this
            return isestr(vo.tooltip)
        },

    },
    methods: {

        clickBtn: function () {
            //console.log('methods clickBtn')

            let vo = this

            //$nextTick
            vo.$nextTick(() => {

                //emit
                vo.$emit('click')

            })

        },

    },
}
</script>

<style scoped>
</style>
