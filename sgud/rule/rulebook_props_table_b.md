# 規則帳本:數值屬性之分類表(`WPanelDivideMulti`～`WTreeIconToggle`)

本檔由 `rulebook_props.md` 於 2026-12-30 續拆(只搬移,標題與內容不變),索引見 `rulebook.md`.內文之「本檔」「上節」「下表」等為拆分前之說法.

以下各條原在 〈§23.6 全部數值屬性之分類〉 之下.

| 元件 | 屬性 | 預設 | 類 | 處置 |
|---|---|---|---|---|
| `WPanelDivideMulti` | `cols` | `1` | 甲 | 已套用(本輪):由 `toCount` 以 `numOr` 換算,無效者為 1;非數字者依 R-PD-COUNT 整個佈局回退 1:1 並提示 |
| `WPanelDivideMulti` | `rows` | `1` | 甲 | 已套用(本輪):同 `cols` |
| `WPanelDivideMulti` | `sectionWidthMin` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WPanelDivideMulti` | `sectionWidthMax` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WPanelDivideMulti` | `sectionHeightMin` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WPanelDivideMulti` | `sectionHeightMax` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WPanelDivideMulti` | `barSize` | `2` | 甲 | 已套用(本輪):無效者取 `2` |
| `WPanelDivideMulti` | `barBorderSize` | `3` | 甲 | 已套用(本輪):無效者取 `3` |
| `WPanelDivideMulti` | `toolbarHeight` | `36` | 乙 | 未套用 |
| `WPanelDivideMulti` | `toolbarSpace` | `10` | 乙 | 未套用 |
| `WPanelDivideVertical` | `ratio` | `0.5` | 甲 | 已套用(前輪或原有):無效者取 `0.5` |
| `WPanelDivideVertical` | `ratioMin` | `0` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WPanelDivideVertical` | `ratioMax` | `1` | 甲 | 已套用(前輪或原有):無效者取 `1` |
| `WPanelDivideVertical` | `topHeightMin` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WPanelDivideVertical` | `topHeightMax` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WPanelDivideVertical` | `bottomHeightMin` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WPanelDivideVertical` | `bottomHeightMax` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WPanelDivideVertical` | `barSize` | `2` | 甲 | 已套用(本輪):無效者取 `2` |
| `WPanelDivideVertical` | `barBorderSize` | `3` | 甲 | 已套用(本輪):無效者取 `3` |
| `WPanelDivideVerticalTriple` | `ratio1` | `1 / 3` | 甲 | 已套用(前輪或原有):無效者取 `1 / 3` |
| `WPanelDivideVerticalTriple` | `ratio2` | `2 / 3` | 甲 | 已套用(前輪或原有):無效者取 `2 / 3` |
| `WPanelDivideVerticalTriple` | `ratio1Min` | `0` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WPanelDivideVerticalTriple` | `ratio1Max` | `1` | 甲 | 已套用(前輪或原有):無效者取 `1` |
| `WPanelDivideVerticalTriple` | `ratio2Min` | `0` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WPanelDivideVerticalTriple` | `ratio2Max` | `1` | 甲 | 已套用(前輪或原有):無效者取 `1` |
| `WPanelDivideVerticalTriple` | `sectionHeightMin` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideVerticalTriple` | `sectionHeightMax` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideVerticalTriple` | `topHeightMin` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideVerticalTriple` | `topHeightMax` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideVerticalTriple` | `centerHeightMin` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideVerticalTriple` | `centerHeightMax` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideVerticalTriple` | `bottomHeightMin` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideVerticalTriple` | `bottomHeightMax` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideVerticalTriple` | `barSize` | `2` | 甲 | 已套用(本輪):無效者取 `2` |
| `WPanelDivideVerticalTriple` | `barBorderSize` | `3` | 甲 | 已套用(本輪):無效者取 `3` |
| `WPanelLabelItem` | `labelWidth` | `null` | 乙 | 已套用(前輪):只組成一個 CSS 值,前輪已以 `lenOr` 或 `numOr` 換算 |
| `WPanelLabelItem` | `labelHeight` | `null` | 乙 | 已套用(前輪):只組成一個 CSS 值,前輪已以 `lenOr` 或 `numOr` 換算 |
| `WPanelLabelItem` | `labelShiftTop` | `0` | 乙 | 未套用 |
| `WPanelLabelItem` | `space` | `0` | 甲 | 已套用(本輪):無效者取 `0` |
| `WPanelScale` | `scale` | `1` | 乙 | 未套用 |
| `WPanelScrolly` | `scrollTop` | `0` | 甲 | 已套用(本輪):轉傳,由 `WPanelScrollyCore.scrollTop` 換算 |
| `WPanelScrolly` | `scrollLeft` | `0` | 甲 | 已套用(本輪):轉傳,由 `WPanelScrollyCore.scrollLeft` 換算 |
| `WPanelScrolly` | `barOpacity` | `0.6` | 乙 | 未套用:轉傳至 `WPanelScrollyCore.barOpacity` |
| `WPanelScrolly` | `barOpacityHover` | `1` | 乙 | 未套用:轉傳至 `WPanelScrollyCore.barOpacityHover` |
| `WPanelScrollyCore` | `viewHeightMax` | `400` | 甲 | 已套用(前輪或原有):無效者取 `400` |
| `WPanelScrollyCore` | `scrollTop` | `0` | 甲 | 已套用(本輪):無效者取 `0` |
| `WPanelScrollyCore` | `scrollLeft` | `0` | 甲 | 已套用(本輪):無效者取 `0` |
| `WPanelScrollyCore` | `barOpacity` | `0.6` | 乙 | 未套用:透明度 |
| `WPanelScrollyCore` | `barOpacityHover` | `1` | 乙 | 未套用:透明度 |
| `WPanelStripe` | `padding` | `20` | 乙 | 未套用 |
| `WPanelStripe` | `borderRadius` | `5` | 乙 | 未套用 |
| `WPickSurface` | `width` | `200` | 甲 | 已套用(本輪):無效者取 `200` |
| `WPickSurface` | `height` | `20` | 甲 | 已套用(本輪):無效者取 `20` |
| `WPickSurface` | `cursorSize` | `7` | 甲 | 已套用(本輪):無效者取 `7` |
| `WPickSurface` | `locLeft` | `0` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WPickSurface` | `locTop` | `0` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WPopup` | `cmpZIndex` | `2000` | 甲 | 已套用(本輪):無效者取 `2000` |
| `WPopup` | `minWidth` | `null` | 乙 | 已套用(前輪):轉傳至 `WTooltip.minWidth` |
| `WPopup` | `maxWidth` | `null` | 乙 | 已套用(前輪):轉傳至 `WTooltip.maxWidth` |
| `WPopup` | `placementDistX` | `0` | 甲 | 已套用(本輪):轉傳,由 `WTooltip.placementDistX` 換算 |
| `WPopup` | `placementDistY` | `5` | 甲 | 已套用(本輪):轉傳,由 `WTooltip.placementDistY` 換算 |
| `WPopup` | `borderRadius` | `4` | 乙 | 已套用(前輪):轉傳至 `WTooltip.borderRadius` |
| `WPopup` | `transitionTime` | `200` | 甲 | 已套用(前輪或原有):無效者取 `200` |
| `WPopup` | `triggerTabindex` | `0` | 甲 | 已套用(前輪或原有):轉傳,由 `WTooltip.triggerTabindex` 換算 |
| `WPopupEditText` | `value` | `''` | 不適用 | 顯示或輸入之內容 |
| `WPopupEditText` | `contentIconSize` | `28` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WPopupEditText` | `saveBtnIconSize` | `22` | 乙 | 未套用:轉傳至 `WButtonChip.iconSize` |
| `WPopupEditText` | `minWidthForValue` | `30` | 乙 | 未套用 |
| `WPopupEditText` | `minWidthForPopup` | `300` | 乙 | 未套用 |
| `WPopupEditText` | `cmpZIndex` | `2000` | 甲 | 已套用(本輪):轉傳,由 `WPopup.cmpZIndex` 換算 |
| `WProgressBar` | `value` | `0` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WProgressBar` | `decimal` | `1` | 甲 | 已套用(本輪):無效者取 `1` |
| `WProgressBar` | `height` | `4` | 乙 | 未套用 |
| `WProgressBar` | `borderRadius` | `5` | 乙 | 未套用 |
| `WProgressBar` | `iconSize` | `20` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WProgressBar` | `continuousIncrease` | `12` | 甲 | 已套用(前輪或原有):無效者取 `12` |
| `WProgressBar` | `continuousPeriod` | `100` | 甲 | 已套用(前輪或原有):無效者取 `100` |
| `WProgressCircle` | `value` | `0` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WProgressCircle` | `size` | `120` | 甲 | 已套用(本輪):無效者取 `120` |
| `WProgressCircle` | `width` | `6` | 甲 | 已套用(本輪):無效者取 `6` |
| `WProgressCircle` | `tooltipBorderRadius` | `4` | 乙 | 已套用(前輪):轉傳至 `WTooltip.borderRadius` |
| `WSegmentsVertical` | `width` | `230` | 甲 | 已套用(本輪):無效者取 `230` |
| `WSegmentsVertical` | `height` | `600` | 甲 | 已套用(本輪):無效者取 `600` |
| `WSegmentsVertical` | `valueMin` | `null` | 甲 | 已套用(前輪或原有):無效者取 `min(vo.vsve` |
| `WSegmentsVertical` | `valueMax` | `null` | 甲 | 已套用(前輪或原有):無效者取 `max(vo.vsve` |
| `WSegmentsVertical` | `titleShift` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WSegmentsVertical` | `tickSize` | `5` | 甲 | 已套用(本輪):無效者取 `5` |
| `WSegmentsVertical` | `segmentSize` | `3` | 甲 | 已套用(本輪):無效者取 `3` |
| `WSegmentsVertical` | `textTriangularSize` | `15` | 甲 | 已套用(本輪):無效者取 `15` |
| `WSegmentsVertical` | `textTriangularRatio` | `1.5` | 甲 | 已套用(本輪):無效者取 `1.5` |
| `WSegmentsVertical` | `textShift` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WSegmentsVertical` | `cmpZIndex` | `2000` | 甲 | 已套用(本輪):轉傳,由 `WPopup.cmpZIndex` 換算 |
| `WShellBottomLine` | `borderWidth` | `1` | 乙 | 未套用:框線寬 |
| `WShellBottomLine` | `borderWidthHover` | `1` | 乙 | 未套用:框線寬 |
| `WShellBottomLine` | `borderWidthFocus` | `2` | 乙 | 未套用 |
| `WShellEllipse` | `borderWidth` | `1` | 乙 | 未套用 |
| `WShellEllipse` | `borderRadius` | `30` | 乙 | 未套用:圓角 |
| `WShellEllipse` | `leftIconSize` | `24` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WShellEllipse` | `rightIconSize` | `24` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WShellEllipse` | `iconShiftOuter` | `-10` | 乙 | 未套用 |
| `WShellEllipse` | `iconShiftInner` | `5` | 乙 | 未套用 |
| `WShellEllipse` | `tooltipBorderRadius` | `4` | 乙 | 已套用(前輪):轉傳至 `WTooltip.borderRadius` |
| `WSlider` | `value` | `0` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WSlider` | `valueMin` | `0` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WSlider` | `valueMax` | `100` | 甲 | 已套用(前輪或原有):無效者取 `100` |
| `WSlider` | `valueStep` | `1` | 甲 | 已套用(前輪或原有):無效者取 `1` |
| `WSlider` | `valueDecimal` | `0` | 甲 | 已套用(本輪):無效者取 `0` |
| `WSlider` | `progBorderRadius` | `5` | 乙 | 未套用 |
| `WSlider` | `progHeight` | `4` | 甲 | 已套用(本輪):無效者取 `4` |
| `WSlider` | `sliderSize` | `20` | 甲 | 已套用(本輪):無效者取 `20` |
| `WSlider` | `cmpZIndex` | `3000` | 乙 | 未套用 |
| `WSlider` | `tooltipPlacementDist` | `5` | 甲 | 已套用(本輪):無效者取 `5` |
| `WSlider` | `tooltipBorderRadius` | `4` | 乙 | 已套用(前輪):只組成一個 CSS 值,前輪已以 `lenOr` 或 `numOr` 換算 |
| `WSwitch` | `switchSize` | `24` | 甲 | 已套用(本輪):無效者取 `24` |
| `WText` | `borderRadius` | `30` | 乙 | 未套用:轉傳至 `WShellEllipse.borderRadius` |
| `WText` | `value` | (必填) | 不適用 | 顯示或輸入之內容 |
| `WText` | `leftIconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.leftIconSize` |
| `WText` | `rightIconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.rightIconSize` |
| `WText` | `iconShiftOuter` | `0` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftOuter` |
| `WText` | `iconShiftInner` | `5` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftInner` |
| `WText` | `bottomLineBorderWidth` | `1` | 乙 | 未套用:轉傳至 `WShellBottomLine.borderWidth` |
| `WText` | `bottomLineBorderWidthHover` | `1` | 乙 | 未套用:轉傳至 `WShellBottomLine.borderWidthHover` |
| `WText` | `bottomLineBorderWidthFocus` | `2` | 乙 | 未套用:轉傳至 `WShellBottomLine.borderWidthFocus` |
| `WText` | `height` | `28` | 乙 | 已套用(前輪):轉傳至 `WTextCore.height` |
| `WTextarea` | `borderRadius` | `4` | 乙 | 未套用:轉傳至 `WShellEllipse.borderRadius` |
| `WTextarea` | `value` | (必填) | 不適用 | 顯示或輸入之內容 |
| `WTextarea` | `leftIconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.leftIconSize` |
| `WTextarea` | `rightIconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.rightIconSize` |
| `WTextarea` | `iconShiftOuter` | `0` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftOuter` |
| `WTextarea` | `iconShiftInner` | `5` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftInner` |
| `WTextarea` | `bottomLineBorderWidth` | `1` | 乙 | 未套用:轉傳至 `WShellBottomLine.borderWidth` |
| `WTextarea` | `bottomLineBorderWidthHover` | `1` | 乙 | 未套用:轉傳至 `WShellBottomLine.borderWidthHover` |
| `WTextarea` | `bottomLineBorderWidthFocus` | `2` | 乙 | 未套用:轉傳至 `WShellBottomLine.borderWidthFocus` |
| `WTextarea` | `height` | `null` | 乙 | 已套用(前輪):轉傳至 `WTextareaCore.height` |
| `WTextareaCore` | `value` | `''` | 不適用 | 顯示或輸入之內容 |
| `WTextareaCore` | `height` | `''` | 乙 | 已套用(前輪):只組成一個 CSS 值,前輪已以 `lenOr` 或 `numOr` 換算 |
| `WTextCore` | `value` | `''` | 不適用 | 顯示或輸入之內容 |
| `WTextCore` | `height` | `''` | 乙 | 已套用(前輪):只組成一個 CSS 值,前輪已以 `lenOr` 或 `numOr` 換算 |
| `WTextInt` | `width` | `70` | 乙 | 未套用:轉傳至 `WTextIntCore.width` |
| `WTextInt` | `borderRadius` | `30` | 乙 | 未套用:轉傳至 `WShellEllipse.borderRadius` |
| `WTextInt` | `value` | `0` | 不適用 | 輸入框之內容 |
| `WTextInt` | `valueMax` | `null` | 甲 | 已套用(前輪或原有):轉傳,由 `WTextIntCore.valueMax` 換算 |
| `WTextInt` | `iconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.leftIconSize` |
| `WTextInt` | `iconShiftOuter` | `-10` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftOuter` |
| `WTextInt` | `iconShiftInner` | `5` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftInner` |
| `WTextInt` | `buttonIconSize` | `24` | 乙 | 未套用:轉傳至 `WTextIntCore.buttonIconSize` |
| `WTextIntCore` | `width` | `70` | 乙 | 未套用:寬度 |
| `WTextIntCore` | `value` | `0` | 不適用 | 輸入框之內容 |
| `WTextIntCore` | `valueMax` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WTextIntCore` | `buttonIconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.leftIconSize` |
| `WTextIntCore` | `height` | `28` | 乙 | 已套用(前輪):轉傳至 `WTextCore.height` |
| `WTextSelect` | `borderRadius` | `30` | 乙 | 未套用:轉傳至 `WShellEllipse.borderRadius` |
| `WTextSelect` | `value` | `null` | 不適用 | 顯示或輸入之內容 |
| `WTextSelect` | `leftIconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.leftIconSize` |
| `WTextSelect` | `rightIconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.rightIconSize` |
| `WTextSelect` | `iconShiftOuter` | `-10` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftOuter` |
| `WTextSelect` | `iconShiftInner` | `5` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftInner` |
| `WTextSelect` | `expansionIconSize` | `18` | 乙 | 未套用:轉傳至 `WTextSuggestCore.expansionIconSize` |
| `WTextSelect` | `placementDistX` | `0` | 甲 | 已套用(本輪):轉傳,由 `WTextSuggestCore.placementDistX` 換算 |
| `WTextSelect` | `maxHeight` | `200` | 甲 | 已套用(本輪):轉傳,由 `WTextSuggestCore.maxHeight` 換算 |
| `WTextSelect` | `minWidth` | `null` | 乙 | 已套用(前輪):轉傳至 `WTextSuggestCore.minWidth` |
| `WTextSelect` | `maxWidth` | `null` | 乙 | 已套用(前輪):轉傳至 `WTextSuggestCore.maxWidth` |
| `WTextSelect` | `defItemHeight` | `43` | 甲 | 已套用(本輪):轉傳,由 `WTextSuggestCore.defItemHeight` 換算 |
| `WTextSuggest` | `borderRadius` | `30` | 乙 | 未套用:轉傳至 `WShellEllipse.borderRadius` |
| `WTextSuggest` | `value` | `null` | 不適用 | 顯示或輸入之內容 |
| `WTextSuggest` | `leftIconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.leftIconSize` |
| `WTextSuggest` | `rightIconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.rightIconSize` |
| `WTextSuggest` | `iconShiftOuter` | `-10` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftOuter` |
| `WTextSuggest` | `iconShiftInner` | `5` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftInner` |
| `WTextSuggest` | `expansionIconSize` | `18` | 乙 | 未套用:轉傳至 `WTextSuggestCore.expansionIconSize` |
| `WTextSuggest` | `maxHeight` | `200` | 甲 | 已套用(本輪):轉傳,由 `WTextSuggestCore.maxHeight` 換算 |
| `WTextSuggest` | `minWidth` | `null` | 乙 | 已套用(前輪):轉傳至 `WTextSuggestCore.minWidth` |
| `WTextSuggest` | `maxWidth` | `null` | 乙 | 已套用(前輪):轉傳至 `WTextSuggestCore.maxWidth` |
| `WTextSuggest` | `defItemHeight` | `43` | 甲 | 已套用(本輪):轉傳,由 `WTextSuggestCore.defItemHeight` 換算 |
| `WTextSuggestCore` | `value` | `null` | 不適用 | 顯示或輸入之內容 |
| `WTextSuggestCore` | `height` | `''` | 乙 | 已套用(前輪):轉傳至 `WTextCore.height` |
| `WTextSuggestCore` | `expansionIconSize` | `18` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WTextSuggestCore` | `maxHeight` | `200` | 甲 | 已套用(本輪):無效者取 `200` |
| `WTextSuggestCore` | `minWidth` | `null` | 乙 | 已套用(前輪):轉傳至 `WPopup.minWidth` |
| `WTextSuggestCore` | `maxWidth` | `null` | 乙 | 已套用(前輪):轉傳至 `WPopup.maxWidth` |
| `WTextSuggestCore` | `placementDistX` | `0` | 甲 | 已套用(本輪):轉傳,由 `WPopup.placementDistX` 換算 |
| `WTextSuggestCore` | `placementDistY` | `5` | 甲 | 已套用(本輪):轉傳,由 `WPopup.placementDistY` 換算 |
| `WTextSuggestCore` | `defItemHeight` | `43` | 甲 | 已套用(本輪):無效者取 `43` |
| `WTimeday` | `borderRadius` | `30` | 乙 | 未套用:轉傳至 `WShellEllipse.borderRadius` |
| `WTimeday` | `iconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.leftIconSize` |
| `WTimeday` | `iconShiftOuter` | `-10` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftOuter` |
| `WTimeday` | `iconShiftInner` | `5` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftInner` |
| `WTimeday` | `placementDistX` | `0` | 甲 | 已套用(本輪):轉傳,由 `WTimedayCore.placementDistX` 換算 |
| `WTimeday` | `placementDistY` | `7` | 甲 | 已套用(本輪):轉傳,由 `WTimedayCore.placementDistY` 換算 |
| `WTimedayCore` | `placementDistX` | `0` | 甲 | 已套用(本輪):轉傳,由 `WPopup.placementDistX` 換算 |
| `WTimedayCore` | `placementDistY` | `7` | 甲 | 已套用(本輪):無效者取 `7` |
| `WTimedayRange` | `borderRadius` | `30` | 乙 | 未套用:轉傳至 `WShellEllipse.borderRadius` |
| `WTimedayRange` | `iconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.leftIconSize` |
| `WTimedayRange` | `iconShiftOuter` | `-10` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftOuter` |
| `WTimedayRange` | `iconShiftInner` | `5` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftInner` |
| `WTimedayRange` | `placementDistX` | `0` | 甲 | 已套用(本輪):轉傳,由 `WTimedayRangeCore.placementDistX` 換算 |
| `WTimedayRange` | `placementDistY` | `7` | 甲 | 已套用(本輪):轉傳,由 `WTimedayRangeCore.placementDistY` 換算 |
| `WTimedayRangeCore` | `placementDistX` | `0` | 甲 | 已套用(本輪):轉傳,由 `WTimedayCore.placementDistX` 換算 |
| `WTimedayRangeCore` | `placementDistY` | `7` | 甲 | 已套用(本輪):轉傳,由 `WTimedayCore.placementDistY` 換算 |
| `WTimeminute` | `borderRadius` | `30` | 乙 | 未套用:轉傳至 `WShellEllipse.borderRadius` |
| `WTimeminute` | `hourMin` | `8` | 甲 | 已套用(前輪或原有):轉傳,由 `WTimeminuteCore.hourMin` 換算 |
| `WTimeminute` | `hourMax` | `18` | 甲 | 已套用(前輪或原有):轉傳,由 `WTimeminuteCore.hourMax` 換算 |
| `WTimeminute` | `minuteInter` | `15` | 甲 | 已套用(前輪或原有):轉傳,由 `WTimeminuteCore.minuteInter` 換算 |
| `WTimeminute` | `iconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.leftIconSize` |
| `WTimeminute` | `iconShiftOuter` | `-10` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftOuter` |
| `WTimeminute` | `iconShiftInner` | `5` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftInner` |
| `WTimeminute` | `expansionIconSize` | `18` | 乙 | 未套用:轉傳至 `WTimeminuteCore.expansionIconSize` |
| `WTimeminute` | `placementDistX` | `0` | 甲 | 已套用(本輪):轉傳,由 `WTimeminuteCore.placementDistX` 換算 |
| `WTimeminute` | `placementDistY` | `7` | 甲 | 已套用(本輪):轉傳,由 `WTimeminuteCore.placementDistY` 換算 |
| `WTimeminuteCore` | `hourMin` | `8` | 甲 | 已套用(前輪或原有):無效者取 `8` |
| `WTimeminuteCore` | `hourMax` | `18` | 甲 | 已套用(前輪或原有):無效者取 `18` |
| `WTimeminuteCore` | `minuteInter` | `15` | 甲 | 已套用(前輪或原有):無效者取 `15` |
| `WTimeminuteCore` | `expansionIconSize` | `18` | 乙 | 未套用:轉傳至 `WTextSuggestCore.expansionIconSize` |
| `WTimeminuteCore` | `placementDistX` | `0` | 甲 | 已套用(本輪):轉傳,由 `WTimedayCore.placementDistX` 換算 |
| `WTimeminuteCore` | `placementDistY` | `7` | 甲 | 已套用(本輪):無效者取 `7` |
| `WTimeminuteRange` | `borderRadius` | `30` | 乙 | 未套用:轉傳至 `WShellEllipse.borderRadius` |
| `WTimeminuteRange` | `hourMin` | `8` | 甲 | 已套用(前輪或原有):轉傳,由 `WTimeminuteRangeCore.hourMin` 換算 |
| `WTimeminuteRange` | `hourMax` | `18` | 甲 | 已套用(前輪或原有):轉傳,由 `WTimeminuteRangeCore.hourMax` 換算 |
| `WTimeminuteRange` | `minuteInter` | `15` | 甲 | 已套用(前輪或原有):轉傳,由 `WTimeminuteRangeCore.minuteInter` 換算 |
| `WTimeminuteRange` | `iconSize` | `24` | 乙 | 未套用:轉傳至 `WShellEllipse.leftIconSize` |
| `WTimeminuteRange` | `iconShiftOuter` | `-10` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftOuter` |
| `WTimeminuteRange` | `iconShiftInner` | `5` | 乙 | 未套用:轉傳至 `WShellEllipse.iconShiftInner` |
| `WTimeminuteRange` | `expansionIconSize` | `18` | 乙 | 未套用:轉傳至 `WTimeminuteRangeCore.expansionIconSize` |
| `WTimeminuteRange` | `placementDistX` | `0` | 甲 | 已套用(本輪):轉傳,由 `WTimeminuteRangeCore.placementDistX` 換算 |
| `WTimeminuteRange` | `placementDistY` | `7` | 甲 | 已套用(本輪):轉傳,由 `WTimeminuteRangeCore.placementDistY` 換算 |
| `WTimeminuteRangeCore` | `hourMin` | `8` | 甲 | 已套用(前輪或原有):轉傳,由 `WTimeminuteCore.hourMin` 換算 |
| `WTimeminuteRangeCore` | `hourMax` | `18` | 甲 | 已套用(前輪或原有):轉傳,由 `WTimeminuteCore.hourMax` 換算 |
| `WTimeminuteRangeCore` | `minuteInter` | `15` | 甲 | 已套用(前輪或原有):轉傳,由 `WTimeminuteCore.minuteInter` 換算 |
| `WTimeminuteRangeCore` | `expansionIconSize` | `18` | 乙 | 未套用:轉傳至 `WTimeminuteCore.expansionIconSize` |
| `WTimeminuteRangeCore` | `placementDistX` | `0` | 甲 | 已套用(本輪):轉傳,由 `WTimeminuteCore.placementDistX` 換算 |
| `WTimeminuteRangeCore` | `placementDistY` | `7` | 甲 | 已套用(本輪):轉傳,由 `WTimeminuteCore.placementDistY` 換算 |
| `WTooltip` | `cmpZIndex` | `3000` | 甲 | 已套用(本輪):無效者取 `3000` |
| `WTooltip` | `minWidth` | `null` | 乙 | 已套用(前輪):只組成一個 CSS 值,前輪已以 `lenOr` 或 `numOr` 換算 |
| `WTooltip` | `maxWidth` | `null` | 乙 | 已套用(前輪):只組成一個 CSS 值,前輪已以 `lenOr` 或 `numOr` 換算 |
| `WTooltip` | `placementDistX` | `0` | 甲 | 已套用(本輪):於 `buildPopper` 以 `numOr` 換算,無效者為 0 |
| `WTooltip` | `placementDistY` | `5` | 甲 | 已套用(本輪):於 `buildPopper` 以 `numOr` 換算,無效者為 5 |
| `WTooltip` | `borderRadius` | `4` | 乙 | 已套用(前輪):只組成一個 CSS 值,前輪已以 `lenOr` 或 `numOr` 換算 |
| `WTooltip` | `transitionTime` | `200` | 甲 | 已套用(前輪或原有):毫秒,於 `buildPopper` 以 `numOr` 換算,無效者取宣告預設 |
| `WTooltip` | `triggerTabindex` | `0` | 甲 | 已套用(前輪或原有):以 `Number.isInteger` 檢查,`null` 為不帶,其餘非整數者視同 0 |
| `WTooltip` | `touchLongPressTime` | `700` | 甲 | 已套用(前輪或原有):毫秒,於 `buildPopper` 以 `numOr` 換算,無效者取宣告預設 |
| `WTooltip` | `touchHideTime` | `1500` | 甲 | 已套用(前輪或原有):毫秒,於 `buildPopper` 以 `numOr` 換算,無效者取宣告預設 |
| `WTree` | `viewHeightMax` | `400` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WTree` | `defaultDisplayLevel` | `null` | 甲 | 已套用(前輪或原有):以 `numOr` 換算,無效者全部展開 |
| `WTree` | `indent` | `1` | 甲 | 已套用(本輪):無效者取 `1` |
| `WTree` | `iconSize` | `24` | 甲 | 已套用(本輪):無效者取 `24` |
| `WTree` | `defItemHeight` | `34` | 甲 | 已套用(本輪):無效者取 `34` |
| `WTree` | `itemsPreload` | `5` | 甲 | 已套用(前輪或原有):轉傳,由 `WDynamicList.itemsPreload` 換算 |
| `WTree` | `dgTextDisabledPaddingLeft` | `15` | 乙 | 未套用 |
| `WTree` | `dgPreviewOpacity` | `1` | 甲 | 已套用(本輪):無效者取 `1` |
| `WTree` | `dgPreviewDisabledOpacity` | `1` | 甲 | 已套用(本輪):無效者取 `1` |
| `WTree` | `dgPreviewBorderWidth` | `0` | 甲 | 已套用(本輪):無效者取 `0` |
| `WTree` | `operatePanelWidth` | `150` | 乙 | 未套用 |
| `WTree` | `operatePanelHeight` | `null` | 甲 | 已套用(前輪或原有):無效者取 `''` |
| `WTree` | `operateBtnIconSize` | `22` | 甲 | 已套用(本輪):無效者取 `22` |
| `WTree` | `operateItemHeight` | `42` | 甲 | 已套用(前輪或原有):無效者取 `42` |
| `WTree` | `operateItemIconSize` | `22` | 乙 | 未套用:轉傳至 `WListVertical.itemIconSize` |
| `WTree` | `editorRenameCancelBtnIconSize` | `22` | 乙 | 未套用:轉傳至 `WButtonChip.iconSize` |
| `WTree` | `editorRenameSaveBtnIconSize` | `22` | 乙 | 未套用:轉傳至 `WButtonChip.iconSize` |
| `WTree` | `cmpZIndex` | `2000` | 甲 | 已套用(本輪):轉傳,由 `WPopup.cmpZIndex` 換算 |
| `WTreeIconCheckbox` | `iconSize` | `24` | 甲 | 已套用(本輪):無效者取 `24` |
| `WTreeIconToggle` | `iconSize` | `24` | 甲 | 已套用(本輪):無效者取 `24` |
