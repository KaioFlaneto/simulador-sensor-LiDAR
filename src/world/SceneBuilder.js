import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';

export class SceneBuilder {
    constructor(scene) {
        this.scene = scene;
        this.worldGroup = new THREE.Group();
        this.scene.add(this.worldGroup);

        // Common Materials
        this.materials = {
            concrete: new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.9 }),
            paint: new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.4 }),
            metal: new THREE.MeshStandardMaterial({ color: 0x555555, roughness: 0.3, metalness: 0.7 }),
            wood: new THREE.MeshStandardMaterial({ color: 0x8B4513, roughness: 0.8 }),
            carPaint: new THREE.MeshStandardMaterial({ color: 0x2244ff, roughness: 0.2, metalness: 0.6 }),
            tire: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 }),
            prop: new THREE.MeshStandardMaterial({ color: 0xffaa00, roughness: 0.5 }),
            grass: new THREE.MeshStandardMaterial({ color: 0x228822, roughness: 1.0 }),
            bark: new THREE.MeshStandardMaterial({ color: 0x553311, roughness: 1.0 }),
            leaf: new THREE.MeshStandardMaterial({ color: 0x33aa33, roughness: 0.8 }),
            brick: new THREE.MeshStandardMaterial({ color: 0xaa4444, roughness: 0.9 }),
            asphalt: new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.9 })
        };
    }

    build(sceneName) {
        this.clear();

        switch (sceneName) {
            case 'forest': this.buildForest(); break;
            case 'city': this.buildCity(); break;
            case 'custom': this.buildModelViewer(); break;
            case 'garage': default: this.buildGarage(); break;
        }
    }

    clear() {
        // Remove children from worldGroup and dispose geometries/materials
        while (this.worldGroup.children.length > 0) {
            const child = this.worldGroup.children[0];
            this.worldGroup.remove(child);
            if (child.geometry) child.geometry.dispose();
            // Reuse materials, don't dispose them
        }

        // Clear specific lights (except ambient/heli if they stay? No, better allow scene specific lighting)
        const lightsToRemove = this.scene.children.filter(obj => obj.isLight);
        lightsToRemove.forEach(l => this.scene.remove(l));
    }

    buildGarage() {
        this.addLightingGarage();

        // Floor (20x20m Garage)
        const floorGeo = new THREE.PlaneGeometry(20, 30);
        const floor = new THREE.Mesh(floorGeo, this.materials.concrete);
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        this.worldGroup.add(floor);

        // Walls
        const wallHeight = 4;
        const wallGeoH = new THREE.BoxGeometry(20, wallHeight, 0.5); // Width walls
        const wallGeoV = new THREE.BoxGeometry(0.5, wallHeight, 30); // Depth walls

        // Back Wall
        const back = new THREE.Mesh(wallGeoH, this.materials.paint);
        back.position.set(0, wallHeight / 2, -15);
        back.receiveShadow = true;
        this.worldGroup.add(back);

        // Side Walls
        const left = new THREE.Mesh(wallGeoV, this.materials.paint);
        left.position.set(-10, wallHeight / 2, 0);
        left.receiveShadow = true;
        this.worldGroup.add(left);

        const right = new THREE.Mesh(wallGeoV, this.materials.paint);
        right.position.set(10, wallHeight / 2, 0);
        right.receiveShadow = true;
        this.worldGroup.add(right);

        // Ceiling Beams
        for (let z = -12; z <= 12; z += 6) {
            const beam = new THREE.Mesh(new THREE.BoxGeometry(20, 0.4, 0.4), this.materials.metal);
            beam.position.set(0, wallHeight - 0.2, z);
            this.worldGroup.add(beam);
        }

        this.addCar();
        this.addShelves();
        this.addWorkbench();
    }

    buildForest() {
        this.addLightingOutdoor();

        const geometries = [];

        // 1. Ground
        const groundGeo = new THREE.PlaneGeometry(100, 100, 32, 32);
        groundGeo.rotateX(-Math.PI / 2);

        const pos = groundGeo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const z = pos.getZ(i);
            pos.setZ(i, z + Math.random() * 0.5);
        }
        groundGeo.computeVertexNormals();
        // Logic Issue: mergeGeometries merges into one geometry. If we want different materials, 
        // we can't just merge everything into one mesh unless we use groups or vertex colors.

        // FIX: Let's create separate merged meshes for each material type to keep it simple but performant.
        // Group 1: Ground/Terrain (Grass)
        // Group 2: Trunks (Bark)
        // Group 3: Leaves (Leaf)
        // Group 4: Rocks (Concrete)

        const grassGeos = [groundGeo];
        const barkGeos = [];
        const leafGeos = [];
        const rockGeos = [];

        // 2. Trees
        const cylinderProto = new THREE.CylinderGeometry(0.3, 0.4, 1, 6);
        const coneProto = new THREE.ConeGeometry(1, 1, 8);

        for (let i = 0; i < 80; i++) { // Increased count for stress test
            const x = (Math.random() - 0.5) * 80;
            const z = (Math.random() - 0.5) * 80;
            if (Math.abs(x) < 5 && Math.abs(z) < 5) continue;

            const h = 2 + Math.random() * 4;

            // Trunk
            const trunk = cylinderProto.clone();
            trunk.scale(1, h, 1);
            trunk.translate(0, h / 2, 0); // Center pivot
            trunk.translate(x, 0, z);   // World pos
            barkGeos.push(trunk);

            // Canopy
            const canopy = coneProto.clone();
            const ch = 4 + Math.random() * 2;
            const cw = 2 + Math.random();
            canopy.scale(cw, ch, cw);
            canopy.translate(0, ch / 2, 0);
            canopy.translate(x, h - 0.5, z);
            leafGeos.push(canopy);
        }

        // 3. Rocks
        const rockProto = new THREE.DodecahedronGeometry(1, 0);
        for (let i = 0; i < 30; i++) {
            const x = (Math.random() - 0.5) * 80;
            const z = (Math.random() - 0.5) * 80;
            const s = 1 + Math.random();

            const rock = rockProto.clone();
            rock.scale(s, s, s);
            rock.rotateX(Math.random());
            rock.rotateY(Math.random());
            rock.translate(x, s / 2, z);
            rockGeos.push(rock);
        }

        // Merge & Add
        this.createMergedMesh(grassGeos, this.materials.grass);
        this.createMergedMesh(barkGeos, this.materials.bark);
        this.createMergedMesh(leafGeos, this.materials.leaf);
        this.createMergedMesh(rockGeos, this.materials.concrete);
    }

    createMergedMesh(geos, material) {
        if (geos.length === 0) return;

        const mergedGeo = BufferGeometryUtils.mergeGeometries(geos, false);
        // Important: computeBoundsTree for BVH
        mergedGeo.computeBoundsTree();

        const mesh = new THREE.Mesh(mergedGeo, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.worldGroup.add(mesh);
    }

    buildCity() {
        this.addLightingOutdoor();

        // Street (20x100)
        const street = new THREE.Mesh(new THREE.PlaneGeometry(20, 100), this.materials.asphalt);
        street.rotation.x = -Math.PI / 2;
        street.receiveShadow = true;
        this.worldGroup.add(street);

        // Sidewalks
        const sidewalkGeo = new THREE.PlaneGeometry(4, 100);
        const swLeft = new THREE.Mesh(sidewalkGeo, this.materials.concrete);
        swLeft.rotation.x = -Math.PI / 2;
        swLeft.position.set(-12, 0.1, 0);
        this.worldGroup.add(swLeft);

        const swRight = new THREE.Mesh(sidewalkGeo, this.materials.concrete);
        swRight.rotation.x = -Math.PI / 2;
        swRight.position.set(12, 0.1, 0);
        this.worldGroup.add(swRight);

        // Buildings
        for (let z = -40; z <= 40; z += 15) {
            // Left Side
            const h1 = 10 + Math.random() * 30;
            const w1 = 8 + Math.random() * 4;
            const b1 = new THREE.Mesh(new THREE.BoxGeometry(w1, h1, 10), this.materials.brick);
            b1.position.set(-20, h1 / 2, z);
            b1.castShadow = true;
            this.worldGroup.add(b1);

            // Right Side
            const h2 = 10 + Math.random() * 30;
            const w2 = 8 + Math.random() * 4;
            const mat2 = Math.random() > 0.5 ? this.materials.concrete : this.materials.brick;
            const b2 = new THREE.Mesh(new THREE.BoxGeometry(w2, h2, 10), mat2);
            b2.position.set(20, h2 / 2, z);
            b2.castShadow = true;
            this.worldGroup.add(b2);
        }
    }

    buildModelViewer() {
        // Studio Lighting
        this.scene.background = new THREE.Color(0x222222);

        const ambient = new THREE.AmbientLight(0xffffff, 0.5);
        this.scene.add(ambient);

        const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1.0); // Strong fill light
        this.scene.add(hemi);

        const dirLight = new THREE.DirectionalLight(0xffffff, 2.0); // Brighter sun
        dirLight.position.set(5, 10, 5);
        dirLight.castShadow = true;
        this.scene.add(dirLight);

        // Floor Grid
        const grid = new THREE.GridHelper(50, 50, 0x555555, 0x333333);
        this.scene.add(grid);

        const floor = new THREE.Mesh(new THREE.PlaneGeometry(50, 50), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5 }));
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        this.worldGroup.add(floor);

        // Load FBX with Cache Busting
        import('three/addons/loaders/FBXLoader.js').then((module) => {
            const loader = new module.FBXLoader();
            const url = './assets/source/LPRX7.fbx?t=' + Date.now(); // Prevent caching

            loader.load(url, (object) => {
                const model = object; // FBXLoader returns the Group directly

                // Reset Transforms just in case
                model.position.set(0, 0, 0);
                model.rotation.set(0, 0, 0);
                model.scale.set(1, 1, 1);

                // Add to world FIRST to ensure it exists
                this.worldGroup.add(model);

                // Traverse to enable shadows, BVH, DISABLE CULLING, and FIX MATERIALS
                model.traverse((child) => {
                    if (child.isMesh) {
                        child.castShadow = true;
                        child.receiveShadow = true;
                        child.frustumCulled = false;

                        // Fix Black Materials (No EnvMap issue)
                        if (child.material) {
                            // FBX materials can be Phong or Standard. Ensure they are visible.
                            child.material.side = THREE.DoubleSide; // Often helps with bad normals

                            // If material is Standard, handle metalness
                            if (child.material.isMeshStandardMaterial) {
                                child.material.envMapIntensity = 1;
                                if (child.material.metalness > 0.5) {
                                    child.material.metalness = 0.2;
                                    child.material.roughness = 0.5;
                                }
                            }
                        }

                        // Compute BVH
                        if (child.geometry) {
                            child.geometry.computeBoundsTree();
                        }
                    }
                });

                // 1. Reset Transforms
                model.position.set(0, 0, 0);
                model.scale.set(1, 1, 1);

                // 2. Initial Box Measure to Determine Scale
                const boxInitial = new THREE.Box3().setFromObject(model);
                const sizeInitial = boxInitial.getSize(new THREE.Vector3());

                // 3. Calculate Scale (Target 4m)
                const maxDim = Math.max(sizeInitial.x, sizeInitial.y, sizeInitial.z);
                let scale = 1;
                if (maxDim > 0.001) scale = 4.0 / maxDim;

                model.scale.set(scale, scale, scale);
                model.updateMatrixWorld(true); // Apply scale

                // 4. Re-Measure Box (Scaled)
                const boxFinal = new THREE.Box3().setFromObject(model);
                const centerFinal = boxFinal.getCenter(new THREE.Vector3());
                const minFinal = boxFinal.min;

                // 5. Align Bottom to Floor (Y=0) and Center X/Z
                const offsetX = -centerFinal.x;
                const offsetZ = -centerFinal.z;
                const offsetY = -minFinal.y; // Move bottom to 0

                model.position.set(offsetX, offsetY, offsetZ);

                console.log("Model Scaled & Aligned.", {
                    scale: scale,
                    bottomY: minFinal.y,
                    newPos: model.position
                });

            }, undefined, (error) => {
                console.error('Error loading GLB:', error);
            });
        });
    }

    addCar() {
        const carGroup = new THREE.Group();
        carGroup.position.set(0, 0, 0);

        // Chassis Main
        const bodyGeo = new THREE.BoxGeometry(1.8, 0.7, 4.5);
        const body = new THREE.Mesh(bodyGeo, this.materials.carPaint);
        body.position.y = 0.7;
        body.castShadow = true;
        body.receiveShadow = true;
        carGroup.add(body);

        // Cabin
        const cabinGeo = new THREE.BoxGeometry(1.6, 0.6, 2.5);
        const cabin = new THREE.Mesh(cabinGeo, new THREE.MeshStandardMaterial({ color: 0x111111 }));
        cabin.position.set(0, 1.35, -0.2);
        cabin.castShadow = true;
        carGroup.add(cabin);

        // Wheels
        const wheelGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.3, 16);
        wheelGeo.rotateZ(Math.PI / 2);

        const positions = [
            { x: -0.9, z: 1.5 }, { x: 0.9, z: 1.5 },
            { x: -0.9, z: -1.5 }, { x: 0.9, z: -1.5 }
        ];

        positions.forEach(pos => {
            const wheel = new THREE.Mesh(wheelGeo, this.materials.tire);
            wheel.position.set(pos.x, 0.4, pos.z);
            wheel.castShadow = true;
            carGroup.add(wheel);
        });

        this.worldGroup.add(carGroup);
    }

    addShelves() {
        // Shelf Unit Left
        const shelfGroup = new THREE.Group();
        shelfGroup.position.set(-9, 0, -5);

        // Uprights
        const postGeo = new THREE.BoxGeometry(0.1, 2.5, 0.1);
        const posts = [
            { x: 0, z: 0 }, { x: 0.8, z: 0 },
            { x: 0, z: 4 }, { x: 0.8, z: 4 }
        ];

        posts.forEach(pos => {
            const post = new THREE.Mesh(postGeo, this.materials.metal);
            post.position.set(pos.x, 1.25, pos.z);
            shelfGroup.add(post);
        });

        // Shelves levels
        for (let y = 0.5; y <= 2.5; y += 0.6) {
            const plank = new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, 4.2), this.materials.wood);
            plank.position.set(0.4, y, 2);
            shelfGroup.add(plank);

            // Random Props
            for (let i = 0; i < 5; i++) {
                const boxSize = 0.3 + Math.random() * 0.2;
                const prop = new THREE.Mesh(
                    new THREE.BoxGeometry(boxSize, boxSize, boxSize),
                    new THREE.MeshStandardMaterial({ color: Math.random() * 0xffffff })
                );
                prop.position.set(
                    0.2 + Math.random() * 0.4,
                    y + boxSize / 2,
                    Math.random() * 3.8
                );
                prop.castShadow = true;
                shelfGroup.add(prop);
            }
        }

        this.worldGroup.add(shelfGroup);
    }

    addWorkbench() {
        const tableGroup = new THREE.Group();
        tableGroup.position.set(8, 0, 5);
        tableGroup.rotation.y = -Math.PI / 2;

        // Top
        const top = new THREE.Mesh(new THREE.BoxGeometry(4, 0.1, 1.5), this.materials.wood);
        top.position.y = 0.9;
        top.castShadow = true;
        tableGroup.add(top);

        // Legs
        const legGeo = new THREE.BoxGeometry(0.1, 0.9, 0.1);
        const legs = [
            { x: -1.8, z: -0.6 }, { x: 1.8, z: -0.6 },
            { x: -1.8, z: 0.6 }, { x: 1.8, z: 0.6 }
        ];

        legs.forEach(pos => {
            const leg = new THREE.Mesh(legGeo, this.materials.metal);
            leg.position.set(pos.x, 0.45, pos.z);
            tableGroup.add(leg);
        });

        // Tools/Props
        const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.4, 0.1), new THREE.MeshStandardMaterial({ color: 0x111111 }));
        monitor.position.set(0, 1.15, -0.4);
        tableGroup.add(monitor);

        this.worldGroup.add(tableGroup);
    }

    addLightingGarage() {
        // General Fill
        const ambient = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambient);

        const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6);
        this.scene.add(hemi);

        // Fluorescent lights on ceiling (Brighter)
        const light1 = new THREE.PointLight(0xffffee, 2, 25);
        light1.position.set(0, 3.8, -5);
        light1.castShadow = true;
        light1.shadow.bias = -0.0001;
        this.scene.add(light1);

        const light2 = new THREE.PointLight(0xffffee, 2, 25);
        light2.position.set(0, 3.8, 5);
        light2.castShadow = true;
        light2.shadow.bias = -0.0001;
        this.scene.add(light2);

        // Workbench Light
        const spot = new THREE.SpotLight(0xffaa00, 5, 10, Math.PI / 4, 0.5, 1);
        spot.position.set(8, 3.5, 5);
        spot.target.position.set(8, 0, 5);
        spot.castShadow = true;
        this.scene.add(spot);
        this.scene.add(spot.target);
    }

    addLightingOutdoor() {
        const ambient = new THREE.AmbientLight(0x4040a0, 0.3); // Night/Dusk
        this.scene.add(ambient);

        // Moon/Sun
        const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
        dirLight.position.set(-20, 50, 20);
        dirLight.castShadow = true;

        dirLight.shadow.mapSize.width = 2048;
        dirLight.shadow.mapSize.height = 2048;
        dirLight.shadow.camera.near = 0.5;
        dirLight.shadow.camera.far = 100;
        dirLight.shadow.camera.left = -50;
        dirLight.shadow.camera.right = 50;
        dirLight.shadow.camera.top = 50;
        dirLight.shadow.camera.bottom = -50;

        this.scene.add(dirLight);
    }

    addLightingRoom() {
        const ambient = new THREE.AmbientLight(0xffaaaa, 0.4); // Warm
        this.scene.add(ambient);

        const bulb = new THREE.PointLight(0xffaa00, 1.5, 10);
        bulb.position.set(0, 2.8, 0);
        bulb.castShadow = true;
        this.scene.add(bulb);
    }
}
