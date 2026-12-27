<template>
    <div :style="`display:inline-block; width:${useIconSize}px; height:${useIconSize}px; overflow:hidden;`">
        <div :style="`transform:scale(${useScale}); transform-origin:0% 0%;`">
            <!-- 鍵盤: Enter(keyup)與空白鍵(keydown)皆可點擊, 帶修飾鍵或組字中不處理; 焦點輪廓僅鍵盤焦點(:focus-visible)顯示, 故不可於style設outline; editable為false時不佔停駐點 -->
            <div
                class="WTreeIconCheckboxBtn"
                :style="`position:relative; display:inline-block; width:${defIconSize}px; height:${defIconSize}px; user-select:none; ${editable?'cursor:pointer;':''}`"
                :tabindex="editable?0:null"
                @keyup.enter="evKeyupEnter($event,emitClick)"
                @keydown="evKeydown"
                @click="emitClick"
            >

                <div :style="`display:flex; align-items:center; justify-content:center;`" v-if="mode==='unchecked'">
                    <span style="display:flex;">
                        <svg version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" :fill="useUncheckedColor" width="24px" height="24px" viewBox="0 0 24 24">
                            <path d="M19,3H5C3.89,3 3,3.89 3,5V19C3,20.1 3.9,21 5,21H19C20.1,21 21,20.1 21,19V5C21,3.89 20.1,3 19,3M19,5V19H5V5H19Z"></path>
                        </svg>
                    </span>
                </div>

                <div :style="`display:flex; align-items:center; justify-content:center;`" v-if="mode==='checked'">
                    <span style="display:flex;">
                        <svg version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" :fill="useCheckedColor" width="24px" height="24px" viewBox="0 0 24 24">
                            <path d="M10,17L5,12L6.41,10.58L10,14.17L17.59,6.58L19,8M19,3H5C3.89,3 3,3.89 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5C21,3.89 20.1,3 19,3Z"></path>
                        </svg>
                    </span>
                </div>

                <div :style="`display:flex; align-items:center; justify-content:center;`" v-if="mode==='checkedPartially'">
                    <span style="display:flex;">
                        <svg version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" :fill="useCheckedPartiallyColor" width="24px" height="24px" viewBox="0 0 24 24">
                            <path d="M17,13H7V11H17M19,3H5C3.89,3 3,3.89 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5C21,3.89 20.1,3 19,3Z"></path>
                        </svg>
                    </span>
                </div>

                <div style="position:absolute; z-index:1; left:0px; top:0px; bottom:0; right:0; margin:auto;">
                    <div :style="`height:${defIconSize}px; transform:rotate(45deg) translateY(-3px);`" v-if="!editable">
                        <div :style="`display:inline-block; width:30px; height:2px; border-top:2px solid #fff;`"></div>
                    </div>
                </div>

                <div style="position:absolute; z-index:1; left:0px; top:0px; bottom:0; right:0; margin:auto;">
                    <div :style="`height:${defIconSize}px; transform:rotate(45deg) translateY(-1px);`" v-if="!editable">
                        <div :style="`display:inline-block; width:30px; height:2px; border-top:2px solid ${useDisabledColor};`"></div>
                    </div>
                </div>

            </div>
        </div>
    </div>
</template>

<script>
import convertColor from '../js/convertColor.mjs'
import evKeydownActivate, { evKeyupEnter } from '../js/evKeydownActivate.mjs'
import numOr from '../js/numOr.mjs'


/**
 * @vue-prop {String} [mode='unchecked'] 輸入勾選模式字串，可選'unchecked'、'checked'、'checkedPartially'，預設'unchecked'
 * @vue-prop {Number} [iconSize=24] 輸入顯隱icon按鈕高度數字，預設24
 * @vue-prop {Boolean} [editable=true] 輸入是否為編輯模式布林值，預設true
 * @vue-prop {String} [uncheckedColor='grey darken-2'] 輸入未勾選時顏色字串，預設'grey darken-2'
 * @vue-prop {String} [uncheckedDisabledColor='grey'] 輸入禁用時未勾選時顏色字串，預設'grey'
 * @vue-prop {String} [checkedColor='blue darken-3'] 輸入勾選時顏色字串，預設'blue darken-3'
 * @vue-prop {String} [checkedDisabledColor='grey'] 輸入禁用時勾選時顏色字串，預設'grey'
 * @vue-prop {String} [checkedPartiallyColor='blue darken-3'] 輸入部份勾選時(子節點任一有勾選但非全部勾選)顏色字串，預設'blue darken-3'
 * @vue-prop {String} [checkedPartiallyDisabledColor='grey'] 輸入禁用部份勾選時(子節點任一有勾選但非全部勾選)顏色字串，預設'grey'
 */
export default {
    components: {
    },
    props: {
        mode: {
            type: String,
            default: 'unchecked',
        },
        iconSize: {
            type: Number,
            default: 24,
        },
        uncheckedColor: {
            type: String,
            default: 'grey darken-2',
        },
        uncheckedDisabledColor: {
            type: String,
            default: 'grey',
        },
        checkedColor: {
            type: String,
            default: 'blue darken-3',
        },
        checkedDisabledColor: {
            type: String,
            default: 'grey',
        },
        checkedPartiallyColor: {
            type: String,
            default: 'blue darken-3',
        },
        checkedPartiallyDisabledColor: {
            type: String,
            default: 'grey',
        },
        editable: {
            type: Boolean,
            default: true,
        },
    },
    data: function() {
        return {
            defIconSize: 24,
        }
    },
    computed: {

        useIconSize: function() {
            return numOr(this.iconSize, 24)
        },

        useScale: function() {
            return this.useIconSize / this.defIconSize
        },

        useDisabledColor: function() {
            //console.log('computed useDisabledColor')

            let vo = this

            if (vo.mode === 'checked') {
                return convertColor(vo.checkedDisabledColor)
            }
            else if (vo.mode === 'unchecked') {
                return convertColor(vo.uncheckedDisabledColor)
            }
            return convertColor(vo.checkedPartiallyDisabledColor)
        },

        useUncheckedColor: function() {
            //console.log('computed useUncheckedColor')

            let vo = this

            if (vo.editable) {
                return convertColor(vo.uncheckedColor)
            }
            return convertColor(vo.uncheckedDisabledColor)
        },

        useCheckedColor: function() {
            //console.log('computed useCheckedColor')

            let vo = this

            if (vo.editable) {
                return convertColor(vo.checkedColor)
            }
            return convertColor(vo.checkedDisabledColor)
        },

        useCheckedPartiallyColor: function() {
            //console.log('computed useCheckedPartiallyColor')

            let vo = this

            if (vo.editable) {
                return convertColor(vo.checkedPartiallyColor)
            }
            return convertColor(vo.checkedPartiallyDisabledColor)
        },

    },
    methods: {

        evKeydown: function(e) {
            evKeydownActivate(e, this.emitClick)
        },

        //evKeyupEnter, 放開Enter觸發; 只處理焦點所在按鈕本身之事件, 略過修飾鍵與組字中
        evKeyupEnter,

        emitClick: function(v) {
            if (!this.editable) {
                return
            }
            this.$emit('click', v)
        },

    },
}
</script>

<style scoped>
/* 焦點輪廓: 預設不顯示, 僅鍵盤焦點時以套件焦點色(blue darken-1)顯示, 同WTooltip之觸發層; 外層overflow:hidden故內縮顯示 */
.WTreeIconCheckboxBtn {
    outline: 2px none #1e88e5;
    outline-offset: -2px;
}
.WTreeIconCheckboxBtn:focus-visible {
    outline: 2px solid #1e88e5;
    outline-offset: -2px;
}
</style>

