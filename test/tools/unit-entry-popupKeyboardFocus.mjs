//unit-entry-popupKeyboardFocus: unit-popupKeyboardFocus之打包入口, 匯出鍵盤焦點處理模組至window
import createPopupKeyboardFocus, { getTabbables, isTextEntry } from '@src/js/popupKeyboardFocus.mjs'


window.createPopupKeyboardFocus = createPopupKeyboardFocus
window.getTabbables = getTabbables
window.isTextEntry = isTextEntry
