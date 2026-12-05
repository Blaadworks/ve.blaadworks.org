import {bodyLayers, clothing, type Garment, hair, type Outfit, slots, type TextureLayer} from '../data/wardrobe';

const bundled = import.meta.glob<string>('../assets/wardrobe/**/*.png', {
    eager: true,
    query: '?inline',
    import: 'default'
});

const regions = [
    [0, 0, 32, 16, 32, 0],
    [16, 16, 24, 16, 16, 32],
    [40, 16, 16, 16, 40, 32],
    [0, 16, 16, 16, 0, 32],
    [16, 48, 16, 16, 0, 48],
    [32, 48, 16, 16, 48, 48],
];

async function loadLayer(layer: TextureLayer) {
    const path = typeof layer === 'string' ? layer : layer.path;
    const src = bundled[`../assets/wardrobe/${path}.png`];
    if(!src) throw new Error(`Missing wardrobe texture: ${path}`);
    const image = new Image();
    image.src = src;
    await image.decode();
    if(typeof layer === 'string') return image;

    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const red = (layer.tint >> 16) & 255;
    const green = (layer.tint >> 8) & 255;
    const blue = layer.tint & 255;
    for(let i = 0; i < pixels.data.length; i += 4) {
        pixels.data[i] *= red / 255;
        pixels.data[i + 1] *= green / 255;
        pixels.data[i + 2] *= blue / 255;
    }
    ctx.putImageData(pixels, 0, 0);
    return canvas;
}

export async function prepareSkin() {
    const layers = new Set<TextureLayer>([...bodyLayers, hair]);
    for(const garment of Object.values(clothing).flat()) {
        for(const layer of garment.layers) layers.add(layer);
    }
    const textures = new Map(await Promise.all(Array.from(layers, async layer => [layer, await loadLayer(layer)] as const)));
    const skin = document.createElement('canvas');
    skin.width = skin.height = 64;
    const ctx = skin.getContext('2d')!;

    function overlay(layer: TextureLayer) {
        const texture = textures.get(layer)!;
        ctx.globalCompositeOperation = 'destination-out';
        for(const [x, y, w, h, outerX, outerY] of regions) {
            ctx.drawImage(texture, x, y, w, h, outerX, outerY, w, h);
        }
        ctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(texture, 0, 0);
    }

    function compose(outfit: Outfit) {
        ctx.clearRect(0, 0, 64, 64);
        ctx.drawImage(textures.get(bodyLayers[0])!, 0, 0);
        bodyLayers.slice(1).forEach(overlay);
        for(const slot of slots) {
            if(slot === 'headwear') overlay(hair);
            clothing[slot][outfit[slot]]?.layers.forEach(overlay);
        }
        return skin;
    }

    function thumbnail(item: Garment) {
        const icon = document.createElement('canvas');
        icon.width = 16;
        icon.height = 32;
        const draw = icon.getContext('2d')!;
        ctx.clearRect(0, 0, 64, 64);
        item.layers.forEach(overlay);
        const faces = [
            [8, 8, 8, 8, 40, 8, 4, 0], [20, 20, 8, 12, 20, 36, 4, 8],
            [44, 20, 3, 12, 44, 36, 1, 8], [36, 52, 3, 12, 52, 52, 12, 8],
            [4, 20, 4, 12, 4, 36, 4, 20], [20, 52, 4, 12, 4, 52, 8, 20],
        ];
        for(const [x, y, w, h, ox, oy, dx, dy] of faces) {
            draw.drawImage(skin, x, y, w, h, dx, dy, w, h);
            draw.drawImage(skin, ox, oy, w, h, dx, dy, w, h);
        }
        if(!draw.getImageData(0, 0, 16, 32).data.some((value, i) => i % 4 === 3 && value > 0)) {
            draw.drawImage(skin, 24, 8, 8, 8, 4, 0, 8, 8);
            draw.drawImage(skin, 56, 8, 8, 8, 4, 0, 8, 8);
        }
        const pixels = draw.getImageData(0, 0, 16, 32).data;
        let left = 16, top = 32, right = 0, bottom = 0;
        for(let y = 0; y < 32; y++) {
            for(let x = 0; x < 16; x++) {
                if(!pixels[(y * 16 + x) * 4 + 3]) continue;
                left = Math.min(left, x);
                right = Math.max(right, x + 1);
                top = Math.min(top, y);
                bottom = Math.max(bottom, y + 1);
            }
        }
        if(right > left) {
            const crop = draw.getImageData(left, top, right - left, bottom - top);
            icon.width = crop.width;
            icon.height = crop.height;
            draw.putImageData(crop, 0, 0);
        }
        return icon.toDataURL();
    }

    return {compose, thumbnail};
}
