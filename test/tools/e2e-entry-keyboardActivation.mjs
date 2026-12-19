import Vue from 'vue'
import { mdiContentSave } from '@mdi/js'
import WCheckbox from '@src/components/WCheckbox.vue'
import WImageCascading from '@src/components/WImageCascading.vue'
import WImageViewer from '@src/components/WImageViewer.vue'
import WButtonCircle from '@src/components/WButtonCircle.vue'
import WShellEllipse from '@src/components/WShellEllipse.vue'
import WTreeIconCheckbox from '@src/components/WTreeIconCheckbox.vue'
import WTreeIconToggle from '@src/components/WTreeIconToggle.vue'
import WTextSelect from '@src/components/WTextSelect.vue'
import WIcon from '@src/components/WIcon.vue'


//e2e-entry-keyboardActivation: e2e-keyboardActivation.test.mjs之測試頁, 以window.mountCase(cfg)掛載單一情境(@src為待測之src資料夾, 預設工作區之src)
//  cfg.cmp:
//    'checkbox': #box-on(可編輯)、#box-off(停用)之WCheckbox, 勾選事件記錄於vm.log
//    'cascading': WImageCascading(兩張圖), 開啟檢視器次數記於window.viewerCount, click事件記於vm.log
//    'viewer': WImageViewer(一張圖)
//    'circle': #box-on(可按)、#box-off(停用)、#box-loading(讀取中)之WButtonCircle
//    'shell': #box-plain(圖示無提示文字)、#box-tip(圖示有提示文字)、#box-off(停用, 無提示文字)、#box-offtip(停用, 有提示文字)之WShellEllipse(左右圖示)
//    'tree': #box-check、#box-checkoff、#box-toggle、#box-toggleoff之WTreeIconCheckbox與WTreeIconToggle
//    停用者之editable綁定vm.off(預設false), 改true即恢復為可編輯
//    'select': WTextSelect(清單項目由WTextSuggestCore呈現), 選取值vm.sel
//    'icon': #box-icon之WIcon(使用端給tabindex="0"), click記於vm.log, 其事件引數之type記於vm.iconArg
//  各情境皆有固定之#before按鈕與#after連結, 並有使頁面可捲動之填充區


//svgImage, 離線之圖片來源(SVG data URL)
let svgImage = (color) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="120"><rect width="200" height="120" fill="${color}"/></svg>`)}`

//viewerCount, 計數加入DOM之viewerjs容器(每次開啟檢視器各一個)
window.viewerCount = 0
new MutationObserver((list) => {
    for (let m of list) {
        for (let n of m.addedNodes) {
            if (n.nodeType === 1 && n.classList.contains('viewer-container')) {
                window.viewerCount++
            }
        }
    }
}).observe(document.documentElement, { childList: true, subtree: true })


window.mountCase = function(cfg) {
    let el = document.createElement('div')
    document.body.appendChild(el)
    window.vm = new Vue({
        components: {
            WCheckbox,
            WImageCascading,
            WImageViewer,
            WButtonCircle,
            WShellEllipse,
            WTreeIconCheckbox,
            WTreeIconToggle,
            WTextSelect,
            WIcon,
        },
        data: {
            cfg,
            icon: mdiContentSave,
            images: [svgImage('#48c'), svgImage('#c84')],
            list: ['alpha', 'beta', 'gamma'],
            sel: 'alpha',
            checked: false,
            off: false,
            log: [],
            iconArg: '',
        },
        template: `
            <div>
                <button id="before" style="position:fixed; left:10px; top:5px;">before</button>

                <div v-if="cfg.cmp==='checkbox'" style="padding:60px 0 0 60px;">
                    <div id="box-on" style="margin-bottom:20px;"><WCheckbox v-model="checked" @input="log.push('on:' + $event)"></WCheckbox></div>
                    <div id="box-off" style="margin-bottom:20px;"><WCheckbox :value="false" :editable="off" @input="log.push('off:' + $event)"></WCheckbox></div>
                </div>

                <div v-if="cfg.cmp==='cascading'" style="padding:40px 0 0 40px; width:640px;">
                    <WImageCascading :images="images" :imageWidth="200" :colNum="2" @click="log.push('img')"></WImageCascading>
                </div>

                <div v-if="cfg.cmp==='viewer'" style="padding:40px 0 0 40px;">
                    <div id="box-viewer"><WImageViewer :images="[images[0]]"></WImageViewer></div>
                </div>

                <div v-if="cfg.cmp==='circle'" style="padding:60px 0 0 100px;">
                    <div id="box-on" style="margin-bottom:20px;"><WButtonCircle :icon="icon" @click="log.push('on')"></WButtonCircle></div>
                    <div id="box-off" style="margin-bottom:20px;"><WButtonCircle :icon="icon" :editable="off" @click="log.push('off')"></WButtonCircle></div>
                    <div id="box-loading" style="margin-bottom:20px;"><WButtonCircle :icon="icon" :loading="true" @click="log.push('loading')"></WButtonCircle></div>
                </div>

                <div v-if="cfg.cmp==='shell'" style="padding:60px 0 0 100px; width:300px;">
                    <div id="box-plain" style="margin-bottom:30px;"><WShellEllipse :leftIcon="icon" :rightIcon="icon" @click-left="log.push('plain-left')" @click-right="log.push('plain-right')"><div>plain</div></WShellEllipse></div>
                    <div id="box-tip" style="margin-bottom:30px;"><WShellEllipse :leftIcon="icon" :leftIconTooltip="'Left tip'" :rightIcon="icon" :rightIconTooltip="'Right tip'" @click-left="log.push('tip-left')" @click-right="log.push('tip-right')"><div>tip</div></WShellEllipse></div>
                    <div id="box-off" style="margin-bottom:30px;"><WShellEllipse :editable="false" :leftIcon="icon" :rightIcon="icon" @click-left="log.push('off-left')" @click-right="log.push('off-right')"><div>off</div></WShellEllipse></div>
                    <div id="box-offtip" style="margin-bottom:30px;"><WShellEllipse :editable="false" :leftIcon="icon" :leftIconTooltip="'Off tip'" :rightIcon="icon" :rightIconTooltip="'Off tip2'" @click-left="log.push('offtip-left')"><div>offtip</div></WShellEllipse></div>
                </div>

                <div v-if="cfg.cmp==='tree'" style="padding:60px 0 0 100px;">
                    <div id="box-check" style="margin-bottom:20px;"><WTreeIconCheckbox @click="log.push('check')"></WTreeIconCheckbox></div>
                    <div id="box-checkoff" style="margin-bottom:20px;"><WTreeIconCheckbox :editable="off" @click="log.push('checkoff')"></WTreeIconCheckbox></div>
                    <div id="box-toggle" style="margin-bottom:20px;"><WTreeIconToggle @click="log.push('toggle')"></WTreeIconToggle></div>
                    <div id="box-toggleoff" style="margin-bottom:20px;"><WTreeIconToggle :editable="off" @click="log.push('toggleoff')"></WTreeIconToggle></div>
                </div>

                <div v-if="cfg.cmp==='select'" style="padding:100px 0 0 100px; width:240px;">
                    <div id="box-select"><WTextSelect :items="list" v-model="sel"></WTextSelect></div>
                </div>

                <div v-if="cfg.cmp==='icon'" style="padding:60px 0 0 100px;">
                    <div id="box-icon"><WIcon :icon="icon" tabindex="0" @click="iconArg = $event ? $event.type : String($event); log.push('icon')"></WIcon></div>
                </div>

                <a id="after" href="#after">after</a>
                <div id="filler" style="height:1500px;"></div>
            </div>
        `,
    }).$mount(el)
}


//where, 焦點所在: 'body'、'#id'(自身id)或'<所屬data盒id>:<序>'(盒內可Tab元素之序), 供斷言焦點位置
window.where = function() {
    let ae = document.activeElement
    if (!ae || ae === document.body) {
        return 'body'
    }
    if (ae.id) {
        return `#${ae.id}`
    }
    let box = ae.closest('[id^="box-"]')
    if (box) {
        let list = Array.from(box.querySelectorAll('[tabindex]'))
        return `${box.id}:${list.indexOf(ae)}`
    }
    let card = ae.closest('.WPopperFix')
    if (card) {
        return `popup:${ae.textContent.trim()}`
    }
    if (ae.querySelector('img') && ae.querySelector('input')) {
        let cards = Array.from(document.querySelectorAll('[tabindex="0"]')).filter((o) => o.querySelector('img') && o.querySelector('input'))
        return `card:${cards.indexOf(ae)}`
    }
    return `other:${ae.tagName}`
}


//outlineOfFocus, 目前焦點元素之計算後輪廓
window.outlineOfFocus = function() {
    let ae = document.activeElement
    if (!ae || ae === document.body) {
        return null
    }
    let cs = getComputedStyle(ae)
    return { style: cs.outlineStyle, width: cs.outlineWidth, color: cs.outlineColor, offset: cs.outlineOffset }
}


//bgOfFocus, 目前焦點元素之計算後底色
window.bgOfFocus = function() {
    let ae = document.activeElement
    if (!ae || ae === document.body) {
        return null
    }
    return getComputedStyle(ae).backgroundColor
}


//tabStops, box內可由Tab到達之元素數
window.tabStops = function(sel) {
    let box = document.querySelector(sel)
    return Array.from(box.querySelectorAll('[tabindex]')).filter((o) => o.tabIndex >= 0).length
}
