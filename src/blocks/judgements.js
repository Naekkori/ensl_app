import * as Blockly from 'blockly/core';
import { ENTRY_COLORS } from '../theme/entry_colors';
const literalBool = {
  "type": "literal_bool",
  "message0": "%1 (불리언)",
  "args0": [
    { "type": "field_dropdown", "name": "VALUE", "options": [["참", "True"], ["거짓", "False"]] }
  ],
  "output": "Expression",
  "colour": ENTRY_COLORS.JUDGE,
  "tooltip": "불리언(Bool) 값입니다.",
  "helpUrl": ""
};
const LogicCompare = {
  "type": "logic_compare",
  "message0": "%1 %2 %3",
  "args0":[
    {
      "type":"input_value",
      "name":"LEFT",
      "check":"Expression"
    },
    {
      "type":"field_dropdown",
      "name":"OP",
      "options":[
        ["같다 (==)", "Equal"],
        ["아니다 (!=)", "NotEqual"],
        ["작다 (<)", "LessThan"],
        ["크다 (>)", "GreaterThan"],
        ["작거나 같다 (<=)", "LessThanOrEqual"],
        ["크거나 같다 (>=)", "GreaterThanOrEqual"]
      ]
    },
    {
      "type":"input_value",
      "name":"RIGHT",
      "check":"Expression"
    }
  ],
  "inputsInline": true,
  "output": "Boolean",
  "colour": ENTRY_COLORS.JUDGE,
  "tooltip":"두 값을 비교하여 참 또는 거짓 을 반환합니다.",
  "helpUrl": ""
}
const LogicOperation = {
  "type": "logic_operation",
  "message0": "%1 %2 %3",
  "args0":[
    {
      "type":"input_value",
      "name":"LEFT",
      "check":"Boolean"
    },
    {
      "type":"field_dropdown",
      "name":"OP",
      "options":[
        ["그리고 (And)", "LogicalAnd"],
        ["또는 (Or)", "LogicalOr"]
      ]
    },
    {
      "type":"input_value",
      "name":"RIGHT",
      "check":"Boolean"
    }
  ],
  "inputsInline":true,
  "output": "Boolean",
  "colour": ENTRY_COLORS.JUDGE,
  "tooltip":"두 조건의 논리연산을 수행합니다.",
  "helpUrl": ""
}
const LogicNegative = {
  "type": "logic_negate",
  "message0": "%1 이가 아니다",
  "args0":[
    {
      "type":"input_value",
      "name":"BOOL",
      "check":"Boolean"
    }
  ],
  "output": "Boolean",
  "colour": ENTRY_COLORS.JUDGE,
  "tooltip":"참을 거짓으로, 거짓을 참으로 변환합니다.",
  "helpUrl": ""
};
export const blocks = Blockly.common.createBlockDefinitionsFromJsonArray([
  literalBool,
  LogicCompare,
  LogicOperation,
  LogicNegative
]);