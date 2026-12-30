<template>
    <div
        :changeImages="changeImages"
        :changeStyle="changeStyle"
        v-domresize
        @domresize="resize"
    >

        <!-- 初始化無圖片時先撐開寬度 -->
        <div style="margin-top:-1px; height:1px;"></div>

        <WIconLoading v-if="loading"></WIconLoading>

        <div :style="`${loading?'heigh:0px; max-height:0px; overflow-y:hidden;':''}`">

            <div
                :style="`display:table-cell; vertical-align:top; margin:0; padding-left:${kimgs>0?useSpace:0}px;`"
                :key="`c-${kimgs}`"
                v-for="(imgs,kimgs) in imageCols"
            >

                <!-- 卡片為停駐點: Enter(keyup)與空白鍵(keydown)開啟圖片瀏覽; 焦點輪廓僅鍵盤焦點(:focus-visible)顯示 -->
                <div
                    class="WImageCascadingCard"
                    :class="`${first?'':'fadeIn'}`"
                    :style="`margin:${kimg>0?useSpace:0}px 0 0 0; width:${uesImageWidth}px; user-select:none;`"
                    tabindex="0"
                    :key="`kimg-${kimg}`"
                    v-for="(img,kimg) in imgs"
                    @keyup.enter="(e)=>{evKeyupEnter(e,img)}"
                    @keydown="(e)=>{evKeydownSpace(e,img)}"
                >

                    <div :style="`display:flex;`">
                        <img
                            :style="useImageStyle"
                            :src="img.src"
                            @click="(e)=>{showImg(e,img)}"
                            @error="evImgError(img)"
                        >
                    </div>

                    <div style="background:rgba(0,0,0,0.65); padding:5px;">
                        <input
                            type="text"
                            class="inp"
                            style="font-size:0.8rem; color:#fff;"
                            _spellcheck="false"
                            readonly
                            :value="img.name"
                        >
                    </div>

                    <div style="background:rgba(200,200,200,0.5); padding:3px 5px;">
                        <input
                            type="text"
                            class="inp"
                            style="font-size:0.7rem; opacity:0.75;"
                            _spellcheck="false"
                            readonly
                            :value="img.src"
                        >
                    </div>

                </div>

            </div>

        </div>

    </div>
</template>

<script>
import each from 'lodash-es/each.js'
import map from 'lodash-es/map.js'
import get from 'lodash-es/get.js'
import times from 'lodash-es/times.js'
import size from 'lodash-es/size.js'
import isEqual from 'lodash-es/isEqual.js'
import domShowImages from 'wsemi/src/domShowImages.mjs'
import ispint from 'wsemi/src/ispint.mjs'
import isarr from 'wsemi/src/isarr.mjs'
import genPm from 'wsemi/src/genPm.mjs'
import genID from 'wsemi/src/genID.mjs'
import pmQueue from 'wsemi/src/pmQueue.mjs'
import domRemove from 'wsemi/src/domRemove.mjs'
import debounce from 'wsemi/src/debounce.mjs'
import domResize from '../js/domResize.mjs'
import numOr from '../js/numOr.mjs'
import hasListener from '../js/hasListener.mjs'
import emitImageError, { MSG_IMAGE_ERROR } from '../js/emitImageError.mjs'
import evKeydownActivate, { isPlainKey } from '../js/evKeydownActivate.mjs'
import WIconLoading from './WIconLoading.vue'


//showViewer, 得要跨組件共用, 因彈出viewer會影響全部組件
let showViewer = false


function getFileName(str) {
    return str.split('\\').pop().split('/').pop()
}


/**
 * @vue-prop {Array} [images=[]] 輸入圖片網址陣列，內容改變時(含就地增減)重新載入並排列，內容不變時不重新載入，預設[]
 * @vue-prop {Number} [imageWidth=300] 輸入圖片寬度數字，單位為px，預設300
 * @vue-prop {Number} [imageWidthSoft=null] 輸入自動計算最小需滿足的圖片寬度數字，單位為px，預設null
 * @vue-prop {Number} [colNum=null] 輸入組件寬度圖片欄位(水平向有幾張圖片)數量數字，預設null
 * @vue-prop {Number} [space=15] 輸入圖片間間距長度數字，單位為px，預設15
 * @vue-prop {Object} [imageStyle={}] 輸入圖片style物件，預設{}
 * @vue-prop {Object} [arrangeWhenFinish=false] 輸入是否於圖片載入完畢時依照原本圖片順序排序布林值，預設false
 * @vue-prop {Number} [numParallel=5] 輸入同時載入圖片數量數字，預設5
 * @vue-prop {Object} [opt={}] 輸入viewerjs設定物件，預設使用optOne或optMuti，若img僅一個則使用optOne，反之使用optMuti
 * @vue-event {Error} error 圖片無法載入時發射，每張於每次載入各一次，第一參數為Error物件，其message不含網址，第二參數為{ url }，url為該圖片網址；其餘圖片照常排列；已排列之圖片於顯示時無法載入者亦發射，卡片保留；images內容改變(含就地增減)或銷毀元件者，舊圖片其後不再發射；父元件未監聽此事件時，改以console.error輸出錯誤訊息，載入期間無法載入者於該次載入全部結束後合併為一行並寫明張數，顯示時無法載入者每張一行
 */
export default {
    directives: {
        domresize: domResize(),
    },
    components: {
        WIconLoading,
    },
    props: {
        images: {
            type: Array,
            default: () => [],
        },
        imageWidth: {
            type: Number,
            default: 300,
        },
        imageWidthSoft: {
            type: Number,
            default: null,
        },
        colNum: {
            type: Number,
            default: null,
        },
        space: {
            type: Number,
            default: 15,
        },
        imageStyle: {
            type: Object,
            default: () => {
                return {}
            },
        },
        arrangeWhenFinish: {
            type: Boolean,
            default: false,
        },
        numParallel: {
            type: Number,
            default: 5,
        },
        opt: {
            type: Object,
            default: () => {
                return {}
            },
        },
    },
    data: function() {
        return {
            dbc: debounce(),

            loading: true,
            first: false,

            widthPanel: 0,
            heightPanel: 0,
            imageCols: [],
            imageLocs: [],
            useImageStyle: {},
            uesImageWidth: 0,

            imagesRes: [],

        }
    },
    mounted: function() {
        //console.log('mounted')

        let vo = this

        //loading, viewerjs已由wsemi直接打包提供(含css注入), 無需再動態加載
        vo.loading = false

    },
    beforeDestroy: function() {
        //console.log('beforeDestroy')

        let vo = this

        //cancel, 待執行之刷新
        vo.dbc.cancel()

        //cancelLoad
        vo.cancelLoad()

    },
    computed: {

        useSpace: function() {
            return numOr(this.space, 15)
        },

        changeImages: function() {
            // console.log('computed changeImages')

            let vo = this

            let images = vo.images

            //checkLoad, 內容改變之當下即作廢舊載入, 不等去抖動
            vo.checkLoad()

            //refreshDebounce
            vo.refreshDebounce({ images })

            return ''
        },

        changeStyle: function() {
            // console.log('computed changeStyle')

            let vo = this

            //for trigger
            let widthPanel = vo.widthPanel
            let imageWidth = vo.imageWidth
            let imageStyle = vo.imageStyle
            let colNum = vo.colNum
            let space = vo.useSpace

            //refreshDebounce
            vo.refreshDebounce({ widthPanel, imageWidth, imageStyle, colNum, space })

            return ''
        },

    },
    methods: {

        resize: function(msg) {
            // console.log('methods resize', msg)

            let vo = this

            //widthPanel, 取事件所報之寬度: 事件待送期間寬度又變而於下一幀之前改回者, 偵測器不再發事件, 讀當下之寬度會停在中間值
            let widthPanel = get(msg, 'snew.offsetWidth', 0)

            //check, 因開啟viewer會改變視窗尺寸, 進而觸發resize, 會導致觸發changeStyle並重算圖片, 故得使用showViewer判斷是否為開啟viewer狀態, 避免重算圖片
            if (showViewer) {
                return
            }

            //check
            if (vo.widthPanel === widthPanel) {
                return
            }

            //save
            vo.widthPanel = widthPanel

        },

        getImgSize: function(load, src) {
            //console.log('methods getImgSize', load, src)

            // let vo = this

            //pm
            let pm = genPm()

            //id
            let id = `g${genID()}`

            //img
            let img = document.createElement('img')
            img.src = src
            img.style.maxWidth = `${load.uesImageWidth}px`

            //div
            let div = document.createElement('div')
            div.id = `img-${id}`
            div.style.position = 'absolute'
            div.style.width = 0
            div.style.height = 0
            div.style.opacity = 0
            div.style.overflow = 'hidden'
            div.appendChild(img)

            //body
            document.body.appendChild(div)

            //release, 解除事件並移除容器; 作廢載入時亦由此中止, 此後pm不再了結, 佇列中尚未開始者即不會開始
            let release = () => {
                img.onload = null
                img.onerror = null
                domRemove(div)
                load.releases.delete(release)
            }
            load.releases.add(release)

            //measure, 量測圖片於目前寬度上限下之尺寸, 量測後即移除容器; 供載入期間改變寬度時重新量測, 沿用同一元素故不重新請求
            let measure = () => {
                img.style.maxWidth = `${load.uesImageWidth}px`
                if (!div.isConnected) {
                    document.body.appendChild(div)
                }
                let r = {
                    w: img.clientWidth,
                    h: img.clientHeight,
                }
                domRemove(div)
                return r
            }

            //onload
            img.onload = function() {
                let r = measure()
                release()
                pm.resolve({
                    img: {
                        src,
                        id,
                        ...r,
                        err: null,
                    },
                    measure,
                })
            }

            //onerror
            img.onerror = function(err) {
                release()
                pm.reject({
                    src,
                    w: 0,
                    h: 0,
                    err,
                })
            }

            return pm
        },

        //getImages, 取images之複本
        getImages: function() {
            let vo = this
            return isarr(vo.images) ? [...vo.images] : []
        },

        //checkLoad, 比對目前之載入與images: 內容已改變者標記為舊圖片, 載入中者隨即作廢; 已載入完畢者保留紀錄, 於重新載入之前又改回者不重新載入
        checkLoad: function() {
            let vo = this
            let load = vo.___load___
            if (load) {
                load.stale = !isEqual(load.images, vo.getImages())
                if (load.stale && !load.done) {
                    vo.cancelLoad()
                }
            }
        },

        //cancelLoad, 作廢目前之載入: 尚在下載者解除事件並移除其隱藏容器, 尚未開始者不再開始, 其後之結果一律不採用
        cancelLoad: function() {
            let vo = this
            let load = vo.___load___
            vo.___load___ = null
            if (load) {
                each([...load.releases], (release) => {
                    release()
                })
            }
        },

        //startLoad, 重新載入全部圖片並逐張排列; 載入紀錄不宣告於data使其為非響應式
        startLoad: function(images, opt) {
            //console.log('methods startLoad', images, opt)

            let vo = this

            //cancelLoad
            vo.cancelLoad()

            //load
            let load = {
                ...opt, //uesImageWidth, colNum
                images, //本次載入之圖片網址, 為複本故就地增減陣列亦可比出
                arrangeWhenFinish: vo.arrangeWhenFinish,
                evKey: genID(),
                done: size(images) === 0, //是否已全部了結
                stale: false, //images之內容是否已改變
                errIds: new Set(), //顯示時無法載入而已通知者之圖片id
                releases: new Set(), //尚在下載者之中止函數
                measures: [], //已下載者之重新量測函數, 索引同imagesRes
            }
            vo.___load___ = load

            //reset
            vo.first = false
            vo.imagesRes = []
            vo.resetImageColsAndLocs()

            //settle, 了結一張, 成功與失敗皆計入
            let n = 0
            let nErr = 0 //無法載入之張數
            let settle = () => {
                n++
                if (n < size(images)) {
                    return
                }

                //done, first
                load.done = true
                vo.first = true

                //console.error, 父元件未監聽error時才輸出, 多張合併為一行
                if (nErr > 0 && !hasListener(vo, 'error')) {
                    console.error(`WImageCascading: ${MSG_IMAGE_ERROR}${nErr > 1 ? ` (${nErr} images)` : ''}`)
                }

                //釋放圖片元素
                load.measures = []

                //arrangeImages
                if (load.arrangeWhenFinish) {
                    vo.arrangeImages()
                }

            }

            //check, 無圖片即為完成
            if (load.done) {
                vo.first = true
                return
            }

            //pmQueue
            let pmq = pmQueue(numOr(vo.numParallel, 5)) //1次取得numParallel個圖片

            //getImgSize
            let j = -1
            each(images, (src, k) => {
                pmq(() => {

                    //check, 已作廢: 前一張剛完成而佇列尚未續行時作廢者, 佇列仍會執行下一張, 故於開始下載前再判; 所回傳者一律不採用
                    if (vo.___load___ !== load) {
                        return Promise.reject('cancelled')
                    }

                    return vo.getImgSize(load, src)
                })
                    .then((r) => {

                        //check, 已作廢
                        if (vo.___load___ !== load) {
                            return
                        }

                        j++

                        //ind
                        let ind = j
                        if (load.arrangeWhenFinish) { //需依照原始順序排序
                            ind = k
                        }

                        //img
                        let img = {
                            ...r.img,
                            name: getFileName(r.img.src),
                            ind,
                            evKey: load.evKey,
                        }

                        //save imagesRes
                        vo.imagesRes[ind] = img
                        load.measures[ind] = r.measure

                        //pushImage
                        vo.pushImage(img)

                        //settle
                        settle()

                    })
                    .catch(() => {

                        //check, 已作廢
                        if (vo.___load___ !== load) {
                            return
                        }

                        //settle, 須於emit之前: 父元件可能於處理函數內更換images或銷毀本元件, 其後本次載入即作廢
                        nErr++
                        settle()

                        //emit, 所收之錯誤含網址(其查詢參數可能帶有權杖), 不帶出亦不輸出
                        vo.$emit('error', new Error(MSG_IMAGE_ERROR), { url: src })

                    })
            })

        },

        //evImgError, 卡片內之圖片無法載入(載入時可載入而顯示時再次請求失敗); 載入時即無法載入者沒有卡片
        evImgError: function(img) {
            let vo = this
            let load = vo.___load___

            //check, 已作廢, 或images之內容已改變而尚未重新載入者
            if (!load || load.stale) {
                return
            }

            //check, 本次載入已通知者; 重新排列時沿用圖片元素而改變其網址, 會再次請求
            if (load.errIds.has(img.id)) {
                return
            }
            load.errIds.add(img.id)

            //emitImageError
            emitImageError(vo, 'WImageCascading', img.src)

        },

        resetImageColsAndLocs: function() {
            let vo = this
            let colNum = vo.___load___.colNum
            vo.imageCols = map(times(colNum), () => {
                return []
            })
            vo.imageLocs = map(times(colNum), () => {
                return 0
            })
        },

        pushImage: function(img) {

            let vo = this

            //check, 開發階段可能hot reload組件導致出現上一輪事件
            if (!isarr(vo.imageCols)) {
                return
            }

            //i, 高度最小之欄
            let hmin = vo.imageLocs[0]
            let i = 0
            each(vo.imageLocs, (v, k) => {
                if (hmin > v) {
                    hmin = v
                    i = k
                }
            })

            try {

                //push
                vo.imageCols[i].push(img)

                //update
                vo.imageLocs[i] += img.h + vo.useSpace + (29 + 24) //29是圖名區高度, 24是位址區高度

            }
            catch (err) { }

        },

        //arrangeImages, 重新排列已載入之圖片
        arrangeImages: function() {

            let vo = this

            //resetImageColsAndLocs
            vo.resetImageColsAndLocs()

            //pushImage
            each(vo.imagesRes, (img) => {

                //check, 依原順序存放時, 尚未載入與載入失敗者為空
                if (!img) {
                    return true //跳下一個
                }

                vo.pushImage(img)
            })

        },

        refreshDebounce: function() {
            //console.log('methods refreshDebounce')

            let vo = this

            //dbc
            vo.dbc(() => {

                //refresh
                vo.refresh()

            })

        },

        refresh: function() {
            // console.log('methods refresh')

            let vo = this

            //uesImageWidth, colNum
            let uesImageWidth = null
            let colNum = null
            let imageWidthSoft = numOr(vo.imageWidthSoft, null)
            let imageWidth = numOr(vo.imageWidth, 300)
            let colNumSet = numOr(vo.colNum, null) //ispint不排除Infinity與'0x10', 須先換算
            if (imageWidthSoft > 0) {
                // console.log('優先使用imageWidthSoft計算colNum與imageWidth')

                //colNum
                colNum = (vo.widthPanel + vo.useSpace) / (imageWidthSoft + vo.useSpace)
                colNum = Math.floor(colNum)
                colNum = Math.max(colNum, 1)
                // console.log('colNum', colNum)

                //uesImageWidth
                uesImageWidth = (vo.widthPanel - vo.useSpace * (colNum - 1)) / colNum
                // console.log('uesImageWidth', uesImageWidth)

            }
            else if (ispint(colNumSet)) {
                // console.log('次先使用colNum計算imageWidth')

                //colNum
                colNum = colNumSet

                //uesImageWidth
                uesImageWidth = (vo.widthPanel - (colNum - 1) * vo.useSpace) / colNum
                uesImageWidth = Math.floor(uesImageWidth)

            }
            else if (imageWidth > 0) {
                // console.log('最後使用imageWidth計算colNum')

                //uesImageWidth
                uesImageWidth = imageWidth

                //colNum
                let wa = vo.widthPanel + vo.useSpace
                wa = Math.max(wa, 0)
                let wis = uesImageWidth + vo.useSpace
                wis = Math.max(wis, 1)
                colNum = Math.floor(wa / wis)

            }
            else {
                console.log('invalid colNum or imageWidth or imageWidthSoft', vo.colNum, vo.imageWidth, vo.imageWidthSoft)
                colNum = 4
                uesImageWidth = 300
            }
            vo.uesImageWidth = uesImageWidth

            //useImageStyle
            let useImageStyle = {
                ...vo.imageStyle,
                'max-width': `${uesImageWidth}px`,
                'user-select': 'none',
                'cursor': 'pointer',
                'outline': 'none',
            }
            vo.useImageStyle = useImageStyle

            //images
            let images = vo.getImages()

            //check, 尚未載入過或圖片網址之內容已改變
            let load = vo.___load___
            if (!load || !isEqual(load.images, images)) {
                vo.startLoad(images, { uesImageWidth, colNum })
                return
            }

            //update
            load.uesImageWidth = uesImageWidth
            load.colNum = colNum

            //載入期間改變寬度: 已下載者依新寬度重新量測, 尚在下載與尚未開始者屆時即用新寬度
            each(load.measures, (measure, ind) => {
                if (measure) {
                    vo.imagesRes[ind] = { ...vo.imagesRes[ind], ...measure() }
                }
            })

            //arrangeImages
            vo.arrangeImages()

        },

        //evKeyupEnter, 僅受理焦點在卡片本身之Enter(卡片內輸入框等不開啟), 略過修飾鍵與組字中
        evKeyupEnter: function(e, img) {
            if (e.target !== e.currentTarget || !isPlainKey(e)) {
                return
            }
            this.showImgByCard(e.currentTarget, img)
        },

        evKeydownSpace: function(e, img) {
            let card = e.currentTarget
            evKeydownActivate(e, () => {
                this.showImgByCard(card, img)
            })
        },

        //showImgByCard, 鍵盤啟動時以卡片內之圖片開啟, 同滑鼠點圖片
        showImgByCard: function(card, img) {
            this.showImg({ currentTarget: card.querySelector('img') }, img)
        },

        showImg: function(e, img) {
            // console.log('methods showImg', e, img)

            let vo = this

            //showViewer
            showViewer = true

            //domShowImages
            domShowImages(e.currentTarget, null, vo.opt)
                .finally(() => {

                    //showViewer
                    showViewer = false

                })

            //emit
            vo.$emit('click', img)

        },

    },
}
</script>

<style scoped>
.inp {
    font: inherit;
    height: 1rem;
    line-height: 1rem;
    width: 100%;
    margin: 0;
    padding: 0;
    display: block;
    background: transparent;
    border-style: none;
}
.inp:focus {
    outline: none;
}
/* 卡片焦點輪廓: 預設不顯示, 僅鍵盤焦點時以套件焦點色(blue darken-1)顯示, 同WTooltip之觸發層 */
.WImageCascadingCard {
    outline: 2px none #1e88e5;
    outline-offset: 1px;
}
.WImageCascadingCard:focus-visible {
    outline: 2px solid #1e88e5;
    outline-offset: 1px;
}
.fadeIn {
    animation: aniFadeIn 0.3s;
}
@keyframes aniFadeIn
{
    from {opacity: 0;}
    to {opacity: 1}
}
</style>
