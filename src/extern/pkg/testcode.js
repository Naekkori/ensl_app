import init, { generate_shader_from_json, output_info } from './code_kagami.js';

async function run() {
  try {
    // 1. WebAssembly 모듈을 초기화합니다.
    await init();
    console.log("WASM 모듈이 초기화되었습니다.");
    output_info(); // 엔진 정보 출력

    // 2. fetch와 await를 사용해 JSON 파일을 비동기적으로 불러옵니다.
    const response = await fetch('./test_ast.json');
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    // 3. Response를 JSON 객체로 파싱합니다.
    const jsonData = await response.json();
    console.log("성공적으로 JSON 데이터를 불러왔습니다:", jsonData);

    // 4. WASM 함수에 전달하기 위해 JSON 객체를 문자열로 변환합니다.
    const jsonString = JSON.stringify(jsonData);

    // 5. 변환된 문자열을 WASM 함수에 전달하여 셰이더 코드를 생성합니다.
    const glslCode = generate_shader_from_json(jsonString);
    console.log("성공적으로 GLSL 코드를 생성했습니다.");
    
    // 생성된 코드를 화면에 표시하거나 다른 작업을 수행합니다.
    console.log(glslCode);
    // 예: <pre> 태그에 코드 표시
    document.getElementById('shader-output').textContent = glslCode;

  } catch (error) {
    console.error("스크립트 실행 중 오류가 발생했습니다:", error);
  }
}

// run 함수를 호출하여 전체 프로세스를 시작합니다.
run();
