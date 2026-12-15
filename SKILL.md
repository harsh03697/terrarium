---
name: terrarium
description: Build or adapt interactive Three.js miniature worlds inside bottles, jars, globes and other containers from prompts, reference images or existing scenes, including continuous camera reveals.
---

# Terrarium

Build the requested experience directly. The user describes the world. Make the artistic and engineering changes in code. Leave authoring controls, property panels, file pickers and preset menus out of the result. Keep only the viewer controls the experience needs. If the user asks for discussion or for changes to this skill itself, stay within that scope.

## Interpret the brief

- Separate the vessel and its support, the interior, the outside setting, and the camera journey. Let each have a different style. Use explicit details and exclusions first. A shape reference alone does not imply copying the objects inside it.
- For a short prompt, choose sensible defaults and build. For a precise brief, extract the silhouette, hero subject, scale, light, palette, lens, camera start, entry path and end frame. Ask only when a missing choice materially changes the requested work and cannot be inferred.
- For a supplied image, inspect it visually and follow [vessel fitting](references/vessels.md). For an existing project, custom world or nested scene, use [the component map](references/components.md). Keep user assets and prior work intact.
- Default to a stationary vessel with an interactive view. Use an inside-to-outside reveal for a requested cinematic pullback. Follow [camera and verification](references/camera.md) throughout.

## Build

Use the directory containing this file as `SKILL`. Run the commands from the user's workspace with actual paths substituted. Create a fresh directory outside the skill. For an existing app, port only the relevant modules and respect its build system.

```sh
node "<SKILL>/scripts/create.mjs" "./my-world"
```

For a tailored starting point, supply `--recipe path/to/scene.json` and optionally `--glb path/to/interior.glb`. See [recipe examples](references/recipes.md). Prepare these inputs yourself. The user can give instructions in ordinary language. For an exact copy of the original Sunshoal project only, use `--classic` alone. Keep the original in `assets/sunshoal-classic` unchanged.

For a ship in a bottle or a miniature with interactive parts, use `node "<SKILL>/scripts/create.mjs" "./my-ship" --azure`. This copies [Azure](assets/azure/) with its harbor setting, working ship and standalone HTML. Use this flag alone. Follow [the Azure guide](references/components.md#azure) for customization and verification.

Work in the generated copy. Use the reusable code in `assets/world` as a starting point. Write new geometry, shaders, lighting, animation and room details wherever the request goes beyond the examples. Replace unrelated default motifs, camera targets, collisions, titles and labels. Match the brief from outside and from inside. Do not settle for a recolor when the subject or art style changes.

```sh
cd my-world
npm ci
npm run build
# Only for the default world template
node "<SKILL>/scripts/verify.mjs" "dist/index.html"
```

Use a Node version compatible with the pinned Vite build, such as Node 22.12+ or 24. Use a local Playwright installation and Chromium or Chrome for verification, or perform equivalent browser checks. Verify the actual deliverable without the dev server and inspect captures. Correct visible flaws before finishing. Keep one clock, a finite boundary, a reversible crossing, stationary contents during exterior orbit and independent interior exploration.

When asked to build a standalone scene, return the working `dist/index.html` and any requested source. Give concise viewing controls and mention relevant assumptions, approximations or unverified behavior. Avoid delivering extra tools or sample projects.
