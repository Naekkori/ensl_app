import { createStatusBar } from './createStatusBar.js';
import { PopupMsg } from './popup.js';
import { mat4, vec3 } from 'gl-matrix'; // For 3D/2D transforms

/**
 * 니지이로 그래픽엔진 (WEBGL)
 */
/**
 * @type {WebGLRenderingContext}
 */
const TEXTLOGO = "NIJIIRO";
const VERSION = "1.0.0";
var SYSTEM_METRICS = {
    FPS: 0,
    GPUVENDOR: "",
}

export default class Nijiiro {
    constructor(canvasSelector) {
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
        this.onObjectScaled = null; // 오브젝트 크기 조절 시 호출될 콜백 함수
        this.onObjectRotated = null; // 오브젝트 회전 시 호출될 콜백 함수
        //마우스
        this.mouseX = 0;
        this.mouseY = 0;
        this.frame = 0;
        this.last_frame = performance.now();
        this.draggingObject = null;
        this.dragOffset = { x: 0, y: 0 };
        this.initInputEvents();
        this.renderLoop = this.renderLoop.bind(this);
        this.tooltip = null; // 툴팁 엘리먼트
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

        this.gl.enable(this.gl.DEPTH_TEST);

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

        // 툴팁 생성
        this.tooltip = document.createElement('div');
        this.tooltip.className = 'niji-tooltip';
        this.tooltip.style.cssText = `
            position: absolute;
            background: rgba(0, 0, 0, 0.8);
            color: white;
            padding: 8px;
            border-radius: 4px;
            font-size: 12px;
            pointer-events: none;
            display: none;
            z-index: 9999;
            white-space: pre-line;
            font-family: sans-serif;
        `;
        document.body.appendChild(this.tooltip);

        this.resize();
        this.renderLoop();
    }

    initInputEvents() {
        this.canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });
        this.canvas.addEventListener('mousedown', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;

            //렌더링 역순
            for (let i = this.renderableObjects.length - 1; i >= 0; i--) {
                const obj = this.renderableObjects[i];
                // 2D 스프라이트 또는 3D 모델이고 보일 때만 체크
                if ((obj.type === '2d_sprite' || obj.type === '3d_model') && obj.visible !== false) {
                    if (this._isPointInObject(obj, mouseX, mouseY)) {
                        this.draggingObject = obj;
                        if (obj.type === '3d_model') {
                            this.dragStartMouse = { x: mouseX, y: mouseY };
                            this.dragStartObj = {
                                x: obj.x, y: obj.y,
                                rotationX: obj.rotationX, rotationY: obj.rotationY
                            };
                        } else {
                            this.dragOffset = {
                                x: mouseX - obj.x,
                                y: mouseY - obj.y
                            };
                        }
                        break;
                    }
                }
            }
        });
        //터치 지원
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touches = e.touches;
            switch (touches.length) {
                case 1:
                    const rect = this.canvas.getBoundingClientRect();
                    const mouseX = touches[0].clientX - rect.left;
                    const mouseY = touches[0].clientY - rect.top;

                    //렌더링 역순
                    for (let index = this.renderableObjects.length - 1; index >= 0; index--) {
                        const obj = this.renderableObjects[index];
                        if (obj.type === "2d_sprite" && obj.visible !== false) {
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
                    break;
                case 2:
                    // 핀치 줌
                    if (this.draggingObject) {
                        const dx = touches[0].clientX - touches[1].clientX;
                        const dy = touches[0].clientY - touches[1].clientY;
                        this.lastPinchDistance = Math.hypot(dx, dy);
                    }
                    break;
                default:
                    break;
            }
        }, { passive: false });
        // 터치 이벤트 지원
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault(); // 스크롤 방지
            const rect = this.canvas.getBoundingClientRect();
            const touch = e.touches[0];
            this.mouseX = touch.clientX - rect.left;
            this.mouseY = this.canvas.height - (touch.clientY - rect.top);
        }, { passive: false });
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            if (!this.draggingObject) return;

            const touches = e.touches;
            if (touches.length === 1) {
                const rect = this.canvas.getBoundingClientRect();
                const mouseX = touches[0].clientX - rect.left;
                const mouseY = touches[0].clientY - rect.top;

                this.draggingObject.x = mouseX - this.dragOffset.x;
                this.draggingObject.y = mouseY - this.dragOffset.y;

                this._updateSpriteMvpMatrix(this.draggingObject);
            } else if (touches.length === 2) {
                const dx = touches[0].clientX - touches[1].clientX;
                const dy = touches[0].clientY - touches[1].clientY;
                const dist = Math.hypot(dx, dy);

                if (this.lastPinchDistance) {
                    const scale = dist / this.lastPinchDistance;
                    this.draggingObject.scaleX *= scale;
                    this.draggingObject.scaleY *= scale;
                    this._updateSpriteMvpMatrix(this.draggingObject);

                    if (this.onObjectScaled) {
                        this.onObjectScaled(this.draggingObject.id, this.draggingObject.scaleX, this.draggingObject.scaleY, this.draggingObject.scaleZ);
                    }
                }
                this.lastPinchDistance = dist;
            }
        }, { passive: false });
        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            this.mouseX = this.canvas.width / 2;
            this.mouseY = this.canvas.height / 2;
        });
        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            if (e.touches.length === 0 && this.draggingObject) {
                if (this.onObjectMoved) {
                    this.onObjectMoved(this.draggingObject.id, this.draggingObject.x, this.draggingObject.y);
                }
                this.draggingObject = null;
            }
            if (e.touches.length < 2) {
                this.lastPinchDistance = null;
            }
        });

        this.canvas.addEventListener('wheel', (e) => {
            if (this.draggingObject) {
                e.preventDefault(); // 휠 스크롤로 인한 페이지 이동 방지

                // 휠을 위로 굴리면(음수) 확대, 아래로 굴리면(양수) 축소
                const scaleFactor = e.deltaY < 0 ? 1.1 : 0.9;

                if (this.draggingObject.type === '3d_model') {
                    this.draggingObject.scaleX *= scaleFactor;
                    this.draggingObject.scaleY *= scaleFactor;
                    this.draggingObject.scaleZ *= scaleFactor;
                } else {
                    this.draggingObject.scaleX *= scaleFactor;
                    this.draggingObject.scaleY *= scaleFactor;
                    this._updateSpriteMvpMatrix(this.draggingObject);
                }

                if (this.onObjectScaled) {
                    this.onObjectScaled(this.draggingObject.id, this.draggingObject.scaleX, this.draggingObject.scaleY, this.draggingObject.scaleZ);
                }
            }
        }, { passive: false });

        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;

            if (!this.draggingObject) {
                //u_mouse 전달
                this.mouseX = mouseX;
                this.mouseY = this.canvas.height - mouseY;

                // 마우스 오버 체크 및 툴팁 표시
                let hoveredObj = null;
                for (let i = this.renderableObjects.length - 1; i >= 0; i--) {
                    const obj = this.renderableObjects[i];
                    if ((obj.type === '2d_sprite' || obj.type === '3d_model') && obj.visible !== false) {
                        if (this._isPointInObject(obj, mouseX, mouseY)) {
                            hoveredObj = obj;
                            break;
                        }
                    }
                }

                if (hoveredObj) {
                    this.tooltip.style.display = 'block';
                    this.tooltip.style.left = (e.clientX + 15) + 'px';
                    this.tooltip.style.top = (e.clientY + 15) + 'px';
                    if (hoveredObj.type === '3d_model') {
                        this.tooltip.innerText = "좌클릭: 이동\n우클릭: 회전\n누른상태에서 휠: 크기조절";
                    } else {
                        this.tooltip.innerText = "좌클릭: 이동\n누른상태에서 휠: 크기조절";
                    }
                } else {
                    this.tooltip.style.display = 'none';
                }
                return;
            }
            
            this.tooltip.style.display = 'none'; // 드래그 중에는 툴팁 숨김

            if (this.draggingObject.type === '3d_model') {
                const dx = mouseX - this.dragStartMouse.x;
                const dy = mouseY - this.dragStartMouse.y;

                if (e.buttons === 2) { // 우클릭: 회전
                    const sensitivity = 0.01;
                    this.draggingObject.rotationY = this.dragStartObj.rotationY + dx * sensitivity;
                    this.draggingObject.rotationX = this.dragStartObj.rotationX + dy * sensitivity;
                } else { // 좌클릭: 이동
                    // 화면 픽셀 이동을 월드 좌표 이동으로 근사 변환
                    // 카메라 거리와 FOV를 기반으로 스케일 계산
                    const dist = Math.abs(this.camera.position[2] - this.draggingObject.z);
                    const viewHeight = 2 * Math.tan(this.camera.fov / 2) * dist;
                    const scale = viewHeight / this.canvas.height;

                    this.draggingObject.x = this.dragStartObj.x + dx * scale;
                    this.draggingObject.y = this.dragStartObj.y - dy * scale; // Y축 반전
                }
            } else {
                this.draggingObject.x = mouseX - this.dragOffset.x;
                this.draggingObject.y = mouseY - this.dragOffset.y;
                this._updateSpriteMvpMatrix(this.draggingObject);
            }
        });
        this.canvas.addEventListener('mouseleave', (e) => {
            if (!this.draggingObject) {
                // 중앙으로 초기화
                this.mouseX = e.clientX - this.canvas.getBoundingClientRect().left;
                this.mouseY = e.clientY - this.canvas.getBoundingClientRect().top;
                if (this.tooltip) this.tooltip.style.display = 'none';
            }
        });
        window.addEventListener('mouseup', (e) => {
            if (this.draggingObject) {
                if (this.onObjectMoved) this.onObjectMoved(this.draggingObject.id, this.draggingObject.x, this.draggingObject.y);
                if (this.onObjectRotated) this.onObjectRotated(this.draggingObject.id, this.draggingObject.rotationX, this.draggingObject.rotationY, this.draggingObject.rotationZ);
            }
            this.draggingObject = null;
        });

    }

    renderLoop(currentTime) {
        if (!this.gl) return;
        this.clear(0.1, 0.2, 0.3, 1.0); // Clear the canvas

        const timeInSeconds = currentTime * 0.001;
        const deltaTime = (currentTime - this.last_frame) * 0.001 || 0.016;
        this.lastTime = currentTime;
        this.frame++;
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
            // interactive uniforms

            // u_mouse
            const uMouseLoc = this.gl.getUniformLocation(obj.program, "u_mouse");
            if (uMouseLoc) {
                this.gl.uniform2f(uMouseLoc, this.mouseX, this.mouseY);
            }
            // u_deltaTime
            const uDeltaLoc = this.gl.getUniformLocation(obj.program, "u_delta_time");
            if (uDeltaLoc) {
                this.gl.uniform1f(uDeltaLoc, deltaTime);
            }
            // u_frame
            const uFramLoc = this.gl.getUniformLocation(obj.program, "u_frame");
            if (uFramLoc) {
                this.gl.uniform1f(uFramLoc, this.frame);
            }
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
                    // Apply transforms from object properties
                    mat4.translate(obj.modelMatrix, obj.modelMatrix, vec3.fromValues(obj.x, obj.y, obj.z));
                    mat4.rotateX(obj.modelMatrix, obj.modelMatrix, obj.rotationX);
                    mat4.rotateY(obj.modelMatrix, obj.modelMatrix, obj.rotationY);
                    mat4.rotateZ(obj.modelMatrix, obj.modelMatrix, obj.rotationZ);
                    mat4.scale(obj.modelMatrix, obj.modelMatrix, vec3.fromValues(obj.scaleX, obj.scaleY, obj.scaleZ));

                    if (obj.uModelMatrixLoc) this.gl.uniformMatrix4fv(obj.uModelMatrixLoc, false, obj.modelMatrix);
                    if (obj.uViewProjectionMatrixLoc) this.gl.uniformMatrix4fv(obj.uViewProjectionMatrixLoc, false, this.camera.viewProjectionMatrix);

                    if (obj.texture && obj.uTextureSamplerLoc) {
                        this.gl.activeTexture(this.gl.TEXTURE0);
                        this.gl.bindTexture(this.gl.TEXTURE_2D, obj.texture);
                        this.gl.uniform1i(obj.uTextureSamplerLoc, 0);
                    }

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
        this.last_frame = currentTime;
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
        if (this.tooltip && this.tooltip.parentNode) {
            this.tooltip.parentNode.removeChild(this.tooltip);
        }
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

        // 캔버스 크기가 변경될 때 모든 2D 객체의 프로젝션 행렬을 업데이트합니다.
        this.renderableObjects.forEach(obj => {
            if (obj.type === '2d_sprite') {
                this._updateSpriteMvpMatrix(obj);
            }
        });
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
            0.0, 0.0, 0.0, 1.0, 1.0, 1.0,
            1.0, 1.0, 1.0, 0.0, 0.0, 0.0,

            // Top
            0.0, 1.0, 0.0, 0.0, 1.0, 0.0,
            1.0, 0.0, 1.0, 1.0, 0.0, 1.0,

            // Bottom
            0.0, 0.0, 1.0, 0.0, 1.0, 1.0,
            1.0, 1.0, 0.0, 1.0, 0.0, 0.0,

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

    // Helper to setup geometry from arrays
    _setupGeometryFromArrays(positions, normals, texCoords) {
        if (!this.gl) return { vao: null, positionVbo: null, normalVbo: null, texCoordVbo: null, vertexCount: 0 };

        const vao = this.gl.createVertexArray();
        this.gl.bindVertexArray(vao);

        const positionVbo = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, positionVbo);
        this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array(positions), this.gl.STATIC_DRAW);
        this.gl.enableVertexAttribArray(0);
        this.gl.vertexAttribPointer(0, 3, this.gl.FLOAT, false, 0, 0);

        const normalVbo = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, normalVbo);
        this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array(normals), this.gl.STATIC_DRAW);
        this.gl.enableVertexAttribArray(1);
        this.gl.vertexAttribPointer(1, 3, this.gl.FLOAT, false, 0, 0);

        const texCoordVbo = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, texCoordVbo);
        this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array(texCoords), this.gl.STATIC_DRAW);
        this.gl.enableVertexAttribArray(2);
        this.gl.vertexAttribPointer(2, 2, this.gl.FLOAT, false, 0, 0);

        this.gl.bindVertexArray(null);
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, null);

        return { vao, positionVbo, normalVbo, texCoordVbo, vertexCount: positions.length / 3 };
    }

    _setupSphereGeometry(radius = 1, latBands = 30, longBands = 30) {
        const positions = [];
        const normals = [];
        const texCoords = [];

        for (let lat = 0; lat < latBands; lat++) {
            const theta1 = (lat * Math.PI) / latBands;
            const theta2 = ((lat + 1) * Math.PI) / latBands;

            for (let long = 0; long < longBands; long++) {
                const phi1 = (long * 2 * Math.PI) / longBands;
                const phi2 = ((long + 1) * 2 * Math.PI) / longBands;

                const pushVert = (theta, phi) => {
                    const sinTheta = Math.sin(theta);
                    const cosTheta = Math.cos(theta);
                    const sinPhi = Math.sin(phi);
                    const cosPhi = Math.cos(phi);

                    const x = cosPhi * sinTheta;
                    const y = cosTheta;
                    const z = sinPhi * sinTheta;
                    const u = 1 - (phi / (2 * Math.PI));
                    const v = 1 - (theta / Math.PI);

                    positions.push(radius * x, radius * y, radius * z);
                    normals.push(x, y, z);
                    texCoords.push(u, v);
                };

                pushVert(theta1, phi1);
                pushVert(theta2, phi1);
                pushVert(theta2, phi2);

                pushVert(theta1, phi1);
                pushVert(theta2, phi2);
                pushVert(theta1, phi2);
            }
        }
        return this._setupGeometryFromArrays(positions, normals, texCoords);
    }

    _setupPlaneGeometry(width = 2, height = 2) {
        const hw = width / 2;
        const hh = height / 2;
        // XY Plane
        const positions = [
            -hw, -hh, 0,  hw, -hh, 0,  hw,  hh, 0,
            -hw, -hh, 0,  hw,  hh, 0, -hw,  hh, 0
        ];
        const normals = [
            0, 0, 1,  0, 0, 1,  0, 0, 1,
            0, 0, 1,  0, 0, 1,  0, 0, 1
        ];
        const texCoords = [
            0, 0,  1, 0,  1, 1,
            0, 0,  1, 1,  0, 1
        ];
        return this._setupGeometryFromArrays(positions, normals, texCoords);
    }

    _setupTorusGeometry(radius = 0.7, tube = 0.3, radialSegments = 30, tubularSegments = 30) {
        const positions = [];
        const normals = [];
        const texCoords = [];

        for (let j = 0; j < radialSegments; j++) {
            for (let i = 0; i < tubularSegments; i++) {
                const u1 = (i / tubularSegments) * Math.PI * 2;
                const u2 = ((i + 1) / tubularSegments) * Math.PI * 2;
                const v1 = (j / radialSegments) * Math.PI * 2;
                const v2 = ((j + 1) / radialSegments) * Math.PI * 2;

                const pushVert = (u, v) => {
                    const cu = Math.cos(u);
                    const su = Math.sin(u);
                    const cv = Math.cos(v);
                    const sv = Math.sin(v);

                    const x = (radius + tube * cv) * cu;
                    const y = (radius + tube * cv) * su;
                    const z = tube * sv;

                    const nx = cv * cu;
                    const ny = cv * su;
                    const nz = sv;

                    positions.push(x, y, z);
                    normals.push(nx, ny, nz);
                    texCoords.push(i / tubularSegments, j / radialSegments);
                };

                pushVert(u1, v1);
                pushVert(u2, v1);
                pushVert(u2, v2);

                pushVert(u1, v1);
                pushVert(u2, v2);
                pushVert(u1, v2);
            }
        }
        return this._setupGeometryFromArrays(positions, normals, texCoords);
    }

    // New helper to create and configure a renderable object
    _createRenderableObject(id, objectType, glslCode, modelType) {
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
            scaleZ: 1, // 3D 스케일
            z: 0, // 3D Z 위치
            rotationX: 0,
            rotationY: 0,
            rotationZ: 0,
            rotation: 0, // 회전 각도 (라디안)
        };

        let vertexShaderSource;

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
                let cubeData;
                switch (modelType) {
                    case 'sphere':
                        cubeData = this._setupSphereGeometry();
                        break;
                    case 'plane':
                        cubeData = this._setupPlaneGeometry();
                        break;
                    case 'torus':
                        cubeData = this._setupTorusGeometry();
                        break;
                    case 'cube':
                    default:
                        cubeData = this._setupCubeGeometry();
                        break;
                }
                obj.vao = cubeData.vao;
                obj.vbo = cubeData.positionVbo; // Renamed from vbo to positionVbo
                obj.normalVbo = cubeData.normalVbo;
                obj.texCoordVbo = cubeData.texCoordVbo;
                obj.vertexCount = cubeData.vertexCount;
                this._assignDefaultTexture(obj);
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
                obj.uTextureSamplerLoc = this.gl.getUniformLocation(obj.program, "u_textureSampler");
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
    loadShader(glslCode, objectType, objectId, modelType) { // objectId is now required

        // Find existing object by ID
        const existingObjIndex = this.renderableObjects.findIndex(o => o.id === objectId);
        let renderableObj = this._createRenderableObject(objectId, objectType, glslCode, modelType);

        if (renderableObj) {
            if (existingObjIndex !== -1) {
                // Replace existing object
                const oldObj = this.renderableObjects[existingObjIndex];

                // 기존 오브젝트의 위치 정보 유지
                renderableObj.x = oldObj.x;
                renderableObj.y = oldObj.y;
                renderableObj.scaleX = oldObj.scaleX;
                renderableObj.scaleY = oldObj.scaleY;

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
        }
        // TODO: This should probably also trigger a scene sort/re-render logic
    }

    // 3D 오브젝트 생성 (index.js 호환용)
    create3DObject(id, type) {
        // loadShader가 호출될 때 modelType이 전달되므로 여기서는 특별한 작업을 하지 않아도 됩니다.
        // 필요하다면 여기서 강제로 지오메트리를 업데이트하는 로직을 추가할 수 있습니다.
    }

    // 오브젝트 제거 및 리소스 해제
    removeObject(objectId) {
        const index = this.renderableObjects.findIndex(o => o.id === objectId);
        if (index !== -1) {
            const obj = this.renderableObjects[index];
            if (obj.program) this.gl.deleteProgram(obj.program);
            if (obj.vao) this.gl.deleteVertexArray(obj.vao);
            if (obj.vbo) this.gl.deleteBuffer(obj.vbo);
            if (obj.normalVbo) this.gl.deleteBuffer(obj.normalVbo);
            if (obj.texCoordVbo) this.gl.deleteBuffer(obj.texCoordVbo);
            if (obj.sceneUBO) this.gl.deleteBuffer(obj.sceneUBO);
            if (obj.framebuffer) this.gl.deleteFramebuffer(obj.framebuffer);
            if (obj.framebufferTexture) this.gl.deleteTexture(obj.framebufferTexture);
            if (obj.texture) this.gl.deleteTexture(obj.texture);
            this.renderableObjects.splice(index, 1);
        }
    }

    // 유효하지 않은 오브젝트 정리 (삭제된 오브젝트 제거)
    cleanupUnusedObjects(validIds) {
        for (let i = this.renderableObjects.length - 1; i >= 0; i--) {
            if (!validIds.includes(this.renderableObjects[i].id)) {
                this.removeObject(this.renderableObjects[i].id);
            }
        }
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

    setObjectScale(id, scaleX, scaleY, scaleZ) {
        const obj = this.renderableObjects.find(o => o.id === id);
        if (obj) {
            obj.scaleX = scaleX;
            obj.scaleY = scaleY;
            if (scaleZ !== undefined) obj.scaleZ = scaleZ;
            this._updateSpriteMvpMatrix(obj);
        }
    }

    setObjectRotation(id, rotationX, rotationY, rotationZ) {
        const obj = this.renderableObjects.find(o => o.id === id);
        if (obj) {
            obj.rotationX = rotationX || 0;
            obj.rotationY = rotationY || 0;
            obj.rotationZ = rotationZ || 0;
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

    // 텍스트 스프라이트 생성 메서드
    createTextSprite(id, text, options = {}) {
        if (!this.gl) return null;

        const {
            fontSize = 24,
            fontFamily = 'NanumGothic, sans-serif',
            color = 'white',
            strokeColor = 'black',
            strokeWidth = 4,
        } = options;

        // 1. 텍스트 크기 측정 (임시 캔버스 사용)
        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d');
        const fontStr = `bold ${fontSize}px ${fontFamily}`;
        tempCtx.font = fontStr;
        const metrics = tempCtx.measureText(text);
        const width = Math.ceil(metrics.width) + (strokeWidth * 2);
        const height = Math.ceil(fontSize * 1.2) + (strokeWidth * 2);

        // 2. 실제 텍스처용 캔버스에 그리기
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.font = fontStr;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';

        const centerX = width / 2;
        const centerY = height / 2;

        // 외곽선 그리기 (가독성을 위해)
        if (strokeWidth > 0) {
            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = strokeWidth;
            ctx.strokeText(text, centerX, centerY);
        }

        ctx.fillStyle = color;
        ctx.fillText(text, centerX, centerY);

        // 3. 텍스처 생성 및 바인딩
        const obj = this.renderableObjects.find(o => o.id === id);
        if (obj) {
            const texture = this.gl.createTexture();
            this.gl.bindTexture(this.gl.TEXTURE_2D, texture);
            this.gl.pixelStorei(this.gl.UNPACK_FLIP_Y_WEBGL, true);
            this.gl.texImage2D(this.gl.TEXTURE_2D, 0, this.gl.RGBA, this.gl.RGBA, this.gl.UNSIGNED_BYTE, canvas);

            this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_S, this.gl.CLAMP_TO_EDGE);
            this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_T, this.gl.CLAMP_TO_EDGE);
            this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MIN_FILTER, this.gl.LINEAR);
            this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MAG_FILTER, this.gl.LINEAR);

            obj.texture = texture;
            obj.width = width;
            obj.height = height;

            // 셰이더가 로드된 상태라면 바로 크기 업데이트
            this._updateSpriteMvpMatrix(obj);
        }

        // 저장용으로 Data URL 반환
        return canvas.toDataURL();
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

        if (obj.texture) {
            this.gl.deleteTexture(obj.texture);
        }

        const texture = this.gl.createTexture();
        this.gl.bindTexture(this.gl.TEXTURE_2D, texture);

        this.gl.pixelStorei(this.gl.UNPACK_FLIP_Y_WEBGL, true);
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

        // 이미지 크기에 맞춰 오브젝트 크기 업데이트
        obj.width = image.width;
        obj.height = image.height;
        this._updateSpriteMvpMatrix(obj);
    }

    _assignDefaultTexture(obj) {
        if (!this.gl) return;
        const texture = this.gl.createTexture();
        this.gl.bindTexture(this.gl.TEXTURE_2D, texture);
        const whitePixel = new Uint8Array([255, 255, 255, 255]);
        this.gl.texImage2D(this.gl.TEXTURE_2D, 0, this.gl.RGBA, 1, 1, 0, this.gl.RGBA, this.gl.UNSIGNED_BYTE, whitePixel);
        this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_S, this.gl.CLAMP_TO_EDGE);
        this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_T, this.gl.CLAMP_TO_EDGE);
        this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MIN_FILTER, this.gl.NEAREST);
        this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MAG_FILTER, this.gl.NEAREST);
        obj.texture = texture;
    }

    _isPowerOf2(value) {
        return (value & (value - 1)) === 0;
    }
    _isPointInObject(obj, x, y) {
        if (obj.type === '2d_sprite') {
            // 1. 오브젝트 중심점 기준 상대 좌표 계산
            const centerX = obj.x + obj.width / 2;
            const centerY = obj.y + obj.height / 2;
            const localX = x - centerX;
            const localY = y - centerY;

            // 2. 회전 역변환 (클릭 좌표를 오브젝트의 로컬 좌표계로 회전)
            const cos = Math.cos(-obj.rotation);
            const sin = Math.sin(-obj.rotation);
            const rotatedX = localX * cos - localY * sin;
            const rotatedY = localX * sin + localY * cos;

            // 3. 스케일이 적용된 로컬 크기 내에 있는지 확인
            const halfWidth = Math.abs(obj.width * obj.scaleX) / 2;
            const halfHeight = Math.abs(obj.height * obj.scaleY) / 2;

            return rotatedX >= -halfWidth && rotatedX <= halfWidth &&
                rotatedY >= -halfHeight && rotatedY <= halfHeight;
        } else if (obj.type === '3d_model') {
            // 3D 모델 레이캐스팅 (구 충돌 근사)
            const ray = this._getRayFromMouse(x, y);
            const center = vec3.fromValues(obj.x, obj.y, obj.z);
            // 스케일 중 가장 큰 값을 기준으로 반지름 설정 (기본 반지름 1)
            const maxScale = Math.max(obj.scaleX, Math.max(obj.scaleY, obj.scaleZ));
            const radius = 1.0 * maxScale;

            return this._raySphereIntersect(ray.origin, ray.direction, center, radius);
        }
        return false;
    }

    _getRayFromMouse(mouseX, mouseY) {
        const x = (mouseX / this.canvas.width) * 2 - 1;
        const y = -((mouseY / this.canvas.height) * 2 - 1); // Y축 반전

        const invVP = mat4.create();
        mat4.invert(invVP, this.camera.viewProjectionMatrix);

        const near = vec3.fromValues(x, y, -1);
        const far = vec3.fromValues(x, y, 1);

        vec3.transformMat4(near, near, invVP);
        vec3.transformMat4(far, far, invVP);

        const dir = vec3.create();
        vec3.subtract(dir, far, near);
        vec3.normalize(dir, dir);

        return { origin: near, direction: dir };
    }

    _raySphereIntersect(rayOrigin, rayDir, sphereCenter, radius) {
        const oc = vec3.create();
        vec3.subtract(oc, rayOrigin, sphereCenter);
        const b = vec3.dot(oc, rayDir);
        const c = vec3.dot(oc, oc) - radius * radius;
        const h = b * b - c;
        if (h < 0.0) return false; // 교차하지 않음
        return true;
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

    clearError() {
        this.statusBarManager.removeItem(this.errorButtonId);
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
