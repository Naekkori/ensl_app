import * as Blockly from 'blockly/core';
import { ENTRY_COLORS } from '../theme/entry_colors';

const literalFloat = {
  "type": "literal_float",
  "message0": "%1 (실수)",
  "args0": [
    {
      "type": "field_number",
      "name": "NUM",
      "value": 0.0,
    }
  ],
  "output": "Expression",
  "colour": ENTRY_COLORS.CALC,
  "tooltip": "실수(Float) 값입니다.",
  "helpUrl": ""
};

// Int, Bool, Uint 리터럴 블록도 필요할 수 있습니다.
const literalInt = {
  "type": "literal_int",
  "message0": "%1 (정수)",
  "args0": [
    { "type": "field_number", "name": "NUM", "value": 0, "precision": 1 }
  ],
  "output": ["Expression", "Integer"],
  "colour": ENTRY_COLORS.CALC,
  "tooltip": "정수(Int) 값입니다.",
  "helpUrl": ""
};
const literalUint = {
  "type": "literal_uint",
  "message0": "%1 (부호없는 정수)",
  "args0": [
    { "type": "field_number", "name": "NUM", "value": 0, "precision": 1 }
  ],
  "output": ["Expression", "Integer"],
  "colour": ENTRY_COLORS.CALC,
  "tooltip": "부호없는 정수(Uint) 값입니다.",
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
        // 산술
        ["+ (더하기)", "Add"],
        ["- (빼기)", "Subtract"],
        ["* (곱하기)", "Multiply"],
        ["/ (나누기)", "Divide"],
        ["% (나머지)", "Modulus"], // 추가됨

        // 비트 연산 (ES 3.0)
        ["& (비트 AND)", "BitwiseAnd"],
        ["| (비트 OR)", "BitwiseOr"],
        ["^ (비트 XOR)", "BitwiseXor"],
        ["<< (왼쪽 시프트)", "LeftShift"],
        [">> (오른쪽 시프트)", "RightShift"],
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
  "tooltip": "두 값에 대해 연산을 수행합니다 (산술 및 비트 연산).",
  "helpUrl": ""
};
const vec2Constrcutor = {
  "type": "vec2_constructor",
  "message0": "%1 백터2 생성 (%2, %3)",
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
      "name": "X",
      "check": "Expression"
    },
    {
      "type": "input_value",
      "name": "Y",
      "check": "Expression"
    }
  ],
  "output": "Expression",
  "colour": ENTRY_COLORS.CALC,
  "tooltip": "백터를 생성합니다.",
  "helpUrl": ""
}
const singleVecsConstructor = {
  "type": "single_vecs_constructor",
  "message0": "%1 %2 (%3)",
  "args0": [
    {
      "type": "field_image",
      "src": "images/calc_icon.svg",
      "width": 24,
      "height": 24,
      "alt": "*",
    },
    {
      "type": "field_dropdown",
      "name": "VEC",
      "options": [
        ["백터2 생성", "Vec2"],
        ["백터3 생성", "Vec3"],
        ["백터4 생성", "Vec4"]
      ]
    },
    {
      "type": "input_value",
      "name": "VEC_INPUT",
      "check": "Expression"
    }
  ],
  "inputsInline": true,
  "colour": ENTRY_COLORS.CALC,
  "output": "Expression",
  "tooltip": "백터를 생성합니다.",
  "helpUrl": ""
};
const vec3Constructor = {
  "type": "vec3_constructor",
  "message0": "%1 백터3 생성 (%2, %3, %4)",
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
      "name": "X",
      "check": "Expression"
    },
    {
      "type": "input_value",
      "name": "Y",
      "check": "Expression"
    },
    {
      "type": "input_value",
      "name": "Z",
      "check": "Expression"
    }
  ],
  "output": "Expression",
  "colour": ENTRY_COLORS.CALC,
  "tooltip": "백터를 생성합니다.",
  "helpUrl": ""
}

const vec4Constructor = {
  "type": "vec4_constructor",
  "message0": "%1 백터4 생성 (%2, %3, %4, %5)",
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
      "name": "X",
      "check": "Expression"
    },
    {
      "type": "input_value",
      "name": "Y",
      "check": "Expression"
    },
    {
      "type": "input_value",
      "name": "Z",
      "check": "Expression"
    },
    {
      "type": "input_value",
      "name": "W",
      "check": "Expression"
    }
  ],
  "output": "Expression",
  "colour": ENTRY_COLORS.CALC,
  "tooltip": "백터를 생성합니다.",
  "helpUrl": ""
};
const mat2Constructor = {
  "type": "mat2_constructor",
  "message0": "%1 행렬2 생성 (열1 %2, 열2 %3)",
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
      "name": "C0",
      "check": "Expression"
    },
    {
      "type": "input_value",
      "name": "C1",
      "check": "Expression"
    }
  ],
  "output": "Expression",
  "colour": ENTRY_COLORS.CALC,
  "tooltip": "2x2 행렬을 생성합니다 (두 개의 열 벡터).",
  "helpUrl": ""
};
const mat3Constructor = {
  "type": "mat3_constructor",
  "message0": "%1 행렬3 생성 (열1 %2, 열2 %3, 열3 %4)",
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
      "name": "C0",
      "check": "Expression"
    },
    {
      "type": "input_value",
      "name": "C1",
      "check": "Expression"
    },
    {
      "type": "input_value",
      "name": "C2",
      "check": "Expression"
    }
  ],
  "output": "Expression",
  "colour": ENTRY_COLORS.CALC,
  "tooltip": "3x3 행렬을 생성합니다 (세 개의 열 벡터).",
  "helpUrl": ""
};
const mat4Constructor = {
  "type": "mat4_constructor",
  "message0": "%1 행렬4 생성 (열1 %2, 열2 %3, 열3 %4, 열4 %5)",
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
      "name": "C0",
      "check": "Expression"
    },
    {
      "type": "input_value",
      "name": "C1",
      "check": "Expression"
    },
    {
      "type": "input_value",
      "name": "C2",
      "check": "Expression"
    },
    {
      "type": "input_value",
      "name": "C3",
      "check": "Expression"
    }
  ],
  "output": "Expression",
  "colour": ENTRY_COLORS.CALC,
  "tooltip": "4x4 행렬을 생성합니다 (네 개의 열 벡터).",
  "helpUrl": ""
};
const mat2ElementsConstructor = {
  "type": "mat2_elements_constructor",
  "message0": "%1 행렬2 요소 생성\n%2 %3\n%4 %5",
  "args0": [
    { "type": "field_image", "src": "images/calc_icon.svg", "width": 24, "height": 24, "alt": "*" },
    { "type": "input_value", "name": "E0", "check": "Expression" },
    { "type": "input_value", "name": "E1", "check": "Expression" },
    { "type": "input_value", "name": "E2", "check": "Expression" },
    { "type": "input_value", "name": "E3", "check": "Expression" }
  ],
  "output": "Expression",
  "colour": ENTRY_COLORS.CALC,
  "inputsInline": true,
  "tooltip": "2x2 행렬을 요소(Float)별로 생성합니다. (열 우선 순서)",
  "helpUrl": ""
};
const mat3ElementsConstructor = {
  "type": "mat3_elements_constructor",
  "message0": "%1 행렬3 요소 생성\n%2 %3 %4\n%5 %6 %7\n%8 %9 %10",
  "args0": [
    { "type": "field_image", "src": "images/calc_icon.svg", "width": 24, "height": 24, "alt": "*" },
    { "type": "input_value", "name": "E0", "check": "Expression" },
    { "type": "input_value", "name": "E1", "check": "Expression" },
    { "type": "input_value", "name": "E2", "check": "Expression" },
    { "type": "input_value", "name": "E3", "check": "Expression" },
    { "type": "input_value", "name": "E4", "check": "Expression" },
    { "type": "input_value", "name": "E5", "check": "Expression" },
    { "type": "input_value", "name": "E6", "check": "Expression" },
    { "type": "input_value", "name": "E7", "check": "Expression" },
    { "type": "input_value", "name": "E8", "check": "Expression" }
  ],
  "output": "Expression",
  "colour": ENTRY_COLORS.CALC,
  "inputsInline": true,
  "tooltip": "3x3 행렬을 요소(Float)별로 생성합니다. (열 우선 순서)",
  "helpUrl": ""
};
const mat4ElementsConstructor = {
  "type": "mat4_elements_constructor",
  "message0": "%1 행렬4 요소 생성\n%2 %3 %4 %5\n%6 %7 %8 %9\n%10 %11 %12 %13\n%14 %15 %16 %17",
  "args0": [
    { "type": "field_image", "src": "images/calc_icon.svg", "width": 24, "height": 24, "alt": "*" },
    { "type": "input_value", "name": "E0", "check": "Expression" },
    { "type": "input_value", "name": "E1", "check": "Expression" },
    { "type": "input_value", "name": "E2", "check": "Expression" },
    { "type": "input_value", "name": "E3", "check": "Expression" },
    { "type": "input_value", "name": "E4", "check": "Expression" },
    { "type": "input_value", "name": "E5", "check": "Expression" },
    { "type": "input_value", "name": "E6", "check": "Expression" },
    { "type": "input_value", "name": "E7", "check": "Expression" },
    { "type": "input_value", "name": "E8", "check": "Expression" },
    { "type": "input_value", "name": "E9", "check": "Expression" },
    { "type": "input_value", "name": "E10", "check": "Expression" },
    { "type": "input_value", "name": "E11", "check": "Expression" },
    { "type": "input_value", "name": "E12", "check": "Expression" },
    { "type": "input_value", "name": "E13", "check": "Expression" },
    { "type": "input_value", "name": "E14", "check": "Expression" },
    { "type": "input_value", "name": "E15", "check": "Expression" }
  ],
  "output": "Expression",
  "colour": ENTRY_COLORS.CALC,
  "inputsInline": true,
  "tooltip": "4x4 행렬을 요소(Float)별로 생성합니다. (열 우선 순서)",
  "helpUrl": ""
};
const Color2vec4Constructor ={
  "type": "color2vec4_constructor",
  "message0": "%1 색상에서벡터4 생성 (%2, %3, %4, %5)",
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
      "name": "R",
      "check": "Expression"
    },
    {
      "type": "input_value",
      "name": "G",
      "check": "Expression"
    },
    {
      "type": "input_value",
      "name": "B",
      "check": "Expression"
    },
    {
      "type": "input_value",
      "name": "A",
      "check": "Expression",
    }
  ],
    "output": "Expression",
  "colour": ENTRY_COLORS.CALC,
  "tooltip": "색상범위 (R,G,B,A) 를 벡터4로 변환합니다. (0 ~ 255 -> 0.0 ~ 1.0)",
  "helpUrl": ""
};
/**
 * 셰이더 수학함수
 */
const math_common1 = {
  "type": "math_common1",
  "message0": "%1 %2 (%3)",
  "args0": [
    {
      "type": "field_image",
      "src": "images/calc_icon.svg",
      "width": 24,
      "height": 24,
      "alt": "*",
    },
    {
      "type": "field_dropdown",
      "name": "FUNC",
      "options": [
        ["sin (사인)", "Sin"],
        ["cos (코사인)", "Cos"],
        ["abs (절댓값)", "Abs"],
        ["sqrt (제곱근)", "Sqrt"],
        ["length (길이)", "Length"],
        ["normalize (정규화)", "Normalize"],
        ["floor (내림)", "Floor"],
        ["ceil (올림)", "Ceil"]
      ]
    },
    {
      "type": "input_value",
      "name": "ARG",
      "check": "Expression"
    }
  ],
  "output": "Expression",
  "colour": ENTRY_COLORS.CALC,
  "tooltip": "두 값에 대해 연산을 수행합니다 (산술 및 비트 연산).",
  "helpUrl": ""
};

const math_common2 = {
  "type": "math_common2",
  "message0": "%1 %2 (%3, %4)",
  "args0": [
    {
      "type": "field_image",
      "src": "images/calc_icon.svg",
      "width": 24,
      "height": 24,
      "alt": "*",
    },
    {
      "type": "field_dropdown",
      "name": "FUNC",
      "options": [
        ["pow (거듭제곱)", "Pow"],
        ["min (최소)", "Min"],
        ["max (최대)", "Max"],
        ["step (스텝)", "Step"],
        ["distance (거리)", "Distance"],
        ["dot (내적)", "Dot"],
        ["cross (외적)", "Cross"],
        ["mod (나머지)", "Mod"],
        ["fract (소수점)", "Fract"]
      ]
    },
    {
      "type": "input_value",
      "name": "ARG1",
      "check": "Expression"
    },
    {
      "type": "input_value",
      "name": "ARG2",
      "check": "Expression"
    }
  ],
  "output": "Expression",
  "colour": ENTRY_COLORS.CALC,
  "tooltip": "두 값에 대해 연산을 수행합니다 (산술 및 비트 연산).",
  "helpUrl": ""
};
const math_common3 = {
  "type": "math_common3",
  "message0": "%1 %2 (%3, %4, %5)",
  "args0": [
    {
      "type": "field_image",
      "src": "images/calc_icon.svg",
      "width": 24,
      "height": 24,
      "alt": "*",
    },
    {
      "type": "field_dropdown",
      "name": "FUNC",
      "options": [
        ["clamp (범위제한)", "Clamp"],
        ["mix (선형 보간)", "Mix"],
        ["smoothstep (스무스 스텝)", "Smoothstep"],
      ]
    },
    {
      "type": "input_value",
      "name": "ARG1",
      "check": "Expression"
    },
    {
      "type": "input_value",
      "name": "ARG2",
      "check": "Expression"
    },
    {
      "type": "input_value",
      "name": "ARG3",
      "check": "Expression"
    }
  ],
  "output": "Expression",
  "colour": ENTRY_COLORS.CALC,
  "tooltip": "두 값에 대해 연산을 수행합니다 (산술 및 비트 연산).",
  "helpUrl": ""
}
const mathRefract = {
  "type": "math_refract",
  "message0": "%1 굴절 벡터 (입사: %2 법선: %3 비율: %4)",
  "args0": [
    {
      "type": "field_image",
      "src": "images/calc_icon.svg",
      "width": 24,
      "height": 24,
      "alt": "*",
    },
    { "type": "input_value", "name": "I", "check": "Expression" },   // 입사 벡터 (Ray Dir)
    { "type": "input_value", "name": "N", "check": "Expression" },   // 법선 벡터 (Normal)
    { "type": "input_value", "name": "ETA", "check": "Expression" }  // 비율 (float)
  ],
  "output": "Expression", // vec2 or vec3
  "colour": ENTRY_COLORS.CALC,
  "inputsInline": true,
  "tooltip": "refract(I, N, eta) : 굴절된 방향 벡터를 계산합니다.",
};
const bitwiseNot = {
  "type": "bitwise_not",
  "message0": "%1 ~ (비트 반전) %2",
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
      "name": "OPERAND", 
      "check": "Expression"
    }
  ],
  "output": "Expression",
  "colour": ENTRY_COLORS.CALC,
  "tooltip": "비트 부정을 수행합니다.",
  "helpUrl": ""
};
const TypeCast={
  "type": "type_cast",
  "message0": "%1 %2 로 변환 %3",
  "args0": [
    {
      "type": "field_image",
      "src": "images/calc_icon.svg",
      "width": 24,
      "height": 24,
      "alt": "*",
    },
    {
      "type": "field_dropdown",
      "name": "CAST_TYPE",
      "options": [
        ["실수 (Float)", "Float"],
        ["정수 (Int)", "Int"],
        ["부호없는 정수 (Uint)", "Uint"],
        ["불리언 (Bool)", "Bool"],
        ["벡터2 (Vec2)", "Vec2"],
        ["벡터3 (Vec3)", "Vec3"],
        ["벡터4 (Vec4)", "Vec4"]
      ]
    },
    {
      "type": "input_value",
      "name": "VALUE",
      "check": "Expression"
    }
  ],
  "output": "Expression",
  "colour": ENTRY_COLORS.CALC,
  "tooltip": "값을 특정 타입으로 강제 변환합니다.",
  "helpUrl": ""
}
const vector_component_access= {
  "type": "vector_component_access",
  "message0": "%1 . %2",
  "args0": [
    {
      "type": "input_value",
      "name": "VECTOR",
      "check": "Expression"
    },
    {
      "type": "field_dropdown",
      "name": "COMPONENT",
      "options": [
        ["x", "x"],
        ["y", "y"],
        ["z", "z"],
        ["w", "w"],
      ]
    }
  ],
  "output": "Expression",
  "inputsInline": true,
  "colour": ENTRY_COLORS.CALC,
  "tooltip": "벡터의 성분에 접근합니다 (예: .x, .y).",
  "helpUrl": ""
}
const mathNegate = {
  "type": "math_negate",
  "message0": "- %1 (부호 반전)",
  "args0": [
    {
      "type": "input_value",
      "name": "NUM",
      "check": "Expression" // 숫자, 벡터 등 모든 타입 가능
    }
  ],
  "output": "Expression",
  "colour": ENTRY_COLORS.CALC,
  "tooltip": "입력된 값의 부호를 반대로 바꿉니다. (예: 5 -> -5)",
  "helpUrl": ""
};

export const blocks = Blockly.common.createBlockDefinitionsFromJsonArray([
  literalFloat,
  literalInt,
  literalUint,
  binaryOperation,
  vec2Constrcutor,
  vec3Constructor,
  vec4Constructor,
  mat2Constructor,
  mat3Constructor,
  mat4Constructor,
  mat2ElementsConstructor,
  mat3ElementsConstructor,
  mat4ElementsConstructor,
  Color2vec4Constructor,
  singleVecsConstructor,
  math_common1,
  math_common2,
  math_common3,
  mathRefract,
  mathNegate,
  bitwiseNot,
  TypeCast,
  vector_component_access
]);