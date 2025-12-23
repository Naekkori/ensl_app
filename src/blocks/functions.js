import * as Blockly from "blockly/core";
import { ENTRY_COLORS } from '../theme/entry_colors';
import FieldPersistentDropdown from "../fields/field_persistent_dropdown.js";

const functionCallMutator = {
    itemCount_: 0,
    mutationToDom: function () {
        const container = Blockly.utils.xml.createElement('mutation');
        container.setAttribute('items', this.itemCount_);
        return container;
    },
    domToMutation: function (xmlElement) {
        this.itemCount_ = parseInt(xmlElement.getAttribute('items'), 10);
        this.updateShape_();
    },
    decompose: function (workspace) {
        const containerBlock = workspace.newBlock('func_mutator_container');
        containerBlock.initSvg();
        let connection = containerBlock.nextConnection;
        for (let i = 0; i < this.itemCount_; i++) {
            const itemBlock = workspace.newBlock('func_arg_item');
            itemBlock.initSvg();
            connection.connect(itemBlock.previousConnection);
            connection = itemBlock.nextConnection;
        }
        return containerBlock;
    },
    compose: function (containerBlock) {
        let itemBlock = containerBlock.nextConnection.targetBlock();
        const connections = [];
        while (itemBlock) {
            connections.push(itemBlock.valueConnection_);
            itemBlock = itemBlock.nextConnection && itemBlock.nextConnection.targetBlock();
        }
        this.itemCount_ = connections.length;
        this.updateShape_();
        for (let i = 0; i < this.itemCount_; i++) {
            if (connections[i]) {
                this.getInput('ARG' + i).connection.connect(connections[i]);
            }
        }
    },
    updateShape_: function () {
        for (let i = 0; this.getInput('ARG' + i); i++) {
            this.removeInput('ARG' + i);
        }
        for (let i = 0; i < this.itemCount_; i++) {
            this.appendValueInput('ARG' + i)
                .setCheck("Expression")
                .appendField("인자");
        }
    }
};
// 공통 데이터 타입 목록
const DATA_TYPE_OPTIONS = [
    ["없음 (Void)", "Void"],
    ["실수 (Float)", "Float"],
    ["정수 (Int)", "Int"],
    ["양의 정수 (Uint)", "Uint"],
    ["참/거짓 (Bool)", "Bool"],
    ["벡터2 (Vec2)", "Vec2"],
    ["벡터3 (Vec3)", "Vec3"],
    ["벡터4 (Vec4)", "Vec4"],
    ["행렬2 (Mat2)", "Mat2"],
    ["행렬3 (Mat3)", "Mat3"],
    ["행렬4 (Mat4)", "Mat4"],
    ["텍스쳐2D (Sampler2D)", "Sampler2D"],
    ["정수 텍스쳐 (ISampler2D)", "ISampler2D"],
    ["부호없는 정수 텍스쳐 (USampler2D)", "USampler2D"],
    ["큐브맵 (SamplerCube)", "SamplerCube"],
    ["그림자맵 (Sampler2DShadow)", "Sampler2DShadow"],
];

// =========================================================
// 1. JSON 기반 블록 정의 (간단한 블록들)
// =========================================================

const mainFunction = {
    "type": "main_function",
    "message0": "%1 셰이더 타입 %2 프로그램 이 시작할때\n%3",
    "args0": [
        { "type": "field_image", "src": "images/start_icon.svg", "width": 24, "height": 24, "alt": "*" },
        {
            "type": "field_dropdown",
            "name": "SHADER_TYPE",
            "options": [["프래그먼트 (Fragment)", "Fragment"], ["버텍스 (Vertex)", "Vertex"]]
        },
        { "type": "input_statement", "name": "BODY", "check": "Statement" }
    ],
    "colour": ENTRY_COLORS.START,
    "tooltip": "셰이더 프로그램의 진입점(main 함수)입니다.",
    "helpUrl": ""
};

const customFunctionDef = {
    "type": "custom_function_def",
    "message0": "%1 함수 정의 %2 반환 타입 %3",
    "args0": [
        { "type": "field_image", "src": "images/block_icon/func_icon.svg", "width": 24, "height": 24, "alt": "*" },
        { "type": "field_input", "name": "NAME", "text": "myFunction" },
        { "type": "field_dropdown", "name": "RETURN_TYPE", "options": DATA_TYPE_OPTIONS }
    ],
    "message1": "본문 %1",
    "args1": [{ "type": "input_statement", "name": "BODY" }],
    "colour": ENTRY_COLORS.FUNC,
    "mutator": "function_def_mutator",
    "tooltip": "새로운 사용자 정의 함수를 정의합니다.",
    "helpUrl": ""
};
const functionReturn = {
    "type": "function_return",
    "message0": "결과값 %1 반환하기",
    "args0": [
        {
            "type": "input_value",
            "name": "VALUE",
            "check": "Expression" // 모든 타입 반환 가능
        }
    ],
    "previousStatement": null, // 위쪽 연결 가능
    // "nextStatement": null,  // Return 뒤에는 코드가 못 오므로 아래 연결은 막는 게 일반적
    "colour": ENTRY_COLORS.FUNC,
    "tooltip": "함수의 결과값을 반환하고 함수를 종료합니다.",
    "helpUrl": ""
};
// 뮤테이터용 보조 블록들
const funcMutatorContainer = {
    "type": "func_mutator_container",
    "message0": "파라미터/인자 목록",
    "nextStatement": null,
    "colour": 290,
    "enableContextMenu": false
};

const funcParamItem = {
    "type": "func_param_item",
    "message0": "매개변수 %1 이름 %2",
    "args0": [
        { "type": "field_dropdown", "name": "TYPE", "options": DATA_TYPE_OPTIONS },
        { "type": "field_input", "name": "NAME", "text": "arg" }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 290,
    "enableContextMenu": false
};

const funcArgItem = {
    "type": "func_arg_item",
    "message0": "인자(값)",
    "previousStatement": null,
    "nextStatement": null,
    "colour": 290,
    "enableContextMenu": false
};


// [주의] 아래 3개 블록은 JavaScript로 직접 정의하므로 JSON 배열에서 뺍니다.
// - customFunctionCall
// - customFunctionCallVoid
// - funcParamGetter

// 2. JSON 블록 등록
export const blocks = Blockly.common.createBlockDefinitionsFromJsonArray([
    mainFunction,
    customFunctionDef,
    funcMutatorContainer,
    funcParamItem,
    funcArgItem,
    functionReturn
]);

// 3. 즉시 등록 (JSON 블록들)
Blockly.common.defineBlocks(blocks);


// =========================================================
// 2. 동적 드롭다운 블록 직접 정의 (JavaScript 방식)
// [해결책] JSON 파싱 오류를 우회하기 위해 생성자에서 직접 FieldDropdown을 생성합니다.
// =========================================================

// (1) 함수 목록 생성기
function getFunctionOptions() {
    const block = this.getSourceBlock();
    if (!block || block.isInFlyout) return [['(함수 선택)', 'NONE']];

    const rootWorkspace = block.workspace;
    if (!rootWorkspace) return [['(함수 없음)', 'NONE']];

    const defBlocks = rootWorkspace.getBlocksByType('custom_function_def');
    const options = [];
    for (const defBlock of defBlocks) {
        const funcName = defBlock.getFieldValue('NAME');
        if (funcName) options.push([funcName, funcName]);
    }
    if (options.length === 0) return [['(함수 없음)', 'NONE']];
    return options;
}

// (2) 매개변수 목록 생성기
function getParamOptions() {
    const block = this.getSourceBlock();
    if (!block || block.isInFlyout) return [['(매개변수)', 'NONE']];

    // 최상위 블록(Root) 검사
    const root = block.getRootBlock();
    if (root && root.type === 'custom_function_def') {
        const params = root.params_ || [];
        if (params.length === 0) return [['(매개변수 없음)', 'NONE']];
        return params.map(p => [p.name, p.name]);
    }

    // 부모 타고 올라가기 (백업)
    let parent = block.getParent();
    while (parent) {
        if (parent.type === 'custom_function_def') {
            const params = parent.params_ || [];
            if (params.length === 0) return [['(매개변수 없음)', 'NONE']];
            return params.map(p => [p.name, p.name]);
        }
        parent = parent.getParent();
    }

    return [['(함수 내부 아님)', 'NONE']];
}

// (3) 블록 직접 등록

// 1. 함수 호출 (Expression)
Blockly.Blocks['custom_function_call'] = {
    init: function () {
        const dropdown = new FieldPersistentDropdown(getFunctionOptions);
        this.appendDummyInput()
            .appendField(new Blockly.FieldImage("images/block_icon/func_icon.svg", 24, 24, "*"))
            .appendField("함수 호출")
            .appendField(dropdown, "NAME");
        this.setOutput(true, "Expression");
        this.setColour(ENTRY_COLORS.FUNC);
        this.setTooltip("정의된 함수를 선택하여 호출합니다.");

        this.mixin(functionCallMutator);
        this.setMutator(new Blockly.icons.MutatorIcon(['func_arg_item'], this));
    }
};

// 2. 함수 실행 (Statement)
Blockly.Blocks['custom_function_call_void'] = {
    init: function () {
        const dropdown = new FieldPersistentDropdown(getFunctionOptions);
        this.appendDummyInput()
            .appendField(new Blockly.FieldImage("images/block_icon/func_icon.svg", 24, 24, "*"))
            .appendField("함수 실행")
            .appendField(dropdown, "NAME");
        this.setPreviousStatement(true);
        this.setNextStatement(true);
        this.setColour(ENTRY_COLORS.FUNC);
        this.setTooltip("반환값이 없는 함수를 실행합니다.");

        this.mixin(functionCallMutator);
        this.setMutator(new Blockly.icons.MutatorIcon(['func_arg_item'], this));
    }
};

// 3. 매개변수 값 가져오기
Blockly.Blocks['func_param_getter'] = {
    init: function () {
        const dropdown = new Blockly.FieldDropdown(getParamOptions);
        this.appendDummyInput()
            .appendField("매개변수")
            .appendField(dropdown, "PARAM_NAME")
            .appendField("값");
        this.setOutput(true, "Expression");
        this.setColour(ENTRY_COLORS.VARIABLE);
        this.setTooltip("현재 함수의 매개변수 값을 가져옵니다.");
    }
};


// =========================================================
// 3. 뮤테이터 로직 (JSON과 JS 방식 모두 지원하도록 등록)
// =========================================================
const functionDefMutator = {
    params_: [],
    mutationToDom: function () {
        const container = Blockly.utils.xml.createElement('mutation');
        container.setAttribute('params', JSON.stringify(this.params_));
        return container;
    },
    domToMutation: function (xmlElement) {
        const raw = xmlElement.getAttribute('params');
        try { this.params_ = JSON.parse(raw) || []; } catch (e) { this.params_ = []; }
        this.updateShape_();
    },
    decompose: function (workspace) {
        const containerBlock = workspace.newBlock('func_mutator_container');
        containerBlock.initSvg();
        let connection = containerBlock.nextConnection;
        for (let i = 0; i < this.params_.length; i++) {
            const itemBlock = workspace.newBlock('func_param_item');
            itemBlock.initSvg();
            itemBlock.setFieldValue(this.params_[i].type, 'TYPE');
            itemBlock.setFieldValue(this.params_[i].name, 'NAME');
            connection.connect(itemBlock.previousConnection);
            connection = itemBlock.nextConnection;
        }
        return containerBlock;
    },
    compose: function (containerBlock) {
        let itemBlock = containerBlock.nextConnection.targetBlock();
        const newParams = [];
        while (itemBlock) {
            newParams.push({
                type: itemBlock.getFieldValue('TYPE'),
                name: itemBlock.getFieldValue('NAME')
            });
            itemBlock = itemBlock.nextConnection && itemBlock.nextConnection.targetBlock();
        }
        this.params_ = newParams;
        this.updateShape_();
    },
    updateShape_: function () {
        let i = 0;
        while (this.getInput('PARAM_' + i)) {
            this.removeInput('PARAM_' + i);
            i++;
        }
        for (let i = 0; i < this.params_.length; i++) {
            const param = this.params_[i];
            this.appendDummyInput('PARAM_' + i)
                .appendField(`매개변수: ${param.type} ${param.name}`);
        }
    }
};

if (!Blockly.Extensions.isRegistered('function_def_mutator')) {
    Blockly.Extensions.registerMutator('function_def_mutator', functionDefMutator, null, ['func_param_item']);
}
if (!Blockly.Extensions.isRegistered('function_call_mutator')) {
    // JS 방식에서는 init 함수 내에서 setMutator를 직접 호출했으므로
    // 여기서는 mixin 객체만 등록해두면 됩니다. (JSON 블록과의 호환성을 위해)
    Blockly.Extensions.registerMutator('function_call_mutator', functionCallMutator, null, ['func_arg_item']);
}