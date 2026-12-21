# ENVY · Willowbank Valley

Ride from Willow Ridge to Lantern Falls, take a boat through the valley or unlock a dragon and soar over the treetops. ENVY is a single-player 3D exploration game built with [Godot 4.8](https://github.com/godotengine/godot/releases/tag/4.8-stable). This repository includes the editable Godot project and a ready-to-play browser build.

![Four in-game views of Willowbank Valley showing the trail, dragon flight, boating and Lantern Falls](docs/gameplay.jpg)

## Play the local copy

Clone this repository or select **Code → Download ZIP** on GitHub and extract the archive. Local play requires [Node.js](https://nodejs.org/) 22 or newer. The Godot editor is only needed to edit or rebuild the world.

On Windows, double-click **Play ENVY.cmd**. Keep the small server window open until you finish playing. It listens only on this computer.

On any platform with Node.js 22+, run `node tools/serve.mjs` in this folder and open [the local game](http://127.0.0.1:47221/). No package installation or internet connection is needed to play. Opening the HTML file directly bypasses the local server and can block module and engine loading.

Use a WebGL 2 browser for the full landscape, moving wildlife, market and water reflections. Graphics can be changed in Settings under Display. The lightweight renderer simplifies the world for older devices. For troubleshooting, use the [lightweight](http://127.0.0.1:47221/?lite=1) or [compatibility](http://127.0.0.1:47221/?compat=1) links while the development server is running. The Windows launcher uses port 47222 when available.

## First trip

Choose **Begin Journey** to explore freely. For a guided ride, open **Choose Location**, select **Willow Ridge** and choose **Scenic Ride**. This takes about 55 seconds through the market, over the bridge and up to Lantern Falls. With Natural cycle selected, rain builds and clears along the route. Drag to look around at any time. Move or brake to take over.

| Action | Controls |
| --- | --- |
| Move, gallop or stop | WASD or arrows, hold Shift for speed, Space to brake |
| Look around | Drag, or Q and E |
| Ride or walk | B |
| Fly or land | Visit Dragon Lookout, then press R. Land on open ground. |
| Row | F at The Boathouse or a jetty, then WASD. F again returns to the closest jetty. |
| Open the map | M to travel or set a waypoint |
| Switch camera | V |
| Compose a photo | P to freeze the view, drag or use arrows, zoom with the wheel or + and −. V hides the rider and spirit. Enter saves a JPEG. |
| Hide controls | H, then H or tap the view to restore |
| Pause or change settings | Esc |

On touchscreens use the left thumbstick, drag the view to look around and tap the controls on the right. Settings, visits and the dragon unlock are saved locally per browser and address. The live and local copies have separate journals.

## Edit the world

Import `godot/project.godot` in Godot 4.8. The baked environment is included as `godot/valley.scn`. Play the main scene for a native art and motion preview. Keys 1–8 jump between locations, T changes rain and N changes night. The browser version supplies the menus, sound, map, guided ride, photo controls and persistent journal.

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
node checks/browser-contract.mjs
godot --headless --path godot --import
godot --headless --path godot --script ../checks/render.gd
node checks/journey.mjs
godot --path godot --resolution 1280x720 --script ../checks/ride.gd
```

The browser contract check verifies the actual compressed files and uses test doubles for the browser drawing APIs. A browser playthrough is still needed to judge graphics and responsiveness.

[Art direction](Art-direction.md) · [Godot license](dist/licenses/Godot.txt) · [Third-party notices](dist/licenses/Godot-Third-Parties.txt) · [Texture and sky credits](dist/licenses/Scans.txt) · [Cinzel](dist/licenses/Cinzel.txt) · [Inter](dist/licenses/Inter.txt)
