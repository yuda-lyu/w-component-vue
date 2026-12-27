<template>
    <!-- 各列等寬(layout.contentWidth), 尺寸一律取自calcFlatLayout; 由上而下為工具列、中段、確認列, 高度不足時只有中段捲動 -->
    <div
        class="WColorSelectFlatCore"
        :style="useStyle"
    >

        <!-- 工具列: 選色方式、取色鈕、原色與新色 -->
        <div :style="`${useFixedRowStyle} display:flex; align-items:center; height:${layout.toolHeight}px;`">

            <div
                class="WColorSelectFlatCoreGroup"
                :style="useToolGroupStyle"
                role="radiogroup"
                aria-label="HSVA / LUMP"
            >
                <WTooltip
                    :key="item.value"
                    :isolated="true"
                    :editable="item.text.tip!==''"
                    :triggerTabindex="null"
                    :placement="'top'"
                    v-for="item in typeItems"
                >
                    <template v-slot:trigger>
                        <label
                            :class="['WColorSelectFlatCoreItem',{'WColorSelectFlatCoreItemActive':type===item.value}]"
                            :style="useIconBoxStyle"
                        >
                            <input
                                class="WColorSelectFlatCoreRadio"
                                type="radio"
                                :name="`${id}-type`"
                                :value="item.value"
                                :checked="type===item.value"
                                :aria-label="item.text.label"
                                @change="$emit('update:type',item.value)"
                            >
                            <WIcon
                                :icon="item.icon"
                                :color="'currentColor'"
                                :colorHover="'currentColor'"
                                :size="layout.iconSize"
                            ></WIcon>
                        </label>
                    </template>
                    <template v-slot:content>
                        <div>{{item.text.tip}}</div>
                    </template>
                </WTooltip>
            </div>

            <!-- 取色中不用disabled, 否則焦點會掉到body; 重複啟動由WColorSelect擋下 -->
            <WTooltip
                style="margin-left:8px;"
                :isolated="true"
                :editable="texts.menuIconEyeDropperTooltip.tip!==''"
                :triggerTabindex="null"
                :placement="'top'"
                v-if="hasEyeDropper"
            >
                <template v-slot:trigger>
                    <button
                        type="button"
                        class="WColorSelectFlatCoreEyeDropper"
                        :style="useIconBoxStyle"
                        :aria-label="texts.menuIconEyeDropperTooltip.label"
                        :aria-busy="loadingEyeDropper?'true':null"
                        :aria-disabled="loadingEyeDropper?'true':null"
                        @click="$emit('eye-dropper')"
                    >
                        <WIcon
                            :class="{'WColorSelectFlatCoreSpinner':loadingEyeDropper}"
                            :icon="loadingEyeDropper?mdiLoading:menuIconEyeDropper"
                            :color="'currentColor'"
                            :colorHover="'currentColor'"
                            :size="layout.iconSize"
                        ></WIcon>
                    </button>
                </template>
                <template v-slot:content>
                    <div>{{texts.menuIconEyeDropperTooltip.tip}}</div>
                </template>
            </WTooltip>

            <div style="flex:1 1 0;"></div>

            <div :style="`display:flex; border:${layout.blockBorderWidth}px solid ${colors.colorBlockBorderColor};`">
                <WTooltip
                    :key="item.key"
                    :isolated="true"
                    :editable="item.text.tip!==''"
                    :triggerTabindex="null"
                    :placement="'top'"
                    v-for="item in blockItems"
                >
                    <template v-slot:trigger>
                        <div :style="`width:${layout.blockSize}px; height:${layout.blockSize}px; background:${getAlphaBackground(item.color)};`"></div>
                    </template>
                    <template v-slot:content>
                        <div>{{item.text.tip}}</div>
                    </template>
                </WTooltip>
            </div>

        </div>

        <!-- 中段: 色域或色票、滑桿與數值模式; 上下之區塊間距屬中段, 隨之捲動 -->
        <div
            ref="middle"
            class="WColorSelectFlatCoreMiddle"
            :style="useMiddleStyle"
        >

            <!-- 色域或色票, 兩者同高, 切換時面板高度不變 -->
            <div :style="`display:flex; justify-content:center; height:${layout.surfaceHeight}px;`">

                <WColorPickHexagonGray
                    :size="layout.surfaceHeight-5"
                    :space="5"
                    :value="hexOpaque"
                    @input="pickPalette"
                    v-if="type==='LUMP'"
                ></WColorPickHexagonGray>

                <div
                    class="WColorSelectFlatCoreStop"
                    style="display:flex;"
                    tabindex="0"
                    role="slider"
                    aria-valuemin="0"
                    aria-valuemax="100"
                    :aria-label="texts.menuIconHsvaTooltip.label"
                    :aria-valuenow="Math.round(state.s*100)"
                    :aria-valuetext="`S ${Math.round(state.s*100)}%, V ${Math.round(state.v*100)}%, ${hex}`"
                    @keydown="evKeydownField"
                    v-else
                >
                    <WPickSurface
                        :width="layout.contentWidth"
                        :height="layout.surfaceHeight"
                        :cursorSize="14"
                        :axis="'xy'"
                        :locLeft="state.s*(layout.contentWidth-1)"
                        :locTop="(1-state.v)*(layout.surfaceHeight-1)"
                        @pick="pickField"
                    >
                        <div :style="`height:100%; background:linear-gradient(to top,#000,rgba(0,0,0,0)),linear-gradient(to right,#fff,rgba(255,255,255,0)),${pureColor};`"></div>
                    </WPickSurface>
                </div>

            </div>

            <!-- 滑桿兩組: 色相與透明度, 4個通道; 通道組之前為數值模式切換 -->
            <template v-for="(bars,kbars) in barGroups">

                <div
                    class="WColorSelectFlatCoreGroup"
                    :style="useModeGroupStyle"
                    role="radiogroup"
                    aria-label="RGBA / HSVA"
                    :key="`mode-${kbars}`"
                    v-if="kbars===1"
                >
                    <label
                        :key="m"
                        :class="['WColorSelectFlatCoreItem',{'WColorSelectFlatCoreItemActive':mode===m}]"
                        v-for="m in modes"
                    >
                        <input
                            class="WColorSelectFlatCoreRadio"
                            type="radio"
                            :name="`${id}-mode`"
                            :value="m"
                            :checked="mode===m"
                            @change="mode=m"
                        >
                        {{m}}
                    </label>
                </div>

                <div :key="`bars-${kbars}`">
                    <div
                        :key="bar.key"
                        :style="`display:flex; align-items:center; height:${bar.height}px;`"
                        v-for="bar in bars"
                    >

                        <div
                            :style="`width:${rows.channelLabel}px; margin-right:${rows.channelGap}px; font-size:${inputLabelFontSize}; color:${colors.inputLabelColor};`"
                            v-if="bar.isChannel"
                        >{{bar.text.label}}</div>

                        <!-- 拖曳中收起提示窗: 提示窗位於滑桿旁, 指標自滑桿移入時提示窗因離開滑桿而隨即移除, 該次pointermove失去目標而不送達, 數值會停在前一點 -->
                        <WTooltip
                            :isolated="true"
                            :editable="bar.text.tip!==''&&dragging!==bar.key"
                            :triggerTabindex="null"
                            :placement="'left'"
                        >
                            <template v-slot:trigger>
                                <div
                                    :class="['WColorSelectFlatCoreStop','WColorSelectFlatCoreBar',{'WColorSelectFlatCoreBarDragging':dragging===bar.key}]"
                                    style="display:flex;"
                                    tabindex="0"
                                    role="slider"
                                    aria-valuemin="0"
                                    :aria-valuemax="bar.max"
                                    :aria-valuenow="getText(bar.channel)"
                                    :aria-label="bar.text.label"
                                    @keydown="evKeydownBar($event,bar)"
                                >
                                    <WPickSurface
                                        :width="bar.width"
                                        :height="bar.height"
                                        :cursorSize="bar.ball"
                                        :cursorColor="'transparent'"
                                        :cursorBorderColor="'transparent'"
                                        :locLeft="bar.left"
                                        @pick="pickBar($event,bar)"
                                        @pick-end="dragging=''"
                                    >
                                        <div :style="`position:absolute; left:0px; top:${(bar.height-bar.track)/2}px; width:100%; height:${bar.track}px; border-radius:${bar.track/2}px; background:${bar.background};`"></div>
                                        <div
                                            class="WColorSelectFlatCoreBall"
                                            :style="`left:${bar.left-bar.ball/2}px; top:${(bar.height-bar.ball)/2}px; width:${bar.ball}px; height:${bar.ball}px;`"
                                        ></div>
                                    </WPickSurface>
                                </div>
                            </template>
                            <template v-slot:content>
                                <div>{{bar.text.tip}}</div>
                            </template>
                        </WTooltip>

                        <WText
                            v-bind="getInputProps(bar.key,bar.text.label)"
                            :style="`width:${rows.channelInput}px; margin-left:${rows.channelGap}px;`"
                            :value="getInputText(bar.key,bar.channel)"
                            @input="(v)=>{evInputChannel(v,bar)}"
                            @blur="commitInput(bar.key)"
                            @enter="commitInput(bar.key)"
                            v-if="bar.isChannel"
                        ></WText>

                    </div>
                </div>

            </template>

        </div>

        <!-- 色碼與確認鈕, 確認文字過長時確認鈕換到下一行 -->
        <div :style="`${useFixedRowStyle} display:flex; flex-wrap:wrap; align-items:center; gap:${rows.channelGap}px; min-height:${rows.confirmHeight}px;`">

            <WText
                v-bind="getInputProps('hex','HEX')"
                :style="`flex:1 1 ${rows.hexInput}px; min-width:${rows.hexInput}px;`"
                :value="getInputText('hex')"
                @input="evInputHex"
                @blur="commitInput('hex')"
                @enter="commitInput('hex')"
            ></WText>

            <div style="margin-left:auto;">
                <WButtonChip
                    :text="btnText"
                    :rippleColor="colors.btnRippleColor"
                    :paddingStyle="btnPaddingStyle"
                    :textColor="colors.btnTextColor"
                    :textColorHover="colors.btnTextColorHover"
                    :textColorActive="colors.btnTextColorActive"
                    :textFontSize="btnTextFontSize"
                    :borderRadius="btnBorderRadius"
                    :borderColor="colors.btnBorderColor"
                    :borderColorHover="colors.btnBorderColorHover"
                    :borderColorActive="colors.btnBorderColorActive"
                    :backgroundColor="colors.btnBackgroundColor"
                    :backgroundColorHover="colors.btnBackgroundColorHover"
                    :backgroundColorActive="colors.btnBackgroundColorActive"
                    :shadow="btnShadow"
                    :shadowActive="false"
                    :active="btnPressed"
                    @pointerdown.native="btnPress.press"
                    @pointerleave.native="btnPress.release"
                    @click="$emit('confirm')"
                ></WButtonChip>
            </div>

        </div>

    </div>
</template>

<script>
import { mdiLoading } from '@mdi/js'
import genID from 'wsemi/src/genID.mjs'
import oc from 'wsemi/src/color.mjs'
import getColorVar from '../js/getColorVar.mjs'
import getImgAlpha from '../js/getImgAlpha.mjs'
import trackPress from '../js/trackPress.mjs'
import verifyInputValue from '../js/verifyInputValue.mjs'
import { isPlainKey } from '../js/evKeydownActivate.mjs'
import calcFlatLayout, { rows } from '../js/colorSelectLayout.mjs'
import { channels, roundChannel, parseValue, toValue, parseHex, formatHex, setChannel, formatChannel } from '../js/colorSelectValue.mjs'
import WTooltip from './WTooltip.vue'
import WPickSurface from './WPickSurface.vue'
import WColorPickHexagonGray from './WColorPickHexagonGray.vue'
import WText from './WText.vue'
import WButtonChip from './WButtonChip.vue'
import WIcon from './WIcon.vue'
import numOr from '../js/numOr.mjs'


//modes, 數值模式, 各字母(小寫)即其通道
let modes = ['RGBA', 'HSVA']


//hueTrack, 色相軌之底, 各段端點為純色
let hueTrack = 'linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)'


//kpBarKey, 滑桿按鍵所對應之步數, 另收Home與End
let kpBarKey = {
    ArrowLeft: -1,
    ArrowDown: -1,
    ArrowRight: 1,
    ArrowUp: 1,
    PageDown: -10,
    PageUp: 10,
}


//kpFieldKey, 色域按鍵所對應之通道與步數, 另收Home與End
let kpFieldKey = {
    ArrowLeft: ['s', -1],
    ArrowRight: ['s', 1],
    ArrowDown: ['v', -1],
    ArrowUp: ['v', 1],
    PageDown: ['v', -10],
    PageUp: ['v', 10],
}


//keepText, 輸入中之文字一律保留使用者所打者, 是否有效由getInputProps另行標示
let keepText = (v) => {
    return { value: v, err: false, errmsg: '' }
}


/**
 * WColorSelect之panelMode為'flat'時之彈窗內容(內部元件, 由WColorSelect使用)
 *
 * 待選色以未取整之HSVA狀態保存，灰階與黑色時保留色相；顏色字串改變時才發出input，按確認發出confirm，關閉與還原由WColorSelect處理。
 *
 * @vue-prop {String} value 輸入待選顏色字串，須為有效顏色
 * @vue-prop {String} valueOri 輸入原色字串，須為有效顏色
 * @vue-prop {String} [type='HSVA'] 輸入選擇顏色方式字串，可選'LUMP'、'HSVA'，預設'HSVA'
 * @vue-prop {Object} colors 輸入各顏色物件，鍵同WColorSelect之顏色prop，須皆已轉為CSS顏色
 * @vue-prop {Object} texts 輸入提示文字物件，鍵為WColorSelect之7個提示文字prop，值為{tip,label}，tip為提示窗文字(空字串不顯示)，label為讀屏名稱
 * @vue-prop {Number} [size=200] 輸入內容寬度數字，單位px，小於160時以160計，預設200
 * @vue-prop {Number} [space=10] 輸入區塊間距數字，單位px，預設10
 * @vue-prop {Number} [colorBlockSize=20] 輸入色塊邊長數字，單位px，預設20
 * @vue-prop {Number} [colorBlockBorderWidth=1] 輸入色塊框線寬度數字，單位px，預設1
 * @vue-prop {String} [menuIconLump=''] 輸入LUMP模式圖標字串，預設''
 * @vue-prop {String} [menuIconHsva=''] 輸入HSVA模式圖標字串，預設''
 * @vue-prop {String} [menuIconEyeDropper=''] 輸入取色滴管圖標字串，預設''
 * @vue-prop {Number} [menuIconSize=20] 輸入圖標尺寸數字，單位px，預設20
 * @vue-prop {Number} [menuBorderRadius=4] 輸入切換群組之圓角度數字，單位px，預設4
 * @vue-prop {String} [menuTextFontSize='0.8rem'] 輸入數值模式文字字型大小字串，預設'0.8rem'
 * @vue-prop {Number} [inputBorderRadius=4] 輸入輸入框之圓角度數字，單位px，預設4
 * @vue-prop {String} [inputTextFontSize='0.8rem'] 輸入輸入框文字字型大小字串，預設'0.8rem'
 * @vue-prop {String} [inputLabelFontSize='0.8rem'] 輸入通道標籤文字字型大小字串，預設'0.8rem'
 * @vue-prop {String} [btnText=''] 輸入確認按鈕之文字字串，預設''
 * @vue-prop {Object} [btnPaddingStyle={v:4,h:12}] 輸入確認按鈕之內寬距離設定物件，預設{v:4,h:12}
 * @vue-prop {String} [btnTextFontSize='0.8rem'] 輸入確認按鈕之文字字型大小字串，預設'0.8rem'
 * @vue-prop {Number} [btnBorderRadius=4] 輸入確認按鈕之框圓角度數字，單位px，預設4
 * @vue-prop {Boolean} [btnShadow=true] 輸入確認按鈕是否顯示陰影布林值，預設true
 * @vue-prop {Boolean} [hasEyeDropper=false] 輸入是否顯示取色鈕布林值，預設false
 * @vue-prop {Boolean} [loadingEyeDropper=false] 輸入是否取色中布林值，預設false
 * @vue-prop {String} [outlineColorFocus='#1e88e5'] 輸入以鍵盤取得焦點時之輪廓顏色字串，預設'#1e88e5'
 * @vue-prop {Boolean} [scrollable=false] 輸入中段是否捲動布林值，為true時高度由外層限制，工具列與確認列不捲動，預設false
 * @vue-event {String} input 待選顏色字串改變時發射，帶出'rgba(r, g, b, a)'字串
 * @vue-event {String} update:type 選到另一種選擇顏色方式時發射，帶出'LUMP'或'HSVA'
 * @vue-event {Object} eye-dropper 點擊取色鈕時發射，不帶參數
 * @vue-event {Object} confirm 點擊確認鈕時發射，不帶參數
 */
export default {
    components: {
        WTooltip,
        WPickSurface,
        WColorPickHexagonGray,
        WText,
        WButtonChip,
        WIcon,
    },
    props: {
        value: {
            type: String,
            required: true,
        },
        valueOri: {
            type: String,
            required: true,
        },
        type: {
            type: String,
            default: 'HSVA',
        },
        colors: {
            type: Object,
            required: true,
        },
        texts: {
            type: Object,
            required: true,
        },
        size: {
            type: Number,
            default: 200,
        },
        space: {
            type: Number,
            default: 10,
        },
        colorBlockSize: {
            type: Number,
            default: 20,
        },
        colorBlockBorderWidth: {
            type: Number,
            default: 1,
        },
        menuIconLump: {
            type: String,
            default: '',
        },
        menuIconHsva: {
            type: String,
            default: '',
        },
        menuIconEyeDropper: {
            type: String,
            default: '',
        },
        menuIconSize: {
            type: Number,
            default: 20,
        },
        menuBorderRadius: {
            type: Number,
            default: 4,
        },
        menuTextFontSize: {
            type: String,
            default: '0.8rem',
        },
        inputBorderRadius: {
            type: Number,
            default: 4,
        },
        inputTextFontSize: {
            type: String,
            default: '0.8rem',
        },
        inputLabelFontSize: {
            type: String,
            default: '0.8rem',
        },
        btnText: {
            type: String,
            default: '',
        },
        btnPaddingStyle: {
            type: Object,
            default: () => {
                return {
                    v: 4,
                    h: 12,
                }
            },
        },
        btnTextFontSize: {
            type: String,
            default: '0.8rem',
        },
        btnBorderRadius: {
            type: Number,
            default: 4,
        },
        btnShadow: {
            type: Boolean,
            default: true,
        },
        hasEyeDropper: {
            type: Boolean,
            default: false,
        },
        loadingEyeDropper: {
            type: Boolean,
            default: false,
        },
        outlineColorFocus: {
            type: String,
            default: '#1e88e5',
        },
        scrollable: {
            type: Boolean,
            default: false,
        },
    },
    data: function() {
        return {
            mdiLoading,
            rows,
            modes,

            id: genID(), //每實例唯一, 供原生radio分組

            state: parseValue(this.value), //待選色之狀態, 見colorSelectValue

            mode: 'RGBA',

            dragging: '', //拖曳中之滑桿鍵值

            editing: null, //輸入中之輸入框{ key, text }, 離焦或按Enter時結束

            btnPressed: false,

        }
    },
    watch: {

        value: function(value) {
            let vo = this

            //check, 與目前狀態為同一顏色時不反算, 避免反算遺失色相; 不得改以最後送出之值比對, 否則外部改走再改回時不更新
            if (value === toValue(vo.state)) {
                return
            }

            vo.state = parseValue(value, vo.state)
        },

    },
    created: function() {
        let vo = this
        //btnPress, 確認鈕按住期間之追蹤, 按住時以主動模式之顏色呈現
        vo.btnPress = trackPress((b) => {
            vo.btnPressed = b
        })
    },
    beforeDestroy: function() {
        let vo = this
        vo.btnPress.release()
    },
    computed: {

        useMenuBorderRadius: function() {
            return numOr(this.menuBorderRadius, 4)
        },

        layout: function() {
            let vo = this
            return calcFlatLayout(vo)
        },

        useStyle: function() {
            let vo = this
            let { padding } = vo.layout
            let c = vo.colors
            return `
                display:flex; flex-direction:column; min-height:0; padding:${padding}px 0; line-height:1.4; user-select:none;
                --w-cs-menu-background:${c.menuBackgroundColor}; --w-cs-menu-background-hover:${c.menuBackgroundColorHover}; --w-cs-menu-background-active:${c.menuBackgroundColorActive};
                --w-cs-ball:${c.barSliderBackgroundColor}; --w-cs-ball-hover:${c.barSliderBackgroundColorHover};
                --w-cs-icon:${c.menuIconColor}; --w-cs-icon-hover:${c.menuIconColorHover};
                ${getColorVar('--w-outline-color-focus', vo.outlineColorFocus, '#1e88e5')}
            `
        },

        useFixedRowStyle: function() {
            //工具列與確認列: 寬固定為內容寬, 不隨中段之捲軸加寬, 亦不因高度不足而縮小
            let vo = this
            let { contentWidth, padding } = vo.layout
            return `flex:none; width:${contentWidth}px; margin:0 ${padding}px;`
        },

        useMiddleStyle: function() {
            let vo = this
            let { contentWidth, space, padding } = vo.layout
            let s = `flex:0 1 auto; display:grid; grid-template-columns:${contentWidth}px; align-content:start; row-gap:${space}px; padding:${space}px ${padding}px;`
            if (vo.scrollable) {
                //以scroll使捲軸寬計入容器寬而另外加寬(auto不計入), 不擠壓內容; 至少留40px, 再放不下時由外層捲動; 上下以線與固定列區隔, 線畫於框外不佔高度
                s += ` min-height:40px; overflow-x:hidden; overflow-y:scroll; scroll-padding:${space}px 0; box-shadow:0 -1px 0 ${vo.colors.borderColor},0 1px 0 ${vo.colors.borderColor};`
            }
            return s
        },

        useGroupStyle: function() {
            let vo = this
            return `border:1px solid ${vo.colors.borderColor}; border-radius:${vo.useMenuBorderRadius}px; --w-cs-item-radius:${Math.max(vo.useMenuBorderRadius - 2, 0)}px;`
        },

        useToolGroupStyle: function() {
            let vo = this
            let c = vo.colors
            return `${vo.useGroupStyle} --w-cs-item:${c.menuIconColor}; --w-cs-item-hover:${c.menuIconColorHover}; --w-cs-item-active:${c.menuIconColorActive};`
        },

        useModeGroupStyle: function() {
            let vo = this
            let c = vo.colors
            return `${vo.useGroupStyle} --w-cs-item:${c.menuTextColor}; --w-cs-item-hover:${c.menuTextColorHover}; --w-cs-item-active:${c.menuTextColorActive}; box-sizing:border-box; height:${rows.modeHeight}px; font-size:${vo.menuTextFontSize};`
        },

        useIconBoxStyle: function() {
            let vo = this
            return `width:${vo.layout.iconSize + 8}px; height:${vo.layout.iconSize + 2}px;`
        },

        typeItems: function() {
            let vo = this
            return [
                { value: 'HSVA', icon: vo.menuIconHsva, text: vo.texts.menuIconHsvaTooltip },
                { value: 'LUMP', icon: vo.menuIconLump, text: vo.texts.menuIconLumpTooltip },
            ]
        },

        blockItems: function() {
            let vo = this
            return [
                { key: 'ori', color: toValue(parseValue(vo.valueOri)), text: vo.texts.colorBlockOriTooltip }, //先換算, 有些可辨識之顏色字串(例如'#12')不是CSS顏色
                { key: 'new', color: toValue(vo.state), text: vo.texts.colorBlockNewTooltip },
            ]
        },

        hex: function() {
            let vo = this
            return formatHex(vo.state)
        },

        hexOpaque: function() {
            let vo = this
            return formatHex({ ...vo.state, a: 1 })
        },

        pureColor: function() {
            let vo = this
            return toValue({ h: vo.state.h, s: 1, v: 1, a: 1 })
        },

        barGroups: function() {
            let vo = this

            let width = vo.layout.contentWidth
            let g0 = [
                { key: 'hue', channel: 'h', text: vo.texts.hueTooltip },
                { key: 'alpha', channel: 'a', text: vo.texts.alphaTooltip },
            ].map((v) => ({ ...v, isChannel: false, width, height: rows.barHeight, track: rows.barTrack, ball: rows.barBall }))

            width = vo.layout.sliderWidth
            let g1 = vo.mode.split('').map((c) => {
                return { key: c, channel: c.toLowerCase(), text: { tip: '', label: c }, isChannel: true, width, height: rows.channelHeight, track: rows.channelTrack, ball: rows.channelBall }
            })

            return [g0, g1].map((bars) => bars.map((bar) => {
                let max = channels[bar.channel].max
                let ratio = Number(vo.getText(bar.channel)) / max
                return { ...bar, max, left: ratio * (bar.width - 1), background: vo.getTrackBackground(bar.channel) }
            }))
        },

    },
    methods: {

        //getAlphaBackground, 顏色疊於透明格紋上, 使透明度可辨
        getAlphaBackground: function(image) {
            let g = image.indexOf('gradient') >= 0 ? image : `linear-gradient(${image},${image})`
            return `${g},url('${getImgAlpha()}')`
        },

        //getTrackBackground, 滑桿之軌色為該通道由0至上限而其他通道不變時之顏色, 於rgb為線性故只需兩端
        getTrackBackground: function(channel) {
            let vo = this
            if (channel === 'h') {
                return hueTrack
            }
            let opaque = { ...vo.state, a: 1 }
            let c0 = toValue(setChannel(opaque, channel, 0))
            let c1 = toValue(setChannel(opaque, channel, channels[channel].max))
            let g = `linear-gradient(to right,${c0},${c1})`
            return channel === 'a' ? vo.getAlphaBackground(g) : g
        },

        getText: function(channel) {
            let vo = this
            return formatChannel(vo.state, channel)
        },

        getInputText: function(key, channel) {
            let vo = this
            if (vo.editing !== null && vo.editing.key === key) {
                return vo.editing.text
            }
            return key === 'hex' ? vo.hex : vo.getText(channel)
        },

        //isInvalidInput, 輸入中之文字是否無效; 未輸入者恆為目前值故有效
        isInvalidInput: function(key) {
            let vo = this
            if (vo.editing === null || vo.editing.key !== key) {
                return false
            }
            let text = vo.editing.text
            return key === 'hex' ? parseHex(text) === null : verifyInputValue(text, 'isnum').err
        },

        getInputProps: function(key, name) {
            let vo = this
            let c = vo.colors
            let invalid = vo.isInvalidInput(key)
            let attrs = key === 'hex' ? { spellcheck: 'false', autocomplete: 'off' } : { inputmode: 'decimal' }
            return {
                type: 'custom',
                funVerify: keepText,
                inputAttrs: { 'aria-label': name, ...attrs, 'aria-invalid': invalid ? 'true' : null },
                height: rows.inputHeight - 2,
                paddingStyle: { v: 0, h: 5 },
                borderRadius: vo.inputBorderRadius,
                borderColor: invalid ? 'red' : c.inputBorderColor,
                borderColorHover: invalid ? 'red' : c.inputBorderColorHover,
                borderColorFocus: invalid ? 'red' : c.inputBorderColorActive,
                backgroundColor: c.inputBackgroundColor,
                backgroundColorHover: c.inputBackgroundColorHover,
                backgroundColorFocus: c.inputBackgroundColorActive,
                textColor: c.inputTextColor,
                textFontSize: vo.inputTextFontSize,
                bottomLineBorderWidth: 0,
                bottomLineBorderWidthHover: 0,
                bottomLineBorderWidthFocus: 0,
            }
        },

        //setState, 改變待選色之唯一寫法; 顏色字串不變者(如灰階時調色相)狀態照改, 不發input
        setState: function(state) {
            let vo = this
            let value = toValue(state)
            let changed = value !== toValue(vo.state)
            vo.state = state
            if (changed) {
                vo.$emit('input', value)
            }
        },

        setRgb: function({ r, g, b }, a) {
            let vo = this
            vo.setState(parseValue({ r, g, b, a }, vo.state))
        },

        //pickPalette, 色票只取rgb, 透明度沿用
        pickPalette: function(c) {
            let vo = this
            vo.endInput()
            vo.setRgb(oc.toRgba(c), vo.state.a)
        },

        pickField: function(msg) {
            let vo = this
            vo.endInput()
            vo.setState({ ...vo.state, s: msg.ratioLeft, v: 1 - msg.ratioTop })
        },

        pickBar: function(msg, bar) {
            let vo = this
            vo.endInput()
            vo.dragging = bar.key
            vo.setState(setChannel(vo.state, bar.channel, roundChannel(bar.channel, msg.ratioLeft * bar.max)))
        },

        //stepChannel, 以鍵盤改變通道值, n為步數; h、r、g、b每步1, s、v、a每步0.01
        stepChannel: function(channel, n) {
            let vo = this
            let step = channels[channel].digits === 0 ? 1 : 0.01
            vo.setState(setChannel(vo.state, channel, roundChannel(channel, Number(vo.getText(channel)) + n * step)))
        },

        evKeydownBar: function(ev, bar) {
            let vo = this

            //check
            if (!isPlainKey(ev)) {
                return
            }

            if (ev.key === 'Home' || ev.key === 'End') {
                vo.setState(setChannel(vo.state, bar.channel, ev.key === 'Home' ? 0 : bar.max))
            }
            else if (kpBarKey[ev.key]) {
                vo.stepChannel(bar.channel, vo.getStepCount(ev, kpBarKey[ev.key]))
            }
            else {
                return
            }
            ev.preventDefault()
        },

        evKeydownField: function(ev) {
            let vo = this

            //check
            if (!isPlainKey(ev)) {
                return
            }

            if (ev.key === 'Home' || ev.key === 'End') {
                vo.setState(setChannel(vo.state, 's', ev.key === 'Home' ? 0 : 1))
            }
            else if (kpFieldKey[ev.key]) {
                let [channel, n] = kpFieldKey[ev.key]
                vo.stepChannel(channel, vo.getStepCount(ev, n))
            }
            else {
                return
            }
            ev.preventDefault()
        },

        //getStepCount, 按住Shift時方向鍵為10倍
        getStepCount: function(ev, n) {
            return ev.shiftKey && Math.abs(n) === 1 ? n * 10 : n
        },

        evInputChannel: function(text, bar) {
            let vo = this
            vo.editing = { key: bar.key, text }
            vo.setState(setChannel(vo.state, bar.channel, text))
        },

        evInputHex: function(text) {
            let vo = this
            vo.editing = { key: 'hex', text }
            let r = parseHex(text)
            if (r !== null && !r.short) {
                vo.applyHex(r)
            }
        },

        //commitInput, 結束輸入, 顯示改為目前值; 3碼色碼於此時才套用, 避免打6碼途中先變色
        commitInput: function(key) {
            let vo = this

            //check
            if (vo.editing === null || vo.editing.key !== key) {
                return
            }

            let r = key === 'hex' ? parseHex(vo.editing.text) : null
            vo.editing = null
            if (r !== null && r.short) {
                vo.applyHex(r)
            }
        },

        //endInput, 以指標選色前先結束輸入: 指標按下早於輸入框離焦, 否則離焦時才套用之3碼色碼會蓋掉剛選之顏色
        endInput: function() {
            let vo = this
            if (vo.editing !== null) {
                vo.commitInput(vo.editing.key)
            }
        },

        applyHex: function(r) {
            let vo = this
            vo.setRgb(r, r.a === null ? vo.state.a : r.a)
        },

    },
}
</script>

<style scoped>
.WColorSelectFlatCoreGroup {
    display: flex;
    padding: 2px;
    background: var(--w-cs-menu-background);
}
.WColorSelectFlatCoreItem {
    position: relative;
    display: flex;
    flex: 1 1 0;
    align-items: center;
    justify-content: center;
    border-radius: var(--w-cs-item-radius);
    color: var(--w-cs-item);
    cursor: pointer;
}
.WColorSelectFlatCoreItem:hover {
    color: var(--w-cs-item-hover);
    background: var(--w-cs-menu-background-hover);
}
/* 選取項之底色與未選取者相近, 另以底線辨識 */
.WColorSelectFlatCoreItemActive,
.WColorSelectFlatCoreItemActive:hover {
    color: var(--w-cs-item-active);
    background: var(--w-cs-menu-background-active);
    box-shadow: inset 0 -2px 0 currentColor;
}
/* 原生radio滿版置於項目上而不可見, 點擊、方向鍵與讀屏皆由其處理 */
.WColorSelectFlatCoreRadio {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: pointer;
}
.WColorSelectFlatCoreEyeDropper {
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: var(--w-cs-icon);
    cursor: pointer;
}
.WColorSelectFlatCoreEyeDropper:hover {
    color: var(--w-cs-icon-hover);
}
.WColorSelectFlatCoreEyeDropper[aria-disabled] {
    color: var(--w-cs-icon);
    cursor: default;
}
.WColorSelectFlatCoreBall {
    position: absolute;
    box-sizing: border-box;
    border: 1px solid rgba(0,0,0,0.6);
    border-radius: 50%;
    box-shadow: inset 0 0 0 1px #fff;
    background: var(--w-cs-ball);
}
.WColorSelectFlatCoreBar:hover .WColorSelectFlatCoreBall,
.WColorSelectFlatCoreBarDragging .WColorSelectFlatCoreBall {
    background: var(--w-cs-ball-hover);
}
/* 焦點輪廓: 僅鍵盤焦點(:focus-visible)顯示; 群組內項目不外移, 落在群組內距上而不被相鄰項蓋住; 顏色另外覆寫, 使無效之顏色字串不致令輪廓消失 */
.WColorSelectFlatCoreStop,
.WColorSelectFlatCoreEyeDropper {
    outline: none;
}
.WColorSelectFlatCoreStop:focus-visible,
.WColorSelectFlatCoreEyeDropper:focus-visible {
    outline: 2px solid #1e88e5;
    outline-offset: 1px;
    outline-color: var(--w-outline-color-focus, #1e88e5);
}
.WColorSelectFlatCoreRadio:focus-visible {
    outline: none;
}
.WColorSelectFlatCoreItem:has(.WColorSelectFlatCoreRadio:focus-visible) {
    z-index: 1;
    outline: 2px solid #1e88e5;
    outline-offset: 0;
    outline-color: var(--w-outline-color-focus, #1e88e5);
}
.WColorSelectFlatCore ::v-deep .WButtonChipBtn:focus-visible {
    outline-color: var(--w-outline-color-focus, #1e88e5);
}
.WColorSelectFlatCoreSpinner {
    animation: WColorSelectFlatCoreSpin 1.5s infinite;
}
@keyframes WColorSelectFlatCoreSpin {
    0% {
        transform: rotate(0deg);
    }
    100% {
        transform: rotate(359deg);
    }
}
</style>
