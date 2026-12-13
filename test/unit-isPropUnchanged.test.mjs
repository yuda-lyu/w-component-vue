import assert from 'assert'
import Vue from 'vue'
import isEqual from 'lodash-es/isEqual.js'
import isobj from 'wsemi/src/isobj.mjs'
import isPropUnchanged from '../src/js/isPropUnchanged.mjs'


//isPropUnchanged(nv, ov)之契約測試: Vue prop監看之新舊值比對, 回傳true代表視為未變更(watcher可略過)
//
//行為表(判定依序, 「物件」指wsemi isobj為真者, 即一般物件與類別實例):
//  B1 同一參照(===)且為物件       -> false(已變更: deep watcher偵得物件內部異動)
//  B2 同一參照(===)且非物件       -> true (原始值相同視為未變更)
//  B3 不同參照且兩者皆為物件      -> 以lodash isEqual比對內容(B3a相同 -> true, B3b不同 -> false)
//  B4 其餘                        -> false(含不同之原始值、物件對原始值、NaN對NaN、非物件之不同參照)
//下列各案以註解「格:」標明所對應之行為表格, 追溯表見各describe


//測試用之類別實例與無原型物件
class Foo {
    constructor(a) {
        this.a = a
    }
}
class Bar {
    constructor(a) {
        this.a = a
    }
}
let mkNullProto = (a) => {
    let o = Object.create(null)
    o.a = a
    return o
}
let fnShared = () => 1


//assertFlag, 斷言結果為嚴格布林值
let assertFlag = (nv, ov, expected, msg) => {
    assert.strictEqual(isPropUnchanged(nv, ov), expected, msg)
}


describe(`isPropUnchanged`, function() {

    describe(`B1 同一參照之物件`, function() {

        it(`一般物件視為已變更`, function() { //格:B1
            let o = { renderer: 'svg' }
            assertFlag(o, o, false)
        })

        it(`巢狀物件與陣列視為已變更`, function() { //格:B1
            let o = { a: { b: [1, { c: 2 }] } }
            assertFlag(o, o, false)
        })

        it(`空物件視為已變更`, function() { //格:B1
            let o = {}
            assertFlag(o, o, false)
        })

        it(`類別實例與無原型物件視為已變更`, function() { //格:B1
            let f = new Foo(1)
            let n = mkNullProto(1)
            assert.strictEqual(isobj(f), true, '前提: 類別實例為物件')
            assert.strictEqual(isobj(n), true, '前提: 無原型物件為物件')
            assertFlag(f, f, false)
            assertFlag(n, n, false)
        })

        it(`內部就地異動後仍為同一參照, 視為已變更(deep watcher偵測到內部異動, 如push資料點)`, function() { //格:B1
            let o = { series: [{ data: [1, 2] }] }
            let ov = o
            o.series[0].data.push(3)
            assertFlag(o, ov, false)
        })

    })

    describe(`B2 同一參照之原始值`, function() {

        it(`字串、數字、布林、null、undefined、bigint、symbol相同時視為未變更`, function() { //格:B2
            let sym = Symbol('s')
            for (let v of ['dark', '', 'a', 0, 1, -1, 1.5, Infinity, -Infinity, true, false, null, undefined, 1n, 0n, sym, Symbol.for('k')]) {
                assertFlag(v, v, true, `值: ${typeof v === 'symbol' || typeof v === 'bigint' ? String(v) : JSON.stringify(v)}`)
            }
            assertFlag(Symbol.for('k'), Symbol.for('k'), true, '註冊之symbol, 不同呼叫取得同一值')
        })

        it(`0與-0因0 === -0成立, 視為未變更`, function() { //格:B2
            assertFlag(0, -0, true)
            assertFlag(-0, 0, true)
        })

    })

    describe(`B3 不同參照之兩物件以isEqual比對`, function() {

        it(`B3a 內容相同之不同物件(模板物件字面值)視為未變更`, function() { //格:B3a
            assertFlag({ renderer: 'svg' }, { renderer: 'svg' }, true)
            assertFlag({ series: [{ data: [1, 2] }] }, { series: [{ data: [1, 2] }] }, true)
        })

        it(`B3a 內容相同之巢狀物件與陣列視為未變更(例如theme之color陣列)`, function() { //格:B3a
            assertFlag({ color: ['#c23531', '#2f4554'] }, { color: ['#c23531', '#2f4554'] }, true)
            assertFlag({ a: { b: { c: [1, { d: 4 }] } } }, { a: { b: { c: [1, { d: 4 }] } } }, true)
        })

        it(`B3a 空物件、鍵順序不同、含NaN、含0與-0、含內容相同之Date、含同一函數參照者視為未變更`, function() { //格:B3a
            assertFlag({}, {}, true)
            assertFlag({ a: 1, b: 2 }, { b: 2, a: 1 }, true)
            assertFlag({ a: NaN }, { a: NaN }, true)
            assertFlag({ a: 0 }, { a: -0 }, true)
            assertFlag({ d: new Date(5) }, { d: new Date(5) }, true)
            assertFlag({ f: fnShared }, { f: fnShared }, true)
        })

        it(`B3a 同建構子之類別實例與無原型物件, 內容相同視為未變更`, function() { //格:B3a
            assertFlag(new Foo(1), new Foo(1), true)
            assertFlag(mkNullProto(1), mkNullProto(1), true)
        })

        it(`B3a 無原型物件與成員相同之一般物件(isEqual不比對無建構子者), 視為未變更`, function() { //格:B3a
            assert.strictEqual(isEqual(mkNullProto(1), { a: 1 }), true, '前提: isEqual判為相等')
            assertFlag(mkNullProto(1), { a: 1 }, true)
            assertFlag({ a: 1 }, mkNullProto(1), true)
        })

        it(`B3b 內容不同之物件視為已變更`, function() { //格:B3b
            assertFlag({ renderer: 'svg' }, { renderer: 'canvas' }, false)
            assertFlag({ color: ['#c23531'] }, { color: ['#2f4554'] }, false)
            assertFlag({ series: [{ data: [1, 2] }] }, { series: [{ data: [1, 3] }] }, false)
        })

        it(`B3b 巢狀值不同、陣列長度不同、多一個鍵、少一個鍵視為已變更`, function() { //格:B3b
            assertFlag({ a: { b: { c: [1, { d: 4 }] } } }, { a: { b: { c: [1, { d: 5 }] } } }, false)
            assertFlag({ a: [1, 2] }, { a: [1, 2, 3] }, false)
            assertFlag({ a: 1 }, { a: 1, b: 2 }, false)
            assertFlag({ a: 1, b: 2 }, { a: 1 }, false)
        })

        it(`B3b 值為undefined之鍵與無此鍵、字串'1'與數字1、內容不同之Date、不同函數參照視為已變更`, function() { //格:B3b
            assertFlag({ a: undefined }, {}, false)
            assertFlag({}, { a: undefined }, false)
            assertFlag({ a: '1' }, { a: 1 }, false)
            assertFlag({ d: new Date(5) }, { d: new Date(6) }, false)
            assertFlag({ f: () => 1 }, { f: () => 1 }, false)
        })

        it(`B3b 類別實例與一般物件、不同建構子之類別實例, 即使成員相同亦視為已變更(依isEqual)`, function() { //格:B3b
            assertFlag(new Foo(1), { a: 1 }, false)
            assertFlag({ a: 1 }, new Foo(1), false)
            assertFlag(new Foo(1), new Bar(1), false)
        })

        it(`B3 以等價類標註之物件池逐對比對, 結果須與等價類一致(不同參照之物件以內容判定)`, function() { //格:B3a與B3b
            //pool, [等價類, 建構函式, 自身是否等於自身之新複本]; 同類之項互為isEqual, 不同類互不相等(無原型物件之isEqual非遞移, 不入池, 另見上案)
            let pool = [
                ['empty', () => ({}), true],
                ['a1', () => ({ a: 1 }), true],
                ['a2', () => ({ a: 2 }), true],
                ['a1b2', () => ({ a: 1, b: 2 }), true],
                ['a1b2', () => ({ b: 2, a: 1 }), true],
                ['aStr1', () => ({ a: '1' }), true],
                ['aUndef', () => ({ a: undefined }), true],
                ['aNaN', () => ({ a: NaN }), true],
                ['a0', () => ({ a: 0 }), true],
                ['a0', () => ({ a: -0 }), true],
                ['arr12', () => ({ a: [1, 2] }), true],
                ['arr13', () => ({ a: [1, 3] }), true],
                ['arr123', () => ({ a: [1, 2, 3] }), true],
                ['deep4', () => ({ a: { b: { c: [1, { d: 4 }] } } }), true],
                ['deep5', () => ({ a: { b: { c: [1, { d: 5 }] } } }), true],
                ['date5', () => ({ d: new Date(5) }), true],
                ['date6', () => ({ d: new Date(6) }), true],
                ['fnShared', () => ({ f: fnShared }), true],
                ['fnFresh', () => ({ f: () => 1 }), false], //每次建立新函數, 不同參照之函數互不相等
                ['foo1', () => new Foo(1), true],
                ['bar1', () => new Bar(1), true],
            ]
            let n = 0
            let nTrue = 0
            let nFalse = 0
            for (let i = 0; i < pool.length; i++) {
                for (let j = 0; j < pool.length; j++) {
                    let nv = pool[i][1]()
                    let ov = pool[j][1]()
                    assert.notStrictEqual(nv, ov)
                    let expected = pool[i][0] === pool[j][0] && pool[i][2]
                    assertFlag(nv, ov, expected, `pool[${i}](${pool[i][0]}) vs pool[${j}](${pool[j][0]})`)
                    n++
                    if (expected) {
                        nTrue++
                    }
                    else {
                        nFalse++
                    }
                }
            }
            assert.strictEqual(n, pool.length * pool.length)
            assert.ok(nTrue >= 20 && nFalse >= 400, `前提: 物件池須同時含相同與不同之配對(true:${nTrue}, false:${nFalse})`)
        })

    })

    describe(`B4 其餘視為已變更`, function() {

        it(`原始值不同視為已變更`, function() { //格:B4
            assertFlag('dark', '', false)
            assertFlag('', 'dark', false)
            assertFlag('dark', 'light', false)
            assertFlag(1, 2, false)
            assertFlag(true, false, false)
        })

        it(`型別不同之原始值(不做寬鬆相等)視為已變更`, function() { //格:B4
            assertFlag('1', 1, false)
            assertFlag(0, '', false)
            assertFlag(0, false, false)
            assertFlag(1, true, false)
            assertFlag(0, null, false)
            assertFlag(null, undefined, false)
            assertFlag(undefined, null, false)
        })

        it(`NaN對NaN因NaN !== NaN不屬同一參照, 且非兩物件, 視為已變更`, function() { //格:B4
            assertFlag(NaN, NaN, false)
            assertFlag(NaN, 1, false)
            assertFlag(1, NaN, false)
        })

        it(`以等價類逐對比對原始值: 僅===成立者為未變更`, function() { //格:B2與B4
            let sym = Symbol('s')
            let pool = ['dark', '', 'a', 0, -0, 1, 2, 1.5, NaN, Infinity, -Infinity, true, false, null, undefined, 1n, 0n, sym, Symbol('s'), Symbol.for('k')]
            let nTrue = 0
            let nFalse = 0
            for (let nv of pool) {
                for (let ov of pool) {
                    let expected = nv === ov
                    assertFlag(nv, ov, expected, `${String(nv)} vs ${String(ov)}`)
                    if (expected) {
                        nTrue++
                    }
                    else {
                        nFalse++
                    }
                }
            }
            assert.ok(nTrue >= pool.length - 1 && nFalse >= 300, `前提: 須同時含相同與不同之配對(true:${nTrue}, false:${nFalse})`)
        })

        it(`物件與原始值、null、undefined之間視為已變更(雙向)`, function() { //格:B4
            assertFlag({ color: [] }, 'dark', false)
            assertFlag('dark', { color: [] }, false)
            assertFlag(null, {}, false)
            assertFlag({}, null, false)
            assertFlag(undefined, {}, false)
            assertFlag({}, undefined, false)
            assertFlag({ a: 1 }, 1, false)
            assertFlag(0, {}, false)
            assertFlag({}, '', false)
        })

        it(`物件與陣列之間視為已變更(雙向)`, function() { //格:B4
            assertFlag({}, [], false)
            assertFlag([], {}, false)
        })

        it(`陣列、Date、Map、Set、函數不屬物件(isobj為假): 同一參照視為未變更`, function() { //格:B2(isobj為假之類別)
            let a = [1]
            let d = new Date(0)
            let m = new Map()
            let s = new Set([1])
            let f = () => 1
            for (let v of [a, d, m, s, f]) {
                assert.strictEqual(isobj(v), false, '前提: 非物件')
                assertFlag(v, v, true)
            }
        })

        it(`陣列、Date、Map、Set、函數不屬物件(isobj為假): 不同參照即使內容相同亦視為已變更`, function() { //格:B4(isobj為假之類別)
            for (let [x, y] of [[[1], [1]], [new Date(0), new Date(0)], [new Map(), new Map()], [new Set([1]), new Set([1])], [() => 1, () => 1]]) {
                assert.strictEqual(isobj(x), false, '前提: 非物件')
                assert.strictEqual(isobj(y), false, '前提: 非物件')
                assertFlag(x, y, false)
            }
            //前提: 其中內容相同者, isEqual會判為相等(故視為已變更係由物件判定而來)
            assert.strictEqual(isEqual([1], [1]), true)
            assert.strictEqual(isEqual(new Date(0), new Date(0)), true)
            assert.strictEqual(isEqual(new Map(), new Map()), true)
            assert.strictEqual(isEqual(new Set([1]), new Set([1])), true)
        })

        it(`僅一方為物件(isobj為真)時不比較內容(雙向)`, function() { //格:B4(兩者皆為物件才比較)
            //x自設Symbol.toStringTag為'Object'而通過isobj, 但isEqual仍依其陣列本質判為與[1]相等, 故只有「兩者皆為物件」之判定能使結果為已變更
            let x = [1]
            x[Symbol.toStringTag] = 'Object'
            let y = [1]
            assert.strictEqual(isobj(x), true, '前提: x通過isobj')
            assert.strictEqual(isobj(y), false, '前提: y不通過isobj')
            assert.strictEqual(isEqual(x, y), true, '前提: isEqual判為相等')
            assertFlag(x, y, false)
            assertFlag(y, x, false)
        })

    })

    describe(`自下游既有案例逐案搬入(案名與斷言保留)`, function() {

        //以renderer、color為鍵之例
        it(`內容相同之不同物件(模板物件字面值)視為未變更`, function() { //格:B3a
            assert.strictEqual(isPropUnchanged({ renderer: 'svg' }, { renderer: 'svg' }), true)
        })

        it(`內容相同之巢狀物件與陣列視為未變更(例如theme之color陣列)`, function() { //格:B3a
            assert.strictEqual(isPropUnchanged({ color: ['#c23531', '#2f4554'] }, { color: ['#c23531', '#2f4554'] }), true)
        })

        it(`同一物件參照視為已變更(deep watcher偵測到物件內部異動)`, function() { //格:B1
            let o = { renderer: 'svg' }
            assert.strictEqual(isPropUnchanged(o, o), false)
        })

        it(`內容不同之物件視為已變更`, function() { //格:B3b
            assert.strictEqual(isPropUnchanged({ renderer: 'svg' }, { renderer: 'canvas' }), false)
            assert.strictEqual(isPropUnchanged({ color: ['#c23531'] }, { color: ['#2f4554'] }), false)
        })

        it(`原始值相同視為未變更, 不同視為已變更`, function() { //格:B2、B4
            assert.strictEqual(isPropUnchanged('dark', 'dark'), true)
            assert.strictEqual(isPropUnchanged('dark', ''), false)
        })

        it(`物件與原始值、null之間視為已變更`, function() { //格:B4
            assert.strictEqual(isPropUnchanged({ color: [] }, 'dark'), false)
            assert.strictEqual(isPropUnchanged(null, {}), false)
            assert.strictEqual(isPropUnchanged({}, null), false)
        })

        //以series為鍵之例
        it(`內容相同之不同物件(模板物件字面值)視為未變更(series之例)`, function() { //格:B3a
            assert.strictEqual(isPropUnchanged({ series: [{ data: [1, 2] }] }, { series: [{ data: [1, 2] }] }), true)
        })

        it(`同一物件參照視為已變更(deep watcher偵測到內部異動, 如push資料點)`, function() { //格:B1
            let o = { series: [{ data: [1, 2] }] }
            assert.strictEqual(isPropUnchanged(o, o), false)
        })

        it(`內容不同之物件視為已變更(series之例)`, function() { //格:B3b
            assert.strictEqual(isPropUnchanged({ series: [{ data: [1, 2] }] }, { series: [{ data: [1, 3] }] }), false)
        })

    })

    describe(`接線: Vue2 deep watcher之新舊值`, function() {

        let wait = (vm) => new Promise((resolve) => vm.$nextTick(resolve))

        it(`物件prop: 內部異動(同一參照)為已變更, 換成內容不同之新物件為已變更, 換成內容相同之新物件為未變更`, async function() { //格:B1、B3b、B3a
            let calls = []
            let vm = new Vue({
                data: { opts: { list: [1, 2] } },
                watch: {
                    opts: {
                        deep: true,
                        handler: function(nv, ov) {
                            calls.push({ same: nv === ov, unchanged: isPropUnchanged(nv, ov) })
                        },
                    },
                },
            })
            try {
                //內部異動, Vue對deep watcher給同一參照之新舊值
                vm.opts.list.push(3)
                await wait(vm)

                //新物件且內容不同
                vm.opts = { list: [1, 2, 3, 4] }
                await wait(vm)

                //新物件但內容相同(如模板物件字面值每次重繪)
                vm.opts = { list: [1, 2, 3, 4] }
                await wait(vm)
            }
            finally {
                vm.$destroy()
            }
            assert.deepStrictEqual(calls, [
                { same: true, unchanged: false },
                { same: false, unchanged: false },
                { same: false, unchanged: true },
            ])
        })

        it(`原始值prop: 值改變時為已變更`, async function() { //格:B4
            let calls = []
            let vm = new Vue({
                data: { theme: 'dark' },
                watch: {
                    theme: function(nv, ov) {
                        calls.push(isPropUnchanged(nv, ov))
                    },
                },
            })
            try {
                vm.theme = ''
                await wait(vm)
                vm.theme = 'light'
                await wait(vm)
            }
            finally {
                vm.$destroy()
            }
            assert.deepStrictEqual(calls, [false, false])
        })

    })

})
