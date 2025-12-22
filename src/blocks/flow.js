import * as Blockly from 'blockly/core';

const IFStatement = {
    "type": "if_statement",
    "message0": "%1 만약 %2\n%3",
    "args0": [
        {
            "type": "field_image",
            "src": "images/if_icon.svg",
            "width": 24,
            "height": 24,
            "alt": "*",
        },
        {
            "type": "input_value",
            "name": "CONDITION",
            "check": "Expression"
        },
        {
            "type": "input_statement",
            "name": "THEN",
            "check": "Statement"
        }
    ],
    "tooltip":"조건문 입니다, 조건을 만족하면 실행합니다.",
    "helpUrl":"",
};

const ELSEIFStatement = {
    "type": "elseif_statement",
    "message0": "%1 만약 %2\n%3\n그리고%4",
    "args0": [
        {
            "type": "field_image",
            "src": "images/if_icon.svg",
            "width": 24,
            "height": 24,
            "alt": "*",
        },
        {
            type: "input_value",
            name: "CONDITION",
            check: "Expression"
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
    ]
};
export const blocks = Blockly.common.createBlockDefinitionsFromJsonArray([
    IFStatement,
    ELSEIFStatement,
]);