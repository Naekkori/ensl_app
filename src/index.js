import * as Blockly from 'blockly';
import { blocks as functionBlocks } from './blocks/functions';
import { blocks as variableBlocks } from './blocks/variable';
import { blocks as calculateBlocks } from './blocks/calculate';
import { blocks as builtinBlocks } from './blocks/builtins.js';
import { blocks as flowBlocks   } from './blocks/flow.js';
import { blocks as judgeBlocks  } from './blocks/judgements.js';
import { blocks as drawingBlocks } from './blocks/drawing.js'
import init, { generate_shader_from_json, output_info } from './extern/pkg/code_kagami.js';
import { evaluateBlock, CANT_EVALUATE } from './evaluator.js';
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
Blockly.common.defineBlocks(flowBlocks);
Blockly.common.defineBlocks(judgeBlocks);
Blockly.common.defineBlocks(drawingBlocks);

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
    zoom:{
        controls: false,
        wheel: true,
        startScale: 1.0,
        maxScale: 3,
        minScale: 0.3,
        scaleSpeed: 1.2,
    },
    theme: initialThemeObject,
});

// 커스텀 줌 컨트롤러 추가 (SVG 내부가 아닌 blocklyDiv 컨테이너에 추가해야 보입니다)
if (blocklyDiv) {
    // 컨트롤버튼
    let btnZoomInImg = document.createElement("img");
    btnZoomInImg.src = "images/btn_zoom_in.svg";
    let btnZoomOutImg = document.createElement("img");
    btnZoomOutImg.src = "images/btn_zoom_out.svg";
    let btnZoomRestImg = document.createElement("img");
    btnZoomRestImg.src = "images/btn_zoom_reset.svg";
    //컨트롤러
    const control_pane = document.createElement("div");
    control_pane.id = "control_pane";
    control_pane.appendChild(btnZoomOutImg);
    control_pane.appendChild(btnZoomRestImg);
    control_pane.appendChild(btnZoomInImg);
    blocklyDiv.appendChild(control_pane);

    // 줌 컨트롤 이벤트 리스너 추가 (버튼이 실제 동작하도록)
    btnZoomInImg.addEventListener('click', () => ws.zoomCenter(1.2));
    btnZoomOutImg.addEventListener('click', () => ws.zoomCenter(-0.8));
    btnZoomRestImg.addEventListener('click', () => ws.setScale(ws.options.zoomOptions.startScale));
}

// 플라이아웃(쓰레기통 등)이 열릴 때 컨트롤 패널을 옆으로 이동시키는 로직
const updateControlPane = (visible, flyout) => {
    const controlPane = document.getElementById('control_pane');
    if (controlPane) {
        if (visible) {
            // 플라이아웃 객체에서 너비를 가져와 CSS 변수로 설정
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

    // reflow(크기 재계산)가 일어날 때도 너비를 업데이트해야 정확한 위치를 잡습니다.
    const originalReflow = flyoutInstance.reflow;
    flyoutInstance.reflow = function() {
        originalReflow.call(this);
        if (this.isVisible()) {
            updateControlPane(true, this);
        }
    };
};

if (ws.trashcan && ws.trashcan.flyout) patchFlyout(ws.trashcan.flyout);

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
// --- Block Evaluation Tooltip Logic ---

/**
 * Shows a tooltip with the evaluation result next to a block.
 * @param {!Blockly.Block} block The block to show the tooltip for.
 * @param {string|number} result The result to display.
 */
function showEvaluationTooltip(block, result) {
    const tooltip = document.createElement('div');
    tooltip.className = 'evaluation-tooltip';
    tooltip.textContent = result.toString();
    document.body.appendChild(tooltip);

    const blockRect = block.getSvgRoot().getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();

    // Position tooltip to the right of the block
    let top = blockRect.top + (blockRect.height / 2) - (tooltipRect.height / 2);
    let left = blockRect.right + 5;

    // Adjust if it goes off-screen
    if (left + tooltipRect.width > window.innerWidth) {
        left = blockRect.left - tooltipRect.width - 5;
    }
    if (top < 0) {
        top = 5;
    }
    if (top + tooltipRect.height > window.innerHeight) {
        top = window.innerHeight - tooltipRect.height - 5;
    }


    tooltip.style.top = `${top}px`;
    tooltip.style.left = `${left}px`;

    // Remove the tooltip after a short delay
    setTimeout(() => {
        tooltip.remove();
    }, 1200);
}


/**
 * Handles the double-click event on a block.
 * @param {!Blockly.Block} block The block that was double-clicked.
 */
function handleBlockDoubleClick(block) {
    // Only evaluate blocks that have an output connection.
    if (!block.outputConnection) {
        return;
    }

    const result = evaluateBlock(block);

    if (result !== CANT_EVALUATE) {
        // Format the result for display
        let displayResult;
        if (typeof result === 'number' && !Number.isInteger(result)) {
            displayResult = result.toFixed(3);
        } else {
            displayResult = result;
        }
        showEvaluationTooltip(block, displayResult);
    } else {
        showEvaluationTooltip(block, '?');
    }
}

// --- Double-click detection ---
let lastClick = { blockId: null, time: 0 };

function onBlockClick(event) {
    if (event.type !== Blockly.Events.BLOCK_CLICK || !event.blockId || !event.isUiEvent) {
        return;
    }
    const workspace = Blockly.Workspace.getById(event.workspaceId);
    if (!workspace) return;
    const now = new Date().getTime();
    const blockId = event.blockId;

    if (blockId === lastClick.blockId && (now - lastClick.time) < 300) {
        const block = workspace.getBlockById(blockId);
        if (block) {
            handleBlockDoubleClick(block);
        }
        // Reset lastClick to prevent triple-click from triggering it again.
        lastClick = { blockId: null, time: 0 };
    } else {
        lastClick = { blockId: blockId, time: now };
    }
}

ws.addChangeListener(onBlockClick);

// CSS for the tooltip
const style = document.createElement('style');
style.innerHTML = `
.evaluation-tooltip {
    position: absolute;
    background-color: #fff;
    border: 1px solid #ccc;
    border-radius: 5px;
    padding: 5px 10px;
    box-shadow: 0 2px 5px rgba(0,0,0,0.2);
    z-index: 1000;
    font-family: 'Nanum Gothic', sans-serif;
    font-size: 14px;
    color: #333;
    -webkit-user-select: none; /* Safari */
    -ms-user-select: none; /* IE 10 and IE 11 */
    user-select: none; /* Standard syntax */
}
body.dark-mode .evaluation-tooltip {
    background-color: #3e3e3e;
    border-color: #555;
    color: #eee;
}
`;
document.head.appendChild(style);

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
