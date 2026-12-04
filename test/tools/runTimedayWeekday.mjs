//runTimedayWeekday: unit-timedayWeekday之子行程(主機時區由env.TZ指定), 引數: <打包後之元件模組> <時區名稱> <2019-01-01之getTimezoneOffset應有值>
//  先確認時區確已生效(Intl回報之名稱與偏移皆符, 偏移相同之不同時區亦分得出), 再比對年份0000~9999全部月份; 成功時印出比對月數, 不符時以非0結束
import { createRequire } from 'module'
import { checkAllMonths } from './timedayCells.mjs'


let [fpBundle, tzWant, offWant] = process.argv.slice(2)
let tz = Intl.DateTimeFormat().resolvedOptions().timeZone
let off = new Date(2019, 0, 1).getTimezoneOffset()
if (tz !== tzWant || off !== Number(offWant)) {
    console.error(`TZ=${process.env.TZ}未生效: timeZone=${tz} offset=${off}, 應為${tzWant} ${offWant}`)
    process.exit(2)
}
let comp = createRequire(import.meta.url)(fpBundle).default
let r = checkAllMonths(comp, 0, 9999)
if (r.errs.length > 0) {
    console.error(JSON.stringify(r.errs))
    process.exit(1)
}
console.log(String(r.n))
