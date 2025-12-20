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
            contents:[
                {
                    kind:'block',
                    type: 'main_function',
                }
            ]
        },
        {
            kind: 'category',
            name: '변수',
            categorystyle: 'variable_category',
            contents: [
                {
                    kind: 'block',
                    type: 'variable_declaration',
                },
                {
                    kind: 'block',
                    type: 'global_variable',
                },
                {
                    kind: 'block',
                    type: 'assignment',
                },
                {
                    kind: 'block',
                    type: 'uniform_block_definition',
                },
                //이것은 여기에 넣음
                {
                    kind: 'block',
                    type: 'global_variable_getter',
                    fields: { VAR_NAME: '전역변수 가져오기' },
                },
                {
                    kind: 'block',
                    type: 'variable_getter',
                    fields: { VAR_NAME: '변수 가져오기' },
                },
                {
                    kind: 'block',
                    type: 'struct_definition',
                },
                {
                    kind: 'block',
                    type: 'struct_field',
                },
                {
                    kind: 'block',
                    type: 'preprocessor_define',
                },
                {
                    kind: 'block',
                    type: 'time_getter',
                },
                {
                    kind: 'block',
                    type: 'gl_fragcoord_getter',
                },
                {
                    kind: 'block',
                    type: 'out_color_getter',
                }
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
                    type: 'literal_bool',
                },
                {
                    kind: 'block',
                    type: 'literal_uint',
                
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
    ],
};
