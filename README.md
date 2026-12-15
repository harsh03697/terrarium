# Terrarium

A skill for Codex and Claude Code that builds interactive Three.js miniature worlds inside bottles, jars, globes and custom containers. Orbit the glass, fly through it and explore the same scene up close.

## What you can build

[Open the gallery](https://harsh03697.github.io/terrarium/) or click any preview to explore in your browser. The left image opens the bottle view. The right image takes you inside.

### Sunshoal · A lagoon in a bottle

| On the windowsill | Inside the lagoon |
| --- | --- |
| [![Horizontal corked bottle on walnut supports in morning light](previews/sunshoal.jpg)](https://harsh03697.github.io/terrarium/sunshoal/) | [![The same lagoon seen from above its rowboat, islands and lily pads](previews/sunshoal-lagoon.jpg)](https://harsh03697.github.io/terrarium/sunshoal/#inside) |

Fly through the glass and explore the waterline. Press **V** to change elevation and **Escape** to pull back to the windowsill.

[Play Sunshoal online](https://harsh03697.github.io/terrarium/sunshoal/) · [Download Sunshoal HTML](https://raw.githubusercontent.com/harsh03697/terrarium/main/assets/sunshoal-classic/Sunshoal-Terrarium.html) · [Browse source](assets/sunshoal-classic)

### Azure · A three-masted ship in a bottle

| By the harbor window | Aboard the ship |
| --- | --- |
| [![Blue-sailed ship inside a teardrop bottle with a braided rope base](previews/azure.jpg)](https://harsh03697.github.io/terrarium/azure/) | [![Close view of the curved sails, rigging and planked hull](previews/azure-deck.jpg)](https://harsh03697.github.io/terrarium/azure/#inside) |

Select **Board ship** and use the arrows to visit five details. Trim the sails, turn the wheel, ring the bell, open the cargo hatch and look up the rigging.

[Play Azure online](https://harsh03697.github.io/terrarium/azure/) · [Download Azure HTML](https://raw.githubusercontent.com/harsh03697/terrarium/main/assets/azure/Azure.html) · [Browse source](assets/azure)

Both scenes need a WebGL 2 browser. For offline use, right-click a download link and choose **Save link as**.

## Install and use Terrarium

For local development, install Git, Node.js 22.12+ or 24, and npm. Choose your client below. The commands work in PowerShell, Bash and Zsh. They install the same skill for all your local projects. Keep the entire folder so the scripts, references and Three.js assets stay together.

### Codex

```sh
git clone https://github.com/harsh03697/terrarium.git "$HOME/.agents/skills/terrarium"
```

Open a new Codex session in the folder where you want to build. Type `$terrarium` in the chat and add your request. You can also find it in the skills picker.

```text
$terrarium Build a tiny fishing village inside the bottle in my photo. Start at the waterline, then pull back to reveal a sunlit windowsill. Deliver a standalone HTML file.
```

Attach the photo with the prompt. If you already have a working copy under `~/.codex/skills/terrarium`, keep using that copy to avoid duplicate entries.

### Claude Code

```sh
git clone https://github.com/harsh03697/terrarium.git "$HOME/.claude/skills/terrarium"
```

Start `claude` in your project folder. Type `/terrarium` in the Claude Code prompt, followed by your request on the same line.

```text
/terrarium Use Azure as the starting point. Build a ship with crimson sails in a teardrop bottle at sunset. Keep the working helm and bell. Build and test the standalone HTML.
```

These steps are for local Claude Code sessions. They do not install a skill in the Claude web chat.

### Project-only installation and updates

For one project, run the relevant clone command from the project root with the destination below instead of the home directory path.

| Client | Project destination | Invoke in chat |
| --- | --- | --- |
| [Codex skills](https://developers.openai.com/codex/skills/) | `.agents/skills/terrarium` | `$terrarium` |
| [Claude Code skills](https://code.claude.com/docs/en/skills) | `.claude/skills/terrarium` | `/terrarium` |

If the skill is missing, check that `SKILL.md` sits directly inside the `terrarium` folder, then restart the session. For a Git installation, save local edits first and run `git pull --ff-only` from the installed skill folder to update it.

Both clients can use either starter. Ask for **Sunshoal** for a lagoon or **Azure** for an interactive ship. For a custom design, describe the container, interior, surroundings and camera movement. The agent can build the scene for you, or you can follow the manual steps below.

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

To start from either featured project, run one of these commands from the repository root. Each copy includes the standalone HTML file and its source.

```sh
node scripts/create.mjs ../my-ship --azure
node scripts/create.mjs ../my-lagoon --classic
```

After changing the source, run `npm ci` and `npm run build` in the new directory. Open the rebuilt `dist/index.html` to see the changes.
