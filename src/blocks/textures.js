// src/blocks/textures.js

import * as Blockly from 'blockly';

// glsl_set_fragcolor_texture 블록 정의
Blockly.Blocks['glsl_set_fragcolor_texture'] = {
    init: function() {
        this.appendValueInput('TEXTURE_SAMPLER')
            .setCheck('Texture') // 'Texture' 타입의 값만 받도록 설정 (나중에 정의할 수 있음)
            .appendField('Set FragColor from Texture');
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour(230); // 적절한 색상
        this.setTooltip('Sets gl_FragColor from a sampled texture.');
        this.setHelpUrl('');
    }
};

// glsl_texture_sampler_2d 블록 정의
Blockly.Blocks['glsl_texture_sampler_2d'] = {
    init: function() {
        this.appendDummyInput()
            .appendField('Sample texture')
            .appendField(new Blockly.FieldTextInput('u_textureSampler'), 'SAMPLER_NAME')
            .appendField('at')
            .appendField(new Blockly.FieldTextInput('v_texCoord'), 'TEX_COORD');
        this.setOutput(true, 'Texture'); // 'Texture' 타입의 값을 출력
        this.setColour(230); // 적절한 색상
        this.setTooltip('Samples a 2D texture at specified texture coordinates.');
        this.setHelpUrl('');
    }
};

export const blocks = {
    glsl_set_fragcolor_texture: Blockly.Blocks['glsl_set_fragcolor_texture'],
    glsl_texture_sampler_2d: Blockly.Blocks['glsl_texture_sampler_2d'],
};
