<template>
    <div
        @mouseenter="mouseEnter=true"
        @mouseleave="mouseEnter=false"
    >

        <slot
            :isHover="mouseEnter"
        >
        </slot>

    </div>
</template>

<script>


/**
 * WGroupBaggage內部使用之元件，包住單一區塊並提供滑鼠是否位於其上之狀態，無可用設定
 *
 * @vue-slot {Boolean} default 區塊內容，slot-scope提供isHover為滑鼠是否位於區塊上布林值
 */
export default {
    components: {
    },
    props: {
    },
    data: function() {
        return {
            mouseEnter: false,
        }
    },
    computed: {
    },
    methods: {
    }
}
</script>

<style scoped>
</style>
