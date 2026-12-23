import isNumber from 'lodash-es/isNumber.js'
import isArray from 'lodash-es/isArray.js'
import isstr from 'wsemi/src/isstr.mjs'
import isestr from 'wsemi/src/isestr.mjs'
import isobj from 'wsemi/src/isobj.mjs'


//panelDivideLayout: WPanelDivideMulti之佈局與分隔條位置計算(純函數, 不碰DOM)
//  邊界(bounds): 一軸切為n區時之n-1個分隔條位置比例, 遞增且於0~1


//E, 比例之浮點容差, 相差在其內者視為相同(已符合限制者不移動)
let E = 1e-9


//toCount, 切分數轉正整數: 數字字串視同數字, 小數捨去, 小於1者為1, 非有限數字者為1
function toCount(v) {
    if (isstr(v)) {
        v = Number(v)
    }
    if (!isNumber(v) || !isFinite(v)) {
        return 1
    }
    return Math.max(Math.floor(v), 1)
}


/**
 * 佈局清單轉為物件陣列，元素可為'rows:cols'字串或{ rows, cols, text }物件，無效元素略過，rows與cols相同者只列一次(次序依首次出現)
 *
 * @param {Array} layouts 輸入佈局清單陣列
 * @returns {Array} 回傳{ rows, cols, text }物件陣列，text未給時為'rows:cols'；同一rows與cols給了不同text者text為'rows:cols'並帶conflict=true，不依順序擇一
 */
function parseLayouts(layouts) {
    if (!isArray(layouts)) {
        return []
    }
    let ok = (v) => isNumber(v) && isFinite(v) && v >= 1 && Math.floor(v) === v
    let kp = new Map() //鍵'rows:cols', 次序依首次出現; 值含給定之顯示文字集合
    layouts.forEach((v) => {
        let rows = null
        let cols = null
        let text = ''
        if (isestr(v)) {
            let m = /^(\d+):(\d+)$/.exec(v)
            if (m) {
                rows = Number(m[1])
                cols = Number(m[2])
            }
        }
        else if (isobj(v)) {
            rows = v.rows
            cols = v.cols
            text = v.text
        }
        if (ok(rows) && ok(cols)) {
            let k = `${rows}:${cols}`
            if (!kp.has(k)) {
                kp.set(k, { rows, cols, texts: new Set() })
            }
            if (isestr(text)) {
                kp.get(k).texts.add(text)
            }
        }
    })
    return [...kp.entries()].map(([k, { rows, cols, texts }]) => {
        if (texts.size > 1) {
            return { rows, cols, text: k, conflict: true }
        }
        return { rows, cols, text: texts.size === 1 ? [...texts][0] : k }
    })
}


//evenBounds, 均分n區之邊界
function evenBounds(n) {
    let r = []
    for (let i = 1; i < n; i++) {
        r.push(i / n)
    }
    return r
}


//isBounds, 是否為n區之有效邊界; 邊界值0與1及相鄰值相等皆為有效(分隔條可拖至面板邊緣或彼此貼齊)
function isBounds(bs, n) {
    if (!isArray(bs) || bs.length !== n - 1) {
        return false
    }
    let prev = 0
    for (let i = 0; i < bs.length; i++) {
        if (!isNumber(bs[i]) || !(bs[i] >= prev) || bs[i] > 1) {
            return false
        }
        prev = bs[i]
    }
    return true
}


//normalizeBounds, 無效時回傳均分邊界
function normalizeBounds(bs, n) {
    if (isBounds(bs, n)) {
        return bs.slice()
    }
    return evenBounds(n)
}


/**
 * 第i條分隔條欲移至比例r時，依其前後兩區之最小與最大尺寸限制回傳可用之比例，其他分隔條視為不動
 * 依序套用前區之最小、最大, 再套用後區之最小、最大(後套用者覆蓋, 兩項皆以套用前之尺寸判定, 同既有分割元件)，最後不可越過相鄰分隔條
 *
 * @param {Array} bs 輸入邊界陣列
 * @param {Number} i 輸入分隔條序
 * @param {Number} r 輸入欲移至之比例
 * @param {Number} size 輸入該軸總尺寸，單位為px，為0時不套用尺寸限制
 * @param {Number} [min] 輸入各區最小尺寸，單位為px
 * @param {Number} [max] 輸入各區最大尺寸，單位為px
 * @returns {Number} 回傳比例
 */
function limitBound(bs, i, r, size, min, max) {

    //prev, next
    let prev = i > 0 ? bs[i - 1] : 0
    let next = i < bs.length - 1 ? bs[i + 1] : 1

    r = Math.max(Math.min(r, 1), 0)

    //check
    if (size > 0) {

        //前區
        let sp = (r - prev) * size
        if (isNumber(min) && sp < min) {
            r = prev + min / size
        }
        if (isNumber(max) && sp > max) {
            r = prev + max / size
        }

        //後區
        let sn = (next - r) * size
        if (isNumber(min) && sn < min) {
            r = next - min / size
        }
        if (isNumber(max) && sn > max) {
            r = next - max / size
        }

    }

    return Math.max(Math.min(r, next), prev)
}


//getLimits, n區實際採用之最小與最大尺寸: 未給者為不限制, 最小大於最大時以最小為準; fit為各區可否同時符合, 總尺寸未知時不套用限制故為可
function getLimits(n, size, min, max) {
    let smin = isNumber(min) && min > 0 ? min : 0
    let smax = isNumber(max) && !isNaN(max) ? Math.max(max, smin) : Infinity
    let fit = !(size > 0) || (smin / size * n <= 1 + E && smax / size * n >= 1 - E)
    return { smin, smax, fit }
}


//dragBound, 第i條分隔條拖曳至比例r時停於何處, bs為畫面上之邊界: 依limitBound; 各區無法同時符合限制時全部分隔條固定, 停在原處
function dragBound(bs, i, r, size, min, max) {
    let { smin, smax, fit } = getLimits(bs.length + 1, size, min, max)
    return fit ? limitBound(bs, i, r, size, smin, smax) : bs[i]
}


//pushBounds, 各區皆可介於最小qmin與最大qmax(比例)時, 自首條起逐條夾入可行範圍(其後各區亦皆放得下), 已符合者不移動
function pushBounds(bs, qmin, qmax) {
    let rs = bs.slice()
    for (let i = 0; i < rs.length; i++) {
        let prev = i > 0 ? rs[i - 1] : 0
        let m = rs.length - i //其後之區數
        let lo = Math.max(prev + qmin, 1 - m * qmax)
        let hi = Math.min(prev + qmax, 1 - m * qmin)
        if (rs[i] < lo - E) {
            rs[i] = lo
        }
        else if (rs[i] > hi + E) {
            rs[i] = hi
        }
    }
    return rs
}


/**
 * 整組邊界套用尺寸限制(給定比例或面板尺寸改變時)，放得下時各區皆不小於最小且不大於最大尺寸，已符合者原樣回傳
 * 放不下(最小尺寸之總和大於總尺寸、或最大尺寸之總和小於總尺寸)時與給定比例無關，由末區起各給足最小(或最大)尺寸，首區收其餘，不足者為0；最小大於最大時以最小為準
 * 對自己之輸出再套一次結果不變，且以dragBound移動其中一條後再套一次，其他條不變；總尺寸逐漸改變時各分隔條連續移動，不跳開
 *
 * @param {Array} bs 輸入邊界陣列
 * @param {Number} size 輸入該軸總尺寸，單位為px，為0時不套用尺寸限制
 * @param {Number} [min] 輸入各區最小尺寸，單位為px
 * @param {Number} [max] 輸入各區最大尺寸，單位為px
 * @returns {Array} 回傳新邊界陣列
 */
function limitBounds(bs, size, min, max) {

    //check
    let rs = bs.slice()
    if (rs.length === 0 || !(size > 0)) {
        return rs
    }

    //check, 放不下時由末區起各給足
    let { smin, smax, fit } = getLimits(rs.length + 1, size, min, max)
    if (!fit) {
        let s = smin * (rs.length + 1) > size ? smin : smax
        return rs.map((v, i) => {
            return Math.max(1 - (rs.length - i) * s / size, 0)
        })
    }

    for (let i = 0; i < rs.length; i++) {
        rs[i] = limitBound(rs, i, rs[i], size, smin, smax)
    }

    return pushBounds(rs, smin / size, smax / size)
}


//moveBound, 分隔條i移至r後要記住之新邊界: 只有被拖曳者移動
//  其他分隔條盡量維持給定值(raw), 使給定比例於面板變大後可回復; 惟沿用給定值再套限制會使畫面上任一分隔條
//  異於「畫面值(shown)只移動第i條」(順序顛倒, 或限制把被拖曳者或他條推開)時, 改用畫面上之值
//  限制無法滿足時分隔條皆固定, 給定值全數保留
function moveBound(raw, shown, i, r, size, min, max) {
    if (!getLimits(raw.length + 1, size, min, max).fit) {
        return raw.slice()
    }
    let aim = shown.slice()
    aim[i] = r
    let rs = raw.slice()
    rs[i] = r
    if (!isBounds(rs, rs.length + 1)) {
        return aim
    }
    let view = limitBounds(rs, size, min, max)
    let same = view.every((v, k) => Math.abs(v - aim[k]) <= E)
    return same ? rs : aim
}


export {
    toCount,
    parseLayouts,
    evenBounds,
    isBounds,
    normalizeBounds,
    limitBound,
    limitBounds,
    dragBound,
    moveBound
}
