# ENVY · Play the Valley

[Play ENVY](https://after-the-rain.workspace-313290.chatgpt.site/) · [Listen to Willow Drift and add a note](https://after-the-rain.workspace-313290.chatgpt.site/#echo=1TFmATjDcgDsYEkbCcgEMnCUkEGnCRjEefDrZDzVCsYCchEUkCMmCGpC)

![A rider on Willow Ridge looking out over a lantern-lit valley](dist/art/envy-cover.jpg)

Tap a lantern, draw a few notes and wait for a reply. In Willowbank, every tap has a pitch and every pause gives the valley a chance to answer. Ride through the village, glide over the falls or float under the bridge. All journeys are open from the start. There are no objectives or scores.

The world runs in real time using [Godot 4.8](https://github.com/godotengine/godot/releases/tag/4.8-stable). The browser version includes the interactive title screen, guided routes, music and share cards. The title artwork is a separate illustration.

## Play the instrument

- **Listen and explore.** Tap the title illustration or use keys 1–8. A tap further to the right raises the pitch. Move up to shift octaves. Pause briefly and listen for a quieter answer carried by blue lanterns.
- **Play and look around.** Drag across the title to play. In the valley, open **Play music** or press T, then tap or slide along the eight keys. Dragging the landscape always controls the camera, even with the keys open. **Done** stops the sound and lantern effects while keeping the melody.
- **Loop and share.** Loop or L repeats the latest 24 notes. Share previews the melody and creates a link. A listener can tap **Play this melody**, add notes and send back their own version. Save card downloads a still PNG of the score. Send the link to include the music.
- **Choose a mood.** Settings can disable sky changes or sound separately. The game observes the browser’s reduced motion preference. Move or brake to take control of any route.

The shared link contains the notes, their timing and the selected journey in the URL fragment. The game does not upload recordings or require an account. Links made on a local development server only work on that computer. Use the public game when sharing.

## Play the local copy

Clone this repository or select **Code → Download ZIP** on GitHub and extract the archive. Local play requires [Node.js](https://nodejs.org/) 22 or newer. The Godot editor is only needed to edit or rebuild the world.

On Windows, double-click **Play ENVY.cmd**. Keep the small server window open until you finish playing. It listens only on this computer.

On any platform with Node.js 22+, run `node tools/serve.mjs` in this folder and open [the local game](http://127.0.0.1:47221/). No package installation or internet connection is needed to play. Opening the HTML file directly bypasses the local server and can block module and engine loading.

The [public game](https://after-the-rain.workspace-313290.chatgpt.site/) opens the Godot 3D valley in a WebGL 2 browser. Check the renderer at the top of the pause menu. **Settings → Display** offers **Auto** for changing conditions, **Smooth** to reduce graphics work and **Crisp** for powerful devices. All three use the same landscape, characters and journeys. The older Balanced setting maps to Auto.

On a slow connection, wait for Godot to finish preparing your ride. Lightweight mode is a separate choice with simpler models. If you selected it, pause and choose **Open Godot 3D** to reload the enhanced game. For local troubleshooting, use the [lightweight](http://127.0.0.1:47221/?lite=1) or [compatibility](http://127.0.0.1:47221/?compat=1) links while the development server is running. The Windows launcher uses port 47222 when available.

## First trip

Choose **Ride the trail**, **Fly a dragon** or **Drift by boat**. Pause to change journeys. For free exploration, use **Valley map** to start at one of eight locations. The scenic ride follows the path from Willow Ridge to Lantern Falls. With natural weather selected, rain builds along the trail. Music opens the clouds and can turn golden hour into an aurora.

| Action | Controls |
| --- | --- |
| Move, gallop or stop | WASD or arrows, hold Shift for speed, Space to brake |
| Look around | Drag, or Q and E |
| Ride or walk | B |
| Fly or land | R to take off. Land on open ground. |
| Row | F at The Boathouse or a jetty, then WASD. F again returns to the closest jetty. |
| Open the map | M to travel or set a waypoint |
| Switch camera | V |
| Compose a photo | P to freeze the view, drag or use arrows, zoom with the wheel or + and −. V hides the rider and spirit. Enter saves a JPEG. |
| Hide controls | H, then H or tap the view to restore |
| Pause or change settings | Esc |

On touchscreens use the left thumbstick, drag the view to look around and tap the controls on the right. Settings and visits are saved locally per browser and address. The live and local copies have separate journals.

## Edit the world

Import `godot/project.godot` in Godot 4.8. The baked environment is included as `godot/valley.scn`. Play the main scene for a native art and motion preview. Keys 1–8 jump between locations, T changes rain and N changes night. Drag with the left mouse button to look around. Right-click to test a lantern. The browser version supplies the menus, sound, map, guided ride, photo controls and persistent journal.

- `dist/echo.js` defines the pitch map, timing and link format. `dist/music.js` handles the gestures, playback and sharing. `dist/starlight.js` draws the floating lights and score cards.
- `dist/runtime.js` starts Godot in a dedicated worker on browsers supporting OffscreenCanvas. The UI remains responsive while the engine prepares the scene. Use `?direct=1` to test main-thread rendering or `?lite=1` to skip the engine download.
- `dist/performance.js` limits drawing resolution independently of the menu. Sustained slow frames reduce detail, and a longer period of stable frames can restore it. The browser passes a level from 0 to 4 into `godot/lighting.gd`. A slow download or slow frame rate never selects a different renderer.
- `godot/echoes.gd` creates the 3D lanterns and sends the most recent wave positions to the river and land shaders.
- `godot/valley.gd` reads one gameplay state per frame. Desktop preview input is in `godot/native.gd`.
- `dist/journey.js`, `dist/scenic.js` and `dist/river.js` contain the browser simulation. Coordinates in `dist/locations.js` generate `godot/layout.json`.
- `godot/bake.gd` builds the terrain, trees, structures and materials. Rebuild after changing these sources. The generated scene will be replaced.
- `tools/export.mjs` adapts Godot's preloader and frame callback, compresses the WebAssembly and game pack, and writes only the runtime under `dist/runtime/`. It uses the [Godot web platform](https://github.com/godotengine/godot/tree/4.8-stable/platform/web) from the tagged release.
- To rebuild, install Godot 4.8's matching single-threaded web release template, put the editor on PATH as `godot` or set the `GODOT` environment variable to its executable, then run `node tools/export.mjs`. To regenerate the optional procedural leaf masks, install Sharp separately and run `node tools/botany.mjs` before rebuilding.

## Verify

Run these commands from the project directory. The render check can run without a screen to check transforms and export the live collision data. Remove `--headless` for sample renders, then use the last command to replay the exact camera poses of the guided ride.

```sh
node checks/movement.mjs
node checks/world.mjs
node checks/music.mjs
node checks/camera.mjs
node checks/browser-contract.mjs
node checks/performance.mjs
godot --headless --path godot --import
godot --headless --path godot --script ../checks/render.gd
godot --headless --path godot --script ../checks/performance.gd
godot --headless --path godot --script ../checks/echo-visual.gd
node checks/journey.mjs
godot --path godot --resolution 1280x720 --script ../checks/ride.gd
```

For repeatable comparisons, open [local diagnostics](http://127.0.0.1:47221/?diagnostics=1), select the same route and keep the tab visible. The game canvas reports its renderer, detail tier and recent five-second intervals in `data-renderer`, `data-tier` and `data-windows`. Timings measure requests for game frames, skip the opening 1.5 seconds of motion and exclude menus and photo mode. They stay on the device. Running `checks/performance.gd` with a graphics driver also records render counts and saves comparison images under `.build/performance`.

The browser contract check verifies the actual compressed files and uses test doubles for the browser drawing APIs. A browser playthrough is still needed to judge graphics and responsiveness.

The finished link preview is included under `dist/art`. To render it again, decode `cinzel.woff2` and `inter.woff2` from that folder into `.build/cinzel.ttf` and `.build/inter.ttf` with FontTools and Brotli, then run `godot --path godot --resolution 1200x630 --script ../checks/cover.gd` with graphics enabled.

[Gameplay gallery](docs/gameplay.jpg) · [Art direction](Art-direction.md) · [Godot license](dist/licenses/Godot.txt) · [Third-party notices](dist/licenses/Godot-Third-Parties.txt) · [Texture and sky credits](dist/licenses/Scans.txt) · [Cinzel](dist/licenses/Cinzel.txt) · [Inter](dist/licenses/Inter.txt)
