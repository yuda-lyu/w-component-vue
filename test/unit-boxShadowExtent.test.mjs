import assert from 'assert'
import getBoxShadowExtent from '../src/js/getBoxShadowExtent.mjs'


//unit-boxShadowExtent: 由瀏覽器計算後之box-shadow字串推算陰影向四邊外延之距離, 供不換列橫向捲動列預留邊距


let ZERO = { top: 0, right: 0, bottom: 0, left: 0 }


describe('unit-boxShadowExtent', function() {

    it('單層: 外延為模糊半徑加擴散, 再依偏移分配到各邊, 負值取0', function() {
        assert.deepStrictEqual(getBoxShadowExtent('rgb(0, 0, 0) 0px 12px 20px -10px'), { top: 0, right: 10, bottom: 22, left: 10 })
        assert.deepStrictEqual(getBoxShadowExtent('rgb(0, 0, 0) 3px -4px 10px 2px'), { top: 16, right: 15, bottom: 8, left: 9 })
        assert.deepStrictEqual(getBoxShadowExtent('rgb(0, 0, 0) -30px 0px 5px 0px'), { top: 5, right: 0, bottom: 5, left: 35 })
    })

    it('多層取各邊最大值, 顏色函數內之逗號不分層', function() {
        //WButtonChip作用中陰影(shadowActiveStyle預設)之計算值
        let s = 'rgba(255, 152, 0, 0.28) 0px 12px 20px -10px, rgba(0, 0, 0, 0.12) 0px 4px 20px 0px, rgba(255, 152, 0, 0.2) 0px 7px 8px -5px'
        assert.deepStrictEqual(getBoxShadowExtent(s), { top: 16, right: 20, bottom: 24, left: 20 })
        assert.deepStrictEqual(getBoxShadowExtent('rgb(1, 2, 3) 0px 0px 0px 7px, rgb(1, 2, 3) 0px 0px 0px 3px'), { top: 7, right: 7, bottom: 7, left: 7 })
    })

    it('省略之模糊與擴散視為0; 顏色函數內之數值不計入長度', function() {
        assert.deepStrictEqual(getBoxShadowExtent('rgb(10, 20, 30) 2px 3px'), { top: 0, right: 2, bottom: 3, left: 0 })
        assert.deepStrictEqual(getBoxShadowExtent('color(srgb 0 0 0 / 0.5) 0px 0px 4px'), { top: 4, right: 4, bottom: 4, left: 4 })
        assert.deepStrictEqual(getBoxShadowExtent('oklab(0.5 0.1 -0.1) 1px 1px 2px 0px'), { top: 1, right: 3, bottom: 3, left: 1 })
    })

    it('括號內之內容一律不計入長度, 即使含px記法; 括號外之長度照計', function() {
        assert.deepStrictEqual(getBoxShadowExtent('rgb(10px, 20px, 30px) 2px 3px'), { top: 0, right: 2, bottom: 3, left: 0 })
        assert.deepStrictEqual(getBoxShadowExtent('2px 3px rgba(9px, 9px, 9px, 0.5) 4px'), { top: 1, right: 6, bottom: 7, left: 2 })
    })

    it('內陰影不外延; 指數記法之長度可解析', function() {
        assert.deepStrictEqual(getBoxShadowExtent('rgb(0, 0, 0) 0px 0px 0px 9px inset'), ZERO)
        assert.deepStrictEqual(getBoxShadowExtent('rgb(0, 0, 0) 0px 0px 0px 9px inset, rgb(0, 0, 0) 0px 0px 0px 2px'), { top: 2, right: 2, bottom: 2, left: 2 })
        assert.deepStrictEqual(getBoxShadowExtent('rgb(0, 0, 0) 1e+1px 0px 0px 0px'), { top: 0, right: 10, bottom: 0, left: 0 })
    })

    it('none、空字串、非字串與不足兩個長度者不外延', function() {
        assert.deepStrictEqual(getBoxShadowExtent('none'), ZERO)
        assert.deepStrictEqual(getBoxShadowExtent(''), ZERO)
        assert.deepStrictEqual(getBoxShadowExtent(undefined), ZERO)
        assert.deepStrictEqual(getBoxShadowExtent(null), ZERO)
        assert.deepStrictEqual(getBoxShadowExtent('rgb(0, 0, 0) 5px'), ZERO)
        assert.deepStrictEqual(getBoxShadowExtent('rgb(0, 0, 0)'), ZERO)
    })

})
