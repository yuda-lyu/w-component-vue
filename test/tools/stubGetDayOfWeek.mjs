//stubGetDayOfWeek: 接線測試用之wsemi getDayOfWeek替身(經打包alias取代'wsemi/src/getDayOfWeek.mjs'): 記錄引數, 回傳測試指定之值
//  globalThis.__stubDayOfWeek = { calls: [], ret } 由測試於呼叫前設定


function getDayOfWeek(g) {
    let s = globalThis.__stubDayOfWeek
    s.calls.push(g)
    return s.ret
}


export default getDayOfWeek
