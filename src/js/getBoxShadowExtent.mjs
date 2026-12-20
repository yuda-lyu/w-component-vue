//getBoxShadowExtent, 由瀏覽器計算後之box-shadow字串(長度已正規化為px)推算陰影自元素邊框向四邊外延之距離(px)
//各層之外延為模糊半徑加擴散再加減偏移(同瀏覽器之繪製範圍), 取各層最大值; 內陰影(inset)與'none'不外延
function getBoxShadowExtent(str) {
    let ext = { top: 0, right: 0, bottom: 0, left: 0 }

    //check
    if (typeof str !== 'string' || str === 'none') {
        return ext
    }

    //layers, 以括號外之逗號分層(顏色函數內之逗號不分)
    str.split(/,(?![^()]*\))/).forEach((layer) => {

        //check
        if (/\binset\b/.test(layer)) {
            return
        }

        //lengths, 依序為x位移, y位移, 模糊半徑, 擴散
        let ls = layer.replace(/[a-z-]*\([^()]*\)/g, ' ').match(/-?\d*\.?\d+(?:e[+-]?\d+)?px/g)

        //check
        if (!ls || ls.length < 2) {
            return
        }

        let [x, y, blur = 0, spread = 0] = ls.map((v) => parseFloat(v))
        let r = blur + spread

        ext.top = Math.max(ext.top, r - y)
        ext.right = Math.max(ext.right, r + x)
        ext.bottom = Math.max(ext.bottom, r + y)
        ext.left = Math.max(ext.left, r - x)

    })

    return ext
}


export default getBoxShadowExtent
