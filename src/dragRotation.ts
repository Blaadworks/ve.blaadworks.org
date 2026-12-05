import {Vector2} from 'three';

export function bindDragRotation(
    surface: HTMLElement,
    rotate: (dx: number, dy: number) => void,
    onInteraction: (active: boolean) => void,
    horizontalOnly = false,
) {
    let x = 0;
    let y = 0;
    let lastMove = 0;
    let lastFrame = 0;
    let frame = 0;
    let coasting = false;
    let pointer: number | undefined;
    const pending = new Vector2();
    const velocity = new Vector2();
    const sample = new Vector2();
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const inertiaDecayMs = 620;

    function scheduleFrame() {
        if(!frame) frame = requestAnimationFrame(update);
    }

    function update(now: number) {
        frame = 0;
        if(reducedMotion.matches) coasting = false;
        if(coasting) {
            const speed = velocity.length();
            const frictionSpeed = Math.max(1, surface.clientHeight) * 0.00012;
            const timeToStop = inertiaDecayMs * Math.log1p(speed / frictionSpeed);
            const elapsed = Math.min(Math.max(0, now - lastFrame), timeToStop);
            const decay = Math.exp(-elapsed / inertiaDecayMs);
            const distance = (speed + frictionSpeed) * inertiaDecayMs * (1 - decay) - frictionSpeed * elapsed;
            pending.addScaledVector(velocity, distance / speed);
            const nextSpeed = (speed + frictionSpeed) * decay - frictionSpeed;
            velocity.multiplyScalar(Math.max(0, nextSpeed) / speed);
            lastFrame = now;
            coasting = elapsed < timeToStop && nextSpeed > 0;
        }
        rotate(pending.x, pending.y);
        pending.set(0, 0);
        if(coasting) scheduleFrame();
        else if(pointer === undefined) onInteraction(false);
    }

    surface.addEventListener('pointerdown', event => {
        if(pointer !== undefined || !event.isPrimary || event.button !== 0) return;
        pointer = event.pointerId;
        onInteraction(true);
        coasting = false;
        velocity.set(0, 0);
        lastMove = event.timeStamp;
        surface.setPointerCapture(event.pointerId);
        x = event.clientX;
        y = event.clientY;
    });

    function trackMotion(event: PointerEvent) {
        const dx = event.clientX - x;
        const dy = horizontalOnly ? 0 : event.clientY - y;
        const elapsed = Math.max(1, event.timeStamp - lastMove);
        sample.set(dx / elapsed, dy / elapsed);
        velocity.lerp(sample, 1 - Math.exp(-elapsed / 30));
        pending.x += dx;
        pending.y += dy;
        scheduleFrame();
        lastMove = event.timeStamp;
        x = event.clientX;
        y = event.clientY;
    }

    surface.addEventListener('pointermove', event => {
        if(event.pointerId !== pointer) return;
        trackMotion(event);
    });
    surface.addEventListener('pointerup', event => {
        if(event.pointerId !== pointer) return;
        if(event.clientX !== x || event.clientY !== y) trackMotion(event);
        if(reducedMotion.matches) return;
        const pause = Math.max(0, event.timeStamp - lastMove - 16);
        velocity.multiplyScalar(Math.exp(-pause / 30)).clampLength(0, surface.clientHeight * 0.006);
        lastFrame = performance.now();
        coasting = velocity.length() > 0.001;
        if(coasting) scheduleFrame();
    });
    surface.addEventListener('lostpointercapture', event => {
        if(event.pointerId !== pointer) return;
        pointer = undefined;
        if(!frame) onInteraction(false);
    });
    surface.addEventListener('keydown', event => {
        if(horizontalOnly && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) return;
        const step = surface.clientHeight / 36;
        switch(event.key) {
            case 'ArrowLeft':
                pending.x -= step;
                break;
            case 'ArrowRight':
                pending.x += step;
                break;
            case 'ArrowUp':
                pending.y -= step;
                break;
            case 'ArrowDown':
                pending.y += step;
                break;
            default:
                return;
        }
        coasting = false;
        onInteraction(true);
        scheduleFrame();
        event.preventDefault();
    });
}
