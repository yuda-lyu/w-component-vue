import fs from 'fs'
import path from 'path'
import { bundleEntry, removeBundle, launchBrowser, openPage } from './e2e-setup.mjs'
import { VIEW, captureAll as captureColorSelect } from './colorSelectPlain.mjs'
import { captureAll as captureNumber } from './numberPlain.mjs'


//genPlainFixtures: 以指定之src產製守門夾具fixture-colorSelectPlain.json與fixture-numberPlain.json, 以專案根目錄為cwd執行
//  用法: node test/tools/genPlainFixtures.mjs <src資料夾> <輸出資料夾>
//  夾具為改動前之元件輸出, 供改動後逐字比對; 兩參數皆須明給, 免以改動後之src覆寫既有夾具
//  現有之fixture-colorSelectPlain.json為改前版另套inputTextWidth預設48與觸發區色塊flex-shrink:0後產製, 其餘逐字相同; 重產時src資料夾須同樣先套此兩處


let [srcDir, outDir] = process.argv.slice(2)
if (!srcDir || !outDir) {
    console.log('usage: node test/tools/genPlainFixtures.mjs <srcDir> <outDir>')
    process.exit(1)
}


let jobs = [
    { name: 'gen-plain-colorSelect', entry: 'test/tools/e2e-entry-colorSelect.mjs', out: 'fixture-colorSelectPlain.json', capture: captureColorSelect, opt: { viewport: VIEW } },
    { name: 'gen-plain-number', entry: 'test/tools/e2e-entry-invalidNumber.mjs', out: 'fixture-numberPlain.json', capture: captureNumber },
]


let browser = await launchBrowser()
try {
    for (let job of jobs) {
        let bundle = await bundleEntry(job.name, job.entry, { srcDir: path.resolve(srcDir) })
        let { ctx, page, logs } = await openPage(browser, bundle, job.opt)
        let r = await job.capture(page)
        await ctx.close()
        removeBundle(job.name)
        if (logs.pageerror.length > 0) {
            throw new Error(logs.pageerror.join('\n'))
        }
        fs.mkdirSync(outDir, { recursive: true })
        fs.writeFileSync(path.join(outDir, job.out), JSON.stringify(r, null, 1) + '\n', 'utf8')
        console.log('written', job.out, fs.statSync(path.join(outDir, job.out)).size)
    }
}
finally {
    await browser.close()
    jobs.forEach((job) => removeBundle(job.name))
}
