<template>
    <div
        :style="`display:inline-block;`"
        :changeValue="changeValue"
    >

        <div :style="`padding-left:10px; margin-bottom:-1px;`">
            <WGroupChipRadio
                :items="methods"
                v-model="methodSelect"
                :paddingStyle="{v:1,h:6}"
                :group="true"
                :groupBorderRadiusStyle="{top:true}"
                :groupShift="0"
                :borderRadius="menuBorderRadius"
                :borderColor="borderColor"
                :borderColorHover="borderColorHover"
                :borderColorActive="borderColorActive"
                :backgroundColor="menuBackgroundColor"
                :backgroundColorHover="menuBackgroundColorHover"
                :backgroundColorActive="menuBackgroundColorActive"
                :textColor="menuTextColor"
                :textColorHover="menuTextColorHover"
                :textColorActive="menuTextColorActive"
                :textFontSize="menuTextFontSize"
                :marginStyle="{}"
                :shadowActive="false"
            ></WGroupChipRadio>
        </div>

        <div :style="`padding:10px; border:1px solid ${useBorderColor}; background:${useBackgroundColor};`">

            <div
                style=""
                v-show="methodSelect.text==='RGBA'"
            >

                <WPanelLabelItem
                    :label="'R'"
                    :labelFontSize="inputLabelFontSize"
                    :labelWidth="useInputLabelWidth"
                    :labelColor="inputLabelColor"
                >
                    <template v-slot:item>
                        <div style="display:flex; align-items:center;">

                            <WText
                                :style="`width:${useInputTextWidth}px;`"
                                :type="'custom'"
                                :funVerify="keepText"
                                :shadow="false"
                                :bottomLineBorderColor="'transparent'"
                                :bottomLineBorderColorHover="'transparent'"
                                :bottomLineBorderColorFocus="'transparent'"
                                :paddingStyle="{v:0,h:5}"
                                :iconShiftOuter="-10"
                                :borderRadius="inputBorderRadius"
                                :borderColor="inputBorderColor"
                                :borderColorHover="inputBorderColorHover"
                                :borderColorFocus="inputBorderColorActive"
                                :backgroundColor="inputBackgroundColor"
                                :backgroundColorHover="inputBackgroundColorHover"
                                :backgroundColorFocus="inputBackgroundColorActive"
                                :textColor="inputTextColor"
                                :textFontSize="inputTextFontSize"
                                :height="inputTextHeight"
                                :value="getInputText('r')"
                                @input="(v)=>{evInput(v,'r')}"
                                @blur="endInput('r')"
                                @enter="endInput('r')"
                            ></WText>

                            <div style="padding-left:5px;"></div>

                            <WSlider
                                :style="`width:${sliderWidth}px;`"
                                :progHeight="barProgHeight"
                                :progColor="barProgColor"
                                :progBackgroundColor="barProgBackgroundColor"
                                :sliderSize="useBarSliderSize"
                                :sliderBackgroundColor="barSliderBackgroundColor"
                                :sliderBackgroundColorHover="barSliderBackgroundColorHover"
                                :valueMin="0"
                                :valueMax="255"
                                :valueStep="1"
                                :valueDecimal="0"
                                :value="shown.r"
                                @input="(v)=>{evSlide(v,'r')}"
                            ></WSlider>

                        </div>
                    </template>
                </WPanelLabelItem>

                <div style="height:10px;"></div>

                <WPanelLabelItem
                    :label="'G'"
                    :labelFontSize="inputLabelFontSize"
                    :labelWidth="useInputLabelWidth"
                    :labelColor="inputLabelColor"
                >
                    <template v-slot:item>
                        <div style="display:flex; align-items:center;">

                            <WText
                                :style="`width:${useInputTextWidth}px;`"
                                :type="'custom'"
                                :funVerify="keepText"
                                :shadow="false"
                                :bottomLineBorderColor="'transparent'"
                                :bottomLineBorderColorHover="'transparent'"
                                :bottomLineBorderColorFocus="'transparent'"
                                :paddingStyle="{v:0,h:5}"
                                :iconShiftOuter="-10"
                                :borderRadius="inputBorderRadius"
                                :borderColor="inputBorderColor"
                                :borderColorHover="inputBorderColorHover"
                                :borderColorFocus="inputBorderColorActive"
                                :backgroundColor="inputBackgroundColor"
                                :backgroundColorHover="inputBackgroundColorHover"
                                :backgroundColorFocus="inputBackgroundColorActive"
                                :textColor="inputTextColor"
                                :textFontSize="inputTextFontSize"
                                :height="inputTextHeight"
                                :value="getInputText('g')"
                                @input="(v)=>{evInput(v,'g')}"
                                @blur="endInput('g')"
                                @enter="endInput('g')"
                            ></WText>

                            <div style="padding-left:5px;"></div>

                            <WSlider
                                :style="`width:${sliderWidth}px;`"
                                :progHeight="barProgHeight"
                                :progColor="barProgColor"
                                :progBackgroundColor="barProgBackgroundColor"
                                :sliderSize="useBarSliderSize"
                                :sliderBackgroundColor="barSliderBackgroundColor"
                                :sliderBackgroundColorHover="barSliderBackgroundColorHover"
                                :valueMin="0"
                                :valueMax="255"
                                :valueStep="1"
                                :valueDecimal="0"
                                :value="shown.g"
                                @input="(v)=>{evSlide(v,'g')}"
                            ></WSlider>

                        </div>
                    </template>
                </WPanelLabelItem>

                <div style="height:10px;"></div>

                <WPanelLabelItem
                    :label="'B'"
                    :labelFontSize="inputLabelFontSize"
                    :labelWidth="useInputLabelWidth"
                    :labelColor="inputLabelColor"
                >
                    <template v-slot:item>
                        <div style="display:flex; align-items:center;">

                            <WText
                                :style="`width:${useInputTextWidth}px;`"
                                :type="'custom'"
                                :funVerify="keepText"
                                :shadow="false"
                                :bottomLineBorderColor="'transparent'"
                                :bottomLineBorderColorHover="'transparent'"
                                :bottomLineBorderColorFocus="'transparent'"
                                :paddingStyle="{v:0,h:5}"
                                :iconShiftOuter="-10"
                                :borderRadius="inputBorderRadius"
                                :borderColor="inputBorderColor"
                                :borderColorHover="inputBorderColorHover"
                                :borderColorFocus="inputBorderColorActive"
                                :backgroundColor="inputBackgroundColor"
                                :backgroundColorHover="inputBackgroundColorHover"
                                :backgroundColorFocus="inputBackgroundColorActive"
                                :textColor="inputTextColor"
                                :textFontSize="inputTextFontSize"
                                :height="inputTextHeight"
                                :value="getInputText('b')"
                                @input="(v)=>{evInput(v,'b')}"
                                @blur="endInput('b')"
                                @enter="endInput('b')"
                            ></WText>

                            <div style="padding-left:5px;"></div>

                            <WSlider
                                :style="`width:${sliderWidth}px;`"
                                :progHeight="barProgHeight"
                                :progColor="barProgColor"
                                :progBackgroundColor="barProgBackgroundColor"
                                :sliderSize="useBarSliderSize"
                                :sliderBackgroundColor="barSliderBackgroundColor"
                                :sliderBackgroundColorHover="barSliderBackgroundColorHover"
                                :valueMin="0"
                                :valueMax="255"
                                :valueStep="1"
                                :valueDecimal="0"
                                :value="shown.b"
                                @input="(v)=>{evSlide(v,'b')}"
                            ></WSlider>

                        </div>
                    </template>
                </WPanelLabelItem>

                <div style="height:10px;"></div>

                <WPanelLabelItem
                    :label="'A'"
                    :labelFontSize="inputLabelFontSize"
                    :labelWidth="useInputLabelWidth"
                    :labelColor="inputLabelColor"
                >
                    <template v-slot:item>
                        <div style="display:flex; align-items:center;">

                            <WText
                                :style="`width:${useInputTextWidth}px;`"
                                :type="'custom'"
                                :funVerify="keepText"
                                :shadow="false"
                                :bottomLineBorderColor="'transparent'"
                                :bottomLineBorderColorHover="'transparent'"
                                :bottomLineBorderColorFocus="'transparent'"
                                :paddingStyle="{v:0,h:5}"
                                :iconShiftOuter="-10"
                                :borderRadius="inputBorderRadius"
                                :borderColor="inputBorderColor"
                                :borderColorHover="inputBorderColorHover"
                                :borderColorFocus="inputBorderColorActive"
                                :backgroundColor="inputBackgroundColor"
                                :backgroundColorHover="inputBackgroundColorHover"
                                :backgroundColorFocus="inputBackgroundColorActive"
                                :textColor="inputTextColor"
                                :textFontSize="inputTextFontSize"
                                :height="inputTextHeight"
                                :value="getInputText('a')"
                                @input="(v)=>{evInput(v,'a')}"
                                @blur="endInput('a')"
                                @enter="endInput('a')"
                            ></WText>

                            <div style="padding-left:5px;"></div>

                            <WSlider
                                :style="`width:${sliderWidth}px;`"
                                :progHeight="barProgHeight"
                                :progColor="barProgColor"
                                :progBackgroundColor="barProgBackgroundColor"
                                :sliderSize="useBarSliderSize"
                                :sliderBackgroundColor="barSliderBackgroundColor"
                                :sliderBackgroundColorHover="barSliderBackgroundColorHover"
                                :valueMin="0"
                                :valueMax="1"
                                :valueStep="0.01"
                                :valueDecimal="2"
                                :value="shown.a"
                                @input="(v)=>{evSlide(v,'a')}"
                            ></WSlider>

                        </div>
                    </template>
                </WPanelLabelItem>

            </div>

            <div
                style=""
                v-show="methodSelect.text==='HSVA'"
            >

                <WPanelLabelItem
                    :label="'H'"
                    :labelFontSize="inputLabelFontSize"
                    :labelWidth="useInputLabelWidth"
                    :labelColor="inputLabelColor"
                >
                    <template v-slot:item>
                        <div style="display:flex; align-items:center;">

                            <WText
                                :style="`width:${useInputTextWidth}px;`"
                                :type="'custom'"
                                :funVerify="keepText"
                                :shadow="false"
                                :bottomLineBorderColor="'transparent'"
                                :bottomLineBorderColorHover="'transparent'"
                                :bottomLineBorderColorFocus="'transparent'"
                                :paddingStyle="{v:0,h:5}"
                                :iconShiftOuter="-10"
                                :borderRadius="inputBorderRadius"
                                :borderColor="inputBorderColor"
                                :borderColorHover="inputBorderColorHover"
                                :borderColorFocus="inputBorderColorActive"
                                :backgroundColor="inputBackgroundColor"
                                :backgroundColorHover="inputBackgroundColorHover"
                                :backgroundColorFocus="inputBackgroundColorActive"
                                :textColor="inputTextColor"
                                :textFontSize="inputTextFontSize"
                                :height="inputTextHeight"
                                :value="getInputText('h')"
                                @input="(v)=>{evInput(v,'h')}"
                                @blur="endInput('h')"
                                @enter="endInput('h')"
                            ></WText>

                            <div style="padding-left:5px;"></div>

                            <WSlider
                                :style="`width:${sliderWidth}px;`"
                                :progHeight="barProgHeight"
                                :progColor="barProgColor"
                                :progBackgroundColor="barProgBackgroundColor"
                                :sliderSize="useBarSliderSize"
                                :sliderBackgroundColor="barSliderBackgroundColor"
                                :sliderBackgroundColorHover="barSliderBackgroundColorHover"
                                :valueMin="0"
                                :valueMax="360"
                                :valueStep="1"
                                :valueDecimal="0"
                                :value="shown.h"
                                @input="(v)=>{evSlide(v,'h')}"
                            ></WSlider>

                        </div>
                    </template>
                </WPanelLabelItem>

                <div style="height:10px;"></div>

                <WPanelLabelItem
                    :label="'S'"
                    :labelFontSize="inputLabelFontSize"
                    :labelWidth="useInputLabelWidth"
                    :labelColor="inputLabelColor"
                >
                    <template v-slot:item>
                        <div style="display:flex; align-items:center;">

                            <WText
                                :style="`width:${useInputTextWidth}px;`"
                                :type="'custom'"
                                :funVerify="keepText"
                                :shadow="false"
                                :bottomLineBorderColor="'transparent'"
                                :bottomLineBorderColorHover="'transparent'"
                                :bottomLineBorderColorFocus="'transparent'"
                                :paddingStyle="{v:0,h:5}"
                                :iconShiftOuter="-10"
                                :borderRadius="inputBorderRadius"
                                :borderColor="inputBorderColor"
                                :borderColorHover="inputBorderColorHover"
                                :borderColorFocus="inputBorderColorActive"
                                :backgroundColor="inputBackgroundColor"
                                :backgroundColorHover="inputBackgroundColorHover"
                                :backgroundColorFocus="inputBackgroundColorActive"
                                :textColor="inputTextColor"
                                :textFontSize="inputTextFontSize"
                                :height="inputTextHeight"
                                :value="getInputText('s')"
                                @input="(v)=>{evInput(v,'s')}"
                                @blur="endInput('s')"
                                @enter="endInput('s')"
                            ></WText>

                            <div style="padding-left:5px;"></div>

                            <WSlider
                                :style="`width:${sliderWidth}px;`"
                                :progHeight="barProgHeight"
                                :progColor="barProgColor"
                                :progBackgroundColor="barProgBackgroundColor"
                                :sliderSize="useBarSliderSize"
                                :sliderBackgroundColor="barSliderBackgroundColor"
                                :sliderBackgroundColorHover="barSliderBackgroundColorHover"
                                :valueMin="0"
                                :valueMax="1"
                                :valueStep="0.01"
                                :valueDecimal="2"
                                :value="shown.s"
                                @input="(v)=>{evSlide(v,'s')}"
                            ></WSlider>

                        </div>
                    </template>
                </WPanelLabelItem>

                <div style="height:10px;"></div>

                <WPanelLabelItem
                    :label="'V'"
                    :labelFontSize="inputLabelFontSize"
                    :labelWidth="useInputLabelWidth"
                    :labelColor="inputLabelColor"
                >
                    <template v-slot:item>
                        <div style="display:flex; align-items:center;">

                            <WText
                                :style="`width:${useInputTextWidth}px;`"
                                :type="'custom'"
                                :funVerify="keepText"
                                :shadow="false"
                                :bottomLineBorderColor="'transparent'"
                                :bottomLineBorderColorHover="'transparent'"
                                :bottomLineBorderColorFocus="'transparent'"
                                :paddingStyle="{v:0,h:5}"
                                :iconShiftOuter="-10"
                                :borderRadius="inputBorderRadius"
                                :borderColor="inputBorderColor"
                                :borderColorHover="inputBorderColorHover"
                                :borderColorFocus="inputBorderColorActive"
                                :backgroundColor="inputBackgroundColor"
                                :backgroundColorHover="inputBackgroundColorHover"
                                :backgroundColorFocus="inputBackgroundColorActive"
                                :textColor="inputTextColor"
                                :textFontSize="inputTextFontSize"
                                :height="inputTextHeight"
                                :value="getInputText('v')"
                                @input="(v)=>{evInput(v,'v')}"
                                @blur="endInput('v')"
                                @enter="endInput('v')"
                            ></WText>

                            <div style="padding-left:5px;"></div>

                            <WSlider
                                :style="`width:${sliderWidth}px;`"
                                :progHeight="barProgHeight"
                                :progColor="barProgColor"
                                :progBackgroundColor="barProgBackgroundColor"
                                :sliderSize="useBarSliderSize"
                                :sliderBackgroundColor="barSliderBackgroundColor"
                                :sliderBackgroundColorHover="barSliderBackgroundColorHover"
                                :valueMin="0"
                                :valueMax="1"
                                :valueStep="0.01"
                                :valueDecimal="2"
                                :value="shown.v"
                                @input="(v)=>{evSlide(v,'v')}"
                            ></WSlider>

                        </div>
                    </template>
                </WPanelLabelItem>

                <div style="height:10px;"></div>

                <WPanelLabelItem
                    :label="'A'"
                    :labelFontSize="inputLabelFontSize"
                    :labelWidth="useInputLabelWidth"
                    :labelColor="inputLabelColor"
                >
                    <template v-slot:item>
                        <div style="display:flex; align-items:center;">

                            <WText
                                :style="`width:${useInputTextWidth}px;`"
                                :type="'custom'"
                                :funVerify="keepText"
                                :shadow="false"
                                :bottomLineBorderColor="'transparent'"
                                :bottomLineBorderColorHover="'transparent'"
                                :bottomLineBorderColorFocus="'transparent'"
                                :paddingStyle="{v:0,h:5}"
                                :iconShiftOuter="-10"
                                :borderRadius="inputBorderRadius"
                                :borderColor="inputBorderColor"
                                :borderColorHover="inputBorderColorHover"
                                :borderColorFocus="inputBorderColorActive"
                                :backgroundColor="inputBackgroundColor"
                                :backgroundColorHover="inputBackgroundColorHover"
                                :backgroundColorFocus="inputBackgroundColorActive"
                                :textColor="inputTextColor"
                                :textFontSize="inputTextFontSize"
                                :height="inputTextHeight"
                                :value="getInputText('a')"
                                @input="(v)=>{evInput(v,'a')}"
                                @blur="endInput('a')"
                                @enter="endInput('a')"
                            ></WText>

                            <div style="padding-left:5px;"></div>

                            <WSlider
                                :style="`width:${sliderWidth}px;`"
                                :progHeight="barProgHeight"
                                :progColor="barProgColor"
                                :progBackgroundColor="barProgBackgroundColor"
                                :sliderSize="useBarSliderSize"
                                :sliderBackgroundColor="barSliderBackgroundColor"
                                :sliderBackgroundColorHover="barSliderBackgroundColorHover"
                                :valueMin="0"
                                :valueMax="1"
                                :valueStep="0.01"
                                :valueDecimal="2"
                                :value="shown.a"
                                @input="(v)=>{evSlide(v,'a')}"
                            ></WSlider>

                        </div>
                    </template>
                </WPanelLabelItem>

            </div>

        </div>

    </div>
</template>

<script>
import get from 'lodash-es/get.js'
import cdbl from 'wsemi/src/cdbl.mjs'
import dig from 'wsemi/src/dig.mjs'
import oc from 'wsemi/src/color.mjs'
import convertColor from '../js/convertColor.mjs'
import { isColor, parseValue, toValue, setChannel } from '../js/colorSelectValue.mjs'
import WGroupChipRadio from './WGroupChipRadio.vue'
import WPanelLabelItem from './WPanelLabelItem.vue'
import WText from './WText.vue'
import WSlider from './WSlider.vue'
import numOr from '../js/numOr.mjs'


//SENTS_MAX, 送出紀錄之筆數上限, 超過者捨棄最早者
let SENTS_MAX = 100


//keepText, 輸入中之文字一律保留使用者所打者, 無效時不改色, 離焦後還原為目前值
let keepText = (v) => {
    return { value: v, err: false, errmsg: '' }
}


/**
 * @vue-prop {String} [value='#FFFFFF'] 輸入顏色字串，預設'#FFFFFF'
 * @vue-prop {Number} [size=200] 輸入尺寸數字，代表組件基礎寬度與將自動計算高度，單位px，預設200
 * @vue-prop {String} [borderColor='#ddd'] 輸入邊框顏色字串，預設'#ddd'
 * @vue-prop {String} [borderColorHover='#ccc'] 輸入滑鼠移入時邊框顏色字串，預設'#ccc'
 * @vue-prop {String} [borderColorActive='#777'] 輸入主動模式時邊框顏色字串，預設'#777'
 * @vue-prop {String} [backgroundColor='transparent'] 輸入背景顏色字串，預設'transparent'
 * @vue-prop {Number} [menuBorderRadius=4] 輸入框圓角度數字，單位為px，預設4
 * @vue-prop {String} [menuBackgroundColor='#fff'] 輸入選單背景顏色字串，預設'#fff'
 * @vue-prop {String} [menuBackgroundColorHover='#f9f9f9'] 輸入滑鼠移入時選單背景顏色字串，預設'#f9f9f9'
 * @vue-prop {String} [menuBackgroundColorActive='#f2f2f2'] 輸入主動模式時選單背景顏色字串，預設'#f2f2f2'
 * @vue-prop {String} [menuTextColor='#444'] 輸入選單文字顏色字串，預設'#444'
 * @vue-prop {String} [menuTextColorHover='#222'] 輸入滑鼠移入時選單文字顏色字串，預設'#222'
 * @vue-prop {String} [menuTextColorActive='#000'] 輸入主動模式時選單文字顏色字串，預設'#000'
 * @vue-prop {String} [menuTextFontSize='0.8rem'] 輸入選單文字字型大小字串，預設'0.8rem'
 * @vue-prop {Number} [inputBorderRadius=4] 輸入顏色數字輸入區邊框圓角度數字，單位為px，預設4
 * @vue-prop {String} [inputBorderColor='#ccc'] 輸入顏色數字輸入區邊框顏色字串，預設'#ccc'
 * @vue-prop {String} [inputBorderColorHover='#b5b5b5'] 輸入滑鼠移入時顏色數字輸入區邊框顏色字串，預設'#b5b5b5'
 * @vue-prop {String} [inputBorderColorActive='#aaa'] 輸入主動模式時顏色數字輸入區邊框顏色字串，預設'#aaa'
 * @vue-prop {String} [inputBackgroundColor='#fff'] 輸入顏色數字輸入區背景顏色字串，預設'#fff'
 * @vue-prop {String} [inputBackgroundColorHover='#fafafa'] 輸入滑鼠移入時顏色數字輸入區背景顏色字串，預設'#fafafa'
 * @vue-prop {String} [inputBackgroundColorActive='#f2f2f2'] 輸入主動模式時顏色數字輸入區背景顏色字串，預設'#f2f2f2'
 * @vue-prop {String} [inputTextColor='#000'] 輸入顏色數字輸入區文字顏色字串，預設'#000'
 * @vue-prop {String} [inputTextFontSize='0.8rem'] 輸入顏色數字輸入區文字字型大小字串，預設'0.8rem'
 * @vue-prop {Number} [inputTextWidth=48] 輸入顏色數字輸入區寬度數字，單位為px，預設48
 * @vue-prop {Number} [inputTextHeight=18] 輸入顏色數字輸入區高度數字，單位為px，預設18
 * @vue-prop {Number} [inputLabelWidth=12] 輸入顏色數字輸入區標題寬度數字，單位為px，預設12
 * @vue-prop {String} [inputLabelColor='#666'] 輸入文字顏色字串，預設'#666'
 * @vue-prop {String} [inputLabelFontSize='0.8rem'] 輸入文字字型大小字串，預設'0.8rem'
 * @vue-prop {Number} [barProgHeight=4] 輸入值域條高度數字，單位為px，預設4
 * @vue-prop {String} [barProgColor='#74a4d9'] 輸入值域條顏色字串，預設'#74a4d9'
 * @vue-prop {String} [barProgBackgroundColor='#eee'] 輸入值域條背景顏色字串，預設'#eee'
 * @vue-prop {Number} [barSliderSize=10] 輸入拖曳球尺寸數字，單位為px，預設10
 * @vue-prop {String} [barSliderBackgroundColor='#1565C0'] 輸入拖曳球背景顏色字串，預設'#1565C0'
 * @vue-prop {String} [barSliderBackgroundColorHover='#1976D2'] 輸入滑鼠移入時拖曳球背景顏色字串，預設'#1976D2'
 */
export default {
    components: {
        WGroupChipRadio,
        WPanelLabelItem,
        WText,
        WSlider,
    },
    props: {
        value: {
            type: String,
            default: '#FFFFFF',
        },
        size: {
            type: Number,
            default: 200,
        },
        borderColor: {
            type: String,
            default: '#ddd',
        },
        borderColorHover: {
            type: String,
            default: '#ccc',
        },
        borderColorActive: {
            type: String,
            default: '#777',
        },
        backgroundColor: {
            type: String,
            default: 'transparent',
        },
        menuBorderRadius: {
            type: Number,
            default: 4,
        },
        menuBackgroundColor: {
            type: String,
            default: '#fff',
        },
        menuBackgroundColorHover: {
            type: String,
            default: '#f9f9f9',
        },
        menuBackgroundColorActive: {
            type: String,
            default: '#f2f2f2',
        },
        menuTextColor: {
            type: String,
            default: '#444',
        },
        menuTextColorHover: {
            type: String,
            default: '#222',
        },
        menuTextColorActive: {
            type: String,
            default: '#000',
        },
        menuTextFontSize: {
            type: String,
            default: '0.8rem',
        },
        inputBorderRadius: {
            type: Number,
            default: 4,
        },
        inputBorderColor: {
            type: String,
            default: '#ccc',
        },
        inputBorderColorHover: {
            type: String,
            default: '#b5b5b5',
        },
        inputBorderColorActive: {
            type: String,
            default: '#aaa',
        },
        inputBackgroundColor: {
            type: String,
            default: '#fff',
        },
        inputBackgroundColorHover: {
            type: String,
            default: '#fafafa',
        },
        inputBackgroundColorActive: {
            type: String,
            default: '#f2f2f2',
        },
        inputTextColor: {
            type: String,
            default: '#000',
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
            default: '#666',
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
            default: '#74a4d9',
        },
        barProgBackgroundColor: {
            type: String,
            default: '#eee',
        },
        barSliderSize: {
            type: Number,
            default: 10,
        },
        barSliderBackgroundColor: {
            type: String,
            default: '#1565C0',
        },
        barSliderBackgroundColorHover: {
            type: String,
            default: '#1976D2',
        },
    },
    data: function() {
        let value = convertColor(this.value)
        return {
            keepText,

            methods: [
                {
                    text: 'RGBA',
                    // icon: null,
                },
                {
                    text: 'HSVA',
                    // icon: null,
                },
            ],
            methodSelect: {
                text: 'RGBA',
                // icon: null,
            },

            valueTrans: null,

            state: parseValue(isColor(value) ? value : '#FFFFFF'), //顏色之狀態, 見colorSelectValue

            editing: null, //輸入中之輸入框{ key, text }, key為通道, 離焦或按Enter時結束

        }
    },
    watch: {

        valueTrans: function() {
            let vo = this
            vo.syncState()
        },

    },
    computed: {

        useInputTextWidth: function() {
            return numOr(this.inputTextWidth, 48)
        },

        useInputLabelWidth: function() {
            return numOr(this.inputLabelWidth, 12)
        },

        useBarSliderSize: function() {
            return numOr(this.barSliderSize, 10)
        },

        changeValue: function() {
            let vo = this

            vo.valueTrans = convertColor(vo.value)

            return ''
        },

        //shown, 各通道之顯示值; r、g、b、h為整數, s、v、a至多3位小數
        shown: function() {
            let vo = this
            let { h, s, v } = vo.state
            return {
                ...oc.toRgba(vo.state),
                h: cdbl(dig(h, 0)),
                s: cdbl(dig(s, 3)),
                v: cdbl(dig(v, 3)),
            }
        },

        sliderWidth: function() {
            let vo = this
            let w = numOr(vo.size, 200) - vo.useInputTextWidth - vo.useInputLabelWidth - 13
            w = Math.max(w, 0)
            return w
        },

        useBorderColor: function() {
            let vo = this
            return convertColor(vo.borderColor)
        },

        useBackgroundColor: function() {
            let vo = this
            return convertColor(vo.backgroundColor)
        },

    },
    methods: {

        getInputText: function(key) {
            let vo = this
            return vo.editing !== null && vo.editing.key === key ? vo.editing.text : vo.shown[key]
        },

        //syncState, 使狀態為value之顏色; value無效時沿用目前狀態
        syncState: function() {
            let vo = this

            //check
            if (!isColor(vo.valueTrans)) {
                return
            }

            //___statesSent___, 已送出而尚未被採用者, 依送出先後: state為送出時之狀態; state0為送出前之狀態, 只於該次$nextTick之前有值; 刻意不宣告於data使其為非響應式
            let sents = vo.___statesSent___ || []
            let c = toValue(parseValue(vo.valueTrans))
            let isSame = (st) => !!st && toValue(st) === c
            let ind = sents.findIndex((v) => isSame(v.state))
            let sent = sents[ind] //被採用者, 無則為undefined
            let sentNo = sents.find((v) => isSame(v.state0)) //未被採用者, 為同一輪內第一個由該顏色改出者
            if (sent) {
                vo.___statesSent___ = sents.slice(ind + 1) //其前者已被取代, 其後者仍可能稍後才被採用
            }
            else if (!sentNo && !isSame(vo.state)) {
                vo.___statesSent___ = [] //由外部改變, 先前送出者皆作廢, 其後改為與之同色者不還原當時之色相與飽和度
            }

            //check, 與目前狀態為同一顏色時不變, 避免反算改寫其他通道之值
            if (isSame(vo.state)) {
                return
            }

            //父層採用者(同步或稍後)用送出時之狀態, 未採用者(含以同一顏色之另一種寫法寫回)還原送出前之狀態, 皆不反算
            //其餘為父層改給另一顏色或由外部改變, 由value反算, 灰階之色相、黑色之色相與飽和度沿用目前狀態
            vo.state = get(sent, 'state') || get(sentNo, 'state0') || parseValue(vo.valueTrans, vo.state)

        },

        //changeChannel, 改變通道值之唯一寫法; 超界者夾到範圍, 無效者不改, 顏色字串不變時不發input; digitsAlpha為透明度之小數位數
        changeChannel: function(value, key, digitsAlpha) {
            let vo = this
            let sents = vo.___statesSent___ || []
            let state0 = vo.state
            vo.state = setChannel(state0, key, value, digitsAlpha)
            let c = toValue(vo.state)

            //check, 只改到灰階或黑色之色相、飽和度而未送出者: 先前送出而尚未被採用者若同為顏色不變, 一併改變, 使其稍後被採用時不失去剛輸入之值
            if (c === toValue(state0)) {
                sents.forEach((v) => {
                    let state = setChannel(v.state, key, value, digitsAlpha)
                    if (toValue(state) === toValue(v.state)) {
                        v.state = state
                    }
                })
                return
            }

            //sent, 加入送出紀錄; 父層恆不採用者會持續累積, 故只留最近者
            let sent = { state: vo.state, state0 }
            vo.___statesSent___ = [...sents, sent].slice(-SENTS_MAX)

            vo.$emit('input', c)

            //父層同步採用者此時value已為新值; 否則視為未採用, 回到送出前之狀態, 父層稍後才採用者於其改變value時更新
            vo.$nextTick(() => {
                vo.syncState()
                sent.state0 = null
            })

        },

        evInput: function(text, key) {
            let vo = this
            vo.editing = { key, text }
            vo.changeChannel(text, key, 3) //打字者保留顏色字串所能載之3位
        },

        evSlide: function(value, key) {
            let vo = this
            vo.editing = null
            vo.changeChannel(value, key, 2) //同滑桿之步距
        },

        //endInput, 結束輸入, 顯示改為目前值
        endInput: function(key) {
            let vo = this
            if (vo.editing !== null && vo.editing.key === key) {
                vo.editing = null
            }
        },

    },
}
</script>

<style scoped>
</style>
