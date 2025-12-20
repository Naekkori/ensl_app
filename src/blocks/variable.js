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

// 1. 구조체 정의 블록 (껍데기)
const structDefinition = {
    "type": "struct_definition",
    "message0": "구조체 정의하기 %1 이름: %2 %3 멤버: %4",
    "args0": [
      {
        "type": "field_image",
        "src": "images/variable_icon.svg", // 적절한 아이콘 경로
        "width": 24,
        "height": 24,
        "alt": "*",
      },
      {
        "type": "field_input",
        "name": "NAME",
        "text": "MyStruct"
      },
      {
        "type": "input_dummy"
      },
      {
        "type": "input_statement",
        "name": "MEMBERS",
        "check": "StructField" // [중요] "StructField" 타입의 블록만 끼울 수 있음
      }
    ],
    "colour": ENTRY_COLORS.VARIABLE,
    "tooltip": "새로운 구조체 타입을 정의합니다.",
    "helpUrl": ""
};
const uniformBlockdefinition = {
  "type": "uniform_block_definition",
  "message0": "유니폼 블록 정의하기 %1 블록 이름 %2 인스턴스 이름 %3 바인딩 %4 메모리 %5 멤버 %6",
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
        ["std140(권장)", "std140"],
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
// 2. 구조체 멤버(필드) 블록 (알맹이)
const structField = {
    "type": "struct_field",
    "message0": "멤버 추가 %1 타입: %2 이름: %3",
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
            "options": [ // DATA_TYPE_OPTIONS 상수가 있다면 그것을 사용하세요
                ["실수 (Float)", "Float"],
                ["정수 (Int)", "Int"],
                ["벡터2 (Vec2)", "Vec2"],
                ["벡터3 (Vec3)", "Vec3"],
                ["벡터4 (Vec4)", "Vec4"],
                ["행렬4 (Mat4)", "Mat4"],
                ["텍스쳐 (Sampler2D)", "Sampler2D"]
            ]
        },
        {
            "type": "field_input",
            "name": "NAME",
            "text": "member_name"
        }
    ],
    "previousStatement": "StructField", // [중요] 위아래 연결 타입을 StructField로 제한
    "nextStatement": "StructField",
    "colour": ENTRY_COLORS.VARIABLE, // 조금 더 연한 색을 써도 좋습니다.
    "tooltip": "구조체 안에 들어갈 변수를 정의합니다.",
    "helpUrl": ""
};
const timeGetter = {
  "type":"time_getter",
  "message0":"시간 가져오기",
  "output":"Expression",
  "colour":ENTRY_COLORS.VARIABLE,
  "tooltip":"시간 을 가져옵니다.",
  "helpUrl":""
}
const vector_component_access= {
  "type": "vector_component_access",
  "message0": "%1 . %2",
  "args0": [
    {
      "type": "input_value",
      "name": "VECTOR",
      "check": "Expression"
    },
    {
      "type": "field_dropdown",
      "name": "COMPONENT",
      "options": [
        ["x", "x"],
        ["y", "y"],
        ["z", "z"],
        ["w", "w"],
      ]
    }
  ],
  "output": "Expression",
  "inputsInline": true,
  "colour": ENTRY_COLORS.VARIABLE,
  "tooltip": "벡터의 성분에 접근합니다 (예: .x, .y).",
  "helpUrl": ""
}
export const blocks = Blockly.common.createBlockDefinitionsFromJsonArray([
    variableDeclaration,
    assignment,
    globalVariable,
    structDefinition,
    structField,
    uniformBlockdefinition,
    timeGetter,
    vector_component_access,
]);