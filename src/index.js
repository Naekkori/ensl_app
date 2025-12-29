import * as Blockly from 'blockly';
import hljs from 'highlight.js/lib/core';
import glsl from 'highlight.js/lib/languages/glsl';
import 'highlight.js/styles/atom-one-dark.css';
import { blocks as builtinBlocks } from './blocks/builtins.js';
import { blocks as calculateBlocks } from './blocks/calculate';
import { blocks as drawingBlocks } from './blocks/drawing.js';
import { blocks as flowBlocks } from './blocks/flow.js';
import { blocks as functionBlocks } from './blocks/functions';
import './blocks/getters.js'; // Import for side effects
import { blocks as judgeBlocks } from './blocks/judgements.js';
import { blocks as textureBlocks } from './blocks/textures.js'; // Added this line
import { blocks as variableBlocks } from './blocks/variable';
import { formatBytes } from './extern/caculate_localstorage.js';
import {
    deleteImageFromIndexedDB,
    getAllimageFromIndexedDB,
    hideLoadingFechan,
    loadImageFromIndexedDB,
    openFileManager,
    openImageFileDialog,
    saveImageToIndexedDB,
    showLoadingFechan
} from './extern/file_browser.js';
import { KabanGenerateB64, KabanInitPayload, KabanLoad, KabanSave } from './extern/kaban.js';
import Nijiiro from './extern/niji_iro';
import init, { generate_shader_from_json, output_info } from './extern/pkg/code_kagami.js';
import { PopupMsg } from './extern/popup.js';
import FieldPersistentDropdown from './fields/field_persistent_dropdown';
import { enslGenerator, setDefaultPrecision, standardPrecision } from './generators/ensl';
import './index.css';
import * as KoMessages from './msg/ko.js'; // Blockly 한국어 로케일 로드
import { entryDarkTheme } from './theme/entry_dark_theme.js';
import { entryTheme } from './theme/entry_theme';
import { toolbox } from './toolbox';
import { ENSL_AUTHOR, ENSL_VERSION } from './version.js';

// --- 전역 변수 및 상수 ---
const projectStorageKey = 'ensl_project';
const moreVertIconSvg = `<svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px"><path d="M480-160q-33 0-56.5-23.5T400-240q0-33 23.5-56.5T480-320q33 0 56.5 23.5T560-240q0 33-23.5 56.5T480-160Zm0-240q-33 0-56.5-23.5T400-480q0-33 23.5-56.5T480-560q33 0 56.5 23.5T560-480q0 33-23.5 56.5T480-400Zm0-240q-33 0-56.5-23.5T400-720q0-33 23.5-56.5T480-800q33 0 56.5 23.5T560-720q0 33-23.5 56.5T480-640Z"/></svg>`;
let CONVERTED_CODE;
let wasmInitialized = false;
let nijiApp = null; // Nijiiro 인스턴스
let projectState = {}; // 새 프로젝트 구조

// --- 오브젝트 타입 정의 ---
const OBJECT_TYPE_FRAGMENT_SHADER = 'fragment_shader';
const OBJECT_TYPE_FRAMEBUFFER = 'framebuffer';
const OBJECT_TYPE_3D_MODEL = '3d_model';
const OBJECT_TYPE_2D_SPRITE = '2d_sprite';

// =========================================================
// 1. 블록 및 테마 설정
// =========================================================
Blockly.fieldRegistry.register('field_persistent_dropdown', FieldPersistentDropdown);
Blockly.setLocale(KoMessages);
Blockly.ContextMenuRegistry.registry.unregister("blockInline");
Blockly.common.defineBlocks(functionBlocks);
Blockly.common.defineBlocks(variableBlocks);
Blockly.common.defineBlocks(calculateBlocks);
Blockly.common.defineBlocks(builtinBlocks);
Blockly.common.defineBlocks(flowBlocks);
Blockly.common.defineBlocks(judgeBlocks);
Blockly.common.defineBlocks(drawingBlocks);
Blockly.common.defineBlocks(textureBlocks); // Added this line
hljs.registerLanguage('glsl', glsl);

// =========================================================
// 2. Blockly 워크스페이스 및 기본 UI 설정
// =========================================================
const blocklyDiv = document.getElementById('blocklyDiv');
const initialThemeName = localStorage.getItem('theme') || 'light';
const initialThemeObject = initialThemeName === 'dark' ? entryDarkTheme : entryTheme;
document.body.classList.toggle('dark-mode', initialThemeName === 'dark');

// Load standard precision settings from local storage on startup
try {
    const savedPrecision = localStorage.getItem('standardPrecision');
    if (savedPrecision) {
        const loadedPrecision = JSON.parse(savedPrecision);
        // Update the imported array's content without reassigning the variable
        standardPrecision.length = 0;
        standardPrecision.push(...loadedPrecision);
    }
} catch (e) {
    console.error("Error loading standard precision from localStorage:", e);
}

const ws = Blockly.inject(blocklyDiv, {
    toolbox,
    renderer: 'zelos',
    zoom: { controls: false, wheel: true, startScale: 1.0, maxScale: 3, minScale: 0.3, scaleSpeed: 1.2 },
    theme: initialThemeObject,
});

// =========================================================
// 3. 새 프로젝트 데이터 관리 로직
// =========================================================
const getInitialWorkspace = (type, creationType = 'empty', objectId) => {

    // 2D 스프라이트인 경우 처리
    if (type === OBJECT_TYPE_2D_SPRITE) {
        // 1. 이미지 불러오기인 경우 (더 구체적인 조건을 먼저 체크)
        if (creationType === 'user_image' || creationType === 'text_sprite' || creationType === 'load_from_file_manager') {
            return {
                "blocks": {
                    "languageVersion": 0,
                    "blocks": [
                        { "type": "global_variable", "x": 10, "y": 10, "fields": { "QUALIFIER": "Out", "DATA_TYPE": "Vec4", "NAME": "_k_out_color" } },
                        { "type": "global_variable", "x": 10, "y": 80, "fields": { "QUALIFIER": "Uniform", "DATA_TYPE": "Sampler2D", "NAME": "u_textureSampler" } },
                        { "type": "global_variable", "x": 10, "y": 150, "fields": { "QUALIFIER": "In", "DATA_TYPE": "Vec2", "NAME": "v_texCoord" } },
                        {
                            "type": "main_function", "x": 10, "y": 220,
                            "fields": { "SHADER_TYPE": "Fragment" },
                            "inputs": {
                                "BODY": {
                                    "block": {
                                        "type": "glsl_set_fragcolor_texture",
                                        "id": "sampler_" + objectId,
                                        "inputs": {
                                            "TEXTURE_SAMPLER": {
                                                "block": {
                                                    "type": "glsl_texture_sampler_2d",
                                                    "fields": { "SAMPLER_NAME": "u_textureSampler", "TEX_COORD": "v_texCoord", "output": "Expression" }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    ]
                }
            };
        }

        // 2. 하얀색 사각형 또는 기타 2D 스프라이트 기본값
        return {
            "blocks": {
                "languageVersion": 0,
                "blocks": [
                    {
                        "type": "global_variable", "x": 10, "y": 10,
                        "fields": { "QUALIFIER": "Out", "DATA_TYPE": "Vec4", "NAME": "_k_out_color" }
                    },
                    {
                        "type": "main_function", "x": 10, "y": 90,
                        "fields": { "SHADER_TYPE": "Fragment" },
                        "inputs": {
                            "BODY": {
                                "block": {
                                    "type": "assignment",
                                    "inputs": {
                                        "TARGET": { "block": { "type": "variable_getter", "fields": { "VAR_NAME": "_k_out_color" } } },
                                        "VALUE": {
                                            "block": {
                                                "type": "vec4_constructor",
                                                "inputs": {
                                                    "X": { "block": { "type": "literal_float", "fields": { "NUM": "1" } } },
                                                    "Y": { "block": { "type": "literal_float", "fields": { "NUM": "1" } } },
                                                    "Z": { "block": { "type": "literal_float", "fields": { "NUM": "1" } } },
                                                    "W": { "block": { "type": "literal_float", "fields": { "NUM": "1" } } }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                ]
            }
        };
    }

    // 3D 모델인 경우 처리
    if (type === OBJECT_TYPE_3D_MODEL) {
        return {
            "blocks": {
                "languageVersion": 0,
                "blocks": [
                    {
                        "type": "global_variable", "x": 10, "y": 10,
                        "fields": { "QUALIFIER": "Out", "DATA_TYPE": "Vec4", "NAME": "_k_out_color" }
                    },
                    {
                        "type": "main_function", "x": 10, "y": 90,
                        "fields": { "SHADER_TYPE": "Fragment" },
                        "inputs": {
                            "BODY": {
                                "block": {
                                    "type": "assignment",
                                    "inputs": {
                                        "TARGET": { "block": { "type": "variable_getter", "fields": { "VAR_NAME": "_k_out_color" } } },
                                        "VALUE": {
                                            "block": {
                                                "type": "vec4_constructor",
                                                "inputs": {
                                                    "X": { "block": { "type": "literal_float", "fields": { "NUM": "0.2" } } },
                                                    "Y": { "block": { "type": "literal_float", "fields": { "NUM": "0.6" } } },
                                                    "Z": { "block": { "type": "literal_float", "fields": { "NUM": "1.0" } } },
                                                    "W": { "block": { "type": "literal_float", "fields": { "NUM": "1" } } }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                ]
            }
        };
    }

    // 3. 기본값: 빈 메인 함수 (Fragment Shader 등)
    return {
        "blocks": { "languageVersion": 0, "blocks": [{ "type": "main_function", "x": 10, "y": 10, "fields": { "SHADER_TYPE": "Fragment" } }] }
    };
};

const getDefaultProject = () => ({
    projectName: "New Project",
    projectAuthor: "New User",
    enslVersion: ENSL_VERSION,
    activeObjectId: 'scene_0',
    objects: [{ id: 'scene_0', name: 'Scene', type: OBJECT_TYPE_FRAGMENT_SHADER, visible: true }],
    workspaces: { 'scene_0': getInitialWorkspace(OBJECT_TYPE_FRAGMENT_SHADER) }
});

const saveProject = () => {
    if (projectState.activeObjectId && ws) {
        projectState.workspaces[projectState.activeObjectId] = Blockly.serialization.workspaces.save(ws);
    }
    localStorage.setItem(projectStorageKey, JSON.stringify(projectState));
};

const loadProject = () => {
    //프로젝트 제목과 작성자
    let projectName = document.getElementById("projectNameInput");
    let projectAuthor = document.getElementById("projectAuthorInput");
    const savedProject = localStorage.getItem(projectStorageKey);
    try {
        projectState = savedProject ? JSON.parse(savedProject) : getDefaultProject();
        if (!projectState.objects || projectState.objects.length === 0) {
            projectState = getDefaultProject();
        }
    } catch (e) {
        console.error("Error loading project state:", e);
        projectState = getDefaultProject();
    }
    const activeWorkspaceData = projectState.workspaces[projectState.activeObjectId] || getInitialWorkspace();
    Blockly.serialization.workspaces.load(activeWorkspaceData, ws);
    renderObjectList();

    const makeEditable = (element, key, defaultText, onUpdate) => {
        element.innerHTML = '';
        const p = document.createElement("p");
        p.textContent = projectState[key] ?? defaultText;
        p.style.margin = '0';
        p.style.padding = '0';
        p.style.borderBottom = '1px solid transparent';

        p.addEventListener('dblclick', () => {
            const input = document.createElement('input');
            input.value = projectState[key] ?? defaultText;
            input.style.fontSize = 'inherit';
            input.style.fontFamily = 'inherit';
            input.style.width = '100%';
            input.style.background = 'transparent';
            input.style.color = 'inherit';
            input.style.border = 'none';
            input.style.borderBottom = '1px solid currentColor';
            input.style.outline = 'none';
            input.style.margin = '0';
            input.style.padding = '0';

            const finish = () => {
                const val = input.value.trim();
                if (val) {
                    projectState[key] = val;
                    saveProject();
                    if (onUpdate) onUpdate(val);
                }
                makeEditable(element, key, defaultText, onUpdate);
            };

            input.addEventListener('blur', finish);
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') input.blur();
            });

            element.innerHTML = '';
            element.appendChild(input);
            input.focus();
        });
        element.appendChild(p);
    };

    makeEditable(projectName, 'projectName', "New Project", (name) => {
        document.querySelector("title").textContent = `ENSL - ${name}`;
    });
    makeEditable(projectAuthor, 'projectAuthor', "FeChan");

    let browserTitle = document.querySelector("title");
    browserTitle.textContent = `ENSL - ${projectState.projectName ?? "New Project"}`;
};

// =========================================================
// 4. 오브젝트 UI 관리 로직 (드래그앤드롭, 컨텍스트 메뉴 추가)
// =========================================================
const objectListEl = document.querySelector('#objectManager .object-list');
const addObjectBtn = document.querySelector('#objectManager .popup-btn');
let draggedItem = null;

async function showInputPopup(title, defaultValue = '') {
    const content = document.createElement('div');
    const input = document.createElement('input');
    input.type = 'text';
    input.value = defaultValue;
    input.style.cssText = 'width: 100%; margin-top:1em; font-size: 17px;';
    content.appendChild(input);

    const dialog = new PopupMsg(title, content, {
        buttons: [
            { text: '취소', value: 'cancel' },
            { text: '확인', value: 'ok', isPrimary: true }
        ],
        closeOnOverlayClick: false,
    });

    // 입력 필드에 자동으로 포커스
    setTimeout(() => input.focus(), 100);

    const result = await dialog.show();

    if (result === 'ok') {
        return input.value.trim();
    }
    return null;
}
async function spaMenuView(menuTitle, arg2, arg3 = []) { // async 함수로 유지
    let subTitle = "선택하세요";
    let menus = [];

    if (Array.isArray(arg2)) {
        menus = arg2;
    } else {
        if (arg2 && arg2.subTitle) subTitle = arg2.subTitle;
        menus = arg3;
    }

    const content = document.createElement('div');

    // 이전에 btnHbox를 만들고 버튼을 추가하는 로직은 PopupMsg의 buttons 옵션으로 대체됩니다.
    // 따라서 btnHbox와 관련된 코드를 제거합니다.

    const titleEl = document.createElement('h3');
    titleEl.style = "text-align:center;";
    titleEl.textContent = subTitle;
    content.appendChild(titleEl); // content에 제목만 추가합니다.

    // PopupMsg에 전달할 버튼 옵션을 구성
    // 각 메뉴 항목을 PopupMsg의 버튼으로 변환합니다.
    const popupButtons = menus.map(menu => ({
        text: menu.text,
        value: menu.value,
        isPrimary: menu.isPrimary || false,
        onClick: menu.onClick // PopupMsg가 onClick을 처리하는 경우
    }));

    const dialog = new PopupMsg(menuTitle, content, {
        buttons: popupButtons, // PopupMsg의 buttons 옵션 사용
        closeOnOverlayClick: false,
    });

    const result = await dialog.show(); // PopupMsg의 Promise 결과를 await 합니다.
    return result; // 결과값을 반환합니다.
}

function enableInlineEdit(li, span, obj) {
    const input = document.createElement('input');
    input.type = 'text';
    input.value = obj.name;
    input.style.flexGrow = '1';
    input.style.minWidth = '0';
    input.style.fontSize = 'inherit';
    input.style.fontFamily = 'inherit';

    li.draggable = false; // 편집 중 드래그 방지

    const finish = () => {
        const newName = input.value.trim();
        if (newName && newName !== obj.name) {
            obj.name = newName;
            saveProject();
        }
        renderObjectList(); // UI 갱신 (span 복구)
    };

    input.addEventListener('blur', finish);
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') input.blur();
    });

    li.replaceChild(input, span);
    input.focus();
}

const renderObjectList = () => {
    if (!objectListEl) return;
    objectListEl.innerHTML = ''; // 목록 초기화
    projectState.objects.forEach(obj => {
        const li = document.createElement('li');
        li.dataset.id = obj.id;
        li.draggable = true;
        li.classList.toggle('hidden-object', !obj.visible); // Add class for hidden objects

        const img = document.createElement('img');
        img.className = 'object-list';
        img.style = "width:40px;height:40px;padding-right:20px;";
        li.appendChild(img);

        const span = document.createElement('span');
        span.textContent = obj.name;

        // 이름 더블클릭 시 인라인 편집 모드 진입
        span.addEventListener('dblclick', (e) => {
            e.stopPropagation();
            enableInlineEdit(li, span, obj);
        });
        li.appendChild(span);

        const objectActions = document.createElement('div');
        objectActions.className = 'object-actions';

        const changeImageBtn = document.createElement('img');
        changeImageBtn.src = 'images/file_open.svg';
        changeImageBtn.title = '이미지 변경';
        changeImageBtn.className = 'action-icon change-sprite-image-btn'; // 공통 클래스 사용
        changeImageBtn.style.display = 'none'; // 기본적으로 숨김

        objectActions.appendChild(changeImageBtn);


        const visibilityBtn = document.createElement('img');
        visibilityBtn.dataset.id = obj.id;
        visibilityBtn.src = obj.visible ? 'images/visible_on.svg' : 'images/visible_off.svg';
        visibilityBtn.className = 'toggle-visibility-img action-icon'; // 클래스 추가
        objectActions.appendChild(visibilityBtn);

        const menuIcon = document.createElement('div');
        menuIcon.className = 'more-icon';
        menuIcon.innerHTML = moreVertIconSvg;
        objectActions.appendChild(menuIcon);

        li.appendChild(objectActions);

        if (obj.type === OBJECT_TYPE_2D_SPRITE) {
            changeImageBtn.style.display = 'inline'; // 버튼 보이기
            changeImageBtn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const selectedImageId = await openFileManager({ returnMode: true });
                if (selectedImageId && selectedImageId !== 'close') {
                    try {
                        const newImageDataUrl = await loadImageFromIndexedDB(selectedImageId);
                        if (newImageDataUrl) {
                            await saveImageToIndexedDB(obj.id, newImageDataUrl);
                            if (nijiApp) nijiApp.loadImageTexture(obj.id, newImageDataUrl);
                            img.src = newImageDataUrl; // 썸네일 즉시 업데이트
                        }
                    } catch (error) {
                        console.error('Error changing sprite image:', error);
                        new PopupMsg("오류", "이미지 변경 중 오류가 발생했습니다.").show();
                    }
                }
            });
        }

        loadImageFromIndexedDB(obj.id).then((dataUrl) => {
            if (dataUrl) {
                img.src = dataUrl;
            } else {
                //플레이스홀더
                img.src = "images/gradient.svg";
                img.style.filter = "invert(1)"
            }
        });

        if (obj.id === projectState.activeObjectId) {
            li.classList.add('active');
        }
        objectListEl.appendChild(li);
    });
};

const switchObject = (objectId) => {
    if (!objectId || objectId === projectState.activeObjectId) return;
    saveProject();
    projectState.activeObjectId = objectId;
    
    // 이벤트를 완전히 끄면 변수 맵 업데이트 등이 누락될 수 있으므로 Undo 기록만 중지
    const originalRecordUndo = Blockly.Events.recordUndo;
    Blockly.Events.recordUndo = false;
    try {
        ws.clear();
        const obj = projectState.objects.find(o => o.id === objectId);
        const newWorkspaceData = projectState.workspaces[objectId] || getInitialWorkspace(obj ? obj.type : undefined, undefined, objectId);
        Blockly.serialization.workspaces.load(newWorkspaceData, ws);
    } catch (e) {
        console.error(e);
    } finally {
        Blockly.Events.recordUndo = originalRecordUndo;
        ws.clearUndo(); // 로드 과정의 이벤트를 Undo 스택에서 제거
    }

    try {
        const code = enslGenerator.workspaceToCode(ws);
        const result = generate_shader_from_json(code);
        if (result.success) {
            CONVERTED_CODE = result.glsl_code;
        } else {
            CONVERTED_CODE = `//오류발생! 코드를 생성할수 없습니다.\n/*\n${result.error || "알 수 없는 오류"}\n*/`;
        }
    } catch (e) {
        console.error(e);
        CONVERTED_CODE = `//오류발생! \n/*\n${e.message}\n*/`;
    }

    renderObjectList();
    saveProject();
};

async function showObjectTypeSelectionPopup() {
    const result = await spaMenuView("오브젝트생성", { subTitle: "생성할 오브젝트의 유형을 선택하세요." }, [
        { text: '프레임버퍼 (Framebuffer)', value: OBJECT_TYPE_FRAMEBUFFER },
        { text: '3D 모델 (3D Model)', value: OBJECT_TYPE_3D_MODEL },
        { text: '2D 스프라이트 (2D Sprite)', value: OBJECT_TYPE_2D_SPRITE },
        { text: '취소', value: 'cancel' }
    ]);

    if (result !== 'cancel' && result !== null) {
        return result;
    }
    return null;
}
async function restoreTexture() {
    for (const obj of projectState.objects) {
        if (obj.type === OBJECT_TYPE_2D_SPRITE) {
            try {
                const dataUrl = await loadImageFromIndexedDB(obj.id);
                if (dataUrl) {
                    nijiApp.loadImageTexture(obj.id, dataUrl);
                }
            } catch (error) {
                console.error("이미지 로드 오류:", error);
            }
        }
    }
}
const addObject = async () => {
    const objectType = await showObjectTypeSelectionPopup();
    if (!objectType) return; // User cancelled type selection

    let creationType = 'empty';
    if (objectType === OBJECT_TYPE_2D_SPRITE) {
        creationType = await spaMenuView("2D스프라이트 생성", { subTitle: "스프라이트 생성 방식 선택" }, [
            { text: "하얀색 100x100 사각형 생성", value: "white_square" },
            { text: "텍스트 생성", value: "text_sprite" },
            { text: "사용자 이미지 불러오기", value: "user_image" },
            { text: "파일 매니저에서 불러오기", value: "load_from_file_manager" },
            { text: "취소", value: "cancel" } // 메뉴에 취소 버튼 추가
        ]);
        if (!creationType || creationType === "cancel") return; // 사용자가 메뉴에서 취소했을 경우
    } else if (objectType === OBJECT_TYPE_3D_MODEL) {
        creationType = await spaMenuView("3D 모델 생성", { subTitle: "모델 형태 선택" }, [
            { text: "큐브 (Cube)", value: "cube" },
            { text: "구 (Sphere)", value: "sphere" },
            { text: "평면 (Plane)", value: "plane" },
            { text: "도넛 (Torus)", value: "torus" },
            { text: "취소", value: "cancel" }
        ]);
        if (!creationType || creationType === "cancel") return;
    }

    const name = await showInputPopup("새 오브젝트 이름", `Object${projectState.objects.length + 1}`);
    if (!name) return; // 사용자가 이름 입력에서 취소했을 경우

    const newId = `obj_${new Date().getTime()}`;
    const workspaceData = getInitialWorkspace(objectType, creationType, newId);

    let samplerBlockId = null;
    try {
        const mainBlock = workspaceData.blocks.blocks.find(block => block.type === 'main_function');
        const samplerblock = mainBlock.inputs.BODY.block.inputs.TEXTURE_SAMPLER.block;
        samplerBlockId = samplerblock.id;
    } catch (error) {
        // console.warn("블록ID 를 찾을 수 없습니다.", error);
    }
    projectState.objects.push({
        id: newId,
        name: name,
        type: objectType,
        visible: true,
        samplerBlockId: samplerBlockId, // 오브젝트 정보에 블록 ID를 함께 저장
        modelType: creationType // 3D 모델의 형태 (cube, sphere 등) 저장
    });

    projectState.workspaces[newId] = workspaceData;

    switchObject(newId);
    runCode();
    // creationType에 따른 추가 로직
    if (objectType === OBJECT_TYPE_2D_SPRITE) {
        if (creationType === "white_square") {
            nijiApp.createWhiteSquareSprite(newId); // Added this line
        } else if (creationType === "text_sprite") {
            const text = await showInputPopup("텍스트 입력", "Hello World");
            if (text) {
                const dataUrl = nijiApp.createTextSprite(newId, text);
                if (dataUrl) {
                    await saveImageToIndexedDB(newId, dataUrl);
                }
            }
        } else if (creationType === "user_image") {
            // 사용자 이미지 불러오기 로직
            const files = await openImageFileDialog();
            if (files && files.length > 0) {
                const imageDataUrl = files[0];
                // 이미지를 IndexedDB에 저장 (오브젝트 ID와 연결)
                await saveImageToIndexedDB(newId, imageDataUrl);
                // NijiIro 앱에 이미지 텍스처 로드
                nijiApp.loadImageTexture(newId, imageDataUrl);

                // 이미지 로드용 기본 셰이더를 워크스페이스에 설정 (나중에 사용자 정의 블록으로 대체 가능)
                projectState.workspaces[newId] = getInitialWorkspace(objectType); // 기본 워크스페이스 로드
            } else {
                // 이미지 선택이 취소된 경우, 추가된 오브젝트를 제거 (선택 사항)
                projectState.objects = projectState.objects.filter(obj => obj.id !== newId);
                delete projectState.workspaces[newId];
                renderObjectList();
                saveProject();
                return;
            }
        } else if (creationType === "load_from_file_manager") {
            const selectedImageId = await openFileManager({ returnMode: true });
            if (selectedImageId && selectedImageId !== 'close') {
                try {
                    const imageDataUrl = await loadImageFromIndexedDB(selectedImageId);
                    if (imageDataUrl) {
                        await saveImageToIndexedDB(newId, imageDataUrl);
                        nijiApp.loadImageTexture(newId, imageDataUrl);
                    }
                } catch (error) {
                    console.error('Error loading image from file manager:', error);
                }
            } else {
                projectState.objects = projectState.objects.filter(obj => obj.id !== newId);
                delete projectState.workspaces[newId];
                renderObjectList();
                saveProject();
                return;
            }
        }
    } else if (objectType === OBJECT_TYPE_3D_MODEL) {
        if (nijiApp && nijiApp.create3DObject) {
            nijiApp.create3DObject(newId, creationType);
        }
    }
};

const renameObject = async (objectId) => {
    const obj = projectState.objects.find(o => o.id === objectId);
    if (!obj) return;
    const newName = await showInputPopup("오브젝트 이름 변경", obj.name);
    if (newName && newName !== obj.name) {
        obj.name = newName;
        renderObjectList();
        saveProject();
    }
};

const duplicateObject = async (objectId) => {
    const originalObj = projectState.objects.find(o => o.id === objectId);
    if (!originalObj) return;

    const newId = `obj_${new Date().getTime()}`;
    const newName = `${originalObj.name} 복사본`;

    // 1. 워크스페이스 깊은 복사
    const newWorkspace = JSON.parse(JSON.stringify(projectState.workspaces[objectId]));

    // 2. 2D 스프라이트인 경우 이미지도 복제 (비동기)
    if (originalObj.type === OBJECT_TYPE_2D_SPRITE) {
        try {
            const imageDataUrl = await loadImageFromIndexedDB(originalObj.id);
            if (imageDataUrl) {
                await saveImageToIndexedDB(newId, imageDataUrl);
            }
        } catch (error) {
            console.error('스프라이트 이미지 복제 중 오류 발생:', error);
        }
    }

    // 3. 새 오브젝트 생성 및 프로젝트 상태 업데이트
    const newObj = { ...originalObj, id: newId, name: newName };
    projectState.objects.push(newObj);
    projectState.workspaces[newId] = newWorkspace;

    // 4. UI 및 캔버스 업데이트
    switchObject(newId); // 새 오브젝트로 전환 (내부적으로 save, render list)
    runCode(); // 모든 오브젝트의 코드를 다시 실행/로드
};

const deleteObject = (objectId) => {
    if (projectState.objects.length <= 1) {
        new PopupMsg("오류", "최소 한개 이상의 오브젝트가 있어야 합니다.");
        return;
    }
    const obj = projectState.objects.find(o => o.id === objectId);
    const confirmpopup = new PopupMsg("오브젝트 삭제", `'${obj.name}' 오브젝트를 삭제하시겠습니까?`, {
        buttons: [
            { text: '취소', value: 'cancel' },
            { text: '확인', value: 'ok', isPrimary: true }
        ]
    });
    confirmpopup.show().then((result) => {
        if (result === 'ok') {
            projectState.objects = projectState.objects.filter(o => o.id !== objectId);
            delete projectState.workspaces[objectId];

            if (projectState.activeObjectId === objectId) {
                // 삭제 후 첫번째 오브젝트를 활성화
                projectState.activeObjectId = projectState.objects[0].id;
                const newWorkspaceData = projectState.workspaces[projectState.activeObjectId] || getInitialWorkspace();
                ws.clear();
                Blockly.serialization.workspaces.load(newWorkspaceData, ws);
            }
            renderObjectList();
            saveProject();
            runCode();
        }
    });
};


// --- 이벤트 리스너 ---
if (objectListEl) {
    objectListEl.addEventListener('click', (e) => {
        const target = e.target;
        const li = target.closest('li');
        if (!li) return;

        // 가시성 토글 이미지 버튼 클릭 처리
        if (target.tagName === 'IMG' && target.dataset.id) { // img 태그이고 data-id가 있는 경우
            const objectId = target.dataset.id;
            const obj = projectState.objects.find(o => o.id === objectId);
            if (obj) {
                obj.visible = !obj.visible; // visible 속성 토글
                // 이미지 소스 변경
                target.src = obj.visible ? 'images/visible_on.svg' : 'images/visible_off.svg';

                nijiApp.setObjectVisibility(objectId, obj.visible); // Nijiiro 앱에 가시성 변경 알림
                saveProject(); // 변경 사항 저장
                renderObjectList(); // UI 업데이트
            }
            return; // 버튼 클릭 이벤트 처리 후 종료
        }

        // '더보기' 아이콘 클릭 시 메뉴 표시
        if (target.closest('.more-icon')) {
            e.stopPropagation(); // 오브젝트 전환 방지
            showContextMenu(e.clientX, e.clientY, li.dataset.id);
        } else {
            switchObject(li.dataset.id);
        }
    });

    // 드래그 앤 드롭 이벤트
    objectListEl.addEventListener('dragstart', (e) => {
        draggedItem = e.target;
        // 드래그 효과를 위해 클래스 추가
        setTimeout(() => e.target.classList.add('dragging'), 0);
    });

    objectListEl.addEventListener('dragend', (e) => {
        e.target.classList.remove('dragging');
    });

    objectListEl.addEventListener('dragover', (e) => {
        e.preventDefault();
        const afterElement = getDragAfterElement(objectListEl, e.clientY);
        const currentlyDragged = document.querySelector('.dragging');
        if (afterElement == null) {
            objectListEl.appendChild(currentlyDragged);
        } else {
            objectListEl.insertBefore(currentlyDragged, afterElement);
        }
    });

    objectListEl.addEventListener('drop', (e) => {
        e.preventDefault();
        const newOrderIds = [...objectListEl.querySelectorAll('li')].map(li => li.dataset.id);
        projectState.objects.sort((a, b) => newOrderIds.indexOf(a.id) - newOrderIds.indexOf(b.id));
        saveProject();

        // 렌더링 순서 동기화 (UI 순서대로 z-index 조정)
        if (nijiApp) {
            nijiApp.setObjectOrder(newOrderIds);
        }

        // 드롭 후에는 순서가 반영된 UI를 다시 그리도록 renderObjectList 호출
        renderObjectList();
    });
}
function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll('li:not(.dragging)')];
    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}

if (addObjectBtn) {
    addObjectBtn.addEventListener('click', addObject);
}

// --- 컨텍스트 메뉴 ---
const contextMenu = document.createElement('div');
contextMenu.id = 'object-context-menu';

// 컨텍스트 메뉴의 클릭 이벤트 리스너를 한 번만 등록
contextMenu.addEventListener('click', async (e) => {
    const objectId = contextMenu.dataset.objectId; // data 속성에서 objectId 가져오기
    if (!objectId) return;

    const action = e.target.dataset.action;

    if (action === 'rename') renameObject(objectId);
    else if (action === 'duplicate') await duplicateObject(objectId);
    else if (action === 'delete') deleteObject(objectId);

    closeContextMenu();
});

function closeContextMenu() {
    if (contextMenu.parentNode) {
        contextMenu.parentNode.removeChild(contextMenu);
    }
    // 메뉴가 닫힐 때, 외부 클릭 감지 리스너를 반드시 제거
    document.removeEventListener('click', closeContextMenuOnClickOutside);
}

// 메뉴 바깥을 클릭했는지 확인하는 명명된 함수
function closeContextMenuOnClickOutside(event) {
    // 클릭된 요소가 메뉴의 일부가 아닐 때만 메뉴를 닫음
    if (!contextMenu.contains(event.target)) {
        closeContextMenu();
    }
}

function showContextMenu(x, y, objectId) {
    contextMenu.innerHTML = `
        <div class="context-menu-item" data-action="rename">이름 변경</div>
        <div class="context-menu-item" data-action="duplicate">복제</div>
        <div class="context-menu-item" data-action="delete">삭제</div>
    `;
    contextMenu.dataset.objectId = objectId; // 핸들러가 참조할 수 있도록 objectId 저장

    contextMenu.style.left = `${x}px`;
    contextMenu.style.top = `${y}px`;
    document.body.appendChild(contextMenu);

    // 외부 클릭 감지 리스너 추가
    setTimeout(() => document.addEventListener('click', closeContextMenuOnClickOutside), 0);
}


// =========================================================
// 5. 기존 UI 및 이벤트 리스너 (일부)
// =========================================================
const AboutPopupTemplate = `
    <div class="ensl-about-window">
      <div class="ensl-about-vbox">
        <div class="ensl-about-flex-right">
          <img src="images/close.svg" alt="close" id="closeBtn" title="닫기">
        </div>
        <div class="ensl-about-hbox" style="flex: 1; min-height: 0;">
          <img src="images/fechan_painter.png" alt="fechan_painter" title="둣교쨩 화가" style="width: 300px; object-fit: contain;">
          <div class="ensl-about-vbox" style="padding-left: 1em; overflow-y: auto;">
            <h1>ENSL</h1>
            <h2>Entry Shader Language</h2>
            <p id="renderVersion">1.0.0</p>
          </div>
        </div>
      </div>
    </div>
`;
const SharePopupTemplate = `
    <div style="padding: 1em;">
        <div class="sp-select-method-title">
            <span>공유방식:</span>
            <select id="shareMethodSelect">
            </select>
            <button id="shareCopyBtn" class="popup-btn popup-btn-secondary" style="margin-left: 5px; padding: 5px 10px; font-size: 12px;">복사</button>
        </div>
        <div class="sp-select-content">
            <pre id="shareLinkCode">
            </pre>
        </div>
    </div
`;
const viewCode = document.getElementById("view_code");
const refreshBtn = document.getElementById("refreshBtn");
const themeToggleBtn = document.getElementById('themeToggleBtn');
const storageBtn = document.getElementById('storageBtn');
const bigPictureBtn = document.getElementById('bigPictureBtn');
const settingsBtn = document.getElementById('settingsBtn');
const saveProjectBtn = document.getElementById('saveProjectBtn');
const loadProjectBtn = document.getElementById('loadProjectBtn');
const newProjectBtn = document.getElementById('newProjectBtn');
const infoBtn = document.getElementById('infoBtn');
const shareBtn = document.getElementById('shareBtn');
if (saveProjectBtn) {
    saveProjectBtn.addEventListener('click', async () => {
        showLoadingFechan("프로젝트를 저장하고 있어요...");
        saveProject(); // 블록스페이스의 현재 상태를 projectState에 저장
        await KabanSave(projectState, `${projectState.projectName || 'project'}.kaban`);
        hideLoadingFechan();
    });
}

if (loadProjectBtn) {
    loadProjectBtn.addEventListener('click', async () => {
        const loadedData = await KabanLoad();
        if (loadedData) {
            // 불러온 데이터로 localStorage 덮어쓰기
            localStorage.setItem(projectStorageKey, JSON.stringify(loadedData));

            // 기존 loadProject 함수를 사용하여 워크스페이스와 UI를 다시 로드
            loadProject();

            // 렌더러와 상태를 새로 고침
            if (nijiApp && typeof nijiApp.destroy === 'function') nijiApp.destroy();
            nijiApp = new Nijiiro("#NijiIroCanvas");
            setupNijiAppCallbacks(nijiApp);
            runCode();
            await restoreTexture();
            updateUndoRedoButtons();
        }
    });
}
if (shareBtn) {
    shareBtn.addEventListener('click', async () => {
        showLoadingFechan("잠시만 기다려 주세요, 공유링크 를 만들고 있어요.");
        let makeFile = await KabanGenerateB64(projectState);
        if (!makeFile) {
            hideLoadingFechan();
            return;
        }
        hideLoadingFechan();

        const content = document.createElement('div');
        content.innerHTML = SharePopupTemplate;

        const select = content.querySelector('#shareMethodSelect');
        const pre = content.querySelector('#shareLinkCode');
        const copyBtn = content.querySelector('#shareCopyBtn');
        const options = [
            { text: 'URL 링크', value: 'url' },
            { text: 'Discord 마크다운', value: 'discord' }
        ];
        options.forEach(opt => {
            const option = document.createElement('option');
            option.value = opt.value;
            option.textContent = opt.text;
            select.appendChild(option);
        });

        const baseUrl = window.location.origin + window.location.pathname;
        const shareUrl = `${baseUrl}#payload=${encodeURIComponent(makeFile)}`;
        const updateView = () => {
            if (select.value === 'url') pre.textContent = shareUrl;
            else pre.textContent = `[${projectState.projectName}](${shareUrl})`;
        };
        select.addEventListener('change', updateView);
        updateView();

        copyBtn.addEventListener('click', () => {
            navigator.clipboard.writeText(pre.textContent).then(() => {
                const originalText = copyBtn.textContent;
                copyBtn.textContent = "완료!";
                setTimeout(() => {
                    copyBtn.textContent = originalText;
                }, 1000);
            });
        });

        new PopupMsg("공유하기", content, {
            showCloseButton: true,
            buttons: []
        }).show();
    });
}
if (newProjectBtn) {
    newProjectBtn.addEventListener('click', () => {
        new PopupMsg("새 프로젝트", "이전 프로젝트 내용을 지우고 새로 시작합니다, 진행하겠습니까?", {
            buttons: [
                { text: '취소', value: 'cancel', isPrimary: true },
                { text: '확인', value: 'ok' }
            ]
        }).show().then(async (result) => {
            if (result === 'ok') {
                showLoadingFechan("프로젝트를 초기화하고 있어요...");
                await getAllimageFromIndexedDB().then(async (d) => {
                    if (Array.isArray(d)) {
                        for (const item of d) {
                            if (item && item.id) {
                                await deleteImageFromIndexedDB(item.id);
                            }
                        }
                    }
                });
                localStorage.removeItem(projectStorageKey);
                window.location.reload();
            }
        });
    });
}
if (viewCode) {
    viewCode.addEventListener('click', () => {
        let preview = document.createElement("pre");
        let codeview = document.createElement("code");
        codeview.textContent = CONVERTED_CODE;
        codeview.classList.add("language-glsl");
        hljs.highlightElement(codeview);
        preview.appendChild(codeview);
        preview.style.margin = "0";
        preview.style.maxHeight = "60vh";
        preview.style.overflow = "auto";
        new PopupMsg("코드보기", preview, { showCloseButton: true }).show();
    });
}

const applyTheme = (themeName, workspace) => {
    const isDark = themeName === 'dark';
    document.body.classList.toggle('dark-mode', isDark);
    if (workspace) workspace.setTheme(isDark ? entryDarkTheme : entryTheme);
    localStorage.setItem('theme', themeName);
};
if (blocklyDiv) {
    let btnZoomInImg = document.createElement("img"); btnZoomInImg.src = "images/btn_zoom_in.svg";
    let btnZoomOutImg = document.createElement("img"); btnZoomOutImg.src = "images/btn_zoom_out.svg";
    let btnZoomRestImg = document.createElement("img"); btnZoomRestImg.src = "images/btn_zoom_reset.svg";
    const control_pane = document.createElement("div"); control_pane.id = "control_pane";
    control_pane.appendChild(btnZoomOutImg); control_pane.appendChild(btnZoomRestImg); control_pane.appendChild(btnZoomInImg);
    blocklyDiv.appendChild(control_pane);
    btnZoomInImg.addEventListener('click', () => ws.zoomCenter(1.2));
    btnZoomOutImg.addEventListener('click', () => ws.zoomCenter(-0.8));
    btnZoomRestImg.addEventListener('click', () => ws.setScale(ws.options.zoomOptions.startScale));
}
if (storageBtn) {
    storageBtn.addEventListener('click', () => {
        openFileManager().then((file) => {
            if (file) {
                //여기선 파일매니저 띄우기만함.
            }
        });
    });
}
if (bigPictureBtn) {
    // 니지이로 캔버스 크게보기
    bigPictureBtn.addEventListener('click', async () => {
        const canvas = document.querySelector('#NijiIroCanvas');
        if (!canvas) {
            console.error('크게 보기를 위한 #NijiIroCanvas 요소를 찾을 수 없습니다.');
            return;
        }

        // 1. 캔버스의 원래 상태 저장
        const originalParent = canvas.parentNode;
        const originalNextSibling = canvas.nextSibling;
        const originalStyle = canvas.style.cssText;
        const originalWidth = canvas.width;
        const originalHeight = canvas.height;

        // 2. 팝업 컨테이너 생성 (스크롤 방지 및 크기 강제)
        const popupContent = document.createElement('div');
        popupContent.style.cssText = `
            width: 85vw;
            height: 75vh;
            background-color: #282828;
            display: flex;
            justify-content: center;
            align-items: center;
            overflow: hidden; /* 내부 스크롤바 생성 방지 */
            position: relative; /* 자식 요소 위치 기준 */
        `;

        // 3. 캔버스 스타일 설정 (부모 크기에 꽉 차게)
        canvas.style.cssText = `
            width: 100%; 
            height: 100%; 
            object-fit: contain; 
            display: block;
        `;

        popupContent.appendChild(canvas);

        // 4. 해상도 동기화 함수 (최적화 적용)
        let resizeRequestId = null;
        const updateCanvasSize = () => {
            // 이미 예약된 리사이즈 요청이 있다면 취소 (불필요한 연산 방지)
            if (resizeRequestId) cancelAnimationFrame(resizeRequestId);

            resizeRequestId = requestAnimationFrame(() => {
                const rect = popupContent.getBoundingClientRect();

                // 팝업이 닫혔거나 크기가 0이면 중단
                if (rect.width === 0 || rect.height === 0) return;

                // 캔버스 내부 해상도를 현재 표시된 픽셀 크기에 맞춤
                const newWidth = Math.floor(rect.width);
                const newHeight = Math.floor(rect.height);

                // 크기가 실제로 변경되었을 때만 엔진 리사이즈 호출
                if (canvas.width !== newWidth || canvas.height !== newHeight) {
                    canvas.width = newWidth;
                    canvas.height = newHeight;

                    if (nijiApp) {
                        nijiApp.resize(); // 엔진의 Viewport 및 투영 행렬 업데이트
                    }
                }
            });
        };

        const dialog = new PopupMsg("크게 보기", popupContent, {
            showCloseButton: true,
            buttons: []
        });

        // 5. 브라우저 리사이즈 이벤트 연결
        window.addEventListener('resize', updateCanvasSize);

        // 팝업 렌더링 직후 스타일 강제 적용 (스크롤바 제거용)
        setTimeout(() => {
            if (popupContent.parentElement) {
                popupContent.parentElement.style.overflow = "hidden";
                popupContent.parentElement.style.padding = "0";
                updateCanvasSize(); // 초기 크기 동기화
            }
        }, 50);

        // 6. 엔진 재시작 및 렌더링
        setTimeout(async () => {
            updateCanvasSize();

            if (nijiApp && typeof nijiApp.destroy === 'function') {
                nijiApp.destroy();
            }
            nijiApp = new Nijiiro("#NijiIroCanvas");
            setupNijiAppCallbacks(nijiApp);

            // 오브젝트 상태(위치, 크기) 복구
            projectState.objects.forEach(obj => {
                if (obj.x !== undefined && obj.y !== undefined) {
                    nijiApp.setObjectTransform(obj.id, obj.x, obj.y);
                }
                if (obj.scaleX !== undefined && obj.scaleY !== undefined) {
                    nijiApp.setObjectScale(obj.id, obj.scaleX, obj.scaleY, obj.scaleZ);
                }
                if (obj.rotationX !== undefined) {
                    nijiApp.setObjectRotation(obj.id, obj.rotationX, obj.rotationY, obj.rotationZ);
                }
            });

            runCode();
            await restoreTexture();
        }, 0);

        // 팝업 표시 (여기서 실행이 멈춤)
        await dialog.show();

        // --- 팝업이 닫힌 후 정리 작업 ---

        // 7. 리사이즈 이벤트 제거 (중요: 메모리 누수 방지)
        window.removeEventListener('resize', updateCanvasSize);
        if (resizeRequestId) cancelAnimationFrame(resizeRequestId);

        // 캔버스 원래대로 복구
        canvas.style.cssText = originalStyle;
        canvas.width = originalWidth;
        canvas.height = originalHeight;

        if (originalNextSibling) {
            originalParent.insertBefore(canvas, originalNextSibling);
        } else {
            originalParent.appendChild(canvas);
        }

        // 원래 위치에서 엔진 재시작
        setTimeout(async () => {
            if (nijiApp && typeof nijiApp.destroy === 'function') {
                nijiApp.destroy();
            }
            nijiApp = new Nijiiro("#NijiIroCanvas");
            setupNijiAppCallbacks(nijiApp);
            nijiApp.resize(); // 원래 크기에 맞게 뷰포트 재설정
            runCode();
            await restoreTexture();
        }, 0);
    });
}
if (settingsBtn) {
    //환경설정
    let settingsView = document.createElement("div");
    settingsView.id = "settingsView";
    settingsView.className = "setting-view";
    settingsBtn.addEventListener('click', () => {
        settingsView.innerHTML = ""; // 기존 내용 초기화
        //기본정밀도 설정
        let PrecisionTitle = document.createElement("h1");
        PrecisionTitle.textContent = "기본 정밀도 설정";
        settingsView.appendChild(PrecisionTitle);
        let precisionList = document.createElement("ul");
        precisionList.id = "precisionList";
        settingsView.appendChild(precisionList);
        let precisionItems = [
            { title: "실수 (Float)", type: "Float" },
            { title: "정수 (Int)", type: "Int" },
            { title: "2D 텍스처 (Sampler2D)", type: "Sampler2D" },
            { title: "큐브맵 (SamplerCube)", type: "SamplerCube" }
        ];
        const precisionLevels = ["Low", "Medium", "High"];

        precisionItems.forEach(item => {
            let Label = document.createElement("span");
            Label.textContent = item.title;

            let Select = document.createElement("select");
            precisionLevels.forEach((level, index) => {
                let option = document.createElement("option");
                option.value = index;
                option.textContent = level;
                Select.appendChild(option);
            });
            // 현재 설정값 적용
            const currentSetting = standardPrecision.find(p => p[0] === item.type);
            if (currentSetting) {
                const levelIndex = precisionLevels.indexOf(currentSetting[1]);
                if (levelIndex >= 0) Select.value = levelIndex;
            }

            Select.addEventListener('change', (e) => {
                setDefaultPrecision(item.type, parseInt(e.target.value));
                localStorage.setItem('standardPrecision', JSON.stringify(standardPrecision));
                runCode();
            });

            let precisionItem = document.createElement("li");
            precisionItem.className = "setting-view";
            precisionItem.style.display = "flex";
            precisionItem.style.justifyContent = "space-between";
            precisionItem.style.alignItems = "center";
            precisionItem.style.padding = "5px";

            precisionItem.appendChild(Label);
            precisionItem.appendChild(Select);
            precisionList.appendChild(precisionItem);
        });
        new PopupMsg("환경설정", settingsView, { showCloseButton: true }).show();
    });
}
if (infoBtn) {
    infoBtn.addEventListener('click', () => {
        const overlay = document.getElementById('overlay');
        if (overlay) {
            overlay.innerHTML = AboutPopupTemplate;
            overlay.classList.remove('hide');
            let versionEl = document.getElementById('renderVersion');

            let totalLsSize = 0;
            for (let key in localStorage) {
                if (localStorage.hasOwnProperty(key)) {
                    totalLsSize += (localStorage[key].length + key.length) * 2;
                }
            }
            const lsSize = formatBytes(totalLsSize);

            const updateInfo = (dbSize) => {
                if (versionEl) versionEl.innerHTML = `
            <span>버전: ${ENSL_VERSION}</span>
            <br>
            <span>작성자:${ENSL_AUTHOR}</span>
            <br>
            <p><a href="https://codeberg.org/Naekkori/ensl_app" target="_blank">소스코드</a></p>
            <p>Powered by <a href="https://codeberg.org/Naekkori/Codekagami" target="_blank">CodeKagamiEngine</a></p>
            <span>IndexedDB 용량: ${dbSize}</span>
            <br>
            <span>LocalStorage 용량: ${lsSize}</span>
            `;
            };

            updateInfo("계산 중...");

            if (navigator.storage && navigator.storage.estimate) {
                navigator.storage.estimate().then((estimate) => {
                    updateInfo(formatBytes(estimate.usage));
                });
            } else {
                getAllimageFromIndexedDB().then((images) => {
                    let size = 0;
                    if (images) {
                        // 배열이나 객체 값들을 Blob으로 변환하여 크기 계산
                        const values = Array.isArray(images) ? images : Object.values(images);
                        size = new Blob([JSON.stringify(values)]).size;
                    }
                    updateInfo(formatBytes(size));
                });
            }

            const closeBtn = document.getElementById('closeBtn');
            if (closeBtn) {
                closeBtn.addEventListener('click', () => {
                    overlay.classList.add('hide');
                    overlay.innerHTML = '';
                });
            }
        }
    });
}
// =========================================================
// 5-1. 단축키
// =========================================================
// 세이브
window.addEventListener('keydown', async (e) => {
    if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        showLoadingFechan("프로젝트를 저장하고 있어요...");
        await KabanSave(projectState, `${projectState.projectName || 'project'}.kaban`);
        hideLoadingFechan();
    }
});
// 로드
window.addEventListener('keydown', async (e) => {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'o' || e.key === 'O')) {
        e.preventDefault();
        const loadedData = await KabanLoad();
        if (loadedData) {
            localStorage.setItem(projectStorageKey, JSON.stringify(loadedData));
            loadProject();
            runCode();
            await restoreTexture();
            updateUndoRedoButtons();
        }
    }
});
// =========================================================
// 6. 코드 생성 및 실행
// =========================================================
function setupNijiAppCallbacks(app) {
    app.onObjectMoved = (id, x, y) => {
        const obj = projectState.objects.find(o => o.id === id);
        if (obj) {
            obj.x = x;
            obj.y = y;
            saveProject();
        }
    };
    app.onObjectScaled = (id, scaleX, scaleY, scaleZ) => {
        const obj = projectState.objects.find(o => o.id === id);
        if (obj) {
            obj.scaleX = scaleX;
            obj.scaleY = scaleY;
            if (scaleZ !== undefined) obj.scaleZ = scaleZ;
            saveProject();
        }
    };
    app.onObjectRotated = (id, rotationX, rotationY, rotationZ) => {
        const obj = projectState.objects.find(o => o.id === id);
        if (obj) {
            obj.rotationX = rotationX;
            obj.rotationY = rotationY;
            obj.rotationZ = rotationZ;
            saveProject();
        }
    };
}
const runCode = () => {
    if (!wasmInitialized || !nijiApp) return;
    const errorPopup = document.querySelector('.popup_layer');
    if (errorPopup) errorPopup.remove();

    nijiApp.clearError();
    // projectState.objects의 모든 오브젝트에 대해 셰이더를 로드합니다.
    projectState.objects.forEach(obj => {
        const workspaceData = projectState.workspaces[obj.id];
        if (workspaceData) {
            const tempWorkspace = new Blockly.Workspace();
            Blockly.serialization.workspaces.load(workspaceData, tempWorkspace);
            const code = enslGenerator.workspaceToCode(tempWorkspace);
            tempWorkspace.dispose(); // 사용 후 임시 워크스페이스 해제

            try {
                const result = generate_shader_from_json(code);
                const glslCode = result.glsl_code;
                //메타데이터
                const metaData = result.metadata;
                //추후 조절할수 있는 슬라이더 추가예정.

                // nijiApp에 해당 오브젝트의 셰이더를 로드합니다.
                nijiApp.loadShader(glslCode, obj.type, obj.id, obj.modelType);
                // 오브젝트의 visible 상태를 Nijiiro 앱에 설정
                nijiApp.setObjectVisibility(obj.id, obj.visible); // Added this line
                // 저장된 위치가 있다면 복구
                if (obj.x !== undefined && obj.y !== undefined) {
                    nijiApp.setObjectTransform(obj.id, obj.x, obj.y);
                }
                if (obj.scaleX !== undefined && obj.scaleY !== undefined) {
                    nijiApp.setObjectScale(obj.id, obj.scaleX, obj.scaleY, obj.scaleZ);
                }
                if (obj.rotationX !== undefined) {
                    nijiApp.setObjectRotation(obj.id, obj.rotationX, obj.rotationY, obj.rotationZ);
                }
            } catch (error) {
                new PopupMsg("오류", error.message, {
                    buttons: [
                        { text: '확인', value: 'ok', isPrimary: true }
                    ]
                }).show();
                console.error(error);
            }
        }
    });

    // 유효하지 않은 오브젝트 정리 (삭제된 오브젝트 제거)
    const validIds = projectState.objects.map(o => o.id);
    nijiApp.cleanupUnusedObjects(validIds);

    // 렌더링 순서 동기화
    nijiApp.setObjectOrder(projectState.objects.map(o => o.id));

    // 텍스처 복구
    restoreTexture();

    // 현재 활성화된 오브젝트의 코드를 `CONVERTED_CODE` 전역 변수에 저장 (코드 보기 기능을 위해)
    const activeObject = projectState.objects.find(obj => obj.id === projectState.activeObjectId);
    if (activeObject) {
        const activeWorkspaceData = projectState.workspaces[activeObject.id];
        const tempWorkspace = new Blockly.Workspace();
        Blockly.serialization.workspaces.load(activeWorkspaceData, tempWorkspace);
        const code = enslGenerator.workspaceToCode(tempWorkspace);
        tempWorkspace.dispose();
        const result = generate_shader_from_json(code);
        CONVERTED_CODE = result.glsl_code;
    }

    if (refreshBtn) {
        setTimeout(() => refreshBtn.classList.remove('spinning'), 1000);
    }
};

// =========================================================
// 7. 초기화 순서 및 스타일 주입
// =========================================================

init().then(async () => {
    output_info();
    wasmInitialized = true;
    nijiApp = new Nijiiro("#NijiIroCanvas");

    setupNijiAppCallbacks(nijiApp);

    // URL 페이로드 또는 로컬 스토리지에서 프로젝트 로드
    const payloadData = await KabanInitPayload();
    if (payloadData) {
        // 페이로드 데이터가 있으면 localStorage에 저장
        localStorage.setItem(projectStorageKey, JSON.stringify(payloadData));
    }

    // 프로젝트 로드 및 초기 렌더링 실행
    loadProject(); // 이제 페이로드 또는 기존 데이터를 로드
    runCode();
    await restoreTexture();
    updateUndoRedoButtons();

    const skeleton = document.getElementById('skeleton-screen');
    if (skeleton) {
        skeleton.style.opacity = '0';
        setTimeout(() => skeleton.remove(), 500);
    }
});

if (refreshBtn) {
    refreshBtn.addEventListener('click', async () => {
        refreshBtn.classList.add('spinning');
        if (nijiApp && typeof nijiApp.destroy === 'function') nijiApp.destroy();
        nijiApp = new Nijiiro("#NijiIroCanvas");
        setupNijiAppCallbacks(nijiApp);
        runCode();
        await restoreTexture();
        setTimeout(() => refreshBtn.classList.remove('spinning'), 1000);
    });
}
ws.addChangeListener((e) => {
    if (e.isUiEvent) return;
    saveProject();
    updateUndoRedoButtons();
});
ws.addChangeListener((e) => {
    if (e.isUiEvent || e.type == Blockly.Events.FINISHED_LOADING || ws.isDragging()) return;
    runCode();
});

function IsDarkmodeIcon() {
    const isDarkMode = document.body.classList.contains('dark-mode');
    if (themeToggleBtn)
        themeToggleBtn.setAttribute("src", isDarkMode ? "images/light_mode.svg" : "images/dark_mode.svg");
}
if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
        const newTheme = document.body.classList.contains('dark-mode') ? 'light' : 'dark';
        applyTheme(newTheme, ws);
        IsDarkmodeIcon();
    });
}
IsDarkmodeIcon();

const undoBtn = document.getElementById('undoBtn');
const redoBtn = document.getElementById('redoBtn');
if (undoBtn) undoBtn.addEventListener('click', () => { if (ws.getUndoStack().length > 0) ws.undo(false); });
if (redoBtn) redoBtn.addEventListener('click', () => { if (ws.getRedoStack().length > 0) ws.undo(true); });

function updateUndoRedoButtons() {
    if (undoBtn && redoBtn) {
        undoBtn.classList.toggle('disablebtn', ws.getUndoStack().length === 0);
        redoBtn.classList.toggle('disablebtn', ws.getRedoStack().length === 0);
    }
}
const patchFlyout = (flyoutInstance) => {
    if (!flyoutInstance) return;
    const originalSetVisible = flyoutInstance.setVisible;
    flyoutInstance.setVisible = function (visible) {
        originalSetVisible.call(this, visible);
        updateControlPane(visible, this);
    };
    const originalReflow = flyoutInstance.reflow;
    flyoutInstance.reflow = function () {
        originalReflow.call(this);
        if (this.isVisible()) {
            updateControlPane(true, this);
        }
    };
};
if (ws.trashcan && ws.trashcan.flyout) patchFlyout(ws.trashcan.flyout);
const updateControlPane = (visible, flyout) => {
    const controlPane = document.getElementById('control_pane');
    if (controlPane) {
        if (visible) {
            if (flyout && typeof flyout.getWidth === 'function') {
                const width = flyout.getWidth();
                controlPane.style.setProperty('--flyout-width', width + 'px');
            }
            controlPane.classList.add('flyout-open');
        } else {
            controlPane.classList.remove('flyout-open');
        }
    }
};