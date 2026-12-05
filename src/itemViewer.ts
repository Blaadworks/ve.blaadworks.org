import {
    DirectionalLight,
    Group,
    HemisphereLight,
    MathUtils,
    type Object3D,
    PerspectiveCamera,
    Quaternion,
    Scene,
    Vector3,
    WebGLRenderer
} from 'three';
import {bindDragRotation} from './dragRotation';

export function mountLitItem(stage: HTMLElement, model: Object3D, frameRadius: number, {
    halfWidth = frameRadius, cameraDistance = frameRadius * 6, horizontalOnly = false, animate,
}: {
    halfWidth?: number;
    cameraDistance?: number;
    horizontalOnly?: boolean;
    animate?: (deltaSeconds: number) => void
} = {}) {
    const light = new DirectionalLight(0xffedd1, 2.4);
    light.position.set(-4, 6, 5);
    const fill = new HemisphereLight(0xe1ecff, 0x918473, 1.1);
    const canvas = stage.querySelector('canvas')!;
    const renderer = new WebGLRenderer({canvas, alpha: true, antialias: true});
    renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio, 1.5), 2));
    const scene = new Scene();
    const pivot = new Group();
    pivot.position.copy(model.position);
    model.position.set(0, 0, 0);
    pivot.add(model);
    scene.add(pivot, light, fill);
    const camera = new PerspectiveCamera();
    camera.position.z = cameraDistance;
    const rest = pivot.position.clone();
    const initialRotation = new Quaternion();
    const releasedRotation = new Quaternion();
    const posters = stage.querySelectorAll('img');
    const hint = stage.querySelector<HTMLElement>('.model-hint');
    let returnTimer = 0;
    let returnStart: number | undefined;
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    let floating = false;
    let contextLost = false;
    const swayAmplitude = MathUtils.degToRad(8);
    let previousSway = 0;
    let animationStart: number | undefined;
    let previousFrame: number | undefined;

    function floatModel(time: number) {
        animationStart ??= time;
        const seconds = (time - animationStart) / 1000;
        pivot.position.set(
            rest.x + Math.sin(seconds * 0.55) * frameRadius * 0.035,
            rest.y + Math.sin(seconds * Math.PI / 4) * frameRadius * 0.03,
            rest.z,
        );
        const sway = Math.sin(seconds * Math.PI / 5) * swayAmplitude;
        model.rotateY(sway - previousSway);
        previousSway = sway;
    }

    function drawFrame(time: number) {
        if(animate) animate((time - (previousFrame ?? time)) / 1000);
        else floatModel(time);
        previousFrame = time;
        if(returnStart !== undefined) {
            const progress = MathUtils.smoothstep(time - returnStart, 0, 1200);
            pivot.quaternion.slerpQuaternions(releasedRotation, initialRotation, progress);
            if(progress === 1) returnStart = undefined;
        }
        renderer.render(scene, camera);
    }

    function updateMotion() {
        previousFrame = undefined;
        floating = visible && !document.hidden && !reducedMotion.matches && !contextLost;
        renderer.setAnimationLoop(floating ? drawFrame : null);
        if(reducedMotion.matches) {
            pivot.position.copy(rest);
            returnStart = undefined;
            model.rotateY(-previousSway);
            previousSway = 0;
            render();
        }
    }

    function render() {
        if(!contextLost) renderer.render(scene, camera);
    }

    function resize() {
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        if(!width || !height) return;
        camera.aspect = width / height;
        const halfHeight = Math.max(frameRadius, halfWidth * height / width);
        camera.fov = MathUtils.radToDeg(2 * Math.atan(halfHeight / camera.position.z));
        camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
        render();
    }

    function showPreview(ready: boolean) {
        canvas.hidden = !ready;
        for(const poster of posters) poster.hidden = ready;
        if(hint) hint.hidden = !ready;
    }

    const axis = new Vector3();
    bindDragRotation(canvas, (dx, dy) => {
        const distance = Math.hypot(dx, dy);
        const height = canvas.clientHeight;
        if(!distance || !height) return;
        pivot.rotateOnWorldAxis(axis.set(dy, dx, 0).normalize(), distance * Math.PI * 2 / height);
        if(!floating) render();
    }, active => {
        clearTimeout(returnTimer);
        returnStart = undefined;
        if(active || reducedMotion.matches || contextLost) return;
        returnTimer = window.setTimeout(() => {
            if(reducedMotion.matches || contextLost) return;
            releasedRotation.copy(pivot.quaternion);
            returnStart = performance.now();
        }, 3000);
    }, horizontalOnly);

    showPreview(true);
    resize();
    canvas.addEventListener('webglcontextlost', () => {
        contextLost = true;
        clearTimeout(returnTimer);
        returnStart = undefined;
        showPreview(false);
        updateMotion();
    });
    canvas.addEventListener('webglcontextrestored', () => {
        contextLost = false;
        showPreview(true);
        resize();
        updateMotion();
    });
    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        updateMotion();
    }).observe(canvas);
    reducedMotion.addEventListener('change', updateMotion);
    document.addEventListener('visibilitychange', updateMotion);
    return render;
}
