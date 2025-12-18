import * as Blockly from "blockly/core";
import {ENTRY_COLORS} from '../theme/entry_colors';

const mainFunction = {
    "type": "main_function",
    "message0": "%1 셰이더 타입 %2 프로그램 이 시작할때\n%3",
    "args0":[
        {
            "type": "field_image",
            "src": "images/start_icon.svg",
            "width": 24,
            "height": 24,
            "alt": "*",
        },
        {
            "type": "field_dropdown",
            "name": "SHADER_TYPE", // JSON 생성시 shader_type 필드로 사용
            "options": [
                ["프래그먼트 (Fragment)", "Fragment"],
                ["버텍스 (Vertex)", "Vertex"]
            ]
        },
        {
            "type": "input_statement",
            "name": "BODY",
            "check": "Statement",
        }
    ],
    "colour": ENTRY_COLORS.START,
    "tooltip": "셰이더 프로그램의 진입점(main 함수)입니다.",
    "helpUrl":""
};

export const blocks = Blockly.common.createBlockDefinitionsFromJsonArray([
    mainFunction
]);