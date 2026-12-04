//calendarRef: 日曆測試用之獨立參考解(不經Date與wsemi): 格里曆閏年、各月天數、Sakamoto星期演算法(0=日), 供e2e-timeday與unit-timedayWeekday共用


let isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0


let daysOf = (y, m) => [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]


let weekdayOf = (y, m, d) => {
    let t = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4]
    let yy = m < 3 ? y - 1 : y
    return (((yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) + t[m - 1] + d) % 7) + 7) % 7
}


export {
    isLeap,
    daysOf,
    weekdayOf
}
