import * as Blockly from 'blockly';
import { blocks as functionBlocks} from './blocks/functions';
import { blocks as variableBlocks } from './blocks/variable';
import { blocks as calculateBlocks } from './blocks/calculate';
import './blocks/getters.js'; // Import for side effects
import { enslGenerator } from './generators/ensl';
import { save, load } from './serialization';
import { toolbox } from './toolbox';
import './index.css';
import { entryTheme } from './theme/entry_theme';
import FieldPersistentDropdown from './fields/field_persistent_dropdown';

Blockly.fieldRegistry.register('field_persistent_dropdown', FieldPersistentDropdown);

// Register the blocks and generator with Blockly
Blockly.common.defineBlocks(functionBlocks);
Blockly.common.defineBlocks(variableBlocks);
Blockly.common.defineBlocks(calculateBlocks);


// Set up UI elements and inject Blockly
const codeDiv = document.getElementById('generatedCode').firstChild;
const outputDiv = document.getElementById('output');
const blocklyDiv = document.getElementById('blocklyDiv');
const ws = Blockly.inject(blocklyDiv, {
    toolbox,
    renderer: 'zelos',
    theme: entryTheme,
});

// This function resets the code and output divs, shows the
// generated code from the workspace, and evals the code.
// In a real application, you probably shouldn't use `eval`.
const runCode = () => {
    const code = enslGenerator.workspaceToCode(ws);
    codeDiv.innerText = code;

    outputDiv.innerHTML = '';
};

// Load the initial state from storage and run the code.
load(ws);
runCode();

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
