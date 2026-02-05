import * as THREE from 'three';

export class LidarScanner {
    constructor(camera, intersectGroup, pointCloud, input, mainScene) {
        this.camera = camera;
        this.intersectGroup = intersectGroup;
        this.pointCloud = pointCloud;
        this.input = input;

        this.raycaster = new THREE.Raycaster();

        // Configuration
        this.maxDist = 100; // Doubled range
        this.baseResolution = { x: 30, y: 30 };
        this.scanSpeed = 1.0;
        this.densityMultiplier = 1; // 1 = 32 channels, 2 = 64, 4 = 128
        this.beamSpread = 0.15;

        this.minDist = 1.0;

        this.enabled = true;

        // Educational Mode (Auto Scan)
        this.isAutoScanning = false;
        this.scanCursor = { x: 0, y: 0 };
        this.scanSpeed = 0.5; // Speed of sweep

        // Visual Ray (Laser Line)
        const geometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)]);
        const material = new THREE.LineBasicMaterial({ color: 0xff0000, transparent: true, opacity: 0.5 });
        this.visualRay = new THREE.Line(geometry, material);
        this.visualRay.frustumCulled = false;
        this.visualRay.visible = false;

        if (mainScene) mainScene.add(this.visualRay);
    }

    toggleDensity() {
        this.densityMultiplier *= 2;
        if (this.densityMultiplier > 4) this.densityMultiplier = 1;
        console.log(`Density: ${this.densityMultiplier} x`);
    }

    toggleAutoScan() {
        this.isAutoScanning = !this.isAutoScanning;
        this.visualRay.visible = this.isAutoScanning;
        console.log("Auto Scan:", this.isAutoScanning);
    }

    update() {
        if (!this.enabled) return;

        if (this.isAutoScanning) {
            this.updateAutoScan();
            return;
        } else {
            this.visualRay.visible = false;
        }

        const isLeft = this.input && this.input.isMouseDown();
        const isRight = this.input && this.input.isRightDown();

        if (!isLeft && !isRight) return;

        // Resolution based on density
        const resX = this.baseResolution.x * this.densityMultiplier;
        const resY = this.baseResolution.y * this.densityMultiplier;

        // Spread: Beam (0.15) vs Full Screen (1.0)
        const spread = isRight ? 0.9 : this.beamSpread;

        for (let y = 0; y < resY; y++) {
            for (let x = 0; x < resX; x++) {

                const u = (x / (resX - 1)) * 2 - 1;
                const v = (y / (resY - 1)) * 2 - 1;

                const jitterX = (Math.random() - 0.5) * (0.05 / this.densityMultiplier);
                const jitterY = (Math.random() - 0.5) * (0.05 / this.densityMultiplier);

                const ndcX = (u * spread) + jitterX;
                const ndcY = (v * spread) + jitterY;

                this.castRay(ndcX, ndcY);
            }
        }
    }

    updateAutoScan() {
        // Realistic LiDAR Representation:
        // Simulating a vertical array of lasers (e.g. 16 or 32 channels) spinning horizontally.
        // We scan columns of pixels from left to right.

        const channels = 32 * this.densityMultiplier; // Vertical resolution
        const sweepsPerFrame = 5; // How many columns we move per frame (Rotation speed)

        for (let s = 0; s < sweepsPerFrame; s++) {
            // Move X (Azimuth)
            this.scanCursor.x += 0.02; // Advance horizontally

            // Loop / Wrap around
            if (this.scanCursor.x > 1.0) {
                this.scanCursor.x = -1.0;
            }

            // Scan a vertical column (elevation) at this X
            for (let yStep = 0; yStep < channels; yStep++) {
                // Map yStep to -1..1 range
                const ndcY = (yStep / (channels - 1)) * 2 - 1;

                // Add slight jitter for realism/coverage
                const jitter = (Math.random() - 0.5) * (2.0 / channels);

                this.castRay(this.scanCursor.x, ndcY + jitter);
            }
        }

        // Update Visual Ray (show the center of the current column)
        const start = new THREE.Vector3().setFromMatrixPosition(this.camera.matrixWorld);
        start.y -= 0.2;
        start.x += 0.1;

        // Cast a representative ray for visuals (center of column)
        this.raycaster.setFromCamera({ x: this.scanCursor.x, y: 0 }, this.camera);
        const end = this.raycaster.ray.at(this.maxDist, new THREE.Vector3());

        // If we hit something with the center ray, use that point, otherwise max dist
        const intersects = this.raycaster.intersectObjects(this.intersectGroup.children, true);
        if (intersects.length > 0) {
            end.copy(intersects[0].point);
        }

        const positions = this.visualRay.geometry.attributes.position.array;
        positions[0] = start.x; positions[1] = start.y; positions[2] = start.z;
        positions[3] = end.x; positions[4] = end.y; positions[5] = end.z;
        this.visualRay.geometry.attributes.position.needsUpdate = true;
    }

    castRay(ndcX, ndcY) {
        this.raycaster.setFromCamera({ x: ndcX, y: ndcY }, this.camera);

        // Use intersectGroup instead of scene.children
        const intersects = this.raycaster.intersectObjects(this.intersectGroup.children, true);

        if (intersects.length > 0) {
            const hit = intersects[0];
            const dist = hit.distance;

            if (dist < this.maxDist) {
                // Pass direct distance, PointCloud handles color
                this.pointCloud.addPoint(hit.point, dist);
                return hit.point;
            }
        }
        return null;
    }
}
