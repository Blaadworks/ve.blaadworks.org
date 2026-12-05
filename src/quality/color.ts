const colors = ['#c6c6c6', '#8edb48', '#27d8ff', '#ff87ff', '#fdbb2b'];

export function qualityColor(value: number) {
    const position = Math.max(0, Math.min(4, (value - 0.1) * 5));
    const index = Math.min(3, Math.floor(position));
    const fraction = position - index;
    const blend = fraction * fraction * (3 - 2 * fraction);
    return `color-mix(in oklab, ${colors[index]}, ${colors[index + 1]} ${blend * 100}%)`;
}

export function borderColor(quality: number, position: number) {
    return qualityColor(quality + 0.05 * Math.cos(position * 2 * Math.PI));
}
