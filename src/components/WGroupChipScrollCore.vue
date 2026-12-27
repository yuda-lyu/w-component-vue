<template>
    <!-- 根元素以flow-root包住內層之負外距, 避免與父層之外距合併 -->
    <div style="display:flow-root;">

        <!-- 陰影之預留邊距(clipPadding)以負外距抵銷, 版面佔位同未啟用捲動時, 僅可捲時讓出捲軸厚度; 抵銷區疊在相鄰元素之上, 故本層不接指標事件, 按鈕列與捲軸各自接回 -->
        <div
            ref="wrap"
            class="WGroupChipScroll"
            :style="`margin:-${pad.top}px 0px -${pad.bottom-barReserve}px 0px; pointer-events:none;`"
            v-domresize="{event:'resize',tolerancePixel:0}"
            @domresize="(msg)=>{resizeRow('wrap',msg)}"
        >

            <WPanelScrolly
                ref="panel"
                direction="x"
                :clipPadding="{top:pad.top,bottom:pad.bottom}"
            >

                <!-- 按鈕列: 不換列, 放得下時依align排列; 兩側內距容納按鈕之陰影 -->
                <div
                    ref="row"
                    :style="`position:relative; display:flex; align-items:center; justify-content:${align==='center'?'center':'flex-start'}; padding:0px ${pad.right}px 0px ${pad.left}px; pointer-events:auto;`"
                    v-domresize="{event:'resize',tolerancePixel:0}"
                    @domresize="(msg)=>{resizeRow('row',msg)}"
                >
                    <slot></slot>
                </div>

            </WPanelScrolly>

        </div>

    </div>
</template>

<script>
import each from 'lodash-es/each.js'
import filter from 'lodash-es/filter.js'
import find from 'lodash-es/find.js'
import get from 'lodash-es/get.js'
import isEqual from 'lodash-es/isEqual.js'
import last from 'lodash-es/last.js'
import some from 'lodash-es/some.js'
import WPanelScrolly from './WPanelScrolly.vue'
import domResize from '../js/domResize.mjs'
import getBoxShadowExtent from '../js/getBoxShadowExtent.mjs'


//按鈕之鍵盤焦點外框超出按鈕之距離(px), 即WButtonChip之outline 2px加outline-offset 1px
let focusOutline = 3

//捲軸厚度(px), 同WPanelScrollyCore之自訂捲軸
let barThickness = 8


/**
 * WGroupChipCheck啟用scrollable時之不換列橫向捲動容器(內部元件, 由WGroupChipCheck使用)
 *
 * 以direction為'x'之WPanelScrolly包住按鈕列; 依按鈕之陰影設定推算預留邊距使陰影與焦點外框不被裁切,
 * 並以負外距抵銷, 版面佔位同未啟用捲動時(可捲時另讓出捲軸厚度)。作用中按鈕變更、內容寬或面板寬改變時,
 * 將作用中按鈕連同陰影捲入可見範圍。
 *
 * @vue-prop {Array} [shadows=[]] 輸入按鈕實際套用之box-shadow字串陣列(可含{backgroundColorAlpha=0.28}類佔位), 供推算預留邊距，預設[]
 * @vue-prop {String} [align='start'] 輸入按鈕放得下時之排列, 'center'為置中, 其他值視為'start'靠起點，預設'start'
 * @vue-prop {Array} [actives=[]] 輸入作用中按鈕之{data,index}陣列(依最後變為作用中者在後之順序), index為按鈕於列內之序號，預設[]
 */
export default {
    directives: {
        domresize: domResize(),
    },
    components: {
        WPanelScrolly,
    },
    props: {
        shadows: {
            type: Array,
            default: () => [],
        },
        align: {
            type: String,
            default: 'start',
        },
        actives: {
            type: Array,
            default: () => [],
        },
    },
    data: function() {
        return {
            ext: { top: 0, right: 0, bottom: 0, left: 0 }, //陰影向外延伸距離px
            overflow: false, //按鈕列是否寬於面板
        }
    },
    computed: {

        pad: function() {
            let vo = this
            let calc = (v, ...mins) => Math.ceil(Math.max(v, focusOutline, ...mins))
            return {
                top: calc(vo.ext.top),
                right: calc(vo.ext.right),
                bottom: calc(vo.ext.bottom, barThickness), //捲軸位於按鈕下緣之預留區內, 預留須不小於捲軸厚度
                left: calc(vo.ext.left),
            }
        },

        barReserve: function() {
            return this.overflow ? barThickness : 0
        },

        shadowsKey: function() {
            return this.shadows.join('|')
        },

    },
    watch: {

        shadowsKey: function() {
            this.measureShadow()
        },

        actives: function(v) {
            this.updateActives(v)
        },

    },
    created: function() {
        //刻意不置於data之實例欄位(非響應式): 陰影已量測旗標、已知作用中清單、捲入目標、待捲入旗標、上次之寬度、兩受監聽元素最近所報之寬度、最近一次排定之再判斷
        this.___measured___ = false
        this.___actives___ = []
        this.___target___ = null
        this.___pending___ = false
        this.___widths___ = ''
        this.___reported___ = {}
        this.___tagRecheck___ = null
    },
    beforeDestroy: function() {
        this.___tagRecheck___ = null
    },
    mounted: function() {
        let vo = this
        vo.measureShadow()
        vo.updateActives(vo.actives)
    },
    methods: {

        //measureShadow, 由瀏覽器解析陰影字串(含任意單位與var()), 佔位符以任一顏色代入(顏色不影響外延)
        measureShadow: function() {
            let vo = this

            //check, 未接上文件時無計算後樣式, 留待尺寸偵測時再量
            if (!vo.$el.isConnected) {
                return
            }

            let ext = { top: 0, right: 0, bottom: 0, left: 0 }
            each(vo.shadows, (s) => {
                let ele = document.createElement('div')
                ele.style.display = 'none'
                ele.style.boxShadow = s.replace(/\{[^}]*\}/g, 'red')
                vo.$el.appendChild(ele)
                let e = getBoxShadowExtent(window.getComputedStyle(ele).boxShadow)
                vo.$el.removeChild(ele)
                each(ext, (v, k) => {
                    ext[k] = Math.max(v, e[k])
                })
            })

            if (!isEqual(ext, vo.ext)) {
                vo.ext = ext
            }
            vo.___measured___ = true

        },

        //updateActives, 有新增作用中者以其中最後者為捲入目標; 僅有取消者不捲動並放棄目標, 使群組框線寬度變化不把使用者剛點之按鈕捲走
        updateActives: function(actives) {
            let vo = this

            let prev = vo.___actives___
            let added = filter(actives, (x) => !some(prev, (p) => isEqual(p.data, x.data)))
            let removed = some(prev, (p) => !some(actives, (x) => isEqual(p.data, x.data)))
            vo.___actives___ = actives

            if (added.length > 0) {
                vo.___target___ = { data: last(added).data }
                vo.requestScroll()
            }
            else if (removed) {
                vo.___target___ = null
                vo.___pending___ = false
            }

        },

        requestScroll: function() {
            let vo = this
            vo.___pending___ = true
            vo.$nextTick(() => {
                vo.applyScroll()
            })
        },

        //applyScroll, 面板未繪製(如隱藏中)時保留待捲入旗標, 待尺寸改變時再試
        applyScroll: function() {
            let vo = this

            //check
            if (!vo.___pending___) {
                return
            }
            let target = vo.___target___
            let row = vo.$refs.row
            let panel = vo.$refs.panel
            if (!target || !row || !panel) {
                return
            }

            let t = find(vo.actives, (x) => isEqual(x.data, target.data))
            let ele = t ? row.children[t.index] : null
            if (!ele) {
                return
            }

            if (panel.scrollToElement(ele, { margin: { left: vo.pad.left, right: vo.pad.right } })) {
                vo.___pending___ = false
            }

        },

        //resizeRow, 按鈕列或面板(which為'row'或'wrap')寬改變時重新判斷可捲與否, 並使捲入目標仍在可見範圍
        resizeRow: function(which, msg) {
            let vo = this

            //掛載時尚未接上文件者於此補量
            if (!vo.___measured___) {
                vo.measureShadow()
            }

            vo.___reported___[which] = get(msg, 'snew.offsetWidth', null)
            vo.updateOverflow()

        },

        //updateOverflow, 兩寬皆讀當下者(分別取所報者會以不同時點之兩寬相比, 使捲軸閃現)
        //  與所報者不同者為事件待送期間寬度又變, 若於下一幀之前改回所報之寬, 偵測器不再發事件, 故於下一幀繪製後再判斷一次; 相同即停止, 不逐幀重複
        updateOverflow: function() {
            let vo = this

            let wrap = vo.$refs.wrap
            let row = vo.$refs.row
            if (!wrap || !row) {
                return
            }

            let { wrap: w = null, row: r = null } = vo.___reported___
            if ((w !== null && w !== wrap.offsetWidth) || (r !== null && r !== row.offsetWidth)) {
                vo.recheckOverflow()
            }

            vo.overflow = row.offsetWidth > wrap.clientWidth

            let widths = `${wrap.clientWidth}|${row.offsetWidth}`
            if (widths !== vo.___widths___) {
                vo.___widths___ = widths
                vo.requestScroll()
            }

        },

        //recheckOverflow, 下一幀繪製後(requestAnimationFrame之後之巨任務)再判斷一次, 重複排定者只有最後一次有效
        recheckOverflow: function() {
            let vo = this
            let tag = {}
            vo.___tagRecheck___ = tag
            requestAnimationFrame(() => {
                setTimeout(() => {
                    if (vo.___tagRecheck___ === tag) {
                        vo.___reported___ = {}
                        vo.updateOverflow()
                    }
                }, 0)
            })
        },

    },
}
</script>

<style scoped>
.WGroupChipScroll ::v-deep .sb {
    pointer-events: auto;
}
</style>
