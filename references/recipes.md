# Starting a build

Choose values for the request and pass a temporary UTF-8 JSON file to `create.mjs --recipe` after the destination. It embeds the object in `index.html`. For later changes edit the `recipe` JSON block in the generated copy and rebuild. No configuration file is needed at runtime. For entirely new combinations write the missing code in the copy. Inspect `src/Recipe.ts` for exact spelling, bounds and defaults. Avoid unknown keys, which are ignored.

## Examples

The original horizontal bottle, no boat, start inside with a pullback

```json
{"shape":"Bottle","world":"Lagoon","room":"Morning","poses":{"Rowboat":{"visible":false}},"start":"Reveal"}
```

A brass base and cool exterior around a warm winter cabin

```json
{"shape":"Globe","world":"Snowfall","room":"Blue hour","base":"Brass","glass":"#d4eeff","light":"#ffdfaf","exposure":1.2,"books":false}
```

An upright vessel fitted from evenly spaced silhouette measurements with an island inside

```json
{"shape":"Trace","outline":[0.68,0.88,0.97,1,1,0.99,0.96,0.89,0.7,0.49,0.32,0.28,0.28,0.32],"width":0.9,"length":1.06,"fill":0.36,"world":"Pine island","room":"Amber hour","finish":"Sea glass","shallow":"#38839b","deep":"#103759"}
```

## What changes what

| Inputs | Effect |
| --- | --- |
| `shape` | Bottle (horizontal), Flask, Jar, Globe, Trace (upright), Aquarium, Lantern, Cabinet (framed) |
| `length`, `width`, `neck`, `shoulder` | Shape-specific multipliers. Length is height on upright vessels. Trace uses the outline for shoulder and neck. |
| `fill`, `wall` | Fraction of height or diameter at the surface, 0.29 to 0.49. Wall multiplier 0.4 to 2.1. For different proportions adapt the geometry and lens limits in code. |
| `finish`, `glass`, `haze`, `shine` | Crystal, Sea glass, Amber or Frost. Override tint with a six-digit hex color. Haze ranges from 0 to 1. |
| `stopper`, `base` | Stopper on bottles and jars. Walnut, Brass or Slate for upright bases. Change the horizontal cradle in `glass/Stand.ts`. |
| `world` | Lagoon, Pine island, Woodland, Snowfall or Custom. Custom supplies bare ground and the project hook. Snowfall supplies a snow-covered forest. Add moving weather when requested. |
| `poses` | Optional overrides per Rowboat, Cabin, Pines, Wildlife, Lilies, Model or Inner globe. Fields are `visible`, `x`, `y`, `z`, `size`, `yaw` in degrees and `tint`. Positions offset the existing object in miniature units. Verify animated groups in motion. |
| `nested` | Adds a second explorable globe within the parent. Change its contents in `scene/Habitat.ts`. |
| `room`, `books`, `dust` | Morning, Amber hour, Blue hour or Ink wash, plus independent prop toggles. Write a different setting in `glass/Room.ts`. |
| `shallow`, `deep`, `clarity`, `glints`, `wake` | Water color, depth falloff, highlight threshold and wake. |
| `light`, `sun`, `ambient`, `exposure`, `bloom` | Interior light color and intensity, fill and image response. |
| `start`, `flight`, `orbit`, `speed`, `quality` | Sill, Inside, Reveal or Tour. Independently tune travel, rotation, simulation and pixel density. |

When the user asks for a specific look, work beyond these values. For example, for a hand-painted forest inside a realistic apothecary jar, author layered foliage, constrained colors and painted edge variation in the inner scene. Keep room reflections, highlights, wood grain and contact shadows grounded in the outer light. Preserve the forest rendering throughout the crossing.
