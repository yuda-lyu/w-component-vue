<template>
    <div>

        <WIconLoading v-if="loading"></WIconLoading>

        <div
            ref="wig"
            :style="`${loading?'heigh:0px; max-height:0px; overflow-y:hidden;':''}`"
        >

            <!-- 為了使用fade-in故opacity給0 -->
            <!-- 鍵盤: Enter(keyup)與空白鍵(keydown)開啟, 帶修飾鍵或組字中不處理; 焦點輪廓僅鍵盤焦點(:focus-visible)顯示 -->
            <div
                ref="wiv"
                class="WImageViewerItem"
                style="display:inline-block; opacity:0; user-select:none; cursor:pointer;"
                tabindex="0"
                :key="k"
                @keyup.enter="evKeyupEnter($event,showImg)"
                @keydown="evKeydown"
                @click="showImg"
                v-for="(image,k) in images"
            >
                <img
                    :style="useImageStyle"
                    :src="image"
                    @error="evImgError(image)"
                >
            </div>

        </div>

    </div>
</template>

<script>
import each from 'lodash-es/each.js'
import get from 'lodash-es/get.js'
import merge from 'lodash-es/merge.js'
import domShowImages from 'wsemi/src/domShowImages.mjs'
import domFadeIn from 'wsemi/src/domFadeIn.mjs'
import evKeydownActivate, { evKeyupEnter } from '../js/evKeydownActivate.mjs'
import emitImageError from '../js/emitImageError.mjs'
import WIconLoading from './WIconLoading.vue'


/**
 * @vue-prop {Array} [images=[]] 輸入圖片網址陣列，預設[]
 * @vue-prop {Object} [imageStyle={}] 輸入圖片style物件，預設{}
 * @vue-prop {Object} [opt={}] 輸入viewerjs設定物件，預設使用optOne或optMuti，若img僅一個則使用optOne，反之使用optMuti
 * @vue-prop {Boolean} [multiple=false] 輸入
 * @vue-event {Error} error 圖片無法載入時發射，每張於每次載入各一次，第一參數為Error物件，其message不含網址，第二參數為{ url }，url為該圖片網址；畫面不變；父元件未監聽此事件時，改以console.error輸出一行錯誤訊息
 */
export default {
    components: {
        WIconLoading,
    },
    props: {
        images: {
            type: Array,
            default: () => [],
        },
        imageStyle: {
            type: Object,
            default: () => {
                return {}
            },
        },
        opt: {
            type: Object,
            default: () => {
                return {}
            },
        },
        multiple: {
            type: Boolean,
            default: false,
        },
    },
    data: function() {
        return {
            loading: true,
        }
    },
    mounted: function() {
        //console.log('mounted')

        let vo = this

        //loading, viewerjs已由wsemi直接打包提供(含css注入), 無需再動態加載
        vo.loading = false

        //$nextTick
        vo.$nextTick(() => {
            let divs = get(vo, '$refs.wiv', []) //可能因切換組件導致元素消失
            each(divs, (img, k) => {
                //domFadeIn
                domFadeIn(img, { duration: 200, delay: k * 100 })
            })
        })

    },
    computed: {

        useImageStyle: function() {
            //console.log('computed useImageStyle')

            let vo = this

            //style
            let style = {
                'margin': '5px',
            }

            //merge
            let r = merge(style, vo.imageStyle)

            return r
        },

    },
    methods: {

        evKeydown: function(e) {
            evKeydownActivate(e, this.showImg)
        },

        //evKeyupEnter, 放開Enter開啟; 只處理焦點所在圖片本身之事件, 略過修飾鍵與組字中
        evKeyupEnter,

        evImgError: function(image) {
            emitImageError(this, 'WImageViewer', image)
        },

        showImg: function(e) {
            //console.log('methods showImg', e)

            let vo = this

            //eleGroup
            let eleGroup = null
            if (vo.multiple) {
                eleGroup = vo.$refs.wig
            }

            //domShowImages
            domShowImages(e.currentTarget, eleGroup, vo.opt)
                .catch((err) => {
                    console.log(err)
                })

        },

    },
}
</script>

<style scoped>
/* 焦點輪廓: 預設不顯示, 僅鍵盤焦點時以套件焦點色(blue darken-1)顯示, 同WTooltip之觸發層 */
.WImageViewerItem {
    outline: 2px none #1e88e5;
    outline-offset: 1px;
}
.WImageViewerItem:focus-visible {
    outline: 2px solid #1e88e5;
    outline-offset: 1px;
}
</style>
