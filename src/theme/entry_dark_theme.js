import * as Blockly from 'blockly/core';
import {ENTRY_COLORS} from './entry_colors';

export const entryDarkTheme = Blockly.Theme.defineTheme('entry-dark', {
    'base': Blockly.Themes.Dark,
    'categoryStyles': {
        'start_category': {
            'colour': ENTRY_COLORS.START
        },
        'flow_category': {
            'colour': ENTRY_COLORS.FLOW
        },
        'moving_category': {
            'colour': ENTRY_COLORS.MOVING
        },
        'looks_category': {
            'colour': ENTRY_COLORS.LOOKS
        },
        'brush_category': {
            'colour': ENTRY_COLORS.BRUSH
        },
        'text_category': {
            'colour': ENTRY_COLORS.TEXT
        },
        'sound_category': {
            'colour': ENTRY_COLORS.SOUND
        },
        'judge_category': {
            'colour': ENTRY_COLORS.JUDGE
        },
        'calc_category': {
            'colour': ENTRY_COLORS.CALC
        },
        'variable_category': {
            'colour': ENTRY_COLORS.VARIABLE
        },
        'func_category': {
            'colour': ENTRY_COLORS.FUNC
        },
        'expansion_category': {
            'colour': ENTRY_COLORS.EXPANSION
        },
        'hardware_category': {
            'colour': ENTRY_COLORS.HARDWARE
        }
    },
    'blockStyles': {
        'start_blocks': {
            'colourPrimary': ENTRY_COLORS.START,
            'colourSecondary': ENTRY_COLORS.START,
            'colourTertiary': ENTRY_COLORS.START
        },
        'flow_blocks': {
            'colourPrimary': ENTRY_COLORS.FLOW,
            'colourSecondary': ENTRY_COLORS.FLOW,
            'colourTertiary': ENTRY_COLORS.FLOW
        },
        'moving_blocks': {
            'colourPrimary': ENTRY_COLORS.MOVING,
            'colourSecondary': ENTRY_COLORS.MOVING,
            'colourTertiary': ENTRY_COLORS.MOVING
        },
        'looks_blocks': {
            'colourPrimary': ENTRY_COLORS.LOOKS,
            'colourSecondary': ENTRY_COLORS.LOOKS,
            'colourTertiary': ENTRY_COLORS.LOOKS
        },
        'brush_blocks': {
            'colourPrimary': ENTRY_COLORS.BRUSH,
            'colourSecondary': ENTRY_COLORS.BRUSH,
            'colourTertiary': ENTRY_COLORS.BRUSH
        },
        'text_blocks': {
            'colourPrimary': ENTRY_COLORS.TEXT,
            'colourSecondary': ENTRY_COLORS.TEXT,
            'colourTertiary': ENTRY_COLORS.TEXT
        },
        'sound_blocks': {
            'colourPrimary': ENTRY_COLORS.SOUND,
            'colourSecondary': ENTRY_COLORS.SOUND,
            'colourTertiary': ENTRY_COLORS.SOUND
        },
        'judge_blocks': {
            'colourPrimary': ENTRY_COLORS.JUDGE,
            'colourSecondary': ENTRY_COLORS.JUDGE,
            'colourTertiary': ENTRY_COLORS.JUDGE
        },
        'calc_blocks': {
            'colourPrimary': ENTRY_COLORS.CALC,
            'colourSecondary': ENTRY_COLORS.CALC,
            'colourTertiary': ENTRY_COLORS.CALC
        },
        'variable_blocks': {
            'colourPrimary': ENTRY_COLORS.VARIABLE,
            'colourSecondary': ENTRY_COLORS.VARIABLE,
            'colourTertiary': ENTRY_COLORS.VARIABLE
        },
        'func_blocks': {
            'colourPrimary': ENTRY_COLORS.FUNC,
            'colourSecondary': ENTRY_COLORS.FUNC,
            'colourTertiary': ENTRY_COLORS.FUNC
        },
        'expansion_blocks': {
            'colourPrimary': ENTRY_COLORS.EXPANSION,
            'colourSecondary': ENTRY_COLORS.EXPANSION,
            'colourTertiary': ENTRY_COLORS.EXPANSION
        },
        'hardware_blocks': {
            'colourPrimary': ENTRY_COLORS.HARDWARE,
            'colourSecondary': ENTRY_COLORS.HARDWARE,
            'colourTertiary': ENTRY_COLORS.HARDWARE
        }
    },
    'componentStyles': {
        'workspaceBackgroundColour': '#1e1e1e',
        'toolboxBackgroundColour': '#252526',
        'toolboxForegroundColour': '#fff',
        'flyoutBackgroundColour': '#252526',
        'flyoutForegroundColour': '#ccc',
        'flyoutOpacity': 1,
        'scrollbarColour': '#797979',
        'insertionMarkerColour': '#fff',
        'insertionMarkerOpacity': 0.3,
        'scrollbarOpacity': 0.4,
        'cursorColour': '#d0d0d0'
    },
    'fontStyle': {
        'family': 'NanumGothic, sans-serif'
    }
});
