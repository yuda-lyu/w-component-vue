import Vue from 'vue'
import { mdiContentSave } from '@mdi/js'
import WTooltip from '@src/components/WTooltip.vue'
import WPopup from '@src/components/WPopup.vue'
import WButtonCircle from '@src/components/WButtonCircle.vue'
import WButtonChip from '@src/components/WButtonChip.vue'
import WShellEllipse from '@src/components/WShellEllipse.vue'
import WTextSelect from '@src/components/WTextSelect.vue'
import WTextSuggest from '@src/components/WTextSuggest.vue'
import WPopupEditText from '@src/components/WPopupEditText.vue'
import WColorSelect from '@src/components/WColorSelect.vue'
import WProgressCircle from '@src/components/WProgressCircle.vue'


//e2e-entry-tooltipTrigger: e2e-tooltipTouch.test.mjs與e2e-tooltipKeyboard.test.mjs之測試頁, 以window.mountCase(cfg)掛載單一情境(@src為待測之src資料夾, 預設工作區之src)
//  cfg.cmp:
//    'tip': 單一提示窗(WTooltip, isolated), 觸發區文字Hello(#trg), 提示文字Tip text; 另帶#before與#after按鈕, 與使頁面可捲動之填充區
//        cfg.touchLongPress、cfg.touchLongPressTime、cfg.touchHideTime: 觸控長按設定(未給者不傳入, 驗預設值)
//        cfg.triggerTabindex: 觸發層tabindex(有此鍵才傳入, 可為null)
//    'link': 同tip, 觸發區內為連結(#lnk), 點擊時阻止預設行為並記錄導覽(#navs計次), 模擬站內導覽
//    'rows': 30列提示窗, 每列(.row, 高40px)為WTooltip, 提示文字Tip <序>, 頁面以window捲動
//    'popup': 單一彈窗(WPopup, isolated), 觸發區文字Open(#trg), 內容區含按鈕#in-btn與輸入框#in-input; 開啟次數於#shows
//    'popupBtn': 彈窗觸發區內為按鈕(#inner-btn), 開啟次數於#shows
//    'tabindex': 多個提示窗與彈窗之觸發層tabindex選項(各置於#box-<名>)
//    'inner': 內部組件之Tab停駐點盤點(各置於#box-<名>)
//    'select': WTextSelect(#box-select)與WTextSuggest(#box-suggest), 以鍵盤開啟與Esc關閉
//    'editText': WPopupEditText, 觸發區文字Edit me(#box-edit)
//    'tipModel'、'popupModel': 同tip、popup但非isolated(v-model="shown", 外部值顯示於#model-state), 供驗證editable轉false收回時外部值同步為false
//    'tabindexOff': editable為false之提示窗與彈窗之觸發層tabindex(各置於#box-<名>), #box-tip-on為對照(editable為true)
//    'innerOff': 內部組件於無提示文字或不可編輯時之Tab停駐點盤點(各置於#box-<名>), WShellEllipse之圖示點擊記錄於vm.shellClicks
//    'outline': 焦點外框顏色, cfg.outlines為[{ id, comp, props }], 各置於#box-<id>, 內容為無可聚焦元素之#content-<id>(props可由window.vm.outlines改寫);
//        另有巢狀二例: #box-nest為給色之提示窗且觸發區內另有未給者(#box-nestIn), #box-nestPop為給色之彈窗且內容內另有未給之彈窗(#box-nestPopIn, 其內容#content-nestPopIn無可聚焦元素)
//  cfg.editable: tip、popup、tipModel、popupModel之editable初值(預設true), 之後可由window.vm.editable切換


let items = ['alpha', 'beta', 'gamma']

window.mountCase = function(cfg) {
    let el = document.createElement('div')
    document.body.appendChild(el)
    window.vm = new Vue({
        components: {
            WTooltip,
            WPopup,
            WButtonCircle,
            WButtonChip,
            WShellEllipse,
            WTextSelect,
            WTextSuggest,
            WPopupEditText,
            WColorSelect,
            WProgressCircle,
        },
        data: {
            cfg,
            icon: mdiContentSave,
            items,
            sel: 'alpha',
            sug: 'beta',
            edit: 'Edit me',
            color: '#1e88e5',
            shows: 0,
            hides: 0,
            navs: 0,
            editable: cfg.editable === undefined ? true : cfg.editable,
            shown: false,
            shellClicks: [],
            outlines: cfg.outlines || [],
            rows: Array.from({ length: 30 }, (v, i) => i + 1),
            tipProps: (() => {
                let o = {}
                for (let k of ['touchLongPress', 'touchLongPressTime', 'touchHideTime']) {
                    if (cfg[k] !== undefined) {
                        o[k] = cfg[k]
                    }
                }
                if ('triggerTabindex' in cfg) {
                    o.triggerTabindex = cfg.triggerTabindex
                }
                return o
            })(),
        },
        template: `
            <div>
                <button id="before" style="position:fixed; left:10px; top:5px;">before</button>

                <div v-if="cfg.cmp==='tip'" style="padding:100px 0 0 200px;">
                    <WTooltip :isolated="true" :editable="editable" v-bind="tipProps" @show="shows++" @hide="hides++">
                        <template v-slot:trigger>
                            <div id="trg" style="padding:10px 20px; background:#eee;">Hello</div>
                        </template>
                        <template v-slot:content>Tip text</template>
                    </WTooltip>
                </div>

                <div v-if="cfg.cmp==='tipModel'" style="padding:100px 0 0 200px;">
                    <WTooltip v-model="shown" :editable="editable" v-bind="tipProps" @show="shows++" @hide="hides++">
                        <template v-slot:trigger>
                            <div id="trg" style="padding:10px 20px; background:#eee;">Hello</div>
                        </template>
                        <template v-slot:content>Tip text</template>
                    </WTooltip>
                    <div id="model-state">{{shown}}</div>
                </div>

                <div v-if="cfg.cmp==='popupModel'" style="padding:100px 0 0 200px;">
                    <WPopup v-model="shown" :editable="editable" v-bind="tipProps" @show="shows++" @hide="hides++">
                        <template v-slot:trigger>
                            <div id="trg" style="padding:10px 20px; background:#eee;">Open</div>
                        </template>
                        <template v-slot:content>
                            <div style="padding:10px;">panel</div>
                        </template>
                    </WPopup>
                    <div id="model-state">{{shown}}</div>
                </div>

                <div v-if="cfg.cmp==='link'" style="padding:100px 0 0 200px;">
                    <WTooltip :isolated="true" v-bind="tipProps">
                        <template v-slot:trigger>
                            <a id="lnk" href="#nav" style="display:inline-block; padding:10px 20px; background:#eee;" @click.prevent="navs++">Go</a>
                        </template>
                        <template v-slot:content>Tip text</template>
                    </WTooltip>
                </div>

                <div v-if="cfg.cmp==='rows'" style="padding-top:60px;">
                    <WTooltip v-for="i in rows" :key="i" :isolated="true" :displayType="'line'" v-bind="tipProps">
                        <template v-slot:trigger>
                            <div class="row" style="height:40px; line-height:40px; padding-left:20px; border-bottom:1px solid #ddd;">Row {{i}}</div>
                        </template>
                        <template v-slot:content>Tip {{i}}</template>
                    </WTooltip>
                </div>

                <div v-if="cfg.cmp==='popup'" style="padding:100px 0 0 200px;">
                    <WPopup :isolated="true" :editable="editable" v-bind="tipProps" @show="shows++" @hide="hides++">
                        <template v-slot:trigger>
                            <div id="trg" style="padding:10px 20px; background:#eee;">Open</div>
                        </template>
                        <template v-slot:content>
                            <div style="padding:10px;">
                                <button id="in-btn">In button</button>
                                <input id="in-input">
                            </div>
                        </template>
                    </WPopup>
                </div>

                <div v-if="cfg.cmp==='popupBtn'" style="padding:100px 0 0 200px;">
                    <WPopup :isolated="true" v-bind="tipProps" @show="shows++" @hide="hides++">
                        <template v-slot:trigger>
                            <button id="inner-btn">Inner button</button>
                        </template>
                        <template v-slot:content>
                            <div style="padding:10px;">panel</div>
                        </template>
                    </WPopup>
                </div>

                <div v-if="cfg.cmp==='tabindex'" style="padding:60px 0 0 100px;">
                    <div id="box-tip-default" style="margin-bottom:20px;"><WTooltip :isolated="true"><template v-slot:trigger><span>a</span></template><template v-slot:content>t</template></WTooltip></div>
                    <div id="box-tip-null" style="margin-bottom:20px;"><WTooltip :isolated="true" :triggerTabindex="null"><template v-slot:trigger><span>a</span></template><template v-slot:content>t</template></WTooltip></div>
                    <div id="box-tip-minus1" style="margin-bottom:20px;"><WTooltip :isolated="true" :triggerTabindex="-1"><template v-slot:trigger><span>a</span></template><template v-slot:content>t</template></WTooltip></div>
                    <div id="box-tip-3" style="margin-bottom:20px;"><WTooltip :isolated="true" :triggerTabindex="3"><template v-slot:trigger><span>a</span></template><template v-slot:content>t</template></WTooltip></div>
                    <div id="box-tip-bad" style="margin-bottom:20px;"><WTooltip :isolated="true" :triggerTabindex="1.5"><template v-slot:trigger><span>a</span></template><template v-slot:content>t</template></WTooltip></div>
                    <div id="box-pop-default" style="margin-bottom:20px;"><WPopup :isolated="true"><template v-slot:trigger><span>a</span></template><template v-slot:content>p</template></WPopup></div>
                    <div id="box-pop-null" style="margin-bottom:20px;"><WPopup :isolated="true" :triggerTabindex="null"><template v-slot:trigger><span>a</span></template><template v-slot:content>p</template></WPopup></div>
                    <div id="box-pop-minus1" style="margin-bottom:20px;"><WPopup :isolated="true" :triggerTabindex="-1"><template v-slot:trigger><span>a</span></template><template v-slot:content>p</template></WPopup></div>
                    <div id="box-pop-2" style="margin-bottom:20px;"><WPopup :isolated="true" :triggerTabindex="2"><template v-slot:trigger><span>a</span></template><template v-slot:content>p</template></WPopup></div>
                </div>

                <div v-if="cfg.cmp==='inner'" style="padding:60px 0 0 100px;">
                    <div id="box-buttonCircle" style="margin-bottom:20px;"><WButtonCircle :icon="icon" :tooltip="'Save'"></WButtonCircle></div>
                    <div id="box-buttonChip" style="margin-bottom:20px;"><WButtonChip :icon="icon" :text="'Save'" :tooltip="'Save tip'"></WButtonChip></div>
                    <div id="box-shellEllipse" style="margin-bottom:20px;"><WShellEllipse :leftIcon="icon" :leftIconTooltip="'Left tip'" :rightIcon="icon" :rightIconTooltip="'Right tip'"><div>shell</div></WShellEllipse></div>
                    <div id="box-textSelect" style="margin-bottom:20px; width:200px;"><WTextSelect :items="items" v-model="sel"></WTextSelect></div>
                    <div id="box-textSuggest" style="margin-bottom:20px; width:200px;"><WTextSuggest :items="items" v-model="sug"></WTextSuggest></div>
                    <div id="box-popupEditText" style="margin-bottom:20px;"><WPopupEditText v-model="edit"></WPopupEditText></div>
                    <div id="box-colorSelect" style="margin-bottom:20px;"><WColorSelect v-model="color"></WColorSelect></div>
                    <div id="box-progressCircle" style="margin-bottom:20px;"><WProgressCircle :value="50" :tooltip="'50%'"></WProgressCircle></div>
                </div>

                <div v-if="cfg.cmp==='tabindexOff'" style="padding:60px 0 0 100px;">
                    <div id="box-tip-on" style="margin-bottom:20px;"><WTooltip :isolated="true" :editable="true"><template v-slot:trigger><span>a</span></template><template v-slot:content>t</template></WTooltip></div>
                    <div id="box-tip-off" style="margin-bottom:20px;"><WTooltip :isolated="true" :editable="false"><template v-slot:trigger><span>a</span></template><template v-slot:content>t</template></WTooltip></div>
                    <div id="box-tip-off-3" style="margin-bottom:20px;"><WTooltip :isolated="true" :editable="false" :triggerTabindex="3"><template v-slot:trigger><span>a</span></template><template v-slot:content>t</template></WTooltip></div>
                    <div id="box-tip-off-minus1" style="margin-bottom:20px;"><WTooltip :isolated="true" :editable="false" :triggerTabindex="-1"><template v-slot:trigger><span>a</span></template><template v-slot:content>t</template></WTooltip></div>
                    <div id="box-tip-off-null" style="margin-bottom:20px;"><WTooltip :isolated="true" :editable="false" :triggerTabindex="null"><template v-slot:trigger><span>a</span></template><template v-slot:content>t</template></WTooltip></div>
                    <div id="box-pop-on" style="margin-bottom:20px;"><WPopup :isolated="true" :editable="true"><template v-slot:trigger><span>a</span></template><template v-slot:content>p</template></WPopup></div>
                    <div id="box-pop-off" style="margin-bottom:20px;"><WPopup :isolated="true" :editable="false"><template v-slot:trigger><span>a</span></template><template v-slot:content>p</template></WPopup></div>
                    <div id="box-pop-off-2" style="margin-bottom:20px;"><WPopup :isolated="true" :editable="false" :triggerTabindex="2"><template v-slot:trigger><span>a</span></template><template v-slot:content>p</template></WPopup></div>
                    <div id="box-pop-off-null" style="margin-bottom:20px;"><WPopup :isolated="true" :editable="false" :triggerTabindex="null"><template v-slot:trigger><span>a</span></template><template v-slot:content>p</template></WPopup></div>
                </div>

                <div v-if="cfg.cmp==='innerOff'" style="padding:60px 0 0 100px;">
                    <div id="box-circleNoTip" style="margin-bottom:20px;"><WButtonCircle :icon="icon"></WButtonCircle></div>
                    <div id="box-shellNoTip" style="margin-bottom:20px;"><WShellEllipse :leftIcon="icon" :rightIcon="icon" @click-left="shellClicks.push('left')" @click-right="shellClicks.push('right')"><div>shell</div></WShellEllipse></div>
                    <div id="box-shellMixed" style="margin-bottom:20px;"><WShellEllipse :leftIcon="icon" :leftIconTooltip="'Left tip'" :rightIcon="icon"><div>shell</div></WShellEllipse></div>
                    <div id="box-progressNoTip" style="margin-bottom:20px;"><WProgressCircle :value="50"></WProgressCircle></div>
                    <div id="box-progressTip" style="margin-bottom:20px;"><WProgressCircle :value="50" :tooltip="'50%'"></WProgressCircle></div>
                    <div id="box-selectOff" style="margin-bottom:20px; width:200px;"><WTextSelect :items="items" v-model="sel" :editable="false"></WTextSelect></div>
                    <div id="box-colorOff" style="margin-bottom:20px;"><WColorSelect v-model="color" :editable="false"></WColorSelect></div>                </div>

                <div v-if="cfg.cmp==='select'" style="padding:60px 0 0 100px; width:300px;">
                    <div id="box-select" style="margin-bottom:60px;"><WTextSelect :items="items" v-model="sel"></WTextSelect></div>
                    <div id="box-suggest" style="margin-bottom:60px;"><WTextSuggest :items="items" v-model="sug"></WTextSuggest></div>
                </div>

                <div v-if="cfg.cmp==='outline'" style="padding:60px 0 0 100px;">
                    <div v-for="o in outlines" :key="o.id" :id="'box-'+o.id" style="margin-bottom:15px;">
                        <component :is="o.comp" :isolated="true" v-bind="o.props">
                            <template v-slot:trigger><span>a</span></template>
                            <template v-slot:content><div :id="'content-'+o.id" style="padding:10px;">t</div></template>
                        </component>
                    </div>
                    <div id="box-nest" style="margin-bottom:15px;">
                        <WTooltip :isolated="true" outlineColorFocus="#ff6600">
                            <template v-slot:trigger><div style="padding:10px;"><div id="box-nestIn"><WTooltip :isolated="true"><template v-slot:trigger><span>in</span></template><template v-slot:content>ti</template></WTooltip></div></div></template>
                            <template v-slot:content>to</template>
                        </WTooltip>
                    </div>
                    <div id="box-nestPop" style="margin-bottom:15px;">
                        <WPopup :isolated="true" outlineColorFocus="#ff6600">
                            <template v-slot:trigger><span>pop</span></template>
                            <template v-slot:content><div style="padding:20px;"><div id="box-nestPopIn"><WPopup :isolated="true"><template v-slot:trigger><span>in</span></template><template v-slot:content><div id="content-nestPopIn" style="padding:10px;">deep</div></template></WPopup></div></div></template>
                        </WPopup>
                    </div>
                </div>

                <div v-if="cfg.cmp==='editText'" style="padding:60px 0 0 100px;">
                    <div id="box-edit"><WPopupEditText v-model="edit"></WPopupEditText></div>
                </div>

                <div id="filler" style="height:1500px;"></div>
                <button id="after" style="position:fixed; left:300px; top:5px;">after</button>
                <div id="counts" style="position:fixed; left:10px; bottom:10px;">{{shows}}</div>
            </div>
        `,
    }).$mount(el)
}


//visibleTips, 目前顯示中之浮層(.WPopperFix)文字
window.visibleTips = function() {
    return [...document.querySelectorAll('.WPopperFix')].filter((e) => getComputedStyle(e).display !== 'none').map((e) => e.textContent.trim())
}

//stops, 指定容器內可由Tab鍵到達之元素(原生可聚焦者與帶tabindex且tabIndex不小於0者)清單
window.stops = function(sel) {
    let box = document.querySelector(sel)
    return [...box.querySelectorAll('*')].filter((e) => e.matches('input,textarea,select,button,a[href],[tabindex]') && e.tabIndex >= 0 && !e.disabled).map((e) => `${e.tagName.toLowerCase()}[tabindex=${e.getAttribute('tabindex')}]`)
}

//stopInfo, 指定容器內可由Tab鍵到達之元素清單, 每項含標籤、tabindex屬性值與是否為提示窗/彈窗之觸發層(.WTooltipTrigger)
window.stopInfo = function(sel) {
    let box = document.querySelector(sel)
    return [...box.querySelectorAll('*')].filter((e) => e.matches('input,textarea,select,button,a[href],[tabindex]') && e.tabIndex >= 0 && !e.disabled).map((e) => ({ tag: e.tagName.toLowerCase(), tabindex: e.getAttribute('tabindex'), trigger: e.classList.contains('WTooltipTrigger') }))
}

//triggerLayer, 指定容器內WTooltip或WPopup之觸發層(提示窗根元素之第一個子元素)
window.triggerLayer = function(sel) {
    let box = document.querySelector(sel)
    return box.firstElementChild.firstElementChild
}

//triggerAttr, 觸發層之tabindex屬性值(無屬性時為null)
window.triggerAttr = function(sel) {
    return window.triggerLayer(sel).getAttribute('tabindex')
}

//outline, 取元素之計算後輪廓
window.outline = function(sel) {
    let st = getComputedStyle(document.querySelector(sel))
    return { style: st.outlineStyle, width: st.outlineWidth, color: st.outlineColor }
}
