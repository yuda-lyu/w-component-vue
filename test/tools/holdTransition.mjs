//holdTransition, 把頁面停在過場途中, 供「過場中操作」之測試: 指定元素之state屬性變為指定值之同一時點(MutationObserver之回呼), 即暫停全部CSS過場並扣住計時器, 其後測試以真滑鼠或觸控操作, 完成後放行
//  過場只有數百毫秒, 由測試程式輪詢得知後才送出操作者, 機器忙碌時操作送達已在過場之後; 停住後操作何時送達皆在過場途中, 不受負載影響
//  須於頁面載入bundle後、掛載元件前install; 停住期間到期之計時器於放行後依其原剩餘時間執行, 週期計時器於停住期間略過


//install, 於頁面內包裝計時器並提供window.__hold; 環境變數W_BUSY_MS大於0時另加頁內負載: 每50ms阻塞主執行緒該毫秒數(驗證不受負載影響用)
let install = async (page) => {
    await page.evaluate((busyMs) => {
        let oriSet = window.setTimeout.bind(window)
        let oriClear = window.clearTimeout.bind(window)
        let oriInterval = window.setInterval.bind(window)
        let recs = new Map()
        let h = { on: false, arm: null, t0: 0, queue: [], anims: new Set() }
        window.__hold = h

        window.setTimeout = (f, ms, ...args) => {
            let due = performance.now() + (Number(ms) || 0)
            let rec = { canceled: false }
            let id = null
            let run = () => {
                if (rec.canceled) {
                    return
                }
                if (h.on) {
                    h.queue.push({ run, remain: Math.max(due - h.t0, 0) })
                    return
                }
                recs.delete(id)
                f(...args)
            }
            id = oriSet(run, ms)
            recs.set(id, rec)
            return id
        }
        window.clearTimeout = (id) => {
            if (recs.has(id)) {
                recs.get(id).canceled = true
                recs.delete(id)
            }
            oriClear(id)
        }
        window.setInterval = (f, ms, ...args) => oriInterval(() => {
            if (!h.on) {
                f(...args)
            }
        }, ms)

        //freeze, 暫停目前全部過場並移到progress(0~1, 過場時間之比例); 停住期間才開始者於各幀一併暫停
        let freeze = () => {
            for (let a of document.getAnimations()) {
                if (a instanceof window.CSSTransition && !h.anims.has(a)) {
                    let t = a.effect.getComputedTiming()
                    a.pause()
                    a.currentTime = t.delay + t.duration * h.progress
                    h.anims.add(a)
                }
            }
        }
        let loop = () => {
            if (h.on) {
                freeze()
                window.requestAnimationFrame(loop)
            }
        }
        new MutationObserver((ms) => {
            for (let m of ms) {
                if (h.arm && m.target.matches(h.arm.sel) && m.target.getAttribute('state') === h.arm.state) {
                    h.progress = h.arm.progress
                    h.arm = null
                    h.on = true
                    h.t0 = performance.now()
                    loop()
                }
            }
        }).observe(document, { subtree: true, childList: false, attributes: true, attributeFilter: ['state'] })

        h.release = () => {
            h.arm = null
            if (!h.on) {
                return
            }
            h.on = false
            h.anims.forEach((a) => a.play())
            h.anims.clear()
            h.queue.splice(0).forEach((q) => oriSet(q.run, q.remain))
        }

        if (busyMs > 0) {
            oriInterval(() => {
                let t = performance.now()
                while (performance.now() - t < busyMs) {
                    //阻塞主執行緒
                }
            }, 50)
        }
    }, Number(process.env.W_BUSY_MS) || 0)
}


//arm, 預定於sel所指元素之state變為state時停住, 過場停在progress(0~1)處; 須於引發該改變之操作之前呼叫
let arm = async (page, sel, state, progress = 0.1) => {
    await page.evaluate((o) => {
        window.__hold.arm = o
    }, { sel, state, progress })
}


//waitHeld, 等已停住, 且至少經過一幀(畫面已依停住之過場繪製)
let waitHeld = async (page, timeout = 15000) => {
    await page.waitForFunction(() => window.__hold.on, null, { timeout })
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
}


//release, 放行; 未停住者不處理
let release = async (page) => {
    await page.evaluate(() => window.__hold.release())
}


export { install, arm, waitHeld, release }
