import * as Blockly from 'blockly/core';
import {ENTRY_COLORS} from '../theme/entry_colors';

// 공통으로 사용할 데이터 타입 목록 (ES 3.0 대응)
const DATA_TYPE_OPTIONS = [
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

const variableDeclaration = {
  "type": "variable_declaration",
  "message0": "%1 변수 %2 %3 = %4 선언하기",
  "args0": [
    {
        "type": "field_image",
        "src": "images/variable_icon.svg",
        "width": 24,
        "height": 24,
        "alt": "*",
    },
    {
      "type": "field_dropdown",
      "name": "DATA_TYPE",
      "options": DATA_TYPE_OPTIONS
    },
    {
      "type": "field_input",
      "name": "NAME",
      "text": "myVar"
    },
    {
      "type": "input_value",
      "name": "INITIALIZER",
      "check": "Expression"
    }
  ],
  "previousStatement": null,
  "nextStatement": null,
  "colour": ENTRY_COLORS.VARIABLE,
  "tooltip": "새로운 지역 변수를 선언하고 초기화합니다.",
  "helpUrl": ""
};
const structVariableDeclaration = {
  "type": "struct_variable_declaration",
  "message0": "%1 구조체 변수 %2 %3 = %4 선언하기",
  "args0": [
    {
        "type": "field_image",
        "src": "images/variable_icon.svg",
        "width": 24,
        "height": 24,
        "alt": "*",
    },
    {
      "type": "field_input", // [수정] input_field -> field_input
      "name": "STRUCT_TYPE",
      "text": "MyStruct"
    },
    {
      "type": "field_input", // [수정] input_field -> field_input
      "name": "VAR_NAME",
      "text": "myVar"
    },
    {
      "type": "input_value",
      "name": "INITIALIZER",
      "check": "Expression"
    }
  ],
  "previousStatement": null,
  "nextStatement": null,
  "colour": ENTRY_COLORS.VARIABLE,
  "tooltip": "새로운 구조체 변수를 선언하고 초기화합니다.",
  "helpUrl": ""
};
const assignment = {
  "type": "assignment",
  "message0": "%1 %2 에 %3 를 할당하기",
  "args0": [
    {
        "type": "field_image",
        "src": "images/variable_icon.svg",
        "width": 24,
        "height": 24,
        "alt": "*",
    },
    {
      "type": "input_value",
      "name": "TARGET",
      "check": "Expression"
    },
    {
      "type": "input_value",
      "name": "VALUE",
      "check": "Expression"
    }
  ],
  "previousStatement": null,
  "nextStatement": null,
  "colour": ENTRY_COLORS.VARIABLE,
  "tooltip": "변수에 값을 대입합니다.",
  "helpUrl": ""
};

const globalVariable = {
    "type": "global_variable",
    "message0": "%1 전역 변수 %2 위치(Layout) %3 정밀도 %4 타입 %5 이름 %6 선언하기",
    "args0": [
        {
            "type": "field_image",
            "src": "images/variable_icon.svg",
            "width": 24,
            "height": 24,
            "alt": "*",
        },
        {
            "type": "field_dropdown",
            "name": "QUALIFIER",
            "options":[
                ["일반 (Uniform)", "Uniform"],
                ["입력 (In)", "In"],     // Attribute -> In
                ["출력 (Out)", "Out"],   // Varying -> Out
                ["상수 (Const)", "Const"]
            ]
        },
        {
            "type": "field_number", // Layout Location 추가
            "name": "LAYOUT_LOC",
            "value": -1, // -1이면 layout 생성 안 함
            "min": -1,
            "max": 15,
            "precision": 1
        },
        {
            "type": "field_dropdown",
            "name": "PRECISION",
            "options": [
                ["기본 (Default)", "Default"],
                ["높음 (High)", "High"],
                ["중간 (Medium)", "Medium"],
                ["낮음 (Low)", "Low"],
            ]
        },
         {
            "type": "field_dropdown",
            "name": "DATA_TYPE",
            "options": DATA_TYPE_OPTIONS
        },
        {
            "type": "field_input",
            "name": "NAME",
            "text": "u_global"
        },
    ],
    "colour": ENTRY_COLORS.VARIABLE,
    "tooltip":"셰이더 프로그램의 전역 변수를 정의합니다. 위치가 -1이면 layout을 사용하지 않습니다.",
    "helpUrl": ""
};

// 1. [JSON] 구조체 멤버 접근 (Member Access)
const structMemberAccess = {
    "type": "struct_member_access",
    "message0": "%1 의 멤버 %2",
    "args0": [
        {
            "type": "input_value",
            "name": "OBJECT",
            "check": "Expression"
        },
        {
            "type": "field_input",
            "name": "FIELD",
            "text": "x"
        }
    ],
    "output": "Expression",
    "colour": ENTRY_COLORS.VARIABLE,
    "tooltip": "구조체의 특정 멤버 변수에 접근합니다. (예: light.pos)",
    "helpUrl": ""
};

// 2. [JSON] 구조체 생성자 (Constructor) - 메인 블록
const structConstructor = {
    "type": "struct_constructor",
    "message0": "%1 구조체 생성  이름 %2",
    "args0": [
        {
            "type": "field_image",
            "src": "images/variable_icon.svg",
            "width": 24,
            "height": 24,
            "alt": "*"
        },
        {
            "type": "field_input",
            "name": "STRUCT_NAME",
            "text": "MyStruct"
        }
    ],
    "output": "Expression",
    "colour": ENTRY_COLORS.VARIABLE,
    "mutator": "struct_constructor_mutator", // 아래에서 등록할 Mutator 이름 연결
    "tooltip": "톱니바퀴를 눌러 인자(Argument) 개수를 조절하세요.",
    "helpUrl": ""
};

// 3. [JSON] 뮤테이터 팝업 내부용 블록들
const structMutatorContainer = {
    "type": "struct_mutator_container",
    "message0": "생성자 인자",
    "nextStatement": null,
    "colour": ENTRY_COLORS.VARIABLE,
    "enableContextMenu": false
};

const structMutatorItem = {
    "type": "struct_mutator_item",
    "message0": "항목",
    "previousStatement": null,
    "nextStatement": null,
    "colour": ENTRY_COLORS.VARIABLE,
    "enableContextMenu": false
};
const structDefinition = {
    "type": "struct_definition",
    "message0": "%1 구조체 정의하기 이름: %2 %3 멤버: %4",
    "args0": [
      {
        "type": "field_image",
        "src": "images/variable_icon.svg",
        "width": 24,
        "height": 24,
        "alt": "*",
      },
      {
        "type": "field_input",
        "name": "NAME",
        "text": "MyStruct"
      },
      { "type": "input_dummy" },
      {
        "type": "input_statement",
        "name": "MEMBERS",
        "check": "StructField"
      }
    ],
    "colour": ENTRY_COLORS.VARIABLE,
    "tooltip": "새로운 구조체 타입을 정의합니다.",
    "helpUrl": ""
};

const structField = {
    "type": "struct_field",
    "message0": "%1 멤버 추가 타입: %2 이름: %3",
    "args0": [
        {
            "type": "field_image",
            "src": "images/variable_icon.svg",
            "width": 15,
            "height": 15,
            "alt": "*",
        },
        {
            "type": "field_dropdown",
            "name": "DATA_TYPE",
            "options": DATA_TYPE_OPTIONS // 상단에 정의된 옵션 사용
        },
        {
            "type": "field_input",
            "name": "NAME",
            "text": "member_name"
        }
    ],
    "previousStatement": "StructField",
    "nextStatement": "StructField",
    "colour": ENTRY_COLORS.VARIABLE,
    "tooltip": "구조체나 유니폼 블록 안에 변수를 추가합니다.",
    "helpUrl": ""
};
const uniformBlockdefinition = {
  "type": "uniform_block_definition",
  "message0": "%1 유니폼 블록 %2 인스턴스 이름 %3 바인딩 %4 메모리 %5 멤버 정의하기\n%6",
  "args0":[
    {
      "type": "field_image",
      "src": "images/variable_icon.svg", // 적절한 아이콘 경로
      "width": 24,
      "height": 24,
      "alt": "*",
    },
    {
      "type": "field_input",
      "name": "BLOCK_NAME",
      "text": "MyBlock"
    },
    {
      "type": "field_input",
      "name": "INSTANCE_NAME",
      "text": "myInstance"
    },
    {
      "type": "field_number",
      "name": "BINDING",
      "value":0,
      "min":0
    },
    {
      "type": "field_dropdown",
      "name": "MEMORY",
      "options": [
        ["std140(권장)", "Std140"],
        ["Shared","Shared"],
        ["Packed","Packed"]
      ]
    },
    {
      "type":"input_statement",
      "name":"MEMBERS",
      "check":"StructField"
    }
  ],
  "colour": ENTRY_COLORS.VARIABLE,
  "tooltip": "여러 유니폼 변수를 묶어서 블록으로 정의합니다.",
  "helpUrl": ""
}
const preprocessorDefine = {
  "type":"preprocessor_define",
  "message0":"%1 전처리기 %2 의 값 %3 정의하기",
  "args0":[
    {
      "type":"field_image",
      "src":"images/variable_icon.svg",
      "width":24,
      "height":24,
      "alt":"*",
    },
    {
      "type":"field_input",
      "name":"NAME",
      "text": "MY_DEFINE"
    },
    {
      "type":"field_input",
      "name":"VALUE",
      "text":""
    }
  ],
  "colour":ENTRY_COLORS.VARIABLE,
  "tooltip":"컴파일러 의 전처리기 정의를 추가합니다.",
  "helpUrl":""  
}
const timeGetter = {
  "type":"time_getter",
  "message0":"시간 가져오기",
  "output":"Expression",
  "colour":ENTRY_COLORS.VARIABLE,
  "tooltip":"시간 을 가져옵니다.",
  "helpUrl":""
}
export const blocks = Blockly.common.createBlockDefinitionsFromJsonArray([
    variableDeclaration,
    structVariableDeclaration,
    preprocessorDefine,
    assignment,
    globalVariable,
    uniformBlockdefinition,
    timeGetter,
    structMemberAccess,
    structConstructor,
    structMutatorContainer,
    structMutatorItem,
    structDefinition,
    structField,
]);

// =========================================================
// Mutator 로직 등록 (JSON으로는 구현 불가능한 부분)
// =========================================================
const structConstructorMutator = {
    mutationToDom: function() {
        const container = Blockly.utils.xml.createElement('mutation');
        container.setAttribute('items', this.itemCount_);
        return container;
    },
    domToMutation: function(xmlElement) {
        this.itemCount_ = parseInt(xmlElement.getAttribute('items'), 10);
        this.updateShape_();
    },
    decompose: function(workspace) {
        const containerBlock = workspace.newBlock('struct_mutator_container');
        containerBlock.initSvg();
        let connection = containerBlock.getNextBlock() ? 
            containerBlock.getNextBlock().previousConnection : containerBlock.nextConnection;
            
        for (let i = 0; i < this.itemCount_; i++) {
            const itemBlock = workspace.newBlock('struct_mutator_item');
            itemBlock.initSvg();
            connection.connect(itemBlock.previousConnection);
            connection = itemBlock.nextConnection;
        }
        return containerBlock;
    },
    compose: function(containerBlock) {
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
    updateShape_: function() {
        // 기존 입력 제거
        let i = 0;
        while (this.getInput('ARG' + i)) {
            this.removeInput('ARG' + i);
            i++;
        }
        // 입력 재생성
        for (i = 0; i < this.itemCount_; i++) {
            const input = this.appendValueInput('ARG' + i);
            if (i === 0) {
                input.appendField("인자");
            }
        }
    },
    saveExtraState: function() {
        return { 'itemCount': this.itemCount_ };
    },
    loadExtraState: function(state) {
        this.itemCount_ = state['itemCount'];
        this.updateShape_();
    }
};

// Blockly에 Mutator 등록 (이름: "struct_constructor_mutator")
if (!Blockly.Extensions.isRegistered('struct_constructor_mutator')) {
    Blockly.Extensions.registerMutator(
        'struct_constructor_mutator',
        structConstructorMutator,
        function() { this.itemCount_ = 0; }, // Helper function
        ['struct_mutator_item'] // Block types allowed in the mutator
    );
}