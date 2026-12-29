<template>
    <div>

        <WTree
            ref="wt"
            :viewHeightMax="viewHeightMax"
            :defaultDisplayLevel="defaultDisplayLevel"
            :indent="indent"
            :iconSize="useIconSize"
            :iconToggleColor="iconToggleColor"
            :iconToggleBackgroundColor="iconToggleBackgroundColor"
            :iconToggleBackgroundColorHover="iconToggleBackgroundColorHover"
            :itemRippleColor="rippleColor"
            :filterKeywords="filterKeywords"
            :funFilter="funFilter"
            :loadingText="loadingText"
            :noResultsText="lockFromSetData?'':noResultsText"
            :searchingText="searchingText"
            :defItemHeight="useDefItemHeight"
            :itemsPreload="itemsPreload"
            :show="show"
            @change-view-items="(msg)=>{$emit('change-view-items',msg)}"
            @change-height-of-items="(msg)=>{$emit('change-height-of-items',msg)}"
        >
            <template v-slot:head="props">

                <div :style="`${useItemHeightMin} min-width:${lineNumberWidth}px; display:flex; align-items:center; justify-content:end;`">
                    <div :style="`font-size:0.8rem; padding-top:1px; color:#f26; user-select:none;`">{{props.index+1}}</div>
                </div>

            </template>

            <template v-slot:item="props">

                <div :style="`${useItemHeightMin} display:flex; align-items:center;`">

                    <div style="display:flex;">
                        <div :style="`padding-right:5px; color:${useColors.keyColor};`" v-if="getKey(props.data)!==''">
                            {{getKey(props.data)}}:
                        </div>
                        <div :style="`padding-right:3px; color:${useColors.keyColor};`" v-if="getType(props.data)!==''">
                            {{getType(props.data)}}
                        </div>
                        <div :style="`color:${getTextTypeColor(props.data)};`">
                            {{getText(props.data)}}
                        </div>
                    </div>

                    <div :style="`padding-left:5px; color:${useColors.keyNumbersColor};`">
                        {{genBlock(props.data)}}
                    </div>

                </div>
            </template>
        </WTree>

        <div style="padding:12px; font-size:0.8rem;" v-if="lockFromSetData">
            {{loadingText}}
        </div>

    </div>
</template>

<script>
// import each from 'lodash-es/each.js'
// import map from 'lodash-es/map.js'
// import get from 'lodash-es/get.js'
import size from 'lodash-es/size.js'
// import keys from 'lodash-es/keys.js'
// import last from 'lodash-es/last.js'
import cloneDeep from 'lodash-es/cloneDeep.js'
import isNumber from 'lodash-es/isNumber.js'
// import isString from 'lodash-es/isString.js'
// import isBoolean from 'lodash-es/isBoolean.js'
// import isArray from 'lodash-es/isArray' //會誤判function為arra.js'
// import isObject from 'lodash-es/isObject' //會誤判function為objec.js'
// import isFunction from 'lodash-es/isFunction.js'
// import toString from 'lodash-es/toString.js'
// import cint from 'wsemi/src/cint.mjs'
import cstr from 'wsemi/src/cstr.mjs'
import isarr from 'wsemi/src/isarr.mjs'
import isobj from 'wsemi/src/isobj.mjs'
import iseobj from 'wsemi/src/iseobj.mjs'
import isstr from 'wsemi/src/isstr.mjs'
import isestr from 'wsemi/src/isestr.mjs'
import isbol from 'wsemi/src/isbol.mjs'
import isfun from 'wsemi/src/isfun.mjs'
// import sep from 'wsemi/src/sep.mjs'
// import convertToTree from 'wsemi/src/convertToTree.mjs'
// import genID from 'wsemi/src/genID.mjs'
import genID from 'wsemi/src/genID.mjs'
// import genPm from 'wsemi/src/genPm.mjs'
// import delay from 'wsemi/src/delay.mjs'
import waitFun from 'wsemi/src/waitFun.mjs'
// import debounce from 'wsemi/src/debounce.mjs'
import haskey from 'wsemi/src/haskey.mjs'
import convertColor from '../js/convertColor.mjs'
// import binarySearch from '../js/binarySearch.mjs'
// import globalMemory from '../js/globalMemory.mjs'
import convertToTreeWk from '../js/convertToTreeWk.wk.umd.js'
// import WPanelScrollyCore from './WPanelScrollyCore.vue'
// import WDynamicList from './WDynamicList.vue'
import createLatestTask from '../js/createLatestTask.mjs'
import WTree from './WTree.vue'
import numOr from '../js/numOr.mjs'


// //gm
// let gm = globalMemory()


/**
 * @vue-prop {Array|Object} [data={}] 輸入資料陣列或物件，預設{}
 * @vue-prop {Number} [viewHeightMax=400] 輸入顯示區最大高度，單位為px，若給予非數字則自動依照當前顯隱最高內容調整，預設400
 * @vue-prop {Number} [defaultDisplayLevel=null] 輸入初始展開層數數字，若輸入1就是預設展開至第1層，第2層(含)以下則都隱藏，若輸入null就是全展開，預設null
 * @vue-prop {Number} [indent=1] 輸入縮排比率數字，若使用1就是1倍的圖標寬度(24px)+2*separation(3px)，預設1
 * @vue-prop {Number} [iconSize=24] 輸入顯隱icon按鈕高度數字，單位為px，預設24
 * @vue-prop {String} [iconToggleColor='grey'] 輸入顯隱icon按鈕顏色字串，預設'grey'
 * @vue-prop {String} [iconToggleBackgroundColor='transparent'] 輸入顯隱icon按鈕背景顏色字串，預設'transparent'
 * @vue-prop {String} [iconToggleBackgroundColorHover='rgba(128,128,128,0.15)'] 輸入滑鼠移入時顯隱icon按鈕背景顏色字串，預設'rgba(128,128,128,0.15)'
 * @vue-prop {String} [filterKeywords=''] 輸入過濾關鍵字字串，多關鍵字用空白分隔，預設''
 * @vue-prop {Function} [funFilter=null] 輸入過濾時呼叫處理函數，可使用sync或async函數，傳入為各項目物件資料，若為sync函數回傳布林值，若為async函數等待resolve結果為布林值，代表項目內是否含有關鍵字，預設null
 * @vue-prop {String} [loadingText='Loading...'] 輸入載入中字串，預設'Loading...'
 * @vue-prop {String} [noResultsText='No results'] 輸入無過濾結果字串，預設'No results'
 * @vue-prop {String} [searchingText='Searching...'] 輸入搜索中字串，預設'Searching...'
 * @vue-prop {Number} [defItemHeight=24] 輸入按需顯示時各項目預設最小高度(min-height)值，給越準或給大部分項目的高度則渲染速度越快，單位為px，預設24
 * @vue-prop {Number} [=null] 輸入按需顯示時各項目圖標預設最小高度(min-height)值，通常不給由defItemHeight決定，若有給則取與defItemHeight之較大者，單位為px，預設null
 * @vue-prop {Number} [itemsPreload=5] 輸入上下方預先載入元素數量，預設5
 * @vue-prop {String} [keyColor='grey darken-2'] 輸入鍵值顏色字串，預設'grey darken-2'
 * @vue-prop {String} [keyNumbersColor='grey lighten-1'] 輸入鍵值內含子節點數量顏色字串，預設'grey lighten-1'
 * @vue-prop {String} [numColor='indigo accent-2'] 輸入值為數值時的顏色字串，預設'indigo accent-2'
 * @vue-prop {String} [strColor='orange accent-2'] 輸入值為字串時的顏色字串，預設'orange accent-2'
 * @vue-prop {String} [bolColor='light-green lighten-1'] 輸入值為布林值時的顏色字串，預設'light-green lighten-1'
 * @vue-prop {String} [funColor='purple accent-2'] 輸入值為函數時的顏色字串，預設'purple accent-2'
 * @vue-prop {String} [defaultColor='grey darken-4'] 輸入值為其他類型時的顏色字串，預設'grey darken-4'
 * @vue-prop {String} [rippleColor='rgba(200,200,200,0.4)'] 輸入ripple效果顏色字串，預設'rgba(200,200,200,0.4)'
 * @vue-prop {Boolean} [show=true] 輸入是否為顯示模式，預設true，供組件嵌入popup時, 因先初始化但尚未顯示不需渲染, 可給予show=false避免無限偵測與重算高度問題
 */
export default {
    components: {
        // WPanelScrollyCore,
        // WDynamicList,
        WTree,
    },
    props: {
        data: {
            type: [Array, Object],
            default: () => {
                return {}
            },
        },
        viewHeightMax: {
            type: Number,
            default: 400,
        },
        defaultDisplayLevel: {
            type: Number,
            default: null,
        },
        indent: {
            type: Number,
            default: 1,
        },
        iconSize: {
            type: Number,
            default: 24,
        },
        iconToggleColor: {
            type: String,
            default: 'grey',
        },
        iconToggleBackgroundColor: {
            type: String,
            default: 'transparent',
        },
        iconToggleBackgroundColorHover: {
            type: String,
            default: 'rgba(128,128,128,0.15)',
        },
        filterKeywords: {
            type: String,
            default: '',
        },
        funFilter: {
            type: Function,
            default: null,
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
            default: 24,
        },
        itemsPreload: {
            type: Number,
            default: 5,
        },
        keyColor: {
            type: String,
            default: 'grey darken-2',
        },
        keyNumbersColor: {
            type: String,
            default: 'grey lighten-1',
        },
        numColor: {
            type: String,
            default: 'indigo accent-2',
        },
        strColor: {
            type: String,
            default: 'orange accent-2',
        },
        bolColor: {
            type: String,
            default: 'light-green lighten-1',
        },
        funColor: {
            type: String,
            default: 'purple accent-2',
        },
        defaultColor: {
            type: String,
            default: 'grey darken-4',
        },
        rippleColor: {
            type: String,
            default: 'rgba(200,200,200,0.4)',
        },
        show: {
            type: Boolean,
            default: true,
        },
    },
    data: function() {
        return {
            // dbcRefresh: debounce(),
            // dbc: debounce(),

            // mmkey: null,

            lockFromSetData: false, //上鎖, 指定數據時禁止變更

            useColors: {}, //因模板初始化就會用到, 故得預設空物件
            root: '___root___', //輸入數據為物件時, 會預設放在root內才能提供顯隱功能
            lineNumberWidth: 0, //列號區寬度

        }
    },
    beforeDestroy: function() {
        //console.log('beforeDestroy')

        let vo = this

        //使進行中之設定資料與等待作廢; ___destroyed___刻意不宣告於data使其為非響應式
        vo.___destroyed___ = true
        vo.___tagSetDataNow___ = null
        if (vo.___convertTask___) {
            vo.___convertTask___.drop()
        }

    },
    watch: {

        data: {
            immediate: true,
            deep: true,
            handler(value) {
                // console.log('watch data', value)

                let vo = this

                //setData
                vo.setData(value)

            }
        }

    },
    computed: {

        useIconSize: function() {
            return numOr(this.iconSize, 24)
        },

        useDefItemHeight: function() {
            return numOr(this.defItemHeight, 24)
        },

        changeColors: function() {
            //console.log('computed changeColors')

            let vo = this

            //convertColors
            vo.convertColors()

            return ''
        },

        // changeFilterKeyWords: function() {
        //     //console.log('computed changeFilterKeyWords')

        //     let vo = this

        //     //ft to trigger
        //     let ft = vo.filterKeywords

        //     //refreshDebounce
        //     vo.refreshDebounce('changeFilterKeyWords')

        //     return ft
        // },

        useItemHeightMin: function() {
            //console.log('computed useItemHeightMin')

            let vo = this

            return `min-height:${Math.max(vo.useIconSize, vo.useDefItemHeight)}px;`
        },

    },
    methods: {

        convertColors: function() {
            //console.log('methods convertColors')

            let vo = this

            //check
            if (iseobj(vo.useColors)) {
                return
            }

            //useColors
            let useColors = {
                numColor: convertColor(vo.numColor),
                strColor: convertColor(vo.strColor),
                bolColor: convertColor(vo.bolColor),
                funColor: convertColor(vo.funColor),
                defaultColor: convertColor(vo.defaultColor),
                keyColor: convertColor(vo.keyColor),
                keyNumbersColor: convertColor(vo.keyNumbersColor),
            }

            //save
            vo.useColors = useColors

        },

        parseData: async function(data) {
            // console.log('methods parseData', data)

            let vo = this

            //convertToTree
            // console.log('convertToTree1', cloneDeep(data))
            // let items = convertToTree(data, { bindRoot: vo.root })
            let items = await convertToTreeWk(data, { bindRoot: vo.root })
            // console.log('convertToTree2', cloneDeep(items))

            return items
        },

        setData: function(data) {
            // console.log('methods setData', data)

            let vo = this

            //此次設定之代號, 於await之前取得並記於實例(刻意不宣告於data使其為非響應式), 供await之後比對; data經Worker轉換之耗時隨資料量而異, 較早之設定可能較晚完成, 較早之設定後到不得覆寫較晚一次之結果
            let tagSet = genID()

            //___convertTask___, 轉換資料同時最多一個執行中與一個等待中, 使連續變更時不逐次轉換(刻意不宣告於data使其為非響應式)
            if (!vo.___convertTask___) {
                vo.___convertTask___ = createLatestTask()
            }

            async function core() {

                //check, 元件已移除者不處理
                if (vo.___destroyed___) {
                    return
                }

                //___tagSetDataNow___
                vo.___tagSetDataNow___ = tagSet

                //lock
                vo.lockFromSetData = true

                //check, 不是陣列或物件者: 先前給過資料時清除, 不留舊資料; 尚未給過資料者不處理
                let bClear = !isarr(data) && !isobj(data)
                if (bClear && !vo.___hasSetData___) {
                    return 'data is not an array or object'
                }
                vo.___hasSetData___ = true

                //convertColors, 解析資料比computed還快, 故需先執行轉換顏色
                vo.convertColors()

                //tree
                let tree = []
                if (bClear) {

                    //清除不須轉換, 並捨棄等待轉換之較早資料
                    vo.___convertTask___.drop()

                }
                else {

                    //cloneDeep
                    let dataNow = cloneDeep(data)
                    // console.log('data', cloneDeep(data))

                    //parseData, convertToTree轉出預設有root
                    let r = await vo.___convertTask___.run(() => vo.parseData(dataNow))

                    //check, 等待轉換期間已被較晚之設定取代
                    if (!r.done) {
                        return
                    }
                    tree = r.result

                }

                //check, 已被較晚之設定取代則放棄(以最後一次為準), 不再寫入tree
                if (vo.___tagSetDataNow___ !== tagSet) {
                    return
                }
                // console.log('parseData tree', cloneDeep(tree))

                // //save
                // //vo.rows = rows
                // gm.set(vo.mmkey, rows)

                //wait wt, 組件初始化時會先觸發computed才會有實體元素出現, 故得用waitFun等待
                await waitFun(() => {
                    return vo.$refs.wt !== undefined || vo.___tagSetDataNow___ !== tagSet //已被取代或元件已移除者不再等待
                }, { timeInterval: 20 })

                //check, 已被較晚之設定取代則放棄(以最後一次為準), 不設定tree
                if (vo.___tagSetDataNow___ !== tagSet) {
                    return
                }

                //setData
                if (vo.$refs.wt) { //於async中組件切換時還是有可能消失
                    await vo.$refs.wt.setData(tree)
                }

                //check, 設定tree期間已被較晚之設定取代則放棄(後續處理由較晚之設定進行)
                if (vo.___tagSetDataNow___ !== tagSet) {
                    return
                }

                //getLineNumberWidth
                vo.getLineNumberWidth()

            }

            //core
            core()
                .catch((err) => {
                    console.log(err)
                })
                .finally(() => {

                    //unlock, 已被較晚之設定取代者不解鎖, 由較晚之設定完成時解鎖
                    if (vo.___tagSetDataNow___ === tagSet) {
                        vo.lockFromSetData = false
                    }

                })

        },

        getLineNumberWidth: function() {
            // console.log('methods getLineNumberWidth')

            let vo = this

            async function core() {

                //wait wt, 組件初始化時會先觸發computed才會有實體元素出現, 故得用waitFun等待
                await waitFun(() => {
                    return vo.$refs.wt !== undefined || vo.___destroyed___ === true //元件已移除者不再等待
                }, { timeInterval: 20 })

                //check
                if (!vo.$refs.wt) { //於async中組件切換時還是有可能消失
                    return
                }

                //getRows
                let rows = vo.$refs.wt.getRows()

                //n, json展開後總列數
                let n = size(rows)
                // console.log('size(rows)', n)

                //nn, 最大列號之字元數
                let nn = cstr(Math.max(n, 1)).length //無任何列時同1列

                //lineNumberWidth, 每個字元概估使用寬度8px, 若為111這種就會很窄, 若為999就會較寬, 故多0.5字元數避免過窄
                let lineNumberWidth = (nn + 0.5) * 8

                //save lineNumberWidth
                vo.lineNumberWidth = lineNumberWidth

            }

            //core
            core()
                .catch((err) => {
                    console.log(err)
                })

        },

        genBlock: function(nodeData) {
            // console.log('methods genBlock', nodeData)

            // let vo = this

            //bk
            let bk = ''
            if (nodeData.type === 'object') {
                bk = `{${nodeData.numOfChilren}}`
            }
            else if (nodeData.type === 'array') {
                bk = `[${nodeData.numOfChilren}]`
            }

            return bk
        },

        getKey: function(nodeData) {
            // console.log('methods getKey', nodeData)

            let vo = this

            let k = ''
            if (isestr(nodeData.key) || isNumber(nodeData.key)) {
                k = nodeData.key
            }
            if (k === vo.root) {
                k = ''
            }

            return k
        },

        getType: function(nodeData) {
            // console.log('methods getType', nodeData)

            // let vo = this

            //t
            let t = ''
            if (nodeData.type !== 'node') {
                t = nodeData.type
            }

            return t
        },

        getText: function(nodeData) {
            // console.log('methods getText', nodeData)

            // let vo = this

            //t
            let t = ''
            if (nodeData.type === 'node') {
                t = nodeData.text
            }

            return t
        },

        getTextTypeColor: function(nodeData) {
            // console.log('methods getTextTypeColor', nodeData)

            let vo = this

            let c = vo.useColors.defaultColor
            if (nodeData.type === 'node') {

                //kc
                let kc = ''
                if (isNumber(nodeData.text)) {
                    kc = 'numColor'
                }
                else if (isstr(nodeData.text)) {
                    kc = 'strColor'
                }
                else if (isbol(nodeData.text)) {
                    kc = 'bolColor'
                }
                else if (isfun(nodeData.text)) {
                    kc = 'funColor'
                }

                //check
                if (haskey(vo.useColors, kc)) {
                    c = vo.useColors[kc]
                }

            }

            return c
        },

        toggleItemsByFun: function(cb) {
            // console.log('methods toggleItemsByFun', cb)

            let vo = this

            return vo.$refs.wt.toggleItemsByFun(cb)
        },

        toggleItemsAll: function(toUnfolding) {
            // console.log('methods toggleItemsAll', toUnfolding)

            let vo = this

            return vo.$refs.wt.toggleItemsAll(toUnfolding)
        },

    },
}
</script>

<style scoped>
</style>

