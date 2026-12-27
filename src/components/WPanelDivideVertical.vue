<template>
    <div
        :changeParam="changeParam"
        v-domresize
        @domresize="resizePanel"
    >

        <div
            ref="divPanel"
            style="position:relative;"
        >

            <div ref="top" :style="`width:100%; height:${(r)*panelHeight}px;`">
                <slot
                    name="top"
                    :ratio="r"
                    :width="panelWidth"
                    :height="(r)*panelHeight"
                ></slot>
            </div>

            <div
                ref="divBar"
                :style="`position:absolute; z-index:1; top:${(r)*panelHeight-bw/2}px; width:100%; height:${useBarSize}px; border-top:${useBarBorderSize}px solid ${useBarBorderColor}; border-bottom:${useBarBorderSize}px solid ${useBarBorderColor}; cursor:row-resize; user-select:none; touch-action:none;`"
            >
                <div :style="`width:100%; height:${useBarSize}px; background:${useBarColor};`"></div>
            </div>

            <div ref="bottom" :style="`width:100%; height:${(1-r)*panelHeight}px;`">
                <slot
                    name="bottom"
                    :ratio="1-r"
                    :width="panelWidth"
                    :height="(1-r)*panelHeight"
                ></slot>
            </div>

        </div>

    </div>
</template>

<script>
import domDragBarAndScroll from 'wsemi/src/domDragBarAndScroll.mjs'
import domResize from '../js/domResize.mjs'
import convertColor from '../js/convertColor.mjs'
import numOr from '../js/numOr.mjs'


/**
 * @vue-prop {Number} [ratio=0.5] 輸入分隔條位置比例數字，範圍為0~1，非有效數字時視同未給，預設0.5
 * @vue-prop {Number} [ratioMin=0] 輸入分隔條位置最小比例數字，範圍為0~1，需小於ratioMax，若ratioMin大於ratioMax則由ratioMin主導，非有效數字時視同未給，預設0
 * @vue-prop {Number} [ratioMax=1] 輸入分隔條位置最大比例數字，範圍為0~1，需大於ratioMin，若ratioMin大於ratioMax則由ratioMin主導，非有效數字時視同未給，預設1
 * @vue-prop {Number} [topHeightMin=null] 輸入左側區最小寬度數字，處理優先權大於ratioMin與ratioMax，預設null
 * @vue-prop {Number} [topHeightMax=null] 輸入左側區最大寬度數字，處理優先權大於ratioMin與ratioMax，預設null
 * @vue-prop {Number} [bottomHeightMin=null] 輸入右側區最小寬度數字，處理優先權大於ratioMin、ratioMax、topHeightMin與topHeightMax，預設null
 * @vue-prop {Number} [bottomHeightMax=null] 輸入右側區最大寬度數字，處理優先權大於ratioMin、ratioMax、topHeightMin與topHeightMax，預設null
 * @vue-prop {String} [barColor='#ddd'] 輸入分隔條顏色字串，預設'#ddd'
 * @vue-prop {String} [barBorderColor='transparent'] 輸入分隔條框線顏色字串，預設'transparent'
 * @vue-prop {Number} [barSize=2] 輸入分隔條尺寸數字，為分隔條高度，單位為px，預設2
 * @vue-prop {Number} [barBorderSize=3] 輸入分隔條框線寬度數字，單位為px，預設3，通常配合barBorderColor='transparent'使可拖曳區加大又不遮蔽可視區
 */
export default {
    directives: {
        domresize: domResize(),
    },
    props: {
        ratio: {
            type: Number,
            default: 0.5, //0~1
        },
        ratioMin: {
            type: Number,
            default: 0,
        },
        ratioMax: {
            type: Number,
            default: 1,
        },
        topHeightMin: {
            type: Number,
            default: null,
        },
        topHeightMax: {
            type: Number,
            default: null,
        },
        bottomHeightMin: {
            type: Number,
            default: null,
        },
        bottomHeightMax: {
            type: Number,
            default: null,
        },
        barColor: {
            type: String,
            default: '#ddd',
        },
        barBorderColor: {
            type: String,
            default: 'transparent',
        },
        barSize: {
            type: Number,
            default: 2,
        },
        barBorderSize: {
            type: Number,
            default: 3,
        },
    },
    data: function() {
        return {
            r: null,
            panelWidth: 0,
            panelHeight: 0,
            das: null,
        }
    },
    mounted: function() {
        //console.log('mounted')

        let vo = this

        //das
        let das = domDragBarAndScroll(vo.$refs.divPanel, vo.$refs.divBar, { useTouchDragForPanel: false })
        das.on('dragBar', vo.dragBar)

        //save
        vo.das = das

    },
    beforeDestroy: function() {
        //console.log('beforeDestroy')

        let vo = this

        //clear
        if (vo.das) {
            vo.das.clear()
        }

    },
    computed: {

        useBarSize: function() {
            return numOr(this.barSize, 2)
        },

        useBarBorderSize: function() {
            return numOr(this.barBorderSize, 3)
        },

        changeParam: function() {
            //console.log('computed changeParam')

            let vo = this

            //ratio
            let r = numOr(vo.ratio, 0.5)

            //limitRatio
            r = vo.limitRatio(r)

            //save
            vo.r = r

            return ''
        },

        bw: function() {
            //console.log('computed changeParam')

            let vo = this

            return vo.useBarSize + vo.useBarBorderSize * 2
        },

        useBarColor: function() {
            return convertColor(this.barColor)
        },

        useBarBorderColor: function() {
            return convertColor(this.barBorderColor)
        },

    },
    methods: {

        resizePanel: function(msg) {
            //console.log('methods resizePanel', msg)

            let vo = this

            //update
            vo.panelWidth = msg.snew.offsetWidth
            vo.panelHeight = msg.snew.offsetHeight

            //emit
            vo.$emit('resize', msg)

        },

        limitRatio: function(r) {
            // console.log('methods limitRatio', r)

            let vo = this

            //ratioMin, ratioMax
            r = Math.min(r, numOr(vo.ratioMax, 1))
            r = Math.max(r, numOr(vo.ratioMin, 0))

            //check
            if (vo.panelHeight > 0) {

                //各區尺寸限制, 非有效數字者為不限制
                let topHeightMin = numOr(vo.topHeightMin, null)
                let topHeightMax = numOr(vo.topHeightMax, null)
                let bottomHeightMin = numOr(vo.bottomHeightMin, null)
                let bottomHeightMax = numOr(vo.bottomHeightMax, null)

                //topHeight
                let topHeight = (r) * vo.panelHeight

                //check topHeightMin
                if (topHeightMin !== null) {
                    if (topHeight < topHeightMin) {
                        r = topHeightMin / vo.panelHeight
                    }
                }

                //check topHeightMax
                if (topHeightMax !== null) {
                    if (topHeight > topHeightMax) {
                        r = topHeightMax / vo.panelHeight
                    }
                }

                //bottomHeight
                let bottomHeight = (1 - r) * vo.panelHeight

                //check bottomHeightMin
                if (bottomHeightMin !== null) {
                    if (bottomHeight < bottomHeightMin) {
                        r = -(bottomHeightMin / vo.panelHeight - 1)
                    }
                }

                //check bottomHeightMax
                if (bottomHeightMax !== null) {
                    if (bottomHeight > bottomHeightMax) {
                        r = -(bottomHeightMax / vo.panelHeight - 1)
                    }
                }

            }

            return r
        },

        dragBar: function({ clientY }) {
            //console.log('methods dragBar', clientY)

            let vo = this

            let bd = vo.$el.getBoundingClientRect()
            let y = clientY
            let h = vo.$el.offsetHeight
            let r = 0
            if (h > 0) {
                r = (y - bd.top) / h //clientX需扣除元件的top位置
            }

            //limitRatio
            r = vo.limitRatio(r)

            //save
            vo.r = r

            //emit
            vo.$emit('update:ratio', r)

        },

    }
}
</script>

<style scoped>
</style>
