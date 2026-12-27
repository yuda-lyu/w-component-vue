import assert from 'assert/strict'
import parseDirection from '../src/js/parseDirection.mjs'
import parseSpace from '../src/js/parseSpace.mjs'
import binarySearch from '../src/js/binarySearch.mjs'


//unit-parseSpace: 內外距設定物件之解析(parseDirection, parseSpace), 與動態清單所用之binarySearch
//  有效數字之輸出與改動前逐字相同; 數字字串視同數字; 無效值視同未給(規則帳本〈R-NUM〉)


//BADS, 無效值
let BADS = [null, undefined, '', ' ', true, NaN, Infinity, -Infinity, 'Infinity', 'abc', '5px', '0x10', {}, [], [5]]


describe('unit-parseSpace', function() {


    describe('parseDirection', function() {

        it('h與v為兩向共用, 個別方向優先; 未給者為def', function() {
            assert.deepEqual(parseDirection({ h: 5, v: 3 }, { def: 0 }), { left: 5, right: 5, top: 3, bottom: 3 })
            assert.deepEqual(parseDirection({ h: 5, v: 3, left: 1, bottom: -2 }, { def: 0 }), { left: 1, right: 5, top: 3, bottom: -2 })
            assert.deepEqual(parseDirection({ left: 0.5 }, { def: 7 }), { left: 0.5, right: 7, top: 7, bottom: 7 })
            assert.deepEqual(parseDirection({}, { def: 0 }), { left: 0, right: 0, top: 0, bottom: 0 })
        })

        it('數字字串轉為數字; 無效值視同未給, 個別方向無效時仍取h或v', function() {
            assert.deepEqual(parseDirection({ h: '5', v: ' 3 ', top: '1.5' }, { def: 0 }), { left: 5, right: 5, top: 1.5, bottom: 3 })
            for (let v of BADS) {
                assert.deepEqual(parseDirection({ h: v, v, left: v, right: v, top: v, bottom: v }, { def: 0 }), { left: 0, right: 0, top: 0, bottom: 0 }, String(JSON.stringify(v)))
                assert.deepEqual(parseDirection({ h: 5, v: 3, left: v, right: v, top: v, bottom: v }, { def: 0 }), { left: 5, right: 5, top: 3, bottom: 3 }, String(JSON.stringify(v)))
            }
        })

        it('type為text時只收字串, 數字視同未給', function() {
            assert.deepEqual(parseDirection({ h: 'a', top: 'b', bottom: 5 }, { type: 'text', def: '' }), { left: 'a', right: 'a', top: 'b', bottom: '' })
        })

    })


    describe('parseSpace', function() {

        it('有效數字: CSS四值字串', function() {
            assert.equal(parseSpace({ h: 5, v: 3 }), '3px 5px 3px 5px;')
            assert.equal(parseSpace({ left: 1, right: 2, top: 3, bottom: 4 }), '3px 2px 4px 1px;')
            assert.equal(parseSpace({ v: -1.5 }), '-1.5px 0px -1.5px 0px;')
            assert.equal(parseSpace({}), '0px 0px 0px 0px;')
            assert.equal(parseSpace({ h: 5, v: 3 }, { semicolon: false }), '3px 5px 3px 5px')
            assert.deepEqual(parseSpace({ h: 5, v: '3' }, { returnObj: true, ext: { top: 1 } }), { left: 5, right: 5, top: 4, bottom: 3 })
        })

        it('returnObj為true: 未給與無效之方向為數字0, 不得為字串', function() {
            assert.deepEqual(parseSpace({ left: 3 }, { returnObj: true }), { left: 3, right: 0, top: 0, bottom: 0 })
            for (let v of [...BADS, {}]) {
                assert.deepEqual(parseSpace({ h: v, v, left: v }, { returnObj: true }), { left: 0, right: 0, top: 0, bottom: 0 }, String(JSON.stringify(v)))
            }
        })

        it('數字字串與數字相加為數值和, 不得為字串相接', function() {
            assert.equal(parseSpace({ h: '5', v: '3' }, { ext: { left: 1, top: '2' } }), '5px 5px 3px 6px;')
        })

        it('設定或ext含無效值者該方向視同未給, 不得出現NaN或Infinity', function() {
            for (let v of BADS) {
                assert.equal(parseSpace({ h: v, v: 3 }), '3px 0px 3px 0px;', String(JSON.stringify(v)))
                assert.equal(parseSpace({ h: 5, v: 3 }, { ext: { left: v, right: v, top: v, bottom: v } }), '3px 5px 3px 5px;', String(JSON.stringify(v)))
            }
        })

        it('設定本身不是物件者四方向皆0', function() {
            for (let v of [null, undefined, 5, 'abc', []]) {
                assert.equal(parseSpace(v), '0px 0px 0px 0px;', String(JSON.stringify(v)))
            }
        })

    })


    describe('binarySearch', function() {

        let search = (vs) => binarySearch(vs, (i) => vs[i])

        it('回傳最靠近0而不大於0者之序號, 全大於0或全小於0時為null', function() {
            assert.equal(search([-9, -5, -1, 4, 8]), 2)
            assert.equal(search([-9, 0, 4, 8]), 1)
            assert.equal(search([1, 2, 3]), null)
            assert.equal(search([-3, -2, -1]), null)
        })

        it('取值皆為NaN(高度無效)時為null, 不拋錯', function() {
            assert.equal(search([NaN, NaN, NaN]), null)
            assert.equal(search([NaN]), null)
        })

    })

})
