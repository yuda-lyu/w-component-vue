# 規則帳本:項目與現值之處理、大清單之耗時、控制項之小規則

本檔為選項類、清單類與樹狀元件對「項目」與「現值」之處理(文字、重複、主鍵、非陣列之現值)、項目數增加時之耗時規則,以及 `showPanel`、整數上限、點擊漣漪、背景圖網址、`editable` 之判定、監聽函數之隔離等控制項之規則。索引見 `rulebook.md`。

## 二十六、項目與現值、大清單之耗時、控制項之小規則(2026-12-29;晚於 2.5.125)

### 26.1 項目與現值

| 規則 | 內容 | 測試 |
|---|---|---|
| R-ITM-TEXT | 項目為物件者顯示其 `keyText` 所指之值,不以真假值判斷:數字與布林值顯示其文字(`0`、`false`),`''`、`null`、`undefined` 與無此鍵者為空白,**不顯示整個物件**;項目不是物件者顯示項目本身。單一擁有者 `src/js/getItemText.mjs`(內部函數) | `unit-itemHelpers`〈getItemText〉、`unit-itemInputs`〈項目之顯示文字〉 |
| R-ITM-MULTI | 多選元件之現值不是陣列者(`null`、`undefined`、字串等),顯示、選取、取消三處皆視為沒有選取任何項:各項顯示為未選取,第一次點擊送出 `[該項]`,不改寫父層之值(顯示一項晚於 2.5.127;原以現值等於某項者為選取,`WListExpand` 則逐字、逐值比對)。單選元件不適用 | `unit-itemInputs`〈多選元件之現值不是陣列〉 |
| R-ITM-KEY | 以內容為 `v-for` 之 key 者,內容重複時第一個維持原 key,其後加上第幾次出現(`src/js/uniqueKeys.mjs`);無重複之清單其 key 與改前相同,過場動畫不受影響。重複之項目可分別刪除與移動 | `unit-itemHelpers`〈uniqueKeys〉、`unit-itemInputs`〈內容重複之項目〉 |
| R-ITM-EQUAL | 以內容比對項目與勾選值(R-LST-SAME)者,經 `src/js/createEqualIndex.mjs` 建立一次索引後查找:先以鍵序無關之文字分組,同組者再以 lodash `isEqual` 確認,結果與逐一比對之第一個相等者相同 | `unit-createEqualIndex`、`unit-itemInputs`〈WListCheck與WListRadio之內容比對〉、`e2e-listCheckQuery` |
| R-ITM-PK | `WTree` 以主鍵對照節點者一律用 `Map`:主鍵 `1` 與 `'1'` 為不同節點,`constructor`、`__proto__` 等可作為主鍵。故 `selections` 所給之主鍵,型別須與 `data` 相同 | `unit-createTreeChecker`、`unit-treeData`〈勾選〉 |
| R-ITM-SEL | `WTree` 之 `selections` 為父層之資料:**只有顯示中之列為最新之 `data`,且已逐一比對過時,才可送出整理後之結果**(補齊子節點與父節點、剔除不存在於 `data` 者),其餘情形一律不送出。①列資料尚未備妥(第一次設定未完成、較新之 `data` 正在轉換、新的列尚未換上)者不處理,完成後重做;②換上新的列後一律重新還原,不因 `selections` 未變而略過;新的列於換上**之前**另先還原一次(不送出),使其一顯示即可點選,否則隨即點選者以全部未勾選之狀態計算而使父層既有之勾選遺失;③`data` 為空者不送出,父層可能先給空陣列再非同步給資料;④主鍵重複者報錯,不送出,全部主鍵檢查完才改寫各列,各列與內部之勾選維持原狀;⑤轉換失敗而仍為前次之列者,期間改變之勾選以前次之列還原而不送出;⑥還原期間 `selections` 或 `data` 再次改變、元件移除者,只有最後一次可寫入與送出(R-LW-TAG),內容相同之新陣列不算改變,否則父層持續重繪時永不完成。使用者點選勾選(`checkItems`)不受此限,照常送出,惟送出者只含目前 `data` 內之主鍵(晚於 2.5.127):還原失敗(④)時內部之勾選仍為前一份資料者,不得隨點選送出;因過濾而未顯示者仍在 `data` 內,照常保留。`selections` 內主鍵為 `null` 或 `undefined` 者不計入,與節點同一判準 | `unit-treeData`〈還原勾選不清空父層之勾選〉、`unit-createTreeChecker` |

站點全集(改動或新增同類元件時先跑下列指令,逐筆判斷):

- R-ITM-TEXT:`rg -n "getItemText" src`。`WGroupChipCheck`(`WGroupChipRadio` 轉傳)、`WInputCheckbox`(`WInputRadio` 轉傳)、`WGroupTags`。清單類(`WListVertical`、`WListCheck`、`WListExpand`、`WTextSuggestCore`)另以 `get(v, keyText, '')` 取值而不判真假,`0` 本來即顯示。
- R-ITM-MULTI:`rg -n -A8 "cloneDeep\(vo\.\w+\)" src/components`,看其後有無 `.push(`、`pull`;顯示一處另以 `rg -n "arrHas\(vo\.|some\(vo\." src/components` 查。`WGroupChipCheck`、`WGroupIconCheck`、`WInputCheckbox`、`WListExpand`(`multi`)。`WListCheck` 之非陣列有效值刻意視為單一項(三處一致,不拆字串),不屬本條。
- R-ITM-SEL:`rg -n "'update:selections'" src/components`。僅 `WTree`(`updateSelections`、`checkItems` 各一處)。
- R-ITM-KEY:`rg -n ":key=" src/components`。以內容為 key 者僅 `WGroupTags`、`WGroupDragdrop`;其餘為索引、固定值或自產之 id。

### 26.2 項目數增加時之耗時

| 規則 | 內容 | 測試 |
|---|---|---|
| R-COST-DEP | 於迴圈內、模板之逐列方法內,不得讀取另一計算屬性或未凍結之響應式陣列:Vue 2 於計算屬性或模板內每讀取一次計算屬性,即重新登記其全部相依;每讀取一次響應式陣列,即走訪其全部元素。項目數為 n 時成為 n 平方。改於迴圈外先取出,逐列對照用之陣列以 `Object.freeze` 存放,各列所需之值隨包裝物件帶出 | `unit-itemInputs`〈300項全部相異時……不隨項目數平方成長〉(計讀取欄位與登記相依之次數,不計時間) |
| R-COST-TREE | `WTree` 之勾選、還原勾選、過濾一次走訪即完成:父節點以 `src/js/getTreeParents.mjs` 一次求得,各父節點之子節點數與已勾選數先算一次再增減,已勾選者以 `Map` 記錄(`src/js/createTreeChecker.mjs`)。`selections` 之內容、順序與事件次數不得因此改變 | `unit-createTreeChecker`、`unit-treeData` |

### 26.3 控制項

| 規則 | 內容 | 測試 |
|---|---|---|
| R-CTL-SHOW | 有 `showPanel` 之元件(`WTextSelect`、`WTextSuggest`、`WTextSuggestCore`;盤點 `rg -n "showPanel: \{" src/components`)於該屬性改變時開合,掛載時即為 `true` 者開啟;`editable` 為 `false` 者不顯示。只在與目前狀態不同時寫入,多個元件共用同一份 `.sync` 不得循環 | `unit-controlBehavior`〈showPanel〉 |
| R-CTL-INTMAX | `WTextInt` 之加減結果以 `Number.MAX_SAFE_INTEGER` 為上限;已在上限再加者值不變、不發事件、不報錯 | `unit-controlBehavior`〈WTextInt之上限〉 |
| R-CTL-RIPPLE | 點擊漣漪(`src/js/domRipple.mjs`)恆掛監聽,於點擊當下才讀設定;設定改變時只換設定,不重掛監聽。未給設定或顏色者不顯示。同一次點擊使設定改變者(如按下後轉為載入中),仍依點擊當下之設定 | `unit-controlBehavior`〈點擊漣漪〉 |
| R-CTL-EDITABLE | 元件內判定可否編輯一律為 `!vo.editable`,不以單一值比較(`=== false`),使模板所顯示之停用外觀與事件之判定一致:`false`、`null`、`0`、`NaN` 皆為不可編輯,滑鼠與鍵盤操作不發事件(晚於 2.5.129)。未給或 `undefined` 為預設之可編輯;`editable` 與 `editable=""` 及 `:editable="''"` 由 Vue 2 轉為 `true`,為可編輯。由項目之鍵決定者(`getEditable`)不在此列 | `unit-editableFalsy` |
| R-CTL-LISTEN | 使用端可登記監聽之事件物件(`buildPopper` 之回傳值),一律以 wsemi `evEmit` 發出:某監聽器拋錯或其 Promise 被拒絕者,以 `console.error` 輸出該錯誤,其他監聽器與發出之後之步驟照常執行(晚於 2.5.129;改前 `show` 之監聽器拋錯時,彈窗內容停在透明而看不見)。指令之事件由 Vue 之監聽器呼叫,錯誤交 Vue | `unit-buildPopper`〈各事件之監聽器〉、`e2e-domDirectives`〈拖放〉 |
| R-CTL-URL | 以屬性之網址組 CSS `url()` 者,一律經 `src/js/cssUrl.mjs`:以雙引號包住,引號、反斜線、換行、分號以 CSS 跳脫,網址只作為網址,不影響其他樣式 | `unit-itemHelpers`〈cssUrl〉、`unit-controlBehavior`〈WSegmentsVertical之背景圖〉 |

- R-CTL-EDITABLE 站點:`rg -n "editable (===|!==|==|!=) " src --glob "!*.umd.js"` 應為空(單一值比較);讀取處 `rg -n "!(vo|this)\.editable\b" src/components`。
- R-CTL-LISTEN 站點:`rg -n "\.emit\(" src --glob "!*.umd.js"`。應為 6 筆:`createDetectDirective.mjs` 1、`domDragDrop.mjs` 5,皆為 `createVnodeEmitter`,逐一呼叫處理函式,錯誤與拒絕交 Vue 之錯誤處理。`buildPopper.mjs` 之 7 處發出(狀態、位置改變、尺寸、顯示、隱藏、顯示值 2)皆經其內之 `emit`(`evEmit`),不直接呼叫事件物件之 `emit`。
- R-CTL-URL 站點:`rg -n "url\(" src/components src/js`。以屬性之網址組成者僅 `WSegmentsVertical`(`segmentBackgroundImage`、`funSegmentBackgroundImage`);`WColorPickAlpha`、`WColorPickStripe`、`WColorSelectFlatCore` 為元件內之固定圖,不經此函數。
- R-CTL-RIPPLE 站點:`rg -n "v-domripple" src/components`,皆經同一指令,無另行實作者。
