import { PopupMsg } from './popup.js';
import { mat4, vec3 } from 'gl-matrix'; // For 3D/2D transforms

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
        this.camera = null; // New: Camera object
        this.renderableObjects = []; // New: Array to hold all renderable objects

        this.animationFrameId = null;

        this.frameCount = 0;
        this.lastFpsUpdateTime = performance.now();

        this.statusBarManager = createStatusBar();
        this.fpsDisplayElement = this.statusBarManager.elements.fpsElement;
        this.gpuDisplayElement = this.statusBarManager.elements.gpuElement;
        this.errorButtonId = 'shader-error-btn';
        this.BINDING_POINT_SCENE = 0; // Uniform block binding point for SceneData
        this.onObjectMoved = null; // 오브젝트 이동 시 호출될 콜백 함수

        this.draggingObject = null;
        this.dragOffset = { x: 0, y: 0 };
        this.initInputEvents();
        this.renderLoop = this.renderLoop.bind(this);
        this.init();
    }

    init() {
        this.statusBarManager.removeItem(this.errorButtonId); // Clear any old error button
        if (!this.canvas) {
            this.showError('Canvas element not found.');
            return;
        }
        this.gl = this.canvas.getContext("webgl2", { antialias: true }); // Enable antialiasing
        if (!this.gl) {
            this.showError("WebGL2를 지원하지 않습니다.");
            return;
        }

        const debugInfo = this.gl.getExtension('WEBGL_debug_renderer_info');
        if (debugInfo) {
            SYSTEM_METRICS.GPUVENDOR = this.gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
            this.gpuDisplayElement.textContent = `GPU: ${SYSTEM_METRICS.GPUVENDOR}`;
        }

        // Setup a default camera
        this.camera = {
            position: vec3.fromValues(0, 0, 3), // Initial camera position
            lookAt: vec3.fromValues(0, 0, 0),   // Pointing at the origin
            up: vec3.fromValues(0, 1, 0),       // Up direction
            fov: Math.PI / 4,                   // 45 degrees field of view
            near: 0.1,                          // Near clipping plane
            far: 100,                           // Far clipping plane
            viewMatrix: mat4.create(),
            projectionMatrix: mat4.create(),
            viewProjectionMatrix: mat4.create(),
            update: function (aspectRatio) {
                mat4.lookAt(this.viewMatrix, this.position, this.lookAt, this.up);
                mat4.perspective(this.projectionMatrix, this.fov, aspectRatio, this.near, this.far);
                mat4.multiply(this.viewProjectionMatrix, this.projectionMatrix, this.viewMatrix);
            }
        };

        this.resize();
        this.renderLoop();
    }

    initInputEvents() {
        this.canvas.addEventListener('mousedown', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;

            //렌더링 역순
            for (let i = this.renderableObjects.length - 1; i >= 0; i--) {
                const obj = this.renderableObjects[i];
                // 2D 스프라이트이고 보일 때만 체크
                if (obj.type === '2d_sprite' && obj.visible !== false) {
                    if (this._isPointInObject(obj, mouseX, mouseY)) {
                        this.draggingObject = obj;
                        this.dragOffset = {
                            x: mouseX - obj.x,
                            y: mouseY - obj.y
                        };
                        break;
                    }
                }
            }
        });

        window.addEventListener('mousemove', (e) => {
            if (!this.draggingObject) return;
            const rect = this.canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;

            this.draggingObject.x = mouseX - this.dragOffset.x;
            this.draggingObject.y = mouseY - this.dragOffset.y;

            this._updateSpriteMvpMatrix(this.draggingObject);
        });

        window.addEventListener('mouseup', (e) => {
            if (this.draggingObject && this.onObjectMoved) {
                this.onObjectMoved(this.draggingObject.id, this.draggingObject.x, this.draggingObject.y);
            }
            this.draggingObject = null;
        });

    }

    renderLoop(currentTime) {
        if (!this.gl) return;
        this.clear(0.1, 0.2, 0.3, 1.0); // Clear the canvas

        const timeInSeconds = currentTime * 0.001;
        const aspectRatio = this.canvas.clientWidth / this.canvas.clientHeight;
        this.camera.update(aspectRatio);

        // 렌더링 순서는 this.renderableObjects 배열의 순서를 따릅니다.
        // setObjectOrder 메서드를 통해 외부에서 제어됩니다.
        this.renderableObjects.forEach(obj => {
            // 오브젝트가 보이지 않으면 렌더링 건너뛰기
            if (obj.visible === false) return; // Added this line

            if (!obj.program) return;

            this.gl.useProgram(obj.program);

            // Update common uniforms
            if (obj.uTimeLoc) this.gl.uniform1f(obj.uTimeLoc, timeInSeconds);
            if (obj.uResolutionLoc) this.gl.uniform2f(obj.uResolutionLoc, this.canvas.width, this.canvas.height);

            // Update UBO (if present for this object)
            if (obj.sceneUBO) {
                this.gl.bindBuffer(this.gl.UNIFORM_BUFFER, obj.sceneUBO);
                const data = new Float32Array([timeInSeconds]);
                this.gl.bufferSubData(this.gl.UNIFORM_BUFFER, 0, data);
                this.gl.bindBuffer(this.gl.UNIFORM_BUFFER, null);
            }

            // Bind VAO/VBO for the object
            if (obj.vao) {
                this.gl.bindVertexArray(obj.vao);
            }

            // Update type-specific uniforms and render
            switch (obj.type) {
                case 'fragment_shader':
                case 'framebuffer': // Framebuffer rendering will often be a fullscreen pass too
                    this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4);
                    break;
                case '3d_model':
                    // Reset model matrix to identity
                    mat4.identity(obj.modelMatrix);
                    // Example: Rotate the model over time
                    mat4.rotateY(obj.modelMatrix, obj.modelMatrix, timeInSeconds * 0.5);
                    mat4.rotateX(obj.modelMatrix, obj.modelMatrix, timeInSeconds * 0.3);

                    if (obj.uModelMatrixLoc) this.gl.uniformMatrix4fv(obj.uModelMatrixLoc, false, obj.modelMatrix);
                    if (obj.uViewProjectionMatrixLoc) this.gl.uniformMatrix4fv(obj.uViewProjectionMatrixLoc, false, this.camera.viewProjectionMatrix);
                    this.gl.drawArrays(this.gl.TRIANGLES, 0, obj.vertexCount); // Assuming obj has vertexCount
                    break;
                case '2d_sprite':
                    // TODO: Set 2D sprite specific uniforms (MVP matrix for 2D, texture)
                    if (obj.uMvpMatrixLoc) this.gl.uniformMatrix4fv(obj.uMvpMatrixLoc, false, obj.mvpMatrix);
                    if (obj.texture && obj.uTextureSamplerLoc) {
                        this.gl.activeTexture(this.gl.TEXTURE0);
                        this.gl.bindTexture(this.gl.TEXTURE_2D, obj.texture);
                        this.gl.uniform1i(obj.uTextureSamplerLoc, 0);
                    }
                    this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4); // Assuming quad for sprite
                    break;
            }

            if (obj.vao) {
                this.gl.bindVertexArray(null);
            }
        });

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
        // Clean up all renderable objects' resources
        this.renderableObjects.forEach(obj => {
            if (obj.program) this.gl.deleteProgram(obj.program);
            if (obj.vao) this.gl.deleteVertexArray(obj.vao);
            if (obj.vbo) this.gl.deleteBuffer(obj.vbo); // This is now positionVbo for 3D models
            if (obj.normalVbo) this.gl.deleteBuffer(obj.normalVbo);
            if (obj.texCoordVbo) this.gl.deleteBuffer(obj.texCoordVbo);
            if (obj.sceneUBO) this.gl.deleteBuffer(obj.sceneUBO);
            // TODO: Delete textures, framebuffers for obj.type 'framebuffer' or '2d_sprite'
        });
        this.renderableObjects = [];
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

    // Helper to setup a fullscreen quad VAO/VBO for fragment shaders and sprites
    _setupFullscreenQuad() {
        if (!this.gl) return { vao: null, vbo: null };

        const positions = new Float32Array([
            -1.0, 1.0, // Top-left
            1.0, 1.0, // Top-right
            -1.0, -1.0, // Bottom-left
            1.0, -1.0, // Bottom-right
        ]);
        // Also include texture coordinates for sprites
        const texCoords = new Float32Array([
            0.0, 1.0, // Top-left
            1.0, 1.0, // Top-right
            0.0, 0.0, // Bottom-left
            1.0, 0.0, // Bottom-right
        ]);

        const vao = this.gl.createVertexArray();
        this.gl.bindVertexArray(vao);

        const positionBuffer = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, positionBuffer);
        this.gl.bufferData(this.gl.ARRAY_BUFFER, positions, this.gl.STATIC_DRAW);
        this.gl.enableVertexAttribArray(0); // Assuming a_position is layout(location = 0)
        this.gl.vertexAttribPointer(0, 2, this.gl.FLOAT, false, 0, 0);

        const texCoordBuffer = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, texCoordBuffer);
        this.gl.bufferData(this.gl.ARRAY_BUFFER, texCoords, this.gl.STATIC_DRAW);
        this.gl.enableVertexAttribArray(1); // Assuming a_texCoord is layout(location = 1)
        this.gl.vertexAttribPointer(1, 2, this.gl.FLOAT, false, 0, 0);

        this.gl.bindVertexArray(null); // Unbind VAO
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, null); // Unbind VBO

        return { vao, vbo: positionBuffer, texCoordVbo: texCoordBuffer };
    }

    // Helper to setup a basic cube geometry
    _setupCubeGeometry() {
        if (!this.gl) return { vao: null, positionVbo: null, normalVbo: null, texCoordVbo: null, vertexCount: 0 };

        // prettier-ignore
        const positions = new Float32Array([
            // Front face
            -1.0, -1.0, 1.0, 1.0, -1.0, 1.0, 1.0, 1.0, 1.0,
            1.0, 1.0, 1.0, -1.0, 1.0, 1.0, -1.0, -1.0, 1.0,

            // Back face
            -1.0, -1.0, -1.0, -1.0, 1.0, -1.0, 1.0, 1.0, -1.0,
            1.0, 1.0, -1.0, 1.0, -1.0, -1.0, -1.0, -1.0, -1.0,

            // Top face
            -1.0, 1.0, -1.0, -1.0, 1.0, 1.0, 1.0, 1.0, 1.0,
            1.0, 1.0, 1.0, 1.0, 1.0, -1.0, -1.0, 1.0, -1.0,

            // Bottom face
            -1.0, -1.0, -1.0, 1.0, -1.0, -1.0, 1.0, -1.0, 1.0,
            1.0, -1.0, 1.0, -1.0, -1.0, 1.0, -1.0, -1.0, -1.0,

            // Right face
            1.0, -1.0, -1.0, 1.0, 1.0, -1.0, 1.0, 1.0, 1.0,
            1.0, 1.0, 1.0, 1.0, -1.0, 1.0, 1.0, -1.0, -1.0,

            // Left face
            -1.0, -1.0, -1.0, -1.0, -1.0, 1.0, -1.0, 1.0, 1.0,
            -1.0, 1.0, 1.0, -1.0, 1.0, -1.0, -1.0, -1.0, -1.0,
        ]);

        // prettier-ignore
        const normals = new Float32Array([
            // Front
            0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0,
            0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0,

            // Back
            0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0,
            0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0,

            // Top
            0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0,
            0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0,

            // Bottom
            0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0,
            0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0,

            // Right
            1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0,
            1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0,

            // Left
            -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0,
            -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0,
        ]);

        // prettier-ignore
        const texCoords = new Float32Array([
            // Front
            0.0, 0.0, 1.0, 0.0, 1.0, 1.0,
            1.0, 1.0, 0.0, 1.0, 0.0, 0.0,

            // Back
            1.0, 0.0, 1.0, 1.0, 0.0, 1.0,
            0.0, 1.0, 0.0, 0.0, 1.0, 0.0,

            // Top
            0.0, 1.0, 0.0, 0.0, 1.0, 0.0,
            1.0, 0.0, 1.0, 1.0, 0.0, 1.0,

            // Bottom
            1.0, 1.0, 0.0, 1.0, 0.0, 0.0,
            0.0, 0.0, 1.0, 0.0, 1.0, 1.0,

            // Right
            1.0, 0.0, 1.0, 1.0, 0.0, 1.0,
            0.0, 1.0, 0.0, 0.0, 1.0, 0.0,

            // Left
            0.0, 0.0, 1.0, 0.0, 1.0, 1.0,
            1.0, 1.0, 0.0, 1.0, 0.0, 0.0,
        ]);

        const vao = this.gl.createVertexArray();
        this.gl.bindVertexArray(vao);

        const positionVbo = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, positionVbo);
        this.gl.bufferData(this.gl.ARRAY_BUFFER, positions, this.gl.STATIC_DRAW);
        this.gl.enableVertexAttribArray(0); // Assuming a_position is layout(location = 0)
        this.gl.vertexAttribPointer(0, 3, this.gl.FLOAT, false, 0, 0);

        const normalVbo = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, normalVbo);
        this.gl.bufferData(this.gl.ARRAY_BUFFER, normals, this.gl.STATIC_DRAW);
        this.gl.enableVertexAttribArray(1); // Assuming a_normal is layout(location = 1)
        this.gl.vertexAttribPointer(1, 3, this.gl.FLOAT, false, 0, 0);

        const texCoordVbo = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, texCoordVbo);
        this.gl.bufferData(this.gl.ARRAY_BUFFER, texCoords, this.gl.STATIC_DRAW);
        this.gl.enableVertexAttribArray(2); // Assuming a_texCoord is layout(location = 2)
        this.gl.vertexAttribPointer(2, 2, this.gl.FLOAT, false, 0, 0);

        this.gl.bindVertexArray(null); // Unbind VAO
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, null); // Unbind VBO

        return { vao, positionVbo, normalVbo, texCoordVbo, vertexCount: positions.length / 3 };
    }

    // New helper to create and configure a renderable object
    _createRenderableObject(id, objectType, glslCode) {
        if (!this.gl) return null;

        const obj = {
            id: id,
            type: objectType,
            program: null,
            vao: null,
            vbo: null, // For 2D sprites and fragment shaders, acts as positionVbo for 3D models
            normalVbo: null, // For 3D models
            texCoordVbo: null, // For sprites and 3D models
            sceneUBO: null,
            uTimeLoc: null,
            uResolutionLoc: null,
            // 3D/2D specific transforms
            modelMatrix: mat4.create(),
            uModelMatrixLoc: null,
            uViewProjectionMatrixLoc: null,
            mvpMatrix: mat4.create(), // For 2D sprites
            uMvpMatrixLoc: null,
            uTextureSamplerLoc: null, // For sprites
            texture: null, // For sprites or framebuffers
            vertexCount: 4, // Default for quads
            framebuffer: null, // For framebuffer objects
            framebufferTexture: null, // For framebuffer objects
            visible: true, // Added this line
            // 2D 스프라이트 전용 속성 추가 (기본값)
            x: 0,
            y: 0,
            width: 100, // 기본 크기
            height: 100, // 기본 크기
            scaleX: 1,
            scaleY: 1,
            rotation: 0, // 회전 각도 (라디안)
        };

        let vertexShaderSource;
        let positionAttribLocation = 0; // Default position attribute location

        switch (objectType) {
            case 'fragment_shader':
            case 'framebuffer':
                vertexShaderSource = `#version 300 es
layout (location = 0) in vec2 a_position;
void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
}`;
                const quadData = this._setupFullscreenQuad();
                obj.vao = quadData.vao;
                obj.vbo = quadData.vbo;
                obj.texCoordVbo = quadData.texCoordVbo;

                // For framebuffer objects, create an actual framebuffer
                if (objectType === 'framebuffer') {
                    // TODO: Make framebuffer dimensions configurable
                    const fbWidth = this.canvas.width;
                    const fbHeight = this.canvas.height;
                    obj.framebuffer = this.gl.createFramebuffer();
                    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, obj.framebuffer);

                    obj.framebufferTexture = this.gl.createTexture();
                    this.gl.bindTexture(this.gl.TEXTURE_2D, obj.framebufferTexture);
                    this.gl.texImage2D(this.gl.TEXTURE_2D, 0, this.gl.RGBA, fbWidth, fbHeight, 0, this.gl.RGBA, this.gl.UNSIGNED_BYTE, null);
                    this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MIN_FILTER, this.gl.LINEAR);
                    this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MAG_FILTER, this.gl.LINEAR);
                    this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_S, this.gl.CLAMP_TO_EDGE);
                    this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_T, this.gl.CLAMP_TO_EDGE);

                    this.gl.framebufferTexture2D(this.gl.FRAMEBUFFER, this.gl.COLOR_ATTACHMENT0, this.gl.TEXTURE_2D, obj.framebufferTexture, 0);

                    // Check for framebuffer completeness
                    if (this.gl.checkFramebufferStatus(this.gl.FRAMEBUFFER) !== this.gl.FRAMEBUFFER_COMPLETE) {
                        console.error("Framebuffer not complete!");
                        this.showError("프레임버퍼 생성 실패!");
                        this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null);
                        return null;
                    }
                    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null); // Unbind
                }
                break;
            case '3d_model':
                // Default 3D vertex shader
                vertexShaderSource = `#version 300 es
layout (location = 0) in vec4 a_position;
layout (location = 1) in vec3 a_normal; // Assuming normals for basic lighting
layout (location = 2) in vec2 a_texCoord; // Assuming texture coords

uniform mat4 u_modelMatrix;
uniform mat4 u_viewProjectionMatrix;

out vec3 v_normal;
out vec2 v_texCoord;

void main() {
    gl_Position = u_viewProjectionMatrix * u_modelMatrix * a_position;
    v_normal = mat3(u_modelMatrix) * a_normal; // Transform normal
    v_texCoord = a_texCoord;
}`;
                const cubeData = this._setupCubeGeometry();
                obj.vao = cubeData.vao;
                obj.vbo = cubeData.positionVbo; // Renamed from vbo to positionVbo
                obj.normalVbo = cubeData.normalVbo;
                obj.texCoordVbo = cubeData.texCoordVbo;
                obj.vertexCount = cubeData.vertexCount;
                break;
            case '2d_sprite':
                // Default 2D sprite vertex shader
                vertexShaderSource = `#version 300 es
layout (location = 0) in vec2 a_position;
layout (location = 1) in vec2 a_texCoord;

uniform mat4 u_mvpMatrix; // Model-View-Projection matrix for 2D
out vec2 v_texCoord;

void main() {
    gl_Position = u_mvpMatrix * vec4(a_position, 0.0, 1.0);
    v_texCoord = a_texCoord;
}`;
                const spriteQuadData = this._setupFullscreenQuad(); // Reuse fullscreen quad geometry
                obj.vao = spriteQuadData.vao;
                obj.vbo = spriteQuadData.vbo;
                obj.texCoordVbo = spriteQuadData.texCoordVbo;
                obj.vertexCount = 4; // Quad has 4 vertices

                // 2D 스프라이트의 초기 MVP 매트릭스 계산
                this._updateSpriteMvpMatrix(obj); // Added this line
                break;
            default:
                this.showError(`알 수 없는 오브젝트 유형: ${objectType}`);
                return null;
        }

        let finalFragmentSource = glslCode.trim();
        const versionIndex = finalFragmentSource.indexOf("#version");
        if (versionIndex > 0) finalFragmentSource = finalFragmentSource.substring(versionIndex);

        const vertexShader = this.createShader(this.gl.VERTEX_SHADER, vertexShaderSource.trim());
        const fragmentShader = this.createShader(this.gl.FRAGMENT_SHADER, finalFragmentSource);

        if (!vertexShader || !fragmentShader) return null;

        const program = this.createProgram(vertexShader, fragmentShader);
        if (program) {
            obj.program = program;
            this.gl.useProgram(obj.program);

            // Get uniform locations for this object's program
            obj.uTimeLoc = this.gl.getUniformLocation(obj.program, "u_time");
            obj.uResolutionLoc = this.gl.getUniformLocation(obj.program, "u_resolution");

            // Type-specific uniform locations
            if (objectType === '3d_model') {
                obj.uModelMatrixLoc = this.gl.getUniformLocation(obj.program, "u_modelMatrix");
                obj.uViewProjectionMatrixLoc = this.gl.getUniformLocation(obj.program, "u_viewProjectionMatrix");
            } else if (objectType === '2d_sprite') {
                obj.uMvpMatrixLoc = this.gl.getUniformLocation(obj.program, "u_mvpMatrix");
                obj.uTextureSamplerLoc = this.gl.getUniformLocation(obj.program, "u_textureSampler");
            }

            this._setupUniformBlocksForObject(obj.program, obj);

            // Setup vertex attribute pointers for this object's VAO
            if (obj.vao) {
                this.gl.bindVertexArray(obj.vao);
                // Assume layout(location = 0) for a_position for all objects that have a VAO
                const positionLocation = this.gl.getAttribLocation(obj.program, "a_position");
                if (positionLocation !== -1) {
                    this.gl.enableVertexAttribArray(positionLocation);
                    // Bind the appropriate position buffer based on object type
                    if (objectType === '3d_model') {
                        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, obj.vbo); // obj.vbo is positionVbo for 3D models
                        this.gl.vertexAttribPointer(positionLocation, 3, this.gl.FLOAT, false, 0, 0);
                    } else if (objectType === '2d_sprite' || objectType === 'fragment_shader' || objectType === 'framebuffer') {
                        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, obj.vbo); // obj.vbo is positionVbo for these types
                        this.gl.vertexAttribPointer(positionLocation, 2, this.gl.FLOAT, false, 0, 0);
                    }
                }

                // For 3D models and 2D sprites, we might have more attributes
                if (objectType === '3d_model') {
                    const normalLocation = this.gl.getAttribLocation(obj.program, "a_normal");
                    if (normalLocation !== -1) {
                        this.gl.enableVertexAttribArray(normalLocation);
                        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, obj.normalVbo);
                        this.gl.vertexAttribPointer(normalLocation, 3, this.gl.FLOAT, false, 0, 0);
                    }
                    const texCoordLocation = this.gl.getAttribLocation(obj.program, "a_texCoord");
                    if (texCoordLocation !== -1) {
                        this.gl.enableVertexAttribArray(texCoordLocation);
                        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, obj.texCoordVbo);
                        this.gl.vertexAttribPointer(texCoordLocation, 2, this.gl.FLOAT, false, 0, 0);
                    }
                } else if (objectType === '2d_sprite') {
                    const texCoordLocation = this.gl.getAttribLocation(obj.program, "a_texCoord");
                    if (texCoordLocation !== -1) {
                        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, obj.texCoordVbo);
                        this.gl.enableVertexAttribArray(texCoordLocation);
                        this.gl.vertexAttribPointer(texCoordLocation, 2, this.gl.FLOAT, false, 0, 0);
                    }
                }
                this.gl.bindVertexArray(null); // Unbind VAO
            }
        }
        return obj;
    }

    // `loadShader` is now a wrapper that creates/updates an object in the scene
    loadShader(glslCode, objectType, objectId) { // objectId is now required
        this.statusBarManager.removeItem(this.errorButtonId); // Clear any old error button

        // Find existing object by ID
        const existingObjIndex = this.renderableObjects.findIndex(o => o.id === objectId);
        let renderableObj = this._createRenderableObject(objectId, objectType, glslCode);

        if (renderableObj) {
            if (existingObjIndex !== -1) {
                // Replace existing object
                const oldObj = this.renderableObjects[existingObjIndex];
                
                // 기존 오브젝트의 위치 정보 유지
                renderableObj.x = oldObj.x;
                renderableObj.y = oldObj.y;

                // Clean up old object's resources
                if (oldObj.program) this.gl.deleteProgram(oldObj.program);
                if (oldObj.vao) this.gl.deleteVertexArray(oldObj.vao);
                if (oldObj.vbo) this.gl.deleteBuffer(oldObj.vbo);
                if (oldObj.texCoordVbo) this.gl.deleteBuffer(oldObj.texCoordVbo);
                if (oldObj.sceneUBO) this.gl.deleteBuffer(oldObj.sceneUBO);
                if (oldObj.framebuffer) this.gl.deleteFramebuffer(oldObj.framebuffer);
                if (oldObj.framebufferTexture) this.gl.deleteTexture(oldObj.framebufferTexture);

                this.renderableObjects[existingObjIndex] = renderableObj;
            } else {
                this.renderableObjects.push(renderableObj);
            }
        } else {
            console.error("Failed to create renderable object.");
            this.showError("렌더링 가능한 오브젝트 생성 실패.");
        }
        // TODO: This should probably also trigger a scene sort/re-render logic
    }

    setObjectVisibility(objectId, visible) {
        const obj = this.renderableObjects.find(o => o.id === objectId);
        if (obj) {
            obj.visible = visible;
        }
    }

    // 오브젝트 위치 설정 (저장된 위치 복구용)
    setObjectTransform(id, x, y) {
        const obj = this.renderableObjects.find(o => o.id === id);
        if (obj) {
            obj.x = x;
            obj.y = y;
            this._updateSpriteMvpMatrix(obj);
        }
    }

    // 오브젝트 렌더링 순서 설정 (UI 리스트 순서에 맞춤)
    setObjectOrder(orderedIds) {
        // orderedIds: UI 리스트의 위에서 아래 순서 [Top, ..., Bottom]
        // 렌더링 순서: 먼저 그려지는게 뒤에 깔림 (Painter's Algorithm)
        // UI 상단(Top)에 있는 것이 가장 나중에 그려져야 함(맨 위에 보임).
        // 따라서 UI 인덱스가 작을수록(상단), 배열의 뒤쪽(나중에 그려짐)으로 가야 함.
        // 즉, UI 인덱스의 내림차순으로 정렬.
        this.renderableObjects.sort((a, b) => {
            const idxA = orderedIds.indexOf(a.id);
            const idxB = orderedIds.indexOf(b.id);
            // 리스트에 없는 경우(예: 오류 등)는 순서 유지 혹은 맨 뒤/앞 처리 (여기선 유지)
            if (idxA === -1 || idxB === -1) return 0;
            return idxB - idxA;
        });
    }

    // 하얀색 사각형 스프라이트를 생성하는 메서드
    createWhiteSquareSprite(objectId) {
        const whiteFragmentShader = `#version 300 es
precision highp float;
out vec4 _k_out_color;

void main() {
    _k_out_color = vec4(1.0, 1.0, 1.0, 1.0); // 하얀색 불투명 사각형
}`;
        // objectType은 2d_sprite로 고정하고, objectId를 전달하여 로드
        this.loadShader(whiteFragmentShader, '2d_sprite', objectId);
    }

    // 이미지 Data URL을 받아 WebGL 텍스처를 생성하고 오브젝트에 바인딩
    async loadImageTexture(objectId, imageUrl) {
        if (!this.gl) return;

        const obj = this.renderableObjects.find(o => o.id === objectId);
        if (!obj) {
            console.error("loadImageTexture: Object not found for ID", objectId);
            return;
        }

        const image = new Image();
        image.src = imageUrl;

        await new Promise(resolve => {
            image.onload = resolve;
            image.onerror = () => {
                console.error("Failed to load image for texture:", imageUrl);
                resolve(); // 이미지 로드 실패해도 Promise는 resolve
            };
        });

        if (!image.complete || image.naturalWidth === 0) {
            console.error("Image failed to load or is empty:", imageUrl);
            return;
        }

        const texture = this.gl.createTexture();
        this.gl.bindTexture(this.gl.TEXTURE_2D, texture);

        // 이미지를 텍스처로 업로드합니다.
        this.gl.texImage2D(this.gl.TEXTURE_2D, 0, this.gl.RGBA, this.gl.RGBA, this.gl.UNSIGNED_BYTE, image);

        // 텍스처 파라미터 설정
        if (this._isPowerOf2(image.width) && this._isPowerOf2(image.height)) {
            // 이미지 크기가 2의 거듭제곱인 경우 밉맵을 생성할 수 있습니다.
            this.gl.generateMipmap(this.gl.TEXTURE_2D);
            this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MIN_FILTER, this.gl.LINEAR_MIPMAP_LINEAR);
            this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MAG_FILTER, this.gl.LINEAR);
        } else {
            // 2의 거듭제곱이 아닌 경우 밉맵을 사용할 수 없습니다.
            // 텍스처 반복을 CLAMP_TO_EDGE로 설정합니다.
            this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_S, this.gl.CLAMP_TO_EDGE);
            this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_T, this.gl.CLAMP_TO_EDGE);
            this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MIN_FILTER, this.gl.LINEAR);
            this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MAG_FILTER, this.gl.LINEAR);
        }

        obj.texture = texture; // 오브젝트에 텍스처 할당
    }

    _isPowerOf2(value) {
        return (value & (value - 1)) === 0;
    }
    _isPointInObject(obj, x, y) {
        if (obj.type !== '2d_sprite') return false;

        return x >= obj.x && x <= obj.x + obj.width && y >= obj.y && y <= obj.y + obj.height;
    }
    // 2D 스프라이트의 MVP 매트릭스를 계산하고 업데이트하는 헬퍼 함수
    _updateSpriteMvpMatrix(obj) {
        if (!this.gl || obj.type !== '2d_sprite') return;

        // 뷰포트 크기를 얻습니다.
        const viewportWidth = this.canvas.width;
        const viewportHeight = this.canvas.height;

        // 투영 행렬 (정사영 투영)
        // 화면 좌표계 (0,0이 왼쪽 위, width,height가 오른쪽 아래)를 GL 좌표계로 변환
        const projectionMatrix = mat4.create();
        // NDC (-1 to 1)로 매핑되도록 투영 행렬을 설정합니다.
        // 여기서는 직접 화면 픽셀 좌표를 사용하므로, 0,0이 왼쪽 위, width,height가 오른쪽 아래가 됩니다.
        mat4.ortho(projectionMatrix, 0, viewportWidth, viewportHeight, 0, -1, 1);

        // 모델 행렬 (이동, 스케일, 회전)
        const modelMatrix = mat4.create();
        mat4.identity(modelMatrix);

        // 중심을 기준으로 회전하고, 크기를 조절한 후, 최종 위치로 이동합니다.
        // 1. 오브젝트의 중심점 (obj.x + obj.width/2, obj.y + obj.height/2)으로 이동
        mat4.translate(modelMatrix, modelMatrix, vec3.fromValues(obj.x + obj.width / 2, obj.y + obj.height / 2, 0));
        // 2. 회전
        mat4.rotateZ(modelMatrix, modelMatrix, obj.rotation);
        // 3. 스케일 (스프라이트 크기에 맞게)
        // 기본 쿼드는 -1에서 1까지의 범위이므로, obj.width / 2, obj.height / 2를 곱해야 합니다.
        mat4.scale(modelMatrix, modelMatrix, vec3.fromValues(obj.width * obj.scaleX / 2, obj.height * obj.scaleY / 2, 1));

        // 투영 * 모델 행렬 (View 행렬은 2D에서 보통 항등 행렬을 사용하거나 Projection에 통합)
        mat4.multiply(obj.mvpMatrix, projectionMatrix, modelMatrix);
    }

    // UBO 설정 함수 - now takes the object to store UBO on it
    _setupUniformBlocksForObject(program, obj) {
        // "SceneData" 라는 이름의 유니폼 블록 인덱스를 찾습니다.
        const blockName = "SceneData";
        const blockIndex = this.gl.getUniformBlockIndex(program, blockName);

        // 만약 셰이더에 SceneData 블록이 존재한다면 (인덱스가 INVALID가 아니라면)
        if (blockIndex !== this.gl.INVALID_INDEX) {
            obj.sceneUBO = this.gl.createBuffer();
            this.gl.bindBuffer(this.gl.UNIFORM_BUFFER, obj.sceneUBO);
            this.gl.bufferData(this.gl.UNIFORM_BUFFER, 16, this.gl.DYNAMIC_DRAW);
            this.gl.bindBufferBase(this.gl.UNIFORM_BUFFER, this.BINDING_POINT_SCENE, obj.sceneUBO);
            this.gl.bindBuffer(this.gl.UNIFORM_BUFFER, null); // Unbind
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