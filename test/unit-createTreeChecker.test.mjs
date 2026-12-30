import assert from 'assert/strict'
import createTreeChecker from '../src/js/createTreeChecker.mjs'
import getTreeParents from '../src/js/getTreeParents.mjs'


//createTreeChecker與getTreeParents之契約測試: WTree勾選節點之計算
//
//行為表:
//  K1 勾選或取消某節點, 其全部子孫同改
//  K2 各層父節點之狀態由其子節點決定: 皆勾選為checked, 皆未勾選為unchecked, 其餘為checkedPartially
//  K3 getSelections為勾選中(checked)之節點, 次序為勾選之先後(自己、子孫依列序、父節點由近而遠); 取消後再勾選者排至最後
//  K4 所給之已勾選項目為初值, 主鍵已在其中者不重複加入、保留原物件
//  K5 項目為複本, 不含子項目欄位與level、nk、msg
//  K6 主鍵以嚴格相等分辨(1與'1'不同), 可為任意字串; 主鍵為null或undefined之節點不列入, 所給之已勾選項目亦同
//  K7 耗時不隨節點數平方成長: 逐一勾選同一父節點之全部子節點, 讀取層級之次數與節點數成正比


//mkItems, 由巢狀資料攤平為樹狀列
let mkItems = (data, keyChildren = 'children') => {
    let items = []
    let walk = (v, level, nk) => {
        items.push({ row: { checked: 'unchecked', item: { ...v, level, nk } } })
        ;(v[keyChildren] || []).forEach((c, i) => walk(c, level + 1, [...nk, keyChildren, i]))
    }
    data.forEach((v, i) => walk(v, 0, [i]))
    return items
}

let opt = { keyPrimary: 'id', keyChildren: 'children' }
let ids = (checker) => checker.getSelections().map((v) => v.id)
let states = (items) => items.map((v) => ({ checked: 'v', unchecked: '.', checkedPartially: '-' })[v.row.checked]).join('')

//DATA, 列序為 a, a1, a1x, a1y, a2, b, b1
let DATA = () => [
    { id: 'a', children: [{ id: 'a1', children: [{ id: 'a1x' }, { id: 'a1y' }] }, { id: 'a2' }] },
    { id: 'b', children: [{ id: 'b1' }] },
]


describe('createTreeChecker', function() {

    it('getTreeParents: 各節點之父節點指標, 頂層節點為-1; 兄弟之間隔著他人之子孫者亦正確', function() {
        assert.deepEqual([...getTreeParents(mkItems(DATA()))], [-1, 0, 1, 1, 0, -1, 5])
        assert.deepEqual([...getTreeParents([])], [])
    })

    it('getTreeParents: 無層級之列(項目不是物件)為-1, 不影響其他列', function() {
        let items = mkItems(DATA())
        items.splice(2, 0, { row: { item: null } }, { row: { item: 'x' } })
        assert.deepEqual([...getTreeParents(items)], [-1, 0, -1, -1, 1, 1, 0, -1, 7])
    })

    it('勾選有子孫之節點: 自己與全部子孫為勾選, 次序為自己、子孫、父節點; 其他分支不變', function() { //K1、K2、K3
        let items = mkItems(DATA())
        let c = createTreeChecker(items, opt)
        c.check(1, 'checked')
        assert.equal(states(items), '-vvv...')
        assert.deepEqual(ids(c), ['a1', 'a1x', 'a1y'])
        c.check(4, 'checked')
        assert.equal(states(items), 'vvvvv..')
        assert.deepEqual(ids(c), ['a1', 'a1x', 'a1y', 'a2', 'a'])
    })

    it('逐一勾選子節點: 最後一個勾選時其父節點才為勾選, 並逐層往上', function() { //K2、K3
        let items = mkItems(DATA())
        let c = createTreeChecker(items, opt)
        c.check(4, 'checked')
        assert.equal(states(items), '-...v..')
        c.check(2, 'checked')
        assert.equal(states(items), '--v.v..')
        assert.deepEqual(ids(c), ['a2', 'a1x'])
        c.check(3, 'checked')
        assert.equal(states(items), 'vvvvv..')
        assert.deepEqual(ids(c), ['a2', 'a1x', 'a1y', 'a1', 'a'])
    })

    it('取消最底層節點: 各層父節點改為部分勾選並移出, 其餘之次序不變; 再勾選者排至最後', function() { //K2、K3
        let items = mkItems(DATA())
        let c = createTreeChecker(items, opt)
        c.check(0, 'checked')
        assert.deepEqual(ids(c), ['a', 'a1', 'a1x', 'a1y', 'a2'])
        c.check(2, 'unchecked')
        assert.equal(states(items), '--.vv..')
        assert.deepEqual(ids(c), ['a1y', 'a2'])
        c.check(2, 'checked')
        assert.equal(states(items), 'vvvvv..')
        assert.deepEqual(ids(c), ['a1y', 'a2', 'a1x', 'a1', 'a'])
        c.check(0, 'unchecked')
        assert.equal(states(items), '.......')
        assert.deepEqual(ids(c), [])
    })

    it('以既有之勾選狀態與已勾選項目為初值: 接續前次操作, 已在其中者保留原物件而不重複', function() { //K4
        let items = mkItems(DATA())
        let c1 = createTreeChecker(items, opt)
        c1.check(2, 'checked')
        let sels = c1.getSelections()
        let stale = { id: 'a1y', note: 'old' }
        let c2 = createTreeChecker(items, { ...opt, selections: [...sels, stale] })
        c2.check(3, 'checked')
        assert.equal(states(items), '-vvv...')
        let r = c2.getSelections()
        assert.deepEqual(r.map((v) => v.id), ['a1x', 'a1y', 'a1'])
        assert.ok(r[0] === sels[0])
        assert.ok(r[1] === stale)
    })

    it('項目為複本, 不含子項目欄位與攤平時所附加者; 子項目欄位可另指定', function() { //K5
        let data = [{ id: 'p', text: 'P', info: { n: 1 }, msg: 'm', nodes: [{ id: 'q' }] }]
        let items = mkItems(data, 'nodes')
        let c = createTreeChecker(items, { keyPrimary: 'id', keyChildren: 'nodes' })
        c.check(0, 'checked')
        let r = c.getSelections()
        assert.deepEqual(r, [{ id: 'p', text: 'P', info: { n: 1 } }, { id: 'q' }])
        assert.ok(r[0].info !== data[0].info)
    })

    it(`主鍵1與'1'為不同節點, 主鍵為內建成員名者可用; 主鍵為null或undefined者不列入但狀態照算`, function() { //K6
        let items = mkItems([{ id: 1 }, { id: '1' }, { id: 'constructor' }, { id: '__proto__' }, { id: 'root', children: [{ id: null }, { text: 'x' }] }])
        let c = createTreeChecker(items, opt)
        c.check(1, 'checked')
        c.check(0, 'checked')
        c.check(2, 'checked')
        c.check(3, 'checked')
        assert.deepEqual(ids(c), ['1', 1, 'constructor', '__proto__'])
        c.check(0, 'unchecked')
        assert.deepEqual(ids(c), ['1', 'constructor', '__proto__'])
        c.check(5, 'checked')
        assert.equal(states(items), '.vvv-v.')
        c.check(6, 'checked')
        assert.deepEqual(ids(c), ['1', 'constructor', '__proto__', 'root'])
    })

    it('所給之已勾選項目之主鍵為null、undefined或沒有主鍵者不列入, 其餘保留原物件與次序; 主鍵為0、false、空字串者不受影響', function() { //K4、K6
        let sels = [{ id: null, t: 1 }, { id: 0 }, { id: undefined }, { t: 2 }, null, { id: false }, { id: '' }, { id: 5 }]
        let c = createTreeChecker(mkItems([{ id: null }, { id: 1 }]), { ...opt, selections: sels })
        assert.deepEqual(ids(c), [0, false, '', 5])
        assert.ok(c.getSelections()[3] === sels[7], '保留原物件')
        c.check(1, 'checked')
        c.check(0, 'checked')
        assert.deepEqual(ids(c), [0, false, '', 5, 1])
    })

    it('隨機之樹與操作序列: 狀態與獨立之逐節點定義一致, 已勾選之集合即狀態為勾選者', function() { //K1～K3
        //rnd, 固定種子
        let seed = 20261229
        let rnd = () => {
            seed = (seed * 1103515245 + 12345) % 2147483648
            return seed / 2147483648
        }
        for (let t = 0; t < 60; t++) {
            //以每列之父節點隨機造樹, 節點號即主鍵
            let n = 2 + Math.floor(rnd() * 30)
            let kids = Array.from({ length: n }, () => [])
            let roots = []
            for (let i = 0; i < n; i++) {
                if (i === 0 || rnd() < 0.1) {
                    roots.push(i)
                }
                else {
                    kids[Math.floor(rnd() * i)].push(i)
                }
            }
            let mk = (i) => ({ id: i, children: kids[i].map(mk) })
            let items = mkItems(roots.map(mk))
            let order = items.map((v) => v.row.item.id)

            //參考: 只記葉節點之勾選, 其他節點由葉節點推得
            let on = new Set()
            let leaves = (i) => (kids[i].length === 0 ? [i] : kids[i].flatMap(leaves))
            let expect = (i) => {
                let ls = leaves(i)
                let m = ls.filter((x) => on.has(x)).length
                return m === ls.length ? 'checked' : (m === 0 ? 'unchecked' : 'checkedPartially')
            }
            let c = createTreeChecker(items, opt)
            for (let k = 0; k < 25; k++) {
                let ind = Math.floor(rnd() * n)
                let to = rnd() < 0.6 ? 'checked' : 'unchecked'
                c.check(ind, to)
                leaves(order[ind]).forEach((x) => (to === 'checked' ? on.add(x) : on.delete(x)))
                assert.deepEqual(items.map((v) => v.row.checked), order.map(expect), `樹${t}操作${k}`)
                let sel = ids(c)
                assert.equal(new Set(sel).size, sel.length)
                assert.deepEqual([...sel].sort((x, y) => x - y), order.filter((i) => expect(i) === 'checked').sort((x, y) => x - y))
            }
        }
    })

    it('同一父節點之3000個子節點逐一勾選: 讀取層級之次數與節點數成正比', function() { //K7
        let n = 3000
        let nRead = 0
        let items = mkItems([{ id: 'r', children: Array.from({ length: n }, (_, i) => ({ id: i })) }])
        items.forEach((v) => {
            let level = v.row.item.level
            Object.defineProperty(v.row.item, 'level', {
                get: () => {
                    nRead++
                    return level
                },
                enumerable: true,
            })
        })
        let c = createTreeChecker(items, opt)
        for (let i = 1; i <= n; i++) {
            c.check(i, 'checked')
        }
        assert.equal(c.getSelections().length, n + 1)
        assert.ok(nRead < 20 * n, `讀取${nRead}次`)
    })

})
