import * as Blockly from 'blockly/core';

// Define generator functions as standalone functions
function main_function(block, generator) {
    const statements = generator.statementToCode(block, 'BODY') || '';
    const body = statements ? `[${statements}]` : '[]';
    const func = {
        name: 'main',
        return_type: 'Void',
        parameters: [],
        body: JSON.parse(body),
    };
    return JSON.stringify(func);
}

function global_variable(block, generator) {
    const qualifier = block.getFieldValue('QUALIFIER');
    const precision = block.getFieldValue('PRECISION');
    const dataType = block.getFieldValue('DATA_TYPE');
    const name = block.getFieldValue('NAME');
    const globalVar = {
        qualifier: qualifier,
        precision: precision,
        data_type: dataType,
        name: name,
    };
    return JSON.stringify(globalVar);
}

function global_variable_getter(block, generator) {
    const varName = block.getFieldValue('VAR_NAME');
    const expression = { "Variable": { "name": varName } };
    return [JSON.stringify(expression), 99]; // High precedence
}

function variable_getter(block, generator) {
    const varName = block.getFieldValue('VAR_NAME');
    const expression = { "Variable": { "name": varName } };
    return [JSON.stringify(expression), 99]; // High precedence
}

function variable_declaration(block, generator) {
  const dataType = block.getFieldValue('DATA_TYPE');
  const name = block.getFieldValue('NAME');
  let initializer = generator.valueToCode(block, 'INITIALIZER', 0) || 'null';

  if (initializer.startsWith('(') && initializer.endsWith(')')) {
    initializer = initializer.substring(1, initializer.length - 1);
  }

  const statement = {
    VariableDeclaration: {
      data_type: dataType,
      name: name,
      initializer: JSON.parse(initializer),
    }
  };
  return JSON.stringify(statement);
}

function assignment(block, generator) {
    let target = generator.valueToCode(block, 'TARGET', 0) || 'null';
    let value = generator.valueToCode(block, 'VALUE', 0) || 'null';

    if (target.startsWith('(') && target.endsWith(')')) {
        target = target.substring(1, target.length - 1);
    }
    if (value.startsWith('(') && value.endsWith(')')) {
        value = value.substring(1, value.length - 1);
    }

    const statement = {
        Assignment: {
            target: JSON.parse(target),
            expression: JSON.parse(value),
        }
    };
    return JSON.stringify(statement);
}

function binary_operation(block, generator) {
    let left = generator.valueToCode(block, 'LEFT', 0) || 'null';
    const operator = block.getFieldValue('OP');
    let right = generator.valueToCode(block, 'RIGHT', 0) || 'null';

    if (left.startsWith('(') && left.endsWith(')')) {
        left = left.substring(1, left.length - 1);
    }
    if (right.startsWith('(') && right.endsWith(')')) {
        right = right.substring(1, right.length - 1);
    }

    const expression = {
        BinaryOperation: {
            operator: operator,
            left: JSON.parse(left),
            right: JSON.parse(right),
        }
    };
    return [JSON.stringify(expression), 0]; // Precedence 0 for now.
}

function literal_float(block, generator) {
  const num = block.getFieldValue('NUM');
  const code = `{ "type":"Literal", "Float":${num} }`;
  return [code, 0];
}

function literal_int(block, generator) {
    const num = block.getFieldValue('NUM');
    const code =`{ "type":"Literal", "Int":${num} }`;
    return [code, 0];
}

function literal_uint(block, generator) {
    const num = block.getFieldValue('NUM');
    const code = `{ "type":"Literal", "Uint":${num} }`;
    return [code, 0];
}
function literal_bool(block, generator) {
    const value = block.getFieldValue('VALUE');
    const boolValue = (value === 'TRUE' || value === 'True' || value === true);
    
    const code = JSON.stringify({
        type: "Literal",
        Bool: boolValue
    });
    return [code, 0];
}
function function_definition(block, generator) {
  const name = block.getFieldValue('NAME');
  const returnType = block.getFieldValue('RETURN_TYPE');
  const statements = generator.statementToCode(block, 'STATEMENTS') || '';
  const body = statements ? `[${statements}]` : '[]';

  const params = [];
  for (let i = 0; i < block.parameterCount_; i++) {
    const paramName = block.getFieldValue(`PARAM_NAME${i}`);
    const paramType = block.getFieldValue(`PARAM_TYPE${i}`);
    params.push([paramType, paramName]);
  }

  const func = {
    name: name,
    return_type: returnType,
    parameters: params,
    body: JSON.parse(body),
  };
  return JSON.stringify(func);
}

function ensl_structs(block,generator) {
    const name = block.getFieldValue('STRU_NAME');
    const statements = generator.statementToCode(block, 'STATEMENTS' || '');
    const body = statements ? `[${statements}]` : `[]`;

    const stru = {
        type: "StructConst",
        struct_name: name,
        arguments: JSON.parse(body)
    }
    return JSON.stringify(stru);
}
// 기본값 상수 (연결된 블록이 없을 때 사용)
const DEFAULT_FLOAT_JSON = `{ "type":"Literal", "Float":0.0}`;

function vec2_const(block, generator) {
    // 1. valueToCode를 사용하여 연결된 블록의 JSON 코드를 가져옵니다.
    // 연결된 게 없으면 기본값(0.0)을 사용합니다.
    let x = generator.valueToCode(block, 'X', 0) || DEFAULT_FLOAT_JSON;
    let y = generator.valueToCode(block, 'Y', 0) || DEFAULT_FLOAT_JSON;

    // 2. 가져온 코드는 문자열 형태의 JSON이므로, 객체로 포함시키기 위해 parse 합니다.
    const code = {
        type: "FunctionCall",
        function_name: "vec2",
        arguments: [
            JSON.parse(x),
            JSON.parse(y)
        ]
    };

    // 3. [코드, 우선순위] 형태의 배열을 반환합니다. (수정된 핵심 부분)
    return [JSON.stringify(code), 0];
}

function vec3_const(block, generator) {
    let x = generator.valueToCode(block, 'X', 0) || DEFAULT_FLOAT_JSON;
    let y = generator.valueToCode(block, 'Y', 0) || DEFAULT_FLOAT_JSON;
    let z = generator.valueToCode(block, 'Z', 0) || DEFAULT_FLOAT_JSON;

    const code = {
        type: "FunctionCall",
        function_name: "vec3",
        arguments: [
            JSON.parse(x),
            JSON.parse(y),
            JSON.parse(z)
        ]
    };

    return [JSON.stringify(code), 0];
}

function vec4_const(block, generator) {
    let x = generator.valueToCode(block, 'X', 0) || DEFAULT_FLOAT_JSON;
    let y = generator.valueToCode(block, 'Y', 0) || DEFAULT_FLOAT_JSON;
    let z = generator.valueToCode(block, 'Z', 0) || DEFAULT_FLOAT_JSON;
    let w = generator.valueToCode(block, 'W', 0) || DEFAULT_FLOAT_JSON;

    const code = {
        type: "FunctionCall",
        function_name: "vec4",
        arguments: [
            JSON.parse(x),
            JSON.parse(y),
            JSON.parse(z),
            JSON.parse(w)
        ]
    };

    return [JSON.stringify(code), 0];
}

function math_common1(block,generator) {
    let func = block.getFieldValue('FUNC');
    let arg = generator.valueToCode(block, 'ARG', 0) || DEFAULT_FLOAT_JSON;
    const code = {
        type: "FunctionCall",
        function_name: func,
        arguments: [
            JSON.parse(arg)
        ]
    };
    return [JSON.stringify(code), 0];
}
function math_common2(block,generator) {
    let func = block.getFieldValue('FUNC');
    let arg1 = generator.valueToCode(block, 'ARG1', 0) || DEFAULT_FLOAT_JSON;
    let arg2 = generator.valueToCode(block, 'ARG2', 0) || DEFAULT_FLOAT_JSON;

    const code ={
        type: "FunctionCall",
        function_name: func,
        arguments: [
            JSON.parse(arg1),
            JSON.parse(arg2)
        ]
    }
    return [JSON.stringify(code), 0];
}
// --- EnslGenerator Class ---
class EnslGenerator extends Blockly.Generator {
    constructor() {
        super('ENSL');
        this.forBlock = {};
    }

    scrub_(block, code, thisOnly) {
        const nextBlock = block.nextConnection && block.nextConnection.targetBlock();
        if (nextBlock && !thisOnly) {
            return code + ',' + this.blockToCode(nextBlock);
        }
        return code;
    }

    workspaceToCode(workspace) {
        const blocks = workspace.getTopBlocks(true);
        const shader = {
            profile: "GLES",
            program_version: "300",
            structs: [],
            globals: [],
            functions: [],
        };

        blocks.forEach(block => {
            if (block.type === 'function_definition' || block.type === 'main_function') {
                const code = this.blockToCode(block);
                if (code) {
                    shader.functions.push(JSON.parse(code));
                }
            } else if (block.type === 'global_variable') {
                const code = this.blockToCode(block);
                if (code) {
                    shader.globals.push(JSON.parse(code));
                }
            } else if (block.type === 'struct_assignment') {
                const code = this.blockToCode(block);
                if (code) {
                    shader.structs.push(JSON.parse(code));
                }
            }
        });

        return JSON.stringify(shader, null, 2);
    }
}

const enslGenerator = new EnslGenerator();

Object.assign(enslGenerator.forBlock, {
    'main_function': main_function,
    'global_variable': global_variable,
    'global_variable_getter': global_variable_getter,
    'variable_getter': variable_getter,
    'variable_declaration': variable_declaration,
    'assignment': assignment,
    'binary_operation': binary_operation,
    'literal_float': literal_float,
    'literal_int': literal_int,
    'literal_uint': literal_uint,
    'literal_bool': literal_bool,
    'vec2_constructor': vec2_const,
    'vec3_constructor': vec3_const,
    'vec4_constructor': vec4_const,
    'math_common1': math_common1,
    'math_common2': math_common2,
    'function_definition': function_definition,
    'struct_assignment': ensl_structs,
});

export { enslGenerator };