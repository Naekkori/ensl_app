import * as Blockly from 'blockly';
import { blocks as functionBlocks } from './blocks/functions';
import { blocks as variableBlocks } from './blocks/variable';
import { blocks as calculateBlocks } from './blocks/calculate';
import { blocks as builtinBlocks } from './blocks/builtins.js';
import init, { generate_shader_from_json, output_info } from './extern/pkg/code_kagami.js';
import { PopupMsg } from './extern/popup.js';
import Nijiiro from './extern/niji_iro';
import './blocks/getters.js'; // Import for side effects
import { enslGenerator } from './generators/ensl';
import { save, load } from './serialization';
import { toolbox } from './toolbox';
import './index.css';
import { entryTheme } from './theme/entry_theme';
import { entryDarkTheme } from './theme/entry_dark_theme.js';
import FieldPersistentDropdown from './fields/field_persistent_dropdown';
import * as KoMessages from './msg/ko.js'; // Blockly 한국어 로케일 로드
import hljs from 'highlight.js/lib/core';
import glsl from 'highlight.js/lib/languages/glsl';
import 'highlight.js/styles/atom-one-dark.css'; // 원하는 테마로 변경 가능

var CONVERTED_CODE;
Blockly.fieldRegistry.register('field_persistent_dropdown', FieldPersistentDropdown);
Blockly.setLocale(KoMessages); // Blockly 로케일 설정

// Register the blocks and generator with Blockly
Blockly.ContextMenuRegistry.registry.unregister("blockInline");
Blockly.common.defineBlocks(functionBlocks);
Blockly.common.defineBlocks(variableBlocks);
Blockly.common.defineBlocks(calculateBlocks);
Blockly.common.defineBlocks(builtinBlocks);

hljs.registerLanguage('glsl', glsl);
// Set up UI elements
//const codeDiv = document.getElementById('generatedCode').firstChild; Unused
const blocklyDiv = document.getElementById('blocklyDiv');
const viewCode = document.getElementById("view_code");
const refreshBtn = document.getElementById("refreshBtn");
// --- Dark Mode Theme Logic ---
// 참고: 이 기능이 작동하려면 index.html 파일에 id="themeToggleBtn"을 가진 버튼을 추가해야 합니다.
// 예: <button id="themeToggleBtn">테마 변경</button>
const themeToggleBtn = document.getElementById('themeToggleBtn');

const applyTheme = (themeName, workspace) => {
    const isDark = themeName === 'dark';
    document.body.classList.toggle('dark-mode', isDark);
    if (workspace) {
        workspace.setTheme(isDark ? entryDarkTheme : entryTheme);
    }
    localStorage.setItem('theme', themeName);
};

// localStorage에서 초기 테마 결정
const initialThemeName = localStorage.getItem('theme') || 'light';
const initialThemeObject = initialThemeName === 'dark' ? entryDarkTheme : entryTheme;

// Blockly를 주입하기 전에 body 클래스 초기 설정
document.body.classList.toggle('dark-mode', initialThemeName === 'dark');

// 올바른 초기 테마로 Blockly 주입
const ws = Blockly.inject(blocklyDiv, {
    toolbox,
    renderer: 'zelos',
    theme: initialThemeObject,
});

// 워크스페이스가 생성된 후 토글 리스너 설정
if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
        const newTheme = document.body.classList.contains('dark-mode') ? 'light' : 'dark';
        // 테마를 먼저 적용하고 아이콘을 업데이트해야 순서가 맞음
        applyTheme(newTheme, ws);
        IsDarkmodeIcon();
    });
}
IsDarkmodeIcon();

// 다크모드 상태에 따라 올바른 아이콘을 표시하는 함수
function IsDarkmodeIcon() {
    const isDarkMode = document.body.classList.contains('dark-mode');
    if (isDarkMode) {
        // 다크 모드일 때는 라이트 모드로 전환하는 아이콘을 표시
        themeToggleBtn.setAttribute("src", "images/light_mode.svg");
    } else {
        // 라이트 모드일 때는 다크 모드로 전환하는 아이콘을 표시
        themeToggleBtn.setAttribute("src", "images/dark_mode.svg");
    }
}
const undoBtn = document.getElementById('undoBtn');
const redoBtn = document.getElementById('redoBtn');
if (undoBtn) {
    undoBtn.addEventListener('click', () => {
        if (ws.getUndoStack().length > 0) {
            ws.undo(false);
        }
    });
}
if (redoBtn) {
    redoBtn.addEventListener('click', () => {
        if (ws.getRedoStack().length > 0) {
            ws.undo(true);
        }
    });
}
if (viewCode) {
    viewCode.addEventListener('click', () => {
        let preview = document.createElement("pre");
        let codeview = document.createElement("code");
        let code = CONVERTED_CODE;
        codeview.textContent = code;
        codeview.classList.add("language-glsl");
        hljs.highlightElement(codeview);
        preview.appendChild(codeview);
        preview.style.margin = "0"; // pre 태그의 기본 여백 제거
        preview.style.maxHeight = "60vh";
        preview.style.overflow = "auto";
        new PopupMsg("코드보기", preview,{showCloseButton: true}).show();
    });
}
function updateUndoRedoButtons() {
    const undoStackSize = ws.getUndoStack().length;
    const redoStackSize = ws.getRedoStack().length;
    if (undoStackSize > 0) {
        undoBtn.classList.remove('disablebtn');
    } else {
        undoBtn.classList.add('disablebtn');
    }
    if (redoStackSize > 0) {
        redoBtn.classList.remove('disablebtn');
    } else {
        redoBtn.classList.add('disablebtn');
    }
}
ws.addChangeListener(updateUndoRedoButtons);

updateUndoRedoButtons();
var MOUSE_LEAVE = false;
const svg = ws.getParentSvg();
svg.addEventListener('mouseleave', () => {
    MOUSE_LEAVE = true;
})
svg.addEventListener('mouseenter', () => {
    MOUSE_LEAVE = false;
})
svg.addEventListener('wheel', (e) => {
    if (MOUSE_LEAVE) return;
    //워크스페이스 줌
    e.preventDefault();
    e.stopPropagation();

    const zoomFactor = e.deltaY < 0 ? 1 : -1;
    const clientX = e.clientX;
    const clientY = e.clientY;
    ws.zoom(clientX, clientY, zoomFactor);
}, { passive: false });

// This function resets the code and output divs, shows the
// generated code from the workspace, and evals the code.
// In a real application, you probably shouldn't use `eval`.
let wasmInitialized = false;
let nijiApp = null; // Nijiiro 인스턴스를 저장할 변수

const runCode = () => {
    if (!wasmInitialized || !nijiApp) return;
    // 컴파일 성공 시(또는 재시도 시) 기존 에러 메시지/팝업 제거
    // .popup_layer 클래스명은 실제 사용하는 팝업의 클래스명에 맞게 수정이 필요할 수 있습니다.
    const errorPopup = document.querySelector('.popup_layer');
    if (errorPopup) errorPopup.remove();

    const code = enslGenerator.workspaceToCode(ws);
    let convertedCode = generate_shader_from_json(code);
    CONVERTED_CODE = convertedCode;
    nijiApp.loadShader(CONVERTED_CODE);
};

// Load the initial state from storage and run the code.
init().then(() => {
    output_info();
    wasmInitialized = true;
    nijiApp = new Nijiiro("#NijiIroCanvas"); // 초기화 시 한 번만 생성
    load(ws);
    runCode();
});
if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
        // Add spinning animation
        refreshBtn.classList.remove('spinning'); // Reset animation if already running
        void refreshBtn.offsetWidth; // Trigger reflow
        refreshBtn.classList.add('spinning');

        // The core refresh logic
        console.log("refreshBtn clicked");
        if (nijiApp && typeof nijiApp.destroy === 'function') {
            nijiApp.destroy();
        }
        nijiApp = new Nijiiro("#NijiIroCanvas");
        runCode();

        // Remove the class after the animation is done so it can be re-triggered
        setTimeout(() => {
            refreshBtn.classList.remove('spinning');
        }, 1000);
    });
}
// Every time the workspace changes state, save the changes to storage.
ws.addChangeListener((e) => {
    // UI events are things like scrolling, zooming, etc.
    // No need to save after one of these.
    if (e.isUiEvent) return;
    save(ws);
});


// Whenever the workspace changes meaningfully, run the code again.
ws.addChangeListener((e) => {
    // Don't run the code when the workspace finishes loading; we're
    // already running it once when the application starts.
    // Don't run the code during drags; we might have invalid state.
    if (
        e.isUiEvent ||
        e.type == Blockly.Events.FINISHED_LOADING ||
        ws.isDragging()
    ) {
        return;
    }
    runCode();
});
