import assert from 'assert/strict'
import isEqual from 'lodash-es/isEqual.js'
import cloneDeep from 'lodash-es/cloneDeep.js'
import createEqualIndex from '../src/js/createEqualIndex.mjs'


//createEqualIndex之契約測試: 以內容查找陣列中之元素, 結果恆等於逐一以lodash isEqual比對之第一個相等者
//
//行為表:
//  Q1 find(v)為第一個與v內容相等之元素之指標, 無者為-1
//  Q2 物件之鍵序不同(含巢狀與類別實例)視為相等; 數字與其文字、缺鍵與值為undefined者不相等
//  Q3 無法轉文字之元素(循環參照、內含BigInt)、函數、Symbol、NaN、日期、包裝物件等亦與isEqual一致
//  Q4 比對次數不隨元素數平方成長
//  Q5 firsts為各元素之內容相等者中第一個之指標, 無重複者即其本身之指標


class Foo {
    constructor(a, b, swap) {
        if (swap) {
            this.b = b
            this.a = a
        }
        else {
            this.a = a
            this.b = b
        }
    }
}
let mkLoop = (n) => {
    let o = { n }
    o.self = o
    return o
}
let fun = () => 1


describe('createEqualIndex', function() {

    it('字串與物件: 取得第一個相等者之指標, 內容重複者皆得第一筆, 無相等者為-1', function() { //Q1
        let ix = createEqualIndex(['a', { id: 1 }, 'b', { id: 1 }, 'a'])
        assert.equal(ix.find('a'), 0)
        assert.equal(ix.find({ id: 1 }), 1)
        assert.equal(ix.find('b'), 2)
        assert.equal(ix.find('c'), -1)
        assert.equal(ix.find({ id: 2 }), -1)
        assert.equal(ix.find(undefined), -1)
        assert.equal(createEqualIndex([]).find('a'), -1)
    })

    it('鍵序不同之物件為相等, 巢狀與類別實例亦同; 類別實例與一般物件不相等', function() { //Q2
        let ix = createEqualIndex([{ a: 1, b: { c: 2, d: [{ e: 3, f: 4 }] } }, new Foo(1, 2)])
        assert.equal(ix.find({ b: { d: [{ f: 4, e: 3 }], c: 2 }, a: 1 }), 0)
        assert.equal(ix.find({ b: { d: [{ f: 4, e: 9 }], c: 2 }, a: 1 }), -1)
        assert.equal(ix.find(new Foo(1, 2, true)), 1)
        assert.equal(ix.find({ a: 1, b: 2 }), -1)
    })

    it('各型別之值兩兩查找: 結果與逐一以isEqual比對之第一個相等者相同', function() { //Q1～Q3
        let mk = () => [
            1, '1', 0, -0, NaN, null, undefined, true, 'true', '', Infinity, 5n, '5', fun, Symbol.for('s'),
            {}, [], [1], ['1'], [1, 2], [2, 1], { 0: 1 }, { a: undefined }, { a: null }, { a: 1 }, { a: '1' }, { a: 1, b: 2 }, { b: 2, a: 1 },
            { a: NaN }, { a: 5n }, { a: 6n }, { f: fun }, { a: { b: 1, c: 2 } }, { a: { c: 2, b: 1 } },
            new Date(0), new Date(1), new Date(NaN), new Date(0).toISOString(), Object(1), Object('1'), /x/, /y/,
            new Map([[1, 2]]), new Map([[1, 3]]), new Set([1]), new Foo(1, 2), new Foo(1, 2, true), new Foo(2, 1),
            Object.assign(Object.create(null), { a: 1 }), JSON.parse('{"__proto__": 1}'), JSON.parse('{"__proto__": 2}'),
            mkLoop(1), mkLoop(2), new Array(2), [undefined, undefined],
        ]
        let arr = mk().concat(mk())
        let ix = createEqualIndex(arr)
        let nHit = 0
        for (let v of [...mk(), ...mk().map(cloneDeep), 'none', { z: 1 }]) {
            let e = arr.findIndex((x) => isEqual(x, v))
            assert.equal(ix.find(v), e)
            nHit += e >= 0 ? 1 : 0
        }
        assert.ok(nHit > 90, `有命中者${nHit}`)
        assert.deepEqual(ix.firsts, arr.map((v) => arr.findIndex((x) => isEqual(x, v))))
    })

    it('firsts: 各元素之內容相等者中第一個之指標', function() { //Q5
        assert.deepEqual(createEqualIndex(['a', { id: 1, n: 2 }, 'b', { n: 2, id: 1 }, 'a', 5n, { x: 5n }, { x: 5n }]).firsts, [0, 1, 2, 1, 0, 5, 6, 6])
        assert.deepEqual(createEqualIndex([]).firsts, [])
    })

    it('2000個相異物件逐一查找: 讀取欄位之次數與元素數成正比', function() { //Q4
        let n = 2000
        let nRead = 0
        let mk = (i) => {
            let o = { text: 'same' }
            Object.defineProperty(o, 'id', {
                get: () => {
                    nRead++
                    return i
                },
                enumerable: true,
            })
            return o
        }
        let arr = Array.from({ length: n }, (_, i) => mk(i))
        let ix = createEqualIndex(arr)
        for (let i = 0; i < n; i++) {
            assert.equal(ix.find(arr[i]), i)
        }
        assert.ok(nRead < 20 * n, `讀取${nRead}次`)
    })

})
