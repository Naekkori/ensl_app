import { PopupMsg } from './popup.js';

/**
 * 니지이로 그래픽엔진 (WEBGL)
 */
const TEXTLOGO = "NIJIIRO";
const VERSION = "1.0.0";
var SYSTEM_METRICS = {
    FPS: 0,
    GPUVENDOR: "",
}
var CANVAS_SELECTOR;

/**
 * Creates and manages a VS Code-style status bar.
 * This function is idempotent and returns a manager object to interact with the status bar.
 * @returns {{ 
 *   elements: { fpsElement: HTMLElement, gpuElement: HTMLElement }, // errorElement is now dynamic
 *   addItem: (id: string, options: { text: string, align?: 'left'|'right', onClick?: function, classNames?: string[] }) => HTMLElement,
 *   removeItem: (id: string) => void
 * }}
 */
const createStatusBar = (() => {
    let statusBar = null;
    let leftContainer = null;
    let rightContainer = null;
    const items = {}; // Private registry for dynamic items

    const init = () => {
        if (statusBar) return; // Already initialized

        statusBar = document.createElement('div');
        statusBar.className = 'status-bar';

        leftContainer = document.createElement('div');
        leftContainer.className = 'status-bar-side left';

        rightContainer = document.createElement('div');
        rightContainer.className = 'status-bar-side right';

        statusBar.appendChild(leftContainer);
        statusBar.appendChild(rightContainer);
        document.body.appendChild(statusBar);
    };

    // Ensure the bar is initialized
    init();

    // The manager object that will be returned, caching it for idempotency.
    let manager = null;

    return () => {
        if (manager) return manager; // Return cached manager

        // --- Create built-in items only on first call ---

        // FPS Item with Popup
        const fpsWrapper = document.createElement('div');
        fpsWrapper.className = 'status-item-wrapper';

        const popup = document.createElement('div');
        popup.className = 'status-popup';
        const gpuElement = document.createElement('p');
        gpuElement.id = 'niji-gpu-display';
        gpuElement.textContent = 'GPU: Unknown';
        popup.appendChild(gpuElement);

        const fpsItem = document.createElement('div');
        fpsItem.className = 'status-bar-item';
        const fpsElement = document.createElement('span');
        fpsElement.id = 'niji-fps-display';
        fpsElement.textContent = 'FPS: 0';
        fpsItem.appendChild(fpsElement);

        fpsWrapper.appendChild(fpsItem);
        fpsWrapper.appendChild(popup);

        fpsItem.addEventListener('click', (event) => {
            popup.classList.toggle('show');
            event.stopPropagation();
        });

        leftContainer.appendChild(fpsWrapper);

        // Hide popup when clicking outside
        document.addEventListener('click', (event) => {
            if (!popup.contains(event.target) && !fpsItem.contains(event.target)) {
                popup.classList.remove('show');
            }
        });

        // --- Define Manager ---
        manager = {
            elements: { fpsElement, gpuElement }, // No errorElement here, it's dynamic
            addItem: (id, { text = '', align = 'left', onClick = null, classNames = [] }) => {
                if (items[id]) {
                    // Update existing item if found
                    const existingItem = items[id];
                    existingItem.textContent = text;
                    // Re-attach event listener if onClick changes
                    if (onClick) {
                        const oldOnClick = existingItem._onClick; // Store old handler if needed
                        if (oldOnClick) existingItem.removeEventListener('click', oldOnClick);
                        existingItem.addEventListener('click', onClick);
                        existingItem._onClick = onClick;
                        existingItem.style.cursor = 'pointer';
                    } else {
                        existingItem.style.cursor = 'default';
                        if (existingItem._onClick) existingItem.removeEventListener('click', existingItem._onClick);
                    }
                    return existingItem;
                }

                const item = document.createElement('div');
                item.className = 'status-bar-item ' + classNames.join(' ');
                item.id = `status-item-${id}`;
                item.textContent = text;

                if (onClick) {
                    item.style.cursor = 'pointer';
                    item.addEventListener('click', onClick);
                    item._onClick = onClick; // Store handler for potential removal
                }

                const container = align === 'right' ? rightContainer : leftContainer;
                container.appendChild(item);

                items[id] = item;
                return item;
            },
            removeItem: (id) => {
                if (items[id]) {
                    if (items[id]._onClick) {
                        items[id].removeEventListener('click', items[id]._onClick);
                    }
                    items[id].remove();
                    delete items[id];
                }
            }
        };

        return manager;
    };
})();


export default class Nijiiro {
    constructor(canvasSelector) {
        CANVAS_SELECTOR = canvasSelector;
        this.canvas = document.querySelector(canvasSelector);
        this.gl = null;
        this.program = null;

        // Locations
        this.uTimeLoc = null;
        this.uResolutionLoc = null;

        // UBO Related
        this.sceneUBO = null; // UBO 버퍼 객체 저장
        this.BINDING_POINT_SCENE = 0; // SceneData는 0번 포트 고정

        this.animationFrameId = null;

        this.frameCount = 0;
        this.lastFpsUpdateTime = performance.now();

        this.statusBarManager = createStatusBar();
        this.fpsDisplayElement = this.statusBarManager.elements.fpsElement;
        this.gpuDisplayElement = this.statusBarManager.elements.gpuElement;
        this.errorButtonId = 'shader-error-btn';

        this.renderLoop = this.renderLoop.bind(this);
        this.init();
    }

    init() {
        this.statusBarManager.removeItem(this.errorButtonId); // Clear any old error button
        if (!this.canvas) {
            this.showError('Canvas element not found.');
            return;
        }
        this.gl = this.canvas.getContext("webgl2");
        if (!this.gl) {
            this.showError("WebGL2를 지원하지 않습니다.");
            return;
        }

        const debugInfo = this.gl.getExtension('WEBGL_debug_renderer_info');
        if (debugInfo) {
            SYSTEM_METRICS.GPUVENDOR = this.gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
            this.gpuDisplayElement.textContent = `GPU: ${SYSTEM_METRICS.GPUVENDOR}`;
        }

        this.resize();
        this.setupBuffer();
        this.renderLoop();
    }

    renderLoop(currentTime) {
        if (!this.gl) return;
        this.clear(0.1, 0.2, 0.3, 1.0);

        const timeInSeconds = currentTime * 0.001;

        if (this.program) {
            this.gl.useProgram(this.program);

            // 1. 기존 Uniform 업데이트
            if (this.uTimeLoc) this.gl.uniform1f(this.uTimeLoc, timeInSeconds);
            if (this.uResolutionLoc) this.gl.uniform2f(this.uResolutionLoc, this.canvas.width, this.canvas.height);

            // 2. [추가] UBO 데이터 업데이트 (SceneData)
            // 만약 SceneData 블록이 있고 버퍼가 생성되었다면 시간을 업데이트합니다.
            if (this.sceneUBO) {
                this.gl.bindBuffer(this.gl.UNIFORM_BUFFER, this.sceneUBO);
                // std140 레이아웃에서 float time은 첫 번째 위치(offset 0)라고 가정
                // 필요한 데이터만큼 Float32Array로 만들어 덮어씁니다.
                const data = new Float32Array([timeInSeconds]);
                this.gl.bufferSubData(this.gl.UNIFORM_BUFFER, 0, data);
                this.gl.bindBuffer(this.gl.UNIFORM_BUFFER, null); // Unbind
            }

            this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4);
        }
        this.updateFPS(currentTime);
        this.animationFrameId = requestAnimationFrame(this.renderLoop);
    }

    updateFPS(currentTime) {
        this.frameCount++;
        const deltaTime = currentTime - this.lastFpsUpdateTime;
        if (deltaTime >= 1000) {
            SYSTEM_METRICS.FPS = this.frameCount;
            if (this.fpsDisplayElement) {
                this.fpsDisplayElement.textContent = `FPS: ${SYSTEM_METRICS.FPS}`;
            }
            this.frameCount = 0;
            this.lastFpsUpdateTime = currentTime;
        }
    }

    destroy() {
        if (this.animationFrameId) cancelAnimationFrame(this.animationFrameId);
        // Do not remove status bar elements, as it's managed by createStatusBar and persists.
        this.gl = null;
    }

    resize() {
        if (!this.gl) return;
        const displayWidth = this.canvas.clientWidth;
        const displayHeight = this.canvas.clientHeight;
        if (this.canvas.width !== displayWidth || this.canvas.height !== displayHeight) {
            this.canvas.width = displayWidth;
            this.canvas.height = displayHeight;
        }
        this.gl.viewport(0, 0, this.gl.drawingBufferWidth, this.gl.drawingBufferHeight);
    }

    clear(r = 0, g = 0, b = 0, a = 1) {
        if (!this.gl) return;
        this.gl.clearColor(r, g, b, a);
        this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT);
    }

    setupBuffer() {
        if (!this.gl) return;
        const positions = [-1.0, 1.0, 1.0, 1.0, -1.0, -1.0, 1.0, -1.0];
        const positionBuffer = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, positionBuffer);
        this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array(positions), this.gl.STATIC_DRAW);
    }

    loadShader(fragmentShaderSource, objectType) {
        if (!this.gl) return;
        this.statusBarManager.removeItem(this.errorButtonId);

        // Clear previous program and UBOs if switching object types or reloading
        if (this.program) {
            this.gl.deleteProgram(this.program);
            this.program = null;
        }
        if (this.sceneUBO) {
            this.gl.deleteBuffer(this.sceneUBO);
            this.sceneUBO = null;
        }

        switch (objectType) {
            case 'fragment_shader':
                const vertexShaderSource_fragment = `#version 300 es\nin vec2 a_position;\nvoid main() {\n    gl_Position = vec4(a_position, 0.0, 1.0);
}`;
                let finalFragmentSource = fragmentShaderSource.trim();
                const versionIndex = finalFragmentSource.indexOf("#version");
                if (versionIndex > 0) finalFragmentSource = finalFragmentSource.substring(versionIndex);

                const vertexShader_fragment = this.createShader(this.gl.VERTEX_SHADER, vertexShaderSource_fragment.trim());
                const fragmentShader_fragment = this.createShader(this.gl.FRAGMENT_SHADER, finalFragmentSource);

                if (!vertexShader_fragment || !fragmentShader_fragment) return;

                const program_fragment = this.createProgram(vertexShader_fragment, fragmentShader_fragment);
                if (program_fragment) {
                    this.program = program_fragment;
                    this.gl.useProgram(this.program);

                    this.uTimeLoc = this.gl.getUniformLocation(this.program, "u_time");
                    this.uResolutionLoc = this.gl.getUniformLocation(this.program, "u_resolution");
                    this.setupUniformBlocks(this.program);

                    const positionLocation = this.gl.getAttribLocation(this.program, "a_position");
                    this.gl.enableVertexAttribArray(positionLocation);
                    this.gl.vertexAttribPointer(positionLocation, 2, this.gl.FLOAT, false, 0, 0);
                }
                break;
            case '3d_model':
                // TODO: Implement 3D model specific shader loading and setup
                // This would involve loading vertex/fragment shaders for 3D, setting up VBOs,
                // uniforms for model-view-projection matrices, etc.
                console.warn("3D Model object type is not yet fully implemented in Nijiiro.");
                this.showError("3D 모델 렌더링은 아직 구현되지 않았습니다.");
                break;
            case '2d_sprite':
                // TODO: Implement 2D sprite specific shader loading and setup
                // This would involve setting up shaders for textured quads,
                // uniforms for position, scale, rotation, texture, etc.
                console.warn("2D Sprite object type is not yet fully implemented in Nijiiro.");
                this.showError("2D 스프라이트 렌더링은 아직 구현되지 않았습니다.");
                break;
            default:
                console.warn(`Unknown object type: ${objectType}. Falling back to fragment shader.`);
                this.showError(`알 수 없는 오브젝트 유형: ${objectType}`);
                // Fallback to existing fragment shader logic
                const vertexShaderSource_default = `#version 300 es\nin vec2 a_position;\nvoid main() {\n    gl_Position = vec4(a_position, 0.0, 1.0);
}`;
                let finalFragmentSource_default = fragmentShaderSource.trim();
                const versionIndex_default = finalFragmentSource_default.indexOf("#version");
                if (versionIndex_default > 0) finalFragmentSource_default = finalFragmentSource_default.substring(versionIndex_default);

                const vertexShader_default = this.createShader(this.gl.VERTEX_SHADER, vertexShaderSource_default.trim());
                const fragmentShader_default = this.createShader(this.gl.FRAGMENT_SHADER, finalFragmentSource_default);

                if (!vertexShader_default || !fragmentShader_default) return;

                const program_default = this.createProgram(vertexShader_default, fragmentShader_default);
                if (program_default) {
                    this.program = program_default;
                    this.gl.useProgram(this.program);

                    this.uTimeLoc = this.gl.getUniformLocation(this.program, "u_time");
                    this.uResolutionLoc = this.gl.getUniformLocation(this.program, "u_resolution");
                    this.setupUniformBlocks(this.program);

                    const positionLocation = this.gl.getAttribLocation(this.program, "a_position");
                    this.gl.enableVertexAttribArray(positionLocation);
                    this.gl.vertexAttribPointer(positionLocation, 2, this.gl.FLOAT, false, 0, 0);
                }
                break;
        }
    }
    // UBO 설정 함수
    setupUniformBlocks(program) {
        // "SceneData" 라는 이름의 유니폼 블록 인덱스를 찾습니다.
        const blockName = "SceneData";
        const blockIndex = this.gl.getUniformBlockIndex(program, blockName);

        // 만약 셰이더에 SceneData 블록이 존재한다면 (인덱스가 INVALID가 아니라면)
        if (blockIndex !== this.gl.INVALID_INDEX) {
            // 1. 블록 인덱스를 바인딩 포인트 0번에 연결 (셰이더의 binding=0 대신 수행)
            this.gl.uniformBlockBinding(program, blockIndex, this.BINDING_POINT_SCENE);

            // 2. 버퍼 생성
            this.sceneUBO = this.gl.createBuffer();
            this.gl.bindBuffer(this.gl.UNIFORM_BUFFER, this.sceneUBO);

            // 3. 버퍼 크기 할당 (std140 규칙에 따라 넉넉하게 잡거나 정확하게 계산)
            // 여기서는 float time (4바이트) 하나라고 가정하고, 넉넉히 16바이트(vec4 크기) 할당
            // 동적으로 자주 바뀌므로 DYNAMIC_DRAW
            this.gl.bufferData(this.gl.UNIFORM_BUFFER, 16, this.gl.DYNAMIC_DRAW);

            // 4. 버퍼를 바인딩 포인트 0번에 바인딩 (Buffer Base)
            this.gl.bindBufferBase(this.gl.UNIFORM_BUFFER, this.BINDING_POINT_SCENE, this.sceneUBO);
            
            this.gl.bindBuffer(this.gl.UNIFORM_BUFFER, null); // 설정 끝났으니 바인딩 해제
        }
    }

    // Helper to show errors as a button
    showError(errorMessage) {
        let createPre = document.createElement("pre");
        createPre.textContent = errorMessage;
        this.statusBarManager.addItem(this.errorButtonId, {
            text: 'Shader Error!',
            align: 'left',
            classNames: ['error-item'], // Add a class for specific styling
            onClick: () => {
                new PopupMsg("셰이더 오류", createPre, "확인").show();
            }
        });
    }

    createShader(type, source) {
        const shader = this.gl.createShader(type);
        this.gl.shaderSource(shader, source);
        this.gl.compileShader(shader);
        if (!this.gl.getShaderParameter(shader, this.gl.COMPILE_STATUS)) {
            const infoLog = this.gl.getShaderInfoLog(shader);
            this.showError(`셰이더 컴파일 오류: ${infoLog}`);
            this.gl.deleteShader(shader);
            return null;
        }
        return shader;
    }

    createProgram(vertexShader, fragmentShader) {
        const program = this.gl.createProgram();
        this.gl.attachShader(program, vertexShader);
        this.gl.attachShader(program, fragmentShader);
        this.gl.linkProgram(program);
        if (!this.gl.getProgramParameter(program, this.gl.LINK_STATUS)) {
            const infoLog = this.gl.getProgramInfoLog(program);
            this.showError(`셰이더 프로그램 링크 오류: ${infoLog}`);
            return null;
        }
        return program;
    }
}

function sayhello() {
    const rainbow = ["red", "orange", "yellow", "green", "blue", "indigo", "violet"];
    let formatString = "";
    let styles = [];
    let rainbowIndex = 0;
    [...TEXTLOGO].forEach(char => {
        formatString += `%c${char}`;
        styles.push(`color: ${rainbow[rainbowIndex]}; font-family: 'Courier New', Courier, monospace; font-size: 45px; font-weight: bold;`);
        rainbowIndex = (rainbowIndex + 1) % rainbow.length;
    });
    console.log(formatString, ...styles);
    console.log(`니지이로 그래픽엔진 버전 ${VERSION}`);
}

sayhello();
