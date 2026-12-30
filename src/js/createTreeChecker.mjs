import each from 'lodash-es/each.js'
import get from 'lodash-es/get.js'
import cloneDeep from 'lodash-es/cloneDeep.js'
import getTreeParents, { getTreeLevel } from './getTreeParents.mjs'


//createTreeChecker, WTree勾選節點之計算: 變更節點時一併變更其全部子孫, 並由子節點之狀態往上更新各層父節點
//  items: 樹狀列, 各列為{ row: { checked, item } }, item.level為層級, 各節點之子孫緊接於其後; 直接改寫各列之row.checked
//  opt.keyPrimary、opt.keyChildren: 主鍵與子項目之欄位; opt.selections: 已勾選之項目(直接取用, 不複製)
//  check(ind, checked): 變更第ind列為'checked'或'unchecked'
//  getSelections(): 取得已勾選之項目陣列, 次序為勾選之先後; 主鍵為null或undefined者不列入, opt.selections所給者亦同
//  各父節點之子節點數與已勾選數先計算一次再逐次增減, 已勾選之項目以主鍵建Map, 故一次操作之耗時與受影響之節點數成正比, 不隨全部節點數平方成長
function createTreeChecker(items, opt = {}) {
    let { keyPrimary, keyChildren, selections } = opt

    //kpSel, 以Map儲存使主鍵1與'1'視為不同, 且主鍵可為任意字串
    let kpSel = new Map()
    each(selections, (v) => {
        let pk = get(v, keyPrimary, null)
        if (pk !== null) {
            kpSel.set(pk, v)
        }
    })

    let n = items.length
    let parents = getTreeParents(items)
    let nChildren = new Int32Array(n)
    let nChecked = new Int32Array(n)
    let nUnchecked = new Int32Array(n)

    //count, 於父節點增減某勾選狀態之子節點數
    let count = (parent, checked, d) => {
        if (checked === 'checked') {
            nChecked[parent] += d
        }
        else if (checked === 'unchecked') {
            nUnchecked[parent] += d
        }
    }

    for (let i = 0; i < n; i++) {
        if (parents[i] >= 0) {
            nChildren[parents[i]]++
            count(parents[i], items[i].row.checked, 1)
        }
    }

    //copyItem, 複製項目, 不含子項目與攤平時所附加者, 避免複製父節點時使用過多記憶體
    let copyItem = (item) => {
        let t = {}
        each(item, (v, k) => {
            if (k !== keyChildren && k !== 'level' && k !== 'nk' && k !== 'msg') {
                t[k] = cloneDeep(v)
            }
        })
        return t
    }

    //modify, 變更單一節點之狀態, 並增減已勾選之項目
    let modify = (ind, checked) => {
        let row = items[ind].row
        let checkedOld = row.checked
        if (checkedOld === checked) {
            return
        }
        row.checked = checked

        if (parents[ind] >= 0) {
            count(parents[ind], checkedOld, -1)
            count(parents[ind], checked, 1)
        }

        let pk = get(row.item, keyPrimary, null)
        if (pk === null) {
            return
        }
        if (checked !== 'checked') {
            kpSel.delete(pk)
        }
        else if (!kpSel.has(pk)) {
            kpSel.set(pk, copyItem(row.item))
        }
    }

    //getStateFromChildren, 由子節點之狀態決定父節點之狀態
    let getStateFromChildren = (ind) => {
        if (nChecked[ind] === nChildren[ind]) {
            return 'checked'
        }
        if (nUnchecked[ind] === nChildren[ind]) {
            return 'unchecked'
        }
        return 'checkedPartially'
    }

    let check = (ind, checked) => {

        //自己
        modify(ind, checked)

        //子孫
        let level = getTreeLevel(items, ind)
        for (let i = ind + 1; i < n && getTreeLevel(items, i) > level; i++) {
            modify(i, checked)
        }

        //各層父節點, 狀態未變者其上各層亦不變
        for (let p = parents[ind]; p >= 0; p = parents[p]) {
            let checkedNew = getStateFromChildren(p)
            if (items[p].row.checked === checkedNew) {
                break
            }
            modify(p, checkedNew)
        }

    }

    let getSelections = () => [...kpSel.values()]

    return {
        check,
        getSelections,
    }
}


export default createTreeChecker
