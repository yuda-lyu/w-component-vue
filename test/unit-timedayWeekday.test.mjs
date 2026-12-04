import assert from 'assert'
import path from 'path'
import { createRequire } from 'module'
import { spawnSync } from 'child_process'
import { bundleEntry, removeBundle } from './tools/e2e-setup.mjs'
import { cellsOf, checkAllMonths } from './tools/timedayCells.mjs'
import { daysOf } from './tools/calendarRef.mjs'


//unit-timedayWeekday: 日曆核心WTimedayCore之computed calendarCells(打包為node模組直接呼叫, 不渲染; 彈窗元件抽換為空模組)
//  規格(規則帳本六; 使用者2026-12-03裁示第846項: 日期處理優先用wsemi之日期函數, 不自寫曆法運算; 排程第866項: 星期改wsemi之getDayOfWeek):
//    R-TD-CAL 日格=該月1日星期數(0=日)個前方空格, 其後為1至該月末日; 依格里曆, 年份0000~9999, 不受主機時區影響
//    R-TD-WSEMI 星期由wsemi之getDayOfWeek取得(月首日字串'YYYY-MM-01'), 無效(超出0000~9999)時為null, 前方空格為0
//    R-TD-RANGE 超出0000~9999之月份不顯示任何日格(含前方空格)
//  E2E_SRC_DIR環境變數可指向修前或變異副本之src(分辨力驗證用)


let NAME = 'unit-timedayWeekday'
let ENTRY = 'test/tools/unit-entry-timedayCore.mjs'


//ZONES, 子行程之主機時區(env.TZ)與其2019-01-01之getTimezoneOffset(分), 供確認時區確已生效
//  Apia整日跳過(2011-12-30); Kiritimati整日跳過(1994-12-31); Asuncion、Santiago、Lord_Howe有日光節約(Lord_Howe僅撥半小時)
let ZONES = {
    'UTC': 0,
    'Pacific/Apia': -840,
    'Pacific/Kiritimati': -840,
    'America/Asuncion': 180,
    'America/Santiago': 180,
    'Australia/Lord_Howe': -660,
}


describe(NAME, function() {
    this.timeout(180000)

    let fpReal = ''
    let comp = null
    let compStub = null
    before(async function() {
        this.timeout(600000)
        let srcDir = process.env.E2E_SRC_DIR || undefined
        let alias = { './WPopup.vue$': false }
        fpReal = await bundleEntry(NAME, ENTRY, { srcDir, node: true, alias })
        let fpStub = await bundleEntry(`${NAME}-stub`, ENTRY, {
            srcDir,
            node: true,
            alias: { ...alias, 'wsemi/src/getDayOfWeek.mjs$': path.resolve('test/tools/stubGetDayOfWeek.mjs') },
        })
        let req = createRequire(import.meta.url)
        comp = req(fpReal).default
        compStub = req(fpStub).default
    })
    after(function() {
        removeBundle(NAME)
        removeBundle(`${NAME}-stub`)
        delete globalThis.__stubDayOfWeek
    })

    //R-TD-WSEMI(接線): 星期取自wsemi getDayOfWeek('YYYY-MM-01'), 其回傳值即前方空格數(null為0)
    it('R-TD-WSEMI 前方空格數取自wsemi之getDayOfWeek(月首日字串)', function() {
        for (let [y, m] of [[2019, 4], [0, 1], [0, 2], [50, 3], [99, 12], [2011, 12], [9999, 12]]) {
            for (let ret of [0, 1, 2, 3, 4, 5, 6, null]) { //值域全部
                globalThis.__stubDayOfWeek = { calls: [], ret }
                let r = cellsOf(compStub, y, m)
                let ym = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}`
                assert.deepStrictEqual(globalThis.__stubDayOfWeek.calls, [`${ym}-01`], `呼叫引數 ${ym} ret=${ret}`)
                assert.deepStrictEqual([r.blanks, r.days.length], [ret === null ? 0 : ret, daysOf(y, m)], `日格 ${ym} ret=${ret}`)
            }
        }
    })

    //R-TD-CAL: 年份0000~9999全部月份(含0000~0099、各閏年二月)之前方空格與日數
    it('R-TD-CAL 年份0000~9999全部月份之日格合曆法', function() {
        let r = checkAllMonths(comp, 0, 9999)
        assert.deepStrictEqual(r.errs, [])
        assert.strictEqual(r.n, 120000)
    })

    //R-TD-CAL: 具體值(獨立於參考解之寫法, 防參考解與實作同錯): 年份00xx、閏年二月、整日跳過之月份
    it('R-TD-CAL 具體月份之前方空格與末日', function() {
        let got = [[0, 1], [0, 2], [0, 3], [4, 2], [99, 12], [100, 2], [1900, 2], [2000, 2], [2019, 4], [2020, 2], [2011, 12], [1994, 12], [9999, 12]]
            .map(([y, m]) => {
                let r = cellsOf(comp, y, m)
                return [y, m, r.blanks, r.days.length]
            })
        //前方空格=1日星期(0=日), 以proleptic Gregorian曆: 0000-01-01為星期六, 0000-02-29存在
        assert.deepStrictEqual(got, [
            [0, 1, 6, 31],
            [0, 2, 2, 29],
            [0, 3, 3, 31],
            [4, 2, 0, 29],
            [99, 12, 2, 31],
            [100, 2, 1, 28],
            [1900, 2, 4, 28],
            [2000, 2, 2, 29],
            [2019, 4, 1, 30],
            [2020, 2, 6, 29],
            [2011, 12, 4, 31],
            [1994, 12, 4, 31],
            [9999, 12, 3, 31],
        ])
    })

    //R-TD-CAL: 選取日只標示於value所屬之年月(同年他月、他年同月皆不標示)
    it('R-TD-CAL 選取日標示於該月之該日', function() {
        assert.deepStrictEqual(cellsOf(comp, 2011, 12, '2011-12-30').selected, [30])
        assert.deepStrictEqual(cellsOf(comp, 0, 2, '0000-02-29').selected, [29])
        assert.deepStrictEqual(cellsOf(comp, 2012, 1, '2011-12-30').selected, [])
        assert.deepStrictEqual(cellsOf(comp, 2019, 5, '2019-04-15').selected, [])
        assert.deepStrictEqual(cellsOf(comp, 2018, 4, '2019-04-15').selected, [])
    })

    //R-TD-RANGE: 超出範圍之年月(翻頁可達)沒有任何日格, 含前方空格
    it('R-TD-RANGE 超出0000~9999之年月沒有任何日格', function() {
        for (let y of [-400, -1, 10000, 10001]) {
            for (let m = 1; m <= 12; m++) {
                let r = cellsOf(comp, y, m, '9999-12-15')
                assert.deepStrictEqual([r.blanks, r.days], [0, []], `${y}-${m}`)
            }
        }
    })

    //R-TD-CAL: 不受主機時區影響(含整日跳過與日光節約之時區), 以子行程env.TZ指定
    for (let tz of Object.keys(ZONES)) {
        it(`R-TD-CAL 主機時區${tz}之全部月份相同`, function() {
            let r = spawnSync(process.execPath, [path.resolve('test/tools/runTimedayWeekday.mjs'), fpReal, tz, String(ZONES[tz])], {
                env: { ...process.env, TZ: tz },
                encoding: 'utf8',
                windowsHide: true,
                timeout: 120000,
            })
            assert.strictEqual(r.status, 0, `${tz}: status=${r.status} ${r.stderr}`)
            assert.strictEqual(r.stdout.trim(), '120000')
        })
    }

})
