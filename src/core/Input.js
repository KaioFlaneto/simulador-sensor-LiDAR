export class Input {
    constructor() {
        this.keys = {};
        this.mouseButton = false;
        this.rightButton = false;

        window.addEventListener('keydown', (e) => this.keys[e.code] = true);
        window.addEventListener('keyup', (e) => this.keys[e.code] = false);

        window.addEventListener('mousedown', (e) => {
            if (e.button === 0) this.mouseButton = true; // Left Click
            if (e.button === 2) this.rightButton = true; // Right Click
        });
        window.addEventListener('mouseup', (e) => {
            if (e.button === 0) this.mouseButton = false;
            if (e.button === 2) this.rightButton = false;
        });

        // Prevent context menu
        window.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    isDown(code) {
        return !!this.keys[code];
    }

    isMouseDown() {
        return this.mouseButton;
    }

    isRightDown() {
        return this.rightButton;
    }
}
