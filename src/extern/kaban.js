/**
 * KabanJS
 * ZIP 아카이브 기반 프로젝트 패키징/로드
 */
import { PopupMsg } from './popup.js';
import JSZip from 'jszip';
import { hideLoadingFechan, loadImageFromIndexedDB, saveImageToIndexedDB, showLoadingFechan } from './file_browser.js';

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
        showLoadingFechan("프로젝트 를 저장하고 있어요...");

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
                title: "ensl 프로젝트 파일을 저장하세요.",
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
        hideLoadingFechan();
    } catch (error) {
         hideLoadingFechan();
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
export async function KabanLoad() {
    // 1. File System Access API 사용 (가능한 경우)
    showLoadingFechan("프로젝트 를 로드하고 있어요...");
    if (window.showOpenFilePicker) {
        try {
            const [handle] = await window.showOpenFilePicker({
                types: [{
                    description: 'Ensl Project File',
                    accept: { 'application/zip': ['.kaban'] }
                }],
                multiple: false
            });
            const file = await handle.getFile();
            return await processKabanFile(file);
        } catch (e) {
            if (e.name !== 'AbortError') console.error(e);
            else{
                console.log('파일 열기 가 사용자에 의해 취소되었습니다.');
                hideLoadingFechan();
                return null;
            }
        }
    }

    // 2. 폴백: input type="file" 사용
    return new Promise((resolve) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.kaban';
        input.style.display = 'none';
        // input.title은 HTML 요소의 툴팁이며, 파일 다이얼로그의 제목을 변경하지 못합니다.

        input.onchange = async (event) => {
            document.body.removeChild(input);
            const file = event.target.files[0];
            hideLoadingFechan();
            if (file) {
                const data = await processKabanFile(file);
                resolve(data);
            } else {
                resolve(null);
            }
        };

        input.oncancel = () => {
            if (input.parentNode) {
                input.parentNode.removeChild(input);
            }
            hideLoadingFechan();
            resolve(null);
        };

        document.body.appendChild(input);
        input.click();
    });
}

async function processKabanFile(file) {
    try {
        const zip = await JSZip.loadAsync(file);
        const projectJsonFile = zip.file("project.json");

        if (!projectJsonFile) {
            throw new Error("project.json 파일을 찾을 수 없습니다.");
        }
        showLoadingFechan("프로젝트 를 로드하고 있어요... (프로젝트 구조 읽는중...)");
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
                        showLoadingFechan(`프로젝트 를 로드하고 있어요... (${objectId}.${extension} 이미지 로딩중...)`);
                        await saveImageToIndexedDB(objectId, dataUrl);
                    } catch (e) {
                        console.warn(`'${zipEntry.name}' 이미지를 IndexedDB에 저장하는 데 실패했습니다:`, e);
                    }
                })();
                imagePromises.push(promise);
            }
        });

        await Promise.all(imagePromises);
        hideLoadingFechan();
        return projectData;

    } catch (error) {
        console.error("KabanLoad Error:", error);
        new PopupMsg("로드 실패", `프로젝트 파일을 여는 중 오류가 발생했습니다. 파일이 손상되었거나 유효하지 않은 형식입니다.`).show();
        hideLoadingFechan();
        return null;
    }
}
/**
 * Url 페이로더
 */
export async function KabanInitPayload() {
    console.log("KabanInitPayload Ready");
    // 1. 쿼리 스트링 확인 (기존 호환성)
    let payload = new URLSearchParams(window.location.search).get('payload');

    // 2. 해시 확인 (HTTP 431 방지용, #payload=...)
    if (!payload && window.location.hash) {
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        payload = hashParams.get('payload');
    }

    if (payload) {
        try {
            showLoadingFechan("공유링크 를 받았습니다, 로드중...");
            // URLSearchParams가 '+'를 공백으로 변환했을 수 있으므로 복구
            const fixedPayload = payload.replace(/ /g, '+');
            const bytechar = atob(fixedPayload);
            const byteArray = new Uint8Array(bytechar.length);
            for (let i = 0; i < bytechar.length; i++) {
                byteArray[i] = bytechar.charCodeAt(i);
            }
            let blob = new Blob([byteArray], { type: 'application/zip' });
            const data = await processKabanFile(blob);
            return data;
        } catch (error) {
            console.error("Payloading Failed:", error);
            new PopupMsg("로드 실패", `프로젝트 파일을 여는 중 오류가 발생했습니다. 파일이 손상되었거나 유효하지 않은 형식입니다.`).show();
            hideLoadingFechan();
            return null;
        }
    }
    return null;
}

export async function KabanGenerateB64(projectData) {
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

        //4. b64 로 인코딩
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result.split(',')[1]);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    } catch (error) {
        console.error("KabanGenerateB64 Error:", error);
        new PopupMsg("인코딩 오류", `파일 을 인코딩 하는 중 오류가 발생했습니다. ${error.message}`).show();
        return null;
    }
}
