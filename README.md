# <img src="previews/mark.svg" width="38" alt=""> Terrarium

**Build tiny 3D worlds you can step inside.** Give Codex or Claude Code a prompt, a reference photo, or an existing Three.js scene. Terrarium helps turn it into a single interactive HTML file.

[**Play the demos**](https://harsh03697.github.io/terrarium/) · [Install for Codex](#codex) · [Install for Claude Code](#claude-code)

[![The camera pulls out from a lagoon to reveal a bottle, then enters a model ship by a harbor window.](previews/terrarium.webp)](https://harsh03697.github.io/terrarium/)

**Try this prompt** after installing the skill.

> Build a night market inside a glass lantern. Start between the stalls, follow the fireflies up past the rooftops, then pull back to reveal the lantern on a rainy balcony.

## What you can build

Choose a preview to start outside or jump straight into the scene. Both demos run in your browser.

### Sunshoal Â· A lagoon in a bottle

| On the windowsill | Inside the lagoon |
| --- | --- |
| [![Horizontal corked bottle on walnut supports in morning light](previews/sunshoal.jpg)](https://harsh03697.github.io/terrarium/sunshoal/) | [![The same lagoon seen from above its rowboat, islands and lily pads](previews/sunshoal-lagoon.jpg)](https://harsh03697.github.io/terrarium/sunshoal/#inside) |

Fly through the glass and explore the waterline. Press **V** to change elevation and **Escape** to pull back to the windowsill.

[Play Sunshoal online](https://harsh03697.github.io/terrarium/sunshoal/) Â· [Download Sunshoal HTML](https://raw.githubusercontent.com/harsh03697/terrarium/main/assets/sunshoal-classic/Sunshoal-Terrarium.html) Â· [Browse source](assets/sunshoal-classic)

### Azure Â· A three-masted ship in a bottle

| By the harbor window | Aboard the ship |
| --- | --- |
| [![Blue-sailed ship inside a teardrop bottle with a braided rope base](previews/azure.jpg)](https://harsh03697.github.io/terrarium/azure/) | [![Close view of the curved sails, rigging and planked hull](previews/azure-deck.jpg)](https://harsh03697.github.io/terrarium/azure/#inside) |

Select **Board ship** and use the arrows to visit five details. Trim the sails, turn the wheel, ring the bell, open the cargo hatch and look up the rigging.

[Play Azure online](https://harsh03697.github.io/terrarium/azure/) Â· [Download Azure HTML](https://raw.githubusercontent.com/harsh03697/terrarium/main/assets/azure/Azure.html) Â· [Browse source](assets/azure)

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

[Skill instructions](SKILL.md) Â· [Scene settings](references/recipes.md) Â· [Reference fitting](references/vessels.md) Â· [Camera checks](references/camera.md)

To start from either featured project, run one of these commands from the repository root. Each copy includes the standalone HTML file and its source.

```sh
node scripts/create.mjs ../my-ship --azure
node scripts/create.mjs ../my-lagoon --classic
```

After changing the source, run `npm ci` and `npm run build` in the new directory. Open the rebuilt `dist/index.html` to see the changes.


## License

Terrarium is available under the [MIT License](LICENSE). The bundled builds retain their original Three.js and lil-gui notices.
