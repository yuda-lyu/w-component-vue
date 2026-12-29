//getTreeLevel, 取得樹狀列第ind列之層級, 項目不是物件者為undefined
export function getTreeLevel(items, ind) {
    let item = items[ind].row.item
    return item === null || item === undefined ? undefined : item.level
}


//getTreeParents, 取得樹狀列各節點之父節點指標, 無父節點或無層級者為-1
//  items: 樹狀列, 各列為{ row: { item } }, item.level為層級, 各節點之子孫緊接於其後
//  由前往後以堆疊走一次, 耗時與節點數成正比; 不逐節點往前尋找, 同一父節點有大量子節點時其耗時隨節點數平方成長
function getTreeParents(items) {
    let parents = new Int32Array(items.length).fill(-1)
    let chain = [] //目前節點之各層父節點
    for (let i = 0; i < items.length; i++) {
        let level = getTreeLevel(items, i)
        if (typeof level !== 'number') {
            continue
        }
        while (chain.length > 0 && getTreeLevel(items, chain[chain.length - 1]) >= level) {
            chain.pop()
        }
        if (chain.length > 0) {
            parents[i] = chain[chain.length - 1]
        }
        chain.push(i)
    }
    return parents
}


export default getTreeParents
