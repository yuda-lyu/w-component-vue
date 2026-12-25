/**
 * 走訪巢狀資料之全部層級並讀取各欄位，供於computed或watch之getter內登記響應式依賴
 *
 * 用以取代watch之deep:true：後者以遞迴走訪且只以響應式標記判定是否走過，遇未經響應式處理之循環參照(如節點之parent與children)會堆疊溢位。
 * 本函數以自帶之已訪集合與堆疊迭代走訪，循環參照與極深之鏈皆可。
 * 只走訪陣列與一般物件；元件實例、標記不需響應式者、凍結物件(內容不會改變)、DOM元素與其他內建物件略過。
 *
 * @param {*} v 輸入任意資料
 */
function touchDeep(v) {
    let seen = new Set()
    let stack = [v]
    while (stack.length > 0) {
        let o = stack.pop()
        let isTarget = Array.isArray(o) || Object.prototype.toString.call(o) === '[object Object]'
        if (!isTarget || seen.has(o) || o._isVue || o.__v_skip || Object.isFrozen(o)) {
            continue
        }
        seen.add(o)
        for (let k of Object.keys(o)) {
            stack.push(o[k])
        }
    }
}


export default touchDeep
