# Terrarium

A skill for building interactive Three.js miniature worlds inside bottles, jars, globes and custom containers. Orbit the glass, fly through it and explore the same scene up close.

## Install in Codex

Clone this repository into your personal skills directory. In PowerShell, run

```powershell
git clone https://github.com/harsh03697/terrarium.git "$HOME/.codex/skills/terrarium"
```

If Terrarium is already installed, keep your local changes before updating. Open a new session and invoke the skill with a prompt or a reference image.

> $terrarium Build a tiny fishing village inside the bottle in this photo. Set it on a sunny windowsill. Start on the water and pull back to reveal the glass.

## Build locally

Use Node 22.12+ or 24 and npm. From the repository root, create a fresh project outside this folder.

```sh
node scripts/create.mjs ../my-world
cd ../my-world
npm ci
npm run build
```

Open `dist/index.html` in a WebGL 2 browser with floating-point color buffer support. The built scene runs offline. Drag to orbit, scroll or pinch to enter, then right-drag or use WASD to move. Escape returns to the exterior.

[Skill instructions](SKILL.md) · [Scene settings](references/recipes.md) · [Reference fitting](references/vessels.md) · [Camera checks](references/camera.md)

The original Sunshoal project is preserved in `assets/sunshoal-classic`. The reusable template lives in `assets/world`. Third-party notices are included in the respective HTML files.
