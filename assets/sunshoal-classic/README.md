# Bottle Sea · Sunshoal Terrarium

Open **Sunshoal-Terrarium.html** in a WebGL 2 browser to play offline. The scene starts on a wooden windowsill with a corked bottle on two walnut supports. The distant rowboat, fishing gear and banks are the same animated objects you reach when you zoom through the glass. Choose **Enter lagoon** to rise above the boat and explore Sunshoal. Choose **Back to bottle** for the reverse reveal. You can stop anywhere between those views by moving the slider.

Three.js draws the glass, wooden cradle, morning light, water, fishing boat, 11 koi, reef shark, lily pads and blossoms. All meshes and textures are generated locally. The renderer requires WebGL 2 and the EXT_color_buffer_float extension.

## Run from source

Use Node.js 20.19+ on the 20.x line or 22.12+ and npm. In the folder containing `package.json`, run

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. To type-check and create the standalone build, run

```sh
npm run build
```

Open **dist/index.html** directly or serve it from any static host. The root `index.html` is Vite's development entry point. The build bundles JavaScript and CSS into a single file and needs no asset folder, server or CDN.

## Explore

| Action | Input |
| --- | --- |
| Orbit the bottle | Drag sideways to circle the stationary bottle and vertically to change camera height |
| Tilt or orbit inside | Drag up to lower the camera, down to raise it, or sideways to circle the boat |
| Switch between low and high views | Waterline and Overhead buttons, or V. On a small screen use the sun or arrow icon |
| Zoom | Wheel, pinch, slider or plus and minus buttons |
| Enter or leave the lagoon | Enter or the bottom button |
| Fly to a point on the water | Double-click or double-tap inside the lagoon |
| Move freely inside | Use W, A, S and D, right-drag or drag with two fingers. The camera stays within the shoreline |
| Pull back to the sill | Escape or Home |
| Pause and resume | Space |
| Reset camera | R |
| Hide or restore all controls | H |

Under **Lagoon controls**, **Original Sunshoal view** jumps to the original 42° overhead camera. **Reset to bottle** restores the opening composition. You can also change clarity, water colors, sparkles, wake intensity and time speed. Set the speed to zero to inspect a wave while moving the camera.

The slider spans the entire route. The first 61 percent takes you through the glass and the rest moves closer to the water. Choosing reduced motion in system settings skips the automatic flight. Outside, drag sideways to move the camera a full 360° around the bottle on the sill. The glass, supports and lagoon remain fixed in the room. Drag vertically to change your viewing height. The camera can pan once the near glass is out of view. Inside you can turn all the way around and tilt from about 5° to 85° above the surface. The lens moves closer at low angles to keep it clear of the bank. Look along the length of the lagoon to see the cork at one end and the rounded heel at the other.

## Rendering and integration

- **src/Explore.ts** maps the wheel, touch gestures and buttons to the camera position. The same horizontal drag orbits the stationary bottle outside and your chosen point inside.
- **src/glass/Bottle.ts** keeps the glass, stopper and cradles fixed in the room. It transforms the exterior camera into bottle coordinates and uses that projection to draw the miniature. The compositing shader compensates for a tighter crop used for extra detail at a distance. The transparent area above the water lets the refracted window show through. As the lens passes the glass, the renderer switches to the full-resolution lagoon. The effect is an artistic approximation of refraction.
- **src/glass/Room.ts** draws the window and sill from intersections with the camera rays. The landscape beyond the glass is generated in the same shader. **src/glass/Stand.ts** shapes two cradles to fit the rounded glass. **src/glass/Books.ts** builds the clothbound books.
- **src/main.ts** owns the animation clock, perspective cameras and render targets. The camera moves from a low angle across a cutaway of the lagoon to an overhead view. The rock formations, lilies, boat and wildlife keep their positions in the same world throughout the journey. The opaque pass hides water and captures the full scene into linear HDR color and a depth texture. The main pass draws the water and objects that can break the surface. Fully submerged meshes stay in the pre-pass group to avoid drawing them twice.
- **src/water/StylizedWater.ts** linearizes depth, rejects refraction samples in front of the surface and uses Beer–Lambert transmission. The outside of the water is a curved mesh with a separate shader that samples the submerged world. The boat pose, exposed rock footprints and float position drive the wake bands. Color values above the bloom cutoff of 2.35 are reserved for sun glints.
- **src/water/Pattern.ts** bakes a repeating 512 × 512 fBM and Voronoi field on startup. **src/water/Waves.ts** generates matching CPU and GLSL wave functions from one set of wave coefficients.
- **src/scene/Basin.ts** defines the curved footprint at the waterline. Its upper mesh and the near face share the same wave function. **src/scene/Bank.ts** follows the perimeter with sand, moss, stones and flowers. **src/glass/Inside.ts** traces the view through the far wall into the surrounding room using the same window shader as the exterior.
- **src/scene/Seabed.ts** builds the sloped floor, instanced stones, outcrops, reeds and swaying kelp. **src/scene/Sculpt.ts** contains the faceted mesh builders and deterministic noise functions.
- **src/scene/Wildlife.ts** defines three closed Catmull–Rom routes. Arc-length offsets preserve the spacing of each school. The vertex deformation is shared by the color and shadow materials.
- **src/scene/Boat.ts** samples the wave field at the bow and stern. The cord is aligned between the rod tip and the floating cork each frame. **src/scene/LilyPads.ts** places notched leaves and blossoms in noise-weighted clusters.
- **src/Lighting.ts** prepares a procedural PMREM sky probe, a hemisphere light and a directional sun with soft PCF shadows. **src/EdgeFilter.ts** smooths edges after the bloom and ACES output passes.

The scene uses Y up and mean water level at Y = 0. Add objects that stay entirely underwater to the `underwater` group. Add anything that can rise above the surface directly to `scene` so that it participates in both passes.

## Performance

The renderer targets 60 FPS. It caps the internal raster at 2.07 million pixels and reduces resolution when sustained frame rate falls below 50 FPS during sampling. The CSS viewport stays full size. Color, depth and screen-space uniforms resize together. For a fixed-resolution capture, use a viewport below the cap and disable the `tune(dt)` call in `src/main.ts`. Actual speed depends on the GPU and display.
