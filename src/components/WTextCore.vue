<template>
    <div :changeValue="changeValue">
        <!-- 要設定display:block否則input會有最小高度 -->
        <!-- 寬高內要含padding與border, 故須box-sizing:border-box -->
        <input
            ref="inp"
            :type="password?'password':`text`"
            :style="`transition:all 0.3s; display:block; outline:none; width:100%; box-sizing:border-box; border-style:none; background:transparent; color:${useTextColor}; ${useHeight} text-align:${textAlign}; ${useTextFontSize} opacity:${(valueTrans==='' && !focused)?0.6:1};`"
            :readonly="!editable"
            :placeholder="placeholder"
            v-bind="useInputAttrs"
            v-model="valueTrans"
            @input="(ev)=>{updateValue(ev);trigger('input',ev);updateFocused(true)}"
            @change="(ev)=>{trigger('change',ev)}"
            @focus="updateFocused(true)"
            @blur="(ev)=>{trigger('blur',ev);updateFocused(false)}"
            @keyup.enter="(ev)=>{trigger('enter',ev)}"
            @select="(ev)=>{trigger('select',ev)}"
        >
    </div>
</template>

<script>
import pickBy from 'lodash-es/pickBy.js'
import isnum from 'wsemi/src/isnum.mjs'
import isestr from 'wsemi/src/isestr.mjs'
import isobj from 'wsemi/src/isobj.mjs'
import replace from 'wsemi/src/replace.mjs'
import convertColor from '../js/convertColor.mjs'
import verifyInputValue from '../js/verifyInputValue.mjs'


//ownAttrs, 內部input元素由元件自身設定之屬性
let ownAttrs = ['type', 'style', 'readonly', 'placeholder', 'value', 'class']


/**
 * @vue-prop {String} [type='any'] 輸入文字框類型字串，決定輸入值之檢核方式，可選'any'(字串或有限數值)、'isstr'(字串)、'isnum'(有效數字)、'isp0num'(含0正數)、'isn0num'(含0負數)、'isint'(整數)、'ispint'(不含0正整數)、'isp0int'(含0正整數)、'isnint'(不含0負整數)、'isn0int'(含0負整數)、'custom'(由funVerify檢核)，預設'any'；數字類收有限數值或十進位數字字串(可含正負號、小數點、科學記號與前後空白)，不收Infinity、'0x10'等其他進位寫法與溢位或下溢之字串，整數類另須為安全整數(絕對值不超過2^53-1)且轉換不失真；有效時值原樣保留(數字字串不轉為數字)，無效時值改為''('any'、'isstr')或0(數字類)並給錯誤訊息，不在清單內之type則值為null
 * @vue-prop {Function} [funVerify=null] 輸入客製化校驗數值函數，回傳物件須包含鍵value為校驗後正確值、鍵err代表是否有錯誤布林值、鍵errmsg代表有錯誤時之錯誤訊息字串，預設null
 * @vue-prop {String|Number} [value=''] 輸入文字框值字串或數字，預設''
 * @vue-prop {String} [textFontSize='1rem'] 輸入文字大小字串，預設'1rem'
 * @vue-prop {String} [textColor='black'] 輸入文字顏色字串，預設'black'
 * @vue-prop {String} [textAlign='left'] 輸入文字左右對齊字串，預設'left'
 * @vue-prop {String} [placeholder=''] 輸入無文字時的替代字符字串，預設''
 * @vue-prop {Number|String} [height=''] 輸入高度數字或字串，數字單位為px，預設''
 * @vue-prop {Object} [inputAttrs={}] 輸入附加至內部input元素之HTML屬性物件，例如{'aria-label':'name'}，元件自身設定之屬性(type、style、readonly、placeholder、value、class，不分大小寫)不採用，非物件時視為{}，預設{}
 * @vue-prop {Boolean} [password=false] 輸入是否輸入密碼狀態布林值，預設false
 * @vue-prop {Boolean} [editable=true] 輸入是否為編輯模式布林值，預設true
 * @vue-prop {Boolean} [focused=false] 輸入是否為取得焦點狀態布林值，預設false
 */
export default {
    props: {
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
            default: '',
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
        placeholder: {
            type: String,
            default: '',
        },
        height: {
            type: [Number, String],
            default: '',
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
            valueTrans: '',
            errmsg: '',
        }
    },
    mounted: function() {
    },
    computed: {

        changeValue: function () {
            //console.log('computed changeValue')

            let vo = this

            //valueTrans
            vo.valueTrans = vo.value

            return ''
        },

        useHeight: function () {
            //console.log('computed useHeight')

            let vo = this

            let h = ''
            if (isnum(vo.height)) {
                h = `height:${vo.height}px;`
            }
            else if (isestr(vo.height)) {
                h = `height:${vo.height}; line-height:${vo.height};`
            }

            return h
        },

        useTextFontSize: function() {
            //console.log('computed useTextFontSize')

            let vo = this

            let s = vo.textFontSize
            s = replace(s, ';', '')
            return `font-size:${s};`
        },

        useInputAttrs: function() {
            //console.log('computed useInputAttrs')

            let vo = this

            //HTML屬性名不分大小寫, 故以小寫比對
            return isobj(vo.inputAttrs) ? pickBy(vo.inputAttrs, (v, k) => !ownAttrs.includes(k.toLowerCase())) : {}
        },

        useTextColor: function() {
            //console.log('computed useTextColor')

            let vo = this

            return convertColor(vo.textColor)
        },

    },
    methods: {

        setValue: function (value) {
            //console.log('methods setValue', value)
            //供外部強制變更值且不觸發事件之用

            let vo = this

            //save
            vo.valueTrans = value

        },

        setFocus: function () {
            //console.log('methods setFocus')
            //供外部強制使input成為焦點且不觸發事件之用

            let vo = this

            //focus
            vo.$refs.inp.focus()

        },

        updateFocused: function(focused) {
            //console.log('methods updateFocused', focused)

            let vo = this

            //check
            if (vo.focused === focused) {
                return
            }

            //$nextTick
            vo.$nextTick(() => {

                //emit
                vo.$emit('update:focused', focused)

            })

        },

        updateValue: function (ev) {
            // console.log('methods updateValue', ev)

            let vo = this

            //verify, 因為input觸發是得到新輸入的字串(ev.data), 故要完整檢核得拿v-model變更後vo.valueTrans
            let r = verifyInputValue(vo.valueTrans, vo.type, { funCustom: vo.funVerify })

            //save
            vo.valueTrans = r.value
            vo.errmsg = r.errmsg

        },

        trigger: function (name, ev) {
            // console.log('methods trigger', name, ev)

            let vo = this

            //$nextTick
            vo.$nextTick(() => {

                //emit
                vo.$emit(name, vo.valueTrans, vo.errmsg, ev)

            })

        },

    },
}
</script>

<style scoped>
</style>
