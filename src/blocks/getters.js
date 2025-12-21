import * as Blockly from 'blockly/core';
import {ENTRY_COLORS} from '../theme/entry_colors';
import FieldPersistentDropdown from '../fields/field_persistent_dropdown';

// --- Global Variable Getter ---
Blockly.Blocks['global_variable_getter'] = {
  init: function() {
    const dropdown = new FieldPersistentDropdown(function() {
      const sourceBlock = this.getSourceBlock();
      if (!sourceBlock || !sourceBlock.workspace) {
        return [['(initializing...    )', 'NONE']];
      }
      
      const options = [];
      const topBlocks = sourceBlock.workspace.getTopBlocks(false);
      topBlocks.forEach(block => {
        if (block.type === 'global_variable') {
          const varName = block.getFieldValue('NAME');
          options.push([varName, varName]);
        }
      });
      if (options.length === 0) {
        return [['(no global vars found)', 'NONE']];
      }
      return options;
    });

    this.appendDummyInput()
        .appendField(new Blockly.FieldImage("images/variable_icon.svg", 24, 24, "*"))
        .appendField(dropdown, 'VAR_NAME');
    this.setOutput(true, 'Expression');
    this.setColour(ENTRY_COLORS.VARIABLE);
    this.setTooltip('전역 변수의 값을 가져옵니다.');
    this.setHelpUrl('');
  }
};

// --- Local Variable Getter ---
Blockly.Blocks['variable_getter'] = {
  init: function() {
    const dropdown = new FieldPersistentDropdown(function() {
      const sourceBlock = this.getSourceBlock();
      if (!sourceBlock || !sourceBlock.workspace) {
        return [['(initializing...    )', 'NONE']];
      }

      const options = [];
      let currentBlock = sourceBlock;
      let functionBlock = null;
      let parentBlock = currentBlock.getParent();
      while (parentBlock) {
        if (parentBlock.type === 'main_function' || parentBlock.type === 'function_definition') {
          functionBlock = parentBlock;
          break;
        }
        parentBlock = parentBlock.getParent();
      }

      if (functionBlock) {
        const varDeclBlocks = functionBlock.getDescendants(false).filter(block =>
            block.type === 'variable_declaration' || block.type === 'struct_variable_declaration'
        );

        varDeclBlocks.forEach(block=>{
          var Varname = block.getFieldValue('NAME');
          if (!Varname){
            Varname = block.getFieldValue('VAR_NAME');
          }

          if (Varname) {
            options.push([Varname, Varname]);
          }
        });
      }
      
      const currentValue = this.getValue();
      const inOptions = options.some(opt => opt[1] === currentValue);
      if (currentValue && !inOptions && currentValue !== 'NONE') {
        options.unshift([currentValue, currentValue]);
      }
      
      if (options.length === 0) {
        return [['(no local vars found)', 'NONE']];
      }
      return options;
    });

    this.appendDummyInput()
        .appendField(new Blockly.FieldImage("images/variable_icon.svg", 24, 24, "*"))
        .appendField(dropdown, 'VAR_NAME');
    this.setOutput(true, 'Expression');
    this.setColour(ENTRY_COLORS.VARIABLE);
    this.setTooltip('변수의 값을 가져옵니다.');
    this.setHelpUrl('');
  }
};