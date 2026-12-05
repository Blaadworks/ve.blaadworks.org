import garments from './garments.json';

export const slots = ['footwear', 'top', 'bottoms', 'outerwear', 'headwear'] as const;
export type Slot = typeof slots[number];
export const editableSlots: readonly Slot[] = ['headwear', 'outerwear', 'top', 'bottoms', 'footwear'];
export type Outfit = Record<Slot, number>;
export type TextureLayer = string | { path: string; tint: number };

export interface Garment {
    name: Record<'en' | 'ru', string>;
    layers: TextureLayer[];
}

const catalog: Record<Slot, Garment[]> = garments;
export const clothing = Object.fromEntries(slots.map(slot => [slot, catalog[slot].slice(0, 8)])) as Record<Slot, Garment[]>;
export const slotNames = {
    en: {headwear: 'Headwear', outerwear: 'Outerwear', bottoms: 'Bottoms', top: 'Top', footwear: 'Footwear'},
    ru: {headwear: 'Головной убор', outerwear: 'Верхняя одежда', bottoms: 'Низ', top: 'Верх', footwear: 'Обувь'},
};

const skinTone = 0xf7cdb2;
export const bodyLayers: TextureLayer[] = [
    {path: 'entity/player/female/base', tint: skinTone},
    'entity/player/female/base_overlay',
    {path: 'player_body/eye/big_skin-female', tint: skinTone},
    {path: 'player_body/eye/big-female', tint: 0x518e83},
    'player_body/eye/big_overlay-female',
];
export const hair = {path: 'player_body/hair/twin_braids', tint: 0x854832};
