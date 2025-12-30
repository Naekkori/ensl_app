import JSZip from 'jszip';

const DB_NAME = 'EnslImageDB';
const STORE_NAME = 'images';
const OBJECT_TYPE_2D_SPRITE = '2d_sprite';
const OBJECT_TYPE_3D_MODEL = '3d_model';

// IndexedDB 헬퍼 함수 (DOM 의존성 제거됨)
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

async function saveImageToIndexedDB(id, dataUrl) {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.put({ id: id, dataUrl: dataUrl });
        request.onsuccess = () => resolve();
        request.onerror = () => reject("이미지 저장 실패");
    });
}

async function loadImageFromIndexedDB(id) {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(id);
        request.onsuccess = (event) => resolve(event.target.result ? event.target.result.dataUrl : null);
        request.onerror = () => reject("이미지 로드 실패");
    });
}

self.onmessage = async (e) => {
    const { id, type, data } = e.data;

    try {
        if (type === 'SAVE' || type === 'GENERATE_B64') {
            const projectData = data;
            const zip = new JSZip();
            zip.file("project.json", JSON.stringify(projectData, null, 2));

            const objects = projectData.objects || [];
            let processedCount = 0;

            for (const obj of objects) {
                if (obj.type === OBJECT_TYPE_2D_SPRITE || obj.type === OBJECT_TYPE_3D_MODEL) {
                    try {
                        const imageDataUrl = await loadImageFromIndexedDB(obj.id);
                        if (imageDataUrl) {
                            const parts = imageDataUrl.split(',');
                            const mimeType = parts[0].match(/:(.*?);/)[1];
                            let extension = mimeType.split('/')[1];
                            if (extension === 'jpeg') extension = 'jpg';

                            const base64Data = parts[1];
                            const imageName = `${obj.id}.${extension}`;
                            zip.file(imageName, base64Data, { base64: true });
                        }
                    } catch (err) {
                        console.warn(`이미지 로드 실패: ${obj.id}`, err);
                    }
                }
                processedCount++;
                if (processedCount % 5 === 0) {
                    self.postMessage({ id, type: 'PROGRESS', message: `이미지 처리 중... (${processedCount}/${objects.length})` });
                }
            }

            self.postMessage({ id, type: 'PROGRESS', message: `압축 파일 생성 중...` });

            if (type === 'SAVE') {
                const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE" }, (metadata) => {
                    if (metadata.percent && Math.floor(metadata.percent) % 10 === 0) {
                        self.postMessage({ id, type: 'PROGRESS', message: `압축 중... ${metadata.percent.toFixed(0)}%` });
                    }
                });
                self.postMessage({ id, type: 'COMPLETE', result: blob });
            } else {
                const base64 = await zip.generateAsync({ type: "base64", compression: "DEFLATE" });
                self.postMessage({ id, type: 'COMPLETE', result: base64 });
            }

        } else if (type === 'LOAD') {
            const file = data;
            self.postMessage({ id, type: 'PROGRESS', message: `압축 해제 중...` });
            const zip = await JSZip.loadAsync(file);

            const projectJsonFile = zip.file("project.json");
            if (!projectJsonFile) throw new Error("project.json 파일을 찾을 수 없습니다.");

            const projectJson = await projectJsonFile.async("string");
            const projectData = JSON.parse(projectJson);

            const imageEntries = [];
            zip.forEach((relativePath, zipEntry) => {
                if (!zipEntry.dir && zipEntry.name !== "project.json") {
                    imageEntries.push(zipEntry);
                }
            });

            let loadedCount = 0;
            for (const zipEntry of imageEntries) {
                try {
                    const base64Data = await zipEntry.async("base64");
                    const nameParts = zipEntry.name.split('.');
                    const objectId = nameParts.slice(0, -1).join('.');
                    const extension = nameParts.pop();
                    const mimeType = `image/${extension === 'jpg' ? 'jpeg' : extension}`;
                    const dataUrl = `data:${mimeType};base64,${base64Data}`;

                    await saveImageToIndexedDB(objectId, dataUrl);
                } catch (e) {
                    console.warn(`이미지 저장 실패: ${zipEntry.name}`, e);
                }
                loadedCount++;
                if (loadedCount % 5 === 0) {
                    self.postMessage({ id, type: 'PROGRESS', message: `이미지 복원 중... (${loadedCount}/${imageEntries.length})` });
                }
            }

            self.postMessage({ id, type: 'COMPLETE', result: projectData });
        }
    } catch (error) {
        self.postMessage({ id, type: 'ERROR', error: error.message });
    }
};