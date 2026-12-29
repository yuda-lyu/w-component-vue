# 規則帳本(鍵盤可及性)

本檔自 `rulebook.md` 分出(2026-12-19 只搬移,節號與標題不變);索引與本檔之用途見 `rulebook.md`。

## 十二、鍵盤可及性:停駐點、啟動鍵、焦點輪廓與彈窗焦點

> 狀態:**生效**(2026-12-18 cv1353,Gitea #353 與排程第 1318 項①;晚於 2.5.108。同日 cv1361 排程第 1361、1362 項補 12.4 全部項目、WDialog 對話框範式與自製控制項之啟動鍵共用模組;晚於 2.5.110)。依據:WAI-ARIA APG 之 button、checkbox 與 dialog 範式、WCAG 2.2 SC 2.1.1(鍵盤)、2.4.3(焦點順序)與 2.4.7(焦點可見)。要求:滑鼠與觸控之點擊、關閉、拖曳排序、彈窗開啟與點外面關閉不得改變(cv1361 明定之改變列於 `README.md` 〈Breaking changes〉)。

### 12.1 單一擁有者與站點全集

- 自製控制項之啟動鍵(空白鍵;`Enter` 由選項決定)與「未帶修飾鍵且非組字中」之判定:單一擁有者 `src/js/evKeydownActivate.mjs`(`evKeydownActivate`、`evKeyupEnter`、`isPlainKey`)。使用者:WButtonChip、WButtonCircle、WCheckbox、WIcon(僅使用端給 `tabindex` 時可聚焦)、WImageCascading、WImageViewer、WShellEllipse、WTextSuggestCore、WTreeIconCheckbox、WTreeIconToggle;只用 `isPlainKey` 者另有 WColorSelectFlatCore(滑桿與色域之方向鍵,R-CS-SLIDER)。新增自製可點控制項一律呼叫它,不另寫 `keydown`／`keyup` 判定(`WImageCascading` 之 `keyup.enter` 為自有方法,判定仍呼叫 `isPlainKey`)。
- 對話框之焦點處理:單一擁有者 `src/js/popupKeyboardFocus.mjs`(`createDialogKeyboardFocus`;Tab 循環 `cycleTab` 與彈窗共用),只由 `WDialog.vue` 使用(WConfirm 等以 WDialog 組成者一併生效)。
- `Esc` 註冊表:單一擁有者 `src/js/buildPopper.mjs`(`acquireEsc`、`releaseEsc`),提示窗、彈窗(經 `buildPopper`)與 WDialog 共用。
- WButtonChip 之停駐點、空白鍵與焦點輪廓:`src/components/WButtonChip.vue`(可點層 `.WButtonChipBtn`、關閉鈕 `.WButtonChipClose`、方法 `evKeydownSpace`、`evKeyupEnter`、`evClickLayer`)。
- 鍵盤開啟彈窗之焦點處理:單一擁有者 `src/js/popupKeyboardFocus.mjs`(`createPopupKeyboardFocus`),只由 `WPopup.vue` 使用(事件送入:觸發層之 `keydown`、`keyup`、`click`、`pointerdown` 捕獲與彈窗之 `show`、`hide`)。以 WPopup 組成者一併生效:WColorSelect、WPopupEditText、WSegmentsVertical、WTextSuggestCore(WTextSelect、WTextSuggest、WTimeminuteCore)、WTimedayCore(WTimeday 與 WTimeminute 系列)、WTree。
- 盤點指令(2026-12-18 實跑;新增停駐點或啟動鍵前先跑,命中 0 或遠多於所列者是指令寫錯):

| 範圍 | 指令 | 命中 |
|---|---|---|
| 正整數 tabindex(R-KB-ORDER) | `git grep -nE "tabindex=\"[1-9]" -- src` | 0 筆 |
| 帶 `tabindex` 之元件 | `git grep -liE "tabindex" -- "src/components/W*.vue"` | 15 檔(WButtonChip、WButtonCircle、WCheckbox、WColorSelectFlatCore、WDialog、WIcon、WImageCascading、WImageViewer、WPanelScrollyCore、WPopup、WShellEllipse、WTextSuggestCore、WTooltip、WTreeIconCheckbox、WTreeIconToggle;WPopup 只有 `triggerTabindex` 轉傳與註解,WIcon 只有註解,WPanelScrollyCore 之 `divDetect`、`divBar`、`divBarX` 皆為 `tabindex="-1"`〔不為停點,R-SCR-DETECT-TAB、R-SCR-BAR-TAB,見 `rulebook_scroll.md`〕) |
| 鍵盤事件綁定 | `git grep -nE "@(keydown\|keyup)" -- "src/components/W*.vue"` | 29 筆、15 檔(含預設無 `tabindex` 之 WIcon、WTextCore、WTextareaCore;WColorSelectFlatCore 2:色域、滑桿) |
| 放開 `Enter` 之綁定(R-KB-ENTERUP;站點全集) | `git grep -nE "@keyup\.enter" -- "src/components/W*.vue"` | 13 筆:走 `evKeyupEnter`／`isPlainKey` 之控制項 11 筆(WButtonChip 2、WButtonCircle、WIcon〔方法 `evKeyupIcon`〕、WImageCascading、WImageViewer、WShellEllipse 2〔方法 `evKeyupIcon`〕、WTextSuggestCore〔方法 `evKeyupItem`〕、WTreeIconCheckbox、WTreeIconToggle);不走者 2 筆(WTextCore、WTextareaCore,見 R-KB-ENTERUP) |
| `evKeyupEnter` 之呼叫點 | `git grep -nE "evKeyupEnter\(" -- src` | 11 筆(定義 1;呼叫 9:WButtonChip 2、WButtonCircle、WIcon、WImageViewer、WShellEllipse、WTextSuggestCore、WTreeIconCheckbox、WTreeIconToggle;另 WImageCascading 自有同名方法之呼叫 1) |
| `editable` 決定之停駐點(R-TRG-EDITABLE-STOP) | `git grep -nE ":tabindex=\"editable\?0:null\"" -- src` | 6 筆(WButtonChip 2、WButtonCircle、WCheckbox、WTreeIconCheckbox、WTreeIconToggle;WShellEllipse 之 wrapper 另為 `(has…IconTooltop\|\|!editable)?null:0`) |
| 相接元件之 chip 定位層(R-KB-STACK) | `git grep -n "WButtonChipWrap" -- src` | 3 筆(`WButtonChip.vue`:模板註解 1、定位層 class 1、style 規則 1) |
| 焦點輪廓 | `git grep -cE "focus-visible" -- "src/components/W*.vue"` | 13 檔:WButtonChip 5、WButtonCircle 4、WCheckbox 2、WColorSelectFlatCore 6、WDialog 1、WImageCascading 2、WImageViewer 2、WPopup 1、WShellEllipse 2、WTextSuggestCore 2、WTooltip 4、WTreeIconCheckbox 2、WTreeIconToggle 2 |
| 啟動鍵模組之呼叫點(R-KB-ACTIVATE) | `git grep -n "evKeydownActivate(" -- src` | 10 筆(定義 1、呼叫 9:上列使用者各 1) |
| 彈窗焦點處理之使用點 | `git grep -n "createPopupKeyboardFocus" -- src` | 5 筆(`src/js/popupKeyboardFocus.mjs` 3:模組頂註解、定義、匯出;`WPopup.vue` 2:匯入與呼叫) |
| 對話框焦點處理之使用點 | `git grep -n "createDialogKeyboardFocus" -- src` | 5 筆(`src/js/popupKeyboardFocus.mjs` 3:模組頂註解、定義、匯出;`WDialog.vue` 2) |
| `Esc` 註冊點 | `git grep -nE "acquireEsc\(\|releaseEsc\(" -- src` | 5 筆(`WDialog.vue` 3、`buildPopper.mjs` 2) |

### 12.2 規則

| 規則 | 內容 |
|---|---|
| **R-KB-ORDER** | 元件之停駐點不得使用正整數 `tabindex`,Tab 序依文件順序(使用者經 `triggerTabindex` 自行給定者除外)。 |
| **R-KB-CHIPKEY** | WButtonChip 可點層與關閉鈕:`Enter`(`keyup.enter`,改前即有)與空白鍵(`keydown`)皆啟動一次;空白鍵 `preventDefault`(不捲動頁面);按住重複不再啟動;帶 `alt`、`ctrl`、`meta` 或輸入法組字中不處理;事件目標不是該層本身(slot 內之輸入框等)不處理。停用時 `preventDefault` 但不啟動(照 `clickBtn`、`clickClose` 之守衛)。 |
| **R-KB-CHIPOUTLINE** | 鍵盤焦點(`:focus-visible`)顯示 `2px solid #1e88e5`、`outline-offset: 1px`(同 `.WTooltipTrigger`),滑鼠點擊無輪廓;基底規則寫 `outline: 2px none #1e88e5`(元件有 `transition: all 0.3s`,否則聚焦瞬間閃黑色 3px)。輪廓色與 chip 底色無關,固定為套件焦點色(WButtonChip 無 `outlineColorFocus`;`WColorSelect` 直式版面內之確認鈕由 WColorSelectFlatCore 之樣式改取該元件之 `outlineColorFocus`;`.WTooltipTrigger` 者可由該屬性改色,見 `rulebook_trigger.md` R-TRG-OUTLINE);關閉鈕位於深色或藍色底上,另加白色內環 `box-shadow: 0 0 0 1px #fff` 與 `border-radius: 50%`。WButtonChip 無焦點外觀之屬性,不套用 WButtonCircle 之焦點色規則。 |
| **R-KB-STACK** | 元件相接(無外距或僅 1px 分隔)排列時,鍵盤焦點之輪廓不得被相鄰元件蓋住:輪廓畫在元素外 3px(2px 加 `outline-offset: 1px`),後一個元件之定位層與底色依文件順序後繪而蓋住相接之一邊。WButtonChip 以定位層 `.WButtonChipWrap`(含可點層、進度、停用遮罩、載入層之 `position: relative` 層)於 `:has(.WButtonChipBtn:focus-visible, .WButtonChipClose:focus-visible)` 時 `z-index: 1`:不提升可點層(會越過同層之遮罩與載入層),不用 `:focus-within`(滑鼠點擊亦取得焦點,會改變滑鼠行為);`:has()` 含後代,巢狀 chip 之內層聚焦時外層一併提升。關閉鈕之輪廓畫在可點層內,併列於選擇器使兩停駐點呈現一致。WButtonCircle 之停駐層 `.WButtonCircleBtn` 本身即定位元素、遮罩位於其內,於 `:focus-visible` 直接 `z-index: 1`。滑鼠與觸控點擊時疊序不變。 |
| **R-KB-POPUP-OPEN** | 只有**鍵盤開啟**者移焦:觸發層內以 `Enter`、空白鍵(`keydown` 目標非文字輸入處)或鍵盤產生之 `click`(`detail` 為 0、`isTrusted` 為真且焦點在觸發層內;程式呼叫 `click()` 者不算)啟動,而彈窗於該鍵仍按住時或放開後 1000 毫秒內顯示者。移焦延至啟動鍵放開後,使新焦點元素不收到該鍵之 `keyup`。內容於顯示事件前已自行取得焦點者(如組件掛載時 `focus({ preventScroll: true })`)仍屬鍵盤開啟,保留其焦點。移至內容第一個可由 Tab 到達之元素(依瀏覽器之 Tab 順序);內容已自行取得焦點、或使用者已移往他處者不移;於 `transitionTime + 100` 毫秒內無可聚焦元素者移至內容容器(設 `tabindex="-1"` 與 `.WPopupContentFocus` 輪廓)。滑鼠、觸控與程式(`value`)開啟者不移焦。 |
| **R-KB-POPUP-TRAP** | 鍵盤開啟者,`Tab`、`Shift+Tab` 於內容內循環;內容無可停駐處時 `Tab` 留在容器。同組 radio(同 `name` 且同 `form`)視為一個停駐點(已勾選者,無勾選者取第一個,同瀏覽器之行為);內容含正整數 `tabindex` 者每次 `Tab` 皆由處理器依內容之順序循環(瀏覽器之順序為全頁正整數先走完,邊界攔截圈不住)。 |
| **R-KB-POPUP-RETURN** | 鍵盤開啟者於關閉時(`Esc`、點外面、內容自行關閉、`value` 改 false)焦點交回觸發層;焦點已移往觸發層與內容以外者(如點擊外部可聚焦元素)不搶。交回目標是觸發層本身(觸發層不可聚焦時為其內第一個可聚焦元素),不是開啟時觸發層內之某個按鈕。以內容之確認鈕結束者(`WColorSelect` 之確認)不論以滑鼠或鍵盤、有無改變顏色,皆同 `Esc` 與取消:原焦點在彈窗內、在 `body` 或已不存在者交回觸發層,父層於收到顏色時已將焦點移往他處者不搶(2026-12-29;晚於 2.5.125;`unit-controlBehavior`〈WColorSelect以滑鼠按確認〉)。 |
| **R-KB-ACTIVATE** | 自製可點控制項:`Enter` 與空白鍵皆啟動。空白鍵走 `keydown`,經 `evKeydownActivate`:只處理焦點所在元素本身之事件(`anyTarget` 者除外,WShellEllipse 之提示觸發區位於圖示層內);帶 `alt`、`ctrl`、`meta` 或輸入法組字中不處理;`preventDefault`(不捲動);按住之重複事件不再啟動;停用時不啟動而仍阻止捲動(由各元件之啟動函數守衛)。`Enter` 依各元件既有寫法(`keyup.enter`,判定依 R-KB-ENTERUP;WCheckbox 改前無任何鍵盤操作,與空白鍵同走 `keydown`)。**WCheckbox 以 `Enter` 亦切換**:原生 checkbox 只以空白鍵切換,其 `Enter` 為表單送出;本元件非表單控制項、無送出語意,且套件內同性質之 WTreeIconCheckbox 以 `Enter` 切換,取一致。WImageCascading 之 `Enter` 綁於停駐之卡片(不綁於不可聚焦之 `img`)。 |
| **R-KB-ENTERUP** | 自製可點控制項之放開 `Enter`(`keyup.enter`)一律判 `evKeyupEnter`(`src/js/evKeydownActivate.mjs`):事件目標須為停駐元素本身(`anyTarget` 者除外,WShellEllipse 之提示觸發區位於圖示層內)且 `isPlainKey`——帶 `alt`、`ctrl`、`meta` 或輸入法組字中不觸發(排程第 1363 項之 3 甲);`Shift+Enter` 照常觸發。`keyup` 之組字中判定須含 `keyCode 229`:Windows 之微軟注音(Chromium,2026-12-19 實測)確認字之 `Enter` 放開事件為 `key:"Process"`、`keyCode:229`、`isComposing:false`,只判 `isComposing` 會漏(`keydown` 時 `isComposing` 為 true)。`keyup` 上即取得所需欄位,不改用 `keydown`。WIcon 之 `keyup.enter`(發 `click`;排程第 1363 項之追加裁定)同此規則:其預設不帶 `tabindex`,僅使用端自行給定時可聚焦;本組件無 slot 且內部元素皆不可聚焦,鍵盤事件之目標只可能是根元素,故只受理事件目標為根元素本身者(不用 `anyTarget`)。輸入框之 `keyup.enter`(WTextCore、WTextareaCore,事件名 `enter`)不套用:`enter` 事件之既有語意為「送出/確認」,`Ctrl`/`Shift+Enter` 屬其一部分,且實測組字確認之 `Enter` 因 `key:"Process"` 不觸發 Vue 2 之 `.enter`,不會誤送出(同次實測)。 |
| **R-KB-FOCUSVIS** | 焦點之視覺只在鍵盤焦點(`:focus-visible`)出現:套件焦點色輪廓 `2px solid #1e88e5`,被裁切者內縮(`outline-offset: -2px`:WTreeIconCheckbox、WTreeIconToggle、WTextSuggestCore 之項目、WDialog 本體與內容區),其餘 `1px`;基底寫 `outline: 2px none #1e88e5`(避免 `transition: all` 之閃爍),內聯樣式不得設 `outline`。以底色或圖示色表示焦點者(WButtonCircle 之 `*Focus` 屬性、WTextSuggestCore 之項目)保留其色並加輪廓,亦只在鍵盤焦點套用(依 skill 之同類一致原則:套件內 WButtonChip、WTooltip、WPopup 皆為鍵盤焦點限定;且 WDialog 滑鼠開啟即移焦,若沿用任意焦點會使儲存鈕以焦點色呈現)。本條之基底寫法及於上列元件;WTooltip 觸發層(`.WTooltipTrigger`,R-TRG-*)基底為 `outline: none`、只於 `:focus-visible` 給輪廓,呈現相同。給了 `outlineColorFocus` 者(WTooltip、WPopup、WColorSelect),其觸發層與彈窗內容容器之輪廓取該色,深色底頁面須自行給足對比(3 以上)之色;未給者仍為套件焦點色。`WColorSelect` 直式版面內各停點(單選項目、取色鈕、色域、滑桿、確認鈕)同取該色;輸入框以框線色 `inputBorderColorActive` 表示焦點,無輪廓。 |
| **R-KB-DIALOG-OPEN** | WDialog 開啟(不限滑鼠、鍵盤或程式)即移焦:本體(`.WDialogPanel`)內第一個可 Tab 元素;無可 Tab 元素於 300 毫秒內仍無者、或觸控裝置(`pointer: coarse`)上第一個為文字輸入框者移至本體(`tabindex="-1"`,鍵盤開啟者顯示焦點輪廓);第一個可 Tab 元素不在可視範圍內者移至內容捲動區(`.WDialogContent`,同樣 `tabindex="-1"` 與輪廓,方向鍵可捲動閱讀;該元素不在內容區者,如標題列超出視窗,移至本體),其後 `Tab` 移至第一個可 Tab 元素並捲入視野;內容已自行取得焦點、或程式/使用者已移往他處者不搶。移焦不捲動內容或頁面。「可視範圍」＝該元素之中心點位於屏蔽層(＝視窗可視區)內,且位於兩者之間每個裁切容器(`overflowX`／`overflowY` 非 `visible`,含本體與內容捲動容器)之矩形內;不計元素間遮蔽。彈窗可寬或高於視窗(如 `minWidth` 大於視窗寬而 `autoFullscreenWhenNarrow` 為 false),故外框用屏蔽層而非本體。移焦當下判一次,開啟過場落定(`state` 為 `opened`)時對自動聚焦且仍持焦點者覆核一次(此時內容高度上限等版面已定),不在範圍者改聚焦內容區或本體(同上);其後之尺寸或版面改變不再移焦。目的:長內容下方之按鈕不因開啟即取得焦點而被 `Enter` 啟動於視野之外(WAI-ARIA APG dialog 範式:長內容宜先聚焦內容起點)。開啟時仍按住之 `Enter`/空白鍵(重複與放開事件)不作用於彈窗內。本體帶 `role="dialog"`、`aria-modal="true"`,有 `title` 者帶 `aria-label`。無開啟者(開啟當下焦點在 `body`)且本頁尚無任何鍵盤操作者(如載入即顯示)移至本體並指定 `focusVisible: false`:瀏覽器於此時之程式移焦視為鍵盤聚焦,移至首個按鈕會於無人操作下顯示其輪廓與提示窗,且移出游標後提示窗不消失(`e2e-hover` WDialog 儲存鈕案曾因此轉紅)。 |
| **R-KB-DIALOG-TRAP** | `Tab`、`Shift+Tab` 於最上層 WDialog 本體內循環(焦點在本體、屏蔽層或 `body` 時介入;在本體外之浮層者不介入);WDialog 間以 z-index 判最上層。 |
| **R-KB-DIALOG-ESC** | `Esc` 依既有可關閉條件:有內建關閉鈕(`hasCloseBtn`)者同按下關閉鈕(含 `closeWithInterceptor`、`click-close`),無關閉鈕之非強制模式同點擊外部(只 `update:show`),強制模式且無關閉鈕者(含 WConfirm)不動作;按住之重複事件不處理;提示窗先於對話框(R-TRG-ESC②);彈窗與 WDialog 依 z-index 只處理最上層;圖片瀏覽器(viewerjs)顯示中或事件來自其內時不處理。 |
| **R-KB-DIALOG-RETURN** | 關閉(任何方式,含 `v-if` 拆除)後,焦點落在 `body` 時交回開啟者(開啟當下之焦點元素);任一 `Enter` 或空白鍵仍按住者(含對話框開啟前即已按住;按鍵狀態由模組層追蹤,視窗失焦即清除)待全部放開或視窗失焦後才交回,免開啟者收到放開或重複事件而再次啟動。交回未完成前又開啟之對話框(開啟當下焦點在 `body`,如以一對話框之按鈕關閉自身並開啟另一個)承接其開啟者候選,最後關閉時回到原開啟者。開啟者位於另一對話框內者一併記其開啟者候選(逐層往上),交回時取首個仍顯示者(開啟者已移除或隱藏,如位於已關閉之另一對話框內);焦點已移往他處者不搶。交回不捲動頁面。 |
| **R-KB-CHIPSLOT** | WButtonChip 可點層:`Enter`(`keyup`)只處理焦點在本層、未帶 `alt`/`ctrl`/`meta` 且非組字中者;`click` 之事件路徑上有控制項(`selControl`:連結、按鈕、表單控制項、`label`、`summary`、媒體控制列、帶 `tabindex`、`contenteditable`、常見 ARIA 角色)者不視為點擊 chip,提示觸發區(`.WTooltipTrigger`)除外。另以固定 class 列出不一定帶 `tabindex` 之套件控制項:`.WCheckbox`、`.WButtonCircleBtn`、`.WTreeIconCheckboxBtn`、`.WTreeIconToggleBtn`(停用時不帶)、巢狀之 `WButtonChip` 根元素 `.WButtonChip`(停用、載入中、進度中之點擊落在其遮罩,不在可點層內;停用時根元素之 `role` 為空,不能以 ARIA 角色辨識)、`WShellEllipse` 之圖示 `.WShellEllipseIcon`(停用者與有提示文字者之圖示外層不帶 `tabindex`)。`WShellEllipse` 之文字區不是控制項,點擊仍為點擊 chip。新增於停用時不帶 `tabindex` 之可點控制項,一併列入。 |
| **R-KB-CHIPCLOSE** | 關閉鈕之啟動條件同可點層(`clickBtn`):`editable`、非 `isProging`、非 `loadingTrans`;`editable` 為 false 時可點層與關閉鈕皆不帶 `tabindex`(R-TRG-EDITABLE-STOP)。 |

### 12.3 規則 → 測試

| 規則 | 測試 |
|---|---|
| R-KB-ORDER、R-KB-CHIPKEY、R-KB-CHIPOUTLINE、拖曳與滑鼠不變 | `e2e-buttonChipKeyboard`(頁首起之 Tab 序、無正整數 tabindex、`Enter` 與空白鍵〔含停用、按住、修飾鍵、輸入法組字中、slot 輸入框〕、輪廓與關閉鈕白色內環、WGroupTags 之滑鼠與觸控拖曳、滑鼠與鍵盤移除)、`e2e-tooltipKeyboard`(內部組件停駐點) |
| R-KB-STACK | `e2e-buttonChipKeyboard`(`相接元件之焦點輪廓與疊序` 6 案:WGroupChipRadio 群組、WGroupChipCheck 群組、WGroupIconCheck 之四邊輪廓像素與疊序;相接 chip 聚焦關閉鈕;滑鼠點擊不提升;載入中之 chip 聚焦時遮罩仍在上層) |
| R-KB-POPUP-* | `e2e-popupKeyboardFocus`(真鍵盤開啟、Tab 循環、`Esc` 與點外面交回、內容自行關閉、巢狀、WTextSelect、WPopupEditText、WTextSuggest 之輸入框、輔助技術之虛擬點擊、啟動鍵未開啟後以滑鼠右鍵開啟(不產生 `click`)、滑鼠／觸控／程式不變)、`unit-popupKeyboardFocus`(判定邊界:按住與 1000 毫秒、`detail`、修飾鍵、重試上限、Tab 順序) |
| R-KB-ENTERUP | `unit-evKeydownActivate`(`evKeyupEnter`:目標元素、`anyTarget`、修飾鍵、`keyCode 229`、`Shift`;`isPlainKey`)、`e2e-keyboardActivation`(各控制項 `Ctrl`/`Alt`/`Meta+Enter` 與合成組字中之 `isComposing`、`keyCode 229` 不觸發,一般 `Enter` 照常;WIcon 2 案含事件目標非根元素者)、`e2e-buttonChipKeyboard`(可點層與關閉鈕) |
| R-KB-ACTIVATE、R-KB-FOCUSVIS | `unit-evKeydownActivate`(判定之邊界)、`e2e-keyboardActivation`(WCheckbox、WImageCascading、WImageViewer、WButtonCircle、WShellEllipse、WTreeIconCheckbox、WTreeIconToggle、WTextSelect 之清單項目;各:Tab 停駐、`Enter`/空白鍵、停用、按住、修飾鍵與組字中、輪廓僅鍵盤焦點、滑鼠行為不變)、`e2e-buttonChipKeyboard`(WButtonChip) |
| R-KB-DIALOG-* | `e2e-dialogKeyboard`(開啟移焦、第一個可 Tab 元素不在可視範圍內〔長內容、各邊界、版面後定、只覆核開啟當次〕、按住啟動鍵、`v-if` 掛載、內容自行聚焦、無可聚焦元素、Tab 循環、遮罩與空白處點擊後 Tab、各種 `Esc`、內外層與彈窗/圖片瀏覽器之層級、交回焦點、觸控裝置、滑鼠行為不變、WConfirm) |
| R-KB-CHIPSLOT、R-KB-CHIPCLOSE | `e2e-buttonChipKeyboard`(`loading與prog中之關閉鈕`、`slot內控制項與可點層之Enter守衛`、`editable` 為 false 之停駐點、slot 內停用之套件控制項、巢狀之 `WButtonChip` 與 `WShellEllipse` 2 案) |

### 12.4 盤點所得之不一致(cv1353 盤點;cv1361 全部處理完畢)

「現況」為改前(2.5.110)實測(Chromium);「處置」行號為撰寫時之值:

| 檔 | 改前現況 | 處置 | 測試 |
|---|---|---|---|
| `WCheckbox.vue` | `tabindex="0"`,`Enter` 與空白鍵皆無反應 | 已處理:`WCheckbox.vue:267-268`(`Enter` 與空白鍵切換)、CSS `:316-323`(R-KB-ACTIVATE、R-KB-FOCUSVIS) | `e2e-keyboardActivation`「WCheckbox」5 案 |
| `WDialog.vue` | 遮罩 `tabindex="0"`,無鍵盤處理:`Esc` 不關閉、開啟後焦點留在開啟者 | 已處理:`WDialog.vue:51-54`(`role`)、`:534-563`、`:582-597`、`:780-814`;`popupKeyboardFocus.mjs:73-393`(含 `isInView`;R-KB-DIALOG-*) | `e2e-dialogKeyboard` 79 案 |
| `WImageCascading.vue` | `keyup.enter` 綁在不可聚焦之 `img`,`Enter` 無反應;空白鍵捲動頁面;無焦點輪廓 | 已處理:`WImageCascading.vue:30-31`、`:561-580`、CSS `:623-630` | `e2e-keyboardActivation`「WImageCascading」5 案 |
| `WImageViewer.vue` | 空白鍵捲動頁面;無焦點輪廓 | 已處理:`WImageViewer.vue:20`、`:121-123`、CSS `:150-157` | 同上「WImageViewer」3 案 |
| `WButtonCircle.vue` | 空白鍵捲動頁面;焦點色不分鍵盤或滑鼠 | 已處理:`WButtonCircle.vue:31`、`:34`、`:599-610`、CSS `:715-722` | 同上「WButtonCircle」4 案 |
| `WShellEllipse.vue` | 空白鍵捲動、無焦點輪廓;`editable` 為 false 仍為停駐點 | 已處理:`WShellEllipse.vue:29-31`、`:43`、`:78-80`、`:95`、`:471-476`、CSS `:539-546` | 同上「WShellEllipse」4 案 |
| `WTreeIconCheckbox.vue`、`WTreeIconToggle.vue` | 空白鍵捲動、無焦點輪廓 | 已處理:`WTreeIconCheckbox.vue:10`、`:173-175`;`WTreeIconToggle.vue:11`、`:202-204`;CSS 內縮 | 同上「WTreeIconCheckbox與WTreeIconToggle」4 案 |
| `WTextSuggestCore.vue` | 項目空白鍵捲動且未選取;以底色表示焦點(任意焦點) | 已處理:`WTextSuggestCore.vue:98`、`:581-585`、CSS `:685-700`(底色改由 `:focus-visible` 之 CSS 套用,不受重繪影響) | 同上「WTextSuggestCore清單項目」3 案 |
| `WButtonChip.vue` | `editable` 為 false 時可點層仍為停駐點 | 已處理:`WButtonChip.vue:32`(R-KB-CHIPCLOSE) | `e2e-buttonChipKeyboard`「Tab順序」 |
| `WButtonChip.vue`(`clickClose`) | 關閉鈕不檢 `loading`／`prog` | 已處理:`WButtonChip.vue:1052-1057` | 同上「loading與prog中之關閉鈕」3 案 |
| `WButtonChip.vue`(可點層) | `Enter`、`click` 不判事件目標,`Enter` 不判修飾鍵與組字中 | 已處理:`WButtonChip.vue:36`、`:38`、`:1020-1038`(R-KB-CHIPSLOT) | 同上「slot內控制項與可點層之Enter守衛」3 案 |

### 12.5 已知限制(文件化,不修)

- 時間選擇類(WTimeday 系)之彈窗內容無可由 Tab 到達之元素,鍵盤開啟時焦點停在內容容器、`Tab` 不離開,以 `Esc` 關閉;日曆格之鍵盤操作不在本次範圍。
- 交回目標是觸發層:觸發 slot 內之按鈕開啟彈窗者,關閉後焦點落在外層觸發層而非該按鈕。
- 巢狀彈窗內層剛關閉約 200 毫秒內再按一次 `Esc` 不被處理(改前以滑鼠開啟之巢狀彈窗即如此;`e2e-popupKeyboardFocus` 該案以等待 600 毫秒避開)。
- 自訂 `paddingStyle` 垂直為 0 且帶關閉鈕之 chip,關閉鈕輪廓會被可點層裁切(本套件內帶關閉鈕者僅 WGroupTags,垂直為 3)。
- 鍵盤開啟後於彈窗外之空白處點擊關閉,焦點交回觸發層並顯示鍵盤焦點外框。
- 彈窗內容內之 shadow DOM 與 `iframe`:停駐點清單只取內容之一般 DOM,`Tab` 監聽不及於 `iframe` 文件;內容只有 shadow DOM 內之控制項者,焦點停在容器且 `Tab` 不離開;焦點進入 `iframe` 後可由其內之 `Tab` 離開內容。
- 內容組件以未帶 `preventScroll` 之 `focus()` 在掛載時聚焦者,瀏覽器會先捲動頁面至尚未定位之彈窗,彈窗隨即因觸發層離開視窗而隱藏(與鍵盤焦點處理無關,改前即如此)。
- (cv1361)WDialog 內以滑鼠開啟之彈窗,其內按 `Tab` 依瀏覽器順序離開(對話框之 `Tab` 循環只在焦點位於對話框或 `body` 時介入)。
- (cv1361)滑鼠開啟之對話框移焦於第一個可 Tab 元素(標題列有儲存鈕者即儲存鈕;不在可視範圍者移至內容區,見 R-KB-DIALOG-OPEN),其後按 `Enter` 即作用於該鈕(dialog 範式;行為改變列於 `README.md`)。
- (cv1361b)R-KB-DIALOG-OPEN 之「可視範圍」只在移焦當下與開啟過場落定時判定;其後才定版面之內容(如開啟完成後非同步載入使按鈕移出視野)不再移焦。以元素中心點判定,不計元素間遮蔽(固定定位之覆蓋列等)。
- (cv1363)`editable` 為 false 之控制項不再取得焦點(含滑鼠點擊),故對話框與彈窗之初始移焦(取第一個可 Tab 元素)略過之;`WTextSuggestCore` 項目 slot 內之控制項按 `Enter` 不再連帶選取該項(點擊仍選取)。
- (cv1363)實測之組字欄位限於 Windows 11 之微軟注音與 Chromium;其他輸入法與作業系統(如 macOS、日文輸入法)未測。
- (cv1363)以 `[tabindex]`(含 `[tabindex="0"]`)定位本套件控制項之測試或使用端程式,找不到停用(`editable` 為 false)者;應以元件 class(如 `.WTreeIconToggleBtn`)定位。
- (cv1361)WImageCascading 卡片內之唯讀輸入框無焦點輪廓(改前即如此)。
- (cv1361)不支援 `:focus-visible` 之舊版瀏覽器:各元件之焦點輪廓不呈現,`WButtonCircle` 之焦點色照舊於任意焦點呈現(`evFocus` 之 `matches` 拋錯時視為鍵盤焦點)。
- (cv1361)`v-if` 對話框以 `keydown` 建立且開啟者同時被移除者,無可交回之目標,焦點留在 `body`。
- (cv354)R-KB-STACK 之 chip 部分依 CSS `:has()`(Chromium 105+、Firefox 121+、Safari 15.4+);不支援之瀏覽器(如 Firefox ESR 115)整條規則被忽略,相接 chip 之焦點輪廓照舊(相接之一邊被蓋住),其餘行為不變。WButtonCircle 之部分不依賴 `:has()`。
- (cv354)鍵盤焦點所在之 chip 或圓鈕 `z-index: 1`,焦點期間畫於與之重疊而 `z-index` 為 `auto` 或 0 之其他定位元素之上(焦點移開即回復);`z-index` 大於 1 者,或等於 1 且文件順序在後者,仍在其上。chip slot 內未移至 `body` 之浮層,於該 chip 可點層或關閉鈕取得鍵盤焦點期間,其 `z-index` 限於該定位層之疊序內。

### 12.6 變更紀錄

- 2026-12-19(cv1361):本節 R-KB-* 新增(改前基準 2.5.110)。
- 2026-12-19(cv1361b):R-KB-DIALOG-OPEN 改:第一個可 Tab 元素不在可視範圍內者移至內容捲動區(原為移至該元素而不捲動);開啟過場落定時覆核一次。依據:`Enter` 會啟動看不見之按鈕。
- 2026-12-19(cv1363):新增 R-TRG-EDITABLE-STOP(停用控制項不佔停點,2 甲)與 R-KB-ENTERUP(放開 `Enter` 之修飾鍵與組字中守衛,3 甲);`isPlainKey` 追加 `keyCode 229`;移除 12.5 原二項限制(改前基準 2.5.111)。
- 2026-12-19(cv1363b):R-KB-ENTERUP 納入 WIcon;R-KB-CHIPSLOT 增列巢狀之 `.WButtonChip` 與 `.WShellEllipseIcon`(改前基準 2.5.111)。
- 2026-12-19(cv354,Gitea #354):新增 R-KB-STACK(相接元件之鍵盤焦點輪廓疊序;WButtonChip 定位層與 WButtonCircle 停駐層)(改前基準 2.5.112)。
