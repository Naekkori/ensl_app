import * as Blockly from 'blockly';
import { blocks as functionBlocks } from './blocks/functions';
import { blocks as variableBlocks } from './blocks/variable';
import { blocks as calculateBlocks } from './blocks/calculate';
import init, { generate_shader_from_json } from './extern/pkg/code_kagami.js';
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

Blockly.fieldRegistry.register('field_persistent_dropdown', FieldPersistentDropdown);
Blockly.setLocale(KoMessages); // Blockly 로케일 설정

// Register the blocks and generator with Blockly
Blockly.common.defineBlocks(functionBlocks);
Blockly.common.defineBlocks(variableBlocks);
Blockly.common.defineBlocks(calculateBlocks);
// Set up UI elements
const codeDiv = document.getElementById('generatedCode').firstChild;
const blocklyDiv = document.getElementById('blocklyDiv');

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
function IsDarkmodeIcon()
{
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

// This function resets the code and output divs, shows the
// generated code from the workspace, and evals the code.
// In a real application, you probably shouldn't use `eval`.
let wasmInitialized = false;
let nijiApp = null; // Nijiiro 인스턴스를 저장할 변수

const runCode = () => {
    if (!wasmInitialized || !nijiApp) return;
    const code = enslGenerator.workspaceToCode(ws);
    let convertedCode = generate_shader_from_json(code);
    codeDiv.innerText = convertedCode;
    nijiApp.loadShader(convertedCode);
};

// Load the initial state from storage and run the code.
init().then(() => {
    wasmInitialized = true;
    nijiApp = new Nijiiro("#NijiIroCanvas"); // 초기화 시 한 번만 생성
    load(ws);
    runCode();
});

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

// Listener to automatically attach a getter block to assignment blocks.
ws.addChangeListener((e) => {
    if (e.type !== Blockly.Events.CREATE || !e.json || e.json.type !== 'assignment') {
        return;
    }
    Blockly.Events.disable();
    try {
        const assignmentBlock = ws.getBlockById(e.blockId);
        if (!assignmentBlock) return;

        const getterBlock = ws.newBlock('global_variable_getter');
        getterBlock.initSvg();
        getterBlock.render();

        const targetConnection = assignmentBlock.getInput('TARGET').connection;
        const getterConnection = getterBlock.outputConnection;

        targetConnection.connect(getterConnection);
    } finally {
        Blockly.Events.enable();
    }
});
