import * as Blockly from 'blockly/core';
import { ENTRY_COLORS } from '../theme/entry_colors';

// 1. 텍스처 샘플링 (texture 함수)
const textureSampler = {
    "type": "texture_sampler",
    "message0": "%1 텍스처 %2 의 좌표 %3 색상 가져오기",
    "args0": [
        {
            "type": "field_image",
            "src": "images/block_icon/brush_icon.svg", // 아이콘 경로 확인 필요
            "width": 24,
            "height": 24, // [수정] 2 -> 24 (오타 수정)
            "alt": "*",
        },
        {
            "type": "input_value",
            "name": "SAMPLER",
            "check": "Expression" // Sampler2D 타입 변수가 들어옴
        },
        {
            "type": "input_value",
            "name": "UV",
            "check": "Expression" // Vec2 좌표가 들어옴
        },
    ],
    "colour": ENTRY_COLORS.BRUSH, // BRUSH 색상 상수가 없다면 CALC 등으로 대체
    "output": "Expression",
    "inputsInline": true,
    "tooltip": "텍스처에서 특정 좌표(UV)의 색상(RGBA)을 가져옵니다.",
    "helpUrl": ""
};

// 2. 텍스처 변수 가져오기 (엔진 내장 텍스처용)
const getTexture = {
    "type": "get_texture",
    "message0": "%1 텍스처 %2",
    "args0": [
        {
            "type": "field_image",
            "src": "images/block_icon/brush_icon.svg",
            "width": 24,
            "height": 24,
            "alt": "*",
        },
        {
            "type": "field_dropdown",
            "name": "TEX_NAME",
            "options": [
                ["기본 텍스처 (u_texture)", "u_texture"],
                ["배경 텍스처 (u_background)", "u_background"],
                ["노이즈 텍스처 (u_noise)", "u_noise"]
            ]
        }
    ],
    "colour": ENTRY_COLORS.BRUSH,
    "output": "Expression",
    "tooltip": "사용할 텍스처 변수를 선택합니다.",
    "helpUrl": ""
};
const perlinNoise = {
    "type": "perlin_noise",
    "message0": "%1 펄린 노이즈 %2",
    "args0": [
        {
            "type": "field_image",
            "src": "images/block_icon/brush_icon.svg",
            "width": 24,
            "height": 24,
            "alt": "*",
        },
        {
            "type": "input_value",
            "name": "UV",
            "check": "Expression"
        }
    ],
    "colour": ENTRY_COLORS.BRUSH,
    "output": "Expression",
    "tooltip": "펄린 노이즈를 생성합니다.",
    "helpUrl": ""
}
const fbmNoise = {
    "type": "fbm_noise",
    "message0": "%1 부드러운 펄린 노이즈 %2",
    "args0": [
        {
            "type": "field_image",
            "src": "images/block_icon/brush_icon.svg",
            "width": 24,
            "height": 24,
            "alt": "*",
        },
        {
            "type": "input_value",
            "name": "UV",
            "check": "Expression"
        }
    ],
    "colour": ENTRY_COLORS.BRUSH,
    "output": "Expression",
    "tooltip": "부드러운 펄린 노이즈를 생성합니다.",
    "helpUrl": ""
}
const simpleXNoise = {
    "type": "simple_x_noise",
    "message0": "%1 단순한 노이즈 %2",
    "args0": [
        {
            "type": "field_image",
            "src": "images/block_icon/brush_icon.svg",
            "width": 24,
            "height": 24,
            "alt": "*",
        },
        {
            "type": "input_value",
            "name": "UV",
            "check": "Expression"
        }
    ],
    "colour": ENTRY_COLORS.BRUSH,
    "output": "Expression",
    "tooltip": "단순한 노이즈를 생성합니다.",
    "helpUrl": ""
}
const randomNoise = {
    "type": "random_noise",
    "message0": "%1 랜덤 노이즈 %2",
    "args0": [
        {
            "type": "field_image",
            "src": "images/block_icon/brush_icon.svg",
            "width": 24,
            "height": 24,
            "alt": "*",
        },
        {
            "type": "input_value",
            "name": "UV",
            "check": "Expression"
        }
    ],
    "colour": ENTRY_COLORS.BRUSH,
    "output": "Expression",
    "tooltip": "랜덤 노이즈를 생성합니다.",
    "helpUrl": ""
}
export const blocks = Blockly.common.createBlockDefinitionsFromJsonArray([
    textureSampler,
    getTexture,
    perlinNoise,
    fbmNoise,
    simpleXNoise,
    randomNoise,
]);