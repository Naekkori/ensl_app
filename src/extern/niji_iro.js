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
export default class Nijiiro {
    constructor(canvasSelector) {
        CANVAS_SELECTOR = canvasSelector;
        this.canvas = document.querySelector(canvasSelector);
        this.gl = null;
        
        // FPS 계산을 위한 상태 변수
        this.frameCount = 0;
        this.lastFpsUpdateTime = performance.now();
        this.fpsDisplayElement = null;

        this.init();
    }

    init() {
        let buttom = document.getElementById("app_buttom");
        let error = document.createElement("span");
        buttom.innerHTML = "";
        error.setAttribute("style","color:red; font-weight: bold;");
        if (!this.canvas) {
            console.error("Nijiiro: Canvas element not found.");
            error.innerText=`${CANVAS_SELECTOR} id 가 없습니다, 렌더링을 취소합니다.`;
            buttom.appendChild(error);
            return;
        }

        this.gl = this.canvas.getContext("webgl");
        if (!this.gl) {
            console.error("Nijiiro: WebGL not supported.");
            error.innerText="WebGL을 지원하지 않습니다, 렌더링을 취소합니다.";
            buttom.appendChild(error);
            return;
        }

        // GPU 벤더 정보 업데이트
        const debugInfo = this.gl.getExtension('WEBGL_debug_renderer_info');
        if (debugInfo) {
            SYSTEM_METRICS.GPUVENDOR = this.gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
        }
        
        // FPS 표시를 위한 UI 구성
        buttom.innerHTML = `<span>GPU: ${SYSTEM_METRICS.GPUVENDOR} </span> <span id="niji-fps-display">FPS: ${SYSTEM_METRICS.FPS}</span>`;
        this.fpsDisplayElement = document.getElementById('niji-fps-display');
        
        this.resize();

        // 렌더링 루프 시작
        requestAnimationFrame(this.renderLoop.bind(this));
    }

    renderLoop(currentTime) {
        if (!this.gl) return;

        // --- 렌더링 로직 시작 ---
        this.clear(0.1, 0.2, 0.3, 1.0);
        // 여기에 다른 렌더링 코드를 추가할 수 있습니다.
        // --- 렌더링 로직 끝 ---

        this.updateFPS(currentTime);
        
        requestAnimationFrame(this.renderLoop.bind(this));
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