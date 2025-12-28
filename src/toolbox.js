/**
 * @license
 * Copyright 2023 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/*
This toolbox contains nearly every single built-in block that Blockly offers,
in addition to the custom block 'add_text' this sample app adds.
You probably don't need every single block, and should consider either rewriting
your toolbox from scratch, or carefully choosing whether you need each block
listed here.
*/

export const toolbox = {
    kind: 'categoryToolbox',
    contents: [
        {
            kind: 'category',
            name: '함수',
            categorystyle: 'func_category',
            contents: [
                {
                    kind: 'block',
                    type: 'main_function',
                },
                {
                    kind: 'block',
                    type: 'custom_function_def',
                },
                { 
                    kind: 'block', 
                    type: 'function_return' 
                },
                {
                    kind: 'block',
                    type: 'func_param_getter',
                },
                {
                    kind: 'block',
                    type: 'custom_function_call',
                    fields: {NAME:"함수호출"}
                },
                {
                    kind: 'block',
                    type: 'custom_function_call_void',
                    fields: {NAME:"함수실행"}
                }
            ]
        },
        {
            kind: 'category',
            name: '변수',
            categorystyle: 'variable_category',
            contents: [
                { kind: 'block', type: 'variable_declaration' },
                { kind: 'block', type: 'struct_variable_declaration' },
                { kind: 'block', type: 'global_variable' },
                { kind: 'block', type: 'assignment' },
                // --- 구조체 및 UBO 관련 ---
                { kind: 'block', type: 'struct_definition' },
                { kind: 'block', type: 'uniform_block_definition' },
                { kind: 'block', type: 'struct_field' },
                { kind: 'block', type: 'struct_constructor' },
                { kind: 'block', type: 'struct_member_access' },
                // --- 기타 ---
                { kind: 'block', type: 'global_variable_getter', fields: { VAR_NAME: '전역변수 가져오기' } },
                { kind: 'block', type: 'variable_getter', fields: { VAR_NAME: '변수 가져오기' } },
                { kind: 'block', type: 'preprocessor_define' },
                { kind: 'block', type: 'time_getter' },
                { kind: 'block', type: 'gl_fragcoord_getter' },
                { kind: 'block', type: 'out_color_getter' }
            ],
        },
        {
            kind: 'category',
            name: '계산',
            categorystyle: 'calc_category',
            contents: [
                {
                    kind: 'block',
                    type: 'literal_float',
                },
                {
                    kind: 'block',
                    type: 'literal_int',
                },
                {
                    kind: 'block',
                    type: 'literal_uint',

                },
                {
                    kind: 'block',
                    type: 'single_vecs_constructor',
                },
                {
                    kind: 'block',
                    type: 'vec2_constructor',
                },
                {
                    kind: 'block',
                    type: 'vec3_constructor',
                },
                {
                    kind: 'block',
                    type: 'vec4_constructor',
                },
                {
                    kind: 'block',
                    type: 'mat2_constructor',
                },
                {
                    kind: 'block',
                    type: 'mat3_constructor',
                },
                {
                    kind: 'block',
                    type: 'mat4_constructor',
                },
                {
                    kind: 'block',
                    type: 'mat2_elements_constructor',
                },
                {
                    kind: 'block',
                    type: 'mat3_elements_constructor',
                },
                {
                    kind: 'block',
                    type: 'mat4_elements_constructor',
                },
                /* 동작이상으로 주석처리
                {
                    kind: 'block',
                    type: 'color2vec4_constructor',
                },
                */
                {
                    kind: 'block',
                    type: 'binary_operation',
                },
                {
                    kind: 'block',
                    type: 'math_common1',
                },
                {
                    kind: 'block',
                    type: 'math_common2',
                },
                {
                    kind: 'block',
                    type: 'math_common3',
                },
                {
                    kind: 'block',
                    type: 'math_negate',
                },
                {
                    kind: 'block',
                    type: 'math_refract',
                },
                {
                    kind: 'block',
                    type: 'bitwise_not',

                },
                {
                    kind: 'block',
                    type: 'type_cast',
                },
                {
                    kind: 'block',
                    type: 'vector_component_access',
                },
            ],
        },
        {
            kind: 'category',
            name: '흐름',
            categorystyle: 'flow_category',
            contents: [
                {
                    kind: 'block',
                    type: 'if_statement',
                },
                {
                    kind: 'block',
                    type: 'elseif_statement',
                },
                {
                    kind: 'block',
                    type: 'basic_repeat',
                },
                {
                    kind: 'block',
                    type: 'while_repeat',
                },
                {
                    kind: 'block',
                    type: 'do_while_repeat'
                }
            ],
        },
        {
            kind: 'category',
            name: '판단',
            categorystyle: 'judge_category',
            contents: [
                {
                    kind: 'block',
                    type: 'literal_bool',
                },
                {
                    kind: 'block',
                    type: 'logic_compare',
                },
                {
                    kind: 'block',
                    type: 'logic_negate',
                },
                {
                    kind: 'block',
                    type: 'logic_operation',
                },
            ]
        },
        {
            kind:"category",
            name:"그리기",
            categorystyle:"brush_category",
            contents:[
                {
                    kind:'block',
                    type:'texture_sampler'
                },
                {
                    kind:'block',
                    type:'texture_variable_getter'
                },
                {
                    kind:'block',
                    type:'perlin_noise'
                },
                {
                    kind:'block',
                    type:'fbm_noise'
                },
                {
                    kind:'block',
                    type:'simple_x_noise'
                },
                {
                    kind:'block',
                    type:'random_noise'
                }
            ]
        }
    ],
};
