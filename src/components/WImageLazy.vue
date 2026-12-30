<template>
    <div
        :style="`display:inline-block; width:${useWidth}px; height:${useHeight}px; overflow:hidden; vertical-align:top;`"
        :changeUrl="changeUrl"
        :changeSize="changeSize"
    >

        <WIconLoading v-if="!failed && (!showed || !loaded)"></WIconLoading>

        <img
            :style="`width:${useWidth}px; height:${useHeight}px; opacity:${loaded?1:0};`"
            :src="useUrl"
            @load="onLoad"
            @error="onError"
            @click="ckImg"
            v-if="useUrl && showed && !failed"
        >

        <!-- 重試用盡後之內容, 未給時留白 -->
        <slot
            name="error"
            :url="url"
            v-if="failed"
        ></slot>

    </div>
</template>

<script>
import domIsVisible from 'wsemi/src/domIsVisible.mjs'
import numOr from '../js/numOr.mjs'
import hasListener from '../js/hasListener.mjs'
import WIconLoading from './WIconLoading.vue'


/**
 * @vue-prop {Number} [width=null] 輸入圖片寬度浮點數，寬度、高度與比例(寬度/高度)3個須至少提供2個，若都提供則優先使用寬度與高度。預設null
 * @vue-prop {Number} [height=null] 輸入圖片高度浮點數，寬度、高度與比例(寬度/高度)3個須至少提供2個，若都提供則優先使用寬度與高度。預設null
 * @vue-prop {Number} [ratio=null] 輸入圖片比例(寬度/高度)浮點數，寬度、高度與比例(寬度/高度)3個須至少提供2個，若都提供則優先使用寬度與高度。預設null
 * @vue-prop {String} [url=''] 輸入圖片網址字串，預設''
 * @vue-prop {Number} [delay=300] 輸入延時載入正整數，單位為ms，預設300
 * @vue-prop {Number} [numRetryMax=10] 輸入失敗重試正整數，預設10
 * @vue-event {Object} click 點擊圖片時發射，帶出{ url, ele }，url為圖片網址，ele為圖片元素
 * @vue-event {Error} error 重試numRetryMax次後仍無法載入時發射一次，第一參數為Error物件，其message不含網址，第二參數為{ url, numRetry }，numRetry為已重試次數；重試期間之失敗不發射；此時移除圖片與載入中圖示，改變url後重新載入；父元件未接收此事件(未以@error監聽)時，另以console.error輸出一行錯誤訊息
 * @vue-slot {Object} error 重試numRetryMax次後仍無法載入時所顯示之內容，slot props為{ url }，未給時留白，重試期間不顯示
 */
export default {
    components: {
        WIconLoading,
    },
    props: {
        width: {
            type: Number,
            default: null,
        },
        height: {
            type: Number,
            default: null,
        },
        ratio: {
            type: Number,
            default: null,
        },
        url: {
            type: String,
            default: '',
        },
        delay: {
            type: Number,
            default: 300,
        },
        numRetryMax: {
            type: Number,
            default: 10,
        },
    },
    data: function() {
        return {

            ev: null,

            showed: false,
            loaded: false,
            failed: false, //重試用盡仍無法載入

            useWidth: 0,
            useHeight: 0,
            useUrl: '',

            numRetry: 0,

        }
    },
    mounted: function() {
        let vo = this

        //ev
        vo.ev = domIsVisible(vo.$el, { mode: 'event' })

        //create
        vo.ev.create()

        //on
        vo.ev.on('visible', (b) => {
            // console.log('visible', b)
            if (b) {

                try {

                    //dispose
                    vo.ev.dispose()

                    //showed
                    vo.___tShow___ = setTimeout(() => {
                        vo.showed = true
                    }, numOr(vo.delay, 300, { use: 'timer' }))

                }
                catch (err) {}

            }
        })

    },
    beforeDestroy: function() {
        let vo = this

        //clearTimeout, 顯示前之延時與等待中之重試
        clearTimeout(vo.___tShow___)
        clearTimeout(vo.___tRetry___)

        try {

            //dispose
            vo.ev.dispose()

        }
        catch (err) {}

    },
    computed: {

        changeUrl: function() {
            let vo = this

            //clearTimeout, 取消前一網址等待中之重試; 計時器不宣告於data使其為非響應式, 否則排定重試即觸發本計算屬性而重設次數
            clearTimeout(vo.___tRetry___)

            //reset
            vo.loaded = false
            vo.failed = false
            vo.numRetry = 0

            //url
            vo.useUrl = vo.url

            return ''
        },

        changeSize: function() {
            let vo = this

            //width, height, ratio
            let width = numOr(vo.width, null)
            let height = numOr(vo.height, null)
            let ratio = numOr(vo.ratio, null)

            if (width !== null && height !== null) {
                width = Math.max(width, 0)
                height = Math.max(height, 0)
                vo.useWidth = width
                vo.useHeight = height
                // console.log(`width,height`, width, height)
            }
            else if (width !== null && ratio > 0) { //比例不大於0者無法換算高度, 視同未給
                width = Math.max(width, 0)
                height = width / ratio
                vo.useWidth = width
                vo.useHeight = height
                // console.log(`width,ratio=>height`, width, ratio, '=>', height)
            }
            else if (height !== null && ratio !== null) {
                height = Math.max(height, 0)
                ratio = Math.max(ratio, 0)
                width = height * ratio
                vo.useWidth = width
                vo.useHeight = height
                // console.log(`height,ratio=>width`, height, ratio, '=>', width)
            }
            else {
                console.log(`width, height and ratio, at least two of the three parameters must be provided`)
            }

            return ''
        },

    },
    methods: {

        onLoad: function(ev) {
            // console.log('methods onLoad', ev)

            let vo = this

            //reset
            vo.numRetry = 0

            //loaded
            vo.loaded = true

        },

        onError: function(ev) {
            // console.log('methods onError', ev)

            let vo = this

            //reset
            vo.loaded = false

            //check
            if (vo.numRetry >= numOr(vo.numRetryMax, 10)) {

                //failed, 移除圖片與載入中圖示
                vo.failed = true

                //err, 訊息不含網址(其查詢參數可能帶有權杖)
                let err = new Error(`can not load image after ${vo.numRetry} retries`)

                //console.error, 父元件未監聽error時才輸出一行
                if (!hasListener(vo, 'error')) {
                    console.error(`WImageLazy: ${err.message}`)
                }

                //emit
                vo.$emit('error', err, { url: vo.url, numRetry: vo.numRetry })

                return
            }

            //reset, 移除圖片並於延時後重試; 此時必無等待中之重試(改變url時已取消)
            vo.useUrl = ''
            vo.___tRetry___ = setTimeout(() => {
                vo.numRetry++
                vo.useUrl = vo.url
            }, 2000)

        },

        ckImg: function(ev) {
            // console.log('methods ckImg', ev)

            let vo = this

            //emit
            let url = vo.url
            let ele = ev.target
            vo.$emit('click', { url, ele })

        },

    }
}
</script>

<style scoped>
</style>
