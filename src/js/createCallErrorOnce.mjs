import isfun from 'wsemi/src/isfun.mjs'
import ispm from 'wsemi/src/ispm.mjs'


/**
 * 產生只通知一次之錯誤通知函數，供逐格處理資料之函數把第一個錯誤交給使用端之回呼
 *
 * 第一次呼叫時以相同引數呼叫onError，其後各次皆不呼叫；onError自身拋錯，或回傳之Promise其後失敗者，皆不影響呼叫端
 *
 * @param {Function} onError 輸入使用端之回呼函數，不是函數者視同未給，所產生之函數不做任何事
 * @returns {Function} 回傳通知函數，傳入(err,msg)，不回傳值
 * @example
 *
 * let callError = createCallErrorOnce((err, msg) => console.log(err.message, msg))
 * callError(new Error('e1'), { key: 'a' })
 * // => e1 { key: 'a' }
 * callError(new Error('e2'), { key: 'b' }) //已通知過, 不再呼叫
 *
 */
function createCallErrorOnce(onError) {
    let able = isfun(onError) //尚可呼叫onError
    return (err, msg) => {
        if (!able) {
            return
        }
        able = false
        try {
            let r = onError(err, msg)
            if (ispm(r)) {
                r.catch(() => {})
            }
        }
        catch (e) {}
    }
}


export default createCallErrorOnce
