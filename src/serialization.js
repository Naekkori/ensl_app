/**
 * @license
 * Copyright 2023 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from 'blockly/core';
import FieldPersistentDropdown from './fields/field_persistent_dropdown.js';

const storageKey = 'enslspace';
const dropdownStorageKey = 'dropdownFields';

/**
 * Saves the state of the workspace to browser's local storage.
 * @param {Blockly.Workspace} workspace Blockly workspace to save.
 */
export const save = function (workspace) {
  // Save main workspace
  const data = Blockly.serialization.workspaces.save(workspace);
  window.localStorage?.setItem(storageKey, JSON.stringify(data));

  // --- Save persistent dropdown states ---
  const dropdownFields = [];
  const blocks = workspace.getAllBlocks(false);
  for (const block of blocks) {
    for (const input of block.inputList) {
      for (const field of input.fieldRow) {
        if (field instanceof FieldPersistentDropdown) {
          const key = `field_persistent_dropdown_${block.id}_${field.name}`;
          const value = field.getValue();
          dropdownFields.push({ key, value });
        }
      }
    }
  }
  window.localStorage?.setItem(dropdownStorageKey, JSON.stringify(dropdownFields));
};

/**
 * Loads saved state from local storage into the given workspace.
 * @param {Blockly.Workspace} workspace Blockly workspace to load into.
 */
export const load = function (workspace) {
  const data = window.localStorage?.getItem(storageKey);
  if (!data) {
    const initialContent = {
      "blocks": {
        "languageVersion": 0,
        "blocks": [
          {
            "type": "main_function",
            "id": "initial",
            "x": 0,
            "y": 0,
            "fields": {
              "SHADER_TYPE": "Fragment"
            },
            "inputs": {
              "BODY": {
              }
            }
          }
        ]
      }
    };

    Blockly.serialization.workspaces.load(initialContent, workspace, false);
    return;
  }

  // Don't emit events during loading.
  Blockly.Events.disable();
  Blockly.serialization.workspaces.load(JSON.parse(data), workspace, false);
  Blockly.Events.enable();

  // --- Load persistent dropdown states ---
  const dropdownDataStr = window.localStorage?.getItem(dropdownStorageKey);
  if (dropdownDataStr) {
    try {
      const dropdownFields = JSON.parse(dropdownDataStr);
      if (Array.isArray(dropdownFields)) {
        Blockly.Events.disable();
        for (const item of dropdownFields) {
          // Key format: field_persistent_dropdown_<BLOCK_ID>_<FIELD_NAME>
          const keyParts = item.key.split('_');
          if (keyParts.length >= 5) {
            // Rejoin in case block ID or field name contains underscores
            const blockId = keyParts[3];
            const fieldName = keyParts.slice(4).join('_');
            
            const block = workspace.getBlockById(blockId);
            if (block) {
              const field = block.getField(fieldName);
              if (field instanceof FieldPersistentDropdown) {
                field.setValue(item.value);
              }
            }
          }
        }
        Blockly.Events.enable();
      }
    } catch (e) {
      console.error('Error loading dropdown fields state:', e);
    }
  }
};
