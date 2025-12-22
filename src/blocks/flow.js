import * as Blockly from 'blockly/core';
import { ENTRY_COLORS } from '../theme/entry_colors';

const IFStatement = {
    "type": "if_statement",
    "message0": "%1 만약 %2 이라면\n%3",
    "args0": [
        {
            "type": "field_image",
            "src": "images/block_icon/flow_icon.svg",
            "width": 24,
            "height": 24,
            "alt": "*",
        },
        {
            "type": "input_value",
            "name": "CONDITION",
            "check": "Boolean"
        },
        {
            "type": "input_statement",
            "name": "THEN",
            "check": "Statement"
        }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": ENTRY_COLORS.FLOW,
    "tooltip":"조건문 입니다, 조건을 만족하면 실행합니다.",
    "helpUrl":"",
};

const ELSEIFStatement = {
    "type": "elseif_statement",
    "message0": "%1 만약 %2 이라면\n%3아니면%4",
    "args0": [
        {
            "type": "field_image",
            "src": "images/block_icon/flow_icon.svg",
            "width": 24,
            "height": 24,
            "alt": "*",
        },
        {
            type: "input_value",
            name: "CONDITION",
            check: "Boolean"
        },
        {
            type: "input_statement",
            name: "THEN",
            check: "Statement"
        },
        {
            type: "input_statement",
            name: "ELSE",
            check: "Statement"
        }
    ],
    previousStatement: null,
    nextStatement: null,
    colour: ENTRY_COLORS.FLOW,
    tooltip: "조건을 만족하면 첫번째 블럭묶음이 실행되고, 만족하지못하면 두번째 블럭묶음이 실행됩니다.",
    helpUrl: "",
};
export const blocks = Blockly.common.createBlockDefinitionsFromJsonArray([
    IFStatement,
    ELSEIFStatement,
]);