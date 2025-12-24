class Dialog {
    constructor(title, content, options = {}) {
        this.title = title;
        this.content = content;
        this.g_selector = document.querySelector("#overlay");
        this.skeleton = null;
        this._currentResolve = null; // show() 메서드의 resolve 함수를 저장하기 위한 변수 추가

        // 기본 옵션 설정
        const defaultOptions = {
            buttons: [{ text: "확인", value: "ok", isPrimary: true }],
            AppbarBtns: [],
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
            this._currentResolve = resolve; // resolve 함수를 저장

            this._buildSkeleton(); // _buildSkeleton은 이제 resolve를 직접 받지 않음

            this.g_selector.appendChild(this.skeleton);
            this.g_selector.classList.remove("hide");

            if (this.options.closeOnOverlayClick) {
                const closeHandler = (event) => {
                    if (event.target === this.g_selector) {
                        this.close(null); // this._currentResolve를 사용
                        this.g_selector.removeEventListener('click', closeHandler);
                    }
                };
                this.g_selector.addEventListener('click', closeHandler);
            }
        });
    }

    /**
     * 팝업을 닫는 공개 메서드
     * @param {string|null} result - 팝업이 닫힐 때 resolve될 값
     */
    close(result = null) {
        if (this._currentResolve) {
            this._internalClose(result);
            this._currentResolve = null; // resolve 후 초기화
        }
    }

    /**
     * 다이얼로그의 DOM 구조를 생성합니다.
     */
    _buildSkeleton() {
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

        // 오른쪽 버튼 그룹
        const right_container = document.createElement("div");
        right_container.style.cssText = `
            display: flex;
            align-items: center;
            gap: 10px;
        `;

        // Appbar 버튼 추가
        if (this.options.AppbarBtns && this.options.AppbarBtns.length > 0) {
            this.options.AppbarBtns.forEach(btnInfo => {
                const appBtn = document.createElement("button");
                appBtn.style.cssText = `
                    background: none;
                    border: none;
                    cursor: pointer;
                    padding: 0;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                `;
                appBtn.innerHTML = `<img src="${btnInfo.src}" alt="${btnInfo.alt || 'button'}" style="width: 24px; height: 24px;">`;
                if (btnInfo.onClick) {
                    appBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        btnInfo.onClick();
                    });
                }
                right_container.appendChild(appBtn);
            });
        }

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
            closeBtn.addEventListener('click', () => this.close('close'));
            right_container.appendChild(closeBtn);
        }
        
        skeleton_title.appendChild(right_container);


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
                const btn = this._createButton(btnInfo);
                btn_container.appendChild(btn);
            });
            this.skeleton.appendChild(btn_container);
        }
        
        this.skeleton.addEventListener('click', (event) => {
            event.stopPropagation();
        });
    }

    _createButton(btnInfo) { // resolve 인자 제거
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

            // closeOnClick이 명시적으로 false가 아닌 경우에만 팝업을 닫습니다.
            if (btnInfo.closeOnClick !== false) {
                this.close(btnInfo.value);
            }
        });
        return btn;
    }

    _internalClose(result) {
        if (this.g_selector && this.skeleton && this.g_selector.contains(this.skeleton)) {
            this.g_selector.removeChild(this.skeleton);

            // 다른 팝업이 남아있는지 확인합니다.
            const remainingPopups = this.g_selector.querySelectorAll('.popup');
            if (remainingPopups.length === 0) {
                // 마지막 팝업일 경우에만 오버레이를 숨깁니다.
                this.g_selector.classList.add("hide");
            }
        }
        if (this._currentResolve) {
            this._currentResolve(result);
        }
    }
}
/**
 * 범용 다이얼로그 클래스
 * @param {string} title 다이얼로그 제목
 * @param {string|HTMLElement} content 다이얼로그 내용 (HTML 문자열 또는 DOM 요소)
 * @param {Object} options 옵션 객체
 *   @param {Array<Object>} [options.buttons] 하단 버튼 정의 배열. 예: [{ text: '확인', value: 'ok', isPrimary: true, onClick: Function, closeOnClick: true }]
 *   @param {Array<Object>} [options.AppbarBtns] 제목 표시줄(앱바) 버튼 정의 배열. 예: [{ src: 'icon.svg', alt: 'icon', onClick: Function }]
 *   @param {boolean} [options.closeOnOverlayClick=true] 오버레이 클릭 시 다이얼로그를 닫을지 여부
 *   @param {boolean} [options.showCloseButton=false] 제목 오른쪽에 'X' 닫기 버튼을 표시할지 여부
 */
export const PopupMsg = Dialog;
