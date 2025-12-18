/**
 * 니지이로 그래픽엔진 (WEBGL)
 */
const TEXTLOGO = "NIJIIRO";
const VERSION = "1.0.0";
var SYSTEM_METRICS = {
    FPS:0,
    GPUVENDOR:"",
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