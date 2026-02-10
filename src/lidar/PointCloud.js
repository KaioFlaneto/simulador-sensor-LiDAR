import * as THREE from 'three';

export class PointCloud {
    constructor(scene) {
        this.maxPoints = 1000000; // 1 Million points
        this.pointsCount = 0;
        this.fullLoop = false;

        // Geometry Setup
        this.geometry = new THREE.BufferGeometry();

        // Pre-allocate buffer (x, y, z for each point)
        this.positions = new Float32Array(this.maxPoints * 3);
        this.colors = new Float32Array(this.maxPoints * 3); // RGB for each point

        this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
        this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));

        // Material
        this.material = new THREE.PointsMaterial({
            vertexColors: true, // Enable vertex colors
            size: 0.05, // Slightly larger to see colors better
            sizeAttenuation: true,
            transparent: true,
            opacity: 0.9,
            blending: THREE.AdditiveBlending
        });

        this.mesh = new THREE.Points(this.geometry, this.material);
        this.mesh.frustumCulled = false;

        this.geometry.setDrawRange(0, 0);

        scene.add(this.mesh);

        // Initialize a THREE.Color object for calculations
        this.color = new THREE.Color();
    }

    addPoint(position, distance) {
        const index = this.pointsCount;

        // Update Position
        this.positions[index * 3] = position.x;
        this.positions[index * 3 + 1] = position.y;
        this.positions[index * 3 + 2] = position.z;

        // Update Color (Blue -> Red up to 35m)
        const maxGradientDist = 35.0;
        let hue;

        if (distance >= maxGradientDist) {
            hue = 0.0; // Red
        } else {
            // 0m = Blue (0.66), 35m = Red (0.0)
            hue = 0.66 * (1.0 - (distance / maxGradientDist));
        }

        this.color.setHSL(hue, 1.0, 0.5);

        // FIX: Restore writing to buffer
        this.colors[index * 3] = this.color.r;
        this.colors[index * 3 + 1] = this.color.g;
        this.colors[index * 3 + 2] = this.color.b;

        this.pointsCount++;

        if (this.pointsCount >= this.maxPoints) {
            this.pointsCount = 0; // Reset to beginning for cyclic buffer
            this.fullLoop = true;
        }

        this.geometry.attributes.position.needsUpdate = true;
        this.geometry.attributes.color.needsUpdate = true;

        // If we looped, we draw everything. If not, we draw up to cursor.
        if (this.fullLoop) {
            this.geometry.setDrawRange(0, this.maxPoints);
        } else {
            this.geometry.setDrawRange(0, this.pointsCount);
        }
    }

    clear() {
        this.pointsCount = 0;
        this.fullLoop = false;
        this.geometry.setDrawRange(0, 0);
    }

}
