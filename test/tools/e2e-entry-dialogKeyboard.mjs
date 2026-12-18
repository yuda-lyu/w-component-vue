import Vue from 'vue'
import { mdiClose, mdiCheckCircle, mdiContentSave } from '@mdi/js'
import WDialog from '@src/components/WDialog.vue'
import WConfirm from '@src/components/WConfirm.vue'
import WPopup from '@src/components/WPopup.vue'
import WButtonCircle from '@src/components/WButtonCircle.vue'
import WImageViewer from '@src/components/WImageViewer.vue'


//e2e-entry-dialogKeyboard: e2e-dialogKeyboard.test.mjs之測試頁, 以window.mountCase(cfg)掛載單一情境(@src為待測之src資料夾, 預設工作區之src)
//  cfg.cmp:
//    'basic': 原生按鈕#open開啟之WDialog(標題Dialog, 預設儲存與關閉鈕), 內容為#in-input與#in-close(按下設show=false)
//    'attrs': 同basic, 但attrs由cfg.attrs給予WDialog(hasCloseBtn、isModal、closeWithInterceptor等)
//    'circleOpener': 以WButtonCircle(#box-opener)開啟之WDialog, 內容為#in-close
//    'vif': 按鈕#open使v-if掛載且show恆為true之WDialog
//    'autofocus': 內容組件於mounted時自行聚焦#auto之WDialog
//    'empty': 以header插槽取代標題列且內容無可聚焦元素之WDialog
//    'popupIn': 內容含WPopup(觸發層#trg)之WDialog
//    'nested': 內容含按鈕#open2與內層WDialog(#in2)之WDialog
//    'viewerIn': 內容含WImageViewer之WDialog
//    'confirm': WConfirm
//    'inputFirst': 以header插槽取代標題列, 第一個可Tab元素為內容之輸入框#in-input之WDialog
//    'popupThenDialog': v-model彈窗(觸發層#open)內容之按鈕#open-dlg開啟彈窗外之WDialog, 彈窗位於對話框之下層
//    'onload': 掛載時show即為true之WDialog(未經任何互動即顯示)
//    'chain': #open開啟彈窗A, 其內容按鈕#to-b關閉A並同時開啟彈窗B, B之#to-c同樣換開彈窗C; 'chainRev'同, 惟組件建立順序為C、B、A
//    'circleNative': 以WButtonCircle(#box-opener)開啟之WDialog, 第一個可Tab元素為內容之原生按鈕#native
//    'scrollable': 無標題列按鈕之非強制WDialog, 內容捲動容器#scroller內下緣之按鈕#bottom於開啟時在可見範圍外; 頁面本身可捲動
//    'long': 無標題列按鈕之非強制WDialog(attrs由cfg.attrs), 內容為高cfg.spacer(預設2000)之區塊後接按鈕#bottom
//    'longTitled': 同'long', 惟保留標題列(儲存與關閉鈕)
//    'placed': 無標題列按鈕之非強制WDialog, 內容為200x100之定位區塊#box(樣式另由cfg.boxStyle), 按鈕#bottom(80x40)以絕對定位置於(cfg.x, cfg.y)
//    'late': 無標題列按鈕之非強制WDialog, 內容含按鈕#first與#second, 掛載60ms後其上方插入高2000之區塊
//    'delayed': 無標題列按鈕之非強制WDialog, 內容之輸入框#delayed於掛載150ms後出現
//  各情境皆有#before按鈕與#after連結; 事件記錄於vm.log


let svgImage = `data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="120"><rect width="200" height="120" fill="#48c"/></svg>')}`


window.mountCase = function(cfg) {
    let el = document.createElement('div')
    document.body.appendChild(el)
    window.vm = new Vue({
        components: {
            WDialog,
            WConfirm,
            WPopup,
            WButtonCircle,
            WImageViewer,
            AutoInput: {
                template: '<input id="auto">',
                mounted: function() {
                    this.$el.focus({ preventScroll: true })
                },
            },
            LateSpacer: {
                data: () => ({ tall: false }),
                template: '<div style="padding:10px;"><div v-if="tall" style="height:2000px;"></div><button id="first">first</button><button id="second">second</button></div>',
                mounted: function() {
                    setTimeout(() => {
                        this.tall = true
                    }, 60)
                },
            },
            DelayedInput: {
                data: () => ({ ready: false }),
                template: '<div style="padding:10px;"><input v-if="ready" id="delayed"></div>',
                mounted: function() {
                    setTimeout(() => {
                        this.ready = true
                    }, 150)
                },
            },
        },
        data: {
            cfg: Object.assign({ spacer: 2000, boxStyle: 'overflow:hidden;', x: 0, y: 0 }, cfg),
            icon: mdiContentSave,
            images: [svgImage],
            show: cfg.cmp === 'onload',
            show2: false,
            show3: false,
            popShow: false,
            mounted2: false,
            attrs: cfg.attrs || {},
            pm: null,
            log: [],
        },
        methods: {
            onClose: function(msg) {
                this.log.push('click-close')
                this.pm = msg && msg.pm ? msg.pm : null
            },
        },
        template: `
            <div>
                <button id="before" style="position:fixed; left:10px; top:5px;">before</button>
                <div style="padding:60px 0 0 60px;">

                    <div v-if="cfg.cmp==='circleOpener'||cfg.cmp==='circleNative'" id="box-opener"><WButtonCircle :icon="icon" @click="log.push('opener'); show=true"></WButtonCircle></div>
                    <button v-else-if="cfg.cmp!=='popupThenDialog'" id="open" @click="cfg.cmp==='vif' ? (mounted2=true, log.push('opener')) : (show=true, log.push('opener'))">open</button>

                    <WPopup v-if="cfg.cmp==='popupThenDialog'" v-model="popShow">
                        <template v-slot:trigger><div id="open" style="padding:6px 12px; background:#eee; display:inline-block;">menu</div></template>
                        <template v-slot:content><div style="padding:10px;"><button id="open-dlg" @click="show=true">open dialog</button></div></template>
                    </WPopup>

                    <WDialog v-if="cfg.cmp==='popupThenDialog'" :show.sync="show" :title="'Dialog'" :maxWidth="400">
                        <template v-slot:content><div style="padding:10px;"><input id="in-input"></div></template>
                    </WDialog>

                    <WDialog v-if="cfg.cmp==='inputFirst'" :show.sync="show">
                        <template v-slot:header><div style="padding:10px;">plain header</div></template>
                        <template v-slot:content><div style="padding:10px;"><input id="in-input"></div></template>
                    </WDialog>

                    <WDialog v-if="cfg.cmp==='basic'||cfg.cmp==='circleOpener'" :show="show" @update:show="show=$event; log.push('upd:' + $event)" :title="'Dialog'" v-bind="attrs" @click-save="log.push('save')" @click-close="onClose">
                        <template v-slot:content>
                            <div style="padding:10px;"><input id="in-input"><button id="in-close" @click="show=false">Close it</button></div>
                        </template>
                    </WDialog>

                    <WDialog v-if="cfg.cmp==='attrs'" :show="show" @update:show="show=$event; log.push('upd:' + $event)" :title="'Dialog'" v-bind="attrs" @click-close="onClose">
                        <template v-slot:content>
                            <div style="padding:10px;"><input id="in-input"></div>
                        </template>
                    </WDialog>

                    <WDialog v-if="cfg.cmp==='vif' && mounted2" :show="true" @update:show="mounted2=$event; log.push('upd:' + $event)" :title="'Dialog'" @click-save="log.push('save')" @click-close="onClose">
                        <template v-slot:content>
                            <div style="padding:10px;"><input id="in-input"><button id="destroy" @click="mounted2=false">Destroy</button></div>
                        </template>
                    </WDialog>

                    <WDialog v-if="cfg.cmp==='onload'" :show.sync="show" :title="'Dialog'" @click-save="log.push('save')">
                        <template v-slot:content><div style="padding:10px;"><input id="in-input"></div></template>
                    </WDialog>

                    <WDialog v-if="cfg.cmp==='chainRev'" :show.sync="show3" :title="'C'">
                        <template v-slot:content><div style="padding:10px;">third</div></template>
                    </WDialog>
                    <WDialog v-if="cfg.cmp==='chainRev'" :show.sync="show2" :title="'B'">
                        <template v-slot:content><div style="padding:10px;"><button id="to-c" @click="show2=false; show3=true">next</button></div></template>
                    </WDialog>
                    <WDialog v-if="cfg.cmp==='chain'||cfg.cmp==='chainRev'" :show.sync="show" :title="'A'">
                        <template v-slot:content><div style="padding:10px;"><button id="to-b" @click="show=false; show2=true">next</button></div></template>
                    </WDialog>
                    <WDialog v-if="cfg.cmp==='chain'" :show.sync="show2" :title="'B'">
                        <template v-slot:content><div style="padding:10px;"><button id="to-c" @click="show2=false; show3=true">next</button></div></template>
                    </WDialog>
                    <WDialog v-if="cfg.cmp==='chain'" :show.sync="show3" :title="'C'">
                        <template v-slot:content><div style="padding:10px;">third</div></template>
                    </WDialog>

                    <WDialog v-if="cfg.cmp==='circleNative'" :show.sync="show">
                        <template v-slot:header><div style="padding:10px;">plain header</div></template>
                        <template v-slot:content><div style="padding:10px;"><button id="native" @click="log.push('native')">native</button></div></template>
                    </WDialog>

                    <WDialog v-if="cfg.cmp==='scrollable'" :show.sync="show" :isModal="false" :hasSaveBtn="false" :hasCloseBtn="false">
                        <template v-slot:header><div style="padding:10px;">plain header</div></template>
                        <template v-slot:content><div id="scroller" style="height:100px; overflow:auto;"><div style="height:500px;"></div><button id="bottom">accept</button></div></template>
                    </WDialog>

                    <WDialog v-if="cfg.cmp==='long'" :show.sync="show" :isModal="false" :hasSaveBtn="false" :hasCloseBtn="false" v-bind="attrs">
                        <template v-slot:header><div style="padding:10px;">plain header</div></template>
                        <template v-slot:content><div style="padding:10px;"><div :style="'height:' + (cfg.spacer) + 'px;'"></div><button id="bottom" @click="log.push('bottom')">accept</button></div></template>
                    </WDialog>

                    <WDialog v-if="cfg.cmp==='longTitled'" :show.sync="show" :title="'Dialog'" :maxWidth="attrs.maxWidth || 500" v-bind="attrs">
                        <template v-slot:content><div style="padding:10px;"><div style="height:2000px;"></div><button id="bottom">accept</button></div></template>
                    </WDialog>

                    <WDialog v-if="cfg.cmp==='placed'" :show.sync="show" :isModal="false" :hasSaveBtn="false" :hasCloseBtn="false" :maxWidth="attrs.maxWidth || 800" v-bind="attrs">
                        <template v-slot:header><div style="padding:10px;">plain header</div></template>
                        <template v-slot:content>
                            <div style="width:600px; padding:100px;">
                                <div id="box" :style="'position:relative; width:200px; height:100px;' + cfg.boxStyle">
                                    <button id="bottom" :style="'position:absolute; width:80px; height:40px; left:' + cfg.x + 'px; top:' + cfg.y + 'px;'">b</button>
                                </div>
                            </div>
                        </template>
                    </WDialog>

                    <WDialog v-if="cfg.cmp==='late'" :show.sync="show" :isModal="false" :hasSaveBtn="false" :hasCloseBtn="false" :maxWidth="500">
                        <template v-slot:header><div style="padding:10px;">plain header</div></template>
                        <template v-slot:content><LateSpacer></LateSpacer></template>
                    </WDialog>

                    <WDialog v-if="cfg.cmp==='delayed'" :show.sync="show" :isModal="false" :hasSaveBtn="false" :hasCloseBtn="false">
                        <template v-slot:header><div style="padding:10px;">plain header</div></template>
                        <template v-slot:content><DelayedInput></DelayedInput></template>
                    </WDialog>

                    <WDialog v-if="cfg.cmp==='autofocus'" :show.sync="show" :title="'Dialog'">
                        <template v-slot:content>
                            <div style="padding:10px;"><AutoInput></AutoInput></div>
                        </template>
                    </WDialog>

                    <WDialog v-if="cfg.cmp==='empty'" :show.sync="show" :isModal="false">
                        <template v-slot:header><div style="padding:10px;">plain header</div></template>
                        <template v-slot:content><div style="padding:10px;">plain content</div></template>
                    </WDialog>

                    <WDialog v-if="cfg.cmp==='popupIn'" :show.sync="show" :title="'Dialog'" :hasSaveBtn="false">
                        <template v-slot:content>
                            <div style="padding:10px;">
                                <WPopup :isolated="true">
                                    <template v-slot:trigger><div id="trg" style="padding:6px 12px; background:#eee;">menu</div></template>
                                    <template v-slot:content><div style="padding:10px;"><button id="pop-btn">popup button</button></div></template>
                                </WPopup>
                            </div>
                        </template>
                    </WDialog>

                    <WDialog v-if="cfg.cmp==='nested'" :show.sync="show" :title="'Outer'" :hasSaveBtn="false" :maxWidth="600">
                        <template v-slot:content>
                            <div style="padding:10px;">
                                <button id="open2" @click="show2=true">open inner</button>
                                <WDialog :show="show2" @update:show="show2=$event; log.push('upd2:' + $event)" :title="'Inner'" :hasSaveBtn="false" :maxWidth="400">
                                    <template v-slot:content><div style="padding:10px;"><input id="in2"></div></template>
                                </WDialog>
                            </div>
                        </template>
                    </WDialog>

                    <WDialog v-if="cfg.cmp==='viewerIn'" :show.sync="show" :title="'Dialog'" :hasSaveBtn="false">
                        <template v-slot:content>
                            <div id="box-viewer" style="padding:10px;"><WImageViewer :images="images"></WImageViewer></div>
                        </template>
                    </WDialog>

                    <WConfirm v-if="cfg.cmp==='confirm'" :show="show" @update:show="show=$event; log.push('upd:' + $event)" @click-no="log.push('confirm:no')" @click-yes="log.push('confirm:yes')" :title="'Confirm'" :content="'Sure?'"></WConfirm>

                </div>
                <a id="after" href="#after">after</a>
                <div v-if="cfg.cmp==='scrollable'" style="height:2000px;"></div>
            </div>
        `,
    }).$mount(el)
}


//where, 焦點所在: 'body'、'#id'、標題列按鈕'hd:close'或'hd:save'(依圖示)、WButtonChip之'chip:<文字>', 其餘'other:<TAG>'
window.where = function() {
    let ae = document.activeElement
    if (!ae || ae === document.body) {
        return 'body'
    }
    if (ae.id) {
        return `#${ae.id}`
    }
    //WPopup觸發層之停駐點為包住slot內容之外層
    if (ae.querySelector(':scope > #trg, :scope > div > #trg')) {
        return '#trg'
    }
    if (ae.classList.contains('WButtonChipBtn')) {
        return `chip:${ae.textContent.trim()}`
    }
    let p = ae.querySelector('path')
    let d = p ? p.getAttribute('d') : ''
    if (d === mdiClose) {
        return 'hd:close'
    }
    if (d === mdiCheckCircle) {
        return 'hd:save'
    }
    if (ae.closest('#box-viewer')) {
        return 'viewer-thumb'
    }
    return `other:${ae.tagName}`
}


//dialogState, 各WDialog根節點之state(依文件順序)
window.dialogState = function() {
    return Array.from(document.querySelectorAll('[state]')).filter((o) => !o.classList.contains('WPopperFix')).map((o) => o.getAttribute('state'))
}


//outlineOfFocus, 目前焦點元素之計算後輪廓樣式
window.outlineOfFocus = function() {
    let ae = document.activeElement
    if (!ae || ae === document.body) {
        return null
    }
    let cs = getComputedStyle(ae)
    return { style: cs.outlineStyle, width: cs.outlineWidth, color: cs.outlineColor }
}
