import size from 'lodash-es/size.js'
import iser from 'wsemi/src/iser.mjs'
import isnum from 'wsemi/src/isnum.mjs'
import isestr from 'wsemi/src/isestr.mjs'
import isbigint from 'wsemi/src/isbigint.mjs'
import isDate from 'wsemi/src/isDate.mjs'


//各類別之次序
let RANK_NONE = 0
let RANK_NUM = 1
let RANK_STR = 2
let RANK_DATE = 3
let RANK_OTHER = 4


//classify, 判定類別並取出供比較之值
let classify = (v) => {
    if (iser(v)) {
        return { rank: RANK_NONE }
    }
    if (isnum(v) || isbigint(v)) {
        return { rank: RANK_NUM, value: Number(v) }
    }
    if (isestr(v)) {
        return { rank: RANK_STR, value: v }
    }
    if (isDate(v, { onlyCheckDateObject: true })) {
        let t = Date.prototype.getTime.call(v)
        return Number.isNaN(t) ? { rank: RANK_NONE } : { rank: RANK_DATE, value: t } //無效日期視為無效
    }
    return { rank: RANK_OTHER }
}


//toInt, 取整數之精確值, 供轉為數字後相同之極大數分辨先後; value為已轉之數字
let toInt = (v, value) => {
    if (isbigint(v)) {
        return v
    }
    if (typeof v === 'string' && /^\s*[+-]?\d+\s*$/.test(v)) {
        return BigInt(v.trim().replace(/^\+/, ''))
    }
    return BigInt(value)
}


//toHuge, 取轉為數字後為無限大者之精確大小(絕對值), 表為 0.digits × 10^pos, 不展開指數; 真正之無限大為null
let toHuge = (v) => {
    let s = String(v).trim()
    if (/^[+-]?Infinity$/.test(s)) {
        return null
    }
    if (/^0[xob]/i.test(s)) { //十六、八、二進位
        s = String(BigInt(s))
    }
    let [, int, frac, exp = '0'] = /^[+-]?(\d*)\.?(\d*)(?:e([+-]?\d+))?$/i.exec(s)
    let digits = (int + frac).replace(/^0+/, '')
    return { digits, pos: BigInt(exp) + BigInt(digits.length - frac.length) }
}


//compareHuge, 比較兩個轉為數字後為無限大者之絕對值, 真正之無限大大於其餘
let compareHuge = (a, b) => {
    let ha = toHuge(a)
    let hb = toHuge(b)
    if (ha === null || hb === null) {
        return ha === hb ? 0 : (ha === null ? 1 : -1)
    }
    if (ha.pos !== hb.pos) {
        return ha.pos < hb.pos ? -1 : 1
    }
    let n = Math.max(ha.digits.length, hb.digits.length)
    let da = ha.digits.padEnd(n, '0')
    let db = hb.digits.padEnd(n, '0')
    return da < db ? -1 : (da > db ? 1 : 0)
}


/**
 * 表格欄位排序用之自動轉型比較函數
 *
 * 可直接用於Array.prototype.sort，負數代表a排在b前，正數代表a排在b後，0代表視為相同。先判定兩值之類別，類別不同者依下列次序，相同者依該類之規則：
 * 1. 無效：null、undefined、''、NaN、空物件、空陣列(wsemi之iser)與無效日期，彼此視為相同
 * 2. 數字：數字、數字字串(wsemi之isnum)與BigInt，依數值；Infinity大於、-Infinity小於其他一切數值；超出精確範圍之整數(如'9007199254740993')依其完整位數，超出Number範圍(約1.8e308)者亦同
 * 3. 字串：非數字之字串，先比長度(lodash之size)，短者在前，長度相同再依a.localeCompare(b)
 * 4. 日期：Date物件，依時刻
 * 5. 其餘(布林、函數、非空物件與陣列等)，彼此視為相同
 *
 * 任意三值之次序不互相矛盾，故排序結果與輸入次序無關(視為相同者維持原序)。本函數不拋錯，且不改動輸入值
 *
 * @param {*} a 輸入值a
 * @param {*} b 輸入值b
 * @returns {Number} 回傳比較結果
 * @example
 *
 * console.log(['10', '9', 2, null, '1'].sort(autoComparator))
 * // => [null, '1', 2, '9', '10']
 *
 * console.log(['bb', 'a', 'ccc', 'aa'].sort(autoComparator))
 * // => ['a', 'aa', 'bb', 'ccc']
 *
 * console.log(['abc', '1', '0.0001'].sort(autoComparator))
 * // => ['0.0001', '1', 'abc']
 *
 * console.log([Infinity, 10n ** 400n, 5, -Infinity].sort(autoComparator)[2] === 10n ** 400n)
 * // => true
 *
 */
function autoComparator(a, b) {
    let ca = classify(a)
    let cb = classify(b)

    //類別不同
    if (ca.rank !== cb.rank) {
        return ca.rank < cb.rank ? -1 : 1
    }

    //數字
    if (ca.rank === RANK_NUM) {
        if (ca.value !== cb.value) {
            return ca.value - cb.value
        }
        if (ca.value === Infinity) {
            return compareHuge(a, b)
        }
        if (ca.value === -Infinity) { //絕對值大者較小
            return compareHuge(b, a)
        }
        if (Number.isSafeInteger(ca.value) || !Number.isInteger(ca.value)) {
            return 0
        }
        let ia = toInt(a, ca.value)
        let ib = toInt(b, cb.value)
        return ia < ib ? -1 : (ia > ib ? 1 : 0)
    }

    //字串, 先比長度越小越前面, 長度相同則用localeCompare比較
    if (ca.rank === RANK_STR) {
        let la = size(a)
        let lb = size(b)
        if (la !== lb) {
            return la - lb
        }
        return a.localeCompare(b)
    }

    //日期
    if (ca.rank === RANK_DATE) {
        return ca.value - cb.value
    }

    //無效與其餘不比較
    return 0
}


export default autoComparator
