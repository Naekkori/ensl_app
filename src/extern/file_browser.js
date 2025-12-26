import { PopupMsg } from './popup.js';
// IndexedDB 관련 상수 및 헬퍼 함수
const DB_NAME = 'EnslImageDB';
const STORE_NAME = 'images';
var Selected = [];
var IsSelected = false;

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
        input.multiple = true;
        input.accept = 'image/*';
        input.style.display = 'none';

        const cleanup = () => {
            if (input.parentNode) input.parentNode.removeChild(input);
        };

        input.onchange = async (event) => {
            cleanup();
            const files = Array.from(event.target.files);
            if (files.length === 0) {
                resolve(null);
                return;
            }
            try {
                const promises = files.map(file => new Promise((res, rej) => {
                    const reader = new FileReader();
                    reader.onload = (e) => res(e.target.result);
                    reader.onerror = () => rej("파일 읽기 실패");
                    reader.readAsDataURL(file);
                }));
                const results = await Promise.all(promises);
                resolve(results);
            } catch (e) {
                reject(e);
            }
        };

        input.oncancel = () => {
            cleanup();
            resolve(null);
        };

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
export async function openFileManager(options = {}) {
    let defaultOption = {
        returnMode: false
    }
    const finalOptions = { ...defaultOption, ...options };
    // 1. 팝업에 표시할 내용(content) 엘리먼트를 준비합니다.
    const content = document.createElement('div');
    const flexibox = document.createElement('div');
    const flexibar = document.createElement('div');
    flexibar.className = "fm-flexibar";
    flexibox.className = "fm-flexibox";
    // 스타일은 index.css의 .fm-flexibox 클래스에서 관리합니다.

    // 2. PopupMsg 인스턴스를 만들지만 아직 show()는 호출하지 않습니다.
    const dialog = new PopupMsg("파일매니저", content, { showCloseButton: true });

    async function refreshThumbnails() {
        flexibox.innerHTML = ''; // Clear previous content
        try {
            const allImages = await getAllimageFromIndexedDB();
            const imageMap = new Map();

            for (const item of allImages) {
                if (!imageMap.has(item.dataUrl)) {
                    imageMap.set(item.dataUrl, item);
                } else {
                    const existingItem = imageMap.get(item.dataUrl);
                    if (item.id.startsWith('img_') && !existingItem.id.startsWith('img_')) {
                        imageMap.set(item.dataUrl, item);
                    }
                }
            }

            const uniqueImages = Array.from(imageMap.values());

            uniqueImages.forEach((item) => {
                const thumbnailContainer = document.createElement('div');
                thumbnailContainer.className = "fm-thumbnail-container";

                if (Selected.includes(item.id)) {
                    thumbnailContainer.classList.add('selected');
                }

                const fmThumbnail = document.createElement('img');
                fmThumbnail.className = "fm-thumbnail";
                fmThumbnail.src = item.dataUrl;
                thumbnailContainer.appendChild(fmThumbnail);

                thumbnailContainer.addEventListener('click', () => {
                    if (IsSelected) {
                        const selectedIndex = Selected.indexOf(item.id);
                        if (selectedIndex > -1) {
                            Selected.splice(selectedIndex, 1);
                            thumbnailContainer.classList.remove('selected');
                        } else {
                            Selected.push(item.id);
                            thumbnailContainer.classList.add('selected');
                        }
                    } else if (finalOptions.returnMode) {
                        dialog.close(item.id);
                    }
                });

                thumbnailContainer.addEventListener('mouseenter', () => {
                    const overlay = document.createElement('div');
                    overlay.className = "fm-thumbnail-overlay";
                    const span = document.createElement('span');
                    span.textContent = item.id;
                    overlay.appendChild(span);
                    thumbnailContainer.appendChild(overlay);
                });

                thumbnailContainer.addEventListener('mouseleave', () => {
                    const overlay = thumbnailContainer.querySelector('.fm-thumbnail-overlay');
                    if (overlay) {
                        thumbnailContainer.removeChild(overlay);
                    }
                });
                flexibox.appendChild(thumbnailContainer);
            });
        } catch (e) {
            console.error("파일 목록 로드 실패:", e);
        }
    }

    function renderFlexibar() {
        const setNumber = IsSelected ? 2 : 1;
        flexibar.innerHTML = ''; // Clear old buttons
        flexibar.appendChild(flexibarBtnSet(setNumber, refreshThumbnails, renderFlexibar)); // Pass itself as a callback
    }

    renderFlexibar();
    content.appendChild(flexibar);

    content.appendChild(flexibox);

    await refreshThumbnails();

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
    } finally {
        Selected = [];
        IsSelected = false;
    }
}

function flexibarBtnSet(setNumber, refreshCallback, renderFlexibarCallback) {
    //메뉴바 세트
    const defaultContainer = document.createElement("div");
    defaultContainer.style.display = "flex";
    defaultContainer.style.width = "100%";
    defaultContainer.style.alignItems = "center";
    switch (setNumber) {
        case 1:
            let defbuttons = [
                {
                    iconurl: "images/add.svg",
                    title: "추가",
                    event: async () => {
                        try {
                            const dataUrls = await openImageFileDialog();
                            if (dataUrls && dataUrls.length > 0) {
                                for (let i = 0; i < dataUrls.length; i++) {
                                    const newId = `img_${new Date().getTime()}_${i}`;
                                    await saveImageToIndexedDB(newId, dataUrls[i]);
                                }
                                console.log("이미지가 저장되었습니다.");
                                if (refreshCallback) {
                                    refreshCallback();
                                }
                            } else {
                                console.log("파일 선택 취소");
                            }
                        } catch (error) {
                            console.error("이미지 추가 작업 실패:", error);
                        }
                    }

                },
                {
                    iconurl: "images/select.svg",
                    title: "선택",
                    event: () => {
                        IsSelected = true;
                        if (renderFlexibarCallback) {
                            renderFlexibarCallback();
                        }
                    }
                },
            ];
            defbuttons.forEach(element => {
                const buttonset = document.createElement("img");
                buttonset.className = "fm-bar-icon";
                buttonset.src = element.iconurl;
                buttonset.onclick = element.event;
                buttonset.title = element.title;
                if (element.align === "right") {
                    buttonset.style.marginLeft = "auto";
                }
                defaultContainer.appendChild(buttonset);
            });
            break;
        case 2:
            let selectBtns = [
                {
                    iconurl: "images/arrow_back.svg",
                    title: "뒤로가기",
                    event: () => {
                        IsSelected = false;
                        Selected = [];
                        if (refreshCallback) {
                            refreshCallback();
                        }
                        if (renderFlexibarCallback) {
                            renderFlexibarCallback();
                        }
                    }
                },
                {
                    iconurl: "images/select_all.svg",
                    title: "전체선택",
                    event: async () => {
                        await getAllimageFromIndexedDB().then(allImage => {
                            allImage.forEach(element => {
                                if (!Selected.includes(element.id))
                                    Selected.push(element.id);
                            });
                            if (refreshCallback) {
                                refreshCallback();
                            }
                        });
                    }
                },
                {
                    iconurl: "images/remove_select.svg",
                    title: "전체선택 해제",
                    event: async () => {
                        await getAllimageFromIndexedDB().then(allImage => {
                            allImage.forEach(element => {
                                Selected.pop(element.id);
                            });
                            if (refreshCallback) {
                                refreshCallback();
                            }
                        });
                    }
                },
                {
                    iconurl: "images/delete.svg",
                    title: "삭제",
                    event: () => {
                        if (Selected.length > 0) {
                            let confirmpopup = new PopupMsg("삭제확인", `${Selected.length}개의 이미지를 삭제하시겠습니까?`, {
                                buttons: [
                                    { text: '취소', value: 'cancel', isPrimary: true },
                                    { text: '확인', value: 'ok' }
                                ]
                            }).show();
                            confirmpopup.then(result => {
                                if (result === 'ok') {
                                    Selected.forEach(element => {
                                        deleteImageFromIndexedDB(element);
                                    });
                                    if (refreshCallback) {
                                        refreshCallback();
                                    }
                                } else {
                                    new PopupMsg("삭제취소", "삭제 취소했습니다.").show();
                                }
                            });
                        }
                    },
                    align: "right"
                }
            ];
            selectBtns.forEach(element => {
                const buttonset = document.createElement("img");
                buttonset.className = "fm-bar-icon";
                buttonset.src = element.iconurl;
                buttonset.onclick = element.event;
                buttonset.title = element.title;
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