<template>
    <div
        style=""
        :changeParam="changeParam"
    >
        <!-- 盡量不要讓display:flex暴露至外層 -->
        <div style="display:flex; align-items:center;">

            <WTimedayCore
                TimeminuteCore="day"
                style="margin-right:5px;"
                :textFontSize="textFontSize"
                :textColor="textColor"
                :pickColor="pickColor"
                :hoverColor="hoverColor"
                :funRenderYear="funRenderYear"
                :funRenderMonth="funRenderMonth"
                :funRenderDayOfWeek="funRenderDayOfWeek"
                :placementDistX="placementDistX"
                :placementDistY="usePlacementDistY"
                :textEmpty="textEmpty"
                :labelContent="labelContentForDay"
                :editable="editable"
                :value="valueDay"
                @update:focused="(v)=>{focusedDay=v;changeFocused()}"
                @input="modifyDay"
            ></WTimedayCore>

            <div style="margin-right:-3px;">
                <WTextSuggestCore
                    TimeminuteCore="minute"
                    :mode="'select'"
                    :textFontSize="textFontSize"
                    :textColor="textColor"
                    :placementDistX="placementDistX"
                    :placementDistY="usePlacementDistY"
                    :minWidth="70"
                    :expansionIcon="expansionIcon"
                    :expansionIconSize="expansionIconSize"
                    :expansionIconColor="expansionIconColor"
                    :labelContent="labelContentForMinute"
                    :editable="editable"
                    :items="getUseMinutes"
                    :value="valueTime"
                    @update:focused="(v)=>{focusedTime=v;changeFocused()}"
                    @input="modifyTime"
                ></WTextSuggestCore>
            </div>

        </div>
    </div>
</template>

<script>
import { mdiPlay } from '@mdi/js'
import split from 'lodash-es/split.js'
import get from 'lodash-es/get.js'
import map from 'lodash-es/map.js'
import range from 'lodash-es/range.js'
import flattenDeep from 'lodash-es/flattenDeep.js'
import filter from 'lodash-es/filter.js'
import strleft from 'wsemi/src/strleft.mjs'
import isp0int from 'wsemi/src/isp0int.mjs'
import ispint from 'wsemi/src/ispint.mjs'
import isarr from 'wsemi/src/isarr.mjs'
import istime from 'wsemi/src/istime.mjs'
import isday from 'wsemi/src/isday.mjs'
import cstr from 'wsemi/src/cstr.mjs'
import numOr from '../js/numOr.mjs'
import WTimedayCore from './WTimedayCore.vue'
import WTextSuggestCore from './WTextSuggestCore.vue'


//isHourMinute, 是否為有效時分字串(HH:mm, 00:00至23:59); 與changeContent之檢查同一判準, 故顯示與可選之時分皆送得出事件
let isHourMinute = (v) => istime(`2000-01-01T${v}:00`)


/**
 * @vue-prop {String} [value=''] 輸入日期字串，預設''
 * @vue-prop {Number} [hourMin=8] 輸入可選最小小時，單位為小時，須為非負整數且不大於hourMax，否則無可選時分，預設8
 * @vue-prop {Number} [hourMax=18] 輸入可選最大小時，單位為小時，須為非負整數，超過23時只列至23時，預設18
 * @vue-prop {Number} [minuteInter=15] 輸入每小時的切分區間，單位為分鐘，須為正整數，否則無可選時分，預設15
 * @vue-prop {Array} [minutesCustom=null] 輸入自訂可選的時分點字串陣列，單位為時分(00:00)，不成立之時分不列出，若給予，則上述hourMin,hourMax,minuteInter自動失效，預設null
 * @vue-prop {String} [textFontSize='0.85rem'] 輸入文字大小字串，預設'0.85rem'
 * @vue-prop {String} [textColor='black'] 輸入文字顏色字串，預設'black'
 * @vue-prop {String} [pickColor='deep-orange darken-1'] 輸入日期彈窗中選擇指定日期之顏色字串，預設'deep-orange darken-1'
 * @vue-prop {String} [hoverColor='#ddd'] 輸入日期彈窗中滑鼠移入時之背景顏色字串，預設'#ddd'
 * @vue-prop {Function} [funRenderYear=null] 輸入渲染年份之函數，傳入年數值回傳顯示字串，預設null，未給時回傳'{年}y'
 * @vue-prop {Function} [funRenderMonth=null] 輸入渲染月份之函數，傳入月數值回傳顯示字串，預設null，未給時回傳'{月}m'
 * @vue-prop {Function} [funRenderDayOfWeek=null] 輸入渲染星期幾之函數，傳入星期幾數值(0=日)回傳顯示字串，預設null，未給時回傳對應英文縮寫
 * @vue-prop {String} [expansionIcon=mdiPlay] 輸入顯隱圖標字串，可為mdi,md,fa代號或mdi/js路徑，預設使用mdi的圖標(mdiPlay)
 * @vue-prop {Number} [expansionIconSize=18] 輸入顯隱圖標尺寸數字，單位為px，預設18
 * @vue-prop {String} [expansionIconColor='grey'] 輸入顯隱圖標顏色字串，預設'grey'
 * @vue-prop {Number} [placementDistX=0] 輸入日期彈窗之水平向右平移數字，單位為px，預設0
 * @vue-prop {Number} [placementDistY=7] 輸入日期彈窗之垂直向下平移數字，單位為px，預設7
 * @vue-prop {String} [textEmpty='Select a date'] 輸入尚未輸入日期之顯示文字字串，預設'Select a date'
 * @vue-prop {String} [labelContentForDay=null] 輸入針對日期彈窗teleport至body內之內容div所給予之wtlp屬性值字串，供查找使用，預設null
 * @vue-prop {String} [labelContentForMinute=null] 輸入針對時分彈窗teleport至body內之內容div所給予之wtlp屬性值字串，供查找使用，預設null
 * @vue-prop {Boolean} [editable=true] 輸入是否為編輯模式布林值，預設true
 */
export default {
    components: {
        WTimedayCore,
        WTextSuggestCore
    },
    props: {
        value: {
            type: String,
            default: '',
        },
        hourMin: {
            type: Number,
            default: 8,
        },
        hourMax: {
            type: Number,
            default: 18,
        },
        minuteInter: {
            type: Number,
            default: 15,
        },
        minutesCustom: {
            type: Array,
            default: null,
        },
        textFontSize: {
            type: String,
            default: '0.85rem',
        },
        textColor: {
            type: String,
            default: 'black',
        },
        pickColor: {
            type: String,
            default: 'deep-orange darken-1',
        },
        hoverColor: {
            type: String,
            default: '#ddd',
        },
        funRenderYear: {
            type: Function,
            default: null,
        },
        funRenderMonth: {
            type: Function,
            default: null,
        },
        funRenderDayOfWeek: {
            type: Function,
            default: null,
        },
        expansionIcon: {
            type: String,
            default: mdiPlay,
        },
        expansionIconSize: {
            type: Number,
            default: 18,
        },
        expansionIconColor: {
            type: String,
            default: 'grey',
        },
        placementDistX: {
            type: Number,
            default: 0,
        },
        placementDistY: {
            type: Number,
            default: 7,
        },
        textEmpty: {
            type: String,
            default: 'Select a date',
        },
        labelContentForDay: {
            type: String,
            default: null,
        },
        labelContentForMinute: {
            type: String,
            default: null,
        },
        editable: {
            type: Boolean,
            default: true,
        },
    },
    data: function() {
        return {
            valueDay: '',
            valueTime: '',
            focusedDay: false,
            focusedTime: false,
        }
    },
    mounted: function() {
    },
    computed: {

        usePlacementDistY: function() {
            return numOr(this.placementDistY, 7)
        },

        changeParam: function () {
            //console.log('computed changeParam')

            let vo = this

            //value for trigger
            let value = vo.value

            //s
            let s = split(value, 'T')

            //day
            let valueDay = get(s, 0, '')
            if (!isday(valueDay)) {
                valueDay = '' //預設空字串, 顯示textEmpty
            }

            //time, 外部傳入2019-01-01T10:00:00時, 只取10:00共5字元長度來處理, 代表不處理秒, 預設為00秒
            let valueTime = strleft(get(s, 1), 5)
            if (!isHourMinute(valueTime)) {
                valueTime = '00:00' //預設0時0分
            }

            //save
            vo.valueDay = valueDay
            vo.valueTime = valueTime

            return ''
        },

        getUseMinutes: function () {
            //console.log('computed getUseMinutes')

            let vo = this

            if (isarr(vo.minutesCustom)) {
                return filter(vo.minutesCustom, isHourMinute)
            }

            //hourMin, hourMax, minuteInter, 先轉為數字再比較與相加
            let hourMin = numOr(vo.hourMin, 8)
            let hourMax = numOr(vo.hourMax, 18)
            let minuteInter = numOr(vo.minuteInter, 15)

            //check
            let b1 = isp0int(hourMin) && isp0int(hourMax) && hourMin <= hourMax
            let b2 = ispint(minuteInter) //0會使每小時產生60個相同時分
            if (!b1 || !b2) {
                return
            }

            //hours, 各時, 先限於23再產生, 否則hourMax極大時陣列過長而拋錯; hourMin亦超過23者為空
            let hourEnd = Math.min(hourMax, 23)
            let hours = hourMin <= hourEnd ? range(hourMin, hourEnd + 1) : []

            //rs, 各時分
            let rs = map(hours, function(hour) {

                //產生時
                let h = cstr(hour)
                if (hour < 10) {
                    h = '0' + h
                }

                //產生分
                return map(range(0, 60, minuteInter), function(min) {
                    let m = cstr(min)
                    if (min < 10) {
                        m = '0' + m
                    }
                    return h + ':' + m
                })
            })
            rs = flattenDeep(rs)

            return rs
        },

    },
    methods: {

        modifyDay: function(v) {
            //console.log('methods modifyDay',v)

            let vo = this

            //save
            vo.valueDay = v

            //changeContent
            vo.changeContent()

        },

        modifyTime: function(v) {
            //console.log('methods modifyTime',v)

            let vo = this

            //save
            vo.valueTime = v

            //changeContent
            vo.changeContent()

        },

        changeContent: function () {
            //console.log('methods changeContent')

            let vo = this

            //value
            let value = vo.valueDay + 'T' + vo.valueTime + ':00'

            //check
            if (!istime(value)) {
                return
            }

            //$nextTick
            vo.$nextTick(() => {

                //emit
                vo.$emit('input', value)

            })

        },

        changeFocused: function() {
            //console.log('methods changeFocused')

            let vo = this

            //focused
            let focused = vo.focusedDay || vo.focusedTime

            //$nextTick
            vo.$nextTick(() => {

                //emit
                vo.$emit('update:focused', focused)

            })

        },

    },
}
</script>

<style scoped>
::v-deep div.v-input__icon {
    transform: translateX(-5px);
}
</style>
