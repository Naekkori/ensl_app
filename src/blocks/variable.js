import * as Blockly from 'blockly/core';
import {ENTRY_COLORS} from '../theme/entry_colors';

// 공통으로 사용할 데이터 타입 목록 (ES 3.0 대응)
const DATA_TYPE_OPTIONS = [
    ["실수 (Float)", "Float"],
    ["정수 (Int)", "Int"],
    ["양의 정수 (Uint)", "Uint"], // 추가
    ["참/거짓 (Bool)", "Bool"],   // 추가
    ["벡터2 (Vec2)", "Vec2"],
    ["벡터3 (Vec3)", "Vec3"],
    ["벡터4 (Vec4)", "Vec4"],
    // 필요하다면 IVec, UVec, BVec도 추가 가능
    ["행렬2 (Mat2)", "Mat2"],     // 추가
    ["행렬3 (Mat3)", "Mat3"],     // 추가
    ["행렬4 (Mat4)", "Mat4"],
    ["텍스쳐2D (Sampler2D)", "Sampler2D"],
    ["큐브맵 (SamplerCube)", "SamplerCube"] // 추가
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

const struct_assingment = {
    "type": "struct_assignment",
    "message0": "%1 구조체 정의하기\n이름: %2\n멤버: %3",
    "args0": [
      {
        "type": "field_image",
        "src": "images/variable_icon.svg", // 아이콘 추가 추천
        "width": 24,
        "height": 24,
        "alt": "*",
      },
      {
        "type": "field_input",
        "name": "STRU_NAME",
        "text": "MyStruct"
      },
      {
        "type": "input_statement",
        "name": "STATEMENTS",
        "check": "StructField" // 일반 Statement와 구분하는 것이 좋습니다
      }
    ],
    "colour": ENTRY_COLORS.VARIABLE,
    "tooltip":"사용자 정의 구조체를 만듭니다.",
    "helpUrl": ""
}

export const blocks = Blockly.common.createBlockDefinitionsFromJsonArray([
    variableDeclaration,
    assignment,
    globalVariable,
    struct_assingment,
]);