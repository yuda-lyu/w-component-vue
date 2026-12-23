import Vue from 'vue'
import { mdiContentSave } from '@mdi/js'
import WPopup from '@src/components/WPopup.vue'
import WButtonChip from '@src/components/WButtonChip.vue'
import WGroupTags from '@src/components/WGroupTags.vue'
import WTextSelect from '@src/components/WTextSelect.vue'
import WTextSuggest from '@src/components/WTextSuggest.vue'
import WPopupEditText from '@src/components/WPopupEditText.vue'
import WTooltip from '@src/components/WTooltip.vue'
import WCheckbox from '@src/components/WCheckbox.vue'
import WButtonCircle from '@src/components/WButtonCircle.vue'
import WTreeIconCheckbox from '@src/components/WTreeIconCheckbox.vue'
import WTreeIconToggle from '@src/components/WTreeIconToggle.vue'
import WShellEllipse from '@src/components/WShellEllipse.vue'
import WGroupChipRadio from '@src/components/WGroupChipRadio.vue'
import WGroupChipCheck from '@src/components/WGroupChipCheck.vue'
import WGroupIconCheck from '@src/components/WGroupIconCheck.vue'


//e2e-entry-keyboardFocus: e2e-buttonChipKeyboard.test.mjs與e2e-popupKeyboardFocus.test.mjs之測試頁, 以window.mountCase(cfg)掛載單一情境(@src為待測之src資料夾, 預設工作區之src)
//  cfg.cmp:
//    'chips': 三顆WButtonChip(#box-a含關閉鈕、#box-b含提示窗、#box-c停用且含關閉鈕; 停用者之editable綁定vm.chipOn, 改true即恢復), 點擊與關閉記錄於vm.log
//    'chipSlotOff': slot內含停用(editable為false)之WCheckbox、WButtonCircle、WTreeIconCheckbox、WTreeIconToggle與純文字#slot-text之WButtonChip(#box-slot)
//    'chipNested': slot內含可操作(#nest-on)、停用且含關閉鈕(#nest-off)、載入中(#nest-busy)之WButtonChip與可操作有提示(#ell-on)、停用(#ell-off)之WShellEllipse及純文字#slot-text之WButtonChip(#box-slot), 外層點擊記'outer'
//    'chipSlot': 以slot放入輸入框(#slot-input)之WButtonChip(#box-slot)
//    'chipSlotCtl': slot內含輸入框、按鈕#slot-btn(點擊記'btn')、勾選框之label、tabindex之div(#slot-custom)、純文字#slot-text與包於提示窗內之#slot-tip之WButtonChip(#box-slot)
//    'chipBusy': 帶關閉鈕且loading(#box-load)、prog(#box-prog)與promiseUnlock(#box-pm, 解鎖物件存window.pm)之WButtonChip
//    'tags': WGroupTags(標籤aa、bb、cc、dd)
//    'chipGroup': 群組模式(group)之WGroupChipRadio(#box-group, 項目Left、Middle、Right, 選取值vm.pick預設Middle; 各chip相接無外距, 底色不透明)
//    'chipGroupCheck': 群組模式(group)之WGroupChipCheck(#box-group, 同上三項, 選取值vm.picks預設Left、Middle)
//    'chipRowClose': 帶關閉鈕之三顆WButtonChip無外距相接(#box-group, 群組元件不提供關閉鈕, 故自行並排; 底色不透明)
//    'iconGroup': 預設樣式(底色不透明、分隔線1px)之WGroupIconCheck(#box-group, 三個圖示按鈕, 選取值vm.icons預設空)
//    'popup': 內容含按鈕#in-btn、輸入框#in-input與關閉按鈕#in-close(呼叫funHide)之彈窗
//    'popupItem': 內容為自身以keyup.enter觸發之停駐點(#item, 觸發次數於vm.items), 用以驗證啟動鍵放開前不移焦
//    'popupText': 內容無可聚焦元素之彈窗
//    'popupBtn': 觸發區內為按鈕(#inner-btn)之彈窗
//    'popupModel': v-model彈窗, 由外部按鈕#ext開啟
//    'chipInPopup': 觸發區為WButtonChip(文字Menu)之v-model彈窗
//    'nested': 彈窗內容含另一彈窗(觸發#trg2, 內容按鈕#in2)
//    'popupInnerStop': 觸發區內為可聚焦之div(#stop, 對其按Enter不開啟, 右鍵開啟)之v-model彈窗
//    'popupRadio': 內容為按鈕#in-btn與其後同組之radio(#r1、#r2)
//    'popupRadioOnly': 內容僅同組之radio(#r1、#r2)
//    'popupPositive': 內容含正整數tabindex之停駐點(#pos)與按鈕#pa、#pb
//    'popupAutofocus': 內容組件於mounted時自行聚焦輸入框#auto, 另有按鈕#in-btn
//    'select': WTextSelect(#box-select, 選取值vm.sel)
//    'suggest': WTextSuggest(#box-suggest, 輸入值vm.word), 觸發層為文字輸入框
//    'editText': WPopupEditText(#box-edit, 值vm.edit)
//  各情境皆有固定之#before按鈕與#after連結, 並有使頁面可捲動之填充區


window.mountCase = function(cfg) {
    let el = document.createElement('div')
    document.body.appendChild(el)
    window.vm = new Vue({
        components: {
            WPopup,
            WButtonChip,
            WGroupTags,
            WTextSelect,
            WTextSuggest,
            WPopupEditText,
            WTooltip,
            WCheckbox,
            WButtonCircle,
            WTreeIconCheckbox,
            WTreeIconToggle,
            WShellEllipse,
            WGroupChipRadio,
            WGroupChipCheck,
            WGroupIconCheck,
            //AutoInput, 掛載即自行聚焦之彈窗內容(不捲動頁面)
            AutoInput: {
                template: '<input id="auto">',
                mounted: function() {
                    this.$el.focus({ preventScroll: true })
                },
            },
        },
        data: {
            cfg,
            icon: mdiContentSave,
            list: ['alpha', 'beta', 'gamma'],
            tags: ['aa', 'bb', 'cc', 'dd'],
            sel: 'alpha',
            word: '',
            edit: 'Edit me',
            shown: false,
            items: 0,
            shows: 0,
            chipOn: false,
            log: [],
            pick: 'Middle',
            picks: ['Left', 'Middle'],
            icons: [],
            iconItems: [{ icon: mdiContentSave }, { icon: mdiContentSave }, { icon: mdiContentSave }],
            //chipStyle, 群組情境之不透明底色與邊框(預設底色透明時, 僅相鄰之選取chip蓋得住輪廓)
            chipStyle: { borderRadius: 8, borderColor: '#c8cfd6', borderColorHover: '#c8cfd6', borderColorActive: '#1a3a6b', backgroundColor: '#fff', backgroundColorHover: '#f1f3f5', backgroundColorActive: '#dadfe7', shadowActive: false },
        },
        methods: {
            holdPm: function(msg) {
                this.log.push('pm-click')
                window.pm = msg.pm
            },
        },
        template: `
            <div>
                <button id="before" style="position:fixed; left:10px; top:5px;">before</button>

                <div v-if="cfg.cmp==='chips'" style="padding:60px 0 0 60px;">
                    <div id="box-a" style="margin-bottom:20px;"><WButtonChip :icon="icon" :text="'Alpha'" :close="true" @click="log.push('a-click')" @click-close="log.push('a-close')"></WButtonChip></div>
                    <div id="box-b" style="margin-bottom:20px;"><WButtonChip :text="'Beta'" :tooltip="'beta tip'" @click="log.push('b-click')"></WButtonChip></div>
                    <div id="box-c" style="margin-bottom:20px;"><WButtonChip :text="'Gamma'" :editable="chipOn" :close="true" @click="log.push('c-click')" @click-close="log.push('c-close')"></WButtonChip></div>
                </div>

                <div v-if="cfg.cmp==='chipSlotOff'" style="padding:60px 0 0 60px;">
                    <div id="box-slot"><WButtonChip @click="log.push('s-click')"><div style="display:flex; align-items:center;"><span id="slot-check"><WCheckbox :value="false" :editable="false" @input="log.push('check')"></WCheckbox></span><span id="slot-circle"><WButtonCircle :icon="icon" :editable="false" @click="log.push('circle')"></WButtonCircle></span><span id="slot-tc"><WTreeIconCheckbox :editable="false" @click="log.push('tc')"></WTreeIconCheckbox></span><span id="slot-tt"><WTreeIconToggle :editable="false" @click="log.push('tt')"></WTreeIconToggle></span><span id="slot-text">text</span></div></WButtonChip></div>
                </div>

                <div v-if="cfg.cmp==='chipNested'" style="padding:60px 0 0 60px;">
                    <div id="box-slot"><WButtonChip @click="log.push('outer')"><div style="display:flex; align-items:center;"><span id="nest-on"><WButtonChip :text="'On'" @click="log.push('on')"></WButtonChip></span><span id="nest-off"><WButtonChip :text="'Off'" :close="true" :editable="false" @click="log.push('off')" @click-close="log.push('off-close')"></WButtonChip></span><span id="nest-busy"><WButtonChip :text="'Busy'" :loading="true" @click="log.push('busy')"></WButtonChip></span><span id="ell-on"><WShellEllipse :leftIcon="icon" :leftIconTooltip="'tip'" @click-left="log.push('ell-on')"><span id="ell-on-text">a</span></WShellEllipse></span><span id="ell-off"><WShellEllipse :leftIcon="icon" :editable="false" @click-left="log.push('ell-off')"><span id="ell-off-text">b</span></WShellEllipse></span><span id="slot-text">text</span></div></WButtonChip></div>
                </div>

                <div v-if="cfg.cmp==='chipSlot'" style="padding:60px 0 0 60px;">
                    <div id="box-slot"><WButtonChip @click="log.push('s-click')"><input id="slot-input" style="width:80px;"></WButtonChip></div>
                </div>

                <div v-if="cfg.cmp==='chipSlotCtl'" style="padding:60px 0 0 60px;">
                    <div id="box-slot"><WButtonChip @click="log.push('s-click')"><input id="slot-input" style="width:60px;"><button id="slot-btn" @click="log.push('btn')">x</button><label id="slot-label"><input id="slot-check" type="checkbox">opt</label><span id="slot-custom" tabindex="0">custom</span><span id="slot-text">text</span><WTooltip displayType="inline"><template v-slot:trigger><span id="slot-tip">tip</span></template><template v-slot:content>hint</template></WTooltip></WButtonChip></div>
                </div>

                <div v-if="cfg.cmp==='chipBusy'" style="padding:60px 0 0 60px;">
                    <div id="box-load" style="margin-bottom:20px;"><WButtonChip :text="'Load'" :close="true" :loading="true" @click="log.push('load-click')" @click-close="log.push('load-close')"></WButtonChip></div>
                    <div id="box-prog" style="margin-bottom:20px;"><WButtonChip :text="'Prog'" :close="true" :prog="50" @click="log.push('prog-click')" @click-close="log.push('prog-close')"></WButtonChip></div>
                    <div id="box-pm" style="margin-bottom:20px;"><WButtonChip :text="'Promise'" :close="true" :promiseUnlock="true" @click="holdPm($event)" @click-close="log.push('pm-close')"></WButtonChip></div>
                </div>

                <div v-if="cfg.cmp==='chipGroup'" style="padding:60px 0 0 60px;">
                    <div id="box-group"><WGroupChipRadio v-bind="chipStyle" :items="['Left','Middle','Right']" v-model="pick" :group="true"></WGroupChipRadio></div>
                </div>

                <div v-if="cfg.cmp==='chipGroupCheck'" style="padding:60px 0 0 60px;">
                    <div id="box-group"><WGroupChipCheck v-bind="chipStyle" :items="['Left','Middle','Right']" v-model="picks" :group="true"></WGroupChipCheck></div>
                </div>

                <div v-if="cfg.cmp==='chipRowClose'" style="padding:60px 0 0 60px;">
                    <div id="box-group" style="white-space:nowrap;"><WButtonChip v-bind="chipStyle" :text="'Left'" :close="true"></WButtonChip><WButtonChip v-bind="chipStyle" :text="'Middle'" :close="true"></WButtonChip><WButtonChip v-bind="chipStyle" :text="'Right'" :close="true"></WButtonChip></div>
                </div>

                <div v-if="cfg.cmp==='iconGroup'" style="padding:60px 0 0 60px;">
                    <div id="box-group"><WGroupIconCheck :items="iconItems" v-model="icons"></WGroupIconCheck></div>
                </div>

                <div v-if="cfg.cmp==='tags'" style="padding:60px 0 0 60px; width:600px;">
                    <WGroupTags v-model="tags" :editableInput="false"></WGroupTags>
                </div>

                <div v-if="cfg.cmp==='popup'" style="padding:100px 0 0 200px;">
                    <WPopup :isolated="true" @show="shows++">
                        <template v-slot:trigger><div id="trg" style="padding:10px 20px; background:#eee;">Open</div></template>
                        <template v-slot:content="props"><div style="padding:10px;"><button id="in-btn">In button</button><input id="in-input"><button id="in-close" @click="props.funHide()">Close</button></div></template>
                    </WPopup>
                </div>

                <div v-if="cfg.cmp==='popupItem'" style="padding:100px 0 0 200px;">
                    <WPopup :isolated="true" @show="shows++">
                        <template v-slot:trigger><div id="trg" style="padding:10px 20px; background:#eee;">Open</div></template>
                        <template v-slot:content><div style="padding:10px;"><div id="item" tabindex="0" @keyup.enter="items++">item</div></div></template>
                    </WPopup>
                </div>

                <div v-if="cfg.cmp==='popupText'" style="padding:100px 0 0 200px;">
                    <WPopup :isolated="true" @show="shows++">
                        <template v-slot:trigger><div id="trg" style="padding:10px 20px; background:#eee;">Open</div></template>
                        <template v-slot:content><div style="padding:10px;">panel text</div></template>
                    </WPopup>
                </div>

                <div v-if="cfg.cmp==='popupBtn'" style="padding:100px 0 0 200px;">
                    <WPopup :isolated="true" @show="shows++">
                        <template v-slot:trigger><button id="inner-btn">Inner button</button></template>
                        <template v-slot:content><div style="padding:10px;"><button id="in-btn">In button</button></div></template>
                    </WPopup>
                </div>

                <div v-if="cfg.cmp==='popupInnerStop'" style="padding:100px 0 0 200px;">
                    <WPopup v-model="shown" @show="shows++">
                        <template v-slot:trigger><div id="stop" tabindex="0" @contextmenu.prevent="shown=true" style="padding:10px 20px; background:#eee;">stop</div></template>
                        <template v-slot:content><div style="padding:10px;"><button id="in-btn">In button</button></div></template>
                    </WPopup>
                </div>

                <div v-if="cfg.cmp==='popupRadio' || cfg.cmp==='popupRadioOnly'" style="padding:100px 0 0 200px;">
                    <WPopup :isolated="true" @show="shows++">
                        <template v-slot:trigger><div id="trg" style="padding:10px 20px; background:#eee;">Open</div></template>
                        <template v-slot:content><div style="padding:10px;"><button id="in-btn" v-if="cfg.cmp==='popupRadio'">In button</button><input type="radio" name="g" id="r1"><input type="radio" name="g" id="r2"></div></template>
                    </WPopup>
                </div>

                <div v-if="cfg.cmp==='popupPositive'" style="padding:100px 0 0 200px;">
                    <WPopup :isolated="true" @show="shows++">
                        <template v-slot:trigger><div id="trg" style="padding:10px 20px; background:#eee;">Open</div></template>
                        <template v-slot:content><div style="padding:10px;"><button id="pa">A</button><div id="pos" tabindex="1">pos</div><button id="pb">B</button></div></template>
                    </WPopup>
                </div>

                <div v-if="cfg.cmp==='popupAutofocus'" style="padding:100px 0 0 200px;">
                    <WPopup :isolated="true" @show="shows++">
                        <template v-slot:trigger><div id="trg" style="padding:10px 20px; background:#eee;">Open</div></template>
                        <template v-slot:content><div style="padding:10px;"><AutoInput></AutoInput><button id="in-btn">In button</button></div></template>
                    </WPopup>
                </div>

                <div v-if="cfg.cmp==='popupModel'" style="padding:100px 0 0 200px;">
                    <button id="ext" @click="shown=true">external</button>
                    <WPopup v-model="shown" @show="shows++">
                        <template v-slot:trigger><div id="trg" style="padding:10px 20px; background:#eee;">Open</div></template>
                        <template v-slot:content><div style="padding:10px;"><button id="in-btn">In button</button></div></template>
                    </WPopup>
                </div>

                <div v-if="cfg.cmp==='chipInPopup'" style="padding:100px 0 0 200px;">
                    <WPopup v-model="shown" @show="shows++">
                        <template v-slot:trigger><WButtonChip :text="'Menu'" @click="shown=true"></WButtonChip></template>
                        <template v-slot:content><div style="padding:10px;"><button id="in-btn">In button</button></div></template>
                    </WPopup>
                </div>

                <div v-if="cfg.cmp==='nested'" style="padding:100px 0 0 200px;">
                    <WPopup :isolated="true">
                        <template v-slot:trigger><div id="trg" style="padding:10px 20px; background:#eee;">Open</div></template>
                        <template v-slot:content>
                            <div style="padding:20px 40px 60px 20px;">
                                <WPopup :isolated="true">
                                    <template v-slot:trigger><div id="trg2" style="padding:6px 12px; background:#ddd;">Open2</div></template>
                                    <template v-slot:content><div style="padding:10px;"><button id="in2">In2</button></div></template>
                                </WPopup>
                                <button id="in-outer">Outer</button>
                            </div>
                        </template>
                    </WPopup>
                </div>

                <div v-if="cfg.cmp==='select'" style="padding:60px 0 0 100px; width:300px;">
                    <div id="box-select"><WTextSelect :items="list" v-model="sel" @update:focused="(v)=>log.push('focused-'+v)" @update:showPanel="(v)=>log.push('panel-'+v)"></WTextSelect></div>
                </div>

                <div v-if="cfg.cmp==='suggest'" style="padding:60px 0 0 100px; width:300px;">
                    <div id="box-suggest"><WTextSuggest :items="list" v-model="word"></WTextSuggest></div>
                </div>

                <div v-if="cfg.cmp==='editText'" style="padding:60px 0 0 100px;">
                    <div id="box-edit"><WPopupEditText v-model="edit"></WPopupEditText></div>
                </div>

                <a id="after" href="#after" style="position:fixed; left:300px; top:5px;">after</a>
                <div id="filler" style="height:1500px;"></div>
            </div>
        `,
    }).$mount(el)
}


//CHIP, WButtonChip各層之結構選擇器(依組件之DOM結構, 不依新增之class名, 使改前副本亦可定位): 可點層、關閉鈕、框層
window.CHIP = {
    btn: '.WTooltipTrigger > div[tabindex]',
    close: '.WTooltipTrigger > div > div > div > div:nth-child(2)',
    frame: '.WTooltipTrigger > div > div',
}


//where, 目前焦點元素之代號: 有id者取id, 其餘以組件類別與所在容器表示, 位於彈窗內容者加@popup
window.where = function() {
    let a = document.activeElement
    if (!a || a === document.body) {
        return 'body'
    }
    let box = a.closest('[id^="box-"]')
    let at = box ? `@${box.id}` : ''
    let pop = a.closest('.WPopperFix') ? '@popup' : ''
    if (a.id) {
        return `${a.id}${pop}`
    }
    if (a.classList.contains('WPopupContentFocus')) {
        return 'popup-content'
    }
    if (a.matches(window.CHIP.btn)) {
        return `chip-btn${at}${pop}`
    }
    if (a.matches(window.CHIP.close)) {
        return `chip-close${at}${pop}`
    }
    if (a.matches(window.CHIP.frame)) {
        return `chip-frame${at}${pop}`
    }
    if (a.classList.contains('WTooltipTrigger')) {
        return `trigger${at}${pop}`
    }
    return `${a.tagName.toLowerCase()}:${(a.textContent || '').trim().slice(0, 12)}${pop}`
}


//outlineOfFocus, 目前焦點元素之計算後輪廓
window.outlineOfFocus = function() {
    let st = getComputedStyle(document.activeElement)
    return { style: st.outlineStyle, width: st.outlineWidth, color: st.outlineColor, offset: st.outlineOffset }
}


//popupTexts, 目前顯示中之彈窗內容文字
window.chipGroupProps = function() {
    return { check: Object.keys(WGroupChipCheck.props), radio: Object.keys(WGroupChipRadio.props) }
}
window.popupTexts = function() {
    return [...document.querySelectorAll('.WPopperFix')].filter((e) => getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' && e.firstElementChild).map((e) => e.textContent.trim().replace(/\s+/g, ' '))
}


//tagNames, WGroupTags目前顯示之標籤順序
window.tagNames = function() {
    return [...document.querySelectorAll('.WGroupTags-Trans')].map((e) => e.textContent.trim()).join(',')
}
