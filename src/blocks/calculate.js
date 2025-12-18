import * as Blockly from 'blockly/core';
import {ENTRY_COLORS} from '../theme/entry_colors';

const literalFloat = {
  "type": "literal_float",
  "message0": "%1",
  "args0": [
    {
      "type": "field_number",
      "name": "NUM",
      "value": 0
    }
  ],
  "output": "Expression",
  "colour": ENTRY_COLORS.CALC,
  "tooltip": "A float literal value.",
  "helpUrl": ""
};

const binaryOperation = {
  "type": "binary_operation",
  "message0": "%1 %2 %3 %4",
  "args0": [
    {
        "type": "field_image",
        "src": "images/calc_icon.svg",
        "width": 24,
        "height": 24,
        "alt": "*",
    },
    {
      "type": "input_value",
      "name": "LEFT",
      "check": "Expression"
    },
    {
      "type": "field_dropdown",
      "name": "OP",
      "options": [
        ["+", "Add"],
        ["-", "Subtract"],
        ["*", "Multiply"],
        ["/", "Divide"],
        //여기 주석친곳은 논리(판단)블럭 으로 갑니다.
        /*
        ["==", "Equals"],
        ["!=", "NotEquals"],
        [">", "GreaterThan"],
        ["<", "LessThan"],
        [">=", "GreaterThanEquals"],
        ["<=", "LessThanEquals"],
        ["&&", "And"],
        ["||", "Or"],*/
      ]
    },
    {
      "type": "input_value",
      "name": "RIGHT",
      "check": "Expression"
    }
  ],
  "output": "Expression",
  "inputsInline": true,
  "colour": ENTRY_COLORS.CALC,
  "tooltip": "이항 연산 (덧셈, 뺄셈, 곱셈, 나눗셈 등).",
  "helpUrl": ""
};

export const blocks = Blockly.common.createBlockDefinitionsFromJsonArray([
  literalFloat,
  binaryOperation,
]);
