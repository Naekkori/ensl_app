/**
 * 범용 다이얼로그 클래스
 * @param {string} title 다이얼로그 제목
 * @param {string|HTMLElement} content 다이얼로그 내용 (HTML 문자열 또는 DOM 요소)
 * @param {Object} options 옵션 객체
 *   @param {Array<Object>} [options.buttons] 버튼 정의 배열. 예: [{ text: '확인', value: 'ok', isPrimary: true, onClick: Function }]
 *   @param {boolean} [options.closeOnOverlayClick=true] 오버레이 클릭 시 다이얼로그를 닫을지 여부
 *   @param {boolean} [options.showCloseButton=false] 제목 오른쪽에 'X' 닫기 버튼을 표시할지 여부
 */
class Dialog {
    constructor(title, content, options = {}) {
        this.title = title;
        this.content = content;
        this.g_selector = document.querySelector("#overlay");
        this.skeleton = null;

        // 기본 옵션 설정
        const defaultOptions = {
            buttons: [{ text: "확인", value: "ok", isPrimary: true }],
            closeOnOverlayClick: true,
            showCloseButton: false,
        };

        this.options = { ...defaultOptions, ...options };

        // showCloseButton이 true이고 사용자가 별도의 버튼을 제공하지 않은 경우, 하단 버튼을 제거
        if (this.options.showCloseButton && !options.buttons) {
            this.options.buttons = [];
        }

        if (!this.g_selector) {
            console.error("Dialog Error: Overlay element (#overlay) not found in DOM.");
            throw new Error("Overlay element not found.");
        }
    }

    /**
     * 다이얼로그를 화면에 표시하고, 어떤 버튼이 클릭되었는지에 따라 Promise를 반환합니다.
     * @returns {Promise<string|null>} 클릭된 버튼의 value, 또는 닫기 버튼/오버레이 클릭 시 'close' 또는 null을 반환하는 Promise.
     */
    show() {
        return new Promise((resolve) => {
            this._buildSkeleton(resolve);

            this.g_selector.appendChild(this.skeleton);
            this.g_selector.classList.remove("hide");

            if (this.options.closeOnOverlayClick) {
                const closeHandler = (event) => {
                    if (event.target === this.g_selector) {
                        this._close(null, resolve);
                        this.g_selector.removeEventListener('click', closeHandler);
                    }
                };
                this.g_selector.addEventListener('click', closeHandler);
            }
        });
    }

    /**
     * 다이얼로그의 DOM 구조를 생성합니다.
     * @param {Function} resolve - Promise의 resolve 함수
     */
    _buildSkeleton(resolve) {
        this.skeleton = document.createElement("div");
        this.skeleton.id = "dialog_skeleton";
        this.skeleton.classList.add("popup");

        // 제목 컨테이너 (Flexbox 적용)
        const skeleton_title = document.createElement("div");
        skeleton_title.style.cssText = `
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 20px;
            padding: 10px;
            background-color: var(--accent-color);
            color: white;
        `;

        // 제목 텍스트
        const title_text = document.createElement("span");
        title_text.innerText = this.title;
        skeleton_title.appendChild(title_text);

        // 'X' 닫기 버튼 (옵션에 따라 추가)
        if (this.options.showCloseButton) {
            const closeBtn = document.createElement("button");
            closeBtn.style.cssText = `
                background: none;
                border: none;
                cursor: pointer;
                padding: 0;
                display: flex;
                align-items: center;
                justify-content: center;
            `;
            closeBtn.innerHTML = `<img src="images/close.svg" alt="close" style="width: 24px; height: 24px;">`;
            closeBtn.addEventListener('click', () => this._close('close', resolve));
            skeleton_title.appendChild(closeBtn);
        }

        // 내용
        const skeleton_content = document.createElement("div");
        if (this.content instanceof HTMLElement) {
            skeleton_content.appendChild(this.content);
        } else {
            skeleton_content.innerHTML = `<p>${this.content}</p>`;
        }
        skeleton_content.style.cssText = `
            padding: ${this.options.showCloseButton ? "0":"20px"};
            flex-grow: 1;
            overflow-y: auto;
        `;
        
        this.skeleton.appendChild(skeleton_title);
        this.skeleton.appendChild(skeleton_content);

        // 하단 버튼 컨테이너 (버튼이 있을 경우에만 추가)
        if (this.options.buttons.length > 0) {
            const btn_container = document.createElement("div");
            const justifyContent = this.options.buttons.length === 1 ? 'center' : 'flex-end';
            btn_container.style.cssText = `
                display: flex;
                justify-content: ${justifyContent};
                padding: 10px;
                gap: 10px;
                border-top: 1px solid var(--border-color-dark);
            `;

            this.options.buttons.forEach(btnInfo => {
                const btn = this._createButton(btnInfo, resolve);
                btn_container.appendChild(btn);
            });
            this.skeleton.appendChild(btn_container);
        }
        
        this.skeleton.addEventListener('click', (event) => {
            event.stopPropagation();
        });
    }

    _createButton(btnInfo, resolve) {
        const btn = document.createElement("button");
        btn.innerText = btnInfo.text;
        btn.classList.add("popup-btn");
        if (btnInfo.isPrimary) {
            btn.classList.add("popup-btn-primary");
        } else {
            btn.classList.add("popup-btn-secondary");
        }
        btn.style.minWidth = "80px";

        btn.addEventListener("click", async () => {
            if (btnInfo.onClick) {
                await btnInfo.onClick();
            }
            this._close(btnInfo.value, resolve);
        });
        return btn;
    }

    _close(result, resolve) {
        if (this.g_selector && this.skeleton && this.g_selector.contains(this.skeleton)) {
            this.g_selector.removeChild(this.skeleton);
            if (this.g_selector.childElementCount === 0) {
                 this.g_selector.classList.add("hide");
            }
        }
        resolve(result);
    }
}

export const PopupMsg = Dialog;
