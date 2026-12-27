import assert from 'assert/strict'
import numOr, { lenOr } from '../src/js/numOr.mjs'


//unit-numOr: 元件數值prop之共用取值函數, 有效數字回數字, 無效或超出範圍回預設值


describe('unit-numOr', function() {

    it('有效數字: 數字原值, 十進位寫法之數字字串轉為數字', function() {
        let list = [
            [0, 0], [-0.5, -0.5], [12.5, 12.5], [1e21, 1e21], [Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
            ['0', 0], ['12.5', 12.5], [' 12.5 ', 12.5], ['-3', -3], ['+7', 7], ['.5', 0.5], ['5.', 5], ['1e3', 1000], ['1E-2', 0.01],
        ]
        for (let [v, r] of list) {
            assert.equal(numOr(v, 'def'), r, JSON.stringify(v))
        }
    })

    it('無效: 一律回預設值, 不回0亦不拋錯', function() {
        let list = [
            undefined, null, '', ' ', '\t\n', true, false, NaN, Infinity, -Infinity, 'Infinity', 'NaN', 'abc', '12px', '1,000', '0x10', '1e400',
            [], [5], {}, { valueOf: () => 5 }, () => 5, Symbol('a'), new Date(0),
        ]
        for (let v of list) {
            assert.equal(numOr(v, 7), 7, String(typeof v === 'symbol' ? 'symbol' : JSON.stringify(v)))
        }
    })

    it('預設值原樣回傳, 不檢查亦不轉換', function() {
        let o = {}
        assert.equal(numOr(null, o), o)
        assert.equal(numOr(null, null), null)
        assert.equal(numOr('x', '3'), '3')
        assert.equal(numOr(null), undefined)
    })

    it('opt限定範圍: min與max含端點, gt與lt不含端點, 超出者回預設值', function() {
        assert.equal(numOr(0, 9, { min: 0 }), 0)
        assert.equal(numOr(-0.001, 9, { min: 0 }), 9)
        assert.equal(numOr(0, 9, { gt: 0 }), 9)
        assert.equal(numOr('0.001', 9, { gt: 0 }), 0.001)
        assert.equal(numOr(1, 9, { max: 1 }), 1)
        assert.equal(numOr(1.001, 9, { max: 1 }), 9)
        assert.equal(numOr(1, 9, { lt: 1 }), 9)
        assert.equal(numOr('5', 9, { min: 0, max: 4 }), 9)
        assert.equal(numOr(null, 9, { min: 0 }), 9)
    })

    it('opt.use為timer: 毫秒以計時器上限檢查, 超過者回預設值而不夾到上限', function() {
        for (let [v, r] of [[0, 0], [12.5, 12.5], ['200', 200], [2147483647, 2147483647], [2147483648, 9], [-1, 9], [NaN, 9], [Infinity, 9], ['abc', 9]]) {
            assert.equal(numOr(v, 9, { use: 'timer' }), r, String(v))
        }
    })

    it('lenOr: 有效數字加px, CSS字串原樣, 其餘回預設值', function() {
        for (let [v, r] of [[0, '0px'], [12.5, '12.5px'], [-3, '-3px'], ['20', '20px'], [' 20 ', '20px'], ['50%', '50%'], ['2rem', '2rem'], ['calc( 100% - 5px )', 'calc( 100% - 5px )'], ['auto', 'auto']]) {
            assert.equal(lenOr(v, 'def'), r, JSON.stringify(v))
        }
        for (let v of [undefined, null, '', ' ', NaN, Infinity, -Infinity, 'Infinity', '0x10', true, {}, [], [5]]) {
            assert.equal(lenOr(v, 'def'), 'def', String(JSON.stringify(v)))
        }
    })

})
