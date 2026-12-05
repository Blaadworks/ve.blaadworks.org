import {MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {mountLitItem} from '../itemViewer';

export async function mountKey(stage: HTMLElement) {
    const {scene: key} = await new GLTFLoader().loadAsync('/art/combat-room-key.glb');
    key.traverse(part => {
        if(!(part instanceof Mesh) || !(part.material instanceof MeshBasicMaterial)) return;
        const {map, color, alphaTest, side} = part.material;
        if(part.material.name === 'Green outline') {
            part.material = new MeshBasicMaterial({color, side, toneMapped: false});
            return;
        }
        part.material = new MeshStandardMaterial({map, color, alphaTest, side, flatShading: true, roughness: 0.75});
    });
    key.rotation.set(MathUtils.degToRad(50), MathUtils.degToRad(70), MathUtils.degToRad(-40));
    mountLitItem(stage, key, 8);
}
