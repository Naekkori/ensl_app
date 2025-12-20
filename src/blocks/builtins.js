import * as Blockly from 'blockly/core';

const blocksArray = [
    {
        "type": "gl_fragcoord_getter",
        "message0": "현재픽셀 의 좌표",
        "output": "Expression",
        "colour": 290,
        "tooltip": "현재 픽셀의 좌표 (x, y, z, 1/w)",
        "helpUrl": "https://www.khronos.org/registry/OpenGL-Refpages/gl4/html/gl_FragCoord.xhtml"
    },
    {
        "type": "out_color_getter",
        "message0": "출력 색상 (Output Color)",
        "output": "Expression",
        "colour": 290,
        "tooltip": "프래그먼트 셰이더의 출력 색상 변수입니다 (_k_out_color)",
        "helpUrl": ""
    }
];

export const blocks = Blockly.common.createBlockDefinitionsFromJsonArray(blocksArray);