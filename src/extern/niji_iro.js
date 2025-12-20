/**
 * 니지이로 그래픽엔진 (WEBGL)
 */
const TEXTLOGO = "NIJIIRO";
const VERSION = "1.0.0";
var SYSTEM_METRICS = {
    FPS:0,
    GPUVENDOR:"",
}
var CANVAS_SELECTOR;
var bottom = document.getElementById("app_buttom"); // 변수명 오타 수정 (buttom -> bottom)
var error = document.createElement("span");
export default class Nijiiro {
    constructor(canvasSelector) {
        CANVAS_SELECTOR = canvasSelector;
        this.canvas = document.querySelector(canvasSelector);
        this.gl = null;
        this.program = null;
        this.uTimeLoc = null;
        this.uResolutionLoc = null;
        
        // FPS 계산을 위한 상태 변수
        this.frameCount = 0;
        this.lastFpsUpdateTime = performance.now();
        this.fpsDisplayElement = null;

        this.renderLoop = this.renderLoop.bind(this); // [최적화] 렌더링 루프 함수 미리 바인딩
        this.init();
    }

    init() {
        bottom.innerHTML = "";
        error.setAttribute("style","color:red; font-weight: bold;");
        if (!this.canvas) {
            console.error("Nijiiro: Canvas element not found.");
            error.innerText=`${CANVAS_SELECTOR} id 가 없습니다, 렌더링을 취소합니다.`;
            bottom.appendChild(error);
            return;
        }

        this.gl = this.canvas.getContext("webgl2");
        if (!this.gl) {
            console.error("Nijiiro: WebGL2 not supported.");
            error.innerText="WebGL2를 지원하지 않습니다, 렌더링을 취소합니다.";
            bottom.appendChild(error);
            return;
        }

        // GPU 벤더 정보 업데이트
        const debugInfo = this.gl.getExtension('WEBGL_debug_renderer_info');
        if (debugInfo) {
            SYSTEM_METRICS.GPUVENDOR = this.gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
        }
        
        // FPS 표시를 위한 UI 구성
        bottom.innerHTML = `<span>GPU: ${SYSTEM_METRICS.GPUVENDOR} </span> <span id="niji-fps-display">FPS: ${SYSTEM_METRICS.FPS}</span>`;
        this.fpsDisplayElement = document.getElementById('niji-fps-display');
        
        this.resize();
        this.setupBuffer();

        // 렌더링 루프 시작
        requestAnimationFrame(this.renderLoop);
    }

    renderLoop(currentTime) {
        if (!this.gl) return;

        // --- 렌더링 로직 시작 ---
        this.clear(0.1, 0.2, 0.3, 1.0);
        // 여기에 다른 렌더링 코드를 추가할 수 있습니다.
        if (this.program) {
            this.gl.useProgram(this.program);

            // 유니폼 업데이트 (시간 및 해상도)
            if (this.uTimeLoc) {
                this.gl.uniform1f(this.uTimeLoc, currentTime * 0.001); // 밀리초 -> 초 변환
            }
            if (this.uResolutionLoc) {
                this.gl.uniform2f(this.uResolutionLoc, this.canvas.width, this.canvas.height);
            }

            // 화면 전체를 덮는 사각형 그리기 (Triangle Strip)
            this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4);
        }
        // --- 렌더링 로직 끝 ---

        this.updateFPS(currentTime);
        
        requestAnimationFrame(this.renderLoop);
    }

    updateFPS(currentTime) {
        this.frameCount++;
        const deltaTime = currentTime - this.lastFpsUpdateTime;

        if (deltaTime >= 1000) { // 1초마다 업데이트
            SYSTEM_METRICS.FPS = this.frameCount;
            if (this.fpsDisplayElement) {
                this.fpsDisplayElement.textContent = `FPS: ${SYSTEM_METRICS.FPS}`;
            }
            this.frameCount = 0;
            this.lastFpsUpdateTime = currentTime;
        }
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

    // 화면 전체를 덮는 사각형 버퍼 설정
    setupBuffer() {
        if (!this.gl) return;
        const positions = [
            -1.0,  1.0, // Top Left
             1.0,  1.0, // Top Right
            -1.0, -1.0, // Bottom Left
             1.0, -1.0, // Bottom Right
        ];
        const positionBuffer = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, positionBuffer);
        this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array(positions), this.gl.STATIC_DRAW);
    }

    // 외부에서 호출하여 셰이더 코드를 로드하는 함수
    loadShader(fragmentShaderSource) {
        if (!this.gl) return;

        // 기본 버텍스 셰이더 (화면 전체 쿼드용)
        const vertexShaderSource = `#version 300 es
in vec2 a_position;
void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

        // 프래그먼트 셰이더 소스 정리: #version이 맨 앞에 오도록 처리
        let finalFragmentSource = fragmentShaderSource.trim();
        const versionIndex = finalFragmentSource.indexOf("#version");
        if (versionIndex > 0) {
            finalFragmentSource = finalFragmentSource.substring(versionIndex);
        }

        const vertexShader = this.createShader(this.gl.VERTEX_SHADER, vertexShaderSource.trim());
        const fragmentShader = this.createShader(this.gl.FRAGMENT_SHADER, finalFragmentSource);

        if (!vertexShader || !fragmentShader) return;

        const program = this.createProgram(vertexShader, fragmentShader);
        if (program) {
            // 기존 프로그램이 있다면 삭제 (선택 사항, 메모리 관리)
            if (this.program) this.gl.deleteProgram(this.program);
            
            this.program = program;
            this.gl.useProgram(this.program);

            // 유니폼 위치 캐싱
            this.uTimeLoc = this.gl.getUniformLocation(this.program, "u_time");
            this.uResolutionLoc = this.gl.getUniformLocation(this.program, "u_resolution");

            // 속성 위치 연결
            const positionLocation = this.gl.getAttribLocation(this.program, "a_position");
            this.gl.enableVertexAttribArray(positionLocation);
            this.gl.vertexAttribPointer(positionLocation, 2, this.gl.FLOAT, false, 0, 0);
        }
    }

    createShader(type, source) {
        const shader = this.gl.createShader(type);
        this.gl.shaderSource(shader, source);
        this.gl.compileShader(shader);

        if (!this.gl.getShaderParameter(shader, this.gl.COMPILE_STATUS)) {
            const infoLog = this.gl.getShaderInfoLog(shader);
            console.error('An error occurred compiling the shaders: ' + infoLog);
            
            // 에러 발생 시 UI에 표시하거나 처리하는 로직 추가 가능
            this.gl.deleteShader(shader);
            error.innerText = ` 셰이더에 오류가 있습니다: ${infoLog}`;
            bottom.appendChild(error);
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
            console.error('Unable to initialize the shader program: ' + infoLog);
            error.innerText = ` 셰이더 프로그램 링크 오류: ${infoLog}`;
            bottom.appendChild(error);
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
        const bgColor = rainbow[rainbowIndex];
        
        formatString += `%c${char}`; 
        
        styles.push(`
            color: ${bgColor};
            font-family: 'Courier New', Courier, monospace;
            font-size: 45px; 
            font-weight: bold;
        `);
        
        rainbowIndex = (rainbowIndex + 1) % rainbow.length;
    });

    console.log(formatString, ...styles);
    console.log(`니지이로 그래픽엔진 버전 ${VERSION}`);
}

sayhello();