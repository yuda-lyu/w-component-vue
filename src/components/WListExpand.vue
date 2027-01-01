<template>
    <div
        :changeItemActive="changeItemActive"
        v-domresize
        @domresize="resize"
    >

        <div
            :style="`height:${panelHeight}px;`"
        >

            <div ref="refHeader">
                <slot name="header">
                </slot>
            </div>

            <WPanelScrolly
                :style="`height:${listHeight}px;`"
            >

                <div
                    style=""
                    :key="kitem"
                    v-for="(item,kitem) in items"
                >

                    <WListExpandItem
                        :icon="getIcon(item)"
                        :text="getText(item)"
                        :textFontSize="itemTextFontSize"
                        :active="getActive(item)"
                        :paddingStyle="paddingStyle"
                        :backgroundColor="itemBackgroundColor"
                        :backgroundColorHover="itemBackgroundColorHover"
                        :backgroundColorActive="itemBackgroundColorActive"
                        :textColor="itemTextColor"
                        :textColorHover="itemTextColorHover"
                        :textColorActive="itemTextColorActive"
                        :iconSize="itemIconSize"
                        :iconColor="itemIconColor"
                        :iconColorHover="itemIconColorHover"
                        :iconColorActive="itemIconColorActive"
                        :expansionIcon="itemExpansionIcon"
                        :expansionIconSize="itemExpansionIconSize"
                        :expansionIconColor="itemExpansionIconColor"
                        :rippleColor="itemRippleColor"
                        @update:active="(b)=>{updateItemActive(getActive(item),b,item)}"
                        @click="ckItem(item)"
                    >

                        <template
                            v-slot:header="props"
                        >
                            <slot
                                name="item-header"
                                :item="getSlotItem(item,props)"
                            >
                            </slot>
                        </template>

                        <template
                            v-slot:content="props"
                        >
                            <slot
                                name="item-content"
                                :item="getSlotItem(item,props)"
                            >
                                <div style="padding:10px; font-size:0.9rem;">
                                    {{getDsp(item)}}
                                </div>
                            </slot>
                        </template>

                    </WListExpandItem>

                </div>

            </WPanelScrolly>

            <div ref="refFooter">
                <slot name="footer">
                </slot>
            </div>

        </div>

    </div>
</template>

<script>
import { mdiPlay } from '@mdi/js'
import get from 'lodash-es/get.js'
import some from 'lodash-es/some.js'
import each from 'lodash-es/each.js'
import size from 'lodash-es/size.js'
import every from 'lodash-es/every.js'
import isEqual from 'lodash-es/isEqual.js'
import cloneDeep from 'lodash-es/cloneDeep.js'
import isarr from 'wsemi/src/isarr.mjs'
import isEle from 'wsemi/src/isEle.mjs'
import isobj from 'wsemi/src/isobj.mjs'
import domResize from '../js/domResize.mjs'
import recheckResize from '../js/recheckResize.mjs'
import WPanelScrolly from './WPanelScrolly.vue'
import WListExpandItem from './WListExpandItem.vue'


/**
 * @vue-prop {Array} [items=[]] 輸入項目的字串陣列或物件陣列，預設[]
 * @vue-prop {String} [activeMode='one'] 輸入項目點擊成為活耀狀態模式字串，可選'one'與'multi'，預設'one'
 * @vue-prop {String|Object|Array} [itemActive=null] 輸入活耀項目物件，預設null
 * @vue-prop {String} [itemTextFontSize='1rem'] 輸入文字字型大小字串，預設'1rem'
 * @vue-prop {String} [keyText='text'] 輸入項目為物件時，存放顯示文字之欄位字串，預設'text'
 * @vue-prop {String} [keyIcon='icon'] 輸入項目為物件時，存放圖標之欄位字串，預設'icon'
 * @vue-prop {String} [keyDsp='dsp'] 輸入項目為物件時，存放說明文字之欄位字串，預設'dsp'
 * @vue-prop {Object} [paddingStyle={v:10,h:12}] 輸入內寬距離設定物件，可用鍵值為v、h、left、right、top、bottom，v代表同時設定top與bottom，h代表設定left與right，若有重複設定時後面鍵值會覆蓋前面，各鍵值為寬度數字，單位為px，預設{v:10,h:12}
 * @vue-prop {String} [itemBackgroundColor='white'] 輸入背景顏色字串，預設'white'
 * @vue-prop {String} [itemBackgroundColorHover='rgba(200,200,200,0.2)'] 輸入滑鼠移入時背景顏色字串，預設'rgba(200,200,200,0.2)'
 * @vue-prop {String} [itemBackgroundColorActive='orange lighten-1'] 輸入主動模式時背景顏色字串，預設'orange lighten-1'
 * @vue-prop {String} [itemTextColor='#444'] 輸入文字顏色字串，預設'#444'
 * @vue-prop {String} [itemTextColorHover='#222'] 輸入滑鼠移入時文字顏色字串，預設'#222'
 * @vue-prop {String} [itemTextColorActive='white'] 輸入主動模式時文字顏色字串，預設'white'
 * @vue-prop {Number} [itemIconSize=22] 輸入左側圖標之尺寸數字，單位px，預設22
 * @vue-prop {String} [itemIconColor='#444'] 輸入圖標顏色字串，預設'#444'
 * @vue-prop {String} [itemIconColorHover='#222'] 輸入滑鼠移入時圖標顏色字串，預設'#222'
 * @vue-prop {String} [itemIconColorActive='white'] 輸入主動模式時圖標顏色字串，預設'white'
 * @vue-prop {String} [itemExpansionIcon=mdiPlay] 輸入顯隱圖標字串，可為mdi,md,fa代號或mdi/js路徑，預設使用mdi的圖標(mdiPlay)
 * @vue-prop {Number} [itemExpansionIconSize=18] 輸入顯隱圖標尺寸數字，單位為px，預設18
 * @vue-prop {String} [itemExpansionIconColor='grey'] 輸入顯隱圖標顏色字串，預設'grey'
 * @vue-prop {String} [itemRippleColor='rgba(255,255,255,0.4)'] 輸入ripple效果顏色字串，預設'rgba(255,255,255,0.4)'
 */
export default {
    directives: {
        domresize: domResize(),
    },
    components: {
        WPanelScrolly,
        WListExpandItem,
    },
    props: {
        items: {
            type: Array,
            default: () => [],
        },
        activeMode: {
            type: String,
            default: 'one',
        },
        itemActive: {
            type: [String, Object, Array],
            default: null,
        },
        itemTextFontSize: {
            type: String,
            default: '1rem',
        },
        keyText: {
            type: String,
            default: 'text',
        },
        keyIcon: {
            type: String,
            default: 'icon',
        },
        keyDsp: {
            type: String,
            default: 'dsp',
        },
        paddingStyle: {
            type: Object,
            default: () => {
                return {
                    v: 10,
                    h: 12,
                }
            },
        },
        itemBackgroundColor: {
            type: String,
            default: 'white',
        },
        itemBackgroundColorHover: {
            type: String,
            default: 'rgba(200,200,200,0.2)',
        },
        itemBackgroundColorActive: {
            type: String,
            default: 'orange lighten-1',
        },
        itemTextColor: {
            type: String,
            default: '#444',
        },
        itemTextColorHover: {
            type: String,
            default: '#222',
        },
        itemTextColorActive: {
            type: String,
            default: 'white',
        },
        itemIconSize: {
            type: Number,
            default: 22,
        },
        itemIconColor: {
            type: String,
            default: '#444',
        },
        itemIconColorHover: {
            type: String,
            default: '#222',
        },
        itemIconColorActive: {
            type: String,
            default: 'white',
        },
        itemExpansionIcon: {
            type: String,
            default: mdiPlay,
        },
        itemExpansionIconSize: {
            type: Number,
            default: 18,
        },
        itemExpansionIconColor: {
            type: String,
            default: 'grey',
        },
        itemRippleColor: {
            type: String,
            default: 'rgba(255,255,255,0.4)',
        },
    },
    data: function() {
        return {

            panelHeight: 0,
            listHeight: 0,

            itemActiveTrans: null,

        }
    },
    computed: {

        changeItemActive: function() {
            let vo = this
            vo.itemActiveTrans = vo.itemActive
            return ''
        },

        isObjValue: function() {
            //console.log('computed isObjValue')

            let vo = this

            //check, 因every([])=true
            if (size(vo.items) === 0) {
                return false
            }
            return every(vo.items, (v) => {
                return isobj(v)
            })
        },

    },
    methods: {

        resize: function(msg) {
            // console.log('methods resize', msg)

            let vo = this

            //panelHeight
            vo.panelHeight = msg.snew.offsetHeight

            //headerHeight
            let headerHeight = 0
            let eleHeader = get(vo, '$refs.refHeader')
            if (isEle(eleHeader)) {
                headerHeight = eleHeader.offsetHeight
            }

            //footerHeight
            let footerHeight = 0
            let eleFooter = get(vo, '$refs.refFooter')
            if (isEle(eleFooter)) {
                footerHeight = eleFooter.offsetHeight
            }

            //listHeight
            let listHeight = vo.panelHeight - headerHeight - footerHeight
            // console.log('vo.panelHeight', vo.panelHeight, 'headerHeight', headerHeight, 'footerHeight', footerHeight)
            // console.log('listHeight', listHeight)

            //check
            if (listHeight > 0 && vo.listHeight !== listHeight) {
                vo.listHeight = listHeight
            }

            //recheckResize, 事件待送期間尺寸又變者, 於恢復為所報之尺寸後再處理一次
            recheckResize(vo, 'root', msg, () => {
                vo.resize(msg)
            })

        },

        getIcon: function(item) {
            let vo = this
            if (vo.isObjValue) {
                return get(item, vo.keyIcon, '')
            }
            return ''
        },

        getText: function(item) {
            let vo = this
            if (vo.isObjValue) {
                let t = get(item, vo.keyText, '')
                return t
            }
            return item
        },

        getDsp: function(item) {
            let vo = this
            if (vo.isObjValue) {
                let t = get(item, vo.keyDsp, '')
                return t
            }
            return item
        },

        getActive: function(item) {
            // console.log('methods getActive', item)

            let vo = this

            let b = false
            if (vo.activeMode === 'one') {
                b = isEqual(item, vo.itemActiveTrans)
            }
            else if (vo.activeMode === 'multi') {
                b = some(vo.getItemActives(), (v) => isEqual(item, v))
            }
            // console.log('getActive', b, 'item', item, 'itemActiveTrans', vo.itemActiveTrans)

            return b
        },

        //getItemActives, 取多選之現值, 不是陣列(如未給值之null、字串)視為沒有展開任何項
        getItemActives: function() {
            let vo = this
            return isarr(vo.itemActiveTrans) ? vo.itemActiveTrans : []
        },

        updateItemActive: function(active, toActive, item) {
            // console.log('methods updateItemActive', active, toActive, item)

            let vo = this

            //itemActiveTemp
            let itemActiveTemp = cloneDeep(vo.activeMode === 'multi' ? vo.getItemActives() : vo.itemActiveTrans)

            function add() {
                if (vo.activeMode === 'one') {
                    itemActiveTemp = item
                    // console.log('add0 itemActiveTemp', itemActiveTemp)
                }
                else if (vo.activeMode === 'multi') {
                    // console.log('add1 itemActiveTemp', itemActiveTemp)
                    itemActiveTemp.push(cloneDeep(item))
                    // console.log('add2 itemActiveTemp', cloneDeep(item))
                }
            }

            function remove() {
                if (vo.activeMode === 'one') {
                    itemActiveTemp = null
                    // console.log('remove0 itemActiveTemp', itemActiveTemp)
                }
                else if (vo.activeMode === 'multi') {
                    // console.log('remove1 itemActiveTemp', cloneDeep(itemActiveTemp), cloneDeep(item))
                    let ts = []
                    each(itemActiveTemp, (v) => {
                        if (!isEqual(item, v)) {
                            ts.push(v)
                        }
                    })
                    itemActiveTemp = ts
                    // console.log('remove2 itemActiveTemp', cloneDeep(itemActiveTemp), cloneDeep(item))
                }
            }

            //toggle
            // console.log('active', active, 'toActive', toActive)
            if (!active && toActive) {
                // console.log('目前隱藏, 點擊得顯示')
                add()
            }
            else if (active && !toActive) {
                // console.log('目前顯示, 點擊得隱藏')
                remove()
            }

            //update
            vo.itemActiveTrans = itemActiveTemp
            // console.log('itemActiveTemp', cloneDeep(itemActiveTemp))

            //nextTick
            vo.$nextTick(() => {

                //emit
                vo.$emit('update:itemActive', cloneDeep(itemActiveTemp))
                // console.log('itemActive', cloneDeep(itemActiveTemp))

            })

        },

        getSlotItem(item, props) {
            // console.log('methods getSlotItem', item, props)

            let vo = this

            let msg = null
            if (vo.isObjValue) {
                msg = {
                    ...item,
                    ...props,
                }
            }
            else {
                msg = {
                    item,
                    ...props,
                }
            }

            return msg
        },

        ckItem: function(item) {
            // console.log('methods ckItem', item)

            let vo = this

            //nextTick
            vo.$nextTick(() => {

                //emit
                vo.$emit('click', cloneDeep(item))

            })

        },

    }
}
</script>

<style scoped>
</style>
