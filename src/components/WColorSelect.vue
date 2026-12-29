<template>
    <WPopup
        ref="popup"
        :minWidth="null"
        :maxWidth="null"
        :autoFitMinWidth="false"
        :autoFitMaxWidth="false"
        :placementDistY="popupPlacementDist"
        :editable="editable"
        :labelContent="labelContent"
        :cmpZIndex="cmpZIndex"
        :backgroundColor="usePopupBackgroundColor"
        :borderRadius="usePopupBorderRadius"
        :outlineColorFocus="outlineColorFocus"
        v-model="show"
        :changeValue="changeValue"
        :changeType="changeType"
        @placement-change="onPlacementChange"
    >

        <template v-slot:trigger>

            <div style="" ref="trigger">
                <!-- 盡量不要讓display:flex暴露至外層 -->
                <div :style="`display:flex; align-items:center; ${editable?'cursor:pointer;':''} outline:none;`">

                    <div :style="`border:${colorBlockBorderWidth}px solid ${colors.colorBlockBorderColor}; flex-shrink:0; width:${useColorBlockSize}px; height:${useColorBlockSize}px; box-sizing:border-box; background:${toCssColor(valueOri)};`"></div>

                    <template v-if="showColorText">

                        <div :style="`padding-left:5px;`"></div>

                        <div :style="`font-size:${colorTextFontSize}; color:${colors.colorTextColor};`">
                            {{valueOri}}
                        </div>

                    </template>

                </div>
            </div>

        </template>

        <template v-slot:content>

            <div
                ref="ct"
                :style="`background:${useContentBackgroundColor}; ${usePanelOverflowAndHeight}${useColorScheme}${useContentFrame}`"
                v-domresize
                @domresize="resizeContent"
            >

                <!-- 直式版面(flat) -->
                <WColorSelectFlatCore
                    ref="flat"
                    :value="valueNew"
                    :valueOri="valuePanel"
                    :type="typeTrans"
                    :colors="colors"
                    :texts="texts"
                    :size="useSize"
                    :space="useSpace"
                    :colorBlockSize="useColorBlockSize"
                    :colorBlockBorderWidth="colorBlockBorderWidth"
                    :menuIconLump="menuIconLump"
                    :menuIconHsva="menuIconHsva"
                    :menuIconEyeDropper="menuIconEyeDropper"
                    :menuIconSize="menuIconSize"
                    :menuBorderRadius="menuBorderRadius"
                    :menuTextFontSize="menuTextFontSize"
                    :inputBorderRadius="inputBorderRadius"
                    :inputTextFontSize="inputTextFontSize"
                    :inputLabelFontSize="inputLabelFontSize"
                    :btnText="btnText"
                    :btnPaddingStyle="useBtnPaddingStyle"
                    :btnTextFontSize="btnTextFontSize"
                    :btnBorderRadius="btnBorderRadius"
                    :btnShadow="btnShadow"
                    :hasEyeDropper="hasEyeDropper"
                    :loadingEyeDropper="loadingEyeDropper"
                    :outlineColorFocus="outlineColorFocus"
                    :scrollable="layoutShowScrollY"
                    @input="setValueNew"
                    @update:type="(v)=>{typeTrans=v;$emit('update:type',v)}"
                    @eye-dropper="openEyeDropper"
                    @confirm="clickColor"
                    v-if="isFlat"
                ></WColorSelectFlatCore>

                <!-- 分區版面(boxed): 上方選單區 -->
                <div
                    :style="`display:flex; padding:${useSpace}px; border-bottom:1px solid ${colors.borderColor}; background:${colors.toolBackgroundColor};`"
                    v-else
                >

                    <div style="">
                        <WIcon
                            style="cursor:pointer;"
                            :icon="menuIconHsva"
                            :color="typeTrans==='HSVA'?colors.menuIconColorActive:colors.menuIconColor"
                            :colorHover="typeTrans==='HSVA'?colors.menuIconColorActive:colors.menuIconColorHover"
                            :size="menuIconSize"
                            @click="typeTrans='HSVA';$emit('update:type','HSVA')"
                        ></WIcon>
                    </div>

                    <div style="">
                        <WIcon
                            style="cursor:pointer;"
                            :icon="menuIconLump"
                            :color="typeTrans==='LUMP'?colors.menuIconColorActive:colors.menuIconColor"
                            :colorHover="typeTrans==='LUMP'?colors.menuIconColorActive:colors.menuIconColorHover"
                            :size="menuIconSize"
                            @click="typeTrans='LUMP';$emit('update:type','LUMP')"
                        ></WIcon>
                    </div>

                    <div style="" v-if="hasEyeDropper">
                        <WIcon
                            :class="{'icon-spinner':loadingEyeDropper}"
                            style="cursor:pointer;"
                            :icon="loadingEyeDropper?mdiLoading:menuIconEyeDropper"
                            :color="loadingEyeDropper?colors.menuIconColor:colors.menuIconColorActive"
                            :colorHover="loadingEyeDropper?colors.menuIconColor:colors.menuIconColorActive"
                            :size="menuIconSize"
                            @click="openEyeDropper"
                        ></WIcon>
                    </div>

                    <div :style="`width:100%;`"></div>

                    <div
                        :style="`display:flex; align-items:center;`"
                    >

                        <div :style="`display:flex; align-items:center; border:${colorBlockBorderWidth}px solid ${colors.colorBlockBorderColor};`">

                            <div :style="`width:${useColorBlockSize}px; min-width:${useColorBlockSize}px; height:${useColorBlockSize}px; background:${toCssColor(valuePanel)};`"></div>

                            <div :style="`width:${useColorBlockSize}px; min-width:${useColorBlockSize}px; height:${useColorBlockSize}px; background:${toCssColor(valueNew)};`"></div>

                        </div>

                    </div>

                </div>

                <!-- 分區版面(boxed): 顏色選擇區、顏色數值區、確認按鈕區; 高度不足時只捲動本區, 確認按鈕區固定於底部 -->
                <div
                    ref="boxed"
                    :style="`padding:${useSpace}px;${useBoxedScroll}`"
                    v-if="!isFlat"
                >

                    <!-- 顏色選擇區 -->
                    <div
                        style="display:flex;"
                    >
                        <WColorSelectPanel
                            ref="panel"
                            :type="typeTrans"
                            :size="useSize"
                            :space="0"
                            :backgroundColor="'transparent'"
                            :menuIconLump="menuIconLump"
                            :menuIconHsva="menuIconHsva"
                            :menuIconColor="colors.menuIconColor"
                            :menuIconColorHover="colors.menuIconColorHover"
                            :menuIconColorActive="colors.menuIconColorActive"
                            :menuIconSize="menuIconSize"
                            :value="valueBoxed"
                            @input="evPanelInput"
                            @pointerdown.native.capture="evPanelPointerdown"
                        ></WColorSelectPanel>
                    </div>

                    <div :style="`height:${useSpace}px;`"></div>

                    <!-- 顏色數值區 -->
                    <div
                        style="display:flex;"
                    >
                        <WColorSelectInput
                            :size="Math.max(useSize-22,0)"
                            :backgroundColor="'transparent'"
                            :borderColor="colors.borderColor"
                            :borderColorHover="colors.borderColorHover"
                            :borderColorActive="colors.borderColorActive"
                            :menuBorderRadius="menuBorderRadius"
                            :menuBackgroundColor="colors.menuBackgroundColor"
                            :menuBackgroundColorHover="colors.menuBackgroundColorHover"
                            :menuBackgroundColorActive="colors.menuBackgroundColorActive"
                            :menuTextColor="colors.menuTextColor"
                            :menuTextColorHover="colors.menuTextColorHover"
                            :menuTextColorActive="colors.menuTextColorActive"
                            :menuTextFontSize="menuTextFontSize"
                            :inputBorderRadius="inputBorderRadius"
                            :inputBorderColor="colors.inputBorderColor"
                            :inputBorderColorHover="colors.inputBorderColorHover"
                            :inputBorderColorActive="colors.inputBorderColorActive"
                            :inputBackgroundColor="colors.inputBackgroundColor"
                            :inputBackgroundColorHover="colors.inputBackgroundColorHover"
                            :inputBackgroundColorActive="colors.inputBackgroundColorActive"
                            :inputTextColor="colors.inputTextColor"
                            :inputTextFontSize="inputTextFontSize"
                            :inputTextWidth="inputTextWidth"
                            :inputTextHeight="inputTextHeight"
                            :inputLabelWidth="inputLabelWidth"
                            :inputLabelColor="colors.inputLabelColor"
                            :inputLabelFontSize="inputLabelFontSize"
                            :barProgHeight="barProgHeight"
                            :barProgColor="colors.barProgColor"
                            :barProgBackgroundColor="colors.barProgBackgroundColor"
                            :barSliderSize="barSliderSize"
                            :barSliderBackgroundColor="colors.barSliderBackgroundColor"
                            :barSliderBackgroundColorHover="colors.barSliderBackgroundColorHover"
                            :value="valueNew"
                            @input="setValueNew"
                        ></WColorSelectInput>
                    </div>

                    <div :style="`height:${useSpace}px;`"></div>

                    <!-- 確認按鈕區 -->
                    <div ref="boxedConfirm" :style="`text-align:right;${useBoxedConfirmFix}`">

                        <WButtonChip
                            :text="btnText"
                            :rippleColor="colors.btnRippleColor"
                            :paddingStyle="useBtnPaddingStyle"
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
                            @click="clickColor"
                        ></WButtonChip>

                    </div>

                </div>

            </div>

        </template>

    </WPopup>
</template>

<script>
import { mdiHexagonSlice6, mdiViewParallel, mdiEyedropper, mdiLoading } from '@mdi/js'
import get from 'lodash-es/get.js'
import mapValues from 'lodash-es/mapValues.js'
import isfun from 'wsemi/src/isfun.mjs'
import isobj from 'wsemi/src/isobj.mjs'
import isstr from 'wsemi/src/isstr.mjs'
import isestr from 'wsemi/src/isestr.mjs'
import genID from 'wsemi/src/genID.mjs'
import domGetBoudRect from 'wsemi/src/domGetBoudRect.mjs'
import convertColor from '../js/convertColor.mjs'
import { resolveColors } from '../js/colorSelectColors.mjs'
import { isColor, parseValue, toValue, toCssColor } from '../js/colorSelectValue.mjs'
import numOr from '../js/numOr.mjs'
import domResize from '../js/domResize.mjs'
import trackPress from '../js/trackPress.mjs'
import WPopup from './WPopup.vue'
import WColorSelectPanel from './WColorSelectPanel.vue'
import WColorSelectInput from './WColorSelectInput.vue'
import WColorSelectFlatCore from './WColorSelectFlatCore.vue'
import WButtonChip from './WButtonChip.vue'
import WIcon from './WIcon.vue'


//panelMinHeight, 彈窗之最小高度, 單位px; 可視高度不足時另行縮小, 見getPanelMinHeight
let panelMinHeight = 300


//defTexts, 直式版面之提示文字預設, 亦為未提供文字時之讀屏名稱
let defTexts = {
    menuIconHsvaTooltip: 'Color field',
    menuIconLumpTooltip: 'Palette',
    menuIconEyeDropperTooltip: 'Pick from screen',
    hueTooltip: 'Hue',
    alphaTooltip: 'Alpha',
    colorBlockOriTooltip: 'Current',
    colorBlockNewTooltip: 'New',
}


/**
 * @vue-prop {String} [value='#FFFFFF'] 輸入顏色字串，無效時觸發區照原值呈現，彈窗內則由'#FFFFFF'起始且未改即確認亦回傳'#FFFFFF'；是否有效以wsemi之color可否解析為準，與瀏覽器所認得者不盡相同，例如'#FFF8'、'hsl(120deg,50%,50%)'、'rgb(0 0 0 / 50%)'視為無效，預設'#FFFFFF'
 * @vue-prop {String} [type='HSVA'] 輸入選擇顏色方式字串，可選'LUMP'、'HSVA'，其他值視為'HSVA'，預設'HSVA'
 * @vue-prop {String} [theme='light'] 輸入配色字串，可選'light'、'dark'，只決定未給之顏色取淺色或深色之預設，已給之顏色照用，其他值視為'light'，預設'light'
 * @vue-prop {String} [panelMode='boxed'] 輸入彈窗版面字串，可選'boxed'、'flat'，'boxed'為各區以外框與底色分隔之版面，'flat'為各列等寬對齊之直式版面，附鍵盤操作、讀屏名稱與HEX輸入框，建議搭配size為224與space為12，未給之顏色亦依此取預設，其他值視為'boxed'，預設'boxed'
 * @vue-prop {Number} [size=200] 輸入尺寸數字，代表組件基礎寬度與將自動計算高度，單位px，非有效數字或不大於0時取預設，panelMode為'flat'時為內容寬度且小於160者以160排版，預設200
 * @vue-prop {Number} [space=10] 輸入子組件間距數字，單位px，非有效數字或小於0時取預設，panelMode為'flat'時四邊內距至少為8，預設10
 * @vue-prop {Number} [colorBlockSize=20] 輸入色塊長與寬度數字，單位px，非有效數字或小於0時取預設，panelMode為'flat'時彈窗內之色塊於工具列放不下時縮小，預設20
 * @vue-prop {Number} [colorBlockBorderWidth=1] 輸入色塊框線寬度數字，單位px，預設1
 * @vue-prop {String} [colorBlockBorderColor=null] 輸入色塊框線顏色字串，未給時依theme決定，淺色時為'#ddd'，預設null
 * @vue-prop {Boolean} [showColorText=true] 輸入是否顯示當前RGBA顏色文字布林值，預設true
 * @vue-prop {String} [colorTextColor=null] 輸入當前RGBA顏色文字顏色字串，未給時依theme決定，淺色時為'#000'，預設null
 * @vue-prop {String} [colorTextFontSize='0.8rem'] 輸入當前RGBA顏色文字字型大小字串，預設'0.8rem'
 * @vue-prop {String} [panelBackgroundColor=null] 輸入彈窗背景顏色字串，未給時依theme決定，淺色時為'#fff'，預設null
 * @vue-prop {String} [panelBorderColor=null] 輸入彈窗外框顏色字串，僅panelMode為'flat'時使用，未給時依theme決定，淺色時為'#ddd'，預設null
 * @vue-prop {Number} [panelBorderRadius=4] 輸入彈窗外框圓角度數字，單位為px，僅panelMode為'flat'時使用，非有效數字或小於0時取預設，預設4
 * @vue-prop {String} [toolBackgroundColor=null] 輸入彈窗上方選單區背景顏色字串，僅panelMode為'boxed'時使用，未給時依theme決定，淺色時為'#f5f5f5'，預設null
 * @vue-prop {String} [menuIconLump=mdiHexagonSlice6] 輸入選單LUMP模式圖標字串，預設mdiHexagonSlice6
 * @vue-prop {String} [menuIconHsva=mdiViewParallel] mdiViewParallel
 * @vue-prop {String} [menuIconEyeDropper=mdiEyedropper] 輸入取色滴管圖標字串，可為mdi,md,fa代號或mdi/js路徑，預設使用mdi的圖標(mdiEyedropper)
 * @vue-prop {String} [menuIconColor=null] 輸入選單圖標顏色字串，未給時依panelMode與theme決定，淺色時為'#aaa'('flat'為'#707070')，預設null
 * @vue-prop {String} [menuIconColorHover=null] 輸入滑鼠移入時選單圖標顏色字串，未給時依panelMode與theme決定，淺色時為'#999'('flat'為'#444')，預設null
 * @vue-prop {String} [menuIconColorActive=null] 輸入主動模式時選單圖標顏色字串，未給時依panelMode與theme決定，淺色時為'#666'('flat'為'#222')，預設null
 * @vue-prop {Number} [menuIconSize=20] 輸入選單圖標尺寸數字，單位為px，panelMode為'flat'時於工具列放不下時縮小，預設20
 * @vue-prop {String} [menuIconHsvaTooltip='Color field'] 輸入選單HSVA模式圖標之提示文字字串，亦為該圖標與色域之讀屏名稱，僅panelMode為'flat'時使用，給空字串時不顯示提示而讀屏名稱用預設，預設'Color field'
 * @vue-prop {String} [menuIconLumpTooltip='Palette'] 輸入選單LUMP模式圖標之提示文字字串，亦為其讀屏名稱，僅panelMode為'flat'時使用，給空字串時不顯示提示而讀屏名稱用預設，預設'Palette'
 * @vue-prop {String} [menuIconEyeDropperTooltip='Pick from screen'] 輸入取色滴管圖標之提示文字字串，亦為其讀屏名稱，僅panelMode為'flat'時使用，給空字串時不顯示提示而讀屏名稱用預設，預設'Pick from screen'
 * @vue-prop {String} [hueTooltip='Hue'] 輸入色相滑桿之提示文字字串，亦為其讀屏名稱，僅panelMode為'flat'時使用，給空字串時不顯示提示而讀屏名稱用預設，預設'Hue'
 * @vue-prop {String} [alphaTooltip='Alpha'] 輸入透明度滑桿之提示文字字串，亦為其讀屏名稱，僅panelMode為'flat'時使用，給空字串時不顯示提示而讀屏名稱用預設，預設'Alpha'
 * @vue-prop {String} [colorBlockOriTooltip='Current'] 輸入彈窗內原色色塊之提示文字字串，僅panelMode為'flat'時使用，給空字串時不顯示提示，預設'Current'
 * @vue-prop {String} [colorBlockNewTooltip='New'] 輸入彈窗內待選色色塊之提示文字字串，僅panelMode為'flat'時使用，給空字串時不顯示提示，預設'New'
 * @vue-prop {String} [borderColor=null] 輸入邊框顏色字串，未給時依theme決定，淺色時為'#ddd'，預設null
 * @vue-prop {String} [borderColorHover=null] 輸入滑鼠移入時邊框顏色字串，僅panelMode為'boxed'時使用，未給時依theme決定，淺色時為'#ccc'，預設null
 * @vue-prop {String} [borderColorActive=null] 輸入主動模式時邊框顏色字串，僅panelMode為'boxed'時使用，未給時依theme決定，淺色時為'#777'，預設null
 * @vue-prop {Number} [menuBorderRadius=4] 輸入框圓角度數字，單位為px，預設4
 * @vue-prop {String} [menuTextColor=null] 輸入選單文字顏色字串，未給時依theme決定，淺色時為'#444'，預設null
 * @vue-prop {String} [menuTextColorHover=null] 輸入滑鼠移入時選單文字顏色字串，未給時依theme決定，淺色時為'#222'，預設null
 * @vue-prop {String} [menuTextColorActive=null] 輸入主動模式時選單文字顏色字串，未給時依theme決定，淺色時為'#000'，預設null
 * @vue-prop {String} [menuTextFontSize='0.8rem'] 輸入選單文字字型大小字串，預設'0.8rem'
 * @vue-prop {String} [menuBackgroundColor=null] 輸入選單背景顏色字串，未給時依theme決定，淺色時為'#fff'，預設null
 * @vue-prop {String} [menuBackgroundColorHover=null] 輸入滑鼠移入時選單背景顏色字串，未給時依theme決定，淺色時為'#f9f9f9'，預設null
 * @vue-prop {String} [menuBackgroundColorActive=null] 輸入主動模式時選單背景顏色字串，未給時依theme決定，淺色時為'#f2f2f2'，預設null
 * @vue-prop {Number} [inputBorderRadius=4] 輸入顏色數字輸入區邊框圓角度數字，單位為px，預設4
 * @vue-prop {String} [inputBorderColor=null] 輸入顏色數字輸入區邊框顏色字串，未給時依panelMode與theme決定，淺色時為'#ccc'('flat'為'#8c8c8c')，預設null
 * @vue-prop {String} [inputBorderColorHover=null] 輸入滑鼠移入時顏色數字輸入區邊框顏色字串，未給時依panelMode與theme決定，淺色時為'#b5b5b5'('flat'為'#666')，預設null
 * @vue-prop {String} [inputBorderColorActive=null] 輸入主動模式時顏色數字輸入區邊框顏色字串，未給時依panelMode與theme決定，淺色時為'#aaa'('flat'為'#1565C0')，預設null
 * @vue-prop {String} [inputBackgroundColor=null] 輸入顏色數字輸入區背景顏色字串，未給時依theme決定，淺色時為'#fff'，預設null
 * @vue-prop {String} [inputBackgroundColorHover=null] 輸入滑鼠移入時顏色數字輸入區背景顏色字串，未給時依theme決定，淺色時為'#fafafa'，預設null
 * @vue-prop {String} [inputBackgroundColorActive=null] 輸入主動模式時顏色數字輸入區背景顏色字串，未給時依theme決定，淺色時為'#f2f2f2'，預設null
 * @vue-prop {String} [inputTextColor=null] 輸入顏色數字輸入區文字顏色字串，未給時依theme決定，淺色時為'#000'，預設null
 * @vue-prop {String} [inputTextFontSize='0.8rem'] 輸入顏色數字輸入區文字字型大小字串，預設'0.8rem'
 * @vue-prop {Number} [inputTextWidth=48] 輸入顏色數字輸入區寬度數字，單位為px，僅panelMode為'boxed'時使用，預設48
 * @vue-prop {Number} [inputTextHeight=18] 輸入顏色數字輸入區高度數字，單位為px，僅panelMode為'boxed'時使用，預設18
 * @vue-prop {Number} [inputLabelWidth=12] 輸入顏色數字輸入區標題寬度數字，單位為px，僅panelMode為'boxed'時使用，預設12
 * @vue-prop {String} [inputLabelColor=null] 輸入文字顏色字串，未給時依theme決定，淺色時為'#666'，預設null
 * @vue-prop {String} [inputLabelFontSize='0.8rem'] 輸入文字字型大小字串，預設'0.8rem'
 * @vue-prop {Number} [barProgHeight=4] 輸入值域條高度數字，單位為px，僅panelMode為'boxed'時使用，預設4
 * @vue-prop {String} [barProgColor=null] 輸入值域條顏色字串，僅panelMode為'boxed'時使用，未給時依theme決定，淺色時為'#74a4d9'，預設null
 * @vue-prop {String} [barProgBackgroundColor=null] 輸入值域條背景顏色字串，僅panelMode為'boxed'時使用，未給時依theme決定，淺色時為'#eee'，預設null
 * @vue-prop {Number} [barSliderSize=10] 輸入拖曳球尺寸數字，單位為px，僅panelMode為'boxed'時使用，預設10
 * @vue-prop {String} [barSliderBackgroundColor=null] 輸入拖曳球背景顏色字串，未給時依theme決定，淺色時為'#1565C0'，預設null
 * @vue-prop {String} [barSliderBackgroundColorHover=null] 輸入滑鼠移入時拖曳球背景顏色字串，未給時依theme決定，淺色時為'#1976D2'，預設null
 * @vue-prop {Number} [popupPlacementDist=5] 輸入彈窗距離觸發元素距離數字，單位為px，預設5
 * @vue-prop {String} [btnText='Confirm'] 輸入確認按鈕之文字字串，預設'Confirm'
 * @vue-prop {String} [btnRippleColor=null] 輸入確認按鈕之ripple效果顏色字串，未給時依theme決定，淺色時為'rgba(255,255,255,0.4)'，預設null
 * @vue-prop {Object} [btnPaddingStyle=null] 輸入確認按鈕之內寬距離設定物件，可用鍵值為v、h、left、right、top、bottom，v代表同時設定top與bottom，h代表設定left與right，若有重複設定時後面鍵值會覆蓋前面，各鍵值為寬度數字，單位為px，給予物件即取代預設(給{}時四邊皆為0)，未給時為{v:1,h:5}，panelMode為'flat'時為{v:4,h:12}，預設null
 * @vue-prop {String} [btnTextColor=null] 輸入確認按鈕之文字顏色字串，未給時依theme決定，淺色時為'#000'，預設null
 * @vue-prop {String} [btnTextColorHover=null] 輸入滑鼠移入時確認按鈕之文字顏色字串，未給時依theme決定，淺色時為'#222'，預設null
 * @vue-prop {String} [btnTextColorActive=null] 輸入主動模式時確認按鈕之文字顏色字串，未給時依theme決定，淺色時為'#222'，預設null
 * @vue-prop {String} [btnTextFontSize='0.8rem'] 輸入確認按鈕之文字字型大小字串，預設'0.8rem'
 * @vue-prop {Number} [btnBorderRadius=4] 輸入確認按鈕之框圓角度數字，單位為px，預設4
 * @vue-prop {String} [btnBorderColor=null] 輸入確認按鈕之邊框顏色字串，未給時為'transparent'，預設null
 * @vue-prop {String} [btnBorderColorHover=null] 輸入滑鼠移入時確認按鈕之邊框顏色字串，未給時為'transparent'，預設null
 * @vue-prop {String} [btnBorderColorActive=null] 輸入主動模式時確認按鈕之邊框顏色字串，未給時為'transparent'，預設null
 * @vue-prop {String} [btnBackgroundColor=null] 輸入確認按鈕之背景顏色字串，未給時依theme決定，淺色時為'rgb(241,241,241)'，預設null
 * @vue-prop {String} [btnBackgroundColorHover=null] 輸入滑鼠移入時確認按鈕之背景顏色字串，未給時依theme決定，淺色時為'rgb(236,236,236)'，預設null
 * @vue-prop {String} [btnBackgroundColorActive=null] 輸入主動模式時確認按鈕之背景顏色字串，未給時依theme決定，淺色時為'rgb(236,236,236)'，預設null
 * @vue-prop {Boolean} [btnShadow=true] 輸入確認按鈕之是否顯示陰影布林值，預設true
 * @vue-prop {String} [outlineColorFocus='#1e88e5'] 輸入以鍵盤取得焦點時觸發層輪廓顏色字串，panelMode為'flat'時亦用於彈窗內各可聚焦項目(輸入框除外)，非字串或空字串時取預設，預設'#1e88e5'
 * @vue-prop {String} [labelContent=null] 輸入針對teleport至body內之內容div所給予之wtlp屬性值字串，供查找使用，預設null
 * @vue-prop {Number} [cmpZIndex=2000] 輸入彈窗使用z-index之基準數字，實際z-index為本數字加上顯示順序層級，與WDialog共用同一層級池並同基準值，後顯示者z-index必大於先顯示者，預設2000
 * @vue-prop {Boolean} [editable=true] 輸入是否為編輯模式布林值，預設true
 */
export default {
    directives: {
        domresize: domResize(),
    },
    components: {
        WPopup,
        WColorSelectPanel,
        WColorSelectInput,
        WColorSelectFlatCore,
        WButtonChip,
        WIcon,
    },
    props: {
        value: {
            type: String,
            default: '#FFFFFF',
        },
        type: {
            type: String,
            default: 'HSVA',
        },
        theme: {
            type: String,
            default: 'light',
        },
        panelMode: {
            type: String,
            default: 'boxed',
        },
        panelBorderColor: {
            type: String,
            default: null,
        },
        panelBorderRadius: {
            type: Number,
            default: 4,
        },
        menuIconHsvaTooltip: {
            type: String,
            default: defTexts.menuIconHsvaTooltip,
        },
        menuIconLumpTooltip: {
            type: String,
            default: defTexts.menuIconLumpTooltip,
        },
        menuIconEyeDropperTooltip: {
            type: String,
            default: defTexts.menuIconEyeDropperTooltip,
        },
        hueTooltip: {
            type: String,
            default: defTexts.hueTooltip,
        },
        alphaTooltip: {
            type: String,
            default: defTexts.alphaTooltip,
        },
        colorBlockOriTooltip: {
            type: String,
            default: defTexts.colorBlockOriTooltip,
        },
        colorBlockNewTooltip: {
            type: String,
            default: defTexts.colorBlockNewTooltip,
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
        colorBlockBorderColor: {
            type: String,
            default: null,
        },
        showColorText: {
            type: Boolean,
            default: true,
        },
        colorTextColor: {
            type: String,
            default: null,
        },
        colorTextFontSize: {
            type: String,
            default: '0.8rem',
        },
        panelBackgroundColor: {
            type: String,
            default: null,
        },
        toolBackgroundColor: {
            type: String,
            default: null,
        },
        menuIconLump: {
            type: String,
            default: mdiHexagonSlice6,
        },
        menuIconHsva: {
            type: String,
            default: mdiViewParallel,
        },
        menuIconEyeDropper: {
            type: String,
            default: mdiEyedropper,
        },
        menuIconColor: {
            type: String,
            default: null,
        },
        menuIconColorHover: {
            type: String,
            default: null,
        },
        menuIconColorActive: {
            type: String,
            default: null,
        },
        menuIconSize: {
            type: Number,
            default: 20,
        },
        borderColor: {
            type: String,
            default: null,
        },
        borderColorHover: {
            type: String,
            default: null,
        },
        borderColorActive: {
            type: String,
            default: null,
        },
        menuBorderRadius: {
            type: Number,
            default: 4,
        },
        menuTextColor: {
            type: String,
            default: null,
        },
        menuTextColorHover: {
            type: String,
            default: null,
        },
        menuTextColorActive: {
            type: String,
            default: null,
        },
        menuTextFontSize: {
            type: String,
            default: '0.8rem',
        },
        menuBackgroundColor: {
            type: String,
            default: null,
        },
        menuBackgroundColorHover: {
            type: String,
            default: null,
        },
        menuBackgroundColorActive: {
            type: String,
            default: null,
        },
        inputBorderRadius: {
            type: Number,
            default: 4,
        },
        inputBorderColor: {
            type: String,
            default: null,
        },
        inputBorderColorHover: {
            type: String,
            default: null,
        },
        inputBorderColorActive: {
            type: String,
            default: null,
        },
        inputBackgroundColor: {
            type: String,
            default: null,
        },
        inputBackgroundColorHover: {
            type: String,
            default: null,
        },
        inputBackgroundColorActive: {
            type: String,
            default: null,
        },
        inputTextColor: {
            type: String,
            default: null,
        },
        inputTextFontSize: {
            type: String,
            default: '0.8rem',
        },
        inputTextWidth: {
            type: Number,
            default: 48,
        },
        inputTextHeight: {
            type: Number,
            default: 18,
        },
        inputLabelWidth: {
            type: Number,
            default: 12,
        },
        inputLabelColor: {
            type: String,
            default: null,
        },
        inputLabelFontSize: {
            type: String,
            default: '0.8rem',
        },
        barProgHeight: {
            type: Number,
            default: 4,
        },
        barProgColor: {
            type: String,
            default: null,
        },
        barProgBackgroundColor: {
            type: String,
            default: null,
        },
        barSliderSize: {
            type: Number,
            default: 10,
        },
        barSliderBackgroundColor: {
            type: String,
            default: null,
        },
        barSliderBackgroundColorHover: {
            type: String,
            default: null,
        },
        popupPlacementDist: {
            type: Number,
            default: 5,
        },
        btnText: {
            type: String,
            default: 'Confirm',
        },
        btnRippleColor: {
            type: String,
            default: null,
        },
        btnPaddingStyle: {
            type: Object,
            default: null,
        },
        btnTextColor: {
            type: String,
            default: null,
        },
        btnTextColorHover: {
            type: String,
            default: null,
        },
        btnTextColorActive: {
            type: String,
            default: null,
        },
        btnTextFontSize: {
            type: String,
            default: '0.8rem',
        },
        btnBorderRadius: {
            type: Number,
            default: 4,
        },
        btnBorderColor: {
            type: String,
            default: null,
        },
        btnBorderColorHover: {
            type: String,
            default: null,
        },
        btnBorderColorActive: {
            type: String,
            default: null,
        },
        btnBackgroundColor: {
            type: String,
            default: null,
        },
        btnBackgroundColorHover: {
            type: String,
            default: null,
        },
        btnBackgroundColorActive: {
            type: String,
            default: null,
        },
        btnShadow: {
            type: Boolean,
            default: true,
        },
        outlineColorFocus: {
            type: String,
            default: '#1e88e5',
        },
        labelContent: {
            type: String,
            default: null,
        },
        cmpZIndex: {
            type: Number,
            default: 2000, //與WDialog之dialogZIndex同基準值, 因內部WPopup與其共用'dialog+popup'層級池
        },
        editable: {
            type: Boolean,
            default: true,
        },
    },
    data: function() {
        return {
            mdiLoading,

            show: false,

            typeTrans: 'HSVA',

            loadingEyeDropper: false,

            layoutShowScrollY: false,
            layoutMinHeight: panelMinHeight,
            layoutMaxHeight: panelMinHeight,
            layoutConfirmHeight: 0, //分區版面之確認按鈕高度

            valueOri: null, //觸發區用, 照value呈現
            valuePanel: null, //彈窗用, 恆為有效顏色
            valueNew: null, //待選色
            valueBoxed: null, //分區版面選擇區所用之待選色, 見evPanelInput
            popperPlacement: null,

            btnPressed: false,
            panelPressed: false,
            panelPressedAlpha: false,

        }
    },
    watch: {

        show: function(b) {
            let vo = this
            if (b) {
                //以最小高度顯示時, 讓Popper.js先決定方向
                vo.popperPlacement = null
                vo.layoutShowScrollY = true
                vo.layoutMinHeight = vo.getPanelMinHeight()
                vo.layoutMaxHeight = vo.layoutMinHeight
                // 等 Popper.js 定位完成後重算可用空間
                vo.$nextTick(() => {
                    vo.$nextTick(() => {
                        vo.adjustMaxHeight()
                    })
                })
            }
            else {
                //收合時還原待選顏色, 避免未經確認鈕提交之顏色殘留至下次展開
                vo.resetValueNew()

                //收合時中止取色
                vo.cancelEyeDropper()

                //收合時結束按住
                vo.btnPress.release()
                vo.panelPress.release()

            }
        },

    },
    created: function() {
        let vo = this
        //btnPress, 確認鈕按住期間之追蹤, 按住時以主動模式之顏色呈現
        vo.btnPress = trackPress((b) => {
            vo.btnPressed = b
        })
        //panelPress, 分區版面選擇區按住期間之追蹤, 見evPanelInput; 開始按住時先視為只調透明度, 由evPanelPointerdown依落點更正
        vo.panelPress = trackPress((b) => {
            vo.panelPressed = b
            if (b) {
                vo.panelPressedAlpha = true
            }
        })
    },
    beforeDestroy: function() {
        let vo = this
        vo.cancelEyeDropper()
        vo.btnPress.release()
        vo.panelPress.release()
    },
    computed: {

        changeValue: function() {
            let vo = this
            vo.valueOri = convertColor(vo.value)
            vo.valuePanel = isColor(vo.valueOri) ? vo.valueOri : '#FFFFFF'
            vo.resetValueNew()
            return ''
        },

        changeType: function() {
            let vo = this
            vo.typeTrans = vo.type === 'LUMP' ? 'LUMP' : 'HSVA'
            return ''
        },

        hasEyeDropper: function() {
            // let vo = this
            let b = isfun(window.EyeDropper)
            // console.log('window.EyeDropper', window.EyeDropper)
            return b
        },

        useDark: function() {
            let vo = this
            return vo.theme === 'dark'
        },

        isFlat: function() {
            let vo = this
            return vo.panelMode === 'flat'
        },

        colors: function() {
            //各顏色prop之現行值, 未給者依panelMode與theme取預設; 一律經convertColor轉換, 故皆可用'blue darken-2'類名稱
            let vo = this
            return mapValues(resolveColors(vo.$props, { panelMode: vo.panelMode, theme: vo.theme }), (c) => convertColor(c))
        },

        texts: function() {
            //直式版面之提示文字, tip為提示窗文字(空字串不顯示), label為讀屏名稱; 非字串者視為未給, 給空字串時讀屏名稱仍用預設, 控制項不得無名稱
            let vo = this
            return mapValues(defTexts, (def, k) => ({ tip: isstr(vo[k]) ? vo[k] : def, label: isestr(vo[k]) ? vo[k] : def }))
        },

        usePopupPaint: function() {
            let vo = this
            //直式版面或深色時底色由彈窗上色, 內容容器透明, 只畫一層, 半透明底色才不會疊深且彈窗不露出白底
            return vo.isFlat || vo.useDark
        },

        usePopupBackgroundColor: function() {
            let vo = this
            return vo.usePopupPaint ? vo.colors.panelBackgroundColor : 'white'
        },

        useContentBackgroundColor: function() {
            let vo = this
            return vo.usePopupPaint ? 'transparent' : vo.colors.panelBackgroundColor
        },

        usePopupBorderRadius: function() {
            let vo = this
            return vo.isFlat ? numOr(vo.panelBorderRadius, 4, { min: 0 }) : 4
        },

        useContentFrame: function() {
            let vo = this
            return vo.isFlat ? `display:flex; flex-direction:column; box-sizing:border-box; border:1px solid ${vo.colors.panelBorderColor}; border-radius:${vo.usePopupBorderRadius}px;` : ''
        },

        useColorScheme: function() {
            let vo = this
            //深色時使瀏覽器原生繪製之捲軸與輸入框亦為深色
            return vo.useDark ? 'color-scheme:dark;' : ''
        },

        useSize: function() {
            let vo = this
            return numOr(vo.size, 200, { gt: 0 })
        },

        useSpace: function() {
            let vo = this
            return numOr(vo.space, 10, { min: 0 })
        },

        useColorBlockSize: function() {
            let vo = this
            return numOr(vo.colorBlockSize, 20, { min: 0 })
        },

        useBtnPaddingStyle: function() {
            let vo = this
            let def = vo.isFlat ? { v: 4, h: 12 } : { v: 1, h: 5 }
            return isobj(vo.btnPaddingStyle) ? vo.btnPaddingStyle : def
        },

        usePanelOverflowAndHeight: function() {
            let vo = this
            //直式版面由其中段捲動(見WColorSelectFlatCore之scrollable), 分區版面由選單區以下捲動(見useBoxedScroll), 容器只於高度連工具列與確認列都放不下時才捲動
            let y = 'auto'
            if (vo.isFlat && !vo.layoutShowScrollY) {
                y = 'hidden'
            }
            let of = `overflow-y:${y}; min-height:${vo.layoutMinHeight}px;`
            if (vo.layoutShowScrollY) {
                of += `max-height:${vo.layoutMaxHeight}px;`
                if (!vo.isFlat) {
                    of += 'display:flex; flex-direction:column;'
                }
            }
            return of
        },

        useBoxedScroll: function() {
            let vo = this
            //分區版面於高度不足時捲動選單區以下之內容; 以scroll使捲軸寬計入容器寬而另外加寬(auto不計入), 不擠壓內容;
            //  確認按鈕區固定於底部而蓋住捲動區下緣, 故至少另留40px, 且鍵盤移焦捲入時避開該處
            if (!vo.layoutShowScrollY) {
                return ''
            }
            let h = vo.layoutConfirmHeight + vo.useSpace * 2
            return ` flex:0 1 auto; box-sizing:border-box; min-height:${h + 40}px; overflow-x:hidden; overflow-y:scroll; scroll-padding:${vo.useSpace}px 0 ${h + vo.useSpace}px;`
        },

        useBoxedConfirmFix: function() {
            let vo = this
            //高度不足時固定於捲動區底部並填滿至左右下緣(外距與內距相抵, 內容總高不變; bottom由捲動區之內距起算, 故為負之間距), 上以線與捲動之內容區隔; 底色可能半透明, 故其下另墊不透明色; 疊於滑桿把手(z-index為2)之上
            if (!vo.layoutShowScrollY) {
                return ''
            }
            let s = vo.useSpace
            let c = vo.colors.panelBackgroundColor
            return ` position:sticky; bottom:-${s}px; z-index:3; margin:-${s}px -${s}px -${s}px -${s}px; padding:${s}px; background:linear-gradient(${c},${c}),${vo.useDark ? '#000' : '#fff'}; box-shadow:0 -1px 0 ${vo.colors.borderColor};`
        },

    },
    methods: {

        toCssColor, //各色塊之底色用, 有些可辨識之顏色字串(例如'#12')不是CSS顏色

        //setValueNew, 改變待選色; 收合後才到之事件(如焦點離開輸入框而套用之色碼)不採用, 避免殘留至下次展開
        setValueNew: function(c) {
            let vo = this
            if (!vo.show) {
                return
            }
            vo.valueNew = c
            vo.valueBoxed = c
        },

        resetValueNew: function() {
            let vo = this
            vo.valueNew = vo.valuePanel
            vo.valueBoxed = vo.valuePanel
        },

        //evPanelPointerdown, 於分區版面之選擇區按下; 其色域版(WColorSelectPanelHsva)各列依序為色域、間隔、色相、間隔、透明度
        //  落於色域或色相者會改到rgb, 其後須取整個顏色; 已按住時他指按下於別處者不改panelPressedAlpha
        //  須先呼叫panelPress: 前次之放開事件遺失者, 於此時才結束前次之按住並重新開始
        evPanelPointerdown: function(ev) {
            let vo = this
            let { children } = vo.$refs.panel.$children[0].$el
            let isRgb = vo.typeTrans !== 'HSVA' || children[0].contains(ev.target) || children[2].contains(ev.target)
            vo.panelPress.press(ev)
            if (isRgb) {
                vo.panelPressedAlpha = false
            }
        },

        //evPanelInput, 分區版面之選擇區送出顏色; 其色域版以取整之hsv組色, 且色相改變時會自行送出, 故:
        //  非按住期間送出者(非使用者操作)不採用亦不給回; 調透明度者只取其透明度, rgb沿用待選色
        //  送出之字串原樣給回選擇區(valueBoxed), 使其不因待選色與其所送出者不同而重新反算
        evPanelInput: function(c) {
            let vo = this
            if (vo.typeTrans === 'HSVA' && !vo.panelPressed) {
                return
            }
            vo.valueBoxed = c
            vo.valueNew = vo.panelPressedAlpha ? toValue({ ...parseValue(vo.valueNew), a: parseValue(c).a }) : c
        },

        resizeContent: function(msg) {
            // console.log('methods resizeContent', msg)

            let vo = this

            //check
            if (!vo.show) {
                return
            }

            //adjustMaxHeight
            vo.adjustMaxHeight()

        },

        //getPanelMinHeight, 彈窗之最小高度: 觸發區上下兩側較大之空間不足panelMinHeight時縮至該空間, 使彈窗不超出視窗;
        //  縮至較大一側之空間者, 於另一側放不下時由Popper.js翻至該側
        getPanelMinHeight: function() {
            let vo = this
            let h = window.innerHeight
            let rt = domGetBoudRect(vo.$refs.trigger)

            //d, 彈窗與觸發區之間距加上至視窗邊緣所留之間距
            let d = numOr(vo.popupPlacementDist, 5) + 8

            //hs, 觸發區捲出視窗外時一側之空間會大於視窗高, 故以視窗高為限
            let hs = Math.min(Math.max(rt.top - d, h - rt.bottom - d), h - 16)

            return Math.max(Math.min(hs, panelMinHeight), 0)
        },

        onPlacementChange: function(placement) {
            let vo = this
            vo.popperPlacement = placement
            vo.adjustMaxHeight()
        },

        adjustMaxHeight: function() {
            let vo = this

            //check
            if (!vo.show) {
                return
            }

            try {

                //ct
                let ct = vo.$refs.ct
                if (!ct) {
                    return
                }

                //windowHeight
                let h = window.innerHeight

                //placement
                let placement = vo.popperPlacement

                //Popper.js尚未定位完成, 保持初始限制高度
                if (!placement) {
                    return
                }

                //rt
                let rt = domGetBoudRect(ct)

                //layoutConfirmHeight
                vo.layoutConfirmHeight = get(vo, '$refs.boxedConfirm.firstElementChild.offsetHeight', 0)

                //hc, 實際內容高度, 另加其捲動區未顯示之高度
                let hc = ct.scrollHeight
                let mid = vo.isFlat ? get(vo, '$refs.flat.$refs.middle') : vo.$refs.boxed
                if (mid) {
                    hc += mid.scrollHeight - mid.clientHeight
                }

                //根據方向計算可用空間
                let margin = 30
                let hca
                if (placement.startsWith('top')) {
                    //彈窗在上方, 底部對齊觸發元素往上延伸
                    hca = rt.bottom - margin
                }
                else {
                    //預設彈窗在下方, 頂部對齊觸發元素下方往下延伸
                    hca = h - rt.top - margin
                }

                //layoutShowScrollYNew
                let layoutShowScrollYNew = hc > hca

                //layoutMinHeightNew
                let layoutMinHeightNew = vo.getPanelMinHeight()

                //layoutMaxHeightNew
                let layoutMaxHeightNew = Math.max(hca, layoutMinHeightNew)

                //check, 避免微小的數值抖動導致迴圈
                if (layoutShowScrollYNew === vo.layoutShowScrollY && Math.abs(layoutMinHeightNew - vo.layoutMinHeight) < 2 && Math.abs(layoutMaxHeightNew - vo.layoutMaxHeight) < 2) {
                    return
                }

                //layoutMinHeight
                vo.layoutMinHeight = layoutMinHeightNew

                //layoutShowScrollY
                vo.layoutShowScrollY = layoutShowScrollYNew
                // console.log('layoutShowScrollY', vo.layoutShowScrollY)

                //layoutMaxHeight
                vo.layoutMaxHeight = layoutMaxHeightNew
                // console.log('layoutMaxHeight', vo.layoutMaxHeight)

            }
            catch (err) {}

        },

        openEyeDropper: function() {
            // console.log('methods openEyeDropper')

            let vo = this

            //check
            if (!vo.hasEyeDropper) {
                return
            }

            //check, 取色中不重複啟動
            if (vo.loadingEyeDropper) {
                return
            }

            vo.loadingEyeDropper = true

            //tag, 本次取色之代號(genID唯一值), 收合或銷毀後作廢, 供下方各回呼比對, 避免遲到之結果改動之後之狀態
            let tag = genID()
            vo.___tagEyeDropperNow___ = tag
            let isNow = () => vo.___tagEyeDropperNow___ === tag

            let ctrl = new AbortController()
            vo.___ctrlEyeDropper___ = ctrl

            let eyeDropper = new window.EyeDropper()
            eyeDropper
                .open({ signal: ctrl.signal })
                .then((res) => {
                    // console.log('res', res)
                    if (!isNow()) {
                        return
                    }
                    let c = get(res, 'sRGBHex', '#fff')
                    if (vo.isFlat) {
                        //直式版面保留目前透明度
                        c = toValue({ ...parseValue(c), a: parseValue(vo.valueNew).a })
                    }
                    vo.setValueNew(c)
                })
                .catch((err) => {
                    if (!isNow()) {
                        return
                    }
                    console.log(err)
                })
                .finally(() => {
                    if (!isNow()) {
                        return
                    }
                    vo.loadingEyeDropper = false
                })

        },

        cancelEyeDropper: function() {
            // console.log('methods cancelEyeDropper')

            let vo = this

            //check, 非取色中
            if (!vo.loadingEyeDropper) {
                return
            }

            //先作廢代號再中止, 中止所引起之拒絕即不輸出訊息
            vo.___tagEyeDropperNow___ = null
            vo.loadingEyeDropper = false
            vo.___ctrlEyeDropper___.abort()

        },

        clickColor: function() {
            // console.log('methods clickColor')

            let vo = this

            //check, 不可編輯時跳出
            if (!vo.editable) {
                return
            }

            //emit
            vo.$emit('input', vo.valueNew)

            //returnFocus, 不論是否改變顏色與開啟方式, 焦點交回觸發區(與Esc相同); 父層已將焦點移往他處者不搶
            if (vo.$refs.popup) {
                vo.$refs.popup.returnFocus()
            }

            //hide
            vo.show = false

        },

    },
}
</script>

<style scoped>
.icon-spinner {
    animation: spin-animation 1.5s infinite;
    display: inline-block;
}
@keyframes spin-animation {
    0% {
        transform: rotate(0deg);
    }
    100% {
        transform: rotate(359deg);
    }
}
</style>
