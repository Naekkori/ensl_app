# EntryShaderLanguage (ENSL)

## 개요

EntryShaderLanguage (ENSL)는 [Google의 Blockly](https://developers.google.com/blockly/)를 기반으로 구축된 블록 코딩 셰이더 개발 환경입니다. 사용자는 시각적인 블록을 조합하여 복잡한 셰이더 코드를 쉽게 작성하고, 그 결과를 즉시 확인할 수 있습니다.

## 주요 기능

-   **시각적 셰이더 블록 코딩**: 드래그 앤 드롭 방식으로 셰이더 코드를 작성하여 셰이더 프로그래밍의 원리를 직관적으로 학습할 수 있습니다.
-   **실시간 결과 확인**: 작성된 셰이더의 결과를 실시간으로 미리 볼 수 있어 빠른 개발 및 디버깅이 가능합니다.
-   **확장성**: 사용자가 직접 새로운 셰이더 관련 블록이나 기능을 추가하여 개발 환경을 확장할 수 있습니다.
-   **"ensl" 셰이더 언어**: Blockly 블록을 통해 특정 셰이더 언어인 (GLSL ES) 코드를 생성합니다.

## 빠른 시작

1.  시스템에 [npm](https://docs.npmjs.com/downloading-and-installing-node-js-and-npm)이 설치되어 있는지 확인합니다.
2.  `npm install` 명령어를 실행하여 프로젝트에 필요한 의존성을 설치합니다.
3.  `npm run start` 명령어를 실행하여 개발 서버를 시작합니다.
4.  웹 브라우저에서 `http://localhost:8080` (또는 webpack-dev-server가 지정한 다른 주소)로 접속하여 애플리케이션을 확인합니다.

