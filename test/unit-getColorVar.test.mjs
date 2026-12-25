import assert from 'assert/strict'
import getColorVar from '../src/js/getColorVar.mjs'


//unit-getColorVar: 由顏色prop產生行內樣式之CSS變數宣告, 等於預設或未給時不輸出


describe('unit-getColorVar', function() {

    it('給予之色輸出為變數宣告, 顏色名稱先轉為色碼', function() {
        assert.equal(getColorVar('--c', '#ff6600', '#1e88e5'), '--c:#ff6600;')
        assert.equal(getColorVar('--x-y', 'blue darken-2', '#1e88e5'), '--x-y:#1976d2;')
        assert.equal(getColorVar('--c', 'rgba(255, 255, 255, 0.6)', 'rgba(0,0,0,0.3)'), '--c:rgba(255, 255, 255, 0.6);')
        assert.equal(getColorVar('--c', 'transparent', '#1e88e5'), '--c:rgba(0,0,0,0);')
    })

    it('等於預設色(不分大小寫與空白, 含轉換後相同之顏色名稱)時為空字串', function() {
        for (let c of ['#1e88e5', '#1E88E5', ' #1e88e5 ', 'blue darken-1']) {
            assert.equal(getColorVar('--c', c, '#1e88e5'), '', c)
        }
        assert.equal(getColorVar('--c', 'rgba(0, 0, 0, 0.3)', 'rgba(0,0,0,0.3)'), '')
        assert.equal(getColorVar('--c', 'rgba(0,0,0,.6)', 'RGBA(0, 0, 0, .6)'), '')
    })

    it('未給予(非字串、空字串)時為空字串, 不拋錯', function() {
        for (let c of [undefined, null, '', 0, 123, true, NaN, {}, [], ['#fff'], () => '#fff']) {
            assert.equal(getColorVar('--c', c, '#1e88e5'), '', String(c))
        }
    })

    it('去除分號, 不會於樣式字串內成為另一個宣告', function() {
        assert.equal(getColorVar('--c', 'red;position:fixed;', '#1e88e5'), '--c:redposition:fixed;')
    })

})
