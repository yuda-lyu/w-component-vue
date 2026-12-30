//explorerItems, WExplorer之項目清單({ type, path }陣列)依路徑刪除與移動之計算, 不依賴DOM與元件
//  被操作者以path與type(預設'folder')指定: 資料夾含該路徑之資料夾本身與其下全部項目, 檔案只含該路徑之檔案本身
//  「其下」以路徑分段判定(該路徑加'/'開頭), 名稱只是開頭相同者(如'/data'與'/data2'、'/data.txt')互不相干
//  path結尾之'/'略去; 略去後為空字串者(如'/')代表最上層, 資料夾含全部項目
//  移動與改名後之路徑結尾沒有'/', 故成為最上層者之路徑為空字串


//trimPath, 略去結尾之'/'
let trimPath = (path) => {
    let n = path.length
    while (n > 0 && path[n - 1] === '/') {
        n--
    }
    return path.substring(0, n)
}


/**
 * 判斷項目是否屬於被操作者(被操作者本身，或被操作者為資料夾時其下之項目)
 *
 * @param {Object} item 輸入項目物件，含type('folder'或'file')與path
 * @param {String} path 輸入被操作者之路徑字串
 * @param {String} [type='folder'] 輸入被操作者之種類字串，可為'folder'或'file'，預設'folder'
 * @returns {Boolean} 回傳是否屬於被操作者布林值
 * @example
 *
 * console.log(isItemIn({ type: 'file', path: '/data/a.txt' }, '/data'))
 * // => true
 *
 * console.log(isItemIn({ type: 'file', path: '/data.txt' }, '/data'))
 * // => false
 *
 */
function isItemIn(item, path, type = 'folder') {
    let p = trimPath(path)
    let isFile = item.type === 'file'

    //被操作者為檔案, 只含該檔案本身
    if (type === 'file') {
        return isFile && trimPath(item.path) === p
    }

    //資料夾本身, 同路徑之檔案不屬之
    if (trimPath(item.path) === p) {
        return !isFile
    }

    return item.path.startsWith(`${p}/`)
}


/**
 * 刪除被操作者，回傳其餘項目，順序與項目物件不變
 *
 * @param {Array} items 輸入項目物件陣列
 * @param {String} path 輸入被操作者之路徑字串
 * @param {String} [type='folder'] 輸入被操作者之種類字串，可為'folder'或'file'，預設'folder'
 * @returns {Array} 回傳項目物件陣列
 */
function deleteItems(items, path, type = 'folder') {
    return items.filter((item) => {
        return !isItemIn(item, path, type)
    })
}


/**
 * 移動或改名被操作者，屬於被操作者之項目以新路徑取代原路徑之部分且結尾沒有'/'(成為最上層者為空字串)，其餘項目原樣，順序不變；不改動輸入之項目物件
 *
 * @param {Array} items 輸入項目物件陣列
 * @param {String} pathOri 輸入被操作者之原路徑字串
 * @param {String} pathNew 輸入被操作者之新路徑字串
 * @param {String} [type='folder'] 輸入被操作者之種類字串，可為'folder'或'file'，預設'folder'
 * @returns {Array} 回傳項目物件陣列
 */
function moveItems(items, pathOri, pathNew, type = 'folder') {
    let n = trimPath(pathOri).length
    let p = trimPath(pathNew)
    return items.map((item) => {
        if (!isItemIn(item, pathOri, type)) {
            return item
        }
        return { ...item, path: trimPath(p + item.path.substring(n)) }
    })
}


export {
    isItemIn,
    deleteItems,
    moveItems
}
