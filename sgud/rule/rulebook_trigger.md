# 規則帳本(提示窗與彈窗觸發層)

本檔自 `rulebook.md` 分出(2026-12-19 只搬移,節號與標題不變);索引與本檔之用途見 `rulebook.md`。

## 十一、WTooltip／WPopup 觸發層:tabindex 選項、鍵盤操作、Esc、觸控處理

> 狀態:**生效**(2026-12-17 cv347;2026-12-18 第 2 輪 cv347b 補 `editable` 為 false 之處理,見 R-TRG-EDITABLE;未發布)。來源:Gitea #347(使用端提出;使用者 2026-12-17 裁示擴大範圍,除 tabindex 選項外補齊鍵盤與觸控)。要求:未給新選項者,除下列明定之改變(觸控點選不顯示提示窗、觸控捲動不重判、鍵盤操作、鍵盤焦點外框、`triggerTabindex` 之內部元件傳入)外不變:滑鼠懸停顯示、移出隱藏、滾輪捲動依游標所在處顯示,彈窗以 click 開啟、點外面關閉(滑鼠與觸控)。依據:WAI-ARIA APG tooltip 範式(聚焦顯示、失焦隱藏、Esc 關閉)、WCAG 2.2 SC 1.4.13(可關閉)、MUI Tooltip 之觸控長按(`enterTouchDelay` 700 ms、`leaveTouchDelay` 1500 ms)、`PointerEvent.pointerType`。

### 11.1 單一擁有者與站點全集

- 單一擁有者:觸發層之模板、選項與外框 CSS 在 `src/components/WTooltip.vue`(根下之 `div.WTooltipTrigger`);行為核心(指標類型追蹤、Esc 註冊表、顯示與隱藏之判定、觸控長按)在 `src/js/buildPopper.mjs`;`WPopup.vue` 為薄包裝(`<WTooltip v-bind="{...$props, mode:'popup'}">`),僅宣告並轉傳 `triggerTabindex`。`buildPopper` 於本套件只被 `WTooltip` 呼叫;下游 w-vditor-vue 以自有之 `vo` 呼叫(見 R-TRG-COMPAT)。
- 站點與盤點指令(2026-12-17 實跑;新增站點或改動前先跑,命中 0 或遠多於所列者,是指令寫錯):

| 範圍 | 指令 | 命中 |
|---|---|---|
| 以 WTooltip、WPopup 為底之元件 | `git grep -nE "<(WTooltip\|WPopup)\b" -- "src/components/W*.vue"` | 13 筆、11 檔(WButtonChip 1、WButtonCircle 1、WColorSelect 1、WPopup 1〔包 WTooltip〕、WPopupEditText 1、WProgressCircle 1、WSegmentsVertical 2、WShellEllipse 2、WTextSuggestCore 1、WTimedayCore 1、WTree 1) |
| 傳入 `triggerTabindex` 者 | `git grep -nE ":triggerTabindex=" -- "src/components/W*.vue"` | 3 筆(WButtonCircle、WButtonChip 傳 `null`;WTextSuggestCore 於 select 模式傳 `0`、suggest 模式傳 `null`) |
| 元件內之 Esc 處理(判斷有無衝突) | `git grep -nE "Escape\|keyCode\|\.esc\b\|'Esc'\|\"Esc\"" -- "src/components/W*.vue" "src/js"` | 1 筆(`buildPopper.mjs` 之 Esc 註冊表);其他元件無 Esc 處理,故無衝突 |
| 觸發層之事件綁定(`WTooltip.vue`) | `git grep -nE "@(pointer\|mouse\|focus\|key\|click)\w*=" -- src/components/WTooltip.vue` | 11 筆(`click`、`pointerenter`、`pointerleave`、`mouseenter`、`mouseleave`、`pointerdown`、`pointerup`、`pointercancel`、`focusin`、`focusout`、`keydown`) |
| `buildPopper` 對外新增之觸發層方法 | `git grep -nE "^    ev\.ev\w+ =" -- src/js/buildPopper.mjs` | 10 筆(`evShow`、`evHide` 為既有,新增 `evEnter`、`evLeave`、`evPointerdown`、`evPointerup`、`evFocusin`、`evFocusout`、`evKeydown`;第 2 輪再加 `evEditableOff`) |
| `editable` 轉 false 之收回(R-TRG-EDITABLE) | `git grep -nE "evEditableOff" -- src` | 4 筆(`buildPopper.mjs` 3:說明註解、定義、匯出各 1;`WTooltip.vue` 1:watch `editable` 之呼叫) |
| WShellEllipse 圖示容器之 `tabindex`(無提示文字者之停點) | `git grep -nE ":tabindex=" -- src/components/WShellEllipse.vue` | 2 筆(左、右圖示各 1;有提示文字者不帶,無者為 `0`) |
| window 層字面註冊之監聽 | `git grep -nE "addEventListener\('" -- src/js/buildPopper.mjs` | 6 筆(`keydown` 之 Esc 1;捕獲階段 `pointerdown` 1;既有 `mousemove`、`mousedown`、`mouseup`、`scroll` 各 1);指標類型追蹤以變數 `type` 註冊 `pointerdown`、`pointermove`、`pointerover`、`wheel`(捕獲、passive),不在此指令內,以 `git grep -nE "pointerTrackerTypes\|acquirePointerTracker\|releasePointerTracker\|acquireEsc\|releaseEsc" -- src/js/buildPopper.mjs` 盤(11 筆) |

- 內部元件逐一判定(`triggerTabindex` 傳入與停駐點;停駐點數以 `e2e-tooltipKeyboard` 實量,改前 → 改後):

| 元件 | 觸發內容本身可聚焦? | 傳入 | 理由 | 停駐點(改前 → 改後) |
|---|---|---|---|---|
| WButtonCircle | 是(內層 `div[tabindex=0]`,`keyup.enter`) | `null` | 內層已是停點,觸發層再佔一個即雙停點 | 2 → 1 |
| WButtonChip | 是(內層可點層 `tabindex=0`,關閉鈕同) | `null` | 同上;框層原有之 `tabindex=1` 已於第十二節移除 | 3 → 2(cv347);無關閉鈕者現為 1,有關閉鈕者 2(cv1353);`editable` 為 false 時可點層不佔停點(cv1361) |
| WShellEllipse | 否(兩個圖示) | 傳 `editable?0:null`(cv1361) | 有提示文字之圖示:觸發層為其單一停點,圖示外層 wrapper 不帶 `tabindex`(其 `keyup.enter`、`keydown` 仍留,事件自觸發層冒泡)。無提示文字之圖示:其提示窗 `editable` 為 false,依 R-TRG-EDITABLE 觸發層不佔停點,改由 wrapper 帶 `tabindex="0"` 為單一停點,否則可點之圖示將無法由鍵盤到達。`WShellEllipse` 之 `editable` 為 false 時兩種圖示皆不佔停點(wrapper `:tabindex="(hasXIconTooltop\|\|!editable)?null:0"`、觸發層 `triggerTabindex` 傳 `null`),提示文字仍可由滑鼠移入顯示 | 4 → 2(兩圖示各 1;有無提示文字皆各 1);`editable` 為 false 時 0 |
| WTextSuggestCore | select 模式否、suggest 模式是(輸入框) | select `0`、suggest `null` | select 模式觸發內容為唯讀顯示,需觸發層為停點;suggest 模式輸入框即停點 | WTextSelect 1 → 1;WTextSuggest 2 → 1 |
| WProgressCircle、WColorSelect、WPopupEditText、WTimedayCore、WSegmentsVertical | 否 | 預設 `0` | 觸發內容不可聚焦,觸發層為唯一停點,鍵盤使用者可開啟彈窗(WSegmentsVertical 鍵盤只開啟彈窗,不執行其內層之 `@click`,見 11.4);WProgressCircle 無提示文字時 `editable` 為 false,依 R-TRG-EDITABLE 不佔停點(其本身無可操作內容);WColorSelect 傳入之 `editable` 為 false 時同 | 不變 |
| WTree | 否 | 預設 `0` | 傳 `null` 只會移除鍵盤路徑;其內另有可聚焦元素為既有狀況,不在本輪範圍 | 不變 |

不傳長按(`touchLongPress`):內部元件一律不啟用,理由見 11.4。

### 11.2 規則

| 規則 | 內容 |
|---|---|
| **R-TRG-TABINDEX** | 觸發層 `tabindex` 由 `triggerTabindex`(Number)決定:預設 `0`(與改前相同);`null` 不輸出該屬性;整數照用(含 `-1`、正整數);其餘(非整數、`NaN`、字串、`undefined`)視為 `0`。`WPopup` 同名宣告並以 `$props` 轉傳。不得移除預設 `0`(使用者已裁示保留)。內部元件之傳入以 11.1 表為準,新增元件或改動元件時逐一判定。`editable` 為 false 時一律不輸出該屬性(優先於 `triggerTabindex`,見 R-TRG-EDITABLE)。 |
| **R-TRG-EDITABLE** | `editable` 為 false 時觸發層不佔 Tab 停點、不留顯示(第 2 輪,2026-12-18;`WPopup` 轉傳 `editable`,同):①`WTooltip.vue` 之 `useTriggerTabindex` 於 `!vo.editable` 時回 `null`(不輸出 `tabindex`),優先於 `triggerTabindex`(含 `-1` 與正整數);轉 true 時依 R-TRG-TABINDEX 恢復,**不自動顯示**。②`WTooltip.vue` 之 watch `editable` 於轉 false 時呼叫 `ev.evEditableOff('editable')`:`updateValue`、`triggerEvent`、`evHide` 於不可編輯時皆直接跳出,顯示中者不會自行收回,故由 `evEditableOff` 直接把顯示狀態改回 false、經 `displayPopper` 隱藏(發出 `hide`),並於 `$nextTick` 發出 `input(false)`(`vo.$emit` 與 `ev.emit` 雙發;非 isolated 之外部值才能同步,否則外部值停在 true、日後不變而無法再顯示);同時清除觸控長按之計時與文字選取暫停、鍵盤焦點狀態(`focusVisible`;`escDismissed` 於游標不在觸發層時一併清除,游標仍在則保留,同 `focusout` 之收尾)——焦點留在已被移除 `tabindex` 之觸發層時,`focusout` 於其後一幀才送出(Chromium headless shell 以探針實測:`blur`、`focusout` 於移除後下一幀各送一次;他引擎未驗),不依賴它:送出前(或不送出之引擎)殘留之 `focusVisible` 會使游標離開不隱藏,殘留之 `escDismissed` 使其後聚焦不顯示。③焦點之去向由瀏覽器決定,不移動焦點。④`ev.evEditableOff` 為追加之方法,下游以自有 `vo` 呼叫者不受影響(R-TRG-COMPAT)。內部元件以 `:editable="hasTooltop"` 控制提示文字有無者(WButtonCircle、WButtonChip、WShellEllipse、WProgressCircle),無提示文字即不佔停點;WShellEllipse 之圖示可點,故無提示文字之圖示改由其 wrapper 帶 `tabindex="0"`(見 11.1 表)。 |
| **R-TRG-EDITABLE-STOP** | 自製可點控制項(非 `WTooltip` 觸發層)之停駐點依同一原則:`editable` 為 false 時不輸出 `tabindex`,不佔 Tab 停點;因不在 Tab 序內,鍵盤無從啟動(各啟動函數之停用守衛照舊)。站點全集(2026-12-19 cv1363,排程第 1363 項之 2 甲):`WCheckbox` 根元素、`WButtonCircle` 按鈕層、`WTreeIconCheckbox`、`WTreeIconToggle`、`WButtonChip` 可點層與關閉鈕、`WShellEllipse` 圖示 wrapper(其寫法另含有無提示文字,見上表)。滑鼠與觸控之行為不變(停用者點擊本即不觸發;停用之控制項點擊後焦點不落在其上)。停用之控制項因不帶 `tabindex`,`WButtonChip` 之 `selControl` 另以 class 列出本套件之四種控制項(`.WCheckbox`、`.WButtonCircleBtn`、`.WTreeIconCheckboxBtn`、`.WTreeIconToggleBtn`),使其點擊仍不視為點擊 chip(改前即如此)。新增自製可點控制項且有 `editable` 者一律依此。 |
| **R-TRG-KEY** | 彈窗模式:觸發層 `keydown` 之 `Enter`、空白鍵(`' '`、`'Spacebar'`)僅在 `event.target` 為觸發層本身(`funGetDivTrigger()`)時 `evShow('popup','keydown')` 開啟;空白鍵 `preventDefault`(避免捲動頁面),`Enter` 不 `preventDefault`;帶 `alt`、`ctrl`、`meta` 修飾鍵或輸入法組字中(`isComposing`)不處理;按住之重複事件(`repeat`)仍 `preventDefault` 但不再開啟(cv1361:清單項目按住選取後焦點交回觸發層,重複事件會再次開啟)。觸發層內之按鈕等照舊由其 `click` 冒泡開啟,不得重複開啟(`target` 非觸發層即不處理)。提示窗模式不處理 `keydown`。 |
| **R-TRG-FOCUS** | 提示窗模式:`focusin` 時僅在 `e.target.matches(':focus-visible')`(鍵盤操作;不支援之瀏覽器視為否)為真才顯示(記 `focusVisible`);滑鼠點擊取得焦點不顯示。`focusout` 時 `relatedTarget` 在觸發層內(焦點於觸發層內移動)不處理;否則清 `focusVisible`,游標仍在觸發層(`hover`)時維持顯示,否則隱藏。鍵盤焦點所致之顯示,不因捲動(`windowScroll`)或指標離開而隱藏。 |
| **R-TRG-ESC** | `Esc` 由 `buildPopper` 之模組層單一 `window` `keydown`(冒泡階段)監聽處理,實例以引用計數登錄(首個實例掛上、最後一個銷毀時移除):①`key` 非 `'Escape'`、`'Esc'`,或 `defaultPrevented`,或 `isComposing` 即不處理;②有已顯示之提示窗者,**只關閉全部已顯示之提示窗**後返回;③否則只關閉「最上層」之彈窗(`checkTriggerEff()`,即遞層取消機制判定之最上層);焦點位於該彈窗內容區內時,**先把焦點交回觸發層**(觸發層本身不可聚焦者交給其內第一個可聚焦元素)再關閉。有顯示中之 WDialog 時,②之後改為彈窗與 WDialog 依 z-index 只處理最上層一個(R-KB-DIALOG-ESC)。不 `preventDefault`、不 `stopPropagation`。Esc 關閉提示窗後,游標或焦點仍在觸發層上時不再自動重新顯示(`escDismissed`),游標與焦點皆離開後解除。 |
| **R-TRG-OUTLINE** | 觸發層 `class="WTooltipTrigger"` 之 scoped CSS:`outline: none`;`:focus-visible` 時 `outline: 2px solid #1e88e5; outline-offset: 1px`(本套件焦點色,實量 `rgb(30, 136, 229)`)。滑鼠點擊取得焦點不出現外框,鍵盤聚焦出現。不再以內聯樣式設 `outline`(內聯會壓過 `:focus-visible`)。`outline: none` 於 Chromium 下不可觀察(其使用者代理樣式只對 `:focus-visible` 畫環),保留為不支援 `:focus-visible` 之舊瀏覽器(其使用者代理樣式對 `:focus` 畫環)之後備。 |
| **R-TRG-TOUCH** | 觸控以**逐次指標事件之 `pointerType`** 判斷,不以 `matchMedia`:模組層以引用計數於 `window` 捕獲階段(passive)監聽 `pointerdown`、`pointermove`、`pointerover`、`wheel` 記「最後一次指標類型」(`mouse`、`pen`、`touch`;`wheel` 無 `pointerType`,僅由滾輪或觸控板產生〔觸控螢幕之捲動不產生〕,一律記為 `mouse`,供混合裝置於觸控後改用滾輪捲動時回復滑鼠判斷;最後一個實例銷毀時回 `mouse`)。觸發層 `pointerenter`/`pointerleave` 與 `mouseenter`/`mouseleave` 皆綁 `evEnter`/`evLeave`:有 `pointerType` 者以之為準(`pen` 視同 `mouse`),無者(觸控後瀏覽器補發之滑鼠相容事件)以最後一次指標類型為準;類型為 `touch` 時**不顯示也不隱藏**。`windowScroll` 於最後一次指標為 `touch` 時不依游標座標重判(座標為點擊當下之補發座標),僅隱藏已顯示之提示窗(`focusVisible` 者除外)後返回;為 `mouse`、`pen` 時維持原重判。彈窗之 click 開啟與點外面關閉不變。 |
| **R-TRG-DEDUP** | 真滑鼠進入觸發層時,瀏覽器先送 `pointerenter` 再補送無 `pointerType` 之 `mouseenter`(離開同理),樣板兩者皆綁,故 `evEnter`/`evLeave` 須只處理一次:`_vo.hoverByPointer` 記 `hover` 最近一次是否由帶 `pointerType` 之事件設定;無 `pointerType` 之事件在「`hover` 已為目標值且由指標事件所設」時略過(`evEnter`:`hover` 為真時;`evLeave`:`hover` 為假時)。僅有相容事件者(無前導指標事件之合成滑鼠事件)與指標事件離開後單獨之相容事件照常處理。理由:非 isolated 組件之顯示狀態只在 `$nextTick` 發出 `input` 後由父層寫回,同一工作內 `vo[keyShow]` 未更新,`evShow`/`evHide` 之「已顯示不再顯示」守衛擋不住,同一次進入會發出兩次 `input(true)`。 |
| **R-TRG-LONGPRESS** | 觸控長按為**選用**(`touchLongPress`,Boolean,預設 `false`;`touchLongPressTime` 預設 `700`、`touchHideTime` 預設 `1500`,毫秒,非負有限數字,否則採預設):僅提示窗模式、`editable`、觸控 `pointerdown` 時啟動計時,逾 `touchLongPressTime` 顯示(`evShow('tooltip','longpress')`);放開(`pointerup`、`pointercancel`)時未達即取消,已顯示者於 `touchHideTime` 後隱藏;按下他處(`window` 捕獲 `pointerdown`,目標不在彈出層內)、再次按下、捲動即立刻隱藏。按壓期間以內聯樣式設觸發層 `user-select`、`-webkit-user-select`、`-webkit-touch-callout` 為 `none` 抑制文字選取,結束還原原值(Chromium 中前二者互為別名,須**先全數記錄原值再設值**)。長按連結(`<a href>`)時瀏覽器之連結選單不處理(見 11.4)。 |
| **R-TRG-COMPAT** | 下游以自有 `vo` 呼叫 `buildPopper` 者:新增之 `vo` 鍵(`touchLongPress`、`touchLongPressTime`、`touchHideTime`)一律以 `get` 取、可缺省;`ev` 之新方法為追加。Esc 註冊表與指標類型追蹤對所有呼叫 `buildPopper` 者生效(含下游),其行為依 R-TRG-ESC(不 `preventDefault`、略過 `defaultPrevented`)。 |

### 11.3 規則 → 測試

| 規則 | 測試 | 內容 |
|---|---|---|
| R-TRG-TABINDEX | `e2e-tooltipKeyboard`(`tabindex選項`) | 提示窗與彈窗(WPopup 轉傳)之預設 `0`、`null` 不帶屬性、整數照用、非整數退回 `0`;Tab 可達性(`0`、正整數可達,`-1` 僅程式聚焦,`null` 不可聚焦) |
| R-TRG-TABINDEX(內部元件) | `e2e-tooltipKeyboard`(`內部組件之Tab停駐點`) | 各組件可由 Tab 到達之元素表(WButtonCircle 1、WButtonChip 1〔無關閉鈕〕、WShellEllipse 2、WTextSelect 1、WTextSuggest 1、WPopupEditText 1、WColorSelect 1、WProgressCircle 1)與真鍵盤 Tab 序 |
| R-TRG-EDITABLE | `e2e-tooltipKeyboard`(`editable為false時觸發層不佔Tab停駐點…`、`內部組件於無提示文字或不可編輯時之Tab停駐點`,13 案)、`unit-buildPopperTrigger`(`evEditableOff…`,12 案)、`unit-buildPopper`(`ev` 方法清單含 `evEditableOff`) | e2e:`editable` 為 false 時各變體(提示窗與彈窗之預設、整數、`-1`、`null`)皆無 `tabindex` 屬性、真 Tab 略過;轉回 true 恢復且不自動顯示;焦點在觸發層時轉 false 不留顯示中之提示窗(含游標懸停所致、鍵盤所致、Esc 抑制不外洩);彈窗(鍵盤開啟、滑鼠開啟)轉 false 即收回;非 isolated(`v-model`)之外部值隨之回 false 且可再顯示;`editable` 恆為 true 時各只發出一次 `show`、`hide`;內部元件之停駐點表(無提示文字之 WButtonCircle、WProgressCircle、WShellEllipse 圖示,與 `editable` 為 false 之 WTextSelect、WColorSelect)與 WShellEllipse 無提示文字圖示之 Tab 加 `Enter` 觸發 `click-left`、`click-right`;單元:顯示中收回(提示窗、彈窗各 isolated 與否,發出 `hide` 與一次 `input(false)`)、未顯示或 `editable` 仍為 true 時不處理、重複呼叫只一次、`ev.on('input')` 亦收到一次 `false`、鍵盤焦點狀態(`focusVisible`)與 Esc 抑制(`escDismissed`,游標仍在觸發層時保留)之清除、觸控長按計時與 `user-select` 之還原 |
| R-TRG-EDITABLE-STOP | `e2e-keyboardActivation`(WCheckbox、WButtonCircle、WTreeIconCheckbox、WTreeIconToggle:`editable` 為 false 時非停點、點擊不觸發且焦點不落入、合成 `Space`/`Enter` 不觸發,轉回 true 恢復;觸控點按)、`e2e-buttonChipKeyboard`(可點層與關閉鈕非停點、合成鍵不觸發、轉回 true 恢復、slot 內停用控制項之點擊不觸發 chip)、`e2e-tooltipKeyboard`(WShellEllipse 與內部組件停駐點) |
| R-TRG-KEY | `e2e-tooltipKeyboard`(`鍵盤開啟彈窗`、`內部組件以鍵盤操作`)、`unit-buildPopperTrigger`(鍵盤開啟) | Tab 聚焦後 `Enter` 開啟一次、空白鍵開啟且不捲動、觸發層內按鈕上之 `Enter`/空白鍵僅開啟一次、滑鼠 click 開啟不變;WTextSelect、WPopupEditText 鍵盤開啟與 Esc 關閉;單元層:非觸發層本身之 `target`、修飾鍵、`isComposing`、`Spacebar`、提示窗模式不處理 |
| R-TRG-FOCUS、R-TRG-OUTLINE | `e2e-tooltipKeyboard`(`鍵盤焦點顯示提示窗與焦點輪廓`)、`unit-buildPopperTrigger`(focus-visible) | Tab 聚焦顯示提示窗與外框(`rgb(30, 136, 229)`、`2px solid`)、Tab 離開隱藏;滑鼠點擊取得焦點無外框且游標移出後隱藏;`triggerTabindex=null` 不可聚焦、不顯示外框;彈窗觸發層鍵盤聚焦有外框、滑鼠點擊開啟無外框;單元層:`focusVisible`、`hover`、`escDismissed` 組合 |
| R-TRG-ESC | `e2e-tooltipKeyboard`、`unit-buildPopperTrigger`(Esc) | 彈窗焦點交回觸發層、提示窗 Esc 關閉且焦點與外框仍在;單元層:多彈窗只關最上層、提示窗優先、`defaultPrevented`、`isComposing`、非 Esc 鍵、`destroy` 後不處理 |
| R-TRG-TOUCH | `e2e-tooltipTouch`(`觸控點擊與捲動`、`滑鼠照舊`、`彈窗仍以觸控…`)、`unit-buildPopperTrigger`(指標類型、捲動) | 觸控點擊文字、連結(導覽一次、無殘留提示窗)、WButtonCircle 不顯示提示窗;點擊後觸控捲動不顯示捲動後游標處之列;觸控後改用滑鼠恢復;同一觸控裝置上滑鼠移入移出與滾輪捲動照舊;彈窗觸控開啟與點外面關閉;滑鼠移入某列顯示後改以觸控捲動(`windowScroll` 之觸控分支:隱藏且不依游標座標改顯示他列;滑鼠以合成事件送出,理由見 11.4 末項);合成事件逐一釘住觸發層各個綁定(`pointerenter`/`pointerleave`、`mouseenter`/`mouseleave`、觸控類型之進出不顯示不隱藏);單元層:`pointerType` 三類與無 `pointerType` 之相容事件、`pen` 視同滑鼠、追蹤器引用計數與重設、`wheel` 使混合裝置回復滑鼠判斷(`wheel` 監聽依引用計數掛載與移除) |
| R-TRG-DEDUP | `unit-buildPopperTrigger`(滑鼠進出去重) | 非 isolated 組件:`pointerenter` 後補發之 `mouseenter` 只發一次 `input(true)`、`pointerleave` 後補發之 `mouseleave` 只發一次 `input(false)`;`pen` 同;連續兩輪進出各發一次(去重不殘留);僅有相容事件、指標事件離開後單獨之 `mouseenter`、進入後單獨之 `mouseleave` 照常處理;isolated 組件同樣只處理一次 |
| R-TRG-LONGPRESS | `e2e-tooltipTouch`(`觸控長按`)、`unit-buildPopperTrigger`(長按,假時鐘) | 預設關閉不顯示且不暫停選取;啟用後約 700 ms 顯示、按壓期間 `user-select` 為 `none`、放開後再隱藏;未達 700 ms 不顯示;兩個時間可調;顯示後點他處、捲動立即隱藏;列清單長按只顯示該列;單元層:各計時邊界、再次按下、`pointercancel`、`destroy` 清除、`user-select` 原值還原 |

- 修前紅(2026-12-18 於最終測試檔實測,修前 = HEAD 之 `src`,以 `W_SRC_DIR` 指向其副本;`unit-buildPopperTrigger` 之新 `ev` 方法在修前不存在,該檔以真瀏覽器頁內之普通物件 vo 驅動,修前多數案必紅,但其鑑別力以 `mutcheck` 之變異為準,不以修前紅為鑑別證據):三檔共 112 案(`unit-buildPopperTrigger` 75、`e2e-tooltipTouch` 20、`e2e-tooltipKeyboard` 17)於修前 21 綠 91 紅(依序 15 綠 60 紅、4 綠 16 紅、2 綠 15 紅);綠者為「不得改變」之回歸案(滑鼠懸停與滾輪、彈窗觸控與滑鼠開啟關閉、滑鼠點擊焦點無外框、合成 `mouseenter`/`mouseleave`)與否定案(預設關閉、不啟動、不處理、銷毀後無殘留;修前無新方法,否定斷言空轉為綠,其鑑別力靠 `mutcheck`)。修後三檔全綠(最終樹各單跑 5 次、全套 `npm test` 連跑 3 次皆 639 passing)。
- 修前實量之行為(供對照):觸控點選會顯示提示窗且不隱藏(補發 `mouseenter`,無 `mouseleave`);連結觸發層點選導覽後提示窗殘留;觸控點選後再觸控捲動,顯示游標補發座標處該列之提示窗;鍵盤聚焦不顯示提示窗;觸發層上 `Enter`/空白鍵不開啟彈窗;`Esc` 不關閉;`triggerTabindex` 不存在(恆為 `0`);觸發層任何情況皆無外框。
- 有效性證明:`mutcheck`(`buildPopper.mjs`,以 `unit-buildPopperTrigger` 判殺;候選 439 個,**抽樣 150 個,非全盤**)第一輪殺 114、存活 36,補案(window 監聽生命週期、計時器殘留、Esc 之 `preventScroll`、指標類型優先序等)後重跑殺 17,餘 19 個為等價(初始欄位刪除、預設值變異、無讀取處之引數、不可達之下限夾取,各附可重跑證據);人工變異(自寫驅動器,錨點置換 43 項:`.vue` 40 項加 `windowScroll` 觸控分支 3 項)殺 42、存活 1 為等價(`.WTooltipTrigger { outline: none }`,Chromium 下不可觀察,保留為不支援 `:focus-visible` 舊瀏覽器之後備)。數字與摘要行見 `sgud/state/state.md` 最近一次驗證。
- 第 2 輪(R-TRG-EDITABLE,2026-12-18 實測)修前紅:修前 = 第 1 輪之 `src`(以 `W_SRC_DIR` 指向其副本),最終測試檔 `e2e-tooltipKeyboard` 30 案修前 19 綠 11 紅(新增 13 案中 11 紅;綠 2 案為回歸守門:`editable` 恆為 true 時各只發出一次 `show` 與 `hide`、WShellEllipse 無提示文字圖示之 Tab 加 `Enter`),`unit-buildPopperTrigger` 87 案修前 75 綠 12 紅(新方法 `ev.evEditableOff` 修前不存在)。修後 `e2e-tooltipKeyboard` 30、`unit-buildPopperTrigger` 87、`unit-buildPopper` 15 各單跑 5 次全綠,全套 `npm test` 664 passing(第 1 輪 639 + 新增 25)。
- 第 2 輪有效性證明:`mutcheck`(`buildPopper.mjs`,以 `unit-buildPopperTrigger` 判殺,以 `--at` **限定於新增之 `evEditableOff` 與其匯出行,非全檔**)`killed 11/15 survived 4`;存活 4 個:1 個等價(`displayPopper(from)` 之 `from` 引數,函數本體不讀它)、3 個為 `ev.emit(evNameValue, false)` 之刪除與引數變異,補「回傳物件之 `input` 事件與 `vo.$emit` 同發」一案後重跑殺 3/3。人工變異(錨點置換,`WTooltip.vue`、`WShellEllipse.vue` 與 `buildPopper.mjs` 共 20 項)殺 20/20(最終程式上只跑新增之案亦殺 20/20);`mutcheck` 不產生賦值敘述刪除與 `if` 守門整段刪除之變異,該類改以人工變異補(`feedback` 已記)。以探針實測 Chromium 於 `tabindex` 移除後下一幀送出 `blur` 與 `focusout`(焦點落至 `body`),故 `evEditableOff` 之狀態清除只負責 `focusout` 送出前之空窗與不送出之引擎,不假設瀏覽器不送。

### 11.4 已知限制(文件化,不修)

- 鍵盤開啟之彈窗,焦點移入內容、Tab 循環與關閉後交回,已於第十二節實作(2026-12-18 cv1353);滑鼠、觸控與程式開啟者仍不移焦。
- `WSegmentsVertical` 之觸發內容有自身 `@click`:鍵盤 `Enter`/空白鍵只開啟其彈窗,不執行該 `@click`(R-TRG-KEY 以 `target` 為觸發層本身時才處理,且只呼叫彈窗開啟)。
- 觸發層內含文字輸入框者,滑鼠點擊輸入框即取得焦點且 `:focus-visible` 為真(輸入框恆為真),提示窗於聚焦期間顯示,為 R-TRG-FOCUS 之結果。
- 長按連結(`<a href>`)時瀏覽器顯示其連結選單,不處理;`-webkit-touch-callout` 於 Chromium 不支援,僅 iOS Safari 有效(Chromium 內不可觀察,測試只斷言 `user-select`)。內部元件一律不啟用長按(裝置相依未實測;只有圖示之按鈕在觸控裝置上將無法看到其說明;主控 2026-12-18 裁定:維持不啟用,是否提供穿透選項待使用端有需求再議)。
- `Esc` 與指標類型追蹤之模組層監聽,對下游以自有 `vo` 呼叫 `buildPopper` 者同樣生效(R-TRG-COMPAT),下游使用者可觀察到之改變:提示窗與彈窗可由 `Esc` 關閉;觸控點選不再顯示提示窗。
- `WButtonChip` 原框層之正整數 `tabindex` 已移除(第十二節 R-KB-ORDER,2026-12-18 cv1353)。
- 觸控 `touch` 與 `pen`:`pen` 視同滑鼠(有懸停);尚未以實機驗證 `pen`。
- 觸控長按(`touchLongPress`)之計時只在放開(`pointerup`、`pointercancel`)或捲動(瀏覽器於起捲時對該觸控發出 `pointercancel`)時取消:手指按下後不捲動而滑出觸發層,按滿 `touchLongPressTime` 仍會顯示(與 MUI 之長按一致;滑出時之取消不處理,選用功能、預設關閉;主控 2026-12-18 裁定:維持,已文件化)。
- 滑鼠 `hover` 之去重(R-TRG-DEDUP)只涵蓋「指標事件先行、相容事件補發」之順序(Chromium 實測);無 `pointer` 事件而僅有 `mouse` 事件之環境,各相容事件逐次處理,與修前行為同。
- 混合裝置:真滑鼠停在某列、再以觸控捲動頁面時,`windowScroll` 之觸控分支只隱藏已顯示者、不依游標座標重判;但瀏覽器於捲動後會依停留之滑鼠位置補發一次滑鼠移動(`pointerover` 等,`pointerType` 為 `mouse`),以更新游標下之列,其後該列之提示窗依滑鼠照常顯示(滑鼠確在其上,屬滑鼠行為,非缺陷)。補發之時點隨負載而異(無負載時未於 3 秒內觀察到;6 個忙迴圈行程之負載下於捲動後約 370 ms 觀察到),故測試不得以真滑鼠位置斷言「觸控捲動後無任何提示窗」,`e2e-tooltipTouch` 該案以合成滑鼠事件送出(瀏覽器無滑鼠位置可補發)。
