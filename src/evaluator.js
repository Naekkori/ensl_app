
const CANT_EVALUATE = Symbol('CANT_EVALUATE');

function evaluateBlock(block) {
    if (!block) {
        return CANT_EVALUATE;
    }

    switch (block.type) {
        // Literals
        case 'literal_float':
        case 'literal_int':
        case 'literal_uint':
            return block.getFieldValue('NUM');

        // Vector Constructors
        case 'binary_operation': {
            const left = evaluateBlock(block.getInputTargetBlock('LEFT'));
            const right = evaluateBlock(block.getInputTargetBlock('RIGHT'));
            if (left === CANT_EVALUATE || right === CANT_EVALUATE) {
                return CANT_EVALUATE;
            }

            const op = block.getFieldValue('OP');
            switch (op) {
                case 'Add':
                    return left + right;
                case 'Subtract':
                    return left - right;
                case 'Multiply':
                    return left * right;
                case 'Divide':
                    return left / right;
                default:
                    return CANT_EVALUATE;
            }
        }
        case 'vec2_const': {
            const x = evaluateBlock(block.getInputTargetBlock('X'));
            const y = evaluateBlock(block.getInputTargetBlock('Y'));
            if (x === CANT_EVALUATE || y === CANT_EVALUATE) return CANT_EVALUATE;
            return `vec2(${x}, ${y})`;
        }
        case 'vec3_const': {
            const x = evaluateBlock(block.getInputTargetBlock('X'));
            const y = evaluateBlock(block.getInputTargetBlock('Y'));
            const z = evaluateBlock(block.getInputTargetBlock('Z'));
            if (x === CANT_EVALUATE || y === CANT_EVALUATE || z === CANT_EVALUATE) return CANT_EVALUATE;
            return `vec3(${x}, ${y}, ${z})`;
        }
        case 'vec4_const': {
            const x = evaluateBlock(block.getInputTargetBlock('X'));
            const y = evaluateBlock(block.getInputTargetBlock('Y'));
            const z = evaluateBlock(block.getInputTargetBlock('Z'));
            const w = evaluateBlock(block.getInputTargetBlock('W'));
            if (x === CANT_EVALUATE || y === CANT_EVALUATE || z === CANT_EVALUATE || w === CANT_EVALUATE) return CANT_EVALUATE;
            return `vec4(${x}, ${y}, ${z}, ${w})`;
        }

        // Math functions
        case 'math_common1': {
            const operand = evaluateBlock(block.getInputTargetBlock('OPERAND'));
            if (operand === CANT_EVALUATE) return CANT_EVALUATE;
            const operator = block.getFieldValue('OPERATOR');
            switch (operator) {
                case 'abs': return Math.abs(operand);
                case 'sqrt': return Math.sqrt(operand);
                case 'sin': return Math.sin(operand);
                case 'cos': return Math.cos(operand);
                case 'tan': return Math.tan(operand);
                case 'asin': return Math.asin(operand);
                case 'acos': return Math.acos(operand);
                case 'atan': return Math.atan(operand);
                default: return CANT_EVALUATE;
            }
        }
        case 'math_common2': {
            const a = evaluateBlock(block.getInputTargetBlock('A'));
            const b = evaluateBlock(block.getInputTargetBlock('B'));
            if (a === CANT_EVALUATE || b === CANT_EVALUATE) return CANT_EVALUATE;
            const operator = block.getFieldValue('OPERATOR');
            switch (operator) {
                case 'pow': return Math.pow(a, b);
                case 'atan2': return Math.atan2(a, b);
                default: return CANT_EVALUATE;
            }
        }
         case 'math_common3': {
            const a = evaluateBlock(block.getInputTargetBlock('A'));
            const b = evaluateBlock(block.getInputTargetBlock('B'));
            const c = evaluateBlock(block.getInputTargetBlock('C'));
            if (a === CANT_EVALUATE || b === CANT_EVALUATE) return CANT_EVALUATE;
            const operator = block.getFieldValue('OPERATOR');
            switch (operator) {
                case 'min': return Math.min(a, b);
                case 'max': return Math.max(a, b);
                case 'clamp':
                    if (c === CANT_EVALUATE) return CANT_EVALUATE;
                    return Math.min(Math.max(a, b), c);
                case 'mix':
                     if (c === CANT_EVALUATE) return CANT_EVALUATE;
                    return a * (1 - c) + b * c;
                default: return CANT_EVALUATE;
            }
        }

        // Bitwise
        case 'bitwise_not': {
            const operand = evaluateBlock(block.getInputTargetBlock('OPERAND'));
            if (operand === CANT_EVALUATE) return CANT_EVALUATE;
            return ~operand;
        }

        // Other cases that cannot be evaluated
        default:
            return CANT_EVALUATE;
    }
}

export { evaluateBlock, CANT_EVALUATE };
