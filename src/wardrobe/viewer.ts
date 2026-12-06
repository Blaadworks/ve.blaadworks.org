import {IdleAnimation, PlayerObject} from 'skinview3d';
import {CanvasTexture, NearestFilter, SRGBColorSpace} from 'three';
import {getLanguage} from '../data/language';
import {mountLitItem} from '../itemViewer';
import {clothing, editableSlots, type Outfit, type Slot, slots} from '../data/wardrobe';
import {prepareSkin} from './skin';

export async function mountWardrobe(stage: HTMLElement) {
    const {compose, thumbnail} = await prepareSkin();
    const canvas = stage.querySelector('canvas')!;
    const wardrobe = stage.closest<HTMLElement>('.wardrobe')!;
    const options = wardrobe.querySelector<HTMLElement>('.model-options')!;
    const auto = options.querySelector<HTMLInputElement>('[name="shuffle"]')!;
    const choices = options.querySelectorAll<HTMLInputElement>('[type="radio"]');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const outfit = Object.fromEntries(slots.map(slot => [slot, clothing[slot].length ? 0 : -1])) as Outfit;
    for(const input of choices) {
        const item = clothing[input.name as Slot][Number(input.value)];
        if(item) input.parentElement!.querySelector('img')!.src = thumbnail(item);
    }
    let visible = false;
    let timer: number | undefined;

    const idle = new IdleAnimation();
    idle.addAnimation(({skin}, time) => {
        const breath = Math.sin(time * 1.7);
        const sway = Math.sin(time * 0.75);
        skin.head.rotation.set(0.025 + breath * 0.022, sway * 0.13, sway * 0.025);
        skin.body.scale.y = 1 + breath * 0.008;
        skin.leftArm.rotation.x = -0.09 + breath * 0.035;
        skin.rightArm.rotation.x = 0.05 - breath * 0.04;
        skin.rightLeg.rotation.set(-0.08 + sway * 0.012, 0, -0.06);
        skin.leftLeg.rotation.set(0.045, 0, 0.045);
    });
    const player = new PlayerObject();
    player.rotation.y = -Math.PI / 18;
    player.backEquipment = null;
    player.skin.modelType = 'slim';
    const texture = new CanvasTexture(compose(outfit));
    texture.colorSpace = SRGBColorSpace;
    texture.magFilter = texture.minFilter = NearestFilter;
    player.skin.map = texture;
    idle.update(player, 0);
    const halfFov = 18 * Math.PI / 180;
    const cameraDistance = 4.5 + 16.5 / Math.tan(halfFov) / 0.90;
    const render = mountLitItem(stage, player, cameraDistance * Math.tan(halfFov), {
        cameraDistance,
        halfWidth: 0,
        horizontalOnly: true,
        animate: delta => idle.update(player, delta),
    });

    function describeOutfit() {
        const lang = getLanguage();
        const worn = slots.filter(slot => outfit[slot] >= 0)
            .map(slot => clothing[slot][outfit[slot]].name[lang].toLowerCase());
        const description = lang === 'ru' ? 'Героиня с большими глазами. Надето' : 'Character with large eyes. Wearing';
        canvas.setAttribute('aria-label', `${description}: ${worn.join(', ') || (lang === 'ru' ? 'ничего' : 'nothing')}.`);
    }

    function dress() {
        texture.image = compose(outfit);
        texture.needsUpdate = true;
        for(const input of choices) input.checked = Number(input.value) === outfit[input.name as Slot];
        describeOutfit();
        render();
    }

    function shuffle() {
        for(const slot of editableSlots) {
            const count = clothing[slot].length;
            outfit[slot] = count ? Math.floor(Math.random() * count) : -1;
        }
        dress();
    }

    function playback() {
        window.clearInterval(timer);
        const active = visible && !document.hidden;
        if(active && auto.checked) timer = window.setInterval(shuffle, 1000);
    }

    auto.checked = !motion.matches;
    auto.addEventListener('change', playback);
    options.addEventListener('click', ({target}) => {
        if(!(target instanceof HTMLInputElement) || target.type !== 'radio') return;
        outfit[target.name as Slot] = Number(target.value);
        auto.checked = false;
        dress();
        playback();
    });
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        playback();
    }).observe(stage);
    document.addEventListener('visibilitychange', playback);
    document.addEventListener('site-language-change', describeOutfit);
    motion.addEventListener('change', () => {
        if(motion.matches) auto.checked = false;
        playback();
    });

    dress();
    options.hidden = false;
}
