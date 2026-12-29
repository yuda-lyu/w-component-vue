//createLatestTask, 使重疊之耗時非同步工作只做最後一次: 同時最多一個執行中與一個等待中
//  run(fun): 無執行中者時立即執行; 有執行中者時等待, 並取代先前之等待者. 執行完成得{ done: true, result }, 被取代或捨棄者不執行, 隨即得{ done: false }
//  drop(): 捨棄等待中者
//  fun拋錯或拒絕時只有該次之run拒絕, 其後之等待者照常執行
function createLatestTask() {
    let running = false
    let waiting = null

    let start = async (task) => {
        running = true
        try {
            let result = await task.fun()
            task.resolve({ done: true, result })
        }
        catch (err) {
            task.reject(err)
        }
        running = false
        if (waiting !== null) {
            let next = waiting
            waiting = null
            start(next)
        }
    }

    let drop = () => {
        if (waiting !== null) {
            waiting.resolve({ done: false })
            waiting = null
        }
    }

    let run = (fun) => {
        return new Promise((resolve, reject) => {
            let task = { fun, resolve, reject }
            if (running) {
                drop()
                waiting = task
            }
            else {
                start(task)
            }
        })
    }

    return {
        run,
        drop,
    }
}


export default createLatestTask
