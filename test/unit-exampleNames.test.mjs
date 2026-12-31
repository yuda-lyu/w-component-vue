import fs from 'fs'
import path from 'path'
import assert from 'assert'
import _ from 'lodash-es'
import { parse, compileScript, compileTemplate } from 'vue/compiler-sfc'
import getExampleFn from '../toolg/getExampleFn.mjs'
import { root, fdToolg, put, list, mkSbx as mkSbxIn, run, rmBase } from './tools/buildSandbox.mjs'


//unit-exampleNames: 範例輸出檔名之契約(帳本「一、建置腳本」R-B4、R-B5), 範例頁須可開啟(R-B6), 與範例名稱須為元件實有者(R-B7)
//  來源案例: 純讀src/AppZone*.vue, 以獨立於產製之regex取每個<demolink>之(kbname, casename), 經toolg/getExampleFn.mjs(產製與demolink共用之唯一公式)算檔名
//  檔名比對不分大小寫: 建置於Windows執行, 檔案系統不分大小寫, 只差大小寫之兩檔名亦互相覆寫
//  第11列案例: 以AppZoneWBadge.vue為底造合成輸入, 於test/_tmp/unit-exampleNames/<案>/沙箱以子行程執行gExtractHtml(沙箱共用層見test/tools/buildSandbox.mjs)
//  分辨力驗證用: 環境變數W_TOOLG_DIR可改由他處複製toolg, 不改動工作區


let NAME = 'unit-exampleNames'
let fdBase = path.resolve('test/_tmp', NAME)
let fdSrc = path.join(root, 'src')
let badge = fs.readFileSync(path.join(fdSrc, 'AppZoneWBadge.vue'), 'utf8')


let mkSbx = (name) => mkSbxIn(fdBase, name)


//scanExamples, 取AppZone檔內容之全部demolink, 回傳[{ kbname, casename }], 缺屬性者為null
function scanExamples(c) {
    let tags = c.match(/<demolink[\s\S]*?>/g) || []
    return tags.map((t) => {
        let k = t.match(/:kbname="'([^']*)'"/)
        let m = t.match(/:casename="'([^']*)'"/)
        return { kbname: k ? k[1] : null, casename: m ? m[1] : null }
    })
}


//findDups, 依檔名(不分大小寫)分組, 回傳撞名之組, 每組列出來源
function findDups(items) {
    let g = _.groupBy(items, (it) => getExampleFn(it.kbname, it.casename).toLowerCase())
    return _.filter(_.map(g, (v) => {
        return v.length > 1 ? v.map((it) => `${it.file}[${it.kbname} | ${it.casename}] -> ${getExampleFn(it.kbname, it.casename)}.html`).join(' ++ ') : null
    }), (v) => v !== null)
}


//walkEls, 走訪模板語法樹之全部元素, 含v-else分支與具名插槽
function walkEls(el, fun) {
    fun(el)
    _.each(el.children, (c) => {
        if (c.type === 1) {
            walkEls(c, fun)
        }
    })
    _.each(_.drop(el.ifConditions), (c) => walkEls(c.block, fun)) //首項為自己
    _.each(el.scopedSlots, (c) => walkEls(c, fun))
}


//getNames, 取範例名稱內之識別字(小寫起首且含大寫者), 回傳[{ name, must }]
//  must為false者不須於範例內給予: 括號內之說明(如iconFinish (no iconFinish)), 與以no、not起首之段(如no shadowActive)
//  全小寫之單字兼作說明文字(如border、events), 不在此列
function getNames(casename) {
    let pick = (s) => (s.match(/[A-Za-z_$][\w$]*/g) || []).filter((v) => /^[a-z][\w$]*[A-Z]/.test(v))
    return _.flatten(casename.split('&').map((seg) => {
        let outer = /^\s*(no|not) /.test(seg) ? [] : pick(seg.replace(/\([^)]*\)/g, ' '))
        return pick(seg).map((name) => ({ name, must: outer.indexOf(name) >= 0 }))
    }))
}


//checkExampleNames, 檢查一個AppZone檔之全部範例, 回傳{ count, names, unknown, notGiven }
//  zone為AppZone檔內容, comp為同名元件檔之內容, 無元件檔者(w-alert為函數)給opts: 其選項名
function checkExampleNames(file, zone, comp, opts = null) {
    let r = { count: 0, names: 0, unknown: [], notGiven: [] }

    //bindings, 取自元件之語法樹: 屬性為'props', 方法與計算屬性為'options'
    let bindings = opts ? _.fromPairs(opts.map((v) => [v, 'opt'])) : compileScript(parse({ source: comp, filename: file }), { id: file }).bindings

    let d = parse({ source: zone, filename: file })
    let { ast } = compileTemplate({ source: d.template.content, filename: file, transformAssetUrls: false })
    walkEls(ast, (el) => {
        if (el.tag !== 'demolink') {
            return
        }
        r.count++
        let kbname = el.attrsMap[':kbname'].slice(1, -1)
        let casename = el.attrsMap[':casename'].slice(1, -1)

        //bk, 該範例之外框
        let bk = el
        while (bk && bk.staticClass !== '"bk"') {
            bk = bk.parent
        }
        assert.ok(bk, `${file}: demolink[${casename}] not in div.bk`)

        //given, 外框內該元件所給之屬性名, 函數者取其呼叫處之文字
        let given = []
        let calls = ''
        walkEls(bk, (e) => {
            if (e.tag === kbname) {
                given.push(..._.keys(e.attrsMap).map((k) => k.replace(/^(v-bind)?:/, '').replace(/\.sync$/, '')))
            }
            calls += _.values(e.attrsMap).join('\n')
        })

        _.each(getNames(casename), ({ name, must }) => {
            r.names++
            let kind = bindings[name]
            let msg = `${file}: ${name} <- ${casename}`
            if (kind === 'props') {
                if (must && given.indexOf(name) < 0) {
                    r.notGiven.push(msg)
                }
            }
            else if (kind === 'opt') {
                if (must && !new RegExp(`\\b${name}:`).test(calls)) {
                    r.notGiven.push(msg)
                }
            }
            else if (kind !== 'options' || !new RegExp(`\\.${name}\\(`).test(d.script.content)) {
                //方法須於範例內實際呼叫, 計算屬性等內部名稱不得作為範例名稱
                r.unknown.push(msg)
            }
        })
    })

    return r
}


describe(NAME, function() {
    this.timeout(180000)

    after(function() {
        rmBase(fdBase)
    })


    describe('來源 src/AppZone*.vue(R-B4、R-B5)', function() {

        //與第11列同一篩選: src下檔名含AppZone者
        let files = fs.readdirSync(fdSrc).filter((f) => f.indexOf('AppZone') >= 0)
        let items = _.flatten(files.map((f) => {
            return scanExamples(fs.readFileSync(path.join(fdSrc, f), 'utf8')).map((it) => ({ file: f, ...it }))
        }))

        it('每個demolink皆有kbname與casename', function() {
            assert.ok(files.length > 0 && items.length > 0, `files=${files.length} examples=${items.length}`)
            let miss = items.filter((it) => it.kbname === null || it.casename === null)
            assert.deepStrictEqual(miss, [])
        })

        it('全部範例以getExampleFn算出之輸出檔名無重複(R-B4)', function() {
            //R-B4: 撞名時後寫者靜默覆寫前者, app之連結指向錯置之內容
            assert.deepStrictEqual(findDups(items), [])
        })

        it('每個kbname等於所在AppZone檔之元件名(R-B5)', function() {
            let bad = items.filter((it) => it.kbname !== _.kebabCase(it.file.replace('AppZone', '').replace('.vue', '')))
            assert.deepStrictEqual(bad, [])
        })

        it('demolink與第11列皆經getExampleFn算檔名, 不另行手寫cvCasename(R-B4)', function() {
            //範例檔名公式之唯一擁有者為toolg/getExampleFn.mjs, 另行手寫會使app之連結與產出之檔名分歧而靜默404
            let srcs = {
                'src/components/demolink.vue': fs.readFileSync(path.join(fdSrc, 'components/demolink.vue'), 'utf8'),
                'toolg/gExtractHtml.mjs': fs.readFileSync(path.join(fdToolg, 'gExtractHtml.mjs'), 'utf8'),
            }
            let bad = _.filter(_.map(srcs, (c, k) => {
                let ok = /import getExampleFn from '[./]*toolg\/getExampleFn\.mjs'|import getExampleFn from '\.\/getExampleFn\.mjs'/.test(c) && c.indexOf('getExampleFn(') >= 0 && c.indexOf('cvCasename') < 0
                return ok ? null : k
            }), (v) => v !== null)
            assert.deepStrictEqual(bad, [])
        })

    })


    describe('範例名稱為元件實有之屬性或方法(R-B7)', function() {

        //R-B7: 範例名稱即網址與畫面標題, 拼錯者使用端照抄即無效果, 名稱所列之屬性未給者看不出該屬性之作用

        it('全部範例名稱內之識別字皆為該元件之屬性或有呼叫之方法, 且所列之屬性皆有給予', function() {
            let count = 0
            let names = 0
            let unknown = []
            let notGiven = []
            for (let f of fs.readdirSync(fdSrc).filter((f) => f.indexOf('AppZone') >= 0)) {
                let zone = fs.readFileSync(path.join(fdSrc, f), 'utf8')
                let r = null
                if (f === 'AppZoneWAlert.vue') {
                    //w-alert為函數, 取wsemi之domAlert, 選項名以其說明所列者為準
                    let c = fs.readFileSync(path.join(root, 'node_modules/wsemi/src/domAlert.mjs'), 'utf8')
                    let opts = [...c.matchAll(/@param \{[^}]*\} \[opt\.(\w+)/g)].map((m) => m[1])
                    assert.ok(opts.length > 0, 'domAlert: no options found')
                    r = checkExampleNames(f, zone, null, opts)
                }
                else {
                    r = checkExampleNames(f, zone, fs.readFileSync(path.join(fdSrc, 'components', f.replace('AppZone', '')), 'utf8'))
                }
                assert.strictEqual(r.count, scanExamples(zone).length, `${f}: count of examples`)
                count += r.count
                names += r.names
                unknown.push(...r.unknown)
                notGiven.push(...r.notGiven)
            }
            assert.ok(count > 1000 && names > 1000, `count=${count} names=${names}`)
            assert.deepStrictEqual(unknown, [])
            assert.deepStrictEqual(notGiven, [])
        })

        it('自測: 拼錯之名稱、內部名稱、未呼叫之方法、未給之屬性皆判得出, 說明文字與以no起首者不誤判', function() {
            let comp = `<template><div></div></template><script>export default { props: { iconColor: {}, iconSize: {} }, computed: { useColor: function() { return 1 } }, methods: { toggleAll: function() {} } }</script>`
            let mk = (casename, attrs, js = '') => `<template><div><div class="bk" v-if="a"><demolink :kbname="'w-x'" :casename="'${casename}'"></demolink><div v-if="b"></div><w-x v-else ${attrs}></w-x></div></div></template><script>export default { methods: { ck: function() { ${js} } } }</script>`
            let run = (...args) => {
                let r = checkExampleNames('AppZoneWX.vue', mk(...args), comp)
                assert.strictEqual(r.count, 1)
                return [r.unknown.length, r.notGiven.length]
            }
            assert.deepStrictEqual(run('border & iconColor', `:iconColor="'#f26'"`), [0, 0])
            assert.deepStrictEqual(run('iconColor(sync)', `:iconColor.sync="c"`), [0, 0])
            assert.deepStrictEqual(run('iconColro', `:iconColor="'#f26'"`), [1, 0])
            assert.deepStrictEqual(run('useColor', `:iconColor="'#f26'"`), [1, 0])
            assert.deepStrictEqual(run('toggleAll', '', 'this.$refs.x.toggleAll()'), [0, 0])
            assert.deepStrictEqual(run('toggleAll', ''), [1, 0])
            assert.deepStrictEqual(run('iconColor & iconSize', `:iconColor="'#f26'"`), [0, 1])
            assert.deepStrictEqual(run('iconColor (no iconSize)', `:iconColor="'#f26'"`), [0, 0])
            assert.deepStrictEqual(run('no iconColor', ''), [0, 0])
            assert.deepStrictEqual(run('no iconColro', ''), [1, 0])
        })

    })


    describe('第11列 gExtractHtml 撞名檢查(R-B4)', function() {

        let rep = (c, a, b) => {
            assert.ok(c.indexOf(a) >= 0, `not found: ${a}`)
            return c.replace(a, b)
        }
        let kb = (s) => `:kbname="'${s}'"`
        let cn = (s) => `:casename="'${s}'"`

        //mkCase, 建沙箱並放入AppZone檔與舊頁(用以確認撞名時未清空)
        let mkCase = (name, zones) => {
            let sbx = mkSbx(name)
            _.each(zones, (c, f) => put(sbx, `src/${f}`, c))
            put(sbx, 'test-html/zz-stale.html', 'stale')
            return sbx
        }

        //expectCollision, 撞名時: 非0, stderr列出撞名檔名與各來源, 未清空且未寫出任何範例頁
        let expectCollision = (r, sbx, fn, needles) => {
            let msg = r.stdout + r.stderr
            assert.notStrictEqual(r.code, 0, msg)
            for (let s of [`${fn}.html`, ...needles]) {
                assert.ok(r.stderr.indexOf(s) >= 0, `stderr lacks[${s}]: ${r.stderr}`)
            }
            assert.deepStrictEqual(list(sbx, 'test-html'), ['zz-stale.html'], msg)
        }

        it('他檔之範例誤植同一kbname而撞名時離開碼非0, stderr列出撞名檔名與兩處來源, 不清空且不寫出範例頁', function() {
            //同D1之tooltip: AppZoneWTwin之第一個範例誤植為w-badge
            let twin = rep(badge.split(kb('w-badge')).join(kb('w-twin')), kb('w-twin'), kb('w-badge'))
            let sbx = mkCase('l11-cross-file', { 'AppZoneWBadge.vue': badge, 'AppZoneWTwin.vue': twin })
            let r = run(sbx, 'toolg/gExtractHtml.mjs')
            expectCollision(r, sbx, 'w-badge_default', ['AppZoneWBadge.vue', 'AppZoneWTwin.vue'])
            assert.ok(r.stderr.indexOf('w-badge_badgeAlign.html') < 0 && r.stderr.indexOf('w-twin_') < 0, `lists non-colliding names: ${r.stderr}`)
        })

        it('同檔兩範例casename相同時離開碼非0, stderr列出撞名檔名, 不清空且不寫出範例頁', function() {
            let c = rep(badge, cn('badgeAlign'), cn('default'))
            let sbx = mkCase('l11-same-file', { 'AppZoneWBadge.vue': c })
            let r = run(sbx, 'toolg/gExtractHtml.mjs')
            expectCollision(r, sbx, 'w-badge_default', ['AppZoneWBadge.vue'])
        })

        it('casename前4段相同而因截斷撞名時離開碼非0, stderr列出撞名檔名與兩個完整casename', function() {
            let c = rep(rep(badge, cn('default'), cn('a & b & c & d & e1')), cn('badgeAlign'), cn('a & b & c & d & e2'))
            let sbx = mkCase('l11-truncate', { 'AppZoneWBadge.vue': c })
            let r = run(sbx, 'toolg/gExtractHtml.mjs')
            expectCollision(r, sbx, 'w-badge_a_b_c_d', ['a & b & c & d & e1', 'a & b & c & d & e2'])
        })

        it('檔名只差大小寫時視為撞名, 離開碼非0', function() {
            //Windows之檔案系統不分大小寫, 後寫者覆寫前者
            let c = rep(badge, cn('badgeAlign'), cn('Default'))
            let sbx = mkCase('l11-case', { 'AppZoneWBadge.vue': c })
            let r = run(sbx, 'toolg/gExtractHtml.mjs')
            expectCollision(r, sbx, 'w-badge_Default', ['AppZoneWBadge.vue'])
        })

        it('無撞名時離開碼為0, 產出之範例頁檔名集合等於getExampleFn之結果(含超過4段之casename)', function() {
            let c = rep(rep(badge, cn('default'), cn('a & b & c & d & e1')), cn('badgeAlign'), cn('a & b & c & e & f'))
            let sbx = mkCase('l11-unique', { 'AppZoneWBadge.vue': c })
            let r = run(sbx, 'toolg/gExtractHtml.mjs')
            assert.strictEqual(r.code, 0, r.stdout + r.stderr)
            let fns = scanExamples(c).map((it) => getExampleFn(it.kbname, it.casename))
            assert.ok(fns.indexOf('w-badge_a_b_c_d') >= 0 && fns.indexOf('w-badge_a_b_c_e') >= 0, JSON.stringify(fns))
            assert.deepStrictEqual(list(sbx, 'test-html').sort(), fns.map((fn) => `${fn}.html`).sort())
            assert.strictEqual(list(sbx, 'test-action'), null) //範例頁不另附動作檔
        })

    })


    describe('第11列 gExtractHtml 產出之範例頁(R-B6)', function() {

        it('全部範例頁之模板皆可編譯, 不帶App用以切換分類之顯示條件, 且不以不帶冒號之駝峰名給屬性', function() {
            //模板不能編譯者與條件不成立者, 開啟時皆為空白頁, 產製過程不報錯
            let sbx = mkSbx('l11-all')
            let fns = fs.readdirSync(fdSrc).filter((f) => f.indexOf('AppZone') >= 0)
            for (let f of fns) {
                fs.mkdirSync(path.join(sbx, 'src'), { recursive: true })
                fs.copyFileSync(path.join(fdSrc, f), path.join(sbx, 'src', f))
            }
            let r = run(sbx, 'toolg/gExtractHtml.mjs')
            assert.strictEqual(r.code, 0, r.stdout.slice(-2000) + r.stderr)

            let pages = list(sbx, 'test-html')
            let errs = []
            let conds = []
            let lows = []
            for (let p of pages) {
                let h = fs.readFileSync(path.join(sbx, 'test-html', p), 'utf8')
                let tpl = h.slice(h.indexOf('<v-app'), h.lastIndexOf('</v-app>') + '</v-app>'.length)
                let c = compileTemplate({ source: tpl, filename: p, transformAssetUrls: false })
                if (c.errors.length > 0) {
                    errs.push(`${p}: ${String(c.errors[0].msg || c.errors[0]).trim().slice(0, 200)}`)
                }
                let bks = tpl.match(/<div[^>]*class="bk"[^>]*>/g) || []
                if (bks.length !== 1 || bks[0].indexOf('v-if') >= 0) {
                    conds.push(`${p}: ${bks.join(' ')}`)
                }
            }
            for (let f of fns) {
                //頁面之模板寫於HTML, 屬性名一律轉為小寫: 不帶冒號之駝峰名成為元件沒有之屬性而不生效(帶冒號者產製時已轉為連字號)
                let c = fs.readFileSync(path.join(fdSrc, f), 'utf8')
                let tpl = c.slice(0, c.indexOf('<script>'))
                lows.push(...(tpl.match(/\s[a-z]+[A-Z]\w*="/g) || []).filter((v) => v.trim() !== 'viewBox="').map((v) => `${f}: ${v.trim()}`))
            }
            assert.ok(pages.length > 1000, `pages=${pages.length}`)
            assert.deepStrictEqual(errs, [])
            assert.deepStrictEqual(conds, [])
            assert.deepStrictEqual(lows, [])
        })

    })

})
