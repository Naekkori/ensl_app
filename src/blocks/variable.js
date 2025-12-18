import * as Blockly from 'blockly/core';
import {ENTRY_COLORS} from '../theme/entry_colors';
import { colour } from 'blockly/blocks';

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
      "options": [
        ["정수", "Int"],
        ["실수", "Float"],
        ["벡터2","Vec2"],
        ["벡터3","Vec3"],
        ["벡터4","Vec4"],
      ]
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
  "tooltip": "새로운 변수를 할당합니다.",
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
  "tooltip": "변수에 값을 할당합니다.",
  "helpUrl": ""
};

const globalVariable = {
    "type": "global_variable",
    "message0": "%1 전역 변수 %2 정밀도 %3 타입 %4 이름 %5 선언하기",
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
                ["모두같은값","Uniform"],
                ["입력 변수","In"],
                ["출력 변수", "Out"],
                ["상수","Const"]
            ]
        },
        {
            "type": "field_dropdown",
            "name": "PRECISION",
            "options": [
                ["기본","Default"],
                ["높음","High"],
                ["중간","Medium"],
                ["낮음","Low"],
            ]
        },
         {
            "type": "field_dropdown",
            "name": "DATA_TYPE",
            "options": [
                ["정수","Int"],
                ["실수","Float"],
                ["벡터2","Vec2"],
                ["벡터3","Vec3"],
                ["벡터4","Vec4"],
                ["행렬4","Mat4"],
                ["텍스쳐","Sampler2D"],
            ]
        },
        {
            "type": "field_input",
            "name": "NAME",
            "text": "전역변수1"
        },
    ],
    "colour": ENTRY_COLORS.VARIABLE,
    "tooltip":"셰이더프로그램 의 전역 변수를 정의합니다.",
    "helpUrl": ""
};
const struct_assingment = {
    "type": "struct_assignment",
    "message0": "%1 구조체 정의하기\n인자들 %2",
    "args0": [
      {
        "type": "field_input",
        "name": "STRU_NAME",
        "text": "구조체이름"
      },
      {
        "type": "input_statement",
        "name": "STATEMENTS",
        "check": "Statement"
      }
    ],
    "colour": ENTRY_COLORS.VARIABLE,
    "tooltip":"셰이더프로그램 의 구조체를 정의합니다.",
    "helpUrl": ""
}

export const blocks = Blockly.common.createBlockDefinitionsFromJsonArray([
    variableDeclaration,
    assignment,
    globalVariable,
    struct_assingment,
]);
