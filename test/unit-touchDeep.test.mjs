import assert from 'assert/strict'
import touchDeep from '../src/js/touchDeep.mjs'


//unit-touchDeep: 巢狀資料之走訪, 以帶getter之物件記錄讀到之欄位


//node, 每個欄位被讀取時記入log之物件
function node(name, o, log) {
    let r = {}
    Object.keys(o).forEach((k) => {
        Object.defineProperty(r, k, {
            enumerable: true,
            configurable: true,
            get: () => {
                log.push(`${name}.${k}`)
                return o[k]
            },
        })
    })
    return r
}


describe('unit-touchDeep', function() {

    it('陣列與物件之全部層級各讀一次', function() {
        let log = []
        let c = node('c', { x: 1 }, log)
        let b = node('b', { list: [c, [c, node('d', { y: 2 }, log)]], z: null }, log)
        touchDeep([b, 'text', 5, undefined])
        assert.deepEqual(log.sort(), ['b.list', 'b.z', 'c.x', 'd.y'])
    })

    it('循環參照與極深之鏈不堆疊溢位', function() {
        let p = { text: 'P' }
        let c = { text: 'c', parent: p }
        p.children = [c]
        touchDeep([p, c])
        let top = { v: 0 }
        let n = top
        for (let i = 0; i < 300000; i++) {
            n.next = {}
            n = n.next
        }
        let log = []
        n.end = node('end', { x: 1 }, log)
        touchDeep(top)
        assert.deepEqual(log, ['end.x'])
    })

    it('元件實例、標記不需響應式者、凍結物件、非一般物件不走訪; 原始值不拋錯', function() {
        let log = []
        let mk = (name, extra = {}) => Object.assign(node(name, { x: 1 }, log), extra)
        let map = new Map([['k', mk('map')]])
        map.own = mk('mapOwn')
        touchDeep([mk('vm', { _isVue: true }), mk('skip', { __v_skip: true }), Object.freeze(mk('frozen')), map, mk('ok')])
        assert.deepEqual(log, ['ok.x'])
        for (let v of [null, undefined, '', 'a', 0, NaN, true, () => {}, Symbol('s')]) {
            touchDeep(v)
        }
    })

})
