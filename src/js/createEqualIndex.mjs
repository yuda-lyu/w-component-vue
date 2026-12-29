import isEqual from 'lodash-es/isEqual.js'


//sortKeys, 物件(含類別實例)依鍵名排序後輸出, 使鍵序不同而內容相等之物件得相同文字; 陣列、包裝物件等照JSON.stringify之規則
let sortKeys = (key, v) => {
    if (Object.prototype.toString.call(v) !== '[object Object]') {
        return v
    }
    let r = Object.create(null)
    Object.keys(v).sort().forEach((k) => {
        r[k] = v[k]
    })
    return r
}


//toGroup, 取得分組文字: 內容相等者必同組, 同組者未必相等; 無法轉換者(如循環參照、內含BigInt)為同一組
let toGroup = (v) => {
    try {
        return String(JSON.stringify(v, sortKeys))
    }
    catch (err) {
        return ''
    }
}


//createEqualIndex, 建立陣列之內容索引, 供大量查找內容相等(lodash之isEqual, 物件之鍵序可不同)之元素
//  find(v): 取得第一個與v內容相等之元素之指標, 無者為-1
//  firsts: 各元素之內容相等者中第一個之指標, 無重複者即其本身之指標
//  先以分組文字找出同組者再逐一以isEqual確認, 使不須與全部元素兩兩比對
function createEqualIndex(arr) {
    let groups = new Map()

    let findIn = (inds, v) => {
        let ind = inds === undefined ? undefined : inds.find((i) => isEqual(arr[i], v))
        return ind === undefined ? -1 : ind
    }

    let firsts = arr.map((v, i) => {
        let group = toGroup(v)
        let inds = groups.get(group)
        if (inds === undefined) {
            groups.set(group, [i])
            return i
        }
        let ind = findIn(inds, v)
        if (ind < 0) { //內容重複者只留第一個
            inds.push(i)
            return i
        }
        return ind
    })

    let find = (v) => findIn(groups.get(toGroup(v)), v)

    return {
        find,
        firsts,
    }
}


export default createEqualIndex
