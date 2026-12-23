# Neighbours, remade in Blender

A design prototype, not used by the game yet. Only Nora exists so far.

`pip install bpy scikit-image scipy`, then, in this folder:

- `python body.py` builds Nora's body from `shape.py` (`nora.npz`)
- `python render.py 880 1100 72 out.png 280000 front` renders her portrait
- `python export.py` and `python render.py 9 9 1 x.png 1000 front --export` write `nora.json` (fur) and `parts.json` (eyes, scarf, daisy) for the game
- `node preview.cjs`, with the game served on port 8000, draws her with the game's own renderer through `fur.js`

Still missing: cast shadow, walking, carrying a bouquet, and a speed check on a real phone.
