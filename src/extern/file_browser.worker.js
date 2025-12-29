const DB_NAME = 'EnslImageDB';
const STORE_NAME = 'images';

function openIndexedDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 1);
        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
        };
        request.onsuccess = (event) => resolve(event.target.result);
        request.onerror = () => reject("IndexedDB 열기 실패");
    });
}

async function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = () => reject("파일 읽기 실패");
        reader.readAsDataURL(file);
    });
}

self.onmessage = async (e) => {
    const { id, type, data } = e.data;

    try {
        if (type === 'READ_FILES') {
            const files = data;
            const results = [];
            for (let i = 0; i < files.length; i++) {
                const dataUrl = await readFileAsDataURL(files[i]);
                results.push(dataUrl);
                if ((i + 1) % 5 === 0 || i === files.length - 1) {
                    self.postMessage({ id, type: 'PROGRESS', message: `파일 읽는 중... (${i + 1}/${files.length})` });
                }
            }
            self.postMessage({ id, type: 'COMPLETE', result: results });

        } else if (type === 'SAVE_IMAGE') {
            const { imageId, dataUrl } = data;
            const db = await openIndexedDB();
            const transaction = db.transaction([STORE_NAME], 'readwrite');
            const store = transaction.objectStore(STORE_NAME);
            store.put({ id: imageId, dataUrl: dataUrl });
            transaction.oncomplete = () => self.postMessage({ id, type: 'COMPLETE' });
            transaction.onerror = () => { throw new Error("저장 실패"); };

        } else if (type === 'LOAD_IMAGE') {
            const imageId = data;
            const db = await openIndexedDB();
            const transaction = db.transaction([STORE_NAME], 'readonly');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.get(imageId);
            request.onsuccess = () => {
                const result = request.result ? request.result.dataUrl : null;
                self.postMessage({ id, type: 'COMPLETE', result });
            };
            request.onerror = () => { throw new Error("로드 실패"); };

        } else if (type === 'GET_ALL_IMAGES') {
            const db = await openIndexedDB();
            const transaction = db.transaction([STORE_NAME], 'readonly');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.getAll();
            request.onsuccess = () => {
                self.postMessage({ id, type: 'COMPLETE', result: request.result });
            };
            request.onerror = () => { throw new Error("전체 로드 실패"); };

        } else if (type === 'DELETE_IMAGE') {
            const imageId = data;
            const db = await openIndexedDB();
            const transaction = db.transaction([STORE_NAME], 'readwrite');
            const store = transaction.objectStore(STORE_NAME);
            store.delete(imageId);
            transaction.oncomplete = () => self.postMessage({ id, type: 'COMPLETE' });
            transaction.onerror = () => { throw new Error("삭제 실패"); };
        }
    } catch (error) {
        self.postMessage({ id, type: 'ERROR', error: error.message });
    }
};