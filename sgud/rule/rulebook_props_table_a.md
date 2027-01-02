# 規則帳本:數值屬性之分類表(`WBadge`～`WPanelDivideHorizontalTriple`)

本檔由 `rulebook_props.md` 於 2026-12-30 續拆(只搬移,標題與內容不變),索引見 `rulebook.md`.內文之「本檔」「上節」「下表」等為拆分前之說法.

以下各條原在 〈二十三、屬性之數值讀取〉 之下.

### 23.6 全部數值屬性之分類(2026-12-28;516 個)

以程式列出宣告型別含 `Number` 之全部屬性,再逐一判讀用途。轉傳給子元件者追到末端,依末端歸類。

| 類 | 定義 | 個數 |
|---|---|---|
| 甲 | 用於運算、比較、計次、陣列長度、計時,或傳給不只組成 CSS 之函數 | 276,全數已套用(本輪 147,前輪或原有 129);未套用 0 |
| 乙 | 只組成單一 CSS 值或圖示尺寸 | 229(已套用 39;未套用 190,已知限制,見 23.5) |
| 不適用 | 顯示或輸入之內容,不是設定 | 11 |

轉傳而兩端宣告預設不同者,甲類 0 個(不同者無效時會取到子元件之預設)。甲類各屬性之無效值與執行中改變,由 `unit-invalidProps`(`PARAMS`,以及須開彈窗、拖曳、打字才看得到者之各案)、`unit-invalidNumber`(比例、`value` 與其上下限)守住;另有兩處:`WImageCascading.numParallel` 在 `e2e-imageCascading`,`WTooltip` 之觸控毫秒在 `unit-buildPopperTrigger`(只驗部分無效值,換算與 `transitionTime` 為同一函數)。

| 元件 | 屬性 | 預設 | 類 | 處置 |
|---|---|---|---|---|
| `WBadge` | `text` | `''` | 不適用 | 顯示或輸入之內容 |
| `WBadge` | `borderRadius` | `10` | 乙 | 未套用 |
| `WBadge` | `borderWidth` | `1` | 乙 | 未套用 |
| `WButtonChip` | `iconSize` | `22` | 乙 | 未套用:圖示尺寸與等高之最小高度 |
| `WButtonChip` | `prog` | `null` | 甲 | 已套用(前輪或原有):計算前以 `numOr` 換算,無效者不顯示進度 |
| `WButtonChip` | `borderRadius` | `30` | 乙 | 未套用:各角圓角 |
| `WButtonChip` | `tooltipBorderRadius` | `4` | 乙 | 已套用(前輪):轉傳至 `WTooltip.borderRadius` |
| `WButtonChip` | `shiftLeft` | `0` | 甲 | 已套用(前輪或原有):由 `parseSpace` 換算,無效者為 0 |
| `WButtonChip` | `shiftRight` | `0` | 甲 | 已套用(前輪或原有):由 `parseSpace` 換算,無效者為 0 |
| `WButtonCircle` | `iconSize` | `22` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WButtonCircle` | `borderRadius` | `'50%'` | 乙 | 已套用(前輪):只組成一個 CSS 值,前輪已以 `lenOr` 或 `numOr` 換算 |
| `WButtonCircle` | `borderWidth` | `0` | 乙 | 未套用 |
| `WButtonCircle` | `tooltipBorderRadius` | `4` | 乙 | 已套用(前輪):轉傳至 `WTooltip.borderRadius` |
| `WCheckbox` | `iconSize` | `24` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WColorPickAlpha` | `value` | `1` | 甲 | 已套用(前輪或原有):無效者取 `1` |
| `WColorPickAlpha` | `width` | `200` | 甲 | 已套用(本輪):無效者取 `200` |
| `WColorPickAlpha` | `height` | `20` | 甲 | 已套用(本輪):無效者取 `20` |
| `WColorPickAlpha` | `cursorSize` | `7` | 甲 | 已套用(本輪):轉傳,由 `WPickSurface.cursorSize` 換算 |
| `WColorPickHexagon` | `size` | `200` | 甲 | 已套用(本輪):無效者取 `200` |
| `WColorPickHexagonGray` | `size` | `200` | 甲 | 已套用(本輪):無效者取 `200` |
| `WColorPickHexagonGray` | `space` | `5` | 甲 | 已套用(本輪):無效者取 `5` |
| `WColorPickHsv` | `width` | `200` | 甲 | 已套用(本輪):無效者取 `200` |
| `WColorPickHsv` | `height` | `200` | 甲 | 已套用(本輪):無效者取 `200` |
| `WColorPickHsv` | `cursorSize` | `14` | 甲 | 已套用(本輪):無效者取 `14` |
| `WColorPickHue` | `width` | `200` | 甲 | 已套用(本輪):無效者取 `200` |
| `WColorPickHue` | `height` | `20` | 甲 | 已套用(本輪):無效者取 `20` |
| `WColorPickHue` | `cursorSize` | `7` | 甲 | 已套用(本輪):轉傳,由 `WPickSurface.cursorSize` 換算 |
| `WColorPickStripe` | `colorNum` | `10` | 甲 | 已套用(前輪或原有):無效者取 `10` |
| `WColorPickStripe` | `width` | `200` | 乙 | 未套用 |
| `WColorPickStripe` | `height` | `20` | 乙 | 未套用 |
| `WColorSelect` | `panelBorderRadius` | `4` | 乙 | 已套用(前輪):只組成一個 CSS 值,前輪已以 `lenOr` 或 `numOr` 換算 |
| `WColorSelect` | `size` | `200` | 甲 | 已套用(前輪或原有):無效者取 `200` |
| `WColorSelect` | `space` | `10` | 甲 | 已套用(前輪或原有):無效者取 `10` |
| `WColorSelect` | `colorBlockSize` | `20` | 甲 | 已套用(前輪或原有):無效者取 `20` |
| `WColorSelect` | `colorBlockBorderWidth` | `1` | 甲 | 已套用(前輪或原有):轉傳,由 `WColorSelectFlatCore.colorBlockBorderWidth` 換算 |
| `WColorSelect` | `menuIconSize` | `20` | 甲 | 已套用(前輪或原有):轉傳,由 `WColorSelectFlatCore.menuIconSize` 換算 |
| `WColorSelect` | `menuBorderRadius` | `4` | 甲 | 已套用(本輪):轉傳,由 `WColorSelectFlatCore.menuBorderRadius` 換算 |
| `WColorSelect` | `inputBorderRadius` | `4` | 乙 | 未套用:轉傳至 `WColorSelectFlatCore.inputBorderRadius` |
| `WColorSelect` | `inputTextWidth` | `48` | 甲 | 已套用(本輪):轉傳,由 `WColorSelectInput.inputTextWidth` 換算 |
| `WColorSelect` | `inputTextHeight` | `18` | 乙 | 已套用(前輪):轉傳至 `WColorSelectInput.inputTextHeight` |
| `WColorSelect` | `inputLabelWidth` | `12` | 甲 | 已套用(本輪):轉傳,由 `WColorSelectInput.inputLabelWidth` 換算 |
| `WColorSelect` | `barProgHeight` | `4` | 甲 | 已套用(本輪):轉傳,由 `WColorSelectInput.barProgHeight` 換算 |
| `WColorSelect` | `barSliderSize` | `10` | 甲 | 已套用(本輪):轉傳,由 `WColorSelectInput.barSliderSize` 換算 |
| `WColorSelect` | `popupPlacementDist` | `5` | 甲 | 已套用(前輪或原有):無效者取 `5` |
| `WColorSelect` | `btnBorderRadius` | `4` | 乙 | 未套用:轉傳至 `WColorSelectFlatCore.btnBorderRadius` |
| `WColorSelect` | `cmpZIndex` | `2000` | 甲 | 已套用(本輪):轉傳,由 `WPopup.cmpZIndex` 換算 |
| `WColorSelectFlatCore` | `size` | `200` | 甲 | 已套用(前輪或原有):`calcFlatLayout` 之輸入,於其內換算 |
| `WColorSelectFlatCore` | `space` | `10` | 甲 | 已套用(前輪或原有):`calcFlatLayout` 之輸入,於其內換算 |
| `WColorSelectFlatCore` | `colorBlockSize` | `20` | 甲 | 已套用(前輪或原有):`calcFlatLayout` 之輸入,於其內換算 |
| `WColorSelectFlatCore` | `colorBlockBorderWidth` | `1` | 甲 | 已套用(前輪或原有):`calcFlatLayout` 之輸入,於其內換算 |
| `WColorSelectFlatCore` | `menuIconSize` | `20` | 甲 | 已套用(前輪或原有):`calcFlatLayout` 之輸入,於其內換算 |
| `WColorSelectFlatCore` | `menuBorderRadius` | `4` | 甲 | 已套用(本輪):無效者取 `4` |
| `WColorSelectFlatCore` | `inputBorderRadius` | `4` | 乙 | 未套用:輸入框圓角 |
| `WColorSelectFlatCore` | `btnBorderRadius` | `4` | 乙 | 未套用:轉傳至 `WButtonChip.borderRadius` |
| `WColorSelectInput` | `size` | `200` | 甲 | 已套用(本輪):無效者取 `200` |
| `WColorSelectInput` | `menuBorderRadius` | `4` | 乙 | 未套用:轉傳至 `WGroupChipRadio.borderRadius` |
| `WColorSelectInput` | `inputBorderRadius` | `4` | 乙 | 未套用:轉傳至 `WText.borderRadius` |
| `WColorSelectInput` | `inputTextWidth` | `48` | 甲 | 已套用(本輪):無效者取 `48` |
| `WColorSelectInput` | `inputTextHeight` | `18` | 乙 | 已套用(前輪):轉傳至 `WText.height` |
| `WColorSelectInput` | `inputLabelWidth` | `12` | 甲 | 已套用(本輪):無效者取 `12` |
| `WColorSelectInput` | `barProgHeight` | `4` | 甲 | 已套用(本輪):轉傳,由 `WSlider.progHeight` 換算 |
| `WColorSelectInput` | `barSliderSize` | `10` | 甲 | 已套用(本輪):無效者取 `10` |
| `WColorSelectPanel` | `size` | `200` | 甲 | 已套用(本輪):轉傳,由 `WColorSelectPanelBlock.size` 換算 |
| `WColorSelectPanel` | `space` | `10` | 乙 | 未套用 |
| `WColorSelectPanelBlock` | `size` | `200` | 甲 | 已套用(本輪):無效者取 `200` |
| `WColorSelectPanelBlock` | `spaceGray` | `5` | 甲 | 已套用(本輪):無效者取 `5` |
| `WColorSelectPanelBlock` | `spaceAlpha` | `8` | 甲 | 已套用(本輪):無效者取 `8` |
| `WColorSelectPanelHsva` | `size` | `200` | 甲 | 已套用(本輪):無效者取 `200` |
| `WColorSelectPanelHsva` | `space` | `10` | 甲 | 已套用(本輪):無效者取 `10` |
| `WConfirm` | `contentIconSize` | `40` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WConfirm` | `minWidth` | `200` | 乙 | 未套用:轉傳至 `WDialog.minWidth` |
| `WConfirm` | `maxWidth` | `500` | 甲 | 已套用(本輪):無效者取 `500` |
| `WDialog` | `dialogZIndex` | `2000` | 甲 | 已套用(本輪):無效者取 `2000` |
| `WDialog` | `minWidth` | `200` | 乙 | 未套用 |
| `WDialog` | `maxWidth` | `1000` | 甲 | 已套用(本輪):無效者取 `1000` |
| `WDialog` | `ratioHeightMax` | `0.9` | 甲 | 已套用(前輪或原有):無效者取 `0.9` |
| `WDialog` | `panelBorderRadius` | `4` | 乙 | 未套用 |
| `WDialog` | `headerHeight` | `56` | 甲 | 已套用(本輪):無效者取 `56` |
| `WDrawer` | `drawerWidth` | `200` | 甲 | 已套用(本輪):無效者取 `200` |
| `WDrawer` | `drawerWidthMin` | `null` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WDrawer` | `drawerWidthMax` | `null` | 甲 | 已套用(前輪或原有):無效者取 `vo.getPanelEffWidth(` |
| `WDrawer` | `overlayOpacity` | `0.45` | 乙 | 已套用(2027-01-02):無效者取 `0.45` |
| `WDrawer` | `drawerZIndex` | `1000` | 甲 | 已套用(本輪):無效者取 `1000` |
| `WDrawer` | `drawerBarSize` | `2` | 甲 | 已套用(本輪):無效者取 `2` |
| `WDrawer` | `drawerBarBorderSize` | `3` | 甲 | 已套用(本輪):無效者取 `3` |
| `WDrawer` | `switchWidth` | `340` | 甲 | 已套用(前輪或原有):無效者取 `340` |
| `WDropfiles` | `timeTransition` | `0.3` | 乙 | 未套用 |
| `WDropfiles` | `borderRadius` | `6` | 乙 | 未套用 |
| `WDropfiles` | `borderWidth` | `1` | 乙 | 未套用 |
| `WDynamicList` | `viewHeightMax` | `400` | 甲 | 已套用(前輪或原有):無效者取 `400` |
| `WDynamicList` | `itemMinHeight` | `24` | 甲 | 已套用(前輪或原有):無效者取 `24` |
| `WDynamicList` | `itemsPreload` | `5` | 甲 | 已套用(前輪或原有):無效者取 `5` |
| `WExplorer` | `treeWidth` | `250` | 甲 | 已套用(本輪):無效者取 `250` |
| `WExplorer` | `treeWidthMin` | `null` | 甲 | 已套用(前輪或原有):轉傳,由 `WDrawer.drawerWidthMin` 換算 |
| `WExplorer` | `treeWidthMax` | `null` | 甲 | 已套用(前輪或原有):轉傳,由 `WDrawer.drawerWidthMax` 換算 |
| `WExplorer` | `treeDefItemHeight` | `30` | 甲 | 已套用(前輪或原有):無效者取 `30` |
| `WExplorer` | `treeDefaultDisplayLevel` | `null` | 甲 | 已套用(前輪或原有):轉傳,由 `WTree.defaultDisplayLevel` 換算 |
| `WExplorer` | `treeIndent` | `0.7` | 甲 | 已套用(本輪):無效者取 `0.7` |
| `WExplorer` | `treeFolderIconSize` | `20` | 乙 | 未套用:圖示尺寸,另交給 slot |
| `WExplorer` | `treeDrawerBarSize` | `2` | 甲 | 已套用(本輪):轉傳,由 `WDrawer.drawerBarSize` 換算 |
| `WExplorer` | `treeToggleIconSize` | `24` | 甲 | 已套用(本輪):無效者取 `24` |
| `WExplorer` | `lineBetweenPathAndListWidth` | `1` | 乙 | 未套用 |
| `WExplorer` | `listDefItemHeight` | `30` | 乙 | 未套用 |
| `WExplorer` | `listItemIconSize` | `22` | 乙 | 未套用:圖示尺寸,另交給 slot |
| `WExplorer` | `btnDisplayTreeIconSize` | `20` | 甲 | 已套用(本輪):無效者取 `20` |
| `WExplorer` | `pathSepIconSize` | `18` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WExplorer` | `dgTextDisabledPaddingLeft` | `15` | 乙 | 未套用:轉傳至 `WTree.dgTextDisabledPaddingLeft` |
| `WExplorer` | `dgPreviewOpacity` | `1` | 甲 | 已套用(本輪):轉傳,由 `WTree.dgPreviewOpacity` 換算 |
| `WExplorer` | `dgPreviewDisabledOpacity` | `1` | 甲 | 已套用(本輪):轉傳,由 `WTree.dgPreviewDisabledOpacity` 換算 |
| `WExplorer` | `dgPreviewBorderWidth` | `0` | 甲 | 已套用(本輪):轉傳,由 `WTree.dgPreviewBorderWidth` 換算 |
| `WExplorer` | `operatePanelWidth` | `170` | 乙 | 未套用:轉傳至 `WTree.operatePanelWidth` |
| `WExplorer` | `operatePanelHeight` | `null` | 甲 | 已套用(前輪或原有):轉傳,由 `WTree.operatePanelHeight` 換算 |
| `WExplorer` | `operateItemHeight` | `42` | 甲 | 已套用(前輪或原有):轉傳,由 `WTree.operateItemHeight` 換算 |
| `WExplorer` | `operateItemIconSize` | `22` | 乙 | 未套用:轉傳至 `WTree.operateItemIconSize` |
| `WExplorer` | `editorRenameCancelBtnIconSize` | `22` | 乙 | 未套用:轉傳至 `WTree.editorRenameCancelBtnIconSize` |
| `WExplorer` | `editorRenameSaveBtnIconSize` | `22` | 乙 | 未套用:轉傳至 `WTree.editorRenameSaveBtnIconSize` |
| `WGroupBaggage` | `connLineZoneWidth` | `120` | 甲 | 已套用(前輪或原有):無效者取 `120` |
| `WGroupBaggage` | `connLineWidth` | `1` | 乙 | 未套用 |
| `WGroupBaggage` | `tagDistBetweenTopAndBaseline` | `24` | 甲 | 已套用(本輪):無效者取 `24` |
| `WGroupBaggage` | `tagBorderRadius` | `4` | 乙 | 未套用 |
| `WGroupBaggage` | `tagBorderWidth` | `1` | 乙 | 未套用 |
| `WGroupBaggage` | `contentShiftTopFromBaseline` | `11` | 甲 | 已套用(本輪):無效者取 `11` |
| `WGroupBaggage` | `contentBorderRadius` | `4` | 乙 | 未套用 |
| `WGroupBaggage` | `contentBorderWidth` | `1` | 乙 | 未套用 |
| `WGroupChipCheck` | `iconSize` | `22` | 乙 | 未套用:轉傳至 `WButtonChip.iconSize` |
| `WGroupChipCheck` | `borderRadius` | `30` | 乙 | 未套用:轉傳至 `WButtonChip.borderRadius` |
| `WGroupChipCheck` | `tooltipBorderRadius` | `4` | 乙 | 已套用(前輪):轉傳至 `WButtonChip.tooltipBorderRadius` |
| `WGroupChipCheck` | `shiftLeft` | `0` | 甲 | 已套用(本輪):無效者取 `0` |
| `WGroupChipCheck` | `shiftRight` | `0` | 甲 | 已套用(本輪):無效者取 `0` |
| `WGroupChipCheck` | `groupShift` | `5` | 甲 | 已套用(本輪):無效者取 `5` |
| `WGroupChipRadio` | `iconSize` | `22` | 乙 | 未套用:轉傳至 `WGroupChipCheck.iconSize` |
| `WGroupChipRadio` | `borderRadius` | `30` | 乙 | 未套用:轉傳至 `WGroupChipCheck.borderRadius` |
| `WGroupChipRadio` | `tooltipBorderRadius` | `4` | 乙 | 已套用(前輪):轉傳至 `WGroupChipCheck.tooltipBorderRadius` |
| `WGroupChipRadio` | `shiftLeft` | `0` | 甲 | 已套用(本輪):轉傳,由 `WGroupChipCheck.shiftLeft` 換算 |
| `WGroupChipRadio` | `shiftRight` | `0` | 甲 | 已套用(本輪):轉傳,由 `WGroupChipCheck.shiftRight` 換算 |
| `WGroupChipRadio` | `groupShift` | `5` | 甲 | 已套用(本輪):轉傳,由 `WGroupChipCheck.groupShift` 換算 |
| `WGroupIconCheck` | `iconSize` | `22` | 乙 | 未套用:轉傳至 `WButtonCircle.iconSize` |
| `WGroupIconCheck` | `borderWidth` | `0` | 乙 | 未套用:轉傳至 `WButtonCircle.borderWidth` |
| `WGroupIconCheck` | `borderRadius` | `4` | 乙 | 已套用(前輪):轉傳至 `WButtonCircle.borderRadius` |
| `WGroupIconCheck` | `seplineWidth` | `1` | 乙 | 未套用 |
| `WGroupIconCheck` | `tooltipBorderRadius` | `4` | 乙 | 已套用(前輪):轉傳至 `WButtonCircle.tooltipBorderRadius` |
| `WGroupIconRadio` | `iconSize` | `22` | 乙 | 未套用:轉傳至 `WGroupIconCheck.iconSize` |
| `WGroupIconRadio` | `borderWidth` | `0` | 乙 | 未套用:轉傳至 `WGroupIconCheck.borderWidth` |
| `WGroupIconRadio` | `borderRadius` | `4` | 乙 | 已套用(前輪):轉傳至 `WGroupIconCheck.borderRadius` |
| `WGroupIconRadio` | `seplineWidth` | `1` | 乙 | 未套用:轉傳至 `WGroupIconCheck.seplineWidth` |
| `WGroupIconRadio` | `tooltipBorderRadius` | `4` | 乙 | 已套用(前輪):轉傳至 `WGroupIconCheck.tooltipBorderRadius` |
| `WGroupTags` | `iconSize` | `22` | 乙 | 未套用:轉傳至 `WButtonChip.iconSize` |
| `WGroupTags` | `borderRadius` | `30` | 乙 | 未套用:轉傳至 `WButtonChip.borderRadius` |
| `WGroupTags` | `shiftLeft` | `0` | 甲 | 已套用(前輪或原有):轉傳,由 `WButtonChip.shiftLeft` 換算 |
| `WGroupTags` | `shiftRight` | `0` | 甲 | 已套用(前輪或原有):轉傳,由 `WButtonChip.shiftRight` 換算 |
| `WGroupTags` | `inputTextWidth` | `150` | 乙 | 未套用 |
| `WIcon` | `sizeOriginal` | `24` | 乙 | 未套用 |
| `WIcon` | `size` | `24` | 乙 | 未套用 |
| `WIcon` | `timeTransition` | `0.15` | 乙 | 未套用 |
| `WIconLoading` | `size` | `48` | 乙 | 未套用 |
| `WImageCascading` | `imageWidth` | `300` | 甲 | 已套用(前輪或原有):無效者取 `300` |
| `WImageCascading` | `imageWidthSoft` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WImageCascading` | `colNum` | `null` | 甲 | 已套用(本輪):以 `numOr` 換算後以 `ispint` 檢查,無效者依寬度自動計算 |
| `WImageCascading` | `space` | `15` | 甲 | 已套用(本輪):無效者取 `15` |
| `WImageCascading` | `numParallel` | `5` | 甲 | 已套用(本輪):無效者取 `5` |
| `WImageLazy` | `width` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WImageLazy` | `height` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WImageLazy` | `ratio` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WImageLazy` | `delay` | `300` | 甲 | 已套用(前輪或原有):無效者取 `300` |
| `WImageLazy` | `numRetryMax` | `10` | 甲 | 已套用(前輪或原有):無效者取 `10` |
| `WInputCheckbox` | `inputSize` | `16` | 甲 | 已套用(本輪):無效者取 `16` |
| `WInputCheckbox` | `inputShiftTop` | `0` | 甲 | 已套用(本輪):無效者取 `0` |
| `WInputRadio` | `inputSize` | `16` | 甲 | 已套用(本輪):轉傳,由 `WInputCheckbox.inputSize` 換算 |
| `WInputRadio` | `inputShiftTop` | `0` | 甲 | 已套用(本輪):轉傳,由 `WInputCheckbox.inputShiftTop` 換算 |
| `WJsonView` | `viewHeightMax` | `400` | 甲 | 已套用(前輪或原有):轉傳,由 `WTree.viewHeightMax` 換算 |
| `WJsonView` | `defaultDisplayLevel` | `null` | 甲 | 已套用(前輪或原有):轉傳,由 `WTree.defaultDisplayLevel` 換算 |
| `WJsonView` | `indent` | `1` | 甲 | 已套用(本輪):轉傳,由 `WTree.indent` 換算 |
| `WJsonView` | `iconSize` | `24` | 甲 | 已套用(本輪):無效者取 `24` |
| `WJsonView` | `defItemHeight` | `24` | 甲 | 已套用(本輪):無效者取 `24` |
| `WJsonView` | `itemsPreload` | `5` | 甲 | 已套用(前輪或原有):轉傳,由 `WTree.itemsPreload` 換算 |
| `WLevelGrade` | `value` | `null` | 甲 | 已套用(前輪或原有):以 `isenum` 檢查,無效者不標示 |
| `WLevelGrade` | `spaceForGrade` | `5` | 乙 | 未套用 |
| `WLevelGrade` | `spaceForText` | `5` | 乙 | 未套用 |
| `WLevelGrade` | `tickDig` | `null` | 甲 | 已套用(本輪):以 `numOr` 換算後以 `isp0int` 檢查,無效者照原值顯示 |
| `WLevelGrade` | `gradeSize` | `18` | 乙 | 未套用 |
| `WLevelGrade` | `arrowSize` | `10` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WListCheck` | `spaceBetweenCheckboxAndContent` | `8` | 乙 | 未套用 |
| `WListCheck` | `itemIconSize` | `18` | 乙 | 未套用:轉傳至 `WListVertical.itemIconSize` |
| `WListCheck` | `itemCheckIconIconSize` | `18` | 乙 | 未套用:轉傳至 `WCheckbox.iconSize` |
| `WListCheck` | `queryBorderRadius` | `30` | 乙 | 未套用:轉傳至 `WText.borderRadius` |
| `WListCheck` | `queryIconSize` | `18` | 乙 | 未套用:轉傳至 `WText.leftIconSize` |
| `WListCheck` | `queryIconShiftOuter` | `0` | 乙 | 未套用:轉傳至 `WText.iconShiftOuter` |
| `WListCheck` | `queryIconShiftInner` | `5` | 乙 | 未套用:轉傳至 `WText.iconShiftInner` |
| `WListCheck` | `queryBottomLineBorderWidth` | `1` | 乙 | 未套用:轉傳至 `WText.bottomLineBorderWidth` |
| `WListCheck` | `queryBottomLineBorderWidthHover` | `1` | 乙 | 未套用:轉傳至 `WText.bottomLineBorderWidthHover` |
| `WListCheck` | `queryBottomLineBorderWidthFocus` | `2` | 乙 | 未套用:轉傳至 `WText.bottomLineBorderWidthFocus` |
| `WListCheck` | `queryHeight` | `28` | 乙 | 已套用(前輪):轉傳至 `WText.height` |
| `WListCheck` | `querySepLineWidth` | `1` | 乙 | 未套用 |
| `WListExpand` | `itemIconSize` | `22` | 乙 | 未套用:轉傳至 `WListExpandItem.iconSize` |
| `WListExpand` | `itemExpansionIconSize` | `18` | 乙 | 未套用:轉傳至 `WListExpandItem.expansionIconSize` |
| `WListExpandItem` | `iconSize` | `22` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WListExpandItem` | `expansionIconSize` | `18` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WListHorizontal` | `space` | `0` | 甲 | 已套用(本輪):無效者取 `0` |
| `WListHorizontal` | `itemBorderRadius` | `0` | 乙 | 未套用:轉傳至 `WListItem.borderRadius` |
| `WListHorizontal` | `itemIconSize` | `22` | 乙 | 未套用:轉傳至 `WListItem.iconSize` |
| `WListHorizontal` | `borderBottomSize` | `2` | 乙 | 未套用 |
| `WListItem` | `borderRadius` | `0` | 乙 | 未套用 |
| `WListItem` | `iconSize` | `22` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WListRadio` | `spaceBetweenCheckboxAndContent` | `8` | 乙 | 未套用:轉傳至 `WListCheck.spaceBetweenCheckboxAndContent` |
| `WListRadio` | `itemIconSize` | `18` | 乙 | 未套用:轉傳至 `WListCheck.itemIconSize` |
| `WListRadio` | `itemCheckIconIconSize` | `18` | 乙 | 未套用:轉傳至 `WListCheck.itemCheckIconIconSize` |
| `WListRadio` | `queryBorderRadius` | `30` | 乙 | 未套用:轉傳至 `WListCheck.queryBorderRadius` |
| `WListRadio` | `queryIconSize` | `18` | 乙 | 未套用:轉傳至 `WListCheck.queryIconSize` |
| `WListRadio` | `queryIconShiftOuter` | `0` | 乙 | 未套用:轉傳至 `WListCheck.queryIconShiftOuter` |
| `WListRadio` | `queryIconShiftInner` | `5` | 乙 | 未套用:轉傳至 `WListCheck.queryIconShiftInner` |
| `WListRadio` | `queryBottomLineBorderWidth` | `1` | 乙 | 未套用:轉傳至 `WListCheck.queryBottomLineBorderWidth` |
| `WListRadio` | `queryBottomLineBorderWidthHover` | `1` | 乙 | 未套用:轉傳至 `WListCheck.queryBottomLineBorderWidthHover` |
| `WListRadio` | `queryBottomLineBorderWidthFocus` | `2` | 乙 | 未套用:轉傳至 `WListCheck.queryBottomLineBorderWidthFocus` |
| `WListRadio` | `queryHeight` | `28` | 乙 | 已套用(前輪):轉傳至 `WListCheck.queryHeight` |
| `WListRadio` | `querySepLineWidth` | `1` | 乙 | 未套用:轉傳至 `WListCheck.querySepLineWidth` |
| `WListVertical` | `itemIconSize` | `22` | 乙 | 未套用:轉傳至 `WListItem.iconSize` |
| `WPanelAvatar` | `avatarOuterPadding` | `15` | 甲 | 已套用(本輪):無效者取 `15` |
| `WPanelAvatar` | `avatarInnerPadding` | `15` | 乙 | 未套用 |
| `WPanelAvatar` | `avatarIconSize` | `60` | 乙 | 未套用:轉傳至 `WIcon.size` |
| `WPanelAvatar` | `avatarBorderWidth` | `1` | 乙 | 未套用 |
| `WPanelAvatar` | `avatarBorderRadius` | `10` | 乙 | 未套用 |
| `WPanelAvatar` | `shiftVFromAvaterCenter` | `20` | 甲 | 已套用(本輪):無效者取 `20` |
| `WPanelAvatar` | `spaceHBetweenAvatarAndHeader` | `20` | 甲 | 已套用(本輪):無效者取 `20` |
| `WPanelAvatar` | `spaceVBetweenHeaderAndContent` | `0` | 甲 | 已套用(本輪):無效者取 `0` |
| `WPanelAvatar` | `headerPadding` | `15` | 乙 | 未套用 |
| `WPanelAvatar` | `sepLineWidth` | `1` | 乙 | 未套用 |
| `WPanelAvatar` | `contentBorderRadius` | `3` | 乙 | 未套用 |
| `WPanelBulge` | `headerBorderRadius` | `0` | 乙 | 未套用 |
| `WPanelBulge` | `contentBorderRadius` | `0` | 乙 | 未套用 |
| `WPanelBulge` | `contentPadding` | `0` | 乙 | 已套用(前輪):只組成一個 CSS 值,前輪已以 `lenOr` 或 `numOr` 換算 |
| `WPanelDivideHorizontal` | `ratio` | `0.5` | 甲 | 已套用(前輪或原有):無效者取 `0.5` |
| `WPanelDivideHorizontal` | `ratioMin` | `0` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WPanelDivideHorizontal` | `ratioMax` | `1` | 甲 | 已套用(前輪或原有):無效者取 `1` |
| `WPanelDivideHorizontal` | `leftWidthMin` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WPanelDivideHorizontal` | `leftWidthMax` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WPanelDivideHorizontal` | `rightWidthMin` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WPanelDivideHorizontal` | `rightWidthMax` | `null` | 甲 | 已套用(前輪或原有):無效者取 `null` |
| `WPanelDivideHorizontal` | `barSize` | `2` | 甲 | 已套用(本輪):無效者取 `2` |
| `WPanelDivideHorizontal` | `barBorderSize` | `3` | 甲 | 已套用(本輪):無效者取 `3` |
| `WPanelDivideHorizontalTriple` | `ratio1` | `1 / 3` | 甲 | 已套用(前輪或原有):無效者取 `1 / 3` |
| `WPanelDivideHorizontalTriple` | `ratio2` | `2 / 3` | 甲 | 已套用(前輪或原有):無效者取 `2 / 3` |
| `WPanelDivideHorizontalTriple` | `ratio1Min` | `0` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WPanelDivideHorizontalTriple` | `ratio1Max` | `1` | 甲 | 已套用(前輪或原有):無效者取 `1` |
| `WPanelDivideHorizontalTriple` | `ratio2Min` | `0` | 甲 | 已套用(前輪或原有):無效者取 `0` |
| `WPanelDivideHorizontalTriple` | `ratio2Max` | `1` | 甲 | 已套用(前輪或原有):無效者取 `1` |
| `WPanelDivideHorizontalTriple` | `sectionWidthMin` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideHorizontalTriple` | `sectionWidthMax` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideHorizontalTriple` | `leftWidthMin` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideHorizontalTriple` | `leftWidthMax` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideHorizontalTriple` | `centerWidthMin` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideHorizontalTriple` | `centerWidthMax` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideHorizontalTriple` | `rightWidthMin` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideHorizontalTriple` | `rightWidthMax` | `null` | 甲 | 已套用(前輪或原有):由 `pick` 於計算前換算,無效者不設限 |
| `WPanelDivideHorizontalTriple` | `barSize` | `2` | 甲 | 已套用(本輪):無效者取 `2` |
| `WPanelDivideHorizontalTriple` | `barBorderSize` | `3` | 甲 | 已套用(本輪):無效者取 `3` |
