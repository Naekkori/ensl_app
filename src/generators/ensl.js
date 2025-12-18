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
  const code = `{ "Literal": { "Float": ${num} } }`;
  return [code, 99];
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
    'function_definition': function_definition,
    'struct_assignment': ensl_structs,
});

export { enslGenerator };