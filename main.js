import * as THREE from 'three';
import { computeBoundsTree, disposeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';

// Patch Three.js for BVH acceleration
THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
THREE.Raycaster.prototype.firstHitOnly = true;
THREE.Raycaster.prototype.intersectOutOfBounds = false; // Add this too
// Replaces the standard intersectObject with the accelerated one if BVH is present
THREE.Mesh.prototype.raycast = acceleratedRaycast;

import { Engine } from './src/core/Engine.js';

window.addEventListener('DOMContentLoaded', () => {
    const engine = new Engine();
    engine.start();
});
