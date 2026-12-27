# w-component-vue
A simple component for vue(vue2).

![language](https://img.shields.io/badge/language-JavaScript-orange.svg) 
[![language](https://img.shields.io/badge/vue-2.x-brightgreen.svg)](https://github.com/vuejs/vue) 
[![npm version](http://img.shields.io/npm/v/w-component-vue.svg?style=flat)](https://npmjs.org/package/w-component-vue) 
[![license](https://img.shields.io/npm/l/w-component-vue.svg?style=flat)](https://npmjs.org/package/w-component-vue) 
[![npm download](https://img.shields.io/npm/dt/w-component-vue.svg)](https://npmjs.org/package/w-component-vue) 
[![npm download](https://img.shields.io/npm/dm/w-component-vue.svg)](https://npmjs.org/package/w-component-vue)
[![jsdelivr download](https://img.shields.io/jsdelivr/npm/hm/w-component-vue.svg)](https://www.jsdelivr.com/package/npm/w-component-vue)

## 定位

Vue2通用UI元件庫:按鈕、輸入、彈窗、清單、樹與版面等

## 何時用 / 不適用

- 適用:Vue2 專案要一致外觀的表單與操作元件:按鈕、開關、滑桿、核選與單選群組、文字與整數輸入、下拉與建議輸入、日期時間(區間)、顏色挑選、拖放檔案
- 適用:要彈出層與回饋:`WDialog`、`WConfirm`、`WDrawer`、`WPopup`、`WTooltip`、`$alert`、徽章、進度條
- 適用:要清單、樹與版面:`WTree`、`WExplorer`、清單與虛擬清單(`WDynamicList`)、拖曳排序、分隔面板、捲動面板、圖片瀏覽、`WJsonView`
- 不適用:圖表請用 w-highcharts-vue、w-echarts-vue 或 w-plot-vue;地圖請用 w-leaflet-vue 或 w-maplibregl-vue
- 不適用:資料表格請用 w-aggrid-vue 或 w-table-vue;流程圖用 w-flow-vue;富文本用 w-quill-vue 或 w-ckeditor-vue

## API 一覽

<!-- wpt:api:start files=components/WComponentVue.vue -->

| 名稱 | 參數 | 說明 |
| --- | --- | --- |
| Teleport | [to] |  |
| WBadge | [text], [badgeAlign], [textFontSize], [textColor], [backgroundColor], [borderRadius], [borderColor], [borderWidth] |  |
| WButtonChip | [text], [tooltip], [icon], [iconColor], [iconColorHover], [iconColorActive], [iconSize], [prog], [progColor], [progBackgroundColor], [textColor], [textColorHover], [textColorActive], [textFontSize], [borderUsed], [borderWidth], [borderRadius], [borderRadiusStyle], [borderColor], [borderColorHover], [borderColorActive], [backgroundColor], [backgroundColorHover], [backgroundColorActive], [tooltipBorderRadius], [tooltipPaddingStyle], [tooltipTextFontSize], [tooltipTextColor], [tooltipBackgroundColor], [shadow], [shadowStyle], [shadowActive], [shadowActiveStyle], [rippleColor], [displayType], [paddingStyle], [shiftLeft], [shiftRight], [active], [close], [cursorPointer], [promiseUnlock], [loading], [loadingColor], [role], [editable], [disabledColor] |  |
| WButtonCircle | [tooltip], [icon], [iconSize], [iconColor], [iconColorHover], [iconColorFocus], [iconColorActive], [borderRadius], [borderRadiusStyle], [borderWidth], [borderColor], [borderColorHover], [borderColorFocus], [borderColorActive], [backgroundColor], [backgroundColorHover], [backgroundColorFocus], [backgroundColorActive], [tooltipBorderRadius], [tooltipPaddingStyle], [tooltipTextFontSize], [tooltipTextColor], [tooltipBackgroundColor], [rippleColor], [paddingStyle], [shadow], [shadowStyle], [active], [cursorPointer], [loading], [loadingColor], [promiseUnlock], [role], [editable], [disabledColor] |  |
| WCheckbox | [value], [text], [textColor], [textColorHover], [textFontSize], [iconSize], [checkedIcon], [checkedIconColor], [checkedIconColorHover], [checkedIconColorDisabled], [uncheckedIcon], [uncheckedIconColor], [uncheckedIconColorHover], [uncheckedIconColorDisabled], [verticalAlign], [editable] |  |
| WColorPickAlpha | [value], [color], [width], [height], [cursorSize] |  |
| WColorPickHexagon | [value], [size] |  |
| WColorPickHexagonGray | [value], [size], [space] |  |
| WColorPickHsv | [value], [color], [colorLeftTop], [colorBottom], [width], [height], [cursorSize] |  |
| WColorPickHue | [value], [width], [height], [cursorSize] |  |
| WColorPickStripe | [value], [colorLeft], [colorRight], [colorNum], [width], [height] |  |
| WColorSelect | [value], [type], [theme], [panelMode], [size], [space], [colorBlockSize], [colorBlockBorderWidth], [colorBlockBorderColor], [showColorText], [colorTextColor], [colorTextFontSize], [panelBackgroundColor], [panelBorderColor], [panelBorderRadius], [toolBackgroundColor], [menuIconLump], [menuIconHsva], [menuIconEyeDropper], [menuIconColor], [menuIconColorHover], [menuIconColorActive], [menuIconSize], [menuIconHsvaTooltip], [menuIconLumpTooltip], [menuIconEyeDropperTooltip], [hueTooltip], [alphaTooltip], [colorBlockOriTooltip], [colorBlockNewTooltip], [borderColor], [borderColorHover], [borderColorActive], [menuBorderRadius], [menuTextColor], [menuTextColorHover], [menuTextColorActive], [menuTextFontSize], [menuBackgroundColor], [menuBackgroundColorHover], [menuBackgroundColorActive], [inputBorderRadius], [inputBorderColor], [inputBorderColorHover], [inputBorderColorActive], [inputBackgroundColor], [inputBackgroundColorHover], [inputBackgroundColorActive], [inputTextColor], [inputTextFontSize], [inputTextWidth], [inputTextHeight], [inputLabelWidth], [inputLabelColor], [inputLabelFontSize], [barProgHeight], [barProgColor], [barProgBackgroundColor], [barSliderSize], [barSliderBackgroundColor], [barSliderBackgroundColorHover], [popupPlacementDist], [btnText], [btnRippleColor], [btnPaddingStyle], [btnTextColor], [btnTextColorHover], [btnTextColorActive], [btnTextFontSize], [btnBorderRadius], [btnBorderColor], [btnBorderColorHover], [btnBorderColorActive], [btnBackgroundColor], [btnBackgroundColorHover], [btnBackgroundColorActive], [btnShadow], [outlineColorFocus], [labelContent], [cmpZIndex], [editable] |  |
| WColorSelectFlatCore | value, valueOri, [type], colors, texts, [size], [space], [colorBlockSize], [colorBlockBorderWidth], [menuIconLump], [menuIconHsva], [menuIconEyeDropper], [menuIconSize], [menuBorderRadius], [menuTextFontSize], [inputBorderRadius], [inputTextFontSize], [inputLabelFontSize], [btnText], [btnPaddingStyle], [btnTextFontSize], [btnBorderRadius], [btnShadow], [hasEyeDropper], [loadingEyeDropper], [outlineColorFocus], [scrollable] | WColorSelect之panelMode為'flat'時之彈窗內容(內部元件, 由WColorSelect使用) 事件:input、update:type、eye-dropper、confirm |
| WColorSelectInput | [value], [size], [borderColor], [borderColorHover], [borderColorActive], [backgroundColor], [menuBorderRadius], [menuBackgroundColor], [menuBackgroundColorHover], [menuBackgroundColorActive], [menuTextColor], [menuTextColorHover], [menuTextColorActive], [menuTextFontSize], [inputBorderRadius], [inputBorderColor], [inputBorderColorHover], [inputBorderColorActive], [inputBackgroundColor], [inputBackgroundColorHover], [inputBackgroundColorActive], [inputTextColor], [inputTextFontSize], [inputTextWidth], [inputTextHeight], [inputLabelWidth], [inputLabelColor], [inputLabelFontSize], [barProgHeight], [barProgColor], [barProgBackgroundColor], [barSliderSize], [barSliderBackgroundColor], [barSliderBackgroundColorHover] |  |
| WColorSelectPanel | [value], [type], [size], [space], [backgroundColor] |  |
| WColorSelectPanelBlock | [value], [size], [spaceGray], [spaceAlpha] |  |
| WColorSelectPanelHsva | [value], [size], [space] |  |
| WConfirm | [show], [title], [titleColor], [content], [contentColor], [contentIcon], [contentIconColor], [contentIconSize], [hasNoBtn], [noBtnText], [noBtnTextColor], [noBtnTextColorHover], [noBtnBackgroundColor], [noBtnBackgroundColorHover], [yesBtnText], [yesBtnTextColor], [yesBtnTextColorHover], [yesBtnBackgroundColor], [yesBtnBackgroundColorHover], [headerBackgroundColor], [contentBackgroundColor], [footerBackgroundColor], [minWidth], [maxWidth] |  |
| WDialog | [show], [isModal], [dialogZIndex], [fullscreen], [minWidth], [maxWidth], [ratioHeightMax], [autoFullscreenWhenNarrow], [overlayColor], [panelBorderRadius], [panelShadow], [panelShadowStyle], [icon], [title], [titleColor], [titleFontSize], [headerHeight], [headerIconColor], [headerBackgroundColor], [headerShadow], [headerShadowStyle], [headerBtns], [hasSaveBtn], [saveBtnTooltip], [hasCloseBtn], [closeBtnTooltip], [closeWithInterceptor], [contentTextColor], [contentBackgroundColor] | 根節點提供可偵測之state屬性(語彙同WDrawer), 供使用端與e2e判斷過場是否結束: |
| WDrawer | [value], [mode], [drawerWidth], [drawerWidthMin], [drawerWidthMax], [afloat], [afloatByFix], [overlayOpacity], [overlayColor], [drawerZIndex], [dragDrawerWidth], [drawerBarColor], [drawerBarSize], [drawerBarBorderColor], [drawerBarBorderSize], [autoSwitchToHide], [autoSwitchToShow], [autoSwitchToFloat], [autoSwitchToFix], [switchWidth] |  |
| WDropfiles | [backgroundColor], [backgroundColorDropIn], [backgroundColorHover], [timeTransition], [borderRadius], [borderWidth], [borderColor], [borderColorDropIn], [borderColorHover] |  |
| WDynamicList | [rows], [filterKeywords], [viewHeightMax], [itemMinHeight], [itemsPreload], [loadingText], [noResultsText], [searchingText], [statePaddingStyle], [show] |  |
| WExplorer | [items], [bindRoot], [funSortTree], [showTree], [defaultShowTreeFirst], [treeWidth], [treeWidthMin], [treeWidthMax], [treeAfloat], [treeDefItemHeight], [treeDefaultDisplayLevel], [treePaddingStyle], [treeIndent], [treeItemTextFontSize], [treeItemTextColor], [treeItemTextColorHover], [treeItemTextColorActive], [treeFolderIcon], [treeFolderIconSize], [treeFolderIconColor], [treeFolderIconColorHover], [treeFolderIconColorActive], [treeItemBackgroundColor], [treeItemBackgroundColorHover], [treeItemBackgroundColorActive], [treeItemRippleColor], [treeBackgroundColor], [treeDrawerBarSize], [treeDrawerBarColor], [treeToggleIconSize], [treeToggleIconColor], [treeToggleIconDisabledColor], [treeToggleIconBackgroundColor], [treeToggleIconBackgroundColorHover], [lineBetweenPathAndListWidth], [lineBetweenPathAndListColor], [listDefItemHeight], [listPaddingStyle], [listItemTextFontSize], [listItemTextColor], [listItemTextColorHover], [listItemTextColorActive], [listFolderIcon], [listFileIcon], [listItemIconSize], [listItemIconColor], [listItemIconColorHover], [listItemIconColorActive], [listItemBackgroundColor], [listItemBackgroundColorHover], [listItemBackgroundColorActive], [listItemRippleColor], [listBackgroundColor], [btnDisplayTreeIconShow], [btnDisplayTreeIconHide], [btnDisplayTreeIconSize], [btnDisplayTreeIconColor], [btnDisplayTreeIconColorHover], [btnDisplayTreeIconColorFocus], [btnDisplayTreeBackgroundColor], [btnDisplayTreeBackgroundColorHover], [btnDisplayTreeBackgroundColorFocus], [pathBtnTextColor], [pathBtnTextColorHover], [pathBtnTextFontSize], [pathBtnBackgroundColor], [pathBtnBackgroundColorHover], [pathSepIcon], [pathSepIconColor], [pathSepIconSize], [pathBackgroundColor], [noSelectedText], [draggable], [dgTextDisabled], [dgTextDisabledColor], [dgTextDisabledPaddingLeft], [dgTextDisabledFontSize], [dgTextDisabledBackgroundColor], [dgInsertLineColor], [dgInsertBackgroundColor], [dgBelongBackgroundColor], [dgPreviewOpacity], [dgPreviewDisabledOpacity], [dgPreviewBorderWidth], [dgPreviewBorderColor], [dgPreviewBackground], [operatable], [operateItemTextForRename], [operateItemTextForInsertChild], [operateItemTextForDelete], [operateItemIconForRename], [operateItemIconForInsertChild], [operateItemIconForDelete], [operateItemPaddingStyle], [operatePanelWidth], [operatePanelHeight], [operateBtnTooltip], [operateBtnBackgroundColor], [operateBtnBackgroundColorHover], [operateBtnBackgroundColorFocus], [operateItemBackgroundColor], [operateItemBackgroundColorHover], [operateItemHeight], [operateItemTextColor], [operateItemTextColorHover], [operateItemIconSize], [operateItemIconColor], [operateItemIconColorHover], [editorRenameContentBackgroundColor], [editorRenameFooterBackgroundColor], [editorRenameInputTextColor], [editorRenameInputTextBottomLineBorderColor], [editorRenameInputTextBottomLineBorderColorHover], [editorRenameInputTextBottomLineBorderColorFocus], [editorRenameCancelBtnText], [editorRenameCancelBtnTextColor], [editorRenameCancelBtnTextColorHover], [editorRenameCancelBtnIcon], [editorRenameCancelBtnIconSize], [editorRenameCancelBtnIconColor], [editorRenameCancelBtnIconColorHover], [editorRenameCancelBtnIconRippleColor], [editorRenameCancelBtnBackgroundColor], [editorRenameCancelBtnBackgroundColorHover], [editorRenameSaveBtnText], [editorRenameSaveBtnTextColor], [editorRenameSaveBtnTextColorHover], [editorRenameSaveBtnIcon], [editorRenameSaveBtnIconSize], [editorRenameSaveBtnIconColor], [editorRenameSaveBtnIconColorHover], [editorRenameSaveBtnIconRippleColor], [editorRenameSaveBtnBackgroundColor], [editorRenameSaveBtnBackgroundColorHover], [labelPanelForOperate], [labelDialogForEditor] | 事件:error |
| WGroupBaggage | [items], [keyTag], [keyText], [connLineZoneWidth], [connLineWidth], [connLineColor], [tagDistBetweenTopAndBaseline], [tagTextFontSize], [tagTextColor], [tagTextColorHover], [tagBorderRadius], [tagBorderWidth], [tagBorderColor], [tagBorderColorHover], [tagBackgroundColor], [tagBackgroundColorHover], [tagPaddingStyle], [tagClickable], [contentShiftTopFromBaseline], [contentTextFontSize], [contentTextColor], [contentTextColorHover], [contentBorderRadius], [contentBorderWidth], [contentBorderColor], [contentBorderColorHover], [contentBackgroundColor], [contentBackgroundColorHover], [contentPaddingStyle], [contentClickable] |  |
| WGroupBaggageItem |  | 無公開 API 說明 |
| WGroupChipCheck | [multiCheck], [items], [value], [keyText], [keyIcon], [keyTooltip], [iconColor], [iconColorHover], [iconColorActive], [iconSize], [textColor], [textColorHover], [textColorActive], [textFontSize], [borderWidth], [borderRadius], [borderRadiusStyle], [borderColor], [borderColorHover], [borderColorActive], [backgroundColor], [backgroundColorHover], [backgroundColorActive], [tooltipBorderRadius], [tooltipPaddingStyle], [tooltipTextFontSize], [tooltipTextColor], [tooltipBackgroundColor], [marginStyle], [shadow], [shadowStyle], [shadowActive], [shadowActiveStyle], [paddingStyle], [shiftLeft], [shiftRight], [group], [groupBorderRadiusStyle], [groupShift], [loading], [loadingColor], [editable], [scrollable], [scrollAlign] |  |
| WGroupChipRadio | [items], [value], [keyText], [keyIcon], [keyTooltip], [iconColor], [iconColorHover], [iconColorActive], [iconSize], [textColor], [textColorHover], [textColorActive], [textFontSize], [borderWidth], [borderRadius], [borderRadiusStyle], [borderColor], [borderColorHover], [borderColorActive], [backgroundColor], [backgroundColorHover], [backgroundColorActive], [tooltipBorderRadius], [tooltipPaddingStyle], [tooltipTextFontSize], [tooltipTextColor], [tooltipBackgroundColor], [marginStyle], [shadow], [shadowStyle], [shadowActive], [shadowActiveStyle], [paddingStyle], [shiftLeft], [shiftRight], [group], [groupBorderRadiusStyle], [groupShift], [loading], [loadingColor], [editable], [scrollable], [scrollAlign] |  |
| WGroupChipScrollCore | [shadows], [align], [actives] | WGroupChipCheck啟用scrollable時之不換列橫向捲動容器(內部元件, 由WGroupChipCheck使用) |
| WGroupDragdrop | [value], [itemStyleInline], [keyBinder], [draggable] | 根節點提供可偵測之state屬性(idle、moving), 供使用端與e2e判斷項目增刪與換序之移動過場是否結束: |
| WGroupIconCheck | [multiCheck], [items], [value], [keyIcon], [keyTooltip], [dir], [iconColor], [iconColorHover], [iconColorFocus], [iconColorActive], [iconSize], [borderWidth], [borderRadius], [borderColor], [borderColorHover], [borderColorFocus], [borderColorActive], [backgroundColor], [backgroundColorHover], [backgroundColorFocus], [backgroundColorActive], [seplineWidth], [seplineColor], [tooltipBorderRadius], [tooltipPaddingStyle], [tooltipTextFontSize], [tooltipTextColor], [tooltipBackgroundColor], [rippleColor], [paddingStyle], [shadow], [shadowStyle], [editable] |  |
| WGroupIconRadio | [items], [value], [keyIcon], [keyTooltip], [dir], [iconColor], [iconColorHover], [iconColorFocus], [iconColorActive], [iconSize], [borderWidth], [borderRadius], [borderColor], [borderColorHover], [borderColorFocus], [borderColorActive], [backgroundColor], [backgroundColorHover], [backgroundColorFocus], [backgroundColorActive], [seplineWidth], [seplineColor], [tooltipBorderRadius], [tooltipPaddingStyle], [tooltipTextFontSize], [tooltipTextColor], [tooltipBackgroundColor], [rippleColor], [paddingStyle], [shadow], [shadowStyle], [editable] |  |
| WGroupTags | [value], [enableActive], [valueActive], [keyText], [keyIcon], [keyTooltip], [enableColorsFromItem], [icon], [iconColor], [iconColorHover], [iconColorActive], [iconSize], [progColor], [progBackgroundColor], [textColor], [textColorHover], [textColorActive], [textFontSize], [borderRadius], [borderColor], [borderColorHover], [borderColorActive], [backgroundColor], [backgroundColorHover], [backgroundColorActive], [marginStyle], [shadow], [shadowStyle], [shadowActive], [shadowActiveStyle], [paddingStyle], [shiftLeft], [shiftRight], [suggests], [keySuggestText], [placeholder], [noResultsText], [addMode], [inputTextWidth], [inputKeyText], [inputTextFontSize], [inputTextColor], [inputTextBackgroundColor], [inputTextBackgroundColorHover], [inputTextBackgroundColorFocus], [inputTextBorderColor], [inputTextBorderColorHover], [inputTextBorderColorFocus], [inputTextButtonIcon], [inputTextButtonColor], [inputTextButtonColorHover], [inputTextButtonColorFocus], [inputTextButtonTooltip], [inputExpansionIconColor], [suggectItemTextColor], [suggectItemTextColorHover], [suggectItemFontSize], [suggectItemBackgroundColor], [suggectItemBackgroundColorHover], [addButtonText], [addButtonTextColor], [addButtonTextColorHover], [addButtonIcon], [addButtonIconColor], [addButtonIconColorHover], [addButtonBackgroundColor], [addButtonBackgroundColorHover], [addButtonTooltip], [addWhenInputByOutside], [closeWithInterceptor], [draggable], [labelContentForInputText], [editable], [editableClose], [editableInput], [enableCloseEventOnly], [enableNodata], [nodata] | 根節點提供可偵測之state屬性(idle、moving), 供使用端與e2e判斷標籤增刪與換序之移動過場是否結束: |
| WIcon | [color], [colorHover], [sizeOriginal], [size], [icon], [timeTransition] |  |
| WIconLoading | [name], [size], [color] |  |
| WImageCascading | [images], [imageWidth], [imageWidthSoft], [colNum], [space], [imageStyle], [arrangeWhenFinish], [numParallel], [opt] |  |
| WImageLazy | [width], [height], [ratio], [url], [delay], [numRetryMax] |  |
| WImageViewer | [images], [imageStyle], [opt], [multiple] |  |
| WInputCheckbox | [multiCheck], [items], [value], [keyText], [arrange], [inputSize], [inputShiftTop], [textColor], [textColorHover], [textColorActive], [textColorDisabled], [textFontSize], [paddingStyle], [verticalAlign], [editable] |  |
| WInputRadio | [items], [value], [keyText], [arrange], [inputSize], [inputShiftTop], [textColor], [textColorHover], [textColorActive], [textColorDisabled], [textFontSize], [paddingStyle], [verticalAlign], [editable] |  |
| WJsonView | [data], [viewHeightMax], [defaultDisplayLevel], [indent], [iconSize], [iconToggleColor], [iconToggleBackgroundColor], [iconToggleBackgroundColorHover], [filterKeywords], [funFilter], [loadingText], [noResultsText], [searchingText], [defItemHeight], [itemsPreload], [keyColor], [keyNumbersColor], [numColor], [strColor], [bolColor], [funColor], [defaultColor], [rippleColor], [show] |  |
| WLevelGrade | [levels], [value], [keyColor], [keyLow], [keyUp], [keyDelimiter], [keyText], [spaceForGrade], [spaceForText], [tickDig], [gradeSize], [gradeTextFontSize], [gradeTextColor], [arrowColor], [arrowSize] |  |
| WListCheck | [multiCheck], [items], [value], [keyText], [keyIcon], [keyPickForObjItem], [paddingStyle], [spaceBetweenCheckboxAndContent], [itemTextFontSize], [itemBackgroundColor], [itemBackgroundColorHover], [itemBackgroundColorActive], [itemBackgroundColorDisabled], [itemTextColor], [itemTextColorHover], [itemTextColorActive], [itemTextColorDisabled], [itemIconSize], [itemIconColor], [itemIconColorHover], [itemIconColorActive], [itemIconColorDisabled], [itemRippleColor], [itemDisabledColor], [itemCursorPointer], [itemCheckIconIconSize], [itemCheckIconCheckedIcon], [itemCheckIconCheckedIconColor], [itemCheckIconCheckedIconColorHover], [itemCheckIconCheckedIconColorActive], [itemCheckIconCheckedIconColorDisabled], [itemCheckIconUncheckedIcon], [itemCheckIconUncheckedIconColor], [itemCheckIconUncheckedIconColorHover], [itemCheckIconUncheckedIconColorActive], [itemCheckIconUncheckedIconColorDisabled], [enableQuery], [query], [queryKeysPickForObjItem], [queryPaddingStyle], [queryBorderRadius], [queryShadow], [queryTextFontSize], [queryTextColor], [queryTextAlign], [queryIcon], [queryIconSize], [queryIconColor], [queryIconColorHover], [queryIconColorFocus], [queryIconTooltip], [queryIconShiftOuter], [queryIconShiftInner], [queryBackgroundColor], [queryBackgroundColorHover], [queryBackgroundColorFocus], [queryBorderColor], [queryBorderColorHover], [queryBorderColorFocus], [queryBottomLineBorderColor], [queryBottomLineBorderColorHover], [queryBottomLineBorderColorFocus], [queryBottomLineBorderWidth], [queryBottomLineBorderWidthHover], [queryBottomLineBorderWidthFocus], [queryPlaceholder], [queryHeight], [queryFocused], [queryPanelPaddingStyle], [querySepLineColor], [querySepLineWidth] |  |
| WListExpand | [items], [activeMode], [itemActive], [itemTextFontSize], [keyText], [keyIcon], [keyDsp], [paddingStyle], [itemBackgroundColor], [itemBackgroundColorHover], [itemBackgroundColorActive], [itemTextColor], [itemTextColorHover], [itemTextColorActive], [itemIconSize], [itemIconColor], [itemIconColorHover], [itemIconColorActive], [itemExpansionIcon], [itemExpansionIconSize], [itemExpansionIconColor], [itemRippleColor] |  |
| WListExpandItem | [text], [textFontSize], [active], [paddingStyle], [backgroundColor], [backgroundColorHover], [backgroundColorActive], [textColor], [textColorHover], [textColorActive], [icon], [iconSize], [iconColor], [iconColorHover], [iconColorActive], [expansionIcon], [expansionIconSize], [expansionIconColor], [expansionIconColorHover], [expansionIconColorActive], [rippleColor] | 根節點提供可偵測之state屬性(collapsed、expanding、expanded、collapsing), 供使用端與e2e判斷展開收合過場是否結束: |
| WListHorizontal | [items], [enableActive], [itemActive], [itemTextFontSize], [keyText], [keyIcon], [space], [paddingStyle], [itemBorderRadius], [itemBackgroundColor], [itemBackgroundColorHover], [itemBackgroundColorActive], [itemBackgroundColorDisabled], [itemTextColor], [itemTextColorHover], [itemTextColorActive], [itemTextColorDisabled], [itemIconSize], [itemIconColor], [itemIconColorHover], [itemIconColorActive], [itemIconColorDisabled], [itemRippleColor], [borderBottom], [borderBottomSize], [borderBottomColor], [itemDisabledColor], [itemCursorPointer] |  |
| WListItem | [text], [textFontSize], [active], [paddingStyle], [borderRadius], [backgroundColor], [backgroundColorHover], [backgroundColorActive], [backgroundColorDisabled], [textColor], [textColorHover], [textColorActive], [textColorDisabled], [icon], [iconSize], [iconColor], [iconColorHover], [iconColorActive], [iconColorDisabled], [rippleColor], [cursorPointer], [editable], [disabledColor] |  |
| WListRadio | [items], [value], [keyText], [keyIcon], [keyPickForObjItem], [paddingStyle], [spaceBetweenCheckboxAndContent], [itemTextFontSize], [itemBackgroundColor], [itemBackgroundColorHover], [itemBackgroundColorActive], [itemBackgroundColorDisabled], [itemTextColor], [itemTextColorHover], [itemTextColorActive], [itemTextColorDisabled], [itemIconSize], [itemIconColor], [itemIconColorHover], [itemIconColorActive], [itemIconColorDisabled], [itemRippleColor], [itemDisabledColor], [itemCursorPointer], [itemCheckIconIconSize], [itemCheckIconCheckedIcon], [itemCheckIconCheckedIconColor], [itemCheckIconCheckedIconColorHover], [itemCheckIconCheckedIconColorActive], [itemCheckIconCheckedIconColorDisabled], [itemCheckIconUncheckedIcon], [itemCheckIconUncheckedIconColor], [itemCheckIconUncheckedIconColorHover], [itemCheckIconUncheckedIconColorActive], [itemCheckIconUncheckedIconColorDisabled], [enableQuery], [query], [queryKeysPickForObjItem], [queryPaddingStyle], [queryBorderRadius], [queryShadow], [queryTextFontSize], [queryTextColor], [queryTextAlign], [queryIcon], [queryIconSize], [queryIconColor], [queryIconColorHover], [queryIconColorFocus], [queryIconTooltip], [queryIconShiftOuter], [queryIconShiftInner], [queryBackgroundColor], [queryBackgroundColorHover], [queryBackgroundColorFocus], [queryBorderColor], [queryBorderColorHover], [queryBorderColorFocus], [queryBottomLineBorderColor], [queryBottomLineBorderColorHover], [queryBottomLineBorderColorFocus], [queryBottomLineBorderWidth], [queryBottomLineBorderWidthHover], [queryBottomLineBorderWidthFocus], [queryPlaceholder], [queryHeight], [queryFocused], [queryPanelPaddingStyle], [querySepLineColor], [querySepLineWidth] |  |
| WListVertical | [items], [enableActive], [query], [itemActive], [keyText], [keyIcon], [paddingStyle], [itemBackgroundColor], [itemBackgroundColorHover], [itemBackgroundColorActive], [itemBackgroundColorDisabled], [itemTextFontSize], [itemTextColor], [itemTextColorHover], [itemTextColorActive], [itemTextColorDisabled], [itemIconSize], [itemIconColor], [itemIconColorHover], [itemIconColorActive], [itemIconColorDisabled], [itemRippleColor], [itemDisabledColor], [itemCursorPointer], [funFilter] |  |
| WPanelAvatar | [avatarOuterPadding], [avatarInnerPadding], [avatarIcon], [avatarIconSize], [avatarIconColor], [avatarBorderWidth], [avatarBorderColor], [avatarBackgroundColor], [avatarBorderRadius], [avatarShadow], [shiftVFromAvaterCenter], [spaceHBetweenAvatarAndHeader], [spaceVBetweenHeaderAndContent], [headerVerticalAlign], [headerPadding], [headerText], [headerTextColor], [headerTextSize], [subHeaderText], [subHeaderTextColor], [subHeaderTextSize], [sepLineWidth], [sepLineColor], [contentBorderRadius], [contentBackgroundColor], [contentShadow] |  |
| WPanelBulge | [headerBorderRadius], [paddingStyle], [headerText], [headerTextColor], [headerBackgroundColor], [headerShadow], [contentBorderRadius], [contentPadding], [contentBackgroundColor], [contentShadow] |  |
| WPanelDivideHorizontal | [ratio], [ratioMin], [ratioMax], [leftWidthMin], [leftWidthMax], [rightWidthMin], [rightWidthMax], [barColor], [barSize], [barBorderColor], [barBorderSize] |  |
| WPanelDivideHorizontalTriple | [ratio1], [ratio2], [ratio1Min], [ratio1Max], [ratio2Min], [ratio2Max], [sectionWidthMin], [sectionWidthMax], [leftWidthMin], [leftWidthMax], [centerWidthMin], [centerWidthMax], [rightWidthMin], [rightWidthMax], [barColor], [barSize], [barBorderColor], [barBorderSize] | 三分水平分割組件，由左、中、右3個分區與2條可拖曳分隔條組成，各分區內容以具名scoped slot(left、center、right)帶出，各slot帶出ratio(分區比例)、width(分區寬px)、height(分區高px) 事件:update:ratio1、update:ratio2、resize |
| WPanelDivideMulti | [cols], [rows], [layouts], [ratiosX], [ratiosY], [draggable], [dragRowMode], [scrollable], [sectionWidthMin], [sectionWidthMax], [sectionHeightMin], [sectionHeightMax], [paneBackgroundColor], [barColor], [barColorHover], [barSize], [barBorderColor], [barBorderSize], [showToolbar], [toolbarHeight], [toolbarPaddingStyle], [toolbarSpace], [toolbarBackgroundColor], [toolbarBorderColor], [showSelect], [selectProps] | 多切分面板組件，將面板切為rows列x cols欄(任意正整數)，先水平切為cols欄，各欄再各自垂直切為rows列(各欄比例獨立)， 事件:update:rows、update:cols、change-layout、update:ratiosX、update:ratiosY、drag-end、resize |
| WPanelDivideVertical | [ratio], [ratioMin], [ratioMax], [topHeightMin], [topHeightMax], [bottomHeightMin], [bottomHeightMax], [barColor], [barBorderColor], [barSize], [barBorderSize] |  |
| WPanelDivideVerticalTriple | [ratio1], [ratio2], [ratio1Min], [ratio1Max], [ratio2Min], [ratio2Max], [sectionHeightMin], [sectionHeightMax], [topHeightMin], [topHeightMax], [centerHeightMin], [centerHeightMax], [bottomHeightMin], [bottomHeightMax], [barColor], [barSize], [barBorderColor], [barBorderSize] | 三分垂直分割組件，由上、中、下3個分區與2條可拖曳分隔條組成，各分區內容以具名scoped slot(top、center、bottom)帶出，各slot帶出ratio(分區比例)、width(分區寬px)、height(分區高px) 事件:update:ratio1、update:ratio2、resize |
| WPanelLabelItem | [label], [labelWidth], [labelHeight], [labelColor], [labelFontSize], [labelHorizontalAlign], [labelVerticalAlign], [labelShiftTop], [space], [seplines], [floatForItemSub] |  |
| WPanelScale | [scale] |  |
| WPanelScrolly | [scrollTop], [scrollLeft], [direction], [clipPadding], [barAt], [wheelToX], [barOpacity], [barOpacityHover], [barColor], [barColorHover] | 捲動面板元件, 以自身之尺寸封頂WPanelScrollyCore; 軸向、水平捲軸與邊距之行為見WPanelScrollyCore |
| WPanelScrollyCore | [viewHeightMax], [scrollTop], [scrollLeft], [direction], [clipPadding], [barAt], [wheelToX], [barOpacity], [barOpacityHover], [barColor], [barColorHover] | 捲動面板核心元件, 以原生可捲元素為殼並隱藏原生捲軸, 另以自訂細捲軸與殼雙向同步 |
| WPanelStripe | [hasHeader], [hasFooter], [padding], [borderRadius], [headerBackgroundColor], [contentBackgroundColor], [footerBackgroundColor], [shadow] |  |
| WPickSurface | [width], [height], [cursorSize], [axis], [locLeft], [locTop], [cursorColor], [cursorBorderColor], [editable] | 拾取面，於一個平面上以指標(滑鼠、觸控、觸控筆)挑選一個位置 事件:pick、update:locLeft、update:locTop、pick-end |
| WPopup | [value], [displayType], [cmpZIndex], [isolated], [minWidth], [maxWidth], [autoFitMinWidth], [autoFitMaxWidth], [placement], [placementDistX], [placementDistY], [borderRadius], [textFontSize], [textColor], [backgroundColor], [paddingStyle], [modeHide], [shadow], [shadowStyle], [transitionTime], [labelContent], [editable], [triggerTabindex], [outlineColorFocus] | 彈窗本體(teleport至body之.WPopperFix)提供可偵測之state屬性(hidden、opening、opened), 詳見WTooltip, 內層內容淡入與滑入結束才為opened |
| WPopupEditText | [value], [title], [titleColor], [titleFontSize], [contentIcon], [contentIconColor], [contentIconSize], [inputTextColor], [inputTextBottomLineBorderColor], [inputTextBottomLineBorderColorHover], [inputTextBottomLineBorderColorFocus], [saveBtnText], [saveBtnTextColor], [saveBtnTextColorHover], [saveBtnIcon], [saveBtnIconSize], [saveBtnIconColor], [saveBtnIconColorHover], [saveBtnIconRippleColor], [saveBtnBackgroundColor], [saveBtnBackgroundColorHover], [headerBackgroundColor], [contentBackgroundColor], [footerBackgroundColor], [minWidthForValue], [minWidthForPopup], [labelContent], [cmpZIndex] |  |
| WProgressBar | [value], [decimal], [title], [titleTextColor], [titleTextFontSize], [height], [borderRadius], [progColor], [progBackgroundColor], [iconSize], [iconWaiting], [iconFinish], [iconWaitingColor], [iconFinishColor], [enableIconWaiting], [enableIconFinish], [valueTextColor], [valueTextFontSize], [enableContinuous], [continuousIncrease], [continuousPeriod] |  |
| WProgressCircle | [text], [value], [color], [trackColor], [size], [width], [textColor], [tooltip], [tooltipBorderRadius], [tooltipPaddingStyle], [tooltipTextFontSize], [tooltipTextColor], [tooltipBackgroundColor] |  |
| WSegmentsVertical | [items], [width], [height], [paddingStyle], [keyValueStart], [keyValueEnd], [keyText], [valueMin], [valueMax], [title], [titleColor], [titleFontSize], [titleShift], [alignStart], [alignEnd], [funFormatTickValue], [axisColor], [tickColor], [tickSize], [tickLabelColor], [tickLabelFontSize], [segmentWithPopup], [segmentBackgroundType], [segmentBackgroundImage], [funSegmentBackgroundImage], [segmentBackgroundImageSize], [segmentBackgroundColor], [funSegmentBackgroundColor], [segmentBorderColor], [funSegmentBorderColor], [segmentSize], [segmentCanClick], [textWithPopup], [textFontSize], [textColor], [textBackgroundColor], [textTriangularSize], [textTriangularRatio], [textShift], [textCanClick], [labelContentForSegment], [labelContentForText], [cmpZIndex] |  |
| WShellBottomLine | [borderWidth], [borderColor], [borderColorHover], [borderColorFocus], [borderWidthHover], [borderWidthFocus], [focused] |  |
| WShellEllipse | [paddingStyle], [borderWidth], [borderRadius], [backgroundColor], [backgroundColorHover], [backgroundColorFocus], [borderColor], [borderColorHover], [borderColorFocus], [shadow], [leftIcon], [leftIconSize], [leftIconColor], [leftIconColorHover], [leftIconColorFocus], [leftIconTooltip], [rightIcon], [rightIconSize], [rightIconColor], [rightIconColorHover], [rightIconColorFocus], [rightIconTooltip], [iconShiftOuter], [iconShiftInner], [tooltipBorderRadius], [tooltipPaddingStyle], [tooltipTextFontSize], [tooltipTextColor], [tooltipBackgroundColor], [verticalAlign], [editable], [hovered], [focused] |  |
| WSlider | [value], [valueMin], [valueMax], [valueStep], [valueDecimal], [progBorderRadius], [progHeight], [progColor], [progColorDisabled], [progBackgroundColor], [progBackgroundColorDisabled], [sliderSize], [sliderBackgroundColor], [sliderBackgroundColorHover], [sliderBackgroundColorDisabled], [cmpZIndex], [tooltipPlacementDist], [tooltipBorderRadius], [tooltipTextFontSize], [tooltipTextColor], [tooltipBackgroundColor], [editable] |  |
| WSwitch | [value], [text], [textColor], [textColorHover], [textFontSize], [switchSize], [checkedSwitchCircleColor], [checkedSwitchCircleColorHover], [checkedSwitchCircleColorDisabled], [uncheckedSwitchCircleColor], [uncheckedSwitchCircleColorHover], [uncheckedSwitchCircleColorDisabled], [checkedSwitchBarColor], [checkedSwitchBarColorHover], [checkedSwitchBarColorDisabled], [uncheckedSwitchBarColor], [uncheckedSwitchBarColorHover], [uncheckedSwitchBarColorDisabled], [editable] |  |
| WText | [paddingStyle], [borderRadius], [shadow], [type], [funVerify], [value], [textFontSize], [textColor], [textAlign], [leftIcon], [leftIconSize], [leftIconColor], [leftIconColorHover], [leftIconColorFocus], [leftIconTooltip], [rightIcon], [rightIconSize], [rightIconColor], [rightIconColorHover], [rightIconColorFocus], [rightIconTooltip], [iconShiftOuter], [iconShiftInner], [backgroundColor], [backgroundColorHover], [backgroundColorFocus], [borderColor], [borderColorHover], [borderColorFocus], [bottomLineBorderColor], [bottomLineBorderColorHover], [bottomLineBorderColorFocus], [bottomLineBorderWidth], [bottomLineBorderWidthHover], [bottomLineBorderWidthFocus], [placeholder], [height], [inputAttrs], [password], [editable], [focused] |  |
| WTextarea | [paddingStyle], [borderRadius], [shadow], [value], [textFontSize], [textColor], [textAlign], [leftIcon], [leftIconSize], [leftIconColor], [leftIconColorHover], [leftIconColorFocus], [leftIconTooltip], [rightIcon], [rightIconSize], [rightIconColor], [rightIconColorHover], [rightIconColorFocus], [rightIconTooltip], [iconShiftOuter], [iconShiftInner], [backgroundColor], [backgroundColorHover], [backgroundColorFocus], [borderColor], [borderColorHover], [borderColorFocus], [bottomLineBorderColor], [bottomLineBorderColorHover], [bottomLineBorderColorFocus], [bottomLineBorderWidth], [bottomLineBorderWidthHover], [bottomLineBorderWidthFocus], [placeholder], [height], [verticalAlign], [editable], [focused] |  |
| WTextareaCore | [value], [textFontSize], [textColor], [textAlign], [placeholder], [height], [editable], [focused] |  |
| WTextCore | [type], [funVerify], [value], [textFontSize], [textColor], [textAlign], [placeholder], [height], [inputAttrs], [password], [editable], [focused] |  |
| WTextInt | [width], [paddingStyle], [borderRadius], [shadow], [value], [valueMax], [textFontSize], [textColor], [icon], [iconSize], [iconColor], [iconColorHover], [iconColorFocus], [iconTooltip], [leftIconTooltip], [rightIconTooltip], [iconShiftOuter], [iconShiftInner], [backgroundColor], [backgroundColorHover], [backgroundColorFocus], [buttonIconSize], [borderColor], [borderColorHover], [borderColorFocus], [buttonColor], [buttonColorHover], [buttonColorFocus], [editable], [focused] |  |
| WTextIntCore | [width], [value], [valueMax], [textFontSize], [textColor], [leftIconTooltip], [rightIconTooltip], [buttonIconSize], [buttonColor], [buttonColorHover], [buttonColorFocus], [height], [editable], [focused] |  |
| WTextSelect | [paddingStyle], [borderRadius], [shadow], [items], [value], [keyText], [textFontSize], [textColor], [itemTextFontSize], [itemTextColor], [itemTextColorHover], [itemBackgroundColor], [itemBackgroundColorHover], [itemPaddingStyle], [leftIcon], [leftIconSize], [leftIconColor], [leftIconColorHover], [leftIconColorFocus], [leftIconTooltip], [rightIcon], [rightIconSize], [rightIconColor], [rightIconColorHover], [rightIconColorFocus], [rightIconTooltip], [iconShiftOuter], [iconShiftInner], [backgroundColor], [backgroundColorHover], [backgroundColorFocus], [borderColor], [borderColorHover], [borderColorFocus], [showExpansionIcon], [expansionIconSize], [expansionIconColor], [placementDistX], [maxHeight], [minWidth], [maxWidth], [autoFitMinWidth], [autoFitMaxWidth], [defItemHeight], [labelContent], [editable], [focused], [showPanel] |  |
| WTextSuggest | [paddingStyle], [borderRadius], [shadow], [items], [value], [keyText], [textFontSize], [textColor], [itemTextFontSize], [itemTextColor], [itemTextColorHover], [itemBackgroundColor], [itemBackgroundColorHover], [itemPaddingStyle], [leftIcon], [leftIconSize], [leftIconColor], [leftIconColorHover], [leftIconColorFocus], [leftIconTooltip], [rightIcon], [rightIconSize], [rightIconColor], [rightIconColorHover], [rightIconColorFocus], [rightIconTooltip], [iconShiftOuter], [iconShiftInner], [backgroundColor], [backgroundColorHover], [backgroundColorFocus], [borderColor], [borderColorHover], [borderColorFocus], [showExpansionIcon], [expansionIconSize], [expansionIconColor], [maxHeight], [minWidth], [maxWidth], [autoFitMinWidth], [autoFitMaxWidth], [placeholder], [loadingText], [noResultsText], [searchingText], [defItemHeight], [labelContent], [editable], [focused], [showPanel] |  |
| WTextSuggestCore | [mode], [value], [items], [height], [keyText], [textFontSize], [textColor], [textAlign], [itemTextFontSize], [itemTextColor], [itemTextColorHover], [itemBackgroundColor], [itemBackgroundColorHover], [itemPaddingStyle], [expansionIcon], [expansionIconSize], [expansionIconColor], [maxHeight], [minWidth], [maxWidth], [autoFitMinWidth], [autoFitMaxWidth], [placementDistX], [placementDistY], [placeholder], [loadingText], [noResultsText], [searchingText], [defItemHeight], [labelContent], [editable], [focused], [showPanel] |  |
| WTimeday | [textFontSize], [textColor], [paddingStyle], [borderRadius], [shadow], [value], [icon], [iconSize], [iconColor], [iconColorHover], [iconColorFocus], [iconTooltip], [iconShiftOuter], [iconShiftInner], [backgroundColor], [backgroundColorHover], [backgroundColorFocus], [borderColor], [borderColorHover], [borderColorFocus], [pickColor], [hoverColor], [funRenderYear], [funRenderMonth], [funRenderDayOfWeek], [placementDistX], [placementDistY], [textEmpty], [labelContentForDay], [editable], [focused] |  |
| WTimedayCore | [value], [textFontSize], [textColor], [pickColor], [hoverColor], [placementDistX], [placementDistY], [textEmpty], [funRenderYear], [funRenderMonth], [funRenderDayOfWeek], [labelContent], [editable] |  |
| WTimedayRange | [paddingStyle], [borderRadius], [shadow], [dayStart], [dayEnd], [between], [icon], [iconSize], [iconColor], [iconColorHover], [iconColorFocus], [iconTooltip], [iconShiftOuter], [iconShiftInner], [backgroundColor], [backgroundColorHover], [backgroundColorFocus], [borderColor], [borderColorHover], [borderColorFocus], [textFontSize], [textColor], [pickColor], [hoverColor], [funRenderYear], [funRenderMonth], [funRenderDayOfWeek], [placementDistX], [placementDistY], [textEmpty], [labelContentForDayFrom], [labelContentForDayTo], [editable], [focused] |  |
| WTimedayRangeCore | [dayStart], [dayEnd], [between], [textFontSize], [textColor], [pickColor], [hoverColor], [funRenderYear], [funRenderMonth], [funRenderDayOfWeek], [placementDistX], [placementDistY], [textEmpty], [labelContentForDayFrom], [labelContentForDayTo], [editable] |  |
| WTimeminute | [paddingStyle], [borderRadius], [shadow], [value], [hourMin], [hourMax], [minuteInter], [minutesCustom], [icon], [iconSize], [iconColor], [iconColorHover], [iconColorFocus], [iconTooltip], [iconShiftOuter], [iconShiftInner], [backgroundColor], [backgroundColorHover], [backgroundColorFocus], [borderColor], [borderColorHover], [borderColorFocus], [textFontSize], [textColor], [pickColor], [hoverColor], [funRenderYear], [funRenderMonth], [funRenderDayOfWeek], [expansionIcon], [expansionIconSize], [expansionIconColor], [placementDistX], [placementDistY], [textEmpty], [labelContentForDay], [labelContentForMinute], [editable], [focused] |  |
| WTimeminuteCore | [value], [hourMin], [hourMax], [minuteInter], [minutesCustom], [textFontSize], [textColor], [pickColor], [hoverColor], [funRenderYear], [funRenderMonth], [funRenderDayOfWeek], [expansionIcon], [expansionIconSize], [expansionIconColor], [placementDistX], [placementDistY], [textEmpty], [labelContentForDay], [labelContentForMinute], [editable] |  |
| WTimeminuteRange | [paddingStyle], [borderRadius], [shadow], [minuteStart], [minuteEnd], [between], [hourMin], [hourMax], [minuteInter], [minutesCustom], [icon], [iconSize], [iconColor], [iconColorHover], [iconColorFocus], [iconTooltip], [iconShiftOuter], [iconShiftInner], [backgroundColor], [backgroundColorHover], [backgroundColorFocus], [borderColor], [borderColorHover], [borderColorFocus], [textFontSize], [textColor], [pickColor], [hoverColor], [funRenderYear], [funRenderMonth], [funRenderDayOfWeek], [expansionIcon], [expansionIconSize], [expansionIconColor], [placementDistX], [placementDistY], [textEmpty], [labelContentForDayFrom], [labelContentForDayTo], [labelContentForMinuteFrom], [labelContentForMinuteTo], [editable], [focused] |  |
| WTimeminuteRangeCore | [minuteStart], [minuteEnd], [between], [hourMin], [hourMax], [minuteInter], [minutesCustom], [textFontSize], [textColor], [pickColor], [hoverColor], [funRenderYear], [funRenderMonth], [funRenderDayOfWeek], [expansionIcon], [expansionIconSize], [expansionIconColor], [placementDistX], [placementDistY], [textEmpty], [labelContentForDayFrom], [labelContentForDayTo], [labelContentForMinuteFrom], [labelContentForMinuteTo], [editable] |  |
| WTooltip | [mode], [value], [displayType], [cmpZIndex], [isolated], [minWidth], [maxWidth], [autoFitMinWidth], [autoFitMaxWidth], [placement], [placementDistX], [placementDistY], [borderRadius], [textFontSize], [textColor], [backgroundColor], [paddingStyle], [modeHide], [shadow], [shadowStyle], [transitionTime], [labelContent], [editable], [triggerTabindex], [touchLongPress], [touchLongPressTime], [touchHideTime], [outlineColorFocus] | 浮層本體(teleport至body之.WPopperFix)提供可偵測之state屬性(語彙同WDrawer), 供使用端與e2e判斷浮層是否已靜止, 以此為基礎之組件(WPopup、WTextSelect、WTextSuggest、WTimeday、WColorSelect等)一併提供, WSlider提示自建.WPopperFix且無過場, 不提供: |
| WTree | [data], [viewHeightMax], [defaultDisplayLevel], [activable], [funActive], [itemActive], [selectable], [selections], [keyPrimary], [keyText], [keyChildren], [keyLocked], [paddingStyle], [indent], [iconSize], [iconToggleColor], [iconToggleDisabledColor], [iconToggleBackgroundColor], [iconToggleBackgroundColorHover], [iconUncheckedColor], [iconUncheckedDisabledColor], [iconCheckedColor], [iconCheckedDisabledColor], [iconCheckedPartiallyColor], [iconCheckedPartiallyDisabledColor], [filterKeywords], [funFilter], [loadingText], [noResultsText], [searchingText], [statePaddingStyle], [defItemHeight], [itemsPreload], [itemTextColor], [itemTextColorHover], [itemTextColorActive], [itemBackgroundColor], [itemBackgroundColorHover], [itemBackgroundColorActive], [itemRippleColor], [draggable], [dgTextDisabled], [dgTextDisabledColor], [dgTextDisabledPaddingLeft], [dgTextDisabledFontSize], [dgTextDisabledBackgroundColor], [dgInsertLineColor], [dgInsertBackgroundColor], [dgBelongBackgroundColor], [dgPreviewOpacity], [dgPreviewDisabledOpacity], [dgPreviewBorderWidth], [dgPreviewBorderColor], [dgPreviewBackground], [operatable], [operateItemTextForRename], [operateItemTextForInsertBefore], [operateItemTextForInsertChild], [operateItemTextForInsertAfter], [operateItemTextForDelete], [operateItemIconForRename], [operateItemIconForInsertBefore], [operateItemIconForInsertChild], [operateItemIconForInsertAfter], [operateItemIconForDelete], [operateItemPaddingStyle], [operatePanelWidth], [operatePanelHeight], [operateBtnTooltip], [operateBtnIconSize], [operateBtnBackgroundColor], [operateBtnBackgroundColorHover], [operateBtnBackgroundColorFocus], [operateItemBackgroundColor], [operateItemBackgroundColorHover], [operateItemHeight], [operateItemTextColor], [operateItemTextColorHover], [operateItemIconSize], [operateItemIconColor], [operateItemIconColorHover], [funOperateItem], [editorRenameContentBackgroundColor], [editorRenameFooterBackgroundColor], [editorRenameInputTextColor], [editorRenameInputTextBottomLineBorderColor], [editorRenameInputTextBottomLineBorderColorHover], [editorRenameInputTextBottomLineBorderColorFocus], [editorRenameCancelBtnText], [editorRenameCancelBtnTextColor], [editorRenameCancelBtnTextColorHover], [editorRenameCancelBtnIcon], [editorRenameCancelBtnIconSize], [editorRenameCancelBtnIconColor], [editorRenameCancelBtnIconColorHover], [editorRenameCancelBtnIconRippleColor], [editorRenameCancelBtnBackgroundColor], [editorRenameCancelBtnBackgroundColorHover], [editorRenameSaveBtnText], [editorRenameSaveBtnTextColor], [editorRenameSaveBtnTextColorHover], [editorRenameSaveBtnIcon], [editorRenameSaveBtnIconSize], [editorRenameSaveBtnIconColor], [editorRenameSaveBtnIconColorHover], [editorRenameSaveBtnIconRippleColor], [editorRenameSaveBtnBackgroundColor], [editorRenameSaveBtnBackgroundColorHover], [labelPanelForOperate], [labelDialogForEditor], [cmpZIndex], [show] |  |
| WTreeIconCheckbox | [mode], [iconSize], [editable], [uncheckedColor], [uncheckedDisabledColor], [checkedColor], [checkedDisabledColor], [checkedPartiallyColor], [checkedPartiallyDisabledColor] |  |
| WTreeIconToggle | [dir], [iconSize], [iconColor], [iconDisabledColor], [iconBackgroundColor], [iconBackgroundColorHover], [editable] |  |

<!-- wpt:api:end -->

## Example
To view some examples for more understanding, visit examples:

> **all components:** [web](//yuda-lyu.github.io/w-component-vue/examples/app.html) [[source code](https://github.com/yuda-lyu/w-component-vue/blob/master/docs/examples/app.html)]

## Installation

### Using npm(ES6 module):
```alias
npm i w-component-vue
```
Import all components:
```alias
//choose component
<w-text
    ...
></w-text>

//import
import WComponentVue from 'w-component-vue'

//use
Vue.use(WComponentVue)
```
Import one component:
```alias
//choose component
<w-text
    ...
></w-text>

//import
import WText from 'w-component-vue/src/components/WText.vue'

//component
Vue.component('w-text',WText)
//or
export default {
    components: {
        WText,
        //or
        'w-text': WText,
    },
    ...
}
```

### In a browser(UMD module):

Add script for vue.
```alias
<script src="https://cdn.jsdelivr.net/npm/vue@2.x/dist/vue.min.js"></script>
```

[Optional] Add link for icon.
```alias
<link href="https://cdn.jsdelivr.net/npm/@mdi/font@7.2.96/css/materialdesignicons.min.css" rel="stylesheet">
<link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.2/css/all.min.css" rel="stylesheet">
```

Add script for w-component-vue.
```alias
<script src="https://yuda-lyu.github.io/w-component-vue/dist/w-component-vue.umd.js"></script>
```

Directly use:
```alias
//app and component
<div id="app">
    <w-text
        ...
    ></w-text>
</div>

//use
Vue.use(window['w-component-vue'])

//new
new Vue({
    el: '#app',
    data: {
        ...
    }
})
```

## 用法

`Vue.use` 註冊全部元件後即可使用(改寫自 `src/AppZoneWText.vue`、`src/AppZoneWButtonChip.vue`;單一元件引入見〈Installation〉):

```vue
<template>
    <div>
        <w-text v-model="text"></w-text>
        <w-button-chip :text="'送出'" @click="onClick"></w-button-chip>
    </div>
</template>

<script>
import Vue from 'vue'
import WComponentVue from 'w-component-vue'

Vue.use(WComponentVue)

export default {
    data: function() {
        return {
            text: 'abc',
        }
    },
    methods: {
        onClick: function() {
            console.log('text', this.text)
        },
    },
}
</script>
```

## State attribute of components with transitions

Components with transition animations expose a `state` attribute in the DOM (same vocabulary as `WDrawer`), so that applications and e2e tests can wait for a transition to finish instead of guessing with fixed delays or geometry polling. Only the attribute is added; appearance, animation time and interaction are unchanged.

| Component | Element carrying `state` | Values |
|---|---|---|
| WDrawer | root | `hidden`, `opening`, `opened`, `hiding` |
| WDialog | root | `hidden`, `opening`, `opened`, `resizing` |
| WTooltip, WPopup and components built on them (WTextSelect, WTextSuggest, WTimeday, WColorSelect...) | `.WPopperFix` (teleported to body) | `hidden`, `opening`, `opened` |
| WListExpandItem | root | `collapsed`, `expanding`, `expanded`, `collapsing` |
| WGroupTags, WGroupDragdrop | root | `idle`, `moving` |

When `state` changes:

- **WDrawer**: `value` becomes true -> `opening` -> `opened`; false -> `hiding` -> `hidden`. When `value` changes again before an earlier change has taken effect (for example set to true on mount and to false right after), overlapping changes follow the last one: the final state and the overlay match the last `value`. A drawer that is visible when it is mounted and is closed at once by `autoSwitchToHide` because there is too little room goes `hidden` -> `hiding` -> `hidden`, without `opening`.
- **WDialog**: `show` becomes true -> `opening` (overlay and panel transitions, about 0.3s) -> `opened`. After opened, a change of `fullscreen`, `minWidth`, `maxWidth`, `ratioHeightMax` or `autoFullscreenWhenNarrow` that resizes the panel -> `resizing` (100ms size transition) -> `opened`. Closing has no transition: `opened` or `resizing` goes straight to `hidden` (`hiding` is not used). The shake animation of a modal dialog (click outside) is not reflected in `state`.
- **Popper (`.WPopperFix`)**: shown -> `opening` (inner content fades and slides in during `transitionTime`, default 200ms; `.WPopperFix` itself does not move) -> `opened`. Hidden -> `hidden` immediately (no `hiding`).
- **WListExpandItem**: `active` becomes true -> `expanding` -> `expanded`; false -> `collapsing` -> `collapsed` (height and opacity transition, 0.5s). The initial render has no transition: `expanded` or `collapsed` according to `active`.
- **WGroupTags, WGroupDragdrop**: the set or order of items changes (add, remove, reorder) -> `moving` -> `idle` (enter, leave and 0.5s move transitions; a removed item stays 0.5s before it is removed and the following items move into place only then). The initial render stays `idle`.

The tip of WSlider builds its own `.WPopperFix` without a transition and has no `state`. The following are not reflected in `state`: the shake animation of a modal WDialog (click outside), a WDialog panel that resizes because the window size changed while it is fullscreen, and the height transition of an expanded WListExpandItem whose content size changed afterwards.

A transient state turns into its final state when no transition of the component's own element is running any more: it follows the element's own `transitionend`/`transitioncancel` (transitions of descendants are ignored), and a timeout fallback settles it when the events are not fired (for example under heavy load), so the final state is always reached (when no transition runs at all, for example `transitionTime` is 0 or the component is inside a hidden container, the transient state lasts until that timeout, at most about 0.8s). When the final state is reached the positions of the elements no longer change. The transient state is written in the same tick as the change that causes it (before the browser starts the transition), so reading `state` right after the triggering click already returns the transient value.

Detect with Playwright (any e2e tool that can wait for an attribute works). The attribute name `state` is shared by WDrawer, WDialog and `.WPopperFix`, so scope the selector to the component you wait for:

```alias
//wait until the dropdown (WTextSelect, WPopup...) stops moving, then measure
await page.locator('.WPopperFix[state="opened"]').waitFor()

//dialog: give the wrapper element of WDialog an id, then wait until opened (after maximize/restore, until back to opened)
await page.locator('#myDialog [state="opened"]').waitFor()
```

## Narrow containers and WDrawer

The four `autoSwitchTo*` props let `WDrawer` react to the room it has. The current width is the width of the component, or the visible width of the window with `afloatByFix`; it is **narrow** when it is less than `switchWidth` (default 340) and **wide** otherwise.

| When | Width | `autoSwitchToHide` | `autoSwitchToShow` | `autoSwitchToFloat` | `autoSwitchToFix` |
|---|---|---|---|---|---|
| First valid width | narrow | an open drawer closes | - | an open drawer beside the content floats | - |
| First valid width | wide | - | a closed drawer opens (*) | - | - |
| Became narrower | narrow | an open drawer closes | - | an open drawer beside the content floats | - |
| Became wider | wide | - | a closed drawer opens (*) | - | a drawer floated by `autoSwitchToFloat` goes back beside the content |
| Every time the drawer opens | narrow | - | - | a drawer beside the content floats | - |
| Every time the drawer opens | wide | - | - | - | a drawer floated by `autoSwitchToFloat` goes back beside the content |
| Same width as before | any | - | - | - | - |

(*) Together with `autoSwitchToHide`, only a drawer that `autoSwitchToHide` closed opens again. One that the user or your code closed stays closed, also when it is mounted with `value` `false`. With `autoSwitchToShow` alone it does not matter who closed it.

- The width is valid when the component is visible (width and height greater than 0). A component that was hidden (`display:none`, a tab in `keep-alive`) is compared with the width it had when it was last visible.
- With `afloatByFix` the width of the window always counts, visible or not. A change of the window width is not noticed while the root element has no height (a drawer used only as a floating layer) or is hidden: the width is then checked only for the first time and every time the drawer opens, and for a hidden component also when it is shown again.
- A drawer that `autoSwitchToHide` closes does not float at the same time; that is decided when it opens again.
- A drawer that you float yourself with `afloat` `true` never goes back beside the content on its own.
- Changing `switchWidth` does not switch anything at once; the new value is used the next time one of the situations in the table occurs.
- A change that the first width causes is shown without a transition, so the content has its final width as soon as it can be seen. Without `afloatByFix`, a component with `autoSwitchToHide`, `autoSwitchToShow` or `autoSwitchToFloat` that is mounted hidden or without a height shows nothing until its width has been measured, usually within some tens of milliseconds after it gets one.

On a phone the content should usually be seen first. Turn on all four props, bind `v-model` and `:afloat.sync`, and put a button that opens the drawer into the content. Start with `show` set to `true`: a narrow page closes the drawer by itself, while a drawer that starts with `false` stays closed on a wide page.

```vue
<w-drawer
    v-model="show"
    :afloat.sync="afloat"
    :autoSwitchToHide="true"
    :autoSwitchToShow="true"
    :autoSwitchToFloat="true"
    :autoSwitchToFix="true"
    :switchWidth="600"
    style="width:100%; height:100%;"
>
    <template v-slot:drawer>...</template>
    <template v-slot:content>
        <w-button-chip :text="'Menu'" @click="show=!show"></w-button-chip>
        ...
    </template>
</w-drawer>
```

```js
data: function() {
    return {
        show: true, //the button and the drawer change it; do not start with false
        afloat: false,
    }
},
```

A narrow page then starts with the drawer closed, the button opens it over the content, and when the page becomes wide it goes back beside the content. `autoSwitchToFloat` needs `autoSwitchToFix` for the way back; without it the drawer keeps floating.

## Scroll directions of WPanelScrolly

`WPanelScrolly` (and `WPanelScrollyCore`) scroll vertically by default. Since versions after 2.5.116 the `direction` prop adds horizontal and two-axis scrolling; without it (or with any other value) styles and behavior are as before.

| Prop | Default | Meaning |
|---|---|---|
| `direction` | `'y'` | `'y'`, `'x'` or `'xy'`. |
| `scrollLeft` | `0` | Horizontal scroll position in px, two-way with `.sync` like `scrollTop` (`update:scrollLeft` reports it). Used with `'x'` and `'xy'`. |
| `clipPadding` | `{ top: 0, bottom: 0 }` | Space in px reserved above and below the content inside the panel, so that box shadows of the content are not cut. Applied for `'x'` and `'xy'` only. |
| `barAt` | `'content'` | Vertical position of the horizontal bar: at the lower edge of the content (above `clipPadding.bottom`) or at the bottom of the panel (`'panel'`). |
| `wheelToX` | `true` | With `'x'`, turn vertical wheel movement into horizontal scrolling; the page scrolls again at either end. |

- Size: with `'x'` the width follows the parent and the height follows the content; with `'y'` and `'xy'` the height of the visible area is the height that you give the outer element. (WPanelScrollyCore has no height of its own: with `'y'` and `'xy'` its `viewHeightMax` caps the height.) The content is as wide as it needs to be (`width: max-content`), so give it its own width limit if it should wrap. A parent that shrinks to fit its content needs an explicit width.
- Touch scrolling is native. `Shift` + wheel and horizontal wheel movement are handled by the browser.
- `scrollToElement(element, opt)` scrolls a descendant of the content into the nearest visible position on each active axis (without `scrollIntoView`, so the page does not move) and returns `true`, or `false` when the element is not part of the content or the panel is not rendered. Call it after the panel has measured its content. `opt.margin` (`{ top, right, bottom, left }` in px, since versions after 2.5.117; non-negative numbers, anything else counts as 0) keeps that much space around the element visible too, for example for its box shadow.
- The horizontal bar uses the same `barOpacity` and `barOpacityHover` as the vertical one. The `scroll` events carry `from: 'barX'` for the horizontal bar, and `change-infor` adds `sli`, `sln`, `cw` and `cwe` with `'x'` and `'xy'`.

```vue
<w-panel-scrolly direction="x" :clipPadding="{ top: 10, bottom: 14 }" :scrollLeft.sync="scrollLeft">
    <div style="white-space:nowrap;">...</div>
</w-panel-scrolly>
```

## Flat layout of WColorSelect

Since versions after 2.5.120 `panelMode` selects the layout of the popup: `'boxed'` (default, the layout so far) or `'flat'`; anything else counts as `'boxed'`. In the flat layout all rows have the same width and line up: the tools, the colour field or the palette, hue, alpha, the four channels as RGBA or HSVA, and a HEX input next to the confirm button.

```vue
<w-color-select v-model="color" panelMode="flat" :size="224" :space="12"></w-color-select>
<w-color-select v-model="color" panelMode="flat" theme="dark" :size="224" :space="12"></w-color-select>
```

- **Size**: `size` is the width of the content (at least 160) and `space` the distance between the rows. With 224 and 12 the popup is 250 × 476 px. The recommended values are not set by `panelMode`; the defaults stay 200 and 10. When the window is too low (after 2.5.121) the tools and the row with the confirm button stay visible and only the part between them scrolls; the popup gets wider by the scrollbar and the content keeps its width. With the default sizes this needs 141px above or below the trigger; with less room on both sides the whole popup scrolls instead, down to the confirm button.
- **Values**: numbers outside the range of a channel are limited to it. Text that is not a number changes nothing, gets a red border and is replaced by the current value when the input loses the focus or Enter is pressed. The alpha input takes up to two decimals; in the boxed layout and in WColorSelectInput used on its own it takes up to three. In all of them the alpha slider next to the input moves in steps of 0.01. HEX takes 3, 6 or 8 digits with or without `#`; 3 and 6 digits keep the alpha. Grey and black keep the hue.
- **Keyboard**: every part except the palette can be used from the keyboard. On the colour field the left and right arrows change the saturation and the up and down arrows the value; on the sliders the arrows change the value by one step. Shift, PageUp and PageDown are ten steps, Home and End go to the ends.
- **Texts**: `menuIconHsvaTooltip`, `menuIconLumpTooltip`, `menuIconEyeDropperTooltip`, `hueTooltip`, `alphaTooltip`, `colorBlockOriTooltip` and `colorBlockNewTooltip` are the tooltips, and the first five also the names for screen readers. With `''` there is no tooltip and the name is the default one.
- **Frame**: `panelBorderColor` and `panelBorderRadius` set the border of the popup.
- **Only for `'boxed'`**: `toolBackgroundColor`, `borderColorHover`, `borderColorActive`, `barProgColor`, `barProgBackgroundColor`, `barProgHeight`, `barSliderSize`, `inputTextWidth`, `inputTextHeight` and `inputLabelWidth` have no effect in the flat layout, because its columns are fixed.

As in the boxed layout, `input` is emitted once, when the confirm button is pressed. The layout can be changed at run time; the colour being picked is kept.

## Colours for dark pages

Since versions after 2.5.120 the following components can be used on a dark page without giving every colour. Without the new props nothing changes on a light page.

**WColorSelect** `theme`: `'light'` (default) or `'dark'`; anything else counts as `'light'`. It works with both values of `panelMode` and only decides the default of the colours that are not given (the trigger area, the popup, the inputs, the sliders and the confirm button); a colour that is given is always used. A colour counts as given when it is a non-empty string, so setting it back to `null` or `''` at run time returns to the default. The dark popup also sets `color-scheme: dark`. The border of the confirm button can be set with `btnBorderColor`, `btnBorderColorHover` and `btnBorderColorActive` (default `'transparent'`).

```vue
<w-color-select v-model="color" theme="dark"></w-color-select>

<w-color-select
    v-model="color"
    theme="dark"
    panelBackgroundColor="#0d1b2a"
    inputTextColor="#90caf9"
></w-color-select>
```

**WPanelScrolly** (and `WPanelScrollyCore`) `barColor` and `barColorHover`: the colour of the scrollbars (default `'rgba(0,0,0,0.3)'`) and their colour while the mouse is over the panel (default: same as `barColor`). `barOpacity` and `barOpacityHover` still apply on top of them. A panel inside another one does not take over the colour of the outer one.

```vue
<w-panel-scrolly
    style="height:200px; background:#26272a;"
    barColor="rgba(255,255,255,0.6)"
    barColorHover="rgba(255,255,255,0.9)"
>
    ...
</w-panel-scrolly>
```

**WTooltip**, **WPopup** and **WColorSelect** `outlineColorFocus`: the colour of the outline around the trigger layer while it has the keyboard focus (default `'#1e88e5'`). In a WPopup it is also the colour of the outline of the content container when that container takes the focus. In the flat layout of WColorSelect it is the colour of the outline of every part except the inputs, which show the focus with `inputBorderColorActive`.

```vue
<w-popup v-model="show" outlineColorFocus="#ffb300">...</w-popup>
```

All of these take CSS colours and the colour names of this package such as `'blue darken-2'`.

**WText** `inputAttrs`: an object of HTML attributes for the inner `<input>`, for example to give it a name for screen readers. The attributes the component sets itself (`type`, `value`, `class`, `style`, `readonly`, `placeholder`) are not overridden.

```vue
<w-text v-model="name" :inputAttrs="{ 'aria-label': 'Name', maxlength: 20 }"></w-text>
```

## One-line scrolling chips of WGroupChipCheck and WGroupChipRadio

Since versions after 2.5.117, `scrollable` keeps the chips on one line and scrolls them horizontally (built on `WPanelScrolly` with `direction="x"`). Without it, rendering, styles and behavior are unchanged.

| Prop | Default | Meaning |
|---|---|---|
| `scrollable` | `false` | Keep the chips on one line. Only the boolean `true` enables it. |
| `scrollAlign` | `'start'` | Alignment while the chips fit: `'start'` or `'center'`. When they do not fit they always start at the beginning. |

- Size: the width follows the parent and the height follows the chips; a scrollbar adds 8px while the chips do not fit. A parent that shrinks to fit its content needs an explicit width.
- The active chip is scrolled into view (initial value, external change, click or keyboard). With multiple selection the chip that became active last (in the order of `value`) wins; removing a selection does not scroll.
- The shadows of the chips (`shadow`, `shadowActive`) and the keyboard focus outline are not clipped: room is reserved from the actual shadow settings. The vertical room is taken back with negative margins, so the component takes the same height as without `scrollable`; the horizontal room is visible as an inset at both ends (20px with the default `shadowActive`). The glow is painted over whatever follows the component.

```vue
<w-group-chip-radio :items="items" v-model="value" :group="true" :scrollable="true" scrollAlign="center"></w-group-chip-radio>
```

## Rows, columns and toolbar of WPanelDivideMulti

Since versions after 2.5.119, `WPanelDivideMulti` takes any positive integer for `rows` and `cols` (each column keeps its own row dividers), can show a toolbar with a layout select, and keeps the panes across layout changes. There is no upper limit for `rows` and `cols`: a huge value creates that many elements, which is up to the application.

| Prop | Default | Meaning |
|---|---|---|
| `draggable` | `true` | `false` only shows the dividers. |
| `dragRowMode` | `'each-col'` | `'each-col'` moves the row divider of one column, `'all-cols'` moves the dividers of the same order in every column to the pointer; a column stops at its own limit, so the lines may then be at different heights. |
| `scrollable` | `false` | When the minimum sizes of the panes add up to more than the panel, scroll instead of squeezing them. |
| `layouts` | `null` | Allowed layouts, `'2:2'` strings or `{ rows, cols, text }` objects, also the options of the select; a layout outside it falls back to 1:1. A layout listed twice appears once (with two different `text` values it shows as `rows:cols`, with a warning). |
| `showToolbar` | `false` | Toolbar above the panes; the component then needs a definite height. |
| `showSelect` | `true` | The layout select in the toolbar. |
| `selectProps` | `{}` | Properties of the select (built on `WTextSelect`); keys set to `undefined` keep the default. |
| `paneBackgroundColor`, `barColorHover` | | Pane background, divider color on hover and while dragging. |
| `toolbarHeight`, `toolbarSpace`, `toolbarPaddingStyle`, `toolbarBackgroundColor`, `toolbarBorderColor` | | Toolbar appearance. |

- Slots: `pane` (props `index`, `row`, `col`, `width`, `height`; `index` is `row * cols + col`), `pane-<index>` for one pane (wins over `pane`), `toolbar-left`, `toolbar-right`, `select-text`, `select-item`.
- Events: `update:rows`, `update:cols`, `change-layout`, `update:ratiosX`, `update:ratiosY`, `drag-end`, `resize`.
- Methods: `setLayout(rows, cols)` (no event when the layout does not change; both arguments have to be positive integers, numeric strings included, and anything else, such as `null`, `''`, `0` or a missing argument, or a layout outside `layouts`, keeps the layout and logs an error) and `resetRatios()` (evens out the current layout; emits only for an axis that has dividers and is not even yet).
- `setLayout` and the select are meant to be used with `rows.sync` and `cols.sync`. `resize` reports the area below the toolbar when `showToolbar` or `scrollable` is on, and is also emitted once when switching them changes that size. Its `sold` is the size in the previous `resize` event (0 in the first one) and `smode` the direction from there; a size equal to the previous one is only emitted when the window is resized or the component is shown again after being hidden.
- With more than one pane, every pane clips its content, but a full-screen layer inside a pane (`position:fixed`) covers the whole page when it has a `z-index` of 2 or more; `WDialog`, `WConfirm` and `WDrawer` with `afloatByFix` already have one. Without a `z-index` it covers neither the dividers nor the panes after its own. Any other element inside a pane also needs a `z-index` of 2 or more to paint over the dividers. The list of the layout select has a `z-index` of about 2000, so content inside a pane with a higher one can cover it.
- Panes are kept by their index: a pane whose index still exists after a layout change is not re-created, so its input text, focus and scroll position stay. With one pane (1:1) and neither `showToolbar` nor `scrollable`, the pane takes the size of the component.

```vue
<w-panel-divide-multi :rows.sync="rows" :cols.sync="cols" :showToolbar="true" style="height:400px;">
    <template v-slot:pane="{ index }">pane {{ index }}</template>
</w-panel-divide-multi>
```

## Breaking changes

### Next release

- WPanelDivideMulti (after 2.5.119), layout switch: panes whose index still exists are no longer re-created. Before, every layout change re-created the pane contents; code that relied on that to reset the state inside a pane has to reset it itself (for example with a `key` on the slot content).
- WPanelDivideMulti (after 2.5.119), more than one pane: every pane clips its content (`overflow:clip`, or `overflow:hidden` in browsers without it). Before, only the columns were clipped, and only with several rows and several columns. Content meant to overflow its pane (for example an absolutely positioned popup) is cut, and a pane with `overflow:clip` cannot be scrolled, neither by the browser when something inside it gets the focus nor by script; put a scroll container inside the pane when its content is larger. A pane is positioned but is not a stacking context, so content inside a pane, a full-screen layer included, needs a `z-index` of 2 or more to cover the dividers (before: 1). A full-screen layer without a `z-index` no longer covers the panes after its own; before, it did, except with several rows and several columns, where it already missed some of them.
- WPanelDivideMulti (after 2.5.119), minimum and maximum sizes: while all panes can meet both, none is smaller than `sectionWidthMin` / `sectionHeightMin` or larger than `sectionWidthMax` / `sectionHeightMax`. Before, some given `ratiosX` / `ratiosY` left a pane outside the limits. Dragging one divider never moves the others; before, with `.sync` and a minimum or maximum size, it could. When the panes cannot meet the limits (the panel is smaller than the minimum times the number of panes, or larger than the maximum times that number), their sizes no longer depend on the ratios: starting from the last pane, each gets the minimum (or the maximum), the first pane takes what is left, which can be 0, and no divider can be dragged. With two panes the sizes are the same as before. With three or more, the limits were applied divider by divider starting from the ratios, so the sizes differed with the ratios, could run past the panel, and jumped when the panel grew or shrank past the point where the panes fit; for example three even panes with a maximum of 400 in 1920px are now 1120, 400 and 400 (before: 880, 640 and 400). A minimum larger than the maximum counts as the maximum too.
- WPanelDivideMulti (after 2.5.119), without `.sync`: the component remembers the dragged positions, column widths per number of columns and row heights per layout, so changing only `rows` keeps the column widths; a change of the content of `ratiosX` / `ratiosY` wins. `update:ratiosX`, `update:ratiosY` and `drag-end` carry the position of every divider as shown. Before, the positions of the other dividers were taken from the prop, so the emitted values differ from before when another divider was dragged earlier without `.sync`, and, with or without `.sync`, when a minimum or maximum size moves a divider away from its given ratio.
- WPanelDivideMulti (after 2.5.119), `rows` / `cols`: no longer clamped to 3. `Infinity` counts as 1 (before: 3); a non-numeric value still falls back to 1:1.
- WPanelDivideMulti (after 2.5.119), dividers at the edge: a divider dragged to the edge of the panel stays inside the panel in full, so it is up to half its thickness (borders included) away from the edge of the pane, and it does not make a parent with `overflow:auto` scroll. Before, its outer half was outside the panel: cut off for the row dividers with several columns, otherwise drawn there, where it could make the parent scroll.
- WPanelDivideMulti (after 2.5.119), dividers in the same place: when dividers lie on top of each other, one that can still move is above those that cannot. Before, two or more dividers dragged to the right or bottom edge could not be dragged back.
- WPanelDivideMulti (after 2.5.119), `resize`: `sold` is the size in the previous `resize` event. Before, it was 0 when the component was shown again after being hidden, with `smode` set to `larger`; now it is the size before hiding, with an empty `smode` when the size is the same.
- WPanelDivideMulti (after 2.5.119), DOM: the component no longer composes `WPanelDivideHorizontal` / `WPanelDivideVertical` / their triple versions, so selectors and snapshots matching the old internal structure need adjusting. The slot content is now inside a positioned pane element, also with 1:1, so absolutely positioned content in a slot is placed relative to its pane, and with 1:1 a `display:flex` set on the component (for example to center the content) no longer applies to the slot content; put it on an element inside the slot. When the component has a fractional width or height (for example 601.5px), the edges of the panes can be up to 0.5px away from where they were. In a right-to-left page pane 0 is on the left, with the divider at the edge between the panes; before, pane 0 was on the right and the divider did not match the edge between the panes.
- WLevelGrade (after 2.5.119): no arrow is shown when `value` is not a valid number (`null`, `''`, `false`, `NaN`, a non-numeric string, or not given). Before, `null`, `''` and `false` counted as 0 and pointed at the level containing 0. Numeric strings still work. A level whose `low` or `up` is given but not a number (for example `null` or `'abc'`) is skipped when looking for the level of `value`; before, that limit counted as 0.
- Calendar of WTimeday, WTimedayRange, WTimeminute and WTimeminuteRange: the weekday of the first day of a month now comes from `getDayOfWeek` of [wsemi](https://www.npmjs.com/package/wsemi) (`wsemi` `^1.9.99` is required). Months from year 0000 to 9999 render exactly as before. Paging with `‹` `›` past year 0000 or 9999, where no day cells are shown, now renders no empty leading cells either, so in that case the popup is 6px lower than before when the first day of that month is not a Sunday.
- Same components, from the `wsemi` upgrade: the "today" used for an empty or invalid `value` is formatted without `dayjs`, so a `dayjs` locale or plugin set by the application (for example `preParsePostFormat` with the Arabic locale) no longer turns it into localized digits and an empty calendar. This matters when the component source is imported and shares `dayjs` with the application.
- WText and WTextInt: input values are now checked with `chkValue` of `wsemi` (`wsemi` `^1.9.108` is required, because `wsemi` 1.9.108 removed `verifyValue`). The `type` values, the emitted values (a valid numeric string is still emitted as a string), the fallback values and the error messages are unchanged, but some inputs that were accepted before are now rejected:
  - `'isnum'`, `'isp0num'`, `'isn0num'`: `Infinity`, `'Infinity'`, hexadecimal, binary and octal strings such as `'0x10'`, and strings that overflow or underflow such as `'1e400'` and `'1e-400'`.
  - `'isint'`, `'ispint'`, `'isp0int'`, `'isnint'`, `'isn0int'`: all of the above, plus values outside the safe integer range such as `'9007199254740993'` or `1e21`, and strings that lose their fraction when converted such as `'12.0000000000000000001'`.
  - `'any'`: the numbers `Infinity` and `-Infinity` (typing is not affected).
  - WTextInt resets a rejected input to 0 and emits `error`. Before, `'0x10'` became 16, and an integer outside the safe range was emitted with lost precision or clamped to `valueMax`. Pressing +/- on a `value` outside the safe integer range now also resets it to 0 (before, no event was emitted).
- WTooltip and WPopup (the trigger layer, i.e. the wrapper of the `trigger` slot), touch: a touch tap no longer shows a tooltip. Before, the mouse events that browsers emit after a tap showed it and nothing hid it (a link trigger left the tooltip behind after navigation), and a later touch scroll showed the tooltip of the row under the last tap. Touch pointers (`pointerType` `touch`) now neither show nor hide, and a window scroll after a touch hides a shown tooltip instead of re-judging by the last mouse position. Mouse and pen are unchanged. New opt-in props `touchLongPress` (default `false`), `touchLongPressTime` (700 ms) and `touchHideTime` (1500 ms) show the tooltip while a touch is held (text selection of the trigger layer is suspended during the hold); it hides after the release delay, at the next `pointerdown` anywhere, or on scroll. Long-pressing a link also opens the browser's own link menu; this is not handled. WShellEllipse, WButtonCircle and the other components in this package do not enable it.
- WTooltip and WPopup, keyboard: the trigger layer keeps `tabindex="0"` by default and the new prop `triggerTabindex` sets it (`null` renders no `tabindex`, for a `trigger` slot that already holds a focusable element such as a button or an input). A popup opens when the trigger layer itself has the focus and Enter or Space is pressed (a button inside the slot still opens it through its own click). A tooltip shows when focus enters the trigger layer by keyboard (`:focus-visible`) and hides when focus leaves it. Esc closes the shown tooltips first, then the topmost popup (if the focus was inside the popup it returns to the trigger layer); it does not call `preventDefault` or `stopPropagation`, and is ignored when another handler already called `preventDefault`. A focus outline in the package focus colour (`#1e88e5`) appears only for keyboard focus, never after a mouse click (before, the trigger layer never showed an outline). While `editable` is `false` the trigger layer renders no `tabindex` whatever `triggerTabindex` is (nothing opens from it, so it is not a Tab stop), a tooltip or popup that is shown when `editable` becomes `false` is closed (`input` is emitted with `false`), and when `editable` becomes `true` again the `tabindex` returns and nothing is shown automatically.
- Tab stops of the components in this package: WButtonCircle, WButtonChip and WTextSuggest no longer add the tooltip/popup trigger layer as a second Tab stop (the button or the input is the stop), and WShellEllipse now has one stop per icon (the tooltip trigger layer) instead of two. WTextSelect, WPopupEditText, WColorSelect and the other popup triggers keep the trigger layer as their stop, and now open with Enter or Space. Selectors or tests that depended on the trigger layer's `tabindex="0"` in the first group need adjusting. A WShellEllipse icon without tooltip text has no trigger layer stop (`editable` is `false` for its tooltip), so the icon wrapper itself is its one Tab stop and Enter still clicks it.
- WButtonChip, keyboard: the chip frame no longer has `tabindex="1"` and the close button has `tabindex="0"` instead of `tabindex="2"`, so no element of the component uses a positive `tabindex` any more. Tab follows the document order (before, the frames and then the close buttons of all chips were reached before the rest of the page). Space now activates the chip and its close button like Enter does, and does not scroll the page. A focus outline in the package focus colour (`#1e88e5`) appears for keyboard focus only. A mouse click on a chip now leaves the focus on the clickable layer (before: on the frame), so Enter or Space pressed right after it clicks the chip again, as with a native button. Selectors that used `[tabindex="1"]` or `[tabindex="2"]` need adjusting.
- WPopup, keyboard: when the popup is opened from the keyboard (Enter or Space on the trigger), the focus moves to the first focusable element of the content after the key is released (to the content container itself when there is none), Tab and Shift+Tab cycle inside the content, and closing the popup by any means returns the focus to the trigger layer unless the user has already moved it elsewhere. Before, the focus stayed on the trigger and the content, which is appended to the end of `body`, was only reached after the rest of the page. Popups opened with a mouse, by touch or through `value` are unchanged. This also applies to the components of this package that are built on WPopup (for example WTextSelect, WPopupEditText, WColorSelect and the WTimeday group). Holding Enter or Space on a popup trigger no longer reopens the popup (repeated `keydown` events are ignored).
- WDialog, keyboard: however it is opened (mouse, keyboard or code), an opening dialog takes the focus: the first element of the panel that Tab can reach. The panel itself takes it instead when there is no such element, and on touch devices when that element is a text field (so that the screen keyboard does not open on its own). When that element is not within the visible part of the dialog (for example a button below long content), the content area takes the focus (the panel if the element is not inside the content), so that Enter cannot activate something that is not on screen; arrow keys scroll the content, and the next Tab goes to the first element and scrolls it into view. "Visible" means that the centre of the element lies inside the window and inside every clipping container around it (the scrolling content area, the panel); it is checked when the focus moves and once more when the opening transition ends (content that is sized after that is not re-checked), and overlapping elements are not taken into account. A dialog that shows itself before any keyboard input and without an opener (for example one shown on page load) focuses the panel itself without a focus indicator. Content that focuses itself keeps the focus. Tab and Shift+Tab cycle inside the dialog, and closing it returns the focus to the element that had it (when Enter or Space is still held down, after it is released; a dialog opened by a button that closes another one returns it to the opener of the first one). A full-page overlay built on WDialog, such as a loading screen, therefore also takes the focus, so keys pressed while it is shown no longer reach the button or field behind it. So Enter or Space pressed right after opening acts on the focused element (for a dialog with a save button in the header that is the save button), and the key that opened the dialog is ignored until it is released. Esc closes the topmost dialog or popup: it behaves like the close button when the dialog has one (`hasCloseBtn`, including `closeWithInterceptor`), closes a non-modal dialog without one like a click outside, and does nothing on a modal dialog without one (for example WConfirm). The dialog panel has `role="dialog"`, `aria-modal="true"` and, when `title` is set, `aria-label`. Before, the focus stayed on the opener behind the overlay and Esc did nothing.
- WCheckbox, WImageCascading, WImageViewer, WButtonCircle, WShellEllipse, WTreeIconCheckbox, WTreeIconToggle and the items of WTextSuggest and WTextSelect, keyboard: Space now activates them like Enter and does not scroll the page (WCheckbox gains both Space and Enter; on WImageCascading Enter did not work before). They show a focus outline in the package focus colour (`#1e88e5`) for keyboard focus only. In WShellEllipse an icon is not a Tab stop while `editable` is `false`.
- WButtonCircle and WTextSuggest/WTextSelect items, mouse: the focus colours (`iconColorFocus`, `borderColorFocus`, `backgroundColorFocus` of WButtonCircle; the hover colours that marked the focused item) are now applied to keyboard focus only. Before, a mouse click left the button or item in its focus colours until the focus moved.
- WButtonChip: the close button does nothing while the chip is `loading` or showing progress, as the chip itself does; a click or Enter coming from a control inside a slot (button, input, label, checkbox, anything with `tabindex`) no longer also emits the chip's `click`; Enter with Alt, Ctrl or Meta, or during input method composition, is ignored; and while `editable` is `false` the chip is not a Tab stop.
- Disabled controls, keyboard (after 2.5.111): while `editable` is `false`, WCheckbox, WButtonCircle, WTreeIconCheckbox, WTreeIconToggle and the close button of WButtonChip no longer render `tabindex`, so they are not Tab stops and keys cannot reach them, and a mouse click no longer leaves the focus on them (before: a disabled control still took the focus). Mouse and touch behavior is otherwise unchanged: a click on a disabled control still does nothing, and a click on a disabled control inside a WButtonChip slot still does not click the chip. WTree draws its expand icons with `editable` `false` while the tree is draggable or operatable, so those icons are no longer Tab stops. Dialogs and popups skip these controls when they choose where to move the focus. Selectors or tests that counted these Tab stops need adjusting.
- Releasing Enter, keyboard (after 2.5.111): WButtonCircle, WShellEllipse, WTreeIconCheckbox, WTreeIconToggle, WImageViewer and the items of WTextSuggest and WTextSelect now ignore Enter with Alt, Ctrl or Meta held, or while an input method is composing (including the `keyup` with `keyCode` 229 that Microsoft Bopomofo sends when it commits), like WButtonChip and the other keys. The same applies to WIcon when the application gives it a `tabindex` (keyboard events that bubble from the inside of the icon are ignored too). Enter from a control inside a WTextSuggest/WTextSelect item slot no longer selects the item by itself (a click still does). Shift+Enter still activates. WText and WTextarea are unchanged.
- Clicks inside a WButtonChip slot (after 2.5.111): a click on a nested WButtonChip whose `editable` is `false` (including where its close button is) no longer also clicks the outer chip; nested chips that are enabled, loading or showing progress already did not. Neither does a click on an icon of a nested WShellEllipse that is disabled or has a tooltip. A click on the outer chip's own text or blank area, or on the text of a nested WShellEllipse, still clicks the outer chip (on a touch screen the browser may assign a tap right next to an icon to that icon).
- Keyboard focus outline of adjacent items (after 2.5.112): when WButtonChip or WButtonCircle items touch each other (WGroupChipCheck and WGroupChipRadio with `group`, WGroupIconCheck and WGroupIconRadio), the side of the focus outline next to the following item was hidden under it. While a chip (or its close button) or a circle button has keyboard focus it is now painted above its siblings (`z-index: 1`), so all four sides show; mouse and touch clicks do not change the stacking. For WButtonChip this uses the CSS `:has()` selector (Chrome and Edge 105+, Firefox 121+, Safari 15.4+); older browsers keep the previous look. Pixel comparisons of screens that show a keyboard-focused chip or circle button in such a row will differ.
- Press inside, release outside (after 2.5.112): a floating WDrawer no longer closes when the pointer is pressed inside the drawer and released over the mask (drag-selecting text, selecting in a textarea, dragging a child component). Before, the browser's `click` targeted the mask and the drawer closed. A press that starts on the mask behaves as before. WDialog now records where the press started with a capture-phase `pointerdown` instead of `mousedown`, so a content child that stops propagation or prevents the default of the press can no longer make such a drag count as a click outside (before: after the overlay had been pressed once, a non-modal dialog without a close button was hidden and a modal one played its shake). Scripts that simulate a click outside a WDialog by dispatching events must dispatch `pointerdown` (not only `mousedown`) before `click`; real mouse, touch and pen input is unaffected.
- Closing a WDrawer (after 2.5.113): while the close transition runs (`state="hiding"`, about 300 ms) the overlay layers no longer take pointer events, floating or not, so the content underneath (floating) or the content expanding into the drawer's place (non-floating) can be clicked, dragged and scrolled right away; the sliding drawer itself stays clickable. Before, the layers swallowed those events, and on a floating drawer each further click restarted the close and emitted `input(false)` again. A click dispatched by script to the layer of a floating drawer that is closing or closed is ignored. Opening and open drawers behave as before.
- WPanelScrolly, WPanelScrollyCore and the components built on them (for example WDynamicList, WListVertical, WListExpand, WTree, WTextSelect) (after 2.5.117): the hidden element that measures the native scrollbar width is no longer a Tab stop. Before, Tab stopped once on an invisible element in front of the content.
- Same components (after 2.5.118), custom scrollbars: the vertical and the horizontal scrollbar drawn by WPanelScrollyCore (class `sb`) are no longer Tab stops. They carry `tabindex="-1"`, so a mouse press on them still focuses them as before, but Tab and Shift+Tab skip them, like the native scrollbars. There are fewer stops: when the content holds nothing focusable, the scrolling content area stays the one stop (arrow keys, PageUp/PageDown, Home and End still scroll it and the scrollbars follow); when it does, Tab walks those elements only, and focusing one scrolls it into view as before. Before, Tab also stopped once on each custom scrollbar. Applications, selectors and tests that counted these stops (a WDynamicList, WListVertical, WListExpand, WTree, WTextSelect, or a `scrollable` WGroupChipCheck/WGroupChipRadio now has one stop fewer per scrollbar, two fewer with `direction="xy"`) need adjusting.
- Same components (after 2.5.118), outer clip shell: the element that clips the native scrollbars away can no longer be scrolled by the browser. Before, focusing a custom scrollbar by Tab or `.focus()` (with overlay scrollbars, i.e. a native scrollbar width of 0, such as on touch devices or when the system shows scrollbars only while scrolling, the scrollbars sit outside the clip shell), calling `scrollIntoView()` on an element of the content (default, `start` or `center` alignment) and `#anchor` navigation could shift the whole panel (the content and the scrollbars together) by 8 px with overlay scrollbars, or by up to the native scrollbar width (for example 15 px) otherwise, and the shift was never undone; now only the content area scrolls. The shell is `overflow: clip` instead of `overflow: hidden`, with `display: flow-root` so that it still forms its own block formatting context (floats beside it and child margins behave as before; the layout was compared with and without a float, and the rectangles of the panel, shell, content and scrollbars are identical). So the inline `style` of that element changes: the default vertical direction renders `overflow-x: clip; display: flow-root` instead of `overflow-x: hidden` (its computed `overflow-y` becomes `visible` instead of `auto`, because `hidden` on one axis turns the other axis into `auto` and `clip` does not), and `x` and `xy` render `overflow: clip; display: flow-root` instead of `overflow: hidden`. Selectors or snapshots that match the old `style` text need adjusting. `overflow: clip` needs Chrome and Edge 90+, Firefox 81+ or Safari 16+ (detected with `CSS.supports('overflow', 'clip')`); older browsers keep `overflow: hidden` and the old displacement.
- WGroupChipCheck and WGroupChipRadio (after 2.5.113): the `close` prop is removed. It never had an effect (the chips of a group show no close button); a `close` attribute still passed to them now ends up on the root element as an ordinary HTML attribute. Use WGroupTags with `editableClose` for removable items.
- WColorSelect (after 2.5.120), colours: a colour given as `''` or `null` now uses the default colour. Before, `''` left that part without a colour and `null` produced invalid CSS such as `solid null`. The declared default of the colour props and of `btnPaddingStyle` is now `null`, because the default depends on `theme` and `panelMode`; code that reads `WColorSelect.props.<name>.default` is affected, the rendered result without these props is not.
- WColorSelect (after 2.5.120), `btnPaddingStyle`: `null` or anything that is not an object now uses the default `{ v: 1, h: 5 }`. Before, the four sides became 0; give `{}` for that.
- WColorSelect (after 2.5.120), confirm button: `btnTextColorActive` and `btnBackgroundColorActive` now take effect while the button is pressed with a mouse, pen or finger. Before, they never did. If you give your own `btnTextColorHover` or `btnBackgroundColorHover`, give `btnTextColorActive` and `btnBackgroundColorActive` as well; otherwise the pressed button shows the default colours. Only when the hover colours are not given either does the pressed button look the same as with the mouse over it. While the button is held, a second finger that is lifted elsewhere does not end the pressed look.
- WColorSelect (after 2.5.120), invalid `value` (not a colour string, for example `null`, `''`, `'abc'` or an object such as `{ r, g, b, a }`): the popup starts from white and its parts are all usable, and confirming without a change emits `'#FFFFFF'`. Before, the popup was blank and confirming emitted the invalid value again (with `null` and `type` `'HSVA'` the colour field was shown, the numbers were blank, and `'rgba(255, 255, 255, 1)'` was emitted; an object was shown as its colour). The trigger area still shows `value` as given, and nothing is emitted until the user confirms.
- WColorSelect (after 2.5.120), `type`: anything other than `'HSVA'` and `'LUMP'` counts as `'HSVA'`. Before, the colour area of the popup was blank.
- WColorSelect (after 2.5.120), sizes: `size` that is not a valid number or not greater than 0, and `space` or `colorBlockSize` that is not a valid number or less than 0, use the defaults 200, 10 and 20. Before, they were written as they were, for example `0px`, `-5px`, `nullpx`, `NaNpx` or `abcpx`.
- WColorSelect (after 2.5.120), numbers of the popup: the colour is kept without rounding hue, saturation and value. Changing only the alpha no longer changes red, green or blue (`#F519E1` became `rgba(245, 25, 227, ...)`), a hue, saturation or value that is typed stays as typed (in WColorSelectInput also when the parent takes the new colour over later; a colour that the parent does not take over brings back the numbers from before), grey keeps its hue, and changing `size` while the popup is open no longer changes the colour. A number outside the range is limited to it; before, it threw an uncaught error. Text that is not a number and an emptied input change nothing and are replaced by the current value when the input loses the focus; before, they set that channel to 0. The same applies to WColorSelectInput used on its own.
- WColorSelect and WColorSelectInput (after 2.5.120), `inputTextWidth`: the default is 48 instead of 38, so that five characters such as `0.898` are not cut off, and the sliders of the number area are 10px shorter. The width of the popup and the other positions are unchanged, and a width you give is used as it is.
- WColorSelectInput (after 2.5.120) used on its own: an invalid `value` starts from white, and one that becomes invalid later keeps the current colour; before, both threw an uncaught error (an object such as `{ r, g, b, a }` was shown as its colour).
- WColorPickHsv, WColorSelectPanelHsva and WColorSelectPanel (after 2.5.120): changing `width` or `height` (`size` in the two panels) keeps the colour and the relative position of the cursor and emits nothing. Before, the cursor kept its distance in pixels, so another colour was emitted, and shrinking after a pick could also throw an uncaught error.
- WColorSelect (after 2.5.120), picking a colour from the screen: closing the popup while picking cancels the picking, and a colour that still arrives is dropped. Before, it appeared the next time the popup was opened. Pressing the pick button again while picking no longer starts a second picking.
- WColorSelect (after 2.5.120), DOM: the confirm button no longer carries the attributes `_borderColor`, `_borderColorHover` and `_borderColorActive`, which never had an effect. Snapshots that contain them need adjusting.
- WColorPickAlpha (after 2.5.120): an invalid `value` puts the cursor at the right end (opaque). Before, it was at the left end or had no valid position.
- WPickSurface (after 2.5.120): an invalid `locLeft` or `locTop` counts as 0. Before, `NaN` and non-numeric strings produced `NaNpx`.
- WPanelDivideHorizontal, WPanelDivideVertical, WPanelDivideHorizontalTriple and WPanelDivideVerticalTriple (after 2.5.120): a ratio (`ratio`, `ratioMin`, `ratioMax`; `ratio1`, `ratio2` and their limits) that is not a valid number uses its default. Before, it counted as 0 or produced `NaN`, so a pane collapsed or the layout was invalid.
- WSegmentsVertical (after 2.5.120): an item whose start or end is not a valid number is not drawn; before, that end counted as 0. When either end of the axis cannot be determined, no labels are drawn (before, `undefined` was shown). When both ends are equal, everything is at position 0 and the blocks are 1px high (before, the position and height were invalid). `convertValueToY(null)` returns `NaN` (before, a number). As before, the `funSegment*` callbacks receive the original item, `funFormatTickValue` receives the tick value, and the slots receive the index in the original `items`.
- WSlider (after 2.5.120): an invalid `valueMin`, `valueMax` or `valueStep` uses the default 0, 100 or 1, and `valueStep` 0 counts as 1. Before, the value was blank, 0, or stuck at the minimum. When both ends are equal that value is shown (before, blank). An invalid `value` counts as 0; before, it was at the left end, which differs when `valueMin` is negative.
- WProgressBar (after 2.5.120): `NaN`, a string that is not a number, `{}` and `true` as `value` are shown as waiting. Before, they were shown as running.
- WProgressBar, WProgressCircle and WSlider (after 2.5.120): a numeric string is shown like the same number, for example `'33.0'` as `33%` (before, `33.0%`).
- WProgressCircle (after 2.5.120): an invalid `value` is shown as `0%` (before, `%`, `NaN%` or `Infinity%`).
- WProgressBar, WProgressCircle, WSlider and the other components listed above (after 2.5.120): `Infinity` is not a valid number. WProgressBar showed `Infinity` as finished and now shows waiting; WSlider showed 100 and now counts it as 0.
- WSlider and WSegmentsVertical (after 2.5.120): limits given as numeric strings work like the same numbers. Before, WSlider joined `valueMin="10"` to the value as text and showed a wrong number, and WSegmentsVertical ignored it.
- WListHorizontal (after 2.5.120): without an active item (`itemActive` is `null` or not in `items`, the active item was removed, or `enableActive` is `false`) the underline shrinks to width 0. Before, it stayed under the previous item. While `enableActive` is `false` a click still emits `click` and `update:itemActive` but no longer moves the underline. The underline also follows its item when `items` is reordered.
- WDrawer (after 2.5.120), `autoSwitchToFloat`: also decided for the first valid width and every time the drawer opens. Before, only becoming narrower counted, so a drawer that was mounted or opened in a narrow container stayed beside the content and could leave it a width of 0. Leave the prop off to keep the drawer beside the content in a narrow container.
- WDrawer (after 2.5.120), `autoSwitchToHide`: also decided for the first valid width, so a drawer mounted open in a narrow container closes and emits `input` with `false`. Before, it stayed open.
- WDrawer (after 2.5.120), `autoSwitchToHide` together with `autoSwitchToFloat`: a drawer that closes because it became narrower no longer floats at the same time; `update:afloat` with `true` is emitted when it opens in the narrow container. Before, both events came together, and without `autoSwitchToFix` the drawer came back floating over the content.
- WDrawer (after 2.5.120), `autoSwitchToFix`: also decided every time the drawer opens. Before, only becoming wider counted.
- WDrawer (after 2.5.120), hidden components: after `display:none` or `keep-alive` the width is compared with the one it had when it was last visible. Before, showing it again always counted as becoming wider, so `autoSwitchToShow` opened a drawer the user had closed, and becoming narrower in the meantime was missed.
- WDrawer (after 2.5.120), `afloatByFix`: changes of the window width decide, also when the width of the component stays the same. Before, nothing switched in that case.
- WDrawer (after 2.5.120), transition: a change that the first valid width causes is shown without the 0.3s transition. Until that width is known, a component with `autoSwitchToHide`, `autoSwitchToShow` or `autoSwitchToFloat` (and without `afloatByFix`) has `opacity:0` on its inner container. The root element therefore needs a box of its own: with `display:contents` on it the width is never known, and with one of these three props the content stays invisible. Before, the layout from before the switch was shown first and then changed gradually.
- WDrawer (after 2.5.120), `autoSwitchToShow` together with `autoSwitchToHide`: a drawer that the user or your code closed stays closed when it becomes wider, and one that is mounted with `value` `false` is not opened. Before, both were opened. Turn on only `autoSwitchToShow` to open the drawer no matter who closed it.
- WDrawer (after 2.5.120), invalid values: a `switchWidth` that is not a valid number counts as 340, and each `autoSwitchTo*` is on only when it is `true`. Before, `null` counted as 0, `NaN` or `'abc'` turned switching off, and the string `'false'` counted as on.
- `cvCellText` (after 2.5.120, `w-component-vue/src/js/cvCellText.mjs`): `NaN` gives `'NaN'`. Before, it gave `'null'`, which looks like an empty value. `NaN` inside an object or an array still follows `JSON.stringify`.
- Props that take a number (after 2.5.121): in every prop that a component calculates, compares or counts with, that sets a time, or that is passed on to a function for more than one CSS value, `null`, `''`, `true`, `NaN`, `Infinity`, strings that are not decimal numbers (for example `'abc'` or `'0x10'`), objects and arrays count as not given, so the default of the prop is used, also when the value changes at run time; nothing is clamped to a limit. Most props that only become one CSS value, such as icon sizes, border widths and opacities, are not converted. This is a known limitation: an invalid value is written into the style as it is and the browser ignores it, so that part of the style has no effect and the default of the prop is not used. Give these props a number or a numeric string. Before, it depended on the component: `null` as `viewHeightMax` of WPanelScrollyCore gave a height of 0, `Infinity` as `colorNum` of WColorPickStripe never returned, `Infinity` as `leftWidthMin` of WPanelDivideHorizontal broke the layout, and WTextCore, WTextareaCore, WPanelBulge and WTree wrote invalid CSS such as `Infinitypx`. If you gave `null` to get 0, give 0. Numeric strings work like the same numbers; before, some components joined them as text (`hourMin="8"` with `hourMax="18"` of WTimeminute showed no times at all). Milliseconds (`transitionTime`, `delay`, `continuousPeriod`, `touchLongPressTime`, `touchHideTime`) greater than 2147483647 also use the default, because browsers would fire at once. `viewHeightMax` of WTree that is not a number still means automatic height. Valid numbers give the same result as before.
- WTextInt (after 2.5.121), `valueMax`: 0 is a valid limit (before, it meant no limit), and with a numeric string the emitted value is a number (before, the string).
- WColorPickStripe (after 2.5.121), `colorNum`: a number greater than 10000 uses the default 10, because every colour is one element.
- WImageCascading (after 2.5.121), `images`: a change of the content, also in place (`push`, `splice`), loads and arranges the images again; before, the old images stayed. An image that cannot be loaded counts as done; before, one broken image made every change of the width request all images again. A new array with the same content requests nothing.
- WListCheck and WListRadio (after 2.5.121), `click` while a keyword filter is on: `item` is the item that was clicked and `kitem` its index in `items`. Before, both belonged to the item at the same position of the unfiltered list. Items with exactly the same content are one choice: `input` carries only the content, but `kitem` is the index of the one that was clicked. How such items are shown and unchecked changed after 2.5.123 (see below).
- WListCheck and WListRadio (after 2.5.121), keyword filter: items that are strings are filtered by their text, also when strings and objects are mixed. Before, every keyword hid all strings.
- WSegmentsVertical (after 2.5.121): the function that formats the tick labels always gets the value as a number. Before, it got a string where two items touch.
- WTree and WJsonView (after 2.5.121), `data`: changing it to something that is neither an array nor an object clears the tree. Before, the old data stayed.
- WGroupTags (after 2.5.121): a new tag is compared without the spaces around it, so `'a '` is a duplicate of `'a'`. Before, both could be added.
- WLevelGrade (after 2.5.121): a `low` or `up` of `Infinity` is shown as `Infinity` (before, `1.797e+308`).
- WColorSelect (after 2.5.121), `panelMode="flat"` in a low window: only the middle part scrolls and the popup is never higher than the window. Before, the confirm button could be outside the window. When there is enough height nothing changes. It needs 141px above or below the trigger with the default sizes; with less, the whole popup scrolls.
- WColorSelect (after 2.5.121), `panelMode="boxed"` in a low window: the popup is never higher than the window either, the confirm button stays at the bottom of the popup and the rest scrolls (from 137px above or below the trigger with the default sizes). Before, the popup was at least 300px high, and the confirm button could be outside the window. When there is enough height nothing changes.
- WColorSelectInput (after 2.5.121) used on its own: when several values are emitted in a row and the parent takes them over later one by one, each keeps the hue and the saturation it was emitted with. Before, only the last one did, so a black or grey value in between could reset them. After a colour set by the parent the emitted ones are forgotten.
- WPickSurface (after 2.5.121): when the pointer is released more than 1px away from the last `pick`, one more `pick` with that position is emitted before `pick-end`. Before, the value stayed at the last move the browser had delivered. A cancelled gesture emits only `pick-end`. When `editable` becomes `false` during a drag, no more `pick` is emitted, but `pick-end` still is.
- WSlider (after 2.5.121): the value follows the position where the pointer is released, also when the browser did not deliver the last move. Before, it stayed at the last position that was delivered.
- WJsonView (after 2.5.121): the column with the line numbers gets wider with the number of digits (12px up to 9 lines, 20px up to 99, 28px up to 999, and so on), so all rows of one list start at the same place. Before, each row reserved only the width of its own number, so rows with more digits started further to the right.
- WTree (after 2.5.121), `viewHeightMax`: changing it from a number to something that is not a number goes back to automatic height. Before, the height stayed at the last number.
- WTimeminute, WTimeminuteRange and their cores (after 2.5.121), `hourMax`: hours end at 23, and a `hourMin` greater than 23 shows no times. Before, a very large number threw an error.
- WPopup and the components built on it (after 2.5.121): the press that decides about "outside" is recorded per pointer. While one pointer (mouse, pen or finger) drags inside the popup, a click or tap of another one, inside or outside, no longer closes it; before, it closed at once or when the drag ended. With `modeHide="mousedown"` closing is requested once per press, also when the parent writes the value back later; before, the release requested it again.
- WDrawer (after 2.5.121), `autoSwitchTo*`: a width that changes back, or a width or height that is 0 for a moment, while a resize event is on its way is measured again, and the drawer width, which is at most the width of the component, is worked out again. Before, the drawer could keep the state or the drawer width of the other width until the next resize.
- WImageCascading, WTextSelect, WTextSuggest, and WGroupChipCheck and WGroupChipRadio with `scrollable` (after 2.5.121): when the size changes and changes back while a resize event is on its way, the layout follows the final size. Before, it could stay at the size in between until the next resize.
- WListCheck (after 2.5.123), `keyPickForObjItem` that points to a field whose value is an array: the whole array is compared, so a checked item is shown as checked and a second click unchecks it. Before, such an item was never shown as checked.
- WListCheck and WListRadio (after 2.5.123), items with exactly the same content: they are one choice and are shown that way. A single choice shows all of them as checked, and in a multiple choice a click on any of them checks or unchecks all of them. Before, a single choice showed none of them as checked, and in a multiple choice a second click did not uncheck them. `input` now always carries the content once; before, when the given `value` already held it, `input` could carry it once for each of these items. Lists without such items do not change.
- WColorSelect (after 2.5.123), a `value` that can be read as a colour but is not a CSS colour, for example `'#12'`: the colour block next to the text and the block of the original colour in the popup show the colour that the popup starts from. Before, the block next to the text was blank in both layouts, and the block of the original colour was blank in the `'boxed'` layout. The text and the emitted value are still the string you gave.
- WColorPickHsv, WColorSelectPanelHsva and WColorSelectPanel (after 2.5.123), `input`: it is no longer emitted while the component is calculating what to draw, so the function that handles it may read and write the same reactive data. Before, four or more of them on one page that shared one list made Vue report an infinite update loop and emit hundreds of times. The number and the content of the events of a single component do not change. A `value` of WColorSelectPanelHsva that is a colour name, for example `'red'`, no longer makes Vue report an infinite update loop when the component is mounted, and it is the same colour as in the other colour components (`'red'` is `#f44336`; use `'#ff0000'` for pure red).
- WColorPickHsv, WColorPickHue, WColorPickHexagon, WColorPickHexagonGray, WColorPickStripe, WColorSelectPanel, WColorSelectPanelBlock and WColorSelectPanelHsva (after 2.5.123), a colour that can not be read, for example an empty string while the data is still loading: the component shows its default colour, does not emit `input` by itself, and follows as soon as a colour that can be read is given. Before, Vue reported an error and the component was not drawn; the panels stayed empty even after a valid colour was given.
- WPanelScrolly (after 2.5.123), `viewHeightMax`: removed. It never had an effect: the height of the visible area is the height of the outer element, which your page sets. Please remove it from your templates; if it is still given, it only appears as an HTML attribute. `viewHeightMax` of the other components does not change.

## Testing

`npm test` runs the unit tests and the browser tests. The browser tests start Chromium only through [w-playwright](https://www.npmjs.com/package/w-playwright) (a devDependency, `import wpw from 'w-playwright'`); this package depends on neither `playwright` nor `playwright-core` directly. They use Playwright's managed headless shell, so Google Chrome does not need to be installed.

- **Browser installation**: the first browser launch downloads the headless shell that matches the `playwright-core` version pinned by w-playwright (`autoInstall: true`). To install it beforehand, call `await wpw.ensureChromium()`; do not use `npx playwright install` (a different Playwright version in the dependency tree could download a different browser build).
- **Offline**: copy the Playwright browsers folder (on Windows `%LOCALAPPDATA%\ms-playwright`, the `chromium_headless_shell-*` folder of the pinned version) to the target machine and point the environment variable `PLAYWRIGHT_BROWSERS_PATH` to it. Set it before the tests start (Playwright reads it when it is loaded).
- **Launch arguments added by w-playwright**: every launch carries exactly one `--disable-features` argument (Playwright's default list plus `AutofillAiWalletPrivatePasses`, plus anything the caller adds). On Windows, Chromium 153 and later checks the current user's password once for every new browser root process with an invalid password, and 10 such failures within 10 minutes lock the account; disabling `AutofillAiWalletPrivatePasses` avoids it. Chromium uses only the last `--disable-features`, so w-playwright removes Playwright's own default one and sends a single merged list.
- **Unsupported environment variables**: `PWDEBUG` (inspector mode) and `SELENIUM_REMOTE_URL` make w-playwright refuse to launch (`E_ENV`), because they bypass the merged argument list.

## Documentation
To view documentation or get support, visit [docs](https://yuda-lyu.github.io/w-component-vue/global.html).
