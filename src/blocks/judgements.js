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

export const blocks = Blockly.common.createBlockDefinitionsFromJsonArray([
  literalBool,
]);