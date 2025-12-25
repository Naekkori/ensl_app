/**
 * KabanJS
 * ZIP 아카이브 기반 프로젝트 패키징/로드
 */
import { PopupMsg } from './popup.js';
import JSZip from 'jszip';
import { loadImageFromIndexedDB, saveImageToIndexedDB } from './file_browser.js';

const OBJECT_TYPE_2D_SPRITE = '2d_sprite';

/**
 * 프로젝트 데이터를 .kaban (zip) 파일로 저장합니다.
 * 내부에 project.json과 이미지 파일들을 포함합니다.
 * @param {object} projectData 저장할 프로젝트 상태 객체
 * @param {string} [fileName='project.kaban'] 제안할 파일 이름
 */
export async function KabanSave(projectData, fileName = 'project.kaban') {
    try {
        if (!projectData) {
            throw new Error("저장할 데이터가 없습니다.");
        }

        const zip = new JSZip();

        // 1. project.json 파일을 zip에 추가
        zip.file("project.json", JSON.stringify(projectData, null, 2));

        // 2. 이미지 데이터를 수집하여 zip에 추가
        for (const obj of projectData.objects) {
            if (obj.type === OBJECT_TYPE_2D_SPRITE) {
                try {
                    const imageDataUrl = await loadImageFromIndexedDB(obj.id);
                    if (imageDataUrl) {
                        const parts = imageDataUrl.split(',');
                        const mimeType = parts[0].match(/:(.*?);/)[1];
                        let extension = mimeType.split('/')[1];
                        if (extension === 'jpeg') extension = 'jpg'; // 확장자 정규화
                        
                        const base64Data = parts[1];
                        const imageName = `${obj.id}.${extension}`;
                        
                        zip.file(imageName, base64Data, { base64: true });
                    }
                } catch (e) {
                    console.warn(`'${obj.name}'(${obj.id})의 이미지 데이터를 불러오는 데 실패했습니다:`, e);
                }
            }
        }

        // 3. Zip 파일 생성
        const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE" });

        // 4. File System Access API를 사용하여 저장
        if (window.showSaveFilePicker) {
            const handle = await window.showSaveFilePicker({
                suggestedName: fileName,
                types: [{
                    description: 'Ensl Project File',
                    accept: { 'application/zip': ['.kaban'] },
                }],
            });
            const writable = await handle.createWritable();
            await writable.write(blob);
            await writable.close();
        } else {
            // 폴백: a 태그 다운로드
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }

    } catch (error) {
        if (error.name === 'AbortError') {
            console.log('파일 저장이 사용자에 의해 취소되었습니다.');
            return;
        }
        console.error("KabanSave Error:", error);
        new PopupMsg("저장 실패", `프로젝트를 파일로 저장하는 중 오류가 발생했습니다: ${error.message}`).show();
    }
}

/**
 * .kaban (zip) 파일을 로드하여 압축 해제하고 프로젝트 데이터 객체를 반환합니다.
 * 이미지 데이터가 있으면 IndexedDB에 저장합니다.
 * @returns {Promise<object|null>} 프로젝트 데이터 객체를 담은 Promise, 취소 시 null.
 */
export function KabanLoad() {
    return new Promise((resolve) => {
        new PopupMsg("프로젝트 로드", "프로젝트를 로드하겠습니까? \n현재 저장되지 않은 작업은 사라집니다.", {
            buttons: [
                { text: '취소', value: 'cancel' },
                { text: '확인', value: 'ok', isPrimary: true }
            ]
        }).show().then(async (result) => {
            if (result !== "ok") {
                resolve(null);
                return;
            }

            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.kaban,.zip';
            input.style.display = 'none';

            input.onchange = async (event) => {
                document.body.removeChild(input);
                const file = event.target.files[0];

                if (file) {
                    try {
                        const zip = await JSZip.loadAsync(file);
                        const projectJsonFile = zip.file("project.json");

                        if (!projectJsonFile) {
                            throw new Error("project.json 파일을 찾을 수 없습니다.");
                        }

                        const projectJson = await projectJsonFile.async("string");
                        const projectData = JSON.parse(projectJson);

                        // 이미지 파일들을 IndexedDB에 저장
                        const imagePromises = [];
                        zip.forEach((relativePath, zipEntry) => {
                            if (!zipEntry.dir && zipEntry.name !== "project.json") {
                                const promise = (async () => {
                                    try {
                                        const base64Data = await zipEntry.async("base64");
                                        const nameParts = zipEntry.name.split('.');
                                        const objectId = nameParts.slice(0, -1).join('.');
                                        const extension = nameParts.pop();
                                        const mimeType = `image/${extension === 'jpg' ? 'jpeg' : extension}`;
                                        const dataUrl = `data:${mimeType};base64,${base64Data}`;
                                        await saveImageToIndexedDB(objectId, dataUrl);
                                    } catch(e) {
                                         console.warn(`'${zipEntry.name}' 이미지를 IndexedDB에 저장하는 데 실패했습니다:`, e);
                                    }
                                })();
                                imagePromises.push(promise);
                            }
                        });

                        await Promise.all(imagePromises);
                        resolve(projectData);

                    } catch (error) {
                        console.error("KabanLoad Error:", error);
                        new PopupMsg("로드 실패", `프로젝트 파일을 여는 중 오류가 발생했습니다. 파일이 손상되었거나 유효하지 않은 형식입니다.`).show();
                        resolve(null);
                    }
                } else {
                    resolve(null);
                }
            };
            
            input.oncancel = () => {
                if (input.parentNode) {
                    input.parentNode.removeChild(input);
                }
                resolve(null);
            };

            document.body.appendChild(input);
            input.click();
        });
    });
}
