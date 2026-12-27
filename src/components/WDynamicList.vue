<template>
    <WPanelScrollyCore
        ref="wpsc"
        :scrollTop.sync="scrollTop"
        :viewHeightMax="viewHeightMax"
        :changeFilterKeyWords="changeFilterKeyWords"
        @change-infor="changeInfor"
    >

        <!-- panel內需使用單1個div顯示動態內容, 若有多個div會因panel渲染時有次序顯示問題, 導致捲軸多次更新, 體驗上不佳且會多重觸發scroll事件, 故上下撐開區改用padding-top與padding-bottom處理 -->
        <div :style="`padding-top:${itemsHeightPre}px; padding-bottom:${itemsHeightAft}px;`">

            <template v-for="(item,kitem) in useItems">
                <div
                    ref="wdsDiv"
                    :key="`kitem-${kitem}`"
                    :style="`_opacity:${item.nowShow?1:0.001};`"
                    :kitem="kitem"
                    :index="item.index"
                    :nowShow="'c:'+item.nowShow"
                    :y="item.y"
                    :h="item.height"
                    :top="item.top"
                >

                    <slot
                        :row="item.row"
                        :index="item.index"
                    ></slot>

                </div>
            </template>

        </div>

        <div :style="`${useStatePadding} font-size:0.8rem;`" v-if="!disableLoadingText && lockFromSetRows">
            {{loadingText}}
        </div>

        <template v-else>

            <!-- 因暫時還沒刷新需顯示項目(useItems.length=0), 又確定已有搜尋結果searchingResults>0, 才顯示searchingText -->
            <div :style="`${useStatePadding} font-size:0.8rem;`" v-if="useItems.length===0 && searchingResults>0">
                {{searchingText}}
            </div>

            <template v-else>

                <!-- 已確定無搜尋結果searchingResults=0, 才顯示noResultsText -->
                <div :style="`${useStatePadding} font-size:0.8rem;`" v-if="searchingResults===0 && noResultsText!==''">
                    {{noResultsText}}
                </div>

            </template>

        </template>

    </WPanelScrollyCore>
</template>

<script>
import get from 'lodash-es/get.js'
import each from 'lodash-es/each.js'
import map from 'lodash-es/map.js'
import join from 'lodash-es/join.js'
import isNumber from 'lodash-es/isNumber.js'
import values from 'lodash-es/values.js'
import isEqual from 'lodash-es/isEqual.js'
import size from 'lodash-es/size.js'
import toString from 'lodash-es/toString.js'
import cloneDeep from 'lodash-es/cloneDeep.js'
import cint from 'wsemi/src/cint.mjs'
import genID from 'wsemi/src/genID.mjs'
import delay from 'wsemi/src/delay.mjs'
import isarr from 'wsemi/src/isarr.mjs'
import isearr from 'wsemi/src/isearr.mjs'
import isstr from 'wsemi/src/isstr.mjs'
import isnum from 'wsemi/src/isnum.mjs'
import iseobj from 'wsemi/src/iseobj.mjs'
import isfun from 'wsemi/src/isfun.mjs'
import isint from 'wsemi/src/isint.mjs'
import isp0int from 'wsemi/src/isp0int.mjs'
import isbol from 'wsemi/src/isbol.mjs'
import isEle from 'wsemi/src/isEle.mjs'
import ispm from 'wsemi/src/ispm.mjs'
import arrFilterByKeywords from 'wsemi/src/arrFilterByKeywords.mjs'
import o2j from 'wsemi/src/o2j.mjs'
import debounce from 'wsemi/src/debounce.mjs'
import pmThrottle from 'wsemi/src/pmThrottle.mjs'
import domIsRendered from 'wsemi/src/domIsRendered.mjs'
import binarySearch from '../js/binarySearch.mjs'
import globalMemory from '../js/globalMemory.mjs'
import parseSpace from '../js/parseSpace.mjs'
import numOr from '../js/numOr.mjs'
import WPanelScrollyCore from './WPanelScrollyCore.vue'


//gm
let gm = globalMemory()


/**
 * @vue-prop {Array} [rows=[]] 輸入資料陣列，預設[]，各元素配合slot顯示即可，slot內提供row與irow，對應原始rows內各元素與指標，另外各元素slot時不要用margin避免計算高度有誤差
 * @vue-prop {String} [filterKeywords=''] 輸入過濾關鍵字字串，多關鍵字用空白分隔，預設''
 * @vue-prop {Number} [viewHeightMax=400] 輸入顯示區最大高度，單位為px，預設400
 * @vue-prop {Number} [itemMinHeight=24] 輸入各元素顯示高度，單位為px，預設24，會於真實顯示後自動更新高度，原則上盡量設定為最多項目可能的高度值，而按需顯示時才自動調整避免大幅刷新
 * @vue-prop {Number} [itemsPreload=5] 輸入上下方預先載入元素數量，預設5
 * @vue-prop {String} [loadingText='Loading...'] 輸入載入中字串，預設'Loading...'
 * @vue-prop {String} [noResultsText='No results'] 輸入無過濾結果字串，預設'No results'
 * @vue-prop {String} [searchingText='Searching...'] 輸入搜索中字串，預設'Searching...'
 * @vue-prop {Object} [statePaddingStyle={v:12,h:12}] 輸入狀態區內寬距離設定物件，可用鍵值為v、h、left、right、top、bottom，v代表同時設定top與bottom，h代表設定left與right，若有重複設定時後面鍵值會覆蓋前面，各鍵值為寬度數字，單位為px，預設{v:12,h:12}
 * @vue-prop {Boolean} [show=true] 輸入是否為顯示模式布林值，預設true，供組件嵌入popup時, 因先初始化但尚未顯示不需渲染, 可給予show=false避免無限偵測與重算高度問題，另組件或其祖先為display:none、不在頁面中時亦自動略過量測, 顯示後重算
 */
export default {
    components: {
        WPanelScrollyCore,
    },
    props: {
        rows: {
            type: Array,
            default: () => [],
        },
        filterKeywords: {
            type: String,
            default: '',
        },
        viewHeightMax: {
            type: Number,
            default: 400,
        },
        itemMinHeight: {
            type: Number,
            default: 24,
        },
        itemsPreload: {
            type: Number,
            default: 5,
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
        statePaddingStyle: {
            type: Object,
            default: () => {
                return {
                    v: 12,
                    h: 12,
                }
            },
        },
        show: {
            type: Boolean,
            default: true,
        },
    },
    data: function() {
        return {
            pmtRefresh: pmThrottle(),
            dbcRefresh: debounce(),

            mmkey: genID(), //beforeMount內無法變更data, mounted內會晚於computed, 故優先放於data生成
            // mmkey: (() => {
            //     let id = genID()
            //     console.log('data gen mmkey', id)
            //     return id
            // })(),

            changeHeight: true, //是否有變更高度, 初始化給true使第一次顯示能自動重算節點高度
            changeDisplay: false, //是否有變更節點顯隱狀態
            changeFilter: false, //是否有變更過濾關鍵字

            lockFromSetRows: false, //上鎖, 指定數據時禁止變更
            lockFromProcess: false, //上鎖, 使能由外部強制變更內部數據items而不會重產items
            lockFromRefreshUseItems: false, //上鎖, 顯示與調整items高度時禁止變更
            retryRendered: false, //是否已排定因未被繪製而略過刷新後之重試
            disableLoadingText: false, //禁止顯示載入中文字, 小數據時自動使用
            searchingResults: -1, //過濾結果, -1初始無狀態, 0過濾無結果, >0有結果

            scrollTop: 0, //捲動值
            scrollInfor: null, //目前捲軸資訊

            lockedAnchorIdx: null, //鎖定的窗口頂A index(拖bar往下時鎖定), 使indStart固定不往上漂, 避免上方項目被拉進渲染往下擠

            filterKeywordsTemp: '', //上次過濾關鍵字

            rowsTemp: null, //setRowsCore被lockFromProcess擋住時暫存待重套之rows(修鎖丟rows致空樹bug, latest-wins單槽)

            itemsHeight: 0, //全部節點高度
            // itemsHeightTemp: 0, //上次全部節點高度
            itemsHeightPre: 0,
            itemsHeightAft: 0,
            useItems: [], //實際需顯示節點陣列
            emItemsTemp: [], //實際需顯示節點之指標陣列

        }
    },
    mounted: function() {
        //console.log('mounted')

        let vo = this

        //refresh, watch時觸發的change因為元素沒實際高度故無法自動調整, 得於mounted再觸發一次
        vo.refresh('mounted')

    },
    beforeDestroy: function() {
        //console.log('beforeDestroy')

        let vo = this

        //remove
        if (vo.mmkey !== null) {
            gm.remove(vo.mmkey)
        }

        //清除rowsTemp, 因processItems是async, 其finally亦會於beforeDestroy之後才觸發, 故於beforeDestroy得先清避免finally拿去使用
        vo.rowsTemp = null

    },
    watch: {

        rows: {
            immediate: true,
            deep: true,
            handler(value) {
                // console.log('watch rows', value)

                let vo = this

                //setRows
                vo.setRows(value)

            }
        },

        show: function(value) {
            // console.log('watch show', value)

            let vo = this

            //refresh, show轉為true時刷新: show為false期間之setRows、過濾等皆略過量測(見isRendered), 且只改prop時不一定有尺寸或顯隱事件觸發刷新; 延至DOM更新後, 使同時進行之顯示(如彈窗開啟)已套用
            if (value) {
                vo.$nextTick(() => {
                    vo.refresh('show')
                })
            }

        },

    },
    computed: {

        changeFilterKeyWords: function() {
            //console.log('computed changeFilterKeyWords')

            let vo = this

            //ft for trigger
            let ft = vo.filterKeywords

            //filterDebounce
            vo.filterDebounce()

            return ft
        },

        useStatePadding: function() {
            //console.log('computed useStatePadding')

            let vo = this

            //parseSpace
            let cs = parseSpace(vo.statePaddingStyle, { ext: {} })

            //padding
            let padding = `padding:${cs};`

            return padding
        },

    },
    methods: {

        getRows: function() {
            //console.log('methods getRows')

            let vo = this

            //rows
            let rows = gm.get(vo.mmkey)

            return rows
        },

        setRowsCore: function(rows) {
            // console.log('methods setRowsCore', rows)

            let vo = this

            //check, 上鎖中須暫存最新給予之rows, 待processItems解鎖後給予
            if (vo.lockFromProcess) {
                vo.rowsTemp = rows
                let msg = 'deferred'
                return msg
            }

            // //check, setRows內需呼叫setRowsCore故不能上鎖
            // if (vo.lockFromSetRows) {
            //     let msg = 'disabling call when lockFromSetRows'
            //     //console.log(msg)
            //     return msg
            // }

            // //check, 更新時可能會切換組件並塞入數據故不能上鎖
            // if (vo.lockFromRefreshUseItems) {
            //     console.log('return by lockFromRefreshUseItems')
            //     return
            // }

            //check
            if (!isarr(rows)) {
                vo.rowsTemp = null //無效rows故須清除rowsTemp, 避免再被使用
                let msg = 'rows is not array'
                //console.log(msg)
                return msg
            }
            // if (size(rows) === 0) { //不能檢查size=0, 因需要支援使用者刪除全部節點操作
            //     let msg = 'rows is empty'
            //     //console.log(msg)
            //     return msg
            // }

            //清除rowsTemp, 此批rows正常落地, 清暫存(避免殘留被重複重套)
            vo.rowsTemp = null

            //mmkey, 產生mmkey要放在資料變更的地方, 否則須放在beforeMount, 且於vue-cli編譯情況下會有部份情境有問題
            if (vo.mmkey !== null) {

                //remove
                gm.remove(vo.mmkey)

            }

            //itemMinHeight
            let itemMinHeight = numOr(vo.itemMinHeight, 24)

            //items, lodash使用new Array建構比for+push快
            let items = map(rows, (v, k) => {
                return {
                    index: k,
                    height: itemMinHeight,
                    displayShow: true, //bol, 是否直接顯示此節點
                    filterShow: true, //bol, 是否過濾後顯示此節點
                    y: k * itemMinHeight,
                    row: v,
                }
            })
            // console.log('setRowsCore items', items)

            //save
            //vo.items = items
            gm.set(vo.mmkey, items)

            //changeDisplay, 若由外部強制變更rows或呼叫setRows變更rows, 則需重設changeDisplay使能重算全部節點高度
            vo.changeDisplay = true

            //換新數據時清除鎖定的A index, 因index會對應到舊資料導致錯位
            vo.lockedAnchorIdx = null

        },

        setRows: async function(rows) {
            // console.log('methods setRows', rows)

            let vo = this

            async function core() {

                //lock
                vo.lockFromSetRows = true

                //lock
                vo.disableLoadingText = size(rows) <= 10000
                // console.log('disableLoadingText', size(rows), vo.disableLoadingText)

                //setRowsCore
                vo.setRowsCore(rows)

                //refreshCore
                await vo.refreshCore('setRows')

            }

            //core
            await core()
                .catch((err) => {
                    console.log(err)
                })
                .finally(() => {

                    //unlock
                    vo.lockFromSetRows = false

                    //unlock
                    vo.disableLoadingText = false

                })

        },

        genUseItems: function() {
            //console.log('methods genUseItems')

            let vo = this

            //check
            if (vo.mmkey === null) {
                return
            }

            //items
            //let items = vo.items
            let items = gm.get(vo.mmkey)

            //n
            let n = size(items)

            // //check
            // if (n === 0) { //不能檢查與跳出, 因使用者可能清空全部數據
            //     return
            // }

            //useItems, bPadding, bItems
            let useItems = []
            let bPadding = false
            let bItems = false
            if (n > 0) {

                //indStart, 該元素區(底部)有侵入顯示區
                let indStartActual = binarySearch(items, (ind) => {
                    let v = items[ind]
                    let dy = vo.scrollInfor.t - (v.y + v.height)
                    return dy
                })
                if (indStartActual === null) {
                    indStartActual = 0
                }
                let indStart = Math.max(indStartActual - 1, 0) //只先預載上方1個

                //拖bar往下時鎖定窗口頂A, indStart固定為A(不-1不隨y重算往上漂), 使A之上不渲染不測高, 避免上方項目被拉進渲染往下擠
                if (vo.lockedAnchorIdx !== null) {
                    indStart = Math.min(Math.max(vo.lockedAnchorIdx, 0), n - 1)
                }

                //indEnd, 該元素區(頂部)有侵入顯示區
                let indEndActual = binarySearch(items, (ind) => {
                    let v = items[ind]
                    let dy = vo.scrollInfor.b - v.y
                    return dy
                })
                if (indEndActual === null) {
                    indEndActual = n - 1
                }
                let indEnd = Math.min(indEndActual + numOr(vo.itemsPreload, 5), n - 1)

                //itemsHeightPre
                let itemsHeightPre = 0
                for (let k = 0; k < indStart; k++) {
                    let v = items[k]
                    if (v.displayShow && v.filterShow) {
                        itemsHeightPre += v.height
                    }
                }

                //itemsHeightAft
                let itemsHeightAft = 0
                for (let k = indEnd + 1; k <= n - 1; k++) {
                    let v = items[k]
                    if (v.displayShow && v.filterShow) {
                        itemsHeightAft += v.height
                    }
                }
                // console.log('indStartActual', indStartActual, 'indEndActual', indEndActual, 'indStart', indStart, 'indEnd', indEnd)

                //useItems
                for (let k = indStart; k <= indEnd; k++) {
                    // let v = {
                    //     ...items[k]
                    // }
                    let v = cloneDeep(items[k])
                    if (v.displayShow && v.filterShow) {
                        v.nowShow = true //k >= indStartActual //顯示區下方之預載節點都直接顯示供重算高度
                        v.top = v.y - vo.scrollInfor.t
                        useItems.push(v)
                    }
                }

                //save itemsHeightPre, itemsHeightAft
                if (vo.itemsHeightPre !== itemsHeightPre) {
                    bPadding = true
                    vo.itemsHeightPre = itemsHeightPre
                }
                if (vo.itemsHeightAft !== itemsHeightAft) {
                    bPadding = true
                    vo.itemsHeightAft = itemsHeightAft
                }

            }

            //save useItems
            if (!isEqual(vo.useItems, useItems)) {
                bItems = true
                vo.useItems = useItems
                // console.log('更新useItems', size(useItems), cloneDeep(useItems))
            }
            // let hs = 0
            // each(useItems, (v) => {
            //     hs += v.height
            // })
            // console.log('h(all)=', itemsHeightPre + hs + itemsHeightAft, 'itemsHeightPre', itemsHeightPre, 'itemsHeightAft', itemsHeightAft, 'itemsHeight', hs, 'useItems', cloneDeep(useItems))

            //change, 要重繪之數據(itemsHeightPre/itemsHeightAft之撐開區或useItems)有變更
            let change = bPadding || bItems

            //偵測是否已有wdsDiv
            if (vo.$refs.wdsDiv) {

                //emRows, emItems
                let emRows = map(useItems, 'row')
                let emItems = map(useItems, 'row.item')

                //emit render, 確有變更才觸發, 避免無變更時冗餘觸發與caller於render回呼內再刷新造成自激
                if (change) {
                    vo.$emit('render', { eles: vo.$refs.wdsDiv, rows: emRows, items: emItems })
                }

                //check, change-view-items依可見項目集合(emItems)是否變更觸發, 與render之change獨立, 確保首次顯示([]→有值)必通知(WTree藉此updateOperateShow)
                if (!isEqual(vo.emItemsTemp, emItems)) {

                    //emit change-view-items
                    vo.$emit('change-view-items', { eles: vo.$refs.wdsDiv, rows: emRows, items: emItems })

                    //save
                    vo.emItemsTemp = emItems

                }

            }

            return {
                change,
            }
        },

        syncItemsHeight: function(items, fun) {
            // console.log('methods syncItemsHeight')

            let vo = this

            //只偵測已顯示dom的高度是否有變化, 若是變更未顯示節點例如於最末新增節點, 就無法得知有變
            let changeHeight = false

            //check
            if (size(items) === 0) {
                return changeHeight //若使用者清除全部數據, 則此時dom都是待清除, 故已顯示dom的高度皆視為無變化
            }

            //wdsDiv
            let wdsDiv = get(vo, '$refs.wdsDiv', [])
            // console.log('wdsDiv', wdsDiv)

            //detect
            each(wdsDiv, (v, k) => {
                // console.log('wdsDiv', k, v)
                //採分層級判斷用以加速, 但可讀性變差

                //check getAttribute, 可能因切換組件導致元素消失
                if (!v.getAttribute) {
                    console.log('找不到getAttribute')
                    return true //跳出換下一個
                }

                //因更新次數不能太多, 若無算準nowShow會導致無法顯示, 若用以偵測也會導致已顯示節點會更新高度但無法顯示
                // //有標記nowShow顯示才計算高度, 現在nowShow=false一樣顯示只是高度透明, 故需要更新高度, 否則會因為先拉到後面且預設項目高度過低, 導致上方項目所儲存之高度很小但又已撐開為實際高度, 導致顯示誤差
                // let nowShow = v.getAttribute('nowShow')
                // if (nowShow !== 'c:true') {
                //     return true //跳出換下一個
                // }

                //取得數據儲存指標
                let index = v.getAttribute('index')
                if (!isp0int(index)) { //index >= 0 && index < n
                    console.log('!isp0int(index)', index)
                    return true //跳出換下一個
                }
                // console.log('index', index)

                //cint
                index = cint(index)
                // console.log('cint index', index)

                //找偵測高度元素, 需針對slot外層元素判斷offsetHeight比較準確, 否則用v.offsetHeight跟cnode.offsetHeight不同(通常差1px), 則會出現捲動後項目位置跳動問題
                let cnode = get(v, 'children.0')
                if (!isEle(cnode)) {
                    console.log('!isEle(cnode)', cnode)
                    return true //跳出換下一個
                }

                //記得slot提供繪製元素不要用margin避免計算高度有誤差
                // let h = v.offsetHeight
                let h = cnode.offsetHeight
                // console.log('index', index, '1-height', items[index].height, '2-height', cnode.offsetHeight, cnode)

                //detect height
                if (items[index].height !== h) {
                    // console.log('元素高度有更新', 'index', index, ',', items[index].height, '->', h, items[index])

                    //fun
                    if (isfun(fun)) {
                        fun(index, h)
                    }

                    //標記為高度有更新
                    changeHeight = true

                }
                else {
                    // console.log('元素高度無更新', 'index', index, ',', h, items[index])
                }

            })

            return changeHeight
        },

        updateItemsHeight: function() {
            // console.log('methods updateItemsHeight')

            let vo = this

            //check
            if (vo.mmkey === null) {
                return false
            }

            //items
            //let items = vo.items
            let items = gm.get(vo.mmkey)

            //n
            let n = size(items)

            //check rendered, 須於量測寫入列高之前: 未被繪製時量得之列高皆為0, 寫入即持久化; refreshCore開頭已檢查, 此處另擋其等待量測期間(delay)才轉為未被繪製者
            //  略過時不改列高與旗標(changeDisplay、changeFilter保留), 待被繪製後之刷新重算
            if (!vo.isRendered()) {
                vo.retryWhenRendered()
                return {
                    change: false,
                    itemsHeight: null,
                }
            }

            //changeHeight, syncItemsHeight
            vo.changeHeight = vo.syncItemsHeight(items, (index, h) => {
                // console.log('修改高度', 'index', index, items[index].height, '->', h)
                items[index].height = h
            })

            //check
            let itemsHeightTemp = null
            let b = vo.changeHeight || vo.changeDisplay || vo.changeFilter
            if (b) {

                //update y
                let y = 0
                for (let i = 0; i < n; i++) {
                    let v = items[i]
                    if (v.y !== y) {
                        items[i].y = y
                    }
                    if (v.displayShow && v.filterShow) {
                        y += v.height
                    }
                }

                //update itemsHeight
                itemsHeightTemp = vo.itemsHeight
                if (itemsHeightTemp !== y) {
                    itemsHeightTemp = y
                }

                //check empty
                if (itemsHeightTemp === 0) {
                    //console.log('偵測出現itemsHeightTemp=0, 強制改為43')
                    itemsHeightTemp = 43 //先預算出empty時高度, 使顯示加速
                }

                //check
                // let pxLimit = 4 //全部項目高度誤差門檻(px)
                // if (Math.abs(vo.itemsHeight - itemsHeightTemp) > pxLimit) { //偵測總項目高度是否與前次差超過pxLimit
                //     console.log('updateItemsHeight 須更新itemsHeight', vo.itemsHeight, '->', itemsHeightTemp)
                //     vo.itemsHeightTemp = vo.itemsHeight
                //     vo.itemsHeight = itemsHeightTemp
                // }
                // else {
                //     b = vo.changeDisplay || vo.changeFilter //若沒超過門檻pxLimit, 則b直接使用changeDisplay與changeFilter, 否則b包含changeHeight會影響導致refresh while導致無限偵測
                // }

                //reset
                vo.changeHeight = false
                vo.changeDisplay = false
                vo.changeFilter = false

            }

            return {
                change: b,
                itemsHeight: itemsHeightTemp,
            }
        },

        refreshCore: async function(from) {
            // console.log('methods refreshCore', from)

            let vo = this

            //check
            if (vo.mmkey === null) {
                return
            }

            //check rendered, 組件未被繪製時(prop show為false、自身或祖先display:none、不在頁面中)不過濾、不重算渲染範圍、不量測, 待被繪製後由WPanelScrollyCore之resize或visible、show轉為true或重試刷新
            if (!vo.isRendered()) {
                vo.retryWhenRendered()
                return
            }

            //check, 初始化scrollInfor時預先給予t與b, 否則此時沒有scrollInfor無法計算
            if (vo.scrollInfor === null) {
                vo.scrollInfor = {
                    r: 0,
                    t: 0,
                    b: numOr(vo.viewHeightMax, 400),
                    ch: vo.itemsHeight,
                }
            }

            //coreItems
            let coreItems = async() => {

                //filterItems
                vo.filterItems()

                //genUseItems
                let rg = vo.genUseItems()

                //delay
                await delay(20)

                //updateItemsHeight
                let ru = vo.updateItemsHeight()
                // console.log('refreshCore updateItemsHeight r', r)

                //r
                let r = {
                    genUseItems: rg,
                    updateItemsHeight: ru,
                }

                return r
            }

            //coreInfor
            let coreInfor = async() => {

                //lock
                vo.lockFromRefreshUseItems = true

                //scrollInforTemp, 主要儲存r=ratio, 也就是基於scrollTop(viewTop)所在處的比例, 於內容高度更新後重算
                let scrollInforTemp = cloneDeep(vo.scrollInfor)
                // console.log('ratio=', scrollInforTemp.r, 'scrollTop=', scrollInforTemp.stn, 'scrollInforTemp=', scrollInforTemp)

                //coreItems, 若任何元素高度有變更則再重新計算需顯示的節點, 此時的確有可能會載入新節點, 所以原本給予節點之預設高度不能太高, 偵測時元素就多是變高, 所以需顯示的節點就會變少, 避免造成重新載入新節點狀況
                let r = await coreItems()

                //change
                let change = get(r, 'genUseItems.change', false) || get(r, 'updateItemsHeight.change', false)

                //itemsHeight
                let itemsHeight = get(r, 'updateItemsHeight.itemsHeight', null)

                //check, 為數字代表須更新itemsHeight
                if (isNumber(itemsHeight)) {
                    // console.log('refreshCore 須更新itemsHeight', vo.itemsHeight, '->', itemsHeight)

                    //check, 當點擊瞬間減少顯示內容區高度可能比外框高度小, 此時外部給予之scrollTop只能給0
                    if (itemsHeight <= numOr(vo.viewHeightMax, 400)) {

                        //check, 若scrollTop非0則需歸零
                        if (vo.scrollTop > 0) {
                            // console.log('refreshCore 需歸零scrollTop', vo.scrollTop, '->', 0)

                            //set 0
                            vo.scrollTop = 0

                        }

                    }
                    else {

                        //scrollTopRecover, 須恢復的scrollTop
                        // let scrollTopRecover = ratioOld * contentHeightEff
                        let scrollTopDiff = 0
                        if (scrollInforTemp.dir === 'up') {
                            // scrollTopDiff = itemsHeight - vo.itemsHeightTemp
                            scrollTopDiff = itemsHeight - scrollInforTemp.ch
                        }
                        let scrollTopRecover = vo.scrollTop + scrollTopDiff

                        // //check, 若本來已捲到最底部
                        // if (vo.scrollTop === 1) {
                        //     scrollTopRecover = 1
                        // }

                        //更新scrollTop
                        if (vo.scrollTop !== scrollTopRecover) {
                            // console.log('refreshCore 須更新scrollTop', vo.scrollTop, '->', scrollTopRecover)
                            vo.scrollTop = scrollTopRecover
                        }

                        //更新itemsHeight
                        vo.itemsHeight = itemsHeight

                        //emit change-height-of-items
                        vo.$emit('change-height-of-items', { height: itemsHeight })

                    }

                }

                //check change
                if (change) {

                    //unlock
                    vo.lockFromRefreshUseItems = false

                    //triggerEvent, 因內容物有改故需triggerEvent, 記得先解索
                    vo.triggerEvent('mutation', { from: 'wdl-refreshCore' })

                }

            }

            //coreInfor
            await coreInfor()
                .catch((err) => {
                    console.log(err)
                })
                .finally(() => {

                    //unlock
                    vo.lockFromRefreshUseItems = false

                })

        },

        refresh: function(from) {
            //console.log('methods refresh', from)

            let vo = this

            //refreshCore
            vo.pmtRefresh(vo.refreshCore, from)
                .catch(() => { })

        },

        isRendered: function() {
            //console.log('methods isRendered')

            let vo = this

            //組件當下是否被繪製: prop show為true, 且根元素在頁面中、自身與祖先皆非display:none; 未被繪製時量得之列高皆為0, 故不得量測
            return vo.show && domIsRendered(vo.$el)
        },

        retryWhenRendered: function() {
            //console.log('methods retryWhenRendered')

            let vo = this

            //check, 掛載前(created期間之setRows)不需重試, 由mounted刷新
            if (!vo._isMounted) {
                return
            }

            //check, 已排定者不重複
            if (vo.retryRendered) {
                return
            }
            vo.retryRendered = true

            //下一幀再檢查一次, 已被繪製就刷新: 隱藏只存在於同一幀內(例如隱藏後於同一批更新內即恢復顯示)時, 尺寸與顯隱偵測皆無事件, 不重試則停在略過前之狀態
            //  仍未被繪製則停止, 此時隱藏已跨幀, 恢復顯示時必有尺寸或顯隱事件觸發刷新
            let raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (f) => setTimeout(f, 16)
            raf(() => {
                vo.retryRendered = false
                if (vo._isDestroyed) {
                    return
                }
                if (vo.isRendered()) {
                    vo.refresh('retryWhenRendered')
                }
            })

        },

        filterDebounce: function() {
            //console.log('methods filterDebounce')

            let vo = this

            //dbcRefresh
            vo.dbcRefresh(() => {

                //refreshCore
                vo.refreshCore('filterDebounce')

            })

        },

        changeInfor: function(msg) {
            // console.log('methods changeInfor', msg)

            let vo = this

            //check
            if (vo.mmkey === null) {
                return
            }

            //check, 有上鎖時不能執行
            if (vo.lockFromProcess) {
                // console.log('return by lockFromProcess')
                return
            }
            if (vo.lockFromSetRows) {
                // console.log('return by lockFromSetRows')
                return
            }
            if (vo.lockFromRefreshUseItems) {
                // console.log('return by lockFromRefreshUseItems')
                return
            }
            // console.log('changeInfor dbcRefresh call', msg)

            //dbcRefresh
            vo.dbcRefresh(() => {
                // console.log('changeInfor dbcRefresh run')

                //save scrollInfor
                vo.scrollInfor = msg
                // console.log('changeInfor scrollInfor', cloneDeep(msg))

                //鎖定/清除窗口頂A index
                let from = get(msg, 'evMsg.from', '')
                if (msg.evName === 'scroll' && from === 'bar') {
                    let items = gm.get(vo.mmkey)
                    if (isearr(items)) {
                        let indStartActual = binarySearch(items, (ind) => {
                            let v = items[ind]
                            let dy = vo.scrollInfor.t - (v.y + v.height)
                            return dy
                        })
                        if (indStartActual === null) {
                            indStartActual = 0
                        }
                        vo.lockedAnchorIdx = Math.max(indStartActual, 0)
                    }
                }
                else if (from === 'wdl-refreshCore') {
                    //settling自激(內容測真高後的重刷), 保持lockedAnchorIdx不變, 使indStart固定不往上漂
                }
                else {
                    //其他操作(wheel捲shell/往上拖/內容mutation/processItems等), 清除鎖定退回原本行為
                    vo.lockedAnchorIdx = null
                }

                //refresh
                vo.refresh('changeInfor')

            })

        },

        processItems: async function(opt = {}) {
            //console.log('methods processItems', opt)
            //供外部調用時需要知道什麼時候結束, 故需為async function

            let vo = this

            async function core() {

                //check
                if (vo.mmkey === null) {
                    return
                }

                //lock
                vo.lockFromProcess = true

                //items
                //let items = vo.items
                let items = gm.get(vo.mmkey)

                //check
                if (!isarr(items)) {
                    return //因加速渲染技術是由外部wdl.setRows, wdl有可能出現未setRows但被調用processItems, 故導致gm內無數據
                }

                //外部使用fun直接修改items
                let fun = get(opt, 'fun', null)
                if (isfun(fun)) {

                    //呼叫fun, items直接傳入被修改, 因記憶體共用不用回傳覆寫items
                    let r = fun(items)

                    //check
                    if (ispm(r)) {
                        r = await r
                    }

                    //changeDisplay
                    vo.changeDisplay = true

                    //changeFilter
                    vo.changeFilter = true

                }

                //對起訖點設定
                let indStart = get(opt, 'indStart', null)
                let indEnd = get(opt, 'indEnd', null)
                if (isint(indStart) && isint(indEnd)) {

                    //修改displayShow
                    let displayShow = get(opt, 'displayShow', null)
                    if (isbol(displayShow)) {

                        //each
                        for (let k = indStart; k <= indEnd; k++) {
                            let item = get(items, k, null)
                            if (item) {
                                items[k].displayShow = displayShow
                            }
                        }

                        //changeDisplay
                        vo.changeDisplay = true

                    }

                    //修改filterShow
                    let filterShow = get(opt, 'filterShow', null)
                    if (isbol(filterShow)) {

                        //each
                        for (let k = indStart; k <= indEnd; k++) {
                            let item = get(items, k, null)
                            if (item) {
                                items[k].filterShow = filterShow
                            }
                        }

                        //changeFilter
                        vo.changeFilter = true

                    }

                }

                //refreshCore, 變更changeDisplay與changeFilter需refresh, 使內部能重算需顯示元素與高度
                await vo.refreshCore('processItems')

                //unluck, 因上鎖無法refresh(mutation), 得先解鎖
                vo.lockFromProcess = false

                //triggerEvent, 因內容物有改故需triggerEvent, 記得先解索
                vo.triggerEvent('mutation', { from: 'wdl-processItems' })

            }

            //core
            await core()
                .catch((err) => {
                    console.log(err)
                })
                .finally(() => {

                    //unluck
                    vo.lockFromProcess = false

                    //setRows於上鎖時段內最新一次被給的rows
                    if (isarr(vo.rowsTemp)) {
                        let r = vo.rowsTemp
                        vo.rowsTemp = null
                        vo.setRows(r)
                    }

                })

        },

        setSearchingResults: function(searchingResults) {
            this.searchingResults = searchingResults
        },

        filterItems: function() {
            //console.log('methods filterItems')

            let vo = this

            //check
            if (vo.mmkey === null) {
                return
            }

            //check filterKeywordsTemp
            if (vo.filterKeywordsTemp === vo.filterKeywords) {
                return
            }
            vo.filterKeywordsTemp = vo.filterKeywords //因為函數為同步故可以先覆寫至temp

            //items
            //let items = vo.items
            let items = gm.get(vo.mmkey)

            //n
            let n = size(items)

            //check
            vo.searchingResults = -1
            if (size(vo.filterKeywords) === 0) {

                //預設可見
                for (let k = 0; k < n; k++) {
                    items[k].filterShow = true
                }

                //update searchingResults
                vo.searchingResults = 1

            }
            else {

                //fkws, 關鍵字轉小寫再查詢
                let fkws = vo.filterKeywords.toLowerCase()
                // console.log('fkws', fkws)

                //產生目標字串陣列
                let cs = map(items, (v) => {

                    //r
                    let r = v.row

                    //c
                    let c = ''
                    if (isstr(r)) {
                        c = r
                    }
                    else if (isnum(r)) {
                        c = toString(r)
                    }
                    else if (iseobj(r)) {
                        c = join(values(r), ' ')
                    }
                    else {
                        c = o2j(r)
                    }
                    c = c.toLowerCase()

                    return c
                })

                //arrFilterByKeywords
                let rs = arrFilterByKeywords(cs, fkws)

                //update filterShow
                let isr = 0
                each(items, (v, k) => {
                    let r = rs[k]
                    // console.log(k, cs[k], r)
                    items[k].filterShow = r.hasKeyword
                    if (r.hasKeyword) {
                        isr++
                    }
                })

                //update searchingResults
                vo.searchingResults = isr

            }

            //changeFilter
            vo.changeFilter = true

        },

        triggerEvent: function(name, msg) {
            //console.log('methods triggerEvent', name, msg)

            let vo = this

            //triggerEvent
            let t = get(vo, '$refs.wpsc.triggerEvent', null)
            if (t) {
                t(name, msg)
            }

        },

    },
}
</script>

<style scoped>
</style>

