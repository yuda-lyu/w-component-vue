# 規則帳本:雙向綁定與多組件共用數據

本檔為 `rulebook.md` 之分冊。以下一節於 2027-01-01 自專案進入點檔逐字搬入,標題不變。

## 雙向綁定組件的「重產 + emit」與多組件共用數據的循環防護

### 背景：重產 + emit 是正確的 Vue2 解耦手法，不是 bug

Vue2 props 不可被組件內部直接改寫，組件要回寫狀態必須「重產一份新值 + `$emit('update:xxx', 新值)`」讓父層更新。這是本專案常見且正確的手法（如 WTree 的 selections、各 group 組件的 selects）。**不要把「emit 出去的值是組件重新計算的（非恆等於輸入 prop）」當成 bug** —— 重產本身是對的（props 唯讀，必須重產才能回寫）。

### 循環風險：多組件實例共用同一份 .sync 數據

當組件形成「外部 prop 變更 → watch → 組件內重產 → emit 回寫」路徑時（如 WTree `updateSelections` 由 watch selections 觸發、為補齊父節點而重產後 emit），**多個組件實例共用同一份 `.sync` 數據**會無限循環：

- 各組件 async（如 `await $refs.wdl.processItems` 等渲染）完成時序有差
- A 先 emit → 共用數據變 → B、C 也 watch 到 → 各自重產 → 各自 emit → 互相觸發 → 無限
- **單一實例**因「emit 值恆等於自身上次重產值」守門命中而收斂；**多實例**跨組件守門失效（各組件比的是自己的暫存值，比不中別棵剛寫入的值）

殷鑑：WTree selectable 範例 6 棵共用同一 `WTree.option.selections`，初始化即無限刷 `update:selections`（實測穩態 586 次/4秒）。**注意：此類無限只在「多組件共用 + 完整頁面重載後首次渲染」重現；單組件、或已渲染後切 tab（v-if）都不會重現**——驗證時務必用「多實例 + 重載 + 首次進入」場景，否則會誤判為已修。

### 修法 pattern（WTree.vue `updateSelections` / `checkItems` 兩處 emit）

三者配合，缺一不可：

1. **emit 前 isEqual 守門**：`if (!isEqual(重產值, vo.輸入prop)) { ...emit }` —— 重產值已等價輸入時不 emit。
2. **emit 包 setTimeout 延後**：`setTimeout(() => vo.$emit('update:xxx', 重產值), 20)` —— 延後到各組件 async 都跑完、共用數據穩定後才 emit；此時 isEqual 守門命中 → 不 emit → 循環根除。**setTimeout 負責「等所有實例穩定」、isEqual 負責「穩定後不再重發」，兩者缺一不可**：只有 isEqual 無 setTimeout 時，各實例 async 時序差、共用值不斷變，isEqual 永遠抓不到穩定點 → 仍循環（實測只降 586→201，未根除）。
3. **等依賴就緒給足 attemptNum**：`waitFun(() => vo.$refs.wdl !== undefined, { attemptNum: 足夠, timeInterval: 20 })` —— 避免依賴（如 wdl）慢就緒時提早放棄致重產異常。attemptNum 取夠用即可（如 500≈10秒），不宜過大（如 10000≈200秒，依賴被銷毀時會空等）。

### 同源 pattern

WTextSuggestCore.vue 的 `triggerAll` 用 setTimeout 強制延後 `update:showPanel` 觸發 —— 因多組件時 popup 先消失致 click 事件被吃掉、且 nextTick 無法保證延後，故改用 setTimeout。同屬「多組件時序需強制延後 emit」的解法族。

### 判別原則

組件「共用數據」本身是 Vue2 支援的正常用法（如多個 chip-check 共用同一 selects 不會出問題，因外部變更只走 computed 更新顯示、不 emit）。會無限的是「**watch 外部 prop → 重產 → emit 回寫**」這條路徑 + 多實例共用 + async 時序差三者疊加。修法核心是在 emit 端用「setTimeout 等穩定 + isEqual 守門」打破循環，而非禁止共用或禁止重產。

## 與現行程式之出入(2027-01-01)

上一節為原文。以下各項現行程式與其所述不同,以現行程式為準。

| 原文 | 現行(`src/components/WTree.vue`) |
|---|---|
| 修法 2:送出一律包 `setTimeout(() => vo.$emit(…), 20)` | `checkItems`(點選)如此;`updateSelections`(還原)改為 `await delay(20)` 後再判一次代號,已被較晚之還原取代或元件已移除者不送出(R-ITM-SEL、第九節) |
| 修法 3:`attemptNum` 取夠用即可(如 500),不宜過大(如 10000),因依賴被銷毀時會空等 | 取 10000;另以「已被取代或元件已移除」為 `waitFun` 之結束條件,故不空等。`checkItems` 不等待,`wdl` 不存在即結束 |
| 修法前言:兩處送出皆三者配合 | 兩處皆有 `isEqual` 守門與 20 毫秒延後;`waitFun` 只有 `updateSelections` 有 |
| 單一實例因送出值恆等於自身上次重產值而收斂 | 守門比對者為父層當下之 `selections`,不是自身上次重產值;另只於顯示中之列為最新資料且已比對過時才送出(R-ITM-SEL) |

測試:`unit-treeData`〈兩棵樹共用同一份勾選〉(T11)、`unit-controlBehavior`〈三個 WTextSelect 共用同一份 showPanel〉(C2)。
