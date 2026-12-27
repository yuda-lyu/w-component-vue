<template>
    <div
        :style="`display:inline-block; width:${width}px; height:${height}px;`"
        :changeParams="changeParams"
    >

        <div style="display:flex;">
            <WColorPickHsv
                ref="hsv"
                :width="hsvWidth"
                :height="hsvHeight"
                :cursorSize="14"
                :color="colorHue"
                v-model="colorPure"
                @input="(v)=>{updateColor(v,'hsv')}"
            ></WColorPickHsv>
        </div>

        <div :style="`height:${useSpace}px;`"></div>

        <div style="display:flex;">
            <WColorPickHue
                :width="hueWidth"
                :height="hueHeight"
                :cursorSize="7"
                v-model="colorHue"
                @input="(v)=>{updateColor(v,'hue')}"
            ></WColorPickHue>
        </div>

        <div :style="`height:${useSpace}px;`"></div>

        <div style="display:flex;">
            <WColorPickAlpha
                :width="alphaWidth"
                :height="alphaHeight"
                :colorNum="10"
                :color="colorPure"
                v-model="colorAlpha"
                @input="(v)=>{updateColor(v,'alpha')}"
            ></WColorPickAlpha>
        </div>

    </div>
</template>

<script>
import oc from 'wsemi/src/color.mjs'
import WColorPickHsv from './WColorPickHsv.vue'
import WColorPickHue from './WColorPickHue.vue'
import WColorPickAlpha from './WColorPickAlpha.vue'
import { colorOr } from '../js/colorSelectValue.mjs'
import numOr from '../js/numOr.mjs'


/**
 * @vue-prop {String} [value='#FFFFFF'] 輸入顏色字串，預設'#FFFFFF'
 * @vue-prop {Number} [size=200] 輸入尺寸數字，代表組件基礎寬度與將自動計算高度，單位px，預設200
 * @vue-prop {Number} [space=10] 輸入HSV選色區、HUE選色區、選透明度區之間距數字，單位px，預設10
 */
export default {
    components: {
        WColorPickHsv,
        WColorPickHue,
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
        space: {
            type: Number,
            default: 10,
        },
    },
    data: function() {
        return {

            lock: false,

            valueTrans: null,

            colorHue: '#f00',
            colorPure: '#fff',
            colorAlpha: 1,

        }
    },
    computed: {

        useSize: function() {
            return numOr(this.size, 200)
        },

        useSpace: function() {
            return numOr(this.space, 10)
        },

        changeParams: function() {
            let vo = this

            //check, value一樣就不處理
            if (vo.value === vo.valueTrans) {
                return
            }

            //check
            if (vo.lock) {
                return
            }

            //lock, 因變更colorHue會觸發WColorPickHsv的emit, 此會導致反算value, 又因rgb與hsv有反算誤差, 故會導致變更value時因誤差又馬上須更新value問題, 此處用上鎖機制避免同樣value反算
            //  colorHue與colorPure皆不變時(如只改透明度)WColorPickHsv不會自行送出, 由trackHsv使其送出而解鎖
            vo.lock = true

            // console.log('vo.value', vo.value)
            //valueTrans, 記原字串: 記換算後者時, 換算會改變之字串(如'red')恆與value不同而一再視為新值
            vo.valueTrans = vo.value
            // console.log('vo.valueTrans', vo.valueTrans)

            //t, 不可辨識者(如資料未到時之空字串)以白色顯示, 其引起之送出同樣由上鎖擋下
            let t = oc.toHsva(colorOr(vo.value, '#FFFFFF'))
            // console.log('t', t)

            let colorHue = '#f00'
            if (true) {
                let tt = {
                    h: t.h,
                    s: 1,
                    v: 1,
                }
                colorHue = oc.toHexString(tt)
            }
            // console.log('colorHue', colorHue)

            let colorPure = '#fff'
            if (true) {
                let tt = {
                    h: t.h,
                    s: t.s,
                    v: t.v,
                }
                colorPure = oc.toHexString(tt)
            }
            // console.log('colorPure', colorPure)

            let colorAlpha = 1
            if (true) {
                colorAlpha = t.a
            }
            // console.log('colorAlpha', colorAlpha)

            //save
            vo.colorHue = colorHue
            vo.colorPure = colorPure
            vo.colorAlpha = colorAlpha

            return ''
        },

        hsvWidth: function() {
            let vo = this
            return vo.useSize
        },

        hsvHeight: function() {
            let vo = this
            return vo.hsvWidth
        },

        hueWidth: function() {
            let vo = this
            return vo.useSize
        },

        hueHeight: function() {
            let vo = this
            return vo.hueWidth / 10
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
            return vo.hsvHeight + vo.useSpace + vo.hueHeight + vo.useSpace + vo.alphaHeight
        },

    },
    methods: {

        //trackHsv, WColorPickHsv送出後, 本元件之狀態再改變時須使其再送出一次: 上鎖者由此解鎖, 未上鎖者調色相與透明度時亦各多送出一次input
        //  只追蹤最近一次非操作當下之送出所用到者: 該次為解鎖者只有lock, 否則含各顏色; 其後重新建立, 故WColorPickHsv自己所寫回之colorPure不計入
        trackHsv: function(isUnlock) {
            let vo = this
            if (vo.unwatchHsv) {
                vo.unwatchHsv()
            }
            vo.unwatchHsv = vo.$watch(() => (isUnlock ? [vo.lock] : [vo.lock, vo.colorHue, vo.colorPure, vo.colorAlpha]), () => {
                vo.$refs.hsv.resend()
            })
        },

        updateColor: function(v, from) {
            // console.log('updateColor', v, from)

            let vo = this

            //isUnlock
            let isUnlock = vo.lock && from === 'hsv'
            if (isUnlock) {
                vo.lock = false
            }

            //trackHsv, 掛載時之送出早於ref之建立
            if (from === 'hsv' && !(vo.$refs.hsv && vo.$refs.hsv.isPicking)) {
                vo.trackHsv(isUnlock)
            }

            //check
            if (isUnlock) {
                return
            }

            let t = oc.toHsva(vo.colorHue)
            // console.log('t', vo.colorHue, t)

            let p = oc.toHsva(vo.colorPure)
            // console.log('p', vo.colorPure, p)

            let c = {
                h: t.h,
                s: p.s,
                v: p.v,
                a: vo.colorAlpha,
            }
            // console.log('c1', c)
            c = oc.toRgbaString(c)
            // console.log('c2', c)

            //save
            vo.valueTrans = c

            //emit
            vo.$emit('input', c)

        },

    },
}
</script>

<style scoped>
</style>
