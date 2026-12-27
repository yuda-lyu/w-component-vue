<template>
    <WPopup
        :displayType="'line'"
        :minWidth="minWidth"
        :maxWidth="maxWidth"
        :autoFitMinWidth="autoFitMinWidth"
        :autoFitMaxWidth="autoFitMaxWidth"
        :placementDistX="placementDistX"
        :placementDistY="placementDistY"
        :labelContent="labelContent"
        :editable="editable"
        :triggerTabindex="mode==='select'?0:null"
        :value="showPanelTrans"
        @input="(v)=>{updateShowPanel(v,'WPopup')}"
        :changeValueFromPopup="changeValueFromPopup"
        :changeFocusedFromPopup="changeFocusedFromPopup"
        :changeShowPanelFromPopup="changeShowPanelFromPopup"
    >

        <template v-slot:trigger>

            <div>
                <!-- 盡量不要讓display:flex暴露至外層 -->
                <div style="display:flex; align-items:center;">

                    <!-- 不能使用tabindex=0禁用駐點, 會導致點擊無法觸發windowMousedown與windowMouseup事件, 進而導致無法自動取消popup -->
                    <div
                        :style="`width:100%; color:${useTextColor}; ${useTextFontSize} vertical-align:middle; white-space:nowrap; text-overflow:ellipsis; ${editable?'cursor:pointer;':''} outline:none;`"
                        _tabindex="0"
                        @focus="focusText"
                        v-if="mode==='select'"
                    >

                        <slot
                            name="select"
                            :item="value"
                            :text="valueTrans"
                        >
                            {{valueTrans}}
                        </slot>

                    </div>

                    <WTextCore
                        style="width:100%;"
                        :textFontSize="textFontSize"
                        :textColor="useTextColor"
                        :textAlign="textAlign"
                        :placeholder="placeholder"
                        :height="height"
                        :editable="editable"
                        :focused="focusedTrans"
                        :value="valueTrans"
                        @update:focused="(v)=>{updateFocused(v,'update:focused');triggerEvent('blur',value,null,'blur')}"
                        @enter="triggerEvent('enter',value,null,'enter')"
                        @input="updateValue"
                        @select="selectText"
                        v-if="mode==='suggest'"
                    ></WTextCore>

                    <div style="">
                        <div :style="`transform:rotate(${useRotateDeg+90}deg); transition:all 0.25s; ${editable?'cursor:pointer;':''}`">
                            <WIcon
                                :icon="expansionIcon"
                                :color="uesExpansionIconColor"
                                :colorHover="uesExpansionIconColor"
                                :size="expansionIconSize"
                            ></WIcon>
                        </div>
                    </div>

                </div>
            </div>

        </template>

        <template v-slot:content>

            <div>
                <WDynamicList
                    :rows="items"
                    :filterKeywords="mode==='suggest'?valueTrans:''"
                    :viewHeightMax="useMaxHeight"
                    :itemMinHeight="useDefItemHeight"
                    :loadingText="loadingText"
                    :noResultsText="noResultsText"
                    :searchingText="searchingText"
                    :show="showPanelTrans"
                >
                    <template v-slot="props">

                        <!-- 鍵盤: Enter(keyup)與空白鍵(keydown)皆可選取, 帶修飾鍵、組字中或目標非項目本身(項目slot內控制項)不處理;焦點底色與輪廓僅鍵盤焦點(:focus-visible)顯示, 由CSS處理(移入色經自訂屬性帶入), 不受重繪影響 -->
                        <div
                            class="WTextSuggestItem"
                            :style="`transition:all 0.2s; cursor:pointer; background:${useItemBackgroundColor}; color:${useItemTextColor}; --item-bg-focus:${useItemBackgroundColorHover}; --item-color-focus:${useItemTextColorHover}; ${useItemTextFontSize} ${useItemPadding}`"
                            tabindex="0"
                            @keyup.enter="(e)=>{evKeyupItem(e,props.row,props.index)}"
                            @keydown="(e)=>{evKeydownItem(e,props.row,props.index)}"
                            @click="clickItem(props.row,props.index)"
                            @mouseenter="(e)=>{let es=e.currentTarget.style; es.backgroundColor=useItemBackgroundColorHover; es.color=useItemTextColorHover;}"
                            @mouseleave="(e)=>{let es=e.currentTarget.style; es.backgroundColor=useItemBackgroundColor; es.color=useItemTextColor;}"
                            @blur="(e)=>{let es=e.currentTarget.style; es.backgroundColor=useItemBackgroundColor; es.color=useItemTextColor;}"
                        >

                            <slot
                                name="item"
                                :item="props.row"
                                :index="props.index"
                            >
                                <div>{{getText(props.row)}}</div>
                            </slot>

                        </div>

                    </template>
                </WDynamicList>
            </div>

        </template>

    </WPopup>
</template>

<script>
import { mdiPlay } from '@mdi/js'
import get from 'lodash-es/get.js'
import size from 'lodash-es/size.js'
import isobj from 'wsemi/src/isobj.mjs'
import isbol from 'wsemi/src/isbol.mjs'
import replace from 'wsemi/src/replace.mjs'
import convertColor from '../js/convertColor.mjs'
import parseSpace from '../js/parseSpace.mjs'
import evKeydownActivate, { evKeyupEnter } from '../js/evKeydownActivate.mjs'
import WPopup from './WPopup.vue'
import WTextCore from './WTextCore.vue'
import WDynamicList from './WDynamicList.vue'
import WIcon from './WIcon.vue'
import numOr from '../js/numOr.mjs'


/**
 * @vue-prop {String} [mode='suggest'] 輸入模式字串，可有'suggest'與'select'，suggest代表可查詢並不綁定選項的下拉選單，select代表只能選擇的下拉選單，預設'suggest'
 * @vue-prop {Object|String|Number} value 輸入初始項目物件
 * @vue-prop {Array} [items=[]] 輸入項目陣列，預設[]
 * @vue-prop {Number|String} [height=''] 輸入項目高度數字或字串，數字單位為px，預設''
 * @vue-prop {String} [keyText='text'] 輸入取項目物件內之顯示用文字鍵值字串，預設'text'
 * @vue-prop {String} [textFontSize='0.85rem'] 輸入文字大小字串，預設'0.85rem'
 * @vue-prop {String} [textColor='black'] 輸入文字顏色字串，預設'black'
 * @vue-prop {String} [textAlign='left'] 輸入文字左右對齊字串，預設'left'
 * @vue-prop {String} [itemTextFontSize='0.8rem'] 輸入項目顯示文字大小字串，預設'0.8rem'
 * @vue-prop {String} [itemTextColor='#444'] 輸入項目文字顏色字串，預設'#444'
 * @vue-prop {String} [itemTextColorHover='#333'] 輸入項目文字Hover顏色字串，預設'#333'
 * @vue-prop {String} [itemBackgroundColor='white'] 輸入項目背景顏色字串，預設'white'
 * @vue-prop {String} [itemBackgroundColorHover='#f2f2f2'] 輸入項目背景Hover顏色字串，預設'#f2f2f2'
 * @vue-prop {Object} [itemPaddingStyle={v:10,h:14}] 輸入內寬距離設定物件，可用鍵值為v、h、left、right、top、bottom，v代表同時設定top與bottom，h代表設定left與right，若有重複設定時後面鍵值會覆蓋前面，各鍵值為寬度數字，單位為px，預設{v:10,h:14}
 * @vue-prop {String} [expansionIcon=mdiPlay] 輸入顯隱圖標字串，可為mdi,md,fa代號或mdi/js路徑，預設使用mdi的圖標(mdiPlay)
 * @vue-prop {Number} [expansionIconSize=18] 輸入顯隱圖標尺寸數字，單位為px，預設18
 * @vue-prop {String} [expansionIconColor='grey'] 輸入顯隱圖標顏色字串，預設'grey'
 * @vue-prop {Number} [maxHeight=200] 輸入顯示區最大高度數字，單位為px，預設200
 * @vue-prop {Number} [minWidth=null] 輸入最小寬度，單位為px，預設null
 * @vue-prop {Number} [maxWidth=null] 輸入最大寬度，單位為px，預設null
 * @vue-prop {Boolean} [autoFitMinWidth=true] 輸入是否使用驅動區寬度作為內容區之最小寬度布林值，預設true
 * @vue-prop {Boolean} [autoFitMaxWidth=true] 輸入是否使用驅動區寬度作為內容區之最大寬度布林值，預設true
 * @vue-prop {Number} [placementDistX=0] 輸入彈窗距離觸發元素之水平向右平移數字，單位為px，預設0
 * @vue-prop {Number} [placementDistY=5] 輸入彈窗距離觸發元素之垂直向下平移數字，單位為px，預設5
 * @vue-prop {String} [placeholder=''] 輸入無文字時的替代字符字串，預設''
 * @vue-prop {String} [loadingText='Loading...'] 輸入載入中字串，預設'Loading...'
 * @vue-prop {String} [noResultsText='No results'] 輸入無過濾結果字串，預設'No results'
 * @vue-prop {String} [searchingText='Searching...'] 輸入搜索中字串，預設'Searching...'
 * @vue-prop {Number} [defItemHeight=43] 輸入按需顯示時各項目預設高度數字，給越準或給大部分項目的高度則渲染速度越快，單位為px，預設43
 * @vue-prop {String} [labelContent=null] 輸入針對teleport至body內之內容div所給予之wtlp屬性值字串，供查找使用，預設null
 * @vue-prop {Boolean} [editable=true] 輸入是否為編輯模式布林值，預設true
 * @vue-prop {Boolean} [focused=false] 輸入是否為取得焦點狀態布林值，預設false
 * @vue-prop {Boolean} [showPanel=false] 輸入是否顯示清單布林值，預設false
 */
export default {
    components: {
        WPopup,
        WTextCore,
        WDynamicList,
        WIcon,
    },
    props: {
        mode: {
            type: String,
            default: 'suggest',
        },
        value: {
            type: [Object, String, Number],
            default: null,
        },
        items: {
            type: Array,
            default: () => [],
        },
        height: {
            type: [Number, String],
            default: '',
        },
        keyText: {
            type: String,
            default: 'text',
        },
        textFontSize: {
            type: String,
            default: '0.85rem',
        },
        textColor: {
            type: String,
            default: 'black',
        },
        textAlign: {
            type: String,
            default: 'left',
        },
        itemTextFontSize: {
            type: String,
            default: '0.8rem',
        },
        itemTextColor: {
            type: String,
            default: '#444',
        },
        itemTextColorHover: {
            type: String,
            default: '#333',
        },
        itemBackgroundColor: {
            type: String,
            default: 'white',
        },
        itemBackgroundColorHover: {
            type: String,
            default: '#f2f2f2',
        },
        itemPaddingStyle: {
            type: Object,
            default: () => {
                return {
                    v: 10,
                    h: 14,
                }
            },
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
        maxHeight: {
            type: Number,
            default: 200,
        },
        minWidth: {
            type: Number,
            default: null,
        },
        maxWidth: {
            type: Number,
            default: null,
        },
        autoFitMinWidth: {
            type: Boolean,
            default: true,
        },
        autoFitMaxWidth: {
            type: Boolean,
            default: true,
        },
        placementDistX: {
            type: Number,
            default: 0,
        },
        placementDistY: {
            type: Number,
            default: 5,
        },
        placeholder: {
            type: String,
            default: '',
        },
        loadingText: {
            type: String,
            default: 'Loading...',
        },
        noResultsText: {
            type: String,
            default: 'No results',
        },
        searchingText: {
            type: String,
            default: 'Searching...',
        },
        defItemHeight: {
            type: Number,
            default: 43,
        },
        labelContent: {
            type: String,
            default: null,
        },
        editable: {
            type: Boolean,
            default: true,
        },
        focused: {
            type: Boolean,
            default: false,
        },
        showPanel: {
            type: Boolean,
            default: false,
        },
    },
    data: function() {
        return {
            focusedTrans: false,
            showPanelTrans: false,
            valueTrans: null,
        }
    },
    computed: {

        useMaxHeight: function() {
            return numOr(this.maxHeight, 200)
        },

        useDefItemHeight: function() {
            return numOr(this.defItemHeight, 43)
        },

        changeFocusedFromPopup: function () {
            //console.log('computed changeFocusedFromPopup')

            let vo = this

            //focusedTrans
            vo.focusedTrans = vo.focused

            return ''
        },

        changeShowPanelFromPopup: function () {
            // console.log('computed changeShowPanelFromPopup')

            let vo = this

            //showPanelTrans
            if (size(vo.items) > 0) {
                vo.showPanelTrans = vo.showPanel
            }
            else {
                vo.showPanelTrans = false
            }

            return ''
        },

        changeValueFromPopup: function () {
            //console.log('computed changeValueFromPopup')

            let vo = this

            //valueTrans
            if (isobj(vo.value)) {
                vo.valueTrans = vo.value[vo.keyText]
            }
            else {
                vo.valueTrans = vo.value
            }

            return ''
        },

        useTextFontSize: function() {
            let vo = this
            let s = vo.textFontSize
            s = replace(s, ';', '')
            return `font-size:${s};`
        },

        useTextColor: function() {
            //console.log('computed useTextColor')

            let vo = this

            return convertColor(vo.textColor)
        },

        useItemBackgroundColor: function() {
            //console.log('computed useItemBackgroundColor')

            let vo = this

            return convertColor(vo.itemBackgroundColor)
        },

        useItemBackgroundColorHover: function() {
            //console.log('computed useItemBackgroundColorHover')

            let vo = this

            return convertColor(vo.itemBackgroundColorHover)
        },

        useItemTextFontSize: function() {
            let vo = this
            let s = vo.itemTextFontSize
            s = replace(s, ';', '')
            return `font-size:${s};`
        },

        useItemTextColor: function() {
            //console.log('computed useItemTextColor')

            let vo = this

            return convertColor(vo.itemTextColor)
        },

        useItemTextColorHover: function() {
            //console.log('computed useItemTextColorHover')

            let vo = this

            return convertColor(vo.itemTextColorHover)
        },

        useItemPadding: function() {
            //console.log('computed useItemPadding')

            let vo = this

            //parseSpace
            let cs = parseSpace(vo.itemPaddingStyle)

            //padding
            let padding = `padding:${cs};`

            return padding
        },

        uesExpansionIconColor: function() {
            //console.log('computed uesExpansionIconColor')

            let vo = this

            return convertColor(vo.expansionIconColor)
        },

        useRotateDeg: function() {
            //console.log('computed useRotateDeg')

            let vo = this

            return vo.showPanelTrans ? 180 : 0
        },

    },
    methods: {

        getText: function(value) {
            //console.log('methods getText', value)

            let vo = this

            //valueTrans
            if (isobj(value)) {
                return value[vo.keyText]
            }
            else {
                return value
            }

        },

        selectText: function() {
            // console.log('methods selectText')

            let vo = this

            //check, 不可編輯時跳出
            if (!vo.editable) {
                return
            }

            //check, 若由滑鼠進行範圍選擇, 離開時位於組件外時, 會被popup視為滑鼠點擊至內容區外側(於外面mousuup), 故會自動隱藏選單, 得重新顯示
            if (!vo.showPanelTrans) {

                //triggerAll, 須於triggerEvent之後觸發
                vo.triggerAll({
                    showPanel: true,
                    focused: true,
                }, 'selectText')

            }

        },

        focusText: function() {
            // console.log('methods focusText')

            let vo = this

            //check, 不可編輯時跳出
            if (!vo.editable) {
                return
            }

            //check, 顯示中不需要在再次觸發
            if (vo.showPanelTrans) {
                return
            }

            //triggerAll, 須於triggerEvent之後觸發
            vo.triggerAll({
                showPanel: true,
                focused: true,
            }, 'focusText')

        },

        updateFocused: function(focused, from) {
            // console.log('methods updateFocused', focused, from)

            let vo = this

            //check, 不可編輯時跳出
            if (!vo.editable) {
                return
            }

            //triggerAll, 須於triggerEvent之後觸發
            vo.triggerAll({
                // showPanel: false, //不能觸發隱藏, 會導致點擊項目時先被隱藏panel導致無法觸發click事件
                focused, //失去焦點時還是需要觸發focused變更事件
            }, 'updateFocused')

        },

        updateShowPanel: function(showPanel, from) {
            // console.log('methods updateShowPanel', showPanel, from)

            let vo = this

            //check, 不可編輯時跳出
            if (!vo.editable) {
                return
            }

            //check, select模式無項目時不視為展開: 面板不會開啟, 故其後亦無關閉事件可將focused與showPanel改回(suggest模式之focused由文字框失焦改回)
            if (showPanel && vo.mode === 'select' && size(vo.items) === 0) {
                return
            }

            //triggerAll, 須於triggerEvent之後觸發
            vo.triggerAll({
                showPanel,
                focused: showPanel,
            }, 'updateShowPanel')

        },

        updateValue: function(value) {
            // console.log('methods updateValue', value)

            let vo = this

            //check, 不可編輯時跳出
            if (!vo.editable) {
                return
            }

            //save
            vo.valueTrans = value

            //triggerEvent
            vo.triggerEvent('input', value, null, 'updateValue') //文字框查詢關鍵字

            //triggerAll, 須於triggerEvent之後觸發
            vo.triggerAll({
                showPanel: true,
                focused: true,
            }, 'updateValue')

        },

        evKeydownItem: function(e, item, kitem) {
            evKeydownActivate(e, () => {
                this.clickItem(item, kitem)
            })
        },

        //evKeyupItem, 放開Enter選取; 只處理焦點所在項目本身之事件, 略過修飾鍵與組字中
        evKeyupItem: function(e, item, kitem) {
            evKeyupEnter(e, () => {
                this.clickItem(item, kitem)
            })
        },

        clickItem: function(item, kitem) {
            // console.log('methods clickItem', item, kitem)

            let vo = this

            //check, 不可編輯時跳出
            if (!vo.editable) {
                return
            }

            //triggerEvent
            vo.triggerEvent('input', item, kitem, 'clickItem')

            //triggerEvent
            vo.triggerEvent('click-item', item, kitem, 'clickItem')

            //triggerAll, 須於triggerEvent之後觸發
            vo.triggerAll({
                showPanel: false,
                focused: false,
            }, 'clickItem')

        },

        triggerEvent: function(name, item, kitem, from) {
            //console.log('methods triggerEvent', name, item, kitem, from)

            let vo = this

            //check, 不可編輯時跳出
            if (!vo.editable) {
                return
            }

            //$nextTick
            vo.$nextTick(() => {

                //emit
                vo.$emit(name, item, kitem)

            })

        },

        triggerAll: function(obj, from) {
            // console.log('methods triggerAll', obj, from)

            let vo = this

            //check, 不可編輯時跳出
            if (!vo.editable) {
                return
            }

            //param
            let showPanel = get(obj, 'showPanel', null)
            let focused = get(obj, 'focused', null)

            //setTimeout, 因多組件時update:showPanel於隱藏時可能出現popup先消失, 進而導致triggerEvent所觸發click事件被吃掉無法觸發, 且triggerEvent已用nextTick且triggerAll再用nextTick包過亦無法保證一定能延後觸發(讓click先觸發完), 故使用setTimeout強制延後觸發
            setTimeout(() => {

                //focused
                if (isbol(focused) && vo.focusedTrans !== focused) {
                    // console.log('triggerAll focused', focused, 'from', from)

                    //save
                    vo.focusedTrans = focused

                    //triggerEvent
                    vo.triggerEvent('update:focused', focused, null, 'triggerAll')

                }

                //showPanel
                if (isbol(showPanel) && vo.showPanelTrans !== showPanel) {
                    // console.log('triggerAll showPanel', showPanel, 'from', from)

                    //save
                    if (size(vo.items) > 0) {
                        vo.showPanelTrans = showPanel
                    }
                    else {
                        vo.showPanelTrans = false
                    }

                    //triggerEvent
                    vo.triggerEvent('update:showPanel', showPanel, null, 'triggerAll')

                }

            }, 20)

        },

    },
}
</script>

<style scoped>
/* 清單項目焦點輪廓: 預設不顯示, 僅鍵盤焦點時以套件焦點色(blue darken-1)顯示; 清單為可捲動容器故內縮 */
.WTextSuggestItem {
    outline: 2px none #1e88e5;
    outline-offset: -2px;
}
.WTextSuggestItem:focus-visible {
    outline: 2px solid #1e88e5;
    outline-offset: -2px;
    background: var(--item-bg-focus) !important;
    color: var(--item-color-focus) !important;
}
</style>

