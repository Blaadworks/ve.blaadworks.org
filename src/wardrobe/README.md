# Wardrobe textures

Add a transparent 64×64 Minecraft skin layer to `src/assets/wardrobe/`. Use the slim UV layout for the arms. Add a
garment to its slot in `src/data/garments.json`. Texture paths are relative to `src/assets/wardrobe/`, without `.png`:

```json
{
    "name": {
        "en": "Linen shirt",
        "ru": "Льняная рубашка"
    },
    "layers": [
        "clothing/top/linen_shirt"
    ]
}
```

Each slot shows the first eight variants and a removal button. Use a layer object with `path` and a numeric RGB `tint`
for a dyed texture.

Layers are applied in the order defined by `slots`. Eyes go over the body; hair goes immediately before headwear. Each
incoming inner pixel masks the corresponding outer pixel underneath it. The viewer uses a single composed atlas for both
skin meshes.
