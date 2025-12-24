/**
 * Creates and manages a VS Code-style status bar.
 * This function is idempotent and returns a manager object to interact with the status bar.
 * @returns {{
 *   elements: { fpsElement: HTMLElement, gpuElement: HTMLElement }, // errorElement is now dynamic
 *   addItem: (id: string, options: { text: string, align?: 'left'|'right', onClick?: function, classNames?: string[] }) => HTMLElement,
 *   removeItem: (id: string) => void
 * }}
 */
export const createStatusBar = (() => {
    let statusBar = null;
    let leftContainer = null;
    let rightContainer = null;
    const items = {}; // Private registry for dynamic items

    const init = () => {
        if (statusBar) return; // Already initialized

        statusBar = document.createElement('div');
        statusBar.className = 'status-bar';

        leftContainer = document.createElement('div');
        leftContainer.className = 'status-bar-side left';

        rightContainer = document.createElement('div');
        rightContainer.className = 'status-bar-side right';

        statusBar.appendChild(leftContainer);
        statusBar.appendChild(rightContainer);
        document.body.appendChild(statusBar);
    };

    // Ensure the bar is initialized
    init();

    // The manager object that will be returned, caching it for idempotency.
    let manager = null;

    return () => {
        if (manager) return manager; // Return cached manager




        // --- Create built-in items only on first call ---
        // FPS Item with Popup
        const fpsWrapper = document.createElement('div');
        fpsWrapper.className = 'status-item-wrapper';

        const popup = document.createElement('div');
        popup.className = 'status-popup';
        const gpuElement = document.createElement('p');
        gpuElement.id = 'niji-gpu-display';
        gpuElement.textContent = 'GPU: Unknown';
        popup.appendChild(gpuElement);

        const fpsItem = document.createElement('div');
        fpsItem.className = 'status-bar-item';
        const fpsElement = document.createElement('span');
        fpsElement.id = 'niji-fps-display';
        fpsElement.textContent = 'FPS: 0';
        fpsItem.appendChild(fpsElement);

        fpsWrapper.appendChild(fpsItem);
        fpsWrapper.appendChild(popup);

        fpsItem.addEventListener('click', (event) => {
            popup.classList.toggle('show');
            event.stopPropagation();
        });

        leftContainer.appendChild(fpsWrapper);

        // Hide popup when clicking outside
        document.addEventListener('click', (event) => {
            if (!popup.contains(event.target) && !fpsItem.contains(event.target)) {
                popup.classList.remove('show');
            }
        });

        // --- Define Manager ---
        manager = {
            elements: { fpsElement, gpuElement }, // No errorElement here, it's dynamic
            addItem: (id, { text = '', align = 'left', onClick = null, classNames = [] }) => {
                if (items[id]) {
                    // Update existing item if found
                    const existingItem = items[id];
                    existingItem.textContent = text;
                    // Re-attach event listener if onClick changes
                    if (onClick) {
                        const oldOnClick = existingItem._onClick; // Store old handler if needed
                        if (oldOnClick) existingItem.removeEventListener('click', oldOnClick);
                        existingItem.addEventListener('click', onClick);
                        existingItem._onClick = onClick;
                        existingItem.style.cursor = 'pointer';
                    } else {
                        existingItem.style.cursor = 'default';
                        if (existingItem._onClick) existingItem.removeEventListener('click', existingItem._onClick);
                    }
                    return existingItem;
                }

                const item = document.createElement('div');
                item.className = 'status-bar-item ' + classNames.join(' ');
                item.id = `status-item-${id}`;
                item.textContent = text;

                if (onClick) {
                    item.style.cursor = 'pointer';
                    item.addEventListener('click', onClick);
                    item._onClick = onClick; // Store handler for potential removal
                }

                const container = align === 'right' ? rightContainer : leftContainer;
                container.appendChild(item);

                items[id] = item;
                return item;
            },
            removeItem: (id) => {
                if (items[id]) {
                    if (items[id]._onClick) {
                        items[id].removeEventListener('click', items[id]._onClick);
                    }
                    items[id].remove();
                    delete items[id];
                }
            }
        };

        return manager;
    };
})();
