# Mega Tree Builder

A local Three.js visualizer and calculator for straight-strand mini and mega trees.

[![Watch Wes build a Mini Mega Tree with 1,240 LEDs on YouTube](docs/mini-mega-tree.jpg)](https://www.youtube.com/watch?v=vd8k71CLs4o)

**[Watch the build on YouTube](https://www.youtube.com/watch?v=vd8k71CLs4o)** · [Try Mega Tree Builder](https://megatree.wesbos.com/)

## Run locally

Use Node.js 22.18 or newer. Run `npm ci` and `npm run dev`. Vite prints the local URL. Use `npm test` to check the calculations or `npm run build` to generate a static site in `dist/`. The scene and its assets are served locally.

Drag to orbit, scroll to zoom, or right-drag to pan. The magnifier switches to an unlit close-up of the mounting strip. The build is saved in this browser. **Export build** downloads a text cut list and power estimate.

## Send effects to the tree

Run `npm run dev` on the controller’s network. The local Vite server connects to `192.168.1.188` by default. To change it, start with `WLED_IP=192.168.1.123 npm run dev`. The static site has no controller bridge.

On the private mobile site, selecting an effect or pressing Previous or Next updates the powered-on tree. Hovering, searching and opening the site only affect the preview. For preview-only browsing, open **WLED** and turn off **Update tree when I pick an effect**. This preference is saved on the device. The local development site starts with this setting off.

For manual playback, choose an effect, then open **WLED** beside the effect picker. **Send to tree** starts a matching firmware effect at WLED’s saved brightness. The star stays independent unless you check **Also send to star**. The local and private dimmer follows WLED master brightness. Moving it writes brightness to the controller. Zero switches the lights off. The public build has a preview-only dimmer.

**Play saved GIF** starts a matching file on the 24 × 50 WLED 16 controller. The animation continues after the browser closes. It uses the entire matrix as one segment. All 51 saved animations pair the tree GIF with a matching WLED effect on the separate 40-pixel star. The star changes with each character in Pixel Parade and Christmas Parade. The original four-section layout remains in preset 1. To use a different rotation or custom mouth cues, stream the preview.

Run `npm run export:gifs` to regenerate the silent loops in `dist-gifs/`. Each GIF uses the installed tree’s physical column order. The manifest lists its filename, preset, clockwise shift in columns, duration in centiseconds and encoded frame count. Exporting only writes local files. The bridge discovers saved GIFs by filename on WLED. Keep filenames unchanged when copying files to another controller.

**Pixel Parade** uses **Play playlist** on WLED. Preset 12 loops the original 15 character presets for six seconds each. It needs presets 13–27 and their GIFs. The exporter reserves slot 12 and skips the combined GIF. The live preview and streaming still render the parade locally.

**Stream preview** sends the selected look from this tab over DDP (UDP 4048) at up to 20 fps. It renders at the controller’s matrix resolution. Custom looks and Pixel Parade animate the 40-pixel star along with the tree. Holiday picks include the original per-pixel star timing from the preview. Turn on WLED first and keep the tab active. Choose **Live → Stop streaming** to resume WLED after its realtime timeout. While live, selecting an effect or using Previous and Next changes the physical tree. Hovering only changes the local preview. Pause holds the last streamed frame until you press Play. Text and GIFs stream without uploading files or changing segment names. The singing monster streams like other custom effects.

The bridge accepts a full matrix or adjacent full-height segments and an optional star immediately after it. Native effects run separately on each tree segment. Stream preview spans all sections as one canvas and overrides segment switches until you stop streaming. It uses WLED’s existing panel map. Realtime input must be enabled with brightness override and main-segment-only disabled, zero offset, and DMX start address 1. Run `node scripts/check-wled-output.js` with Chrome installed to exercise the UI against a mock device.

## Private phone app

Choose **AI** beside **Draw** to describe an original pixel design. The Mac sends only the prompt to OpenAI using the local `.env` key. Each generation uses API credits. Review the result, optionally repeat it on the back, then choose **Apply to tree** to edit it in Draw. This also updates a running stream. Undo restores the previous drawing.

The installed tree is the default for a fresh browser. Select **Configuration → Presets → My tree** to return to the 47.77 in lit height, 31.85 in base, 10 in crown, 1 in spacing, 24 runs of 50 pixels, and 40-pixel star. Saved builds remain local to each browser.

Build with `npm run build:phone`. The macOS login service `com.wesbos.megatree` runs `node server/phone.js` with `TREE_HOST` set to the Mac’s MagicDNS hostname and `TREE_LOGIN` set to the owner's Tailscale login. The app binds only to 127.0.0.1:47182. Tailscale Serve forwards private HTTPS requests and supplies the identity header. Keep the Mac awake, logged in, and connected to WLED. After rebuilding, reload the app service with `launchctl kickstart -k gui/$(id -u)/com.wesbos.megatree` while the tree is idle. The public static build has no bridge.

The **WLED → Open WLED** link opens the controller’s own interface on the same private hostname at HTTPS port 8443. Its separate login service `com.wesbos.megatree.wled` runs `node server/controller.js` with the same owner and hostname settings. It binds to 127.0.0.1:47183. Configure this second route with `tailscale serve --bg --https=8443 http://127.0.0.1:47183`. Both services use `WLED_IP` on the Mac and default to 192.168.1.188. Keep both routes private. The builder uses its own same-origin API for playback and reconnects.

On the phone, connect Tailscale and open the private HTTPS address from `tailscale serve status`. Use Safari’s Share menu to add it to the Home Screen. If the phone clings to weak driveway Wi-Fi, turn Wi-Fi off and use cellular. The Mac renders ordinary animations, repeats still frames locally and holds playback for up to 45 seconds without contact. Drawings send changed frames. GIFs and scrolling text render on the phone and hold their last frame across a dropout. Keep the page open while streaming. Explicitly stopping or leaving the page releases playback. A weak connection from the tree controller to the home network can still disrupt output.

## Draw on the tree

Select **Draw** to paint the 3D tree or its unwrapped 24 × 50 grid. The lighter 12 columns face the audience. Turn the view by dragging the background or selecting the orbit tool. The brush and eraser work at 1, 3 and 5 pixels. Undo and redo operate on whole strokes, including Clear. **Done** leaves the drawing displayed. Reopen it with **Draw** or select **My drawing** in the effect picker. The current drawing is saved in this browser.

Choose **WLED → Stream preview** to show edits on the installation as you drag. If already live, Draw immediately selects the saved canvas, which starts blank. The star stays warm white. The drawing uses the +10 strand alignment and scales to other matrix resolutions.

## Printable frame

**Print frame kit** uses the current tree dimensions and measured hardware. **Download cut sheet** gives the number of 10-foot EMT sticks, grouped fractional-inch cuts, and the cuts for each stick. Each kit ZIP is named for its height, diameters, wrap, run count, pitch and optional star size. It includes the current render, fitting close-ups, joint cross-sections, CUT-SHEET.txt, assembly guide, base plan, configuration and printable STLs. The stock plan assumes a 1/8-inch kerf and calls out any single-piece mast that needs longer stock.

The shared Manifold CAD model is in `src/frame/solids.ts`. It generates both the downloadable parts and the frame meshes in the Three.js preview. The hub, elbows and star socket use rolling-ball blends around their fused exteriors. Conduit bores and screw pilots are cut afterward. Run `npm run check:cad` to type-check the CAD. To regenerate the standard kit from the default browser render, run `npx playwright install chromium` once and then `node scripts/frame-kit.js`. Fit-test an elbow with your conduit before printing the batch. The frame is a prototype without a measured load or wind rating.

## Calculation assumptions

- Tree height is the vertical distance between the anchor rings. Pixel pitch is measured along the sloping strip. The lit span is centered, with equal unused length at both ends.
- Strand count applies to the selected wrap. A partial wrap includes both edge strands. A full wrap divides the ring into equal intervals with one strand at the seam.
- Stock defaults match the supplied strip measurements. Fractional hole steps require a different hole pattern. Roll estimates assume continuous strips, matching hole positions on each cut, and the configured attachment allowance at each end.
- The optional star is counted independently. Its pixels use the same full-white current assumption as the tree.
- The initial budget is 900 W of 12 V DC output on 120 V AC input. Full-white load uses the specified current per node. The example 50 mA value can be replaced with a measurement or the rating of the specific string. The estimate covers pixel load at the supply's DC output.
- Very dense previews sample pixels to keep the scene interactive. Counts and cut lengths always use the full design.

The outdoor panorama is adapted from [Preller Drive by Greg Zaal, Poly Haven](https://polyhaven.com/a/preller_drive), released under CC0. The frame, strips, cables, pixels, topper, and lighting are generated in Three.js.

Use the sliders icon to open **Configuration**. **Presets** contains nine one-click builds for a 1,300-pixel inventory. Change the pixel count to recalculate the options. The planner uses complete 50-pixel strings on each vertical run. Set strings per run to two for a 100-pixel run. After reserving the star pixels, it caps the number of vertical runs at what fits the inventory. Remaining stock is shown as whole strings and loose pixels. Electrical figures always use full white. The 5′10″ figure has a custom face texture based on Wes’s portrait and uses the CC0 [Daniel standing model by Innerscene](https://www.innerscene.com/tools/library/3d-parts/daniel-3d-person-standing-casual-f788af5a).

### Working GPIO23 setup

On December 8, 2026, the GPIO23 string was observed working on `wled-megatree.local` (192.168.1.88), running WLED 16.0.1. The 12 V WS2811 pixels used the **WS281x** output type, **I2S** driver and **BRG** color order. GPIO23 started at index 65 with 650 pixels configured, zero skipped and forward direction. WLED used 30 mA per pixel for its estimate, an 8 A global limit and a 42 fps target. The observed test used Solid at brightness 128/255 with color `#FF002F`.

GPIO23 later flickered on solid yellow (`#FFFF00`) at 128/255 while WLED estimated 8 A, its configured limit. Switching only the color back to pink (`#FF002F`) returned GPIO23 to steady operation. WLED then estimated 4.78 A. GPIO16 used RMT and GPIO23 and GPIO25 used I2S throughout the color comparison.

### Two steady strands with Parallel I2S

On December 8, 2026, both strands were steady after enabling Parallel I2S on the ESP32 at `192.168.1.188` running WLED 0.15.4. The controller used USB power and each strand had a sacrificial pixel. The first configured output was GPIO23 (start 50), followed by GPIO16 (start 0). Each used 50 WS281x pixels, RGB order, zero skipped pixels, 30 mA per pixel and a 4 A limit. The target was 42 fps. Both segments showed solid amber (`#FFA600`) at master brightness 128/255. This observation covers the two short strands.

### Working 26-string layout

On December 9, 2026, all 26 strings worked on WLED 16.0.1 at `192.168.1.188` with the outputs listed in ascending start-index order. GPIO16 comes first (start 0, 400 pixels, eight strings), followed by GPIO23 (start 400, 900 pixels, eighteen strings). Both use WS281x, RGB, I2S and zero skipped pixels. WLED reported RGB capability for all four diagnostic segments after the outputs were reordered.

### Earlier 650-pixel-per-output test

On December 8, 2026, both strands held steady blue at brightness 128/255 on WLED 16.0.1 at `192.168.1.188`. Select I2S for both WS281x outputs. GPIO23 is listed first (start 650) and GPIO16 second (start 0). Each has 650 pixels, RGB order, zero skipped pixels and a 4 A limit at 30 mA per pixel. The target is 42 fps. The solid-blue test used the same brightness as the earlier 650-per-output test on 0.15.4.

### WLED effect preview

Open **Browse effects** in the lower-left corner and type a name to filter it. Each thumbnail is a sampled frame of its effect. Hover or move with the arrow keys to audition an effect on the tree. Click or press Enter to keep it. Escape restores the previous lighting, including a paused frame. The picker follows the 216 registered built-in effects in [WLED v16.0.1](https://github.com/wled/WLED/blob/v16.0.1/wled00/FX.cpp), including effects gated by firmware build options.

**8-bit characters** has 21 animated sprites. Click **8-bit** beside the search box to filter the picker. Choose **Pixel Parade** to cycle through the original 15 characters, six seconds per character. On a 360° tree, each character faces out across the front half. On a 180° tree, it fills the whole display. Use the arrows to face the audience.

Search **Christmas** for the ten Christmas Parade loops. WLED presets 32–37 are Biscuit the Rescue Pup, Pecan the Singing Chipmunk, Santa Waves, Nutcracker Drumroll, Frost the Snow Dragon and Sprig the Surprise Elf. Presets 38–41 are Christmas Sweater, Christmas Bells, Christmas Lights and Peppermint Pinwheel. In WLED, **Christmas Parade** (101) cycles through just these ten.

Search **Holiday picks** for presets 42–53. In order, they correspond to previews #01, #02, #06, #08, #10, #11, #12, #16, #17, #18, #19 and #21.

**Mega Tree - All Custom** (100) loops 39 distinct animations in about 9 minutes and 2 seconds. Each character in the rotation gets one longer turn. Aurora (3), Rainbow Bands (9), Gold and White Shimmer (10), Fig (19), Cinder (21), Dialtone Bot (23), Volt Jelly (26), Thunder Beetle (27), Frost (36) and Peppermint Pinwheel (41) remain available separately. The loop includes Decorated Evergreen (7) and Winter Aurora (51).

**Custom** groups the cone animations. Select any of them and choose **WLED → Stream** to play it on the tree. Keep the tab open while streaming. Alongside Aurora and Candy cane are Stacking garlands, Crossed spirals, Snow accumulation, Decorated evergreen, Icicle meteors, Singing Grinch, Singing Christmas Monster, Rainbow bands and Gold and white shimmer. The snow animation lights the pixels on the tree. The toolbar snowflake controls snowfall around it. Singing Christmas Monster faces the front and loops a silent phrase. For faces, GIFs, scrolling text and other artwork, use the arrows to rotate one strand at a time, even while paused. Artwork starts at +10 strands, calibrated to face forward under the star on the installed 24-strand tree. The builder remembers each effect’s position separately. Click the number between the arrows to return to +10. Use Stream for rotated artwork. Choose an xLights timing file to loop its first phoneme track, or select **Use demo** to clear it. No audio is loaded or played. **WLED** contains the firmware effects, including Fairytwinkle, Meteor and PS Fireworks.

The picker uses Vercel UI SDK web components and exposes the SDK’s `snapshot`, `query`, and `act` tools.

Matrix effects use one column per vertical run. Strip effects follow wire order from the base of the first run, alternating up and down. The star is a separate segment. The preview uses the [WLED v16 effect simulator](https://github.com/wiillownet/wled-fx-sim) with synthetic audio for reactive effects. Image accepts a local GIF, Scrolling Text uses the entered message, Copy Segment mirrors a sample DNA segment, and Slow Transition cycles between two colours over ten seconds each.


### WebMCP

On localhost or HTTPS, agents can discover the studio’s tools through `document.modelContext.getTools()`. The app uses native WebMCP when available and loads the official polyfill for other browsers. [WebMCP polyfill](https://github.com/w3c-oss/webmcp-polyfill)

| Task | Tools |
| --- | --- |
| Inspect, size and plan a build | `tree_state`, `tree_configure`, `tree_reset`, `tree_presets`, `tree_apply_preset`, `tree_build_details` |
| Browse, audition and play lighting | `tree_effects`, `tree_audition`, `tree_select_effect`, `tree_static_lights`, `tree_playback` |
| Supply scrolling text, a GIF or a monster phoneme track | `tree_scrolling_text`, `tree_gif`, `tree_lyric_timing` |
| Inspect the scene and control the camera, snow, brightness, grid, scale person and dance | `tree_view`, `tree_camera`, `tree_preview_image`, `tree_dance` |
| Navigate panels, filter the gallery and inspect tooltips | `tree_panel`, `tree_controls`, `tree_tooltip` |
| Configure hardware, read cuts and download files | `tree_frame_hardware`, `tree_cut_sheet`, `tree_export`, `tree_cancel_export` |

For example, this starts snowfall in the open studio.

```js
const ctx = document.modelContext
const snowfall = (await ctx.getTools()).find(tool => tool.name === 'tree_view')
const response = JSON.parse(await ctx.executeTool(snowfall, { snow: true }))
```

Each `tree_*` tool returns `{ ok: true, result }` or `{ ok: false, error }`. Media tools accept file contents, and exports download through the browser. Run `npm run test:webmcp` to exercise the production build in Chrome with both native WebMCP and the polyfill.
