import { PopupMsg } from './popup.js';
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
export async function openFileManager(options={}) {
    let defaultOption = {
        returnMode:false
    }
    const finalOptions = {...defaultOption, ...options};
    // 1. 팝업에 표시할 내용(content) 엘리먼트를 준비합니다.
    const content = document.createElement('div');
    const flexibox = document.createElement('div');
    const flexibar = document.createElement('div');
    flexibar.className = "fm-flexibar";
    flexibox.className = "fm-flexibox";
    // 스타일은 index.css의 .fm-flexibox 클래스에서 관리합니다.

    // 2. PopupMsg 인스턴스를 만들지만 아직 show()는 호출하지 않습니다.
    const dialog = new PopupMsg("파일매니저", content, { showCloseButton: true });
    flexibar.appendChild(flexibarBtnSet(1));
    content.appendChild(flexibar);
    // 3. 파일 목록과 같은 동적 컨텐츠를 생성합니다.
    // 각 항목의 이벤트 핸들러가 dialog.close()를 호출하도록 합니다.
    /*
        const fileCont =[];
    for (let i = 0; i < 10; i++) {
        fileCont.push(i);
    }
    for (let i = 0; i < fileCont.length; i++) {
        const fmThumbnail = document.createElement('div');
        fmThumbnail.className = "fm-thumbnail";
        fmThumbnail.onclick = () => dialog.close(`file ${i+1}`);

        const span = document.createElement('span');
        span.textContent = `file ${i+1}`;
        fmThumbnail.appendChild(span);
        flexibox.appendChild(fmThumbnail);
    }
    content.appendChild(flexibox);
    */
    try {
        const data = await getAllimageFromIndexedDB();
        data.forEach((item) => {
            const fmThumbnail = document.createElement('img');
            fmThumbnail.className = "fm-thumbnail";
            fmThumbnail.src = item.dataUrl;
            if(finalOptions.returnMode){
                fmThumbnail.onclick = () => dialog.close(item.id);
            }
            flexibox.appendChild(fmThumbnail);
        });
    } catch (e) {
        console.error("파일 목록 로드 실패:", e);
    }
    content.appendChild(flexibox);



    // 4. 이제 팝업을 화면에 표시하고, 사용자의 선택을 기다립니다 (Promise가 resolve될 때까지).
    try {
        const selectedFile = await dialog.show();

        // 5. 팝업이 닫히면, 반환된 값으로 후속 작업을 수행합니다.
        if (finalOptions.returnMode && selectedFile && selectedFile !== 'close') {
            return selectedFile;
        } else {
            console.log('파일이 선택되지 않았습니다.');
        }
    } catch (e) {
        console.error("다이얼로그 오류:", e);
    }
}
function flexibarBtnSet(setNumber) {
    //메뉴바 세트
    const defaultContainer = document.createElement("div");
    defaultContainer.style.display = "flex";
    defaultContainer.style.width = "100%";
    defaultContainer.style.alignItems = "center";
    switch (setNumber) {
        case 1:
            let btns = [
                {
                    iconurl: "images/add.svg",
                    event: () => {
                        //...
                    }

                },
                {
                    iconurl: "images/select.svg",
                    event: () => {
                        //...
                    }
                },
                /*
                {
                    iconurl: "images/delete.svg",
                    event: () => {
                        //...
                    },
                    align: "right"
                }
                */
            ];
            btns.forEach(element => {
                const buttonset = document.createElement("img");
                buttonset.className = "fm-bar-icon";
                buttonset.src = element.iconurl;
                buttonset.onclick = element.event;
                if (element.align === "right") {
                    buttonset.style.marginLeft = "auto";
                }
                defaultContainer.appendChild(buttonset);
            });
            break;
        default:
            break;
    }
    return defaultContainer;
}