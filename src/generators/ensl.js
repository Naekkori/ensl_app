import * as Blockly from 'blockly/core';

// 헬퍼: 괄호 제거 함수 (안전장치)
function stripParens(code) {
    if (code.startsWith('(') && code.endsWith(')')) {
        return code.substring(1, code.length - 1);
    }
    return code;
}

// 기본값 상수
const DEFAULT_FLOAT_JSON = JSON.stringify({ type: "Literal", Float: 0.0 });
const DEFAULT_VEC2_JSON = JSON.stringify({ type: "FunctionCall", function_name: "vec2", arguments: [JSON.parse(DEFAULT_FLOAT_JSON), JSON.parse(DEFAULT_FLOAT_JSON)] });
const DEFAULT_VEC3_JSON = JSON.stringify({ type: "FunctionCall", function_name: "vec3", arguments: [JSON.parse(DEFAULT_FLOAT_JSON), JSON.parse(DEFAULT_FLOAT_JSON), JSON.parse(DEFAULT_FLOAT_JSON)] });
const DEFAULT_VEC4_JSON = JSON.stringify({ type: "FunctionCall", function_name: "vec4", arguments: [JSON.parse(DEFAULT_FLOAT_JSON), JSON.parse(DEFAULT_FLOAT_JSON), JSON.parse(DEFAULT_FLOAT_JSON), JSON.parse(DEFAULT_FLOAT_JSON)] });
var standardPrecision = [
    ["Float", "Medium"],
    ["Int", "Low"],
    ["Sampler2D", "Low"],
    ["SamplerCube", "Low"]
];
function main_function(block, generator) {
    const statements = generator.statementToCode(block, 'BODY') || '';
    const body = statements ? `[${statements}]` : '[]';
    // shader_type은 여기서 처리하지 않고 workspaceToCode에서 미리 처리합니다.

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

    // Layout Location 처리 (블록에 필드가 있다면)
    const layoutLoc = block.getFieldValue('LAYOUT_LOC');
    let layoutLocation = null;
    if (layoutLoc && parseInt(layoutLoc) >= 0) {
        layoutLocation = parseInt(layoutLoc);
    }

    const globalVar = {
        qualifier: qualifier,
        layout_location: layoutLocation, // 명세서 v0.2.0 반영
        precision: precision,
        data_type: dataType,
        name: name,
    };
    return JSON.stringify(globalVar);
}

function global_variable_getter(block, generator) {
    const varName = block.getFieldValue('VAR_NAME');
    const expression = {
        type: "Variable", // [수정] type 태그 추가
        name: varName
    };
    return [JSON.stringify(expression), 0]; // 0: Atomic Priority
}

function variable_getter(block, generator) {
    const varName = block.getFieldValue('VAR_NAME');
    const expression = {
        type: "Variable", // [수정] type 태그 추가
        name: varName
    };
    return [JSON.stringify(expression), 0];
}

function variable_declaration(block, generator) {
    const dataType = block.getFieldValue('DATA_TYPE');
    const name = block.getFieldValue('NAME');
    let initializerCode = generator.valueToCode(block, 'INITIALIZER', 0) || 'null';

    initializerCode = stripParens(initializerCode);
    let initializer = (initializerCode !== 'null') ? JSON.parse(initializerCode) : null;

    // [추가된 로직] 벡터 타입인데 초기값이 숫자(Scalar)라면, 자동으로 생성자(Splatting)로 감싸기
    if (initializer && (dataType.startsWith('Vec') || dataType.startsWith('Mat'))) {
        // 초기값이 Literal Float/Int 인 경우 확인
        if (initializer.type === 'Literal' && (initializer.Float !== undefined || initializer.Int !== undefined)) {
            // 예: vec4 outcolor = 0.0; -> vec4 outcolor = vec4(0.0);

            // 데이터 타입 소문자로 변환 (Vec4 -> vec4)
            const funcName = dataType.toLowerCase();

            initializer = {
                type: "FunctionCall",
                function_name: funcName,
                arguments: [initializer]
            };
        }
    }

    const statement = {
        type: "VariableDeclaration",
        data_type: dataType,
        name: name,
        initializer: initializer,
    };
    return JSON.stringify(statement);
}

function assignment(block, generator) {
    let target = generator.valueToCode(block, 'TARGET', 0) || DEFAULT_FLOAT_JSON;
    let value = generator.valueToCode(block, 'VALUE', 0) || DEFAULT_FLOAT_JSON;

    target = stripParens(target);
    value = stripParens(value);

    // [수정] Wrapper 제거하고 type 필드 사용
    const statement = {
        type: "Assignment",
        target: JSON.parse(target),
        expression: JSON.parse(value),
    };
    return JSON.stringify(statement);
}

function binary_operation(block, generator) {
    let left = generator.valueToCode(block, 'LEFT', 0) || DEFAULT_FLOAT_JSON;
    const operator = block.getFieldValue('OP');
    let right = generator.valueToCode(block, 'RIGHT', 0) || DEFAULT_FLOAT_JSON;

    left = stripParens(left);
    right = stripParens(right);

    // [수정] Wrapper 제거, operator -> op 변경
    const expression = {
        type: "BinaryOperation",
        op: operator, // Rust 필드명 'op'와 일치
        left: JSON.parse(left),
        right: JSON.parse(right),
    };
    return [JSON.stringify(expression), 0];
}

function literal_float(block, generator) {
    const num = block.getFieldValue('NUM');
    // JSON.stringify 사용으로 문법 오류 방지
    const code = JSON.stringify({ type: "Literal", Float: parseFloat(num) });
    return [code, 0];
}

function literal_int(block, generator) {
    const num = block.getFieldValue('NUM');
    const code = JSON.stringify({ type: "Literal", Int: parseInt(num) });
    return [code, 0];
}

function literal_uint(block, generator) {
    const num = block.getFieldValue('NUM');
    const code = JSON.stringify({ type: "Literal", Uint: parseInt(num) });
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
    // 파라미터 처리 로직 (기존 유지)
    if (block.parameterCount_) {
        for (let i = 0; i < block.parameterCount_; i++) {
            const paramName = block.getFieldValue(`PARAM_NAME${i}`);
            const paramType = block.getFieldValue(`PARAM_TYPE${i}`);
            params.push([paramType, paramName]);
        }
    }

    const func = {
        name: name,
        return_type: returnType,
        parameters: params,
        body: JSON.parse(body),
    };
    return JSON.stringify(func);
}
function single_vecs_constructor(block, generator) {
    let vec = block.getFieldValue('VEC');
    let VEC_INPUT = generator.valueToCode(block, 'VEC_INPUT', 0) || DEFAULT_FLOAT_JSON;
    vec = stripParens(vec);
    const code = {
        type: "FunctionCall",
        function_name: vec.toLowerCase(),
        arguments: [JSON.parse(VEC_INPUT)]
    };
    return [JSON.stringify(code), 0];
}
function vec2_const(block, generator) {
    let x = generator.valueToCode(block, 'X', 0) || DEFAULT_FLOAT_JSON;
    let y = generator.valueToCode(block, 'Y', 0) || DEFAULT_FLOAT_JSON;

    x = stripParens(x);
    y = stripParens(y);

    const code = {
        type: "FunctionCall",
        function_name: "vec2",
        arguments: [JSON.parse(x), JSON.parse(y)]
    };
    return [JSON.stringify(code), 0];
}

function vec3_const(block, generator) {
    let x = generator.valueToCode(block, 'X', 0) || DEFAULT_FLOAT_JSON;
    let y = generator.valueToCode(block, 'Y', 0) || DEFAULT_FLOAT_JSON;
    let z = generator.valueToCode(block, 'Z', 0) || DEFAULT_FLOAT_JSON;

    x = stripParens(x); y = stripParens(y); z = stripParens(z);

    const code = {
        type: "FunctionCall",
        function_name: "vec3",
        arguments: [JSON.parse(x), JSON.parse(y), JSON.parse(z)]
    };
    return [JSON.stringify(code), 0];
}

function vec4_const(block, generator) {
    let x = generator.valueToCode(block, 'X', 0) || DEFAULT_FLOAT_JSON;
    let y = generator.valueToCode(block, 'Y', 0) || DEFAULT_FLOAT_JSON;
    let z = generator.valueToCode(block, 'Z', 0) || DEFAULT_FLOAT_JSON;
    let w = generator.valueToCode(block, 'W', 0) || DEFAULT_FLOAT_JSON;

    x = stripParens(x); y = stripParens(y); z = stripParens(z); w = stripParens(w);

    const code = {
        type: "FunctionCall",
        function_name: "vec4",
        arguments: [JSON.parse(x), JSON.parse(y), JSON.parse(z), JSON.parse(w)]
    };
    return [JSON.stringify(code), 0];
}
function mat2_const(block, generator) {
    let c0 = generator.valueToCode(block, 'C0', 0) || DEFAULT_VEC2_JSON;
    let c1 = generator.valueToCode(block, 'C1', 0) || DEFAULT_VEC2_JSON;

    c0 = stripParens(c0); c1 = stripParens(c1);

    const code = {
        type: "FunctionCall",
        function_name: "mat2",
        arguments: [JSON.parse(c0), JSON.parse(c1)]
    };
    return [JSON.stringify(code), 0];
}

function mat3_const(block, generator) {
    let c0 = generator.valueToCode(block, 'C0', 0) || DEFAULT_VEC3_JSON;
    let c1 = generator.valueToCode(block, 'C1', 0) || DEFAULT_VEC3_JSON;
    let c2 = generator.valueToCode(block, 'C2', 0) || DEFAULT_VEC3_JSON;

    c0 = stripParens(c0); c1 = stripParens(c1); c2 = stripParens(c2);

    const code = {
        type: "FunctionCall",
        function_name: "mat3",
        arguments: [JSON.parse(c0), JSON.parse(c1), JSON.parse(c2)]
    };
    return [JSON.stringify(code), 0];
}

function mat4_const(block, generator) {
    let c0 = generator.valueToCode(block, 'C0', 0) || DEFAULT_VEC4_JSON;
    let c1 = generator.valueToCode(block, 'C1', 0) || DEFAULT_VEC4_JSON;
    let c2 = generator.valueToCode(block, 'C2', 0) || DEFAULT_VEC4_JSON;
    let c3 = generator.valueToCode(block, 'C3', 0) || DEFAULT_VEC4_JSON;

    c0 = stripParens(c0); c1 = stripParens(c1); c2 = stripParens(c2); c3 = stripParens(c3);

    const code = {
        type: "FunctionCall",
        function_name: "mat4",
        arguments: [JSON.parse(c0), JSON.parse(c1), JSON.parse(c2), JSON.parse(c3)]
    };
    return [JSON.stringify(code), 0];
}
function mat2_elements_const(block, generator) {
    const args = [];
    for (let i = 0; i < 4; i++) {
        let val = generator.valueToCode(block, 'E' + i, 0) || DEFAULT_FLOAT_JSON;
        args.push(JSON.parse(stripParens(val)));
    }
    const code = {
        type: "FunctionCall",
        function_name: "mat2",
        arguments: args
    };
    return [JSON.stringify(code), 0];
}

function mat3_elements_const(block, generator) {
    const args = [];
    for (let i = 0; i < 9; i++) {
        let val = generator.valueToCode(block, 'E' + i, 0) || DEFAULT_FLOAT_JSON;
        args.push(JSON.parse(stripParens(val)));
    }
    const code = {
        type: "FunctionCall",
        function_name: "mat3",
        arguments: args
    };
    return [JSON.stringify(code), 0];
}

function mat4_elements_const(block, generator) {
    const args = [];
    for (let i = 0; i < 16; i++) {
        let val = generator.valueToCode(block, 'E' + i, 0) || DEFAULT_FLOAT_JSON;
        args.push(JSON.parse(stripParens(val)));
    }
    const code = {
        type: "FunctionCall",
        function_name: "mat4",
        arguments: args
    };
    return [JSON.stringify(code), 0];
}
function color2vec4_constructor(block, generator) {
    let r = generator.valueToCode(block, 'R', 0) || DEFAULT_FLOAT_JSON;
    let g = generator.valueToCode(block, 'G', 0) || DEFAULT_FLOAT_JSON;
    let b = generator.valueToCode(block, 'B', 0) || DEFAULT_FLOAT_JSON;
    let a = generator.valueToCode(block, 'A', 0) || DEFAULT_FLOAT_JSON;

    r = stripParens(r);
    g = stripParens(g);
    b = stripParens(b);
    a = stripParens(a);

    // 0 ~ 255 -> 0.0 ~ 1.0
    const normalize = (val) => ({
        type: "BinaryOperation",
        op: "Divide",
        left: JSON.parse(val),
        right: { type: "Literal", Float: 255.0 }
    });

    const code = {
        type: "FunctionCall",
        function_name: "vec4",
        arguments: [normalize(r), normalize(g), normalize(b), normalize(a)]
    };
    return [JSON.stringify(code), 0];
}
// [수정] FunctionCall -> BuiltInCall 변경
function math_common1(block, generator) {
    let func = block.getFieldValue('FUNC'); // e.g., "Sin", "Cos"
    let arg = generator.valueToCode(block, 'ARG', 0) || DEFAULT_FLOAT_JSON;
    arg = stripParens(arg);

    const code = {
        type: "BuiltInCall", // Rust Enum 매핑을 위해 BuiltInCall 사용
        function: func,
        arguments: [JSON.parse(arg)]
    };
    return [JSON.stringify(code), 0];
}

function math_common2(block, generator) {
    let func = block.getFieldValue('FUNC');
    let arg1 = generator.valueToCode(block, 'ARG1', 0) || DEFAULT_FLOAT_JSON;
    let arg2 = generator.valueToCode(block, 'ARG2', 0) || DEFAULT_FLOAT_JSON;

    arg1 = stripParens(arg1);
    arg2 = stripParens(arg2);

    const code = {
        type: "BuiltInCall",
        function: func,
        arguments: [JSON.parse(arg1), JSON.parse(arg2)]
    };
    return [JSON.stringify(code), 0];
}
function math_common3(block, generator) {
    let func = block.getFieldValue('FUNC');
    let arg1 = generator.valueToCode(block, 'ARG1', 0) || DEFAULT_FLOAT_JSON;
    let arg2 = generator.valueToCode(block, 'ARG2', 0) || DEFAULT_FLOAT_JSON;
    let arg3 = generator.valueToCode(block, 'ARG3', 0) || DEFAULT_FLOAT_JSON;

    arg1 = stripParens(arg1);
    arg2 = stripParens(arg2);
    arg3 = stripParens(arg3);

    const code = {
        type: "BuiltInCall",
        function: func,
        arguments: [JSON.parse(arg1), JSON.parse(arg2), JSON.parse(arg3)]
    };
    return [JSON.stringify(code), 0];
}
function time_getter(block, generator) {
    const code = {
        type: "Variable",
        name: "u_time"
    };
    return [JSON.stringify(code), 0];
}
function gl_fragcoord_getter(block, generator) {
    const code = {
        type: "Variable",
        name: "gl_FragCoord"
    };
    return [JSON.stringify(code), 0];
}
function out_color_getter(block, generator) {
    const code = {
        type: "Variable",
        name: "_k_out_color"
    };
    return [JSON.stringify(code), 0];
}
function vector_component_access(block, generator) {
    let vector = generator.valueToCode(block, 'VECTOR', 0) || DEFAULT_FLOAT_JSON;
    const component = block.getFieldValue('COMPONENT');

    vector = stripParens(vector);

    const code = {
        type: "MemberAccess",
        object: JSON.parse(vector),
        field: component
    };
    return [JSON.stringify(code), 0];
}
function uniform_block_definition(block, generator) {
    const blockname = block.getFieldValue('BLOCK_NAME');
    let instanceName = block.getFieldValue('INSTANCE_NAME');
    const binding = block.getFieldValue('BINDING');
    const memory = block.getFieldValue('MEMORY');

    if (!instanceName || instanceName.trim() === '') {
        instanceName = null;
    }

    const fields = [];
    let currentBlock = block.getInputTargetBlock('MEMBERS');

    while (currentBlock) {
        if (currentBlock.type === 'struct_field') {
            const fieldObj = struct_field(currentBlock, generator);
            fields.push(fieldObj);
        }
        currentBlock = currentBlock.nextConnection && currentBlock.nextConnection.targetBlock();
    }

    const ubo = {
        layout: {
            binding: parseInt(binding),
            memory: memory,
        },
        block_name: blockname,
        instance_name: instanceName,
        fields: fields
    }
    return JSON.stringify(ubo);
}

function bitwise_not(block, generator) {
    let operand = generator.valueToCode(block, 'OPERAND', 0) || DEFAULT_FLOAT_JSON;
    operand = stripParens(operand);

    const expression = {
        type: "BinaryOperation",
        op: "BitwiseNot",
        left: JSON.parse(operand),
    }
    return [JSON.stringify(expression), 0];
}

function type_cast(block, generator) {
    const targetType = block.getFieldValue('CAST_TYPE'); // TARGET_TYPE -> CAST_TYPE
    let expr = generator.valueToCode(block, 'VALUE', 0) || DEFAULT_FLOAT_JSON; // EXPR -> VALUE

    expr = stripParens(expr);

    const expression = {
        type: "TypeCast",
        target_type: targetType,
        expr: JSON.parse(expr)
    };
    return [JSON.stringify(expression), 0];
}

function preprocessor_define(block, generator) {
    const name = block.getFieldValue('NAME');
    let value = block.getFieldValue('VALUE');

    // 값이 공백이면 null로 처리 (Rust의 Option<String> 대응)
    if (!value || value.trim() === "") {
        value = null;
    }

    const defineObj = {
        name: name,
        value: value
    };

    return JSON.stringify(defineObj);
}

// 1. 구조체 생성자 제너레이터
function struct_constructor(block, generator) {
    const structName = block.getFieldValue('STRUCT_NAME');
    const args = [];

    // 동적 인자 수집 (ARG0, ARG1, ...)
    let i = 0;
    while (block.getInput('ARG' + i)) {
        let argCode = generator.valueToCode(block, 'ARG' + i, 0) || DEFAULT_FLOAT_JSON;
        argCode = stripParens(argCode);

        // JSON 파싱 후 배열에 추가
        args.push(JSON.parse(argCode));
        i++;
    }

    // Rust AST: StructConst { struct_name: String, arguments: Vec<Expression> }
    const code = {
        type: "StructConst",
        struct_name: structName,
        arguments: args
    };
    return [JSON.stringify(code), 0];
}

// 2. 구조체 멤버 접근 제너레이터
function struct_member_access(block, generator) {
    let object = generator.valueToCode(block, 'OBJECT', 0) || DEFAULT_FLOAT_JSON;
    const field = block.getFieldValue('FIELD'); // 예: "x" 또는 "color"

    object = stripParens(object);

    // Rust AST: MemberAccess { object: Box<Expression>, field: String }
    const code = {
        type: "MemberAccess",
        object: JSON.parse(object),
        field: field
    };
    return [JSON.stringify(code), 0];
}
function struct_field(block, generator) {
    if (!block.getParent()) {
        return "";
    }
    const dataType = block.getFieldValue('DATA_TYPE');
    const name = block.getFieldValue('NAME');

    // 객체를 반환합니다 (JSON.stringify 하지 않음)
    // 상위 블록(struct_definition)에서 배열에 담기 때문입니다.
    return {
        precision: "Default",
        data_type: dataType,
        name: name
    };
}
function struct_definition(block, generator) {
    const name = block.getFieldValue('NAME');
    const fields = [];

    // 내부의 struct_field 블록들을 순회하며 수집
    let currentBlock = block.getInputTargetBlock('MEMBERS');
    while (currentBlock) {
        if (currentBlock.type === 'struct_field') {
            // struct_field 함수를 직접 호출하여 객체 반환받음
            const fieldObj = struct_field(currentBlock, generator);
            fields.push(fieldObj);
        }
        currentBlock = currentBlock.nextConnection && currentBlock.nextConnection.targetBlock();
    }

    const structDef = {
        name: name,
        fields: fields
    };
    return JSON.stringify(structDef);
}

function struct_variable_declaration(block, generator) {
    const structType = block.getFieldValue('STRUCT_TYPE') || 'MyStruct';
    const varName = block.getFieldValue('VAR_NAME') || 'myVar';
    let initializer = generator.valueToCode(block, 'INITIALIZER', 0) || 'null';

    if (initializer.startsWith('(') && initializer.endsWith(')')) {
        initializer = initializer.substring(1, initializer.length - 1);
    }

    const statement = {
        type: "VariableDeclaration",
        data_type: { "Struct": structType },
        name: varName,
        initializer: (initializer !== 'null') ? JSON.parse(initializer) : null,
    };

    return JSON.stringify(statement);
}

// 조건이 비었을 때 사용할 '거짓' 리터럴의 JSON 문자열
const DEFAULT_FALSE_JSON = JSON.stringify({
    type: "Literal",
    Bool: false
});

function if_statement(block, generator) {
    let conditionCode = generator.valueToCode(block, 'CONDITION', 0) || DEFAULT_FALSE_JSON;
    conditionCode = stripParens(conditionCode);
    // statementToCode는 보통 "{...}, {...}," 형태의 문자열을 반환합니다.
    const thenCode = generator.statementToCode(block, 'THEN');

    // 문자열을 자바스크립트 배열 객체로 변환해야 합니다.
    // 비어있으면 빈 배열 [] (문자열 '[]' 아님!)
    let ifBody = [];
    if (thenCode) {
        try {
            // 앞뒤로 대괄호를 붙여서 파싱
            ifBody = JSON.parse(`[${thenCode}]`);
        } catch (e) {
            console.error("If Body Parse Error", e);
        }
    }

    // Else 본문 가져오기 (만약 else 입력이 있다면)
    // 현재는 없으므로 null (Rust의 Option::None 대응)
    const elseBody = null;

    const stmt = {
        type: "IfStatement",
        condition: JSON.parse(conditionCode),
        if_body: ifBody,
        else_body: elseBody
    };

    return JSON.stringify(stmt);
}
function elseif_statement(block, generator) {
    const condition = generator.valueToCode(block, 'CONDITION', 0) || DEFAULT_FALSE_JSON;
    const thenCode = generator.statementToCode(block, 'THEN');
    const elseCode = generator.statementToCode(block, 'ELSE');
    let thenBody = [];
    let elseBody = [];
    if (thenCode) {
        try {
            thenBody = JSON.parse(`[${thenCode}]`);
        } catch (e) {
            console.error("If Body Parse Error", e);
        }
    }
    if (elseCode) {
        try {
            elseBody = JSON.parse(`[${elseCode}]`);
        } catch (e) {
            console.error("Else Body Parse Error", e);
        }
    }

    const stmt = {
        type: "IfStatement",
        condition: JSON.parse(condition),
        if_body: thenBody,
        else_body: elseBody
    };

    return JSON.stringify(stmt);
}
function basic_repeat(block, generator) {
    let timesCode = generator.valueToCode(block, 'TIMES', 0) || JSON.stringify({ type: "Literal", Int: 0 });
    timesCode = stripParens(timesCode);
    const timesJson = JSON.parse(timesCode);

    const bodyCode = generator.statementToCode(block, 'DO');
    let loopBody = [];
    if (bodyCode) {
        try {
            loopBody = JSON.parse(`[${bodyCode}]`);
        } catch (e) {
            console.error("Repeat Body Parse Error", e);
        }
    }

    const loopVarname = "ensl_rep_";
    const uuid = self.crypto.randomUUID();
    let uuid_start_with_four = uuid.slice(0, 4);
    const stmt = {
        type: "ForLoop",
        initializer: {
            type: "VariableDeclaration",
            data_type: "Int",
            name: loopVarname + uuid_start_with_four,
            initializer: { type: "Literal", Int: 0 }
        },
        condition: {
            type: "BinaryOperation",
            op: "LessThan",
            left: {
                type: "Variable",
                name: loopVarname + uuid_start_with_four
            },
            right: timesJson
        },
        update: {
            type: "UnaryOperation",
            op: "PreIncrement",
            operand: {
                type: "Variable",
                name: loopVarname + uuid_start_with_four
            }
        },
        body: loopBody
    };
    return JSON.stringify(stmt);
}
function while_repeat(block, generator) {
    const condition = generator.valueToCode(block, 'CONDITION', 0) || DEFAULT_FALSE_JSON;
    const bodyCode = generator.statementToCode(block, 'DO');
    let loopBody = [];
    if (bodyCode) {
        try {
            loopBody = JSON.parse(`[${bodyCode}]`);
        } catch (error) {
            console.error("Repeat Body Parse Error", error);
        }
    }
    const stmt = {
        type: "WhileLoop",
        condition: JSON.parse(condition),
        body: loopBody
    };
    return JSON.stringify(stmt);
}
function do_while_repeat(block, generator) {
    const bodyCode = generator.statementToCode(block, 'DO');
    let loopBody = [];
    if (bodyCode) {
        try {
            loopBody = JSON.parse(`[${bodyCode}]`);
        } catch (e) {
            console.error("Repeat Body Parse Error", e);
        }
    }
    let condition = generator.valueToCode(block, 'CONDITION', 0) || DEFAULT_FALSE_JSON;
    condition = stripParens(condition);
    const stmt = {
        type: "DoLoop",
        body: loopBody,
        condition: JSON.parse(condition),
    };
    return JSON.stringify(stmt);
}
function logic_compare(block, generator) {
    const operator = block.getFieldValue('OP');
    const left = generator.valueToCode(block, 'LEFT', 0) || DEFAULT_FLOAT_JSON;
    const right = generator.valueToCode(block, 'RIGHT', 0) || DEFAULT_FLOAT_JSON;

    const expression = {
        type: "BinaryOperation",
        op: operator,
        left: JSON.parse(left),
        right: JSON.parse(right)
    }
    return [JSON.stringify(expression), 0];
};
function logic_negate(block, generator) {
    const operand = generator.valueToCode(block, 'BOOL', 0) || DEFAULT_FALSE_JSON;

    const expression = {
        type: "UnaryOperation",
        op: "Not",
        operand: JSON.parse(operand)
    }
    return [JSON.stringify(expression), 0];
};
function logic_operation(block, generator) {
    const operator = block.getFieldValue('OP');
    const left = generator.valueToCode(block, 'LEFT', 0) || DEFAULT_FALSE_JSON;
    const right = generator.valueToCode(block, 'RIGHT', 0) || DEFAULT_FALSE_JSON;

    const expression = {
        type: "BinaryOperation",
        op: operator,
        left: JSON.parse(left),
        right: JSON.parse(right)
    }
    return [JSON.stringify(expression), 0];
};
function custom_function_def(block, generator) {
    const name = block.getFieldValue('NAME');
    const returnType = block.getFieldValue('RETURN_TYPE');

    // params_ 복원
    const paramsList = block.params_ || [];
    // [["Type", "Name"], ...] 형태로 변환
    const parameters = paramsList.map(p => [p.type, p.name]);

    const bodyCode = generator.statementToCode(block, 'BODY');
    let body = [];
    if (bodyCode) {
        try { body = JSON.parse(`[${bodyCode}]`); } catch (e) { }
    }

    const funcDef = {
        name: name,
        return_type: returnType,
        parameters: parameters,
        body: body
    };

    return JSON.stringify(funcDef);
};

function custom_function_call(block, generator) {
    const name = block.getFieldValue('NAME');
    if (!name || name === 'NONE') return [DEFAULT_FLOAT_JSON, 0];

    const args = [];
    let i = 0;
    while (block.getInput('ARG' + i)) {
        let argCode = generator.valueToCode(block, 'ARG' + i, 0) || DEFAULT_FLOAT_JSON;
        argCode = stripParens(argCode);
        args.push(JSON.parse(argCode));
        i++;
    }

    const expr = {
        type: "FunctionCall",
        function_name: name,
        arguments: args
    };
    return [JSON.stringify(expr), 0];
};

function custom_function_call_void(block, generator) {
    const name = block.getFieldValue('NAME');
    if (!name || name === 'NONE') return "";

    const args = [];
    let i = 0;
    while (block.getInput('ARG' + i)) {
        let argCode = generator.valueToCode(block, 'ARG' + i, 0) || DEFAULT_FLOAT_JSON;
        argCode = stripParens(argCode);
        args.push(JSON.parse(argCode));
        i++;
    }

    const callExpr = {
        type: "FunctionCall",
        function_name: name,
        arguments: args
    };

    const stmt = {
        type: "ExpressionStatement",
        expression: callExpr
    };
    return JSON.stringify(stmt);
}
function function_return(block, generator) {
    let value = generator.valueToCode(block, 'VALUE', 0) || DEFAULT_FLOAT_JSON;
    value = stripParens(value);

    const stmt = {
        type: "Return",
        value: JSON.parse(value)
    };

    return JSON.stringify(stmt);
}
function texture_sampler(block, generator) {
    let sampler = generator.valueToCode(block, 'SAMPLER', 0) || DEFAULT_FLOAT_JSON;
    let uv = generator.valueToCode(block, 'UV', 0) || DEFAULT_FLOAT_JSON;

    sampler = stripParens(sampler);
    uv = stripParens(uv);

    const code = {
        type: "BuiltInCall",
        function: "Texture",
        arguments: [JSON.parse(sampler), JSON.parse(uv)]
    };
    return [JSON.stringify(code), 0];
}

function func_param_getter(block, generator) {
    const paramName = block.getFieldValue('PARAM_NAME');
    if (!paramName || paramName === 'NONE') return [DEFAULT_FLOAT_JSON, 0];

    const expr = {
        type: "Variable",
        name: paramName
    };
    return [JSON.stringify(expr), 0];
}
function texture_variable_getter(block, generator) {
    const varName = block.getFieldValue('VAR_NAME');
    const code = {
        type: "Variable",
        name: varName
    };
    return [JSON.stringify(code), 0];
}
function perlin_noise(block, generator) {
    let uv = generator.valueToCode(block, 'UV', 0) || DEFAULT_VEC2_JSON;
    const uvJson = JSON.parse(stripParens(uv));

    let code = {
        type: "BuiltInCall",
        function: "PerlinNoise",
        arguments: [uvJson]
    }
    return [JSON.stringify(code), 0];
}
function fbm_noise(block, generator) {
    let uv = generator.valueToCode(block, 'UV', 0) || DEFAULT_VEC2_JSON;
    const uvJson = JSON.parse(stripParens(uv));

    let code = {
        type: "BuiltInCall",
        function: "FbmNoise",
        arguments: [uvJson]
    }
    return [JSON.stringify(code), 0];
}
function simple_x_noise(block, generator) {
    let uv = generator.valueToCode(block, 'UV', 0) || DEFAULT_VEC2_JSON;
    const uvJson = JSON.parse(stripParens(uv));

    let code = {
        type: "BuiltInCall",
        function: "SimplexNoise",
        arguments: [uvJson]
    }
    return [JSON.stringify(code), 0];
}
function random_noise(block, generator) {
    let uv = generator.valueToCode(block, 'UV', 0) || DEFAULT_VEC2_JSON;
    const uvJson = JSON.parse(stripParens(uv));

    let code = {
        type: "BuiltInCall",
        function: "RandomNoise",
        arguments: [uvJson]
    }
    return [JSON.stringify(code), 0];
}
function math_refract(block, generator) {
    let i = generator.valueToCode(block, 'I', 0) || DEFAULT_FLOAT_JSON;
    let n = generator.valueToCode(block, 'N', 0) || DEFAULT_FLOAT_JSON;
    let eta = generator.valueToCode(block, 'ETA', 0) || DEFAULT_FLOAT_JSON;

    i = stripParens(i);
    n = stripParens(n);
    eta = stripParens(eta);

    const code = {
        type: "BuiltInCall",
        function: "Refract",
        arguments: [JSON.parse(i), JSON.parse(n), JSON.parse(eta)]
    };
    return [JSON.stringify(code), 0];
}
function math_negate(block, generator) {
    let num = generator.valueToCode(block, 'NUM', 0) || DEFAULT_FLOAT_JSON;
    num = stripParens(num);

    const expression = {
        type: "UnaryOperation",
        op: "Negate", // Rust: UnaryOperator::Negate (-)
        operand: JSON.parse(num)
    };
    return [JSON.stringify(expression), 0];
}
// --- EnslGenerator Class ---
class EnslGenerator extends Blockly.Generator {
    constructor() {
        super('ENSL');
        this.forBlock = {};
        this.ORDER_ATOMIC = 0;
        this.ORDER_NONE = 99;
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

        // SHADER_TYPE 처리 로직 이동
        // main_function 블록을 먼저 찾아서 타입을 결정해야 합니다.
        let detectedShaderType = "Fragment"; // 기본값
        const mainBlock = blocks.find(b => b.type === 'main_function');
        if (mainBlock) {
            // 만약 블록 정의에 SHADER_TYPE 필드가 있다면 가져옴
            const val = mainBlock.getFieldValue('SHADER_TYPE');
            if (val) detectedShaderType = val;
        }
        const shader = {
            profile: "GLES",
            program_version: "300 es", // [수정] 300 -> 300 es
            shader_type: detectedShaderType, // [수정] 탐지된 값 사용
            //신규필드
            extensions: [],
            defines: [],
            default_precisions: standardPrecision,
            //--------
            structs: [],
            uniform_blocks: [],
            globals: [],
            functions: [],
        };

        blocks.forEach(block => {
            const code = this.blockToCode(block);

            // If the returned code is not a string, it's a tuple [code, precedence]
            // from an expression block. Top-level expressions are ignored.
            if (typeof code !== 'string') {
                return; // Continue to the next block
            }

            if (!code) return;

            let jsonBlock;
            try {
                jsonBlock = JSON.parse(code);
            } catch (e) {
                console.error("JSON Parse Error in block:", block.type, code);
                return;
            }

            switch (block.type) {
                case 'preprocessor_define':
                    shader.defines.push(jsonBlock);
                    break;

                case 'uniform_block_definition':
                    shader.uniform_blocks.push(jsonBlock);
                    break;

                case 'global_variable':
                    shader.globals.push(jsonBlock);
                    break;

                case 'struct_definition':
                    shader.structs.push(jsonBlock);
                    break;

                case 'main_function':
                case 'custom_function_def':
                    shader.functions.push(jsonBlock);
                    break;
            }
        });
        // GLSL은 함수가 사용되기 전에 정의되어야 하므로, 
        // main 함수를 배열의 가장 마지막으로 보냅니다.
        shader.functions.sort((a, b) => {
            if (a.name === 'main') return 1; // a가 main이면 뒤로 보냄 (return > 0)
            if (b.name === 'main') return -1; // b가 main이면 앞으로 보냄 (return < 0)
            return 0;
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
    'mat2_constructor': mat2_const,
    'mat3_constructor': mat3_const,
    'mat4_constructor': mat4_const,
    'mat2_elements_constructor': mat2_elements_const,
    'mat3_elements_constructor': mat3_elements_const,
    'mat4_elements_constructor': mat4_elements_const,
    'color2vec4_constructor': color2vec4_constructor,
    'single_vecs_constructor': single_vecs_constructor,
    'math_common1': math_common1,
    'math_common2': math_common2,
    'math_common3': math_common3,
    'math_negate': math_negate,
    'function_definition': function_definition,
    'time_getter': time_getter,
    'gl_fragcoord_getter': gl_fragcoord_getter,
    'out_color_getter': out_color_getter,
    'vector_component_access': vector_component_access,
    'uniform_block_definition': uniform_block_definition,
    'bitwise_not': bitwise_not,
    'type_cast': type_cast,
    'preprocessor_define': preprocessor_define,
    'struct_constructor': struct_constructor,
    'struct_member_access': struct_member_access,
    'struct_field': struct_field,
    'struct_definition': struct_definition,
    'struct_variable_declaration': struct_variable_declaration,
    'if_statement': if_statement,
    'elseif_statement': elseif_statement,
    'basic_repeat': basic_repeat,
    'while_repeat': while_repeat,
    'do_while_repeat': do_while_repeat,
    'logic_compare': logic_compare,
    'logic_negate': logic_negate,
    'logic_operation': logic_operation,
    'custom_function_def': custom_function_def,
    'custom_function_call': custom_function_call,
    'custom_function_call_void': custom_function_call_void,
    'math_refract': math_refract,
    'func_param_getter': func_param_getter,
    'function_return': function_return,
    'texture_sampler': texture_sampler,
    'texture_variable_getter': texture_variable_getter,
    'perlin_noise': perlin_noise,
    'fbm_noise': fbm_noise,
    'simple_x_noise': simple_x_noise,
    'random_noise': random_noise,
    
    // glsl_set_fragcolor_texture 블록용 코드 생성
    'glsl_set_fragcolor_texture': function (block, generator) {
        // [수정] generator.ORDER_NONE 대신 generator.ORDER_ATOMIC 사용
        let textureSampler = generator.valueToCode(block, 'TEXTURE_SAMPLER', generator.ORDER_ATOMIC) || DEFAULT_FLOAT_JSON;

        textureSampler = stripParens(textureSampler);

        const statement = {
            type: "Assignment",
            target: { type: "Variable", name: "_k_out_color" },
            expression: JSON.parse(textureSampler),
        };
        return JSON.stringify(statement);
    },

    // glsl_texture_sampler_2d 블록용 코드 생성
    'glsl_texture_sampler_2d': function (block, generator) {
        const samplerName = block.getFieldValue('SAMPLER_NAME');
        const texCoord = block.getFieldValue('TEX_COORD');

        // [핵심 수정] BuiltInCall (Texture)을 사용하여 JSON 구조 생성
        const expression = {
            type: "BuiltInCall",
            function: "Texture", // Rust/Wasm 백엔드 명세에 맞춰 "Texture" 또는 "texture" 사용
            arguments: [
                { type: "Variable", name: samplerName },
                { type: "Variable", name: texCoord }
            ]
        };
        // [수정] 튜플 형태로 반환할 때 상수 사용
        return [JSON.stringify(expression), generator.ORDER_ATOMIC];
    },
});
function setDefaultPrecision(LiteralName, precision) {
    let precisionStr = "Medium";
    switch (precision) {
        case 0:
            precisionStr = "Low";
            break;
        case 1:
            precisionStr = "Medium";
            break;
        case 2:
            precisionStr = "High";
            break;
        default:
            return;
    }

    const target = standardPrecision.find(e => e[0] === LiteralName);
    if (target) {
        target[1] = precisionStr;
    } else {
        console.error("Unknow Type");
    }
}
export { enslGenerator,setDefaultPrecision, standardPrecision};