import * as Blockly from "blockly/core";
import {ENTRY_COLORS} from '../theme/entry_colors';

const mainFunction = {
    "type": "main_function",
    "message0": "%1 셰이더프로그램 이 시작할때\n%2",
    "args0":[
        {
            "type": "field_image",
            "src": "images/start_icon.svg",
            "width": 24,
            "height": 24,
            "alt": "*",
        },
        {
            "type": "input_statement",
            "name": "BODY",
            "check": "Statement",
        }
    ],
    "colour": ENTRY_COLORS.START,
    "tooltip": "셰이더프로그램 의 시작점 입니다.",
    "helpUrl":""
};

export const blocks = Blockly.common.createBlockDefinitionsFromJsonArray([
    mainFunction
]);