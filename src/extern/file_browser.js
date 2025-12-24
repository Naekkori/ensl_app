// IndexedDB 관련 상수 및 헬퍼 함수
const DB_NAME = 'EnslImageDB';
const STORE_NAME = 'images';

async function openIndexedDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 1);

        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
        };

        request.onsuccess = (event) => {
            resolve(event.target.result);
        };

        request.onerror = (event) => {
            console.error("IndexedDB error:", event.target.errorCode);
            reject("IndexedDB 열기 실패");
        };
    });
}

export async function saveImageToIndexedDB(id, dataUrl) {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.put({ id: id, dataUrl: dataUrl });

        request.onsuccess = () => {
            resolve();
        };

        request.onerror = (event) => {
            console.error("IndexedDB 저장 실패:", event.target.errorCode);
            reject("이미지 저장 실패");
        };
    });
}

export async function loadImageFromIndexedDB(id) {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(id);

        request.onsuccess = (event) => {
            resolve(event.target.result ? event.target.result.dataUrl : null);
        };

        request.onerror = (event) => {
            console.error("IndexedDB 로드 실패:", event.target.errorCode);
            reject("이미지 로드 실패");
        };
    });
}

// 파일 선택 다이얼로그를 띄우고 이미지 Data URL을 반환하는 함수
export async function openImageFileDialog() {
    return new Promise((resolve, reject) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.style.display = 'none';

        input.addEventListener('change', (event) => {
            const file = event.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    resolve(e.target.result); // Data URL 반환
                };
                reader.onerror = (e) => {
                    reject("파일 읽기 실패");
                };
                reader.readAsDataURL(file);
            } else {
                resolve(null); // 파일 선택 취소
            }
            document.body.removeChild(input); // 사용 후 input 요소 제거
        });

        // 사용자가 취소할 경우를 대비하여 input 요소가 DOM에 추가된 후 일정 시간 뒤 resolve(null) 처리
        // (실제 파일 다이얼로그 취소 이벤트를 직접 감지하기 어려움)
        // input.addEventListener('cancel', () => resolve(null)); // 'cancel' 이벤트는 잘 동작하지 않을 수 있음

        document.body.appendChild(input);
        input.click(); // 파일 선택 다이얼로그 띄우기
    });
}

export async function getAllimageFromIndexedDB() {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.getAll();

        request.onsuccess = (event) => {
            resolve(event.target.result);
        };
        request.onerror = (event) => {
            console.error("IndexedDB 로드 실패:", event.target.errorCode);
            reject("이미지 로드 실패");
        }
    });
}
export async function deleteImageFromIndexedDB(id) {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.delete(id);

        request.onsuccess = () => {
            resolve();
        };

        request.onerror = (event) => {
            console.error("IndexedDB 삭제 실패:", event.target.errorCode);
            reject("이미지 삭제 실패");
        };
    });
}
