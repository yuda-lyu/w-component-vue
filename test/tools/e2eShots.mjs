import fs from 'fs'
import path from 'path'
import assert from 'assert'


//e2eShots: 範例頁e2e之截圖與標準圖比對
//  比對: 同尺寸, 任一色版差大於25之像素數不得超過100; 失敗時於./testPending/留存capture、baseline與diff
//  只於win32比對像素(字型與捲軸外觀隨平台而異), 其他平台只作語意斷言; regen為true時改為寫檔


//shotStable, 取連續兩次相同之截圖
async function shotStable(page, clip) {
    let prev = await page.screenshot({ clip })
    for (let i = 0; i < 30; i++) {
        await page.waitForTimeout(200)
        let cur = await page.screenshot({ clip })
        if (cur.equals(prev)) {
            return cur
        }
        prev = cur
    }
    throw new Error('screenshot not stable')
}


//comparePng, 於頁面內解碼兩張PNG並逐像素比較, 回傳差異像素數與差異圖
async function comparePng(page, a, b) {
    return await page.evaluate(async ({ a, b }) => {
        let load = async (s) => {
            let img = new Image()
            img.src = `data:image/png;base64,${s}`
            await img.decode()
            return img
        }
        let ia = await load(a)
        let ib = await load(b)
        if (ia.width !== ib.width || ia.height !== ib.height) {
            return { n: -1, diff: null, size: [ia.width, ia.height, ib.width, ib.height] }
        }
        let cv = document.createElement('canvas')
        cv.width = ia.width
        cv.height = ia.height
        let g = cv.getContext('2d', { willReadFrequently: true })
        g.drawImage(ia, 0, 0)
        let da = g.getImageData(0, 0, cv.width, cv.height)
        g.clearRect(0, 0, cv.width, cv.height)
        g.drawImage(ib, 0, 0)
        let db = g.getImageData(0, 0, cv.width, cv.height)
        let out = g.createImageData(cv.width, cv.height)
        let n = 0
        for (let i = 0; i < da.data.length; i += 4) {
            let d = Math.max(Math.abs(da.data[i] - db.data[i]), Math.abs(da.data[i + 1] - db.data[i + 1]), Math.abs(da.data[i + 2] - db.data[i + 2]))
            let bad = d > 25
            if (bad) {
                n++
            }
            out.data.set(bad ? [255, 0, 255, 255] : [db.data[i], db.data[i + 1], db.data[i + 2], 60], i)
        }
        g.putImageData(out, 0, 0)
        return { n, diff: cv.toDataURL('image/png').split(',')[1] }
    }, { a: a.toString('base64'), b: b.toString('base64') })
}


//assertBaseline, 與標準圖比對(或產製)
//  opt.fdPics: 標準圖資料夾; opt.regen: true時寫檔
async function assertBaseline(page, buf, name, opt) {
    let fp = path.join(opt.fdPics, `${name}.png`)
    if (opt.regen) {
        fs.mkdirSync(opt.fdPics, { recursive: true })
        fs.writeFileSync(fp, buf)
        return
    }
    if (process.platform !== 'win32') {
        return
    }
    assert.ok(fs.existsSync(fp), `缺標準圖: ${fp}`)
    let base = fs.readFileSync(fp)
    let r = await comparePng(page, buf, base)
    if (r.n >= 0 && r.n <= 100) {
        return
    }
    let dir = path.resolve('testPending')
    fs.mkdirSync(dir, { recursive: true })
    let stamp = `${name}-${Date.now()}`
    fs.writeFileSync(path.join(dir, `${stamp}-capture.png`), buf)
    fs.writeFileSync(path.join(dir, `${stamp}-baseline.png`), base)
    if (r.diff) {
        fs.writeFileSync(path.join(dir, `${stamp}-diff.png`), Buffer.from(r.diff, 'base64'))
    }
    assert.fail(`${name}: 與標準圖不符, 差異像素${r.n}${r.size ? ` 尺寸${r.size}` : ''}, 證據見testPending/${stamp}-*`)
}


export {
    shotStable,
    comparePng,
    assertBaseline
}
