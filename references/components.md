# Reuse and extend the project

The complete approved Sunshoal source and offline build are preserved under `assets/sunshoal-classic`. Use this asset to recover the exact original glass, cork, stand, lighting, composition and water. The original also retains its original controls. For new work, use `assets/world` through the creation script. Keep the skill's files read-only during scene generation.

## Source map

Paths below are relative to the generated `src` folder.

| Need | Start here |
| --- | --- |
| Exact horizontal bottle contour, other vessels and interior sizing | `scene/Form.ts` for dimensions and contact sections, `glass/Bottle.ts` for lathe, placement, optics and render passes |
| Cork, mounts, window, light and props | `glass/Stand.ts`, `glass/Room.ts`, `glass/Books.ts` and shared shader code in `glass/common.ts`. Check the material and transforms in `glass/Bottle.ts` too. |
| Far boundary from inside | `glass/Inside.ts` samples the shape and reconstructs the view through the wall. Keep its profile, closure and outside light consistent with the exterior. |
| Finite lagoon, reeds, shoreline and depths | `scene/Basin.ts`, `scene/Bank.ts`, `scene/Seabed.ts`, `water/StylizedWater.ts`, `water/Waves.ts` and `water/Pattern.ts` |
| Rowboat and ambient life | `scene/Boat.ts`, `scene/Wildlife.ts`, `scene/LilyPads.ts` and geometry helpers in `scene/Sculpt.ts` |
| Dry terrain, cabin, forest, child globe | `scene/Habitat.ts`. Change placement, materials, terrain generation, weather and props together for the new biome. |
| Composition and movement | `Explore.ts` for controls, `glass/Bottle.ts` for the matched eye, `main.ts` for collisions, render targets, simulation, quality and postprocessing |
| Interior light and final response | `Lighting.ts`, `EdgeFilter.ts` and the bloom, tone mapping and exposure in `main.ts` |
| User scene | `Extension.ts` for `mountProject` and the embedded GLB loader. `Recipe.ts` supplies defaults. |

## Bring in an existing scene

1. Inspect the source, scene units and up axis, lighting, time dependencies, licenses, external requests and controls. Work from the original modules when available. Preserve distinctive features including handedness, layout, materials, animation phase and focal landmarks.
2. With the existing project as host, add the vessel passes around its existing scene. With the generated project as host, select `world: "Custom"` and build under `mountProject(root)`. Put initialization outside the loop. Move simulation into `tick(seconds, delta)`, measure and position in `fit(form)`, and release geometry, textures, listeners and mixers on disposal. Share one renderer, input owner, camera path and time source. Never rotate the world in response to exterior input.
3. Place a local content group under the root. Compute its bounds excluding sky, helpers and infinite ground, center on the intended landmark, align its floor to zero, then scale uniformly into the usable volume. Test the closest wall at each occupied height. Remove the template ground when supplying your own. For an aquatic custom world extend the water branch and extension visibility in `main.ts`. Adapt fog, backdrops, reflection maps and alpha so the room remains visible around the miniature.
4. For an interior GLB, pass `--glb` with a self-contained binary glTF 2 model up to 24 MiB. The loader accepts embedded buffers and textures and initially fits the largest dimension to 6.8 miniature units. Adjust `poses.Model` and verify the bounding volume after animation. Supply decoders locally if the model requires them, or convert to an uncompressed asset. The flag inserts an interior object. To use a mesh as the container, integrate it into the exterior and derive a cavity separately.
5. If only an image or flat export exists, reconstruct geometry with meaningful depth for the requested viewpoints. State what is approximated. Do not substitute a still, a second running page or a video for an explorable interior.

## Art direction

Make the exterior a specific place. Set the key light, surface texture, window or sky, contact shadows, distant detail and room depth to fit the brief. For quiet morning light use a bright soft window, broad reflection bands, restrained rim glints, transparent glass centers and a grounded shadow. Make the miniature legible at thumbnail scale with a strong landmark, layered foreground and negative space.

The room can be photographic while the vessel is handmade and the world is illustrative. Apply each treatment at its own render stage. Preserve the inner palette, geometry and shading across the glass with only optical attenuation. For realism add plausible scale cues, roughness variation, subtle caustics and inertial motion. For stylization simplify silhouettes, control value grouping and match texture density. Replace materials, assets and rendering techniques as needed. Remove all unused story elements and revise viewer-facing text to match the new subject.

## Azure

Use `--azure` to start from the teardrop bottle and three-masted ship. Open `Azure.html` for the preserved build. Work in the generated copy and rebuild after changes.

- In `app.js`, adjust the lathe profile, liner, rope and turned base together. Fit the entire rig, including the bowsprit and pennants, within the inner radius at each height.
- Use `hull`, `sail`, `jib` and `masts` to shape the vessel. Keep animated parts in separate groups outside the static mesh batches. Reuse the same ship in the exterior and deck views.
- Keep `detail`, `pick`, `visit`, `panel` and `action` aligned. For each new subject choose a visible camera target, a close-up angle, hit area and an action. Update labels, keyboard navigation, part counts and collision limits together.
- Customize the harbor, shelves and tabletop in `harbor.js`. The distant decor is painted on room surfaces. Use geometry for any props requiring close inspection.
- Check the rebuilt HTML offline. Orbit around the bottle, board, cycle through all five views, trim the sails, drag the helm, sound the bell, open and close the hatch, look aloft, toggle wind and return home. Test portrait framing too. Azure uses its own controls and the lagoon verifier does not apply.
