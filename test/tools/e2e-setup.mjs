import fs from 'fs'
import path from 'path'
import { createRequire } from 'module'
import wpw from 'w-playwright'


//e2e-setup: 真瀏覽器測試之共用層, 以專案根目錄為cwd執行(npm test)
//  測試頁由webpack打包: 入口為test/tools/e2e-entry-*.mjs, 直接import src之指令與元件(.vue以@vue/vue-loader-v15編譯), 產物落test/_tmp/<名稱>/, 測後刪除
//  webpack與loader為@vue/cli-service之相依, 自其所在位置解析, 不依賴安裝時是否提升至根目錄; 根目錄之vue-loader為Vue 3用之17, 不可使用
//  頁面以setContent載入空白頁再注入bundle, 不需啟動伺服器


let projRoot = path.resolve('.')
let reqRoot = createRequire(path.join(projRoot, 'package.json'))
let reqCli = createRequire(reqRoot.resolve('@vue/cli-service/package.json'))


//bundleEntry, 打包入口檔, 回傳bundle之絕對路徑
//  opt.srcDir: 入口檔以'@src/...'引用之src資料夾, 預設工作區之src; 分辨力驗證用(改由修前副本或變異副本之src打包), 不改動工作區
//  opt.node: true時產出供node以require載入之commonjs2模組(不經瀏覽器之單元測試用)
//  opt.alias: 追加之resolve.alias(如以替身模組取代依賴之接線測試)
async function bundleEntry(name, entry, opt = {}) {
    let webpack = reqCli('webpack')
    let { VueLoaderPlugin } = reqCli('@vue/vue-loader-v15')
    let outDir = path.join(projRoot, 'test', '_tmp', name)
    fs.rmSync(outDir, { recursive: true, force: true })
    //打包前先建輸出夾: 使test/_tmp非空, 平行執行之他測試檔removeBundle清父目錄時不會於webpack建目錄途中將其移除(否則ENOENT)
    fs.mkdirSync(outDir, { recursive: true })
    let compiler = webpack({
        mode: 'development',
        devtool: false,
        context: projRoot,
        entry: path.resolve(projRoot, entry),
        target: opt.node ? 'node' : undefined,
        output: {
            path: outDir,
            filename: 'bundle.js',
            library: opt.node ? { type: 'commonjs2' } : undefined,
        },
        resolve: {
            alias: {
                'vue$': reqRoot.resolve('vue/dist/vue.esm.js'), //含模板編譯器, 測試頁以template撰寫; 元件(.vue)內之import 'vue'亦指向同一份
                '@src': path.resolve(opt.srcDir || path.join(projRoot, 'src')),
                ...(opt.alias || {}),
            },
            modules: [path.join(projRoot, 'node_modules')],
        },
        module: {
            rules: [
                {
                    test: /\.m?js$/,
                    resolve: {
                        fullySpecified: false, //src內有省略副檔名之深層引用(如@popperjs/core/lib/modifiers/computeStyles), .mjs預設須完整指定
                    },
                },
                {
                    test: /\.vue$/,
                    loader: reqCli.resolve('@vue/vue-loader-v15'),
                    options: {
                        optimizeSSR: false, //target為node時預設編譯為伺服端專用之渲染函數, 須經伺服端渲染器才可執行; 關閉使opt.node者亦可直接計算渲染結果, 瀏覽器用者本即關閉
                    },
                },
                {
                    test: /\.css$/,
                    use: [reqCli.resolve('vue-style-loader'), reqCli.resolve('css-loader')],
                },
            ],
        },
        plugins: [new VueLoaderPlugin()],
        performance: {
            hints: false,
        },
    })
    let stats = await new Promise((resolve, reject) => {
        compiler.run((err, st) => {
            compiler.close(() => {})
            if (err) {
                reject(err)
                return
            }
            resolve(st)
        })
    })
    let info = stats.toJson({ all: false, errors: true })
    if (info.errors.length > 0) {
        throw new Error(`bundle ${name} failed: ${info.errors.map((e) => e.message).join('\n').slice(0, 2000)}`)
    }
    return path.join(outDir, 'bundle.js')
}


//removeBundle, 刪除打包產物; test/_tmp已空時一併刪除(平行執行之其他檔尚在使用時保留)
function removeBundle(name) {
    let dir = path.join(projRoot, 'test', '_tmp')
    fs.rmSync(path.join(dir, name), { recursive: true, force: true })
    try {
        fs.rmdirSync(dir)
    }
    catch (err) {}
}


//launchBrowser, 全專案唯一Chromium啟動出口, 一律經w-playwright(規則帳本四: R-PW-ONLY、R-PW-WIRING)
//  opt.showScrollbars: true時去掉Playwright預設之--hide-scrollbars, 原生捲軸佔版面(如桌面瀏覽器), 供驗證原生捲軸之隱藏與自訂捲軸; 未給時與修前相同(原生捲軸寬0, 等同覆蓋式捲軸)
async function launchBrowser(opt = {}) {
    //wpw.launchChromium: 無頭預設為Playwright受管之headless shell; 命令列恰一個--disable-features(Playwright預設+AutofillAiWalletPrivatePasses), 免真Chrome/Chromium於每次啟動呼叫登入驗證
    //autoInstall: 缺Playwright指定版本之瀏覽器時首次啟動自動下載一次(與改前一致), 版本由w-playwright所依之playwright-core決定
    let optLaunch = { headless: true, autoInstall: true }
    if (opt.showScrollbars === true) {
        optLaunch.ignoreDefaultArgs = ['--hide-scrollbars']
    }
    return await wpw.launchChromium(optLaunch)
}


//openPage, 開新頁面並載入bundle; 收集console.warn、console.error、pageerror供斷言
//  外部請求: 整個context(含由頁面另開之分頁)之http(s)請求, 主機不是localhost、127.0.0.1者一律中止而不送出, 網址依序記入logs.external; 不提供放行選項
//  opt.timezoneId: 瀏覽器時區(IANA名稱), 未給時沿用主機時區; 日期語意與時區有關之測試須指定
//  opt.hasTouch: true時啟用觸控(觸控事件與指標事件之pointerType為touch, 並補發滑鼠相容事件), 未給時同修前為false; 觸控測試用
async function openPage(browser, bundle, opt = {}) {
    let ctx = await browser.newContext({ viewport: opt.viewport || { width: 800, height: 600 }, timezoneId: opt.timezoneId, hasTouch: opt.hasTouch === true })
    let logs = { warn: [], error: [], pageerror: [], external: [] }
    await ctx.route((url) => /^https?:$/.test(url.protocol) && !['localhost', '127.0.0.1'].includes(url.hostname), (route) => {
        logs.external.push(route.request().url())
        return route.abort('blockedbyclient')
    })
    let page = await ctx.newPage()
    if (opt.clock) {
        //假時鐘(opt.clock為true): 安裝後由測試以page.clock.pauseAt、runFor推進, 供以虛擬時刻斷言計時器之先後
        await page.clock.install()
    }
    page.on('console', (m) => {
        if (m.type() === 'warning') {
            logs.warn.push(m.text())
        }
        else if (m.type() === 'error') {
            logs.error.push(m.text())
        }
    })
    page.on('pageerror', (e) => {
        logs.pageerror.push(String(e && e.message))
    })
    await page.setContent('<!DOCTYPE html><html><head><meta charset="utf-8"></head><body style="margin:0;"></body></html>')
    await page.addScriptTag({ path: bundle })
    return { ctx, page, logs }
}


export {
    bundleEntry,
    removeBundle,
    launchBrowser,
    openPage
}
