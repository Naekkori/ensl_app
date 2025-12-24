import {PopupMsg} from './popup.js';

async function pop() {
    // 1. 팝업에 표시할 내용(content) 엘리먼트를 준비합니다.
    const content = document.createElement('div');
    const flexibox = document.createElement('div');
    const flexibar = document.createElement('div');
    flexibar.className = "fm-flexibar";
    flexibox.className = "fm-flexibox";
    // 스타일은 index.css의 .fm-flexibox 클래스에서 관리합니다.

    // 2. PopupMsg 인스턴스를 만들지만 아직 show()는 호출하지 않습니다.
    const dialog = new PopupMsg("파일매니저", content, {showCloseButton: true});
    flexibar.appendChild(flexibarBtnSet(1));
    // 3. 파일 목록과 같은 동적 컨텐츠를 생성합니다.
    // 각 항목의 이벤트 핸들러가 dialog.close()를 호출하도록 합니다.
    const fileCont =[];
    for (let i = 0; i < 10; i++) {
        fileCont.push(i);
    }
    for (let i = 0; i < fileCont.length; i++) {
        const fmThumbnail = document.createElement('div');
        fmThumbnail.className = "fm-thumbnail";
        fmThumbnail.onclick = () => dialog.close(`file ${i+1}`);

        const span = document.createElement('span');
        span.textContent = `file ${i+1}`;
        fmThumbnail.appendChild(span);
        flexibox.appendChild(fmThumbnail);
    }
    content.appendChild(flexibox);


    // 4. 이제 팝업을 화면에 표시하고, 사용자의 선택을 기다립니다 (Promise가 resolve될 때까지).
    try {
        const selectedFile = await dialog.show();

        // 5. 팝업이 닫히면, 반환된 값으로 후속 작업을 수행합니다.
        if (selectedFile && selectedFile !== 'close') {
            console.log(`선택된 파일: ${selectedFile}`);
        } else {
            console.log('파일이 선택되지 않았습니다.');
        }
    } catch(e) {
        console.error("다이얼로그 오류:", e);
    }
}
function flexibarBtnSet(setNumber)
{
    //메뉴바 세트
    const defaultContainer = document.createElement("div");
    switch (setNumber) {
        case 1:
            let btns = [
                {
                    iconurl:"images/add.svg",
                    event:()=>{
                        //...
                    }
                
                },
                {
                    iconurl:"images/select.svg",
                    event:()=>{
                        //...
                    }
                },
                {
                    iconurl:"images/delete.svg",
                    event:()=>{
                        //...
                    }
                }
            ];
            btns.forEach(element => {
                const buttonset = document.createElement("img");
                buttonset.className = "fm-flexibar";
                buttonset.src = element.iconurl;
                buttonset.onclick = element.event;
                defaultContainer.appendChild(buttonset);
            });
            break;
        default:
            break;
    }
    return defaultContainer;
}
window.onload = function () {
    let showpopup = document.getElementById("showPopup");
    showpopup.addEventListener("click", pop);
};