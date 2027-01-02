# Digital gallery

This is a static first-person viewer for Lorenzo's Blender museum. It does not need a server beyond GitHub Pages or a frontend build step.

- `museum.glb`: exported from the resource-packed Blender project, with the original JPEG textures and punctual lights.
- `gallery.js`: first-person player, collision detection, loading and touch controls.
- `gallery.css`: gallery-only viewer styles.
- `home-button.css`: scoped homepage button styles.
- `vendor/engine.js`: self-contained Three.js r180 bundle with GLTFLoader, Octree and Capsule, distributed under the MIT license in `vendor/LICENSE-three.txt`.

To update the gallery model, export the updated resource-packed Blender scene as glTF Binary (.glb), with +Y up, cameras excluded and punctual lights included. Keep the orange marker named `Cone` and the main floor named `Cube` (the additional floor is `Cube.012`). The viewer takes the camera's starting position from the center and highest point of the marker, removes the marker from the runtime scene, and builds collision geometry from the remaining meshes. The original Blender file is not deployed.

The light intensities are calibrated in the viewer for real-time rendering, and an inexpensive hemisphere light provides fill light. Real-time shadows are intentionally disabled for mobile performance.

Test using a static server (not a file:// URL), for example `python3 -m http.server 8000` from the website root.

To rebuild the engine bundle, install `three@0.180.0` and `esbuild@0.25.12` in a temporary build directory and bundle an entry module with the following exports using `esbuild entry.js --bundle --minify --format=esm --legal-comments=inline --outfile=engine.js`:

```js
export { ACESFilmicToneMapping, SRGBColorSpace, Box3, Vector3, Scene, Color, PerspectiveCamera, WebGLRenderer, HemisphereLight, MathUtils, Euler } from 'three';
export { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export { Octree } from 'three/addons/math/Octree.js';
export { Capsule } from 'three/addons/math/Capsule.js';
```
Only replace the bundled engine and matching license after checking movement and rendering.
