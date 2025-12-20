export class PopupMsg{
    /**
     * 
     * @param {String} title 제목
     * @param {String} msg 내용
     * @param {Array} buttons 버튼
     */
    constructor(title, msg, buttons) {
        this.g_selector = document.querySelector("#overlay");
        this.title = title;
        this.msg = msg;
        // 버튼이 문자열 하나로 들어올 경우 호환성 유지
        if (buttons === undefined) {
            this.buttons = [{text: "확인", onClick: null}];
        } else if (typeof buttons === "string") {
            this.buttons = [{text: buttons, onClick: null}];
        } else {
            this.buttons = buttons;
        }
        this.init();
    }

    init() {
        this.skeleton = document.createElement("div");
        this.skeleton.id = "popup_skeleton";
        this.skeleton.classList.add("popup");
        

        const skeleton_title = document.createElement("div");
        skeleton_title.innerText = this.title;
        skeleton_title.style.fontSize = "20px";
        skeleton_title.style.padding = "10px";
        skeleton_title.style.backgroundColor = "var(--accent-color)";
        skeleton_title.style.color = "white";

        const skeleton_msg = document.createElement("div");
        if (this.msg instanceof HTMLElement) {
            skeleton_msg.appendChild(this.msg);
        } else {
            skeleton_msg.innerHTML = this.msg;
        }
        skeleton_msg.style.padding = "20px";
        skeleton_msg.style.flexGrow = "1";
        
        const btn_container = document.createElement("div");
        btn_container.style.display = "flex";
        btn_container.style.justifyContent = "center";
        btn_container.style.padding = "10px";
        btn_container.style.gap = "10px";

        this.buttons.forEach(btnInfo => {
            const btn = document.createElement("div");
            btn.innerText = btnInfo.text || btnInfo;
            btn.classList.add("popup-btn");
            btn.addEventListener("click", () => {
                if (btnInfo.onClick) btnInfo.onClick();
                this.close();
            });
            btn_container.appendChild(btn);
        });

        this.skeleton.appendChild(skeleton_title);
        this.skeleton.appendChild(skeleton_msg);
        this.skeleton.appendChild(btn_container);
    }

    show() {
        if (this.g_selector) {
            this.g_selector.appendChild(this.skeleton);
            // index.html에 정의된 .hide 클래스를 제거하여 오버레이를 보이게 함
            this.g_selector.classList.remove("hide");
        }
    }

    close() {
        if (this.g_selector) {
            // 팝업을 닫을 때 다시 숨김 처리
            this.g_selector.classList.add("hide");
            if (this.skeleton.parentNode === this.g_selector) {
                this.g_selector.removeChild(this.skeleton);
            }
        }
    }
}