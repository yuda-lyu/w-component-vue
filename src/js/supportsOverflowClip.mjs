
/**
 * 瀏覽器是否支援overflow:clip(Chrome與Edge 90、Firefox 81、Safari 16起)，無CSS.supports(非瀏覽器環境、極舊瀏覽器)者視為不支援
 *
 * 只負責裁切之容器不宜用overflow:hidden：其仍是捲動容器，子孫被聚焦、scrollIntoView或錨點導向時瀏覽器會捲動它，而使用者捲不回來；
 * overflow:clip不是捲動容器，任何路徑皆不能捲動它，惟不建立區塊格式化脈絡，須併用display:flow-root；不支援者退回hidden
 *
 * @returns {Boolean} 回傳是否支援布林值
 */
function supportsOverflowClip() {
    return typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('overflow', 'clip')
}


export default supportsOverflowClip
