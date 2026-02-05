import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

export class CameraController {
    constructor(camera, domElement, input) {
        this.camera = camera;
        this.input = input;
        this.controls = new PointerLockControls(camera, domElement);

        this.velocity = new THREE.Vector3();
        this.direction = new THREE.Vector3();
        this.speed = 5.0; // Units per second

        // Click to capture
        domElement.addEventListener('click', () => {
            this.controls.lock();
        });
    }

    update(dt) {
        if (!this.controls.isLocked) return;

        // Input Direction (Local Space)
        this.direction.set(0, 0, 0);

        if (this.input.isDown('KeyW')) this.direction.z += 1; // Forward (negative Z, but Three's controls handle this?) 
        // Note: PointerLockControls moves "forward" along -Z. 
        // But standard WASD logic usually means W = forward.
        // Let's rely on moveForward/moveRight methods or manual vector calculation.

        // Manual calculation for better control
        const forward = this.input.isDown('KeyW') ? 1 : 0;
        const backward = this.input.isDown('KeyS') ? 1 : 0;
        const left = this.input.isDown('KeyA') ? 1 : 0;
        const right = this.input.isDown('KeyD') ? 1 : 0;

        // Reset velocity for instant stop (simpler for now) or implement inertia
        this.velocity.set(0, 0, 0);

        if (forward) this.controls.moveForward(this.speed * dt);
        if (backward) this.controls.moveForward(-this.speed * dt);
        if (right) this.controls.moveRight(this.speed * dt);
        if (left) this.controls.moveRight(-this.speed * dt);
    }
}
