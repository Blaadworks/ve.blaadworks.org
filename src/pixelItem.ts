import {BoxGeometry, Color, InstancedMesh, Matrix4, MeshLambertMaterial,} from 'three';

export async function createPixelItem(image: HTMLImageElement, size?: number) {
    await image.decode();
    const sprite = document.createElement('canvas');
    const width = sprite.width = size ?? image.naturalWidth;
    const height = sprite.height = size ?? image.naturalHeight;
    const context = sprite.getContext('2d')!;
    context.drawImage(image, 0, 0, width, height);
    const pixels = context.getImageData(0, 0, width, height).data;
    const item = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshLambertMaterial(), width * height);
    const matrix = new Matrix4();
    const color = new Color();
    let count = 0;
    for(let y = 0; y < height; y++) {
        for(let x = 0; x < width; x++) {
            const i = (y * width + x) * 4;
            if(!pixels[i + 3]) continue;
            item.setMatrixAt(count, matrix.makeTranslation(x - (width - 1) / 2, (height - 1) / 2 - y, 0));
            item.setColorAt(count, color.setHex((pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2]));
            count++;
        }
    }
    item.count = count;
    return item;
}
