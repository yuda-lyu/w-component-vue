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
| WColorSelect | [value], [type], [size], [space], [colorBlockSize], [colorBlockBorderWidth], [colorBlockBorderColor], [showColorText], [colorTextColor], [colorTextFontSize], [panelBackgroundColor], [toolBackgroundColor], [menuIconLump], [menuIconHsva], [menuIconEyeDropper], [menuIconColor], [menuIconColorHover], [menuIconColorActive], [menuIconSize], [borderColor], [borderColorHover], [borderColorActive], [menuBorderRadius], [menuTextColor], [menuTextColorHover], [menuTextColorActive], [menuTextFontSize], [menuBackgroundColor], [menuBackgroundColorHover], [menuBackgroundColorActive], [inputBorderRadius], [inputBorderColor], [inputBorderColorHover], [inputBorderColorActive], [inputBackgroundColor], [inputBackgroundColorHover], [inputBackgroundColorActive], [inputTextColor], [inputTextFontSize], [inputTextWidth], [inputTextHeight], [inputLabelWidth], [inputLabelColor], [inputLabelFontSize], [barProgHeight], [barProgColor], [barProgBackgroundColor], [barSliderSize], [barSliderBackgroundColor], [barSliderBackgroundColorHover], [popupPlacementDist], [btnText], [btnRippleColor], [btnPaddingStyle], [btnTextColor], [btnTextColorHover], [btnTextColorActive], [btnTextFontSize], [btnBorderRadius], [btnBackgroundColor], [btnBackgroundColorHover], [btnBackgroundColorActive], [btnShadow], [labelContent], [cmpZIndex], [editable] |  |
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
| WGroupChipCheck | [multiCheck], [items], [value], [keyText], [keyIcon], [keyTooltip], [iconColor], [iconColorHover], [iconColorActive], [iconSize], [textColor], [textColorHover], [textColorActive], [textFontSize], [borderWidth], [borderRadius], [borderRadiusStyle], [borderColor], [borderColorHover], [borderColorActive], [backgroundColor], [backgroundColorHover], [backgroundColorActive], [tooltipBorderRadius], [tooltipPaddingStyle], [tooltipTextFontSize], [tooltipTextColor], [tooltipBackgroundColor], [marginStyle], [shadow], [shadowStyle], [shadowActive], [shadowActiveStyle], [paddingStyle], [shiftLeft], [shiftRight], [group], [groupBorderRadiusStyle], [groupShift], [close], [loading], [loadingColor], [editable] |  |
| WGroupChipRadio | [items], [value], [keyText], [keyIcon], [keyTooltip], [iconColor], [iconColorHover], [iconColorActive], [iconSize], [textColor], [textColorHover], [textColorActive], [textFontSize], [borderWidth], [borderRadius], [borderRadiusStyle], [borderColor], [borderColorHover], [borderColorActive], [backgroundColor], [backgroundColorHover], [backgroundColorActive], [tooltipBorderRadius], [tooltipPaddingStyle], [tooltipTextFontSize], [tooltipTextColor], [tooltipBackgroundColor], [marginStyle], [shadow], [shadowStyle], [shadowActive], [shadowActiveStyle], [paddingStyle], [shiftLeft], [shiftRight], [group], [groupBorderRadiusStyle], [groupShift], [close], [loading], [loadingColor], [editable] |  |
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
| WPanelDivideMulti | [cols], [rows], [layouts], [ratiosX], [ratiosY], [sectionWidthMin], [sectionWidthMax], [sectionHeightMin], [sectionHeightMax], [barColor], [barSize], [barBorderColor], [barBorderSize] | 多切分面板組件，組合兩分割(WPanelDivideHorizontal、WPanelDivideVertical)與三分割(WPanelDivideHorizontalTriple、WPanelDivideVerticalTriple)四組件而成， 事件:update:ratiosX、update:ratiosY、resize |
| WPanelDivideVertical | [ratio], [ratioMin], [ratioMax], [topHeightMin], [topHeightMax], [bottomHeightMin], [bottomHeightMax], [barColor], [barBorderColor], [barSize], [barBorderSize] |  |
| WPanelDivideVerticalTriple | [ratio1], [ratio2], [ratio1Min], [ratio1Max], [ratio2Min], [ratio2Max], [sectionHeightMin], [sectionHeightMax], [topHeightMin], [topHeightMax], [centerHeightMin], [centerHeightMax], [bottomHeightMin], [bottomHeightMax], [barColor], [barSize], [barBorderColor], [barBorderSize] | 三分垂直分割組件，由上、中、下3個分區與2條可拖曳分隔條組成，各分區內容以具名scoped slot(top、center、bottom)帶出，各slot帶出ratio(分區比例)、width(分區寬px)、height(分區高px) 事件:update:ratio1、update:ratio2、resize |
| WPanelLabelItem | [label], [labelWidth], [labelHeight], [labelColor], [labelFontSize], [labelHorizontalAlign], [labelVerticalAlign], [labelShiftTop], [space], [seplines], [floatForItemSub] |  |
| WPanelScale | [scale] |  |
| WPanelScrolly | [viewHeightMax], [scrollTop], [barOpacity], [barOpacityHover] |  |
| WPanelScrollyCore | [viewHeightMax], [scrollTop], [barOpacity], [barOpacityHover] |  |
| WPanelStripe | [hasHeader], [hasFooter], [padding], [borderRadius], [headerBackgroundColor], [contentBackgroundColor], [footerBackgroundColor], [shadow] |  |
| WPickSurface | [width], [height], [cursorSize], [axis], [locLeft], [locTop], [cursorColor], [cursorBorderColor], [editable] | 拾取面，於一個平面上以指標(滑鼠、觸控、觸控筆)挑選一個位置 事件:pick、update:locLeft、update:locTop、pick-end |
| WPopup | [value], [displayType], [cmpZIndex], [isolated], [minWidth], [maxWidth], [autoFitMinWidth], [autoFitMaxWidth], [placement], [placementDistX], [placementDistY], [borderRadius], [textFontSize], [textColor], [backgroundColor], [paddingStyle], [modeHide], [shadow], [shadowStyle], [transitionTime], [labelContent], [editable], [triggerTabindex] | 彈窗本體(teleport至body之.WPopperFix)提供可偵測之state屬性(hidden、opening、opened), 詳見WTooltip, 內層內容淡入與滑入結束才為opened |
| WPopupEditText | [value], [title], [titleColor], [titleFontSize], [contentIcon], [contentIconColor], [contentIconSize], [inputTextColor], [inputTextBottomLineBorderColor], [inputTextBottomLineBorderColorHover], [inputTextBottomLineBorderColorFocus], [saveBtnText], [saveBtnTextColor], [saveBtnTextColorHover], [saveBtnIcon], [saveBtnIconSize], [saveBtnIconColor], [saveBtnIconColorHover], [saveBtnIconRippleColor], [saveBtnBackgroundColor], [saveBtnBackgroundColorHover], [headerBackgroundColor], [contentBackgroundColor], [footerBackgroundColor], [minWidthForValue], [minWidthForPopup], [labelContent], [cmpZIndex] |  |
| WProgressBar | [value], [decimal], [title], [titleTextColor], [titleTextFontSize], [height], [borderRadius], [progColor], [progBackgroundColor], [iconSize], [iconWaiting], [iconFinish], [iconWaitingColor], [iconFinishColor], [enableIconWaiting], [enableIconFinish], [valueTextColor], [valueTextFontSize], [enableContinuous], [continuousIncrease], [continuousPeriod] |  |
| WProgressCircle | [text], [value], [color], [trackColor], [size], [width], [textColor], [tooltip], [tooltipBorderRadius], [tooltipPaddingStyle], [tooltipTextFontSize], [tooltipTextColor], [tooltipBackgroundColor] |  |
| WSegmentsVertical | [items], [width], [height], [paddingStyle], [keyValueStart], [keyValueEnd], [keyText], [valueMin], [valueMax], [title], [titleColor], [titleFontSize], [titleShift], [alignStart], [alignEnd], [funFormatTickValue], [axisColor], [tickColor], [tickSize], [tickLabelColor], [tickLabelFontSize], [segmentWithPopup], [segmentBackgroundType], [segmentBackgroundImage], [funSegmentBackgroundImage], [segmentBackgroundImageSize], [segmentBackgroundColor], [funSegmentBackgroundColor], [segmentBorderColor], [funSegmentBorderColor], [segmentSize], [segmentCanClick], [textWithPopup], [textFontSize], [textColor], [textBackgroundColor], [textTriangularSize], [textTriangularRatio], [textShift], [textCanClick], [labelContentForSegment], [labelContentForText], [cmpZIndex] |  |
| WShellBottomLine | [borderWidth], [borderColor], [borderColorHover], [borderColorFocus], [borderWidthHover], [borderWidthFocus], [focused] |  |
| WShellEllipse | [paddingStyle], [borderWidth], [borderRadius], [backgroundColor], [backgroundColorHover], [backgroundColorFocus], [borderColor], [borderColorHover], [borderColorFocus], [shadow], [leftIcon], [leftIconSize], [leftIconColor], [leftIconColorHover], [leftIconColorFocus], [leftIconTooltip], [rightIcon], [rightIconSize], [rightIconColor], [rightIconColorHover], [rightIconColorFocus], [rightIconTooltip], [iconShiftOuter], [iconShiftInner], [tooltipBorderRadius], [tooltipPaddingStyle], [tooltipTextFontSize], [tooltipTextColor], [tooltipBackgroundColor], [verticalAlign], [editable], [hovered], [focused] |  |
| WSlider | [value], [valueMin], [valueMax], [valueStep], [valueDecimal], [progBorderRadius], [progHeight], [progColor], [progColorDisabled], [progBackgroundColor], [progBackgroundColorDisabled], [sliderSize], [sliderBackgroundColor], [sliderBackgroundColorHover], [sliderBackgroundColorDisabled], [cmpZIndex], [tooltipPlacementDist], [tooltipBorderRadius], [tooltipTextFontSize], [tooltipTextColor], [tooltipBackgroundColor], [editable] |  |
| WSwitch | [value], [text], [textColor], [textColorHover], [textFontSize], [switchSize], [checkedSwitchCircleColor], [checkedSwitchCircleColorHover], [checkedSwitchCircleColorDisabled], [uncheckedSwitchCircleColor], [uncheckedSwitchCircleColorHover], [uncheckedSwitchCircleColorDisabled], [checkedSwitchBarColor], [checkedSwitchBarColorHover], [checkedSwitchBarColorDisabled], [uncheckedSwitchBarColor], [uncheckedSwitchBarColorHover], [uncheckedSwitchBarColorDisabled], [editable] |  |
| WText | [paddingStyle], [borderRadius], [shadow], [type], [funVerify], [value], [textFontSize], [textColor], [textAlign], [leftIcon], [leftIconSize], [leftIconColor], [leftIconColorHover], [leftIconColorFocus], [leftIconTooltip], [rightIcon], [rightIconSize], [rightIconColor], [rightIconColorHover], [rightIconColorFocus], [rightIconTooltip], [iconShiftOuter], [iconShiftInner], [backgroundColor], [backgroundColorHover], [backgroundColorFocus], [borderColor], [borderColorHover], [borderColorFocus], [bottomLineBorderColor], [bottomLineBorderColorHover], [bottomLineBorderColorFocus], [bottomLineBorderWidth], [bottomLineBorderWidthHover], [bottomLineBorderWidthFocus], [placeholder], [height], [password], [editable], [focused] |  |
| WTextarea | [paddingStyle], [borderRadius], [shadow], [value], [textFontSize], [textColor], [textAlign], [leftIcon], [leftIconSize], [leftIconColor], [leftIconColorHover], [leftIconColorFocus], [leftIconTooltip], [rightIcon], [rightIconSize], [rightIconColor], [rightIconColorHover], [rightIconColorFocus], [rightIconTooltip], [iconShiftOuter], [iconShiftInner], [backgroundColor], [backgroundColorHover], [backgroundColorFocus], [borderColor], [borderColorHover], [borderColorFocus], [bottomLineBorderColor], [bottomLineBorderColorHover], [bottomLineBorderColorFocus], [bottomLineBorderWidth], [bottomLineBorderWidthHover], [bottomLineBorderWidthFocus], [placeholder], [height], [verticalAlign], [editable], [focused] |  |
| WTextareaCore | [value], [textFontSize], [textColor], [textAlign], [placeholder], [height], [editable], [focused] |  |
| WTextCore | [type], [funVerify], [value], [textFontSize], [textColor], [textAlign], [placeholder], [height], [password], [editable], [focused] |  |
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
| WTooltip | [mode], [value], [displayType], [cmpZIndex], [isolated], [minWidth], [maxWidth], [autoFitMinWidth], [autoFitMaxWidth], [placement], [placementDistX], [placementDistY], [borderRadius], [textFontSize], [textColor], [backgroundColor], [paddingStyle], [modeHide], [shadow], [shadowStyle], [transitionTime], [labelContent], [editable], [triggerTabindex], [touchLongPress], [touchLongPressTime], [touchHideTime] | 浮層本體(teleport至body之.WPopperFix)提供可偵測之state屬性(語彙同WDrawer), 供使用端與e2e判斷浮層是否已靜止, 以此為基礎之組件(WPopup、WTextSelect、WTextSuggest、WTimeday、WColorSelect等)一併提供, WSlider提示自建.WPopperFix且無過場, 不提供: |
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

- **WDrawer**: `value` becomes true -> `opening` -> `opened`; false -> `hiding` -> `hidden`. When `value` changes again before an earlier change has taken effect (for example set to true on mount and to false right after), overlapping changes follow the last one: the final state and the overlay match the last `value`.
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

## Breaking changes

### Next release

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
- WPopup, keyboard: when the popup is opened from the keyboard (Enter or Space on the trigger), the focus moves to the first focusable element of the content after the key is released (to the content container itself when there is none), Tab and Shift+Tab cycle inside the content, and closing the popup by any means returns the focus to the trigger layer unless the user has already moved it elsewhere. Before, the focus stayed on the trigger and the content, which is appended to the end of `body`, was only reached after the rest of the page. Popups opened with a mouse, by touch or through `value` are unchanged. This also applies to the components of this package that are built on WPopup (for example WTextSelect, WPopupEditText, WColorSelect and the WTimeday group).

## Testing

`npm test` runs the unit tests and the browser tests. The browser tests start Chromium only through [w-playwright](https://www.npmjs.com/package/w-playwright) (a devDependency, `import wpw from 'w-playwright'`); this package depends on neither `playwright` nor `playwright-core` directly. They use Playwright's managed headless shell, so Google Chrome does not need to be installed.

- **Browser installation**: the first browser launch downloads the headless shell that matches the `playwright-core` version pinned by w-playwright (`autoInstall: true`). To install it beforehand, call `await wpw.ensureChromium()`; do not use `npx playwright install` (a different Playwright version in the dependency tree could download a different browser build).
- **Offline**: copy the Playwright browsers folder (on Windows `%LOCALAPPDATA%\ms-playwright`, the `chromium_headless_shell-*` folder of the pinned version) to the target machine and point the environment variable `PLAYWRIGHT_BROWSERS_PATH` to it. Set it before the tests start (Playwright reads it when it is loaded).
- **Launch arguments added by w-playwright**: every launch carries exactly one `--disable-features` argument (Playwright's default list plus `AutofillAiWalletPrivatePasses`, plus anything the caller adds). On Windows, Chromium 153 and later checks the current user's password once for every new browser root process with an invalid password, and 10 such failures within 10 minutes lock the account; disabling `AutofillAiWalletPrivatePasses` avoids it. Chromium uses only the last `--disable-features`, so w-playwright removes Playwright's own default one and sends a single merged list.
- **Unsupported environment variables**: `PWDEBUG` (inspector mode) and `SELENIUM_REMOTE_URL` make w-playwright refuse to launch (`E_ENV`), because they bypass the merged argument list.

## Documentation
To view documentation or get support, visit [docs](https://yuda-lyu.github.io/w-component-vue/global.html).
