import assert from 'assert/strict'
import createLatestTask from '../src/js/createLatestTask.mjs'


//createLatestTask之契約測試: 重疊之耗時工作同時最多一個執行中與一個等待中
//
//行為表:
//  L1 無執行中者時, run當下即同步開始執行; 得{ done: true, result }
//  L2 有執行中者時等待, 執行中者結束後才開始
//  L3 等待中再有新者: 較早之等待者不執行, 隨即得{ done: false }
//  L4 執行失敗者只有該次拒絕, 等待者照常執行; 同步拋錯者亦同
//  L5 drop: 等待者得{ done: false }且不執行, 執行中者不受影響; 無等待者時無作用
//  L6 全部結束後再run者當下即執行


//mkJob, 可由外部決定何時完成之工作
let mkJob = (log, name) => {
    let job = { started: false }
    job.fun = () => {
        job.started = true
        log.push(name)
        return new Promise((resolve, reject) => {
            job.resolve = resolve
            job.reject = reject
        })
    }
    return job
}


describe('createLatestTask', function() {

    it('無執行中者: 當下即開始, 完成得其結果; 結束後再執行者亦同', async function() { //L1、L6
        let log = []
        let task = createLatestTask()
        let a = mkJob(log, 'a')
        let pa = task.run(a.fun)
        assert.deepEqual(log, ['a'])
        a.resolve(5)
        assert.deepEqual(await pa, { done: true, result: 5 })
        let b = mkJob(log, 'b')
        let pb = task.run(b.fun)
        assert.deepEqual(log, ['a', 'b'])
        b.resolve(null)
        assert.deepEqual(await pb, { done: true, result: null })
    })

    it('執行中連續再給三次: 前兩次不執行並隨即結束, 只有最後一次於執行中者結束後執行', async function() { //L2、L3
        let log = []
        let task = createLatestTask()
        let [a, b, c, d] = ['a', 'b', 'c', 'd'].map((k) => mkJob(log, k))
        let pa = task.run(a.fun)
        let pb = task.run(b.fun)
        let pc = task.run(c.fun)
        assert.deepEqual(await pb, { done: false })
        let pd = task.run(d.fun)
        assert.deepEqual(await pc, { done: false })
        assert.deepEqual(log, ['a'], '執行中者未結束前不執行其他')
        a.resolve('ra')
        assert.deepEqual(await pa, { done: true, result: 'ra' })
        assert.deepEqual(log, ['a', 'd'])
        d.resolve('rd')
        assert.deepEqual(await pd, { done: true, result: 'rd' })
        assert.deepEqual(log, ['a', 'd'])
    })

    it('等待者開始執行後, 其後給者再等待之', async function() { //L2
        let log = []
        let task = createLatestTask()
        let [a, b, c] = ['a', 'b', 'c'].map((k) => mkJob(log, k))
        let pa = task.run(a.fun)
        let pb = task.run(b.fun)
        a.resolve(1)
        await pa
        let pc = task.run(c.fun)
        assert.deepEqual(log, ['a', 'b'])
        b.resolve(2)
        assert.deepEqual(await pb, { done: true, result: 2 })
        assert.deepEqual(log, ['a', 'b', 'c'])
        c.resolve(3)
        assert.deepEqual(await pc, { done: true, result: 3 })
    })

    it('執行失敗: 該次拒絕並帶原錯誤, 等待者照常執行; 同步拋錯者亦同', async function() { //L4
        let log = []
        let task = createLatestTask()
        let a = mkJob(log, 'a')
        let pa = task.run(a.fun)
        let pb = task.run(() => {
            log.push('b')
            throw new Error('sync')
        })
        let err = new Error('async')
        a.reject(err)
        await assert.rejects(pa, (e) => e === err)
        await assert.rejects(pb, /^Error: sync$/)
        assert.deepEqual(log, ['a', 'b'])
        assert.deepEqual(await task.run(() => 7), { done: true, result: 7 })
    })

    it('drop: 等待者不執行並隨即結束, 執行中者照常完成, 其後仍可再執行', async function() { //L5
        let log = []
        let task = createLatestTask()
        task.drop()
        let [a, b] = ['a', 'b'].map((k) => mkJob(log, k))
        let pa = task.run(a.fun)
        let pb = task.run(b.fun)
        task.drop()
        assert.deepEqual(await pb, { done: false })
        a.resolve(1)
        assert.deepEqual(await pa, { done: true, result: 1 })
        assert.deepEqual(log, ['a'])
        assert.deepEqual(await task.run(() => 2), { done: true, result: 2 })
    })

})
