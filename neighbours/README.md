# Neighbours, remade in Blender

A design prototype, not used by the game yet. Only Nora exists so far.

`pip install bpy scikit-image scipy`, then, in this folder:

- `python body.py` builds Nora's body from `shape.py` (`long.npz`)
- `python render.py 880 1100 72 out.png 280000 front` renders her portrait
- `python export.py` and `python render.py 9 9 1 x.png 1000 front --export` write `long.json` (fur) and `long-parts.json` (face, scarf, daisy) for the game
- `node preview.cjs`, with the game served on port 8000, draws her with the game's own renderer through `fur.js`

`VAR` picks a variation: `long` (the current one, long ears), `short`, `now` (first version), `baby`, `lop` or `dress`. For example `VAR=short python body.py`.

Still missing: walking, carrying a bouquet, and a speed check on a real phone.
