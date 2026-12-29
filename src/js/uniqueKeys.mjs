/**
 * 使清單各項目之key互不相同
 *
 * 規則：
 * 1. 與其前各key皆不同者維持原值，故無重複之清單其結果與輸入相同
 * 2. 與其前之key相同者，加上為第幾次出現(如'a(2)'、'a(3)')，並避開清單內既有之key
 * 3. 是否相同以轉為字串後比對，因Vue以物件記錄key，數字1與字串'1'會視為相同
 *
 * @param {Array} keys 輸入各項目之key陣列
 * @returns {Array} 回傳互不相同之key陣列，順序同輸入
 * @example
 *
 * console.log(uniqueKeys(['a', 'b', 'c']))
 * // => ['a', 'b', 'c']
 *
 * console.log(uniqueKeys(['a', 'b', 'a', 'a']))
 * // => ['a', 'b', 'a(2)', 'a(3)']
 *
 * console.log(uniqueKeys(['a', 'a', 'a(2)']))
 * // => ['a', 'a(3)', 'a(2)']
 *
 */
function uniqueKeys(keys) {
    let all = new Set(keys.map(String))
    let counts = new Map() //各key最近一次所用之序號, 序號只增不減且各key之文字不同, 故所產生者互不相同
    return keys.map((key) => {
        let t = String(key)
        let n = counts.get(t)
        if (n === undefined) {
            counts.set(t, 1)
            return key
        }
        let r = ''
        do {
            n++
            r = `${t}(${n})`
        } while (all.has(r))
        counts.set(t, n)
        return r
    })
}


export default uniqueKeys
