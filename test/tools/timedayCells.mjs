//timedayCells: 以日曆核心元件定義(打包後)之computed calendarCells取日格, 與獨立參考解比對; 供unit-timedayWeekday與其子行程共用
import { daysOf, weekdayOf } from './calendarRef.mjs'


//cellsOf, 取指定年月之日格: blanks為前方空格數, days為日數字(依序); 非空格不得出現在空格之前, 亦即空格只在最前面
function cellsOf(comp, y, m, valueDay = '') {
    let vm = { displayYear: y, displayMonth: m, valueDay, getYm: comp.methods.getYm }
    let cells = comp.computed.calendarCells.call(vm)
    let blanks = 0
    while (blanks < cells.length && cells[blanks].day === null) {
        blanks++
    }
    let days = cells.slice(blanks).map((c) => c.day)
    return { blanks, days, selected: cells.filter((c) => c.selected).map((c) => c.day) }
}


//checkAllMonths, 比對yearFrom~yearTo之全部月份: 回傳{ n, errs }, n為比對之月數, errs為與參考解不符之月份(至多10筆)
function checkAllMonths(comp, yearFrom, yearTo) {
    let n = 0
    let errs = []
    for (let y = yearFrom; y <= yearTo; y++) {
        for (let m = 1; m <= 12; m++) {
            n++
            let r = cellsOf(comp, y, m)
            let wantBlanks = weekdayOf(y, m, 1)
            let wantDays = daysOf(y, m)
            let ok = r.blanks === wantBlanks && r.days.length === wantDays && r.days.every((d, i) => d === i + 1)
            if (!ok && errs.length < 10) {
                errs.push({ y, m, blanks: r.blanks, wantBlanks, days: r.days.length, wantDays })
            }
        }
    }
    return { n, errs }
}


export {
    cellsOf,
    checkAllMonths
}
