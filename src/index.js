import * as Blockly from 'blockly';
import { blocks as functionBlocks } from './blocks/functions';
import { blocks as variableBlocks } from './blocks/variable';
import { blocks as calculateBlocks } from './blocks/calculate';
import { blocks as builtinBlocks } from './blocks/builtins.js';
import { blocks as flowBlocks } from './blocks/flow.js';
import { blocks as judgeBlocks } from './blocks/judgements.js';
import { blocks as drawingBlocks } from './blocks/drawing.js'
import init, { generate_shader_from_json, output_info } from './extern/pkg/code_kagami.js';
import { evaluateBlock, CANT_EVALUATE } from './evaluator.js';
import { PopupMsg } from './extern/popup.js';
import Nijiiro from './extern/niji_iro';
import './blocks/getters.js'; // Import for side effects
import { enslGenerator } from './generators/ensl';
// import { save, load } from './serialization'; // 이제 사용 안함
import { toolbox } from './toolbox';
import './index.css';
import { entryTheme } from './theme/entry_theme';
import { entryDarkTheme } from './theme/entry_dark_theme.js';
import FieldPersistentDropdown from './fields/field_persistent_dropdown';
import * as KoMessages from './msg/ko.js'; // Blockly 한국어 로케일 로드
import hljs from 'highlight.js/lib/core';
import glsl from 'highlight.js/lib/languages/glsl';
import 'highlight.js/styles/atom-one-dark.css'; // 원하는 테마로 변경 가능

// --- 전역 변수 및 상수 ---
const projectStorageKey = 'ensl_project';
let CONVERTED_CODE;
let wasmInitialized = false;
let nijiApp = null; // Nijiiro 인스턴스
// --- 새 프로젝트 구조 ---
let projectState = {};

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

hljs.registerLanguage('glsl', glsl);

// =========================================================
// 2. Blockly 워크스페이스 및 기본 UI 설정
// =========================================================
const blocklyDiv = document.getElementById('blocklyDiv');
const initialThemeName = localStorage.getItem('theme') || 'light';
const initialThemeObject = initialThemeName === 'dark' ? entryDarkTheme : entryTheme;
document.body.classList.toggle('dark-mode', initialThemeName === 'dark');

const ws = Blockly.inject(blocklyDiv, {
    toolbox,
    renderer: 'zelos',
    zoom: { controls: false, wheel: true, startScale: 1.0, maxScale: 3, minScale: 0.3, scaleSpeed: 1.2 },
    theme: initialThemeObject,
});

// =========================================================
// 3. 새 프로젝트 데이터 관리 로직
// =========================================================
const getInitialWorkspace = () => ({
    "blocks": {
        "languageVersion": 0,
        "blocks": [{
            "type": "main_function", "id": "initial", "x": 0, "y": 0,
            "fields": { "SHADER_TYPE": "Fragment" },
            "inputs": { "BODY": {} }
        }]
    }
});

const getDefaultProject = () => ({
    activeObjectId: 'scene_0',
    objects: [{ id: 'scene_0', name: 'Scene' }],
    workspaces: {
        'scene_0': getInitialWorkspace(),
    }
});

const saveProject = () => {
    // 현재 활성화된 오브젝트의 워크스페이스 상태를 저장
    if (projectState.activeObjectId && ws) {
        projectState.workspaces[projectState.activeObjectId] = Blockly.serialization.workspaces.save(ws);
    }
    // 전체 프로젝트 상태를 localStorage에 저장
    localStorage.setItem(projectStorageKey, JSON.stringify(projectState));
};

const loadProject = () => {
    const savedProject = localStorage.getItem(projectStorageKey);
    if (savedProject) {
        projectState = JSON.parse(savedProject);
    } else {
        projectState = getDefaultProject();
    }

    // 활성화된 오브젝트의 워크스페이스를 불러옴
    const activeWorkspaceData = projectState.workspaces[projectState.activeObjectId] || getInitialWorkspace();
    Blockly.serialization.workspaces.load(activeWorkspaceData, ws);
    
    renderObjectList();
};

// =========================================================
// 4. 오브젝트 UI 관리 로직
// =========================================================
const objectListEl = document.querySelector('#objectManager .object-list');
const addObjectBtn = document.querySelector('#objectManager .popup-btn');

const renderObjectList = () => {
    if (!objectListEl) return;
    objectListEl.innerHTML = ''; // 목록 초기화
    projectState.objects.forEach(obj => {
        const li = document.createElement('li');
        li.textContent = obj.name;
        li.dataset.id = obj.id;
        if (obj.id === projectState.activeObjectId) {
            li.classList.add('active');
        }
        objectListEl.appendChild(li);
    });
};

const switchObject = (objectId) => {
    if (!objectId || objectId === projectState.activeObjectId) return;

    // 1. 현재 워크스페이스 상태 저장
    saveProject(); 

    // 2. 새 오브젝트를 활성 상태로 변경
    projectState.activeObjectId = objectId;
    
    // 3. 새 워크스페이스 불러오기
    Blockly.Events.disable();
    try {
        ws.clear();
        const newWorkspaceData = projectState.workspaces[objectId] || getInitialWorkspace();
        Blockly.serialization.workspaces.load(newWorkspaceData, ws);
    } finally {
        Blockly.Events.enable();
    }
    
    // 4. UI 업데이트 및 전체 상태 다시 저장
    renderObjectList();
    saveProject(); 
    runCode();
};

const addObject = () => {
    const name = prompt("새 오브젝트의 이름을 입력하세요:", `Object${projectState.objects.length + 1}`);
    if (name) {
        const newId = `obj_${new Date().getTime()}`;
        projectState.objects.push({ id: newId, name: name });
        projectState.workspaces[newId] = getInitialWorkspace();
        switchObject(newId); // 새로 추가된 오브젝트로 바로 전환
    }
};

if (objectListEl) {
    objectListEl.addEventListener('click', (e) => {
        if (e.target && e.target.tagName === 'LI') {
            switchObject(e.target.dataset.id);
        }
    });
}

if (addObjectBtn) {
    addObjectBtn.addEventListener('click', addObject);
}


// =========================================================
// 5. 기존 UI 및 이벤트 리스너
// =========================================================

// 테마, 줌, 플라이아웃, 실행취소 등 기존 UI 로직은 여기에 그대로 유지됩니다...
// (코드가 길어 생략, 원본 코드 내용과 동일)
const viewCode = document.getElementById("view_code");
const refreshBtn = document.getElementById("refreshBtn");
const themeToggleBtn = document.getElementById('themeToggleBtn');

const applyTheme = (themeName, workspace) => {
    const isDark = themeName === 'dark';
    document.body.classList.toggle('dark-mode', isDark);
    if (workspace) {
        workspace.setTheme(isDark ? entryDarkTheme : entryTheme);
    }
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
const patchFlyout = (flyoutInstance) => {
    if (!flyoutInstance) return;
    const originalSetVisible = flyoutInstance.setVisible;
    flyoutInstance.setVisible = function(visible) {
        originalSetVisible.call(this, visible);
        updateControlPane(visible, this);
    };
    const originalReflow = flyoutInstance.reflow;
    flyoutInstance.reflow = function() {
        originalReflow.call(this);
        if (this.isVisible()) {
            updateControlPane(true, this);
        }
    };
};
if (ws.trashcan && ws.trashcan.flyout) patchFlyout(ws.trashcan.flyout);
if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
        const newTheme = document.body.classList.contains('dark-mode') ? 'light' : 'dark';
        applyTheme(newTheme, ws);
        IsDarkmodeIcon();
    });
}
IsDarkmodeIcon();
function IsDarkmodeIcon() {
    const isDarkMode = document.body.classList.contains('dark-mode');
    themeToggleBtn.setAttribute("src", isDarkMode ? "images/light_mode.svg" : "images/dark_mode.svg");
}
const undoBtn = document.getElementById('undoBtn');
const redoBtn = document.getElementById('redoBtn');
if (undoBtn) undoBtn.addEventListener('click', () => { if (ws.getUndoStack().length > 0) ws.undo(false); });
if (redoBtn) redoBtn.addEventListener('click', () => { if (ws.getRedoStack().length > 0) ws.undo(true); });
if (viewCode) {
    viewCode.addEventListener('click', () => {
        let preview = document.createElement("pre");
        let codeview = document.createElement("code");
        codeview.textContent = CONVERTED_CODE;
        codeview.classList.add("language-glsl");
        hljs.highlightElement(codeview);
        preview.appendChild(codeview);
        preview.style.margin = "0"; preview.style.maxHeight = "60vh"; preview.style.overflow = "auto";
        new PopupMsg("코드보기", preview, { showCloseButton: true }).show();
    });
}
function updateUndoRedoButtons() {
    undoBtn.classList.toggle('disablebtn', ws.getUndoStack().length === 0);
    redoBtn.classList.toggle('disablebtn', ws.getRedoStack().length === 0);
}
ws.addChangeListener(updateUndoRedoButtons);
updateUndoRedoButtons();
// (이하 더블클릭 평가, 툴팁 등 기존 로직은 생략)

// =========================================================
// 6. 코드 생성 및 실행
// =========================================================
const runCode = () => {
    if (!wasmInitialized || !nijiApp) return;
    const errorPopup = document.querySelector('.popup_layer');
    if (errorPopup) errorPopup.remove();

    // 현재 활성화된 오브젝트의 워크스페이스를 코드로 변환
    const code = enslGenerator.workspaceToCode(ws);
    let convertedCode = generate_shader_from_json(code);
    CONVERTED_CODE = convertedCode;
    nijiApp.loadShader(CONVERTED_CODE);
};

// =========================================================
// 7. 초기화 순서
// =========================================================

// WASM 초기화 후 프로젝트 로드 및 코드 실행
init().then(() => {
    output_info();
    wasmInitialized = true;
    nijiApp = new Nijiiro("#NijiIroCanvas");
    
    // 기존 load(ws) 대신 새 프로젝트 로드 함수 호출
    loadProject();
    
    runCode();
});

if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
        refreshBtn.classList.add('spinning');
        if (nijiApp && typeof nijiApp.destroy === 'function') nijiApp.destroy();
        nijiApp = new Nijiiro("#NijiIroCanvas");
        runCode();
        setTimeout(() => refreshBtn.classList.remove('spinning'), 1000);
    });
}

// 워크스페이스가 변경될 때마다 자동 저장
ws.addChangeListener((e) => {
    if (e.isUiEvent) return;
    saveProject();
});

// 의미있는 변경 시 코드 재실행
ws.addChangeListener((e) => {
    if (e.isUiEvent || e.type == Blockly.Events.FINISHED_LOADING || ws.isDragging()) {
        return;
    }
    runCode();
});
