import * as THREE from 'three';
import { Input } from './Input.js';
import { CameraController } from './CameraController.js';
import { SceneBuilder } from '../world/SceneBuilder.js';
import { PointCloud } from '../lidar/PointCloud.js';
import { LidarScanner } from '../lidar/LidarScanner.js';

export class Engine {
    constructor() {
        this.container = document.body;
        this.clock = new THREE.Clock();

        // Scene setup
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x111111); // Dark Gray

        // Camera setup
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.camera.position.set(0, 1.7, 8); // Moved back to avoid car spawn

        // Renderer setup
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true; // Enable shadows
        this.container.appendChild(this.renderer.domElement);

        // Inputs & Controls
        this.input = new Input();
        this.controls = new CameraController(this.camera, this.container, this.input);

        // World Generation
        this.sceneBuilder = new SceneBuilder(this.scene);

        // LiDAR System
        this.pointCloud = new PointCloud(this.scene);
        // We only want to raycast against the constructed world, not the point cloud itself
        this.lidarScanner = new LidarScanner(
            this.camera,
            this.sceneBuilder.worldGroup, // Objects to hit
            this.pointCloud,
            this.input,
            this.scene // Main scene for visuals
        );

        // Event listeners
        window.addEventListener('resize', this.onWindowResize.bind(this));

        // Scene Selector
        const sceneSelector = document.getElementById('scene-select');
        if (sceneSelector) {
            sceneSelector.addEventListener('change', (e) => {
                this.loadScene(e.target.value);
            });
        }

        // Toggle View Mode (Key 'M') and Clear (Key 'R')
        window.addEventListener('keydown', (e) => {
            if (e.code === 'KeyM') this.toggleViewMode();
            if (e.code === 'KeyR') this.pointCloud.clear();
            if (e.code === 'KeyT') this.lidarScanner.toggleDensity();
            if (e.code === 'KeyE') this.lidarScanner.toggleAutoScan();
            if (e.code === 'KeyQ') this.controls.controls.unlock();
        });

        this.isMachineView = false;

        // Load initial
        this.loadScene('garage');
    }

    loadScene(sceneName) {
        console.log("Loading Scene:", sceneName);
        this.pointCloud.clear();
        this.sceneBuilder.build(sceneName);

        // Reset camera if needed, or keep it. Let's keep it but ensure not stuck.
        // this.camera.position.set(0, 1.7, 8); 
    }

    toggleViewMode() {
        this.isMachineView = !this.isMachineView;

        // "Real View" = Meshes Visible, Dots Visible (Overlay) or Dots Hidden? 
        // Request said: "Alternar entre 'Visão Real' (Meshes) e 'Visão Máquina' (Apenas a nuvem de pontos)"
        // So:
        // Real: World = ON, Cloud = ON (Overlay logic is better for debugging, but let's follow request)
        // Machine: World = OFF, Cloud = ON

        // Actually, usually Real view shows just the world seeing. 
        // But the user wants Lidar simulation.
        // Let's interpret:
        // Real: World ON, Cloud OFF? Or World ON, Cloud ON?
        // Machine: World OFF, Cloud ON.

        // Let's go with:
        // Real: World ON
        // Machine: World OFF (Cloud always ON)

        this.sceneBuilder.worldGroup.visible = !this.isMachineView;

        // Optional: Change background color?
        this.scene.background.setHex(this.isMachineView ? 0x000000 : 0x111111);
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    start() {
        this.renderer.setAnimationLoop(this.loop.bind(this));
    }

    loop() {
        const dt = this.clock.getDelta();

        // Logic updates will go here
        this.controls.update(dt);
        this.lidarScanner.update();

        this.renderer.render(this.scene, this.camera);
    }
}
