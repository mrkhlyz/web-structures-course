import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function loadModel(containerId, modelUrl) {
    const container = document.getElementById(containerId);
    if (!container) return;

    // 1. Сцена
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf5f5f5);

    // 2. Камера
    const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 100);

    // 3. Рендерер с настройками цвета
    const renderer = new THREE.WebGLRenderer({ 
        antialias: true, 
        alpha: true,
        preserveDrawingBuffer: true
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;

    // Очищаем контейнер и добавляем канвас
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 4. Лоадер
    const loaderDiv = document.createElement('div');
    loaderDiv.className = 'loader-overlay';
    loaderDiv.innerHTML = `
        <div style="color:#666; font-size: 0.9rem;">Loading...</div>
        <div class="progress-bar">
            <div class="progress-fill"></div>
        </div>
    `;
    container.appendChild(loaderDiv);
    const progressFill = loaderDiv.querySelector('.progress-fill');

    // 5. Контроллеры
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 0.5;
    controls.maxDistance = 20;

    // 6. Окружение (свет)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment()).texture;

    // 7. Загрузка модели
    const loader = new GLTFLoader();
    loader.load(
        modelUrl,
        // ON LOAD (успех)
        (gltf) => {
            const model = gltf.scene;
            fitCameraToObject(camera, model, controls, 1.5);
            scene.add(model);

            // Скрываем лоадер
            loaderDiv.style.opacity = '0';
            setTimeout(() => {
                loaderDiv.remove();
            }, 300);
        },
        // ON PROGRESS (прогресс)
        (xhr) => {
            if (xhr.total > 0) {
                const percent = (xhr.loaded / xhr.total) * 100;
                progressFill.style.width = percent + '%';
            }
        },
        // ON ERROR (ошибка)
        (error) => {
            console.error('Ошибка загрузки:', error);
            loaderDiv.innerHTML = `<div class="error-msg">❌ Ошибка загрузки<br><small>Проверьте файл</small></div>`;
        }
    );

    // 8. Анимация
    function animate() {
        requestAnimationFrame(animate);
        controls.update(); // ← КРИТИЧЕСКИ ВАЖНО для интерактивности!
        renderer.render(scene, camera);
    }
    animate();

    // 9. Обработка изменения размера окна
    window.addEventListener('resize', () => {
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
    });
}

// Вспомогательная функция центровки (ВНЕ функции loadModel!)
function fitCameraToObject(camera, object, controls, offset = 1.5) {
    const boundingBox = new THREE.Box3().setFromObject(object);
    const center = boundingBox.getCenter(new THREE.Vector3());
    const size = boundingBox.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);

    // Центрируем модель в мире
    object.position.x = -center.x;
    object.position.y = -center.y;
    object.position.z = -center.z;

    // Рассчитываем позицию камеры
    const fov = camera.fov * (Math.PI / 180);
    let cameraZ = Math.abs(maxDim / 2 / Math.tan(fov / 2)) * offset;
    camera.position.set(0, maxDim * 0.5, cameraZ);
    camera.lookAt(0, 0, 0);

    // Обновляем цель контроллера для вращения вокруг центра модели
    if (controls) {
        controls.target.set(0, 0, 0);
        controls.update();
    }

    camera.updateProjectionMatrix();
}