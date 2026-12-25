<template>
    <div :changeFocused="changeFocused">

        <WShellBottomLine
            :borderColor="bottomLineBorderColor"
            :borderColorHover="bottomLineBorderColorHover"
            :borderColorFocus="bottomLineBorderColorFocus"
            :borderWidth="bottomLineBorderWidth"
            :borderWidthHover="bottomLineBorderWidthHover"
            :borderWidthFocus="bottomLineBorderWidthFocus"
            :focused="focusedTrans"
        >
            <WShellEllipse
                :paddingStyle="paddingStyle"
                :borderRadius="borderRadius"
                :shadow="shadow"
                :leftIcon="leftIcon"
                :leftIconSize="leftIconSize"
                :leftIconColor="leftIconColor"
                :leftIconColorHover="leftIconColorHover"
                :leftIconColorFocus="leftIconColorFocus"
                :leftIconTooltip="leftIconTooltip"
                :rightIcon="rightIcon"
                :rightIconSize="rightIconSize"
                :rightIconColor="rightIconColor"
                :rightIconColorHover="rightIconColorHover"
                :rightIconColorFocus="rightIconColorFocus"
                :rightIconTooltip="rightIconTooltip"
                :iconShiftOuter="iconShiftOuter"
                :iconShiftInner="iconShiftInner"
                :backgroundColor="backgroundColor"
                :backgroundColorHover="backgroundColorHover"
                :backgroundColorFocus="backgroundColorFocus"
                :borderColor="borderColor"
                :borderColorHover="borderColorHover"
                :borderColorFocus="borderColorFocus"
                :editable="editable"
                :focused="focusedTrans"
                @click-left="$emit('click-left')"
                @click-right="$emit('click-right')"
            >

                <WTextCore
                    :type="type"
                    :funVerify="funVerify"
                    :textFontSize="textFontSize"
                    :textColor="textColor"
                    :textAlign="textAlign"
                    :placeholder="placeholder"
                    :inputAttrs="inputAttrs"
                    :height="height"
                    :password="password"
                    :editable="editable"
                    :value="value"
                    :focused="focusedTrans"
                    @update:focused="modifyFocused"
                    @select="(v,err,ev)=>{$emit('select',v,err,ev)}"
                    @blur="(v,err,ev)=>{$emit('blur',v,err,ev)}"
                    @enter="(v,err,ev)=>{$emit('enter',v,err,ev)}"
                    @input="(v,err,ev)=>{$emit('input',v,err,ev)}"
                    @change="(v,err,ev)=>{$emit('change',v,err,ev)}"
                ></WTextCore>

            </WShellEllipse>
        </WShellBottomLine>

    </div>
</template>

<script>
import WShellEllipse from './WShellEllipse.vue'
import WShellBottomLine from './WShellBottomLine.vue'
import WTextCore from './WTextCore.vue'


/**
 * @vue-prop {Object} [paddingStyle={v:0,h:0}] 輸入內寬距離物件，可用鍵值為v、h、left、right、top、bottom，v代表同時設定top與bottom，h代表設定left與right，若有重複設定時後面鍵值會覆蓋前面，各鍵值為寬度數字，單位為px，預設{v:0,h:0}
 * @vue-prop {Number} [borderRadius=30] 輸入框圓角度數字，單位為px，預設30
 * @vue-prop {Boolean} [shadow=false] 輸入是否為陰影模式，預設false
 * @vue-prop {String} [type='any'] 輸入文字框類型字串，決定輸入值之檢核方式，可選'any'(字串或有限數值)、'isstr'(字串)、'isnum'(有效數字)、'isp0num'(含0正數)、'isn0num'(含0負數)、'isint'(整數)、'ispint'(不含0正整數)、'isp0int'(含0正整數)、'isnint'(不含0負整數)、'isn0int'(含0負整數)、'custom'(由funVerify檢核)，預設'any'；數字類收有限數值或十進位數字字串(可含正負號、小數點、科學記號與前後空白)，不收Infinity、'0x10'等其他進位寫法與溢位或下溢之字串，整數類另須為安全整數(絕對值不超過2^53-1)且轉換不失真；有效時值原樣保留(數字字串不轉為數字)，無效時值改為''('any'、'isstr')或0(數字類)並給錯誤訊息，不在清單內之type則值為null
 * @vue-prop {Function} [funVerify=null] 輸入客製化校驗數值函數，回傳物件須包含鍵value為校驗後正確值、鍵err代表是否有錯誤布林值、鍵errmsg代表有錯誤時之錯誤訊息字串，預設null
 * @vue-prop {String|Number} value 輸入文字框值
 * @vue-prop {String} [textFontSize='1rem'] 輸入文字大小字串，預設'1rem'
 * @vue-prop {String} [textColor='black'] 輸入文字顏色字串，預設'black'
 * @vue-prop {String} [textAlign='left'] 輸入文字左右對齊字串，預設'left'
 * @vue-prop {String} [leftIcon=''] 輸入左側圖標字串，可為mdi,md,fa代號或mdi/js路徑，預設''
 * @vue-prop {Number} [leftIconSize=24] 輸入左側圖標大小，單位為px，預設24
 * @vue-prop {String} [leftIconColor='blue'] 輸入左側圖標顏色字串，預設'blue'
 * @vue-prop {String} [leftIconColorHover='blue darken-1'] 輸入滑鼠移入時左側圖標顏色字串，預設'blue darken-1'
 * @vue-prop {String} [leftIconColorFocus='blue darken-1'] 輸入取得焦點時左側圖標顏色字串，預設'blue darken-1'
 * @vue-prop {String} [leftIconTooltip=''] 輸入左側圖標提示文字字串，預設''
 * @vue-prop {String} [rightIcon=''] 輸入右側圖標字串，可為mdi,md,fa代號或mdi/js路徑，預設''
 * @vue-prop {Number} [rightIconSize=24] 輸入右側圖標大小，單位為px，預設24
 * @vue-prop {String} [rightIconColor='blue'] 輸入右側圖標顏色字串，預設'blue'
 * @vue-prop {String} [rightIconColorHover='blue darken-1'] 輸入滑鼠移入時右側圖標顏色字串，預設'blue darken-1'
 * @vue-prop {String} [rightIconColorFocus='blue darken-1'] 輸入取得焦點時右側圖標顏色字串，預設'blue darken-1'
 * @vue-prop {String} [rightIconTooltip=''] 輸入右側圖標提示文字字串，預設''
 * @vue-prop {Number} [iconShiftOuter=0] 輸入左右側圖標與外框距離數字，單位為px，預設0
 * @vue-prop {Number} [iconShiftInner=5] 輸入左右側圖標與內插槽區距離數字，單位為px，預設5
 * @vue-prop {String} [backgroundColor='transparent'] 輸入背景顏色字串，預設'transparent'
 * @vue-prop {String} [backgroundColorHover='transparent'] 輸入滑鼠移入時背景顏色字串，預設'transparent'
 * @vue-prop {String} [backgroundColorFocus='transparent'] 輸入取得焦點時背景顏色字串，預設'transparent'
 * @vue-prop {String} [borderColor='transparent'] 輸入邊框顏色字串，預設'transparent'
 * @vue-prop {String} [borderColorHover='transparent'] 輸入滑鼠移入時邊框顏色字串，預設'transparent'
 * @vue-prop {String} [borderColorFocus='transparent'] 輸入取得焦點時邊框顏色字串，預設'transparent'
 * @vue-prop {String} [bottomLineBorderColor='grey lighten-1'] 輸入底部線顏色字串，預設'grey lighten-1'
 * @vue-prop {String} [bottomLineBorderColorHover='grey'] 輸入滑鼠移入時底部線顏色字串，預設'grey'
 * @vue-prop {String} [bottomLineBorderColorFocus='blue darken-1'] 輸入取得焦點時底部線顏色字串，預設'blue darken-1'
 * @vue-prop {Number} [bottomLineBorderWidth=1] 輸入底部線寬度數字，單位為px，預設1
 * @vue-prop {Number} [bottomLineBorderWidthHover=1] 輸入滑鼠移入時底部線寬度數字，單位為px，預設1
 * @vue-prop {Number} [bottomLineBorderWidthFocus=2] 輸入取得焦點時底部線寬度數字，單位為px，預設2
 * @vue-prop {String} [placeholder=''] 輸入無文字時的替代字符字串，預設''
 * @vue-prop {Number} [height=28] 輸入高度數字，單位為px，預設28
 * @vue-prop {Object} [inputAttrs={}] 輸入附加至內部input元素之HTML屬性物件，例如{'aria-label':'name'}，元件自身設定之屬性(type、style、readonly、placeholder、value、class，不分大小寫)不採用，非物件時視為{}，預設{}
 * @vue-prop {Boolean} [password=false] 輸入是否輸入密碼狀態布林值，預設false
 * @vue-prop {Boolean} [editable=true] 輸入是否為編輯模式布林值，預設true
 * @vue-prop {Boolean} [focused=false] 輸入是否為取得焦點狀態，預設false
 */
export default {
    components: {
        WShellEllipse,
        WShellBottomLine,
        WTextCore,
    },
    props: {
        paddingStyle: {
            type: Object,
            default: () => {
                return {
                    v: 0,
                    h: 0,
                }
            },
        },
        borderRadius: {
            type: Number,
            default: 30,
        },
        shadow: {
            type: Boolean,
            default: false,
        },
        type: {
            type: String,
            default: 'any',
        },
        funVerify: {
            type: Function,
            default: null,
        },
        value: {
            type: [String, Number],
        },
        textFontSize: {
            type: String,
            default: '1rem',
        },
        textColor: {
            type: String,
            default: 'black',
        },
        textAlign: {
            type: String,
            default: 'left',
        },
        leftIcon: {
            type: String,
            default: '',
        },
        leftIconSize: {
            type: Number,
            default: 24,
        },
        leftIconColor: {
            type: String,
            default: 'blue',
        },
        leftIconColorHover: {
            type: String,
            default: 'blue darken-1',
        },
        leftIconColorFocus: {
            type: String,
            default: 'blue darken-1',
        },
        leftIconTooltip: {
            type: String,
            default: '',
        },
        rightIcon: {
            type: String,
            default: '',
        },
        rightIconSize: {
            type: Number,
            default: 24,
        },
        rightIconColor: {
            type: String,
            default: 'blue',
        },
        rightIconColorHover: {
            type: String,
            default: 'blue darken-1',
        },
        rightIconColorFocus: {
            type: String,
            default: 'blue darken-1',
        },
        rightIconTooltip: {
            type: String,
            default: '',
        },
        iconShiftOuter: {
            type: Number,
            default: 0,
        },
        iconShiftInner: {
            type: Number,
            default: 5,
        },
        backgroundColor: {
            type: String,
            default: 'transparent',
        },
        backgroundColorHover: {
            type: String,
            default: 'transparent',
        },
        backgroundColorFocus: {
            type: String,
            default: 'transparent',
        },
        borderColor: {
            type: String,
            default: 'transparent',
        },
        borderColorHover: {
            type: String,
            default: 'transparent',
        },
        borderColorFocus: {
            type: String,
            default: 'transparent',
        },
        bottomLineBorderColor: {
            type: String,
            default: 'grey lighten-1', //'transparent',
        },
        bottomLineBorderColorHover: {
            type: String,
            default: 'grey', //'transparent',
        },
        bottomLineBorderColorFocus: {
            type: String,
            default: 'blue darken-1', //'transparent',
        },
        bottomLineBorderWidth: {
            type: Number,
            default: 1,
        },
        bottomLineBorderWidthHover: {
            type: Number,
            default: 1,
        },
        bottomLineBorderWidthFocus: {
            type: Number,
            default: 2,
        },
        placeholder: {
            type: String,
            default: '',
        },
        height: {
            type: Number,
            default: 28,
        },
        inputAttrs: {
            type: Object,
            default: () => {
                return {}
            },
        },
        password: {
            type: Boolean,
            default: false,
        },
        editable: {
            type: Boolean,
            default: true,
        },
        focused: {
            type: Boolean,
            default: false,
        },
    },
    data: function() {
        return {
            focusedTrans: false,
        }
    },
    mounted: function() {
    },
    computed: {

        changeFocused: function () {
            //console.log('computed changeFocused')

            let vo = this

            //focusedTrans
            vo.focusedTrans = vo.focused

            return ''
        },

    },
    methods: {

        modifyFocused: function(focused) {
            //console.log('methods modifyFocused', focused)

            let vo = this

            //save
            vo.focusedTrans = focused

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
</style>
