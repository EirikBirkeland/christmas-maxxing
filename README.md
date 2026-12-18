# Jul på hytten

[Open the cottage](index.html) in a WebGL 2 browser. To play offline, keep `cottage.js`, `art/` and `music/` beside the main page.

Watch the [family cut](demos/jul-pa-hytten-familie.mp4) (47 seconds) or the [full demo with the spooky ending](demos/jul-pa-hytten-demo.mp4) (61 seconds).

[Compare the views before and after Stage 1](references/stage-1/index.html). Drag the divider across the same camera angle in both versions.

[See ten close-ups before and after Stage 3](references/stage-3/index.html#hearth). Walk up to the fireplace to watch the firelight on the floor, then choose **Kl. → Dagslys** to follow the window shadows across the stairs.

Click to capture the mouse, walk with WASD or arrows, hold Shift to run and press Esc to release the mouse. On touchscreens drag left to move and right to look. Music and environmental sounds start on interaction. M mutes or restores them.

Find the radio under the fjord painting beside the Christmas tree. Look at it and press **E** or tap the radio to play [Rondò Veneziano – La Serenissima](https://www.youtube.com/watch?v=Y4FrnrD7jCA) from randomVHStat on YouTube. Press **E** again or tap **×** to switch it off. The cottage score returns when you pause, stop or finish the song.

The YouTube player loads on demand over HTTP or HTTPS. The recording stays on YouTube. Opening the game directly from disk or blocking the player leaves a link to the video. Press **Esc** to release the mouse for player controls.

Press **Space** to jump about 1 m. You can steer while airborne. Low ceilings limit the jump.

Find the Christmas trampoline beside the big tree. Step onto the mat to bounce 50 m straight up. Look up or down to take over the camera. Step off and back on, or jump in place with **Space** to bounce again.

Press **Space** in midair to spread your wings. On a touchscreen, tap **Åpne vingene** during a trampoline bounce. They slow your descent and fold on landing. Steer with WASD, arrows or the left-side touch control. Opening early preserves the original jump height. Repeated presses give no extra lift.

After 30 seconds without input, the camera takes a slow tour of the cottage and grounds. Your character stays in place. The evening clock, the woodsman and the cat’s attack timer pause while the scenery keeps moving. Move the mouse, press a key or touch the screen to return to your original position and direction.

## Graphics and camera

Press **G** to open **Grafikk**. Pick **60**, **90** or **120** for a fixed FPS limit, or leave **Auto 240** selected. **F** cycles through these choices while the panel is open. The browser remembers your selection when local storage is available.

Auto starts at a 120 FPS limit and allows 165 or 240 FPS when the GPU has time to spare. The browser controls how often the scene can draw. The panel shows the actual frame rate and the rate at which the browser delivers animation callbacks, including those skipped by a fixed limit.

Automatic quality scaling targets 60 FPS. It steps down quickly when frames repeatedly take longer than 33 ms and restores quality gradually. **Balansert** reduces render resolution, contact shadow resolution and snowfall. **Ytelse** also simplifies geometry, reduces shadow sampling and skips floor reflections. Phones start with the lighter meshes and a target of about 0.9 megapixels, then adjust to measured frame times. Menus stay sharp at every level. Mouse look has a short glide and 40% lower sensitivity while walking. Touch look stays direct.

To test the scaler, open **Grafikk** and use **+** and **−** while walking or drag the slider to add real GPU work offscreen. On a 5090 at 4K, try **9/12** for **Balansert** and **12/12** for **Ytelse**. The levels are relative loads, so results vary by hardware and viewpoint. **Nullstill** removes the load and keeps the readings visible. **G** closes the panel and stops the test. Extra load starts off on every page load.

## Christmas Eve

[Compare the garden, gate and fjord at three times of day](references/stage-2/index.html). These stills come directly from the walkable scene.

The scene opens at 20:00 under the northern lights. Press **T** to start at 15:00 and reach midnight in 30 minutes. Press **T** again to pause or resume. The evening holds at midnight until you restart it. Switching tabs or entering alternate Christmas pauses the clock.

Open **Kl.** to pick **Dagslys**, **Skumring** or **Nordlys**, or drag the slider to any minute. Selecting a time pauses the evening. Watch the windows light up room by room and listen for the church bells on the hour. Falling snow slowly fills old footprints. The animals and the car keep moving when the clock is paused.

During the tour, watch for headlights crossing the dining table and the teddy bear in the playhouse window. Watch the deer’s breath and split hoofprints in the snow.

Look for the [carved stable on the mantel](nativity.jpg). Jesus sleeps in the manger between Mary and Joseph. Look for a small gilded cross on the left post.

The Duesund gjøkur hangs beside the dining table. Its doors open for one two-note call every ten real minutes, starting ten minutes after the scene opens. The evening slider and camera tour leave that schedule alone. Muting silences the call while the bird still comes out.

The distant mountains, village, church and fjord are imagined. The walkable garden extends to the road verge. The hill, flagpole, playhouse and curved fence take their cues from the family photographs and the listing.

## Walking around

Follow the footprints between the cottage and woodshed. The doors open as you approach. Take a right inside the vestibule, then go around the sofa and follow the kitchen counter to the foot of the stairs. Walk up facing the steps. Both bedrooms open off the landing. The woodshed has a closed door facing the cottage.

The inner door slides into the wall to leave room for the shoe bench. Wet boots leave marks on the slate and runner that dry in just under two minutes. On the lawn, approach the deer while they feed. Their ears turn first, then their heads. Running carries farther. They still hear your steps with sound muted.

Walk straight through the vestibule from the decorated entrance and down the white outside stairs. The dark door beside the bottom step opens into the basement. Its utility room, separate storeroom and WC follow the [basement plan](references/finn-464273624/27.jpg) and [rear view](references/finn-464273624/30.jpg). The grade and ceiling height are estimates. The main floor and loft retain their earlier layouts. Peek behind the cistern for a [tiny house spider](references/basement-spider.jpg).

## Scene and music

The exterior follows the [2012 references](references/house-96.html). The 9 × 6⅔ m ground floor excludes the vestibule. Room layouts, furnishings, winter landscape and decorations are interpretations. The deer needlework is a recreation based on two Christmas photographs from 1995–96 and 2009. [Wall art and generation prompts](art/README.md).

[Lys i snøen](music/lys-i-snoen.mp3) is an original 44-bar instrumental in 6/8. Its three arrangements share a pulse, so a change of light keeps the tune in the same place. [Vinterdag](music/vinterdag.mp3) opens the afternoon. The original takes over at 16:50 and [Stille snø](music/stille-sno.mp3) follows at 21:30. Render the loops with NumPy and FFmpeg using `python3 music/snowfall.py` and the argument `afternoon`, `evening` or `night`.

Listen by the julenek for the bullfinches, then watch them take turns flying across the lawn. Indoors, the cat sleeps beside the fire, the pendulum clock ticks by the dining table and the floorboards creak underfoot. Footfalls change between snow, timber and the concrete basement. Outside, both you and the woodsman leave tracks in the snow.

Three.js rasterizes the scene in WebGL 2. Snow lighting uses visibility rays against simplified building volumes. The floor uses 48 rays per texel against furniture and wall proxies. The scene combines a 3D light field for the Christmas lights, a static shadow atlas for lamps, indoor and outdoor reflection probes, firelight and moon shadows, depth-based ambient occlusion and HDR bloom. Short screen-space rays add reflections to the pine boards. At full quality the renderer aligns eight subpixel samples to a fixed grid. Both reduced modes use a single spatial anti-aliasing pass with a fixed camera projection. This is a hybrid renderer without full-scene path tracing.

Window shadows use the same opening dimensions as the walls, with soft edges that widen across the room. The fireplace draws fifteen slices of moving flame between the logs. At startup the GPU samples surfaces visible from the grate and stores one bounce of firelight in a 3D grid. Its brightness follows the flames.

## Source

The game starts from the repository’s `index.html`. The loading screen uses separate portrait and landscape views of the garden. The bar shimmers while the browser downloads the game, then advances as the scene, lighting and graphics are prepared. The cover fades after the first rendered frame.

Run `npm ci` and `npm run build` here after source changes. The bundle includes the JPEG textures for local file access. The entry point is `src/main.js`. Dimensions are in metres. The garden faces positive Z and the hill is to the east along positive X. Each successful `npm run build` increments the four-digit **Build** number in the lower left corner.

To reposition the loft stairs or change the pitch, edit `loftSteps` in [world.js](src/world.js). The stairs climb along X from `start` to `end`. Shortening that distance steepens them. Set `z` for the centre line, `width` for rail spacing and `count` for the number of treads. The opening, runner, balustrade, garlands, floor shading, walking surface and pursuit route follow those dimensions. Check clearance against the separately placed furniture and bedroom walls after large moves. The outside stairs have their own `backSteps` settings.

The furniture is placed separately from the house in [interior.js](src/interior.js) and its imports. When moving the dining table, move its collision box and place settings with it. The simplified tabletop used for shadows also appears in [lighting.js](src/lighting.js) and [windowLight.js](src/windowLight.js).

## Alternate Christmas

The game starts in ordinary Christmas mode on every load. Tap the crescent moon beside the build number on mobile or press **H** on desktop. Tap or press again to return to ordinary Christmas. The binding lives in `src/spell.js` as `secretKey`. Change the keyboard code there and rebuild to rebind it. The keyboard shortcut stays off the screen.

A [slowly turning planet](midnight.jpg) hangs over the roof. In the [garden](references/haunted-garden.jpg), cracks spread through the [snowman’s face](references/haunted-snowman.jpg) and damp stains darken the boards behind the wreaths. Look closely at the wrapping paper under the trees.

[Watch the trees and the fox change](references/winter-spell.mp4). Both decorated spruces turn to follow you. Their branches part to reveal glowing eyes and a moving jaw full of wooden fangs. Upstairs, the [fox in the painting](art/fox-midnight.jpg) turns to face the room. The nativity and cross appear only in ordinary Christmas. The tour skips the manger in alternate Christmas.

[Watch both versions of the gjøkur with sound](references/duesund.mp4). This 14-second preview brings two calls together. In alternate Christmas the dial cracks, the hands wind backwards, the brass tarnishes and the cuckoo sings in a lower, wavering register.

Every two minutes of real time from opening the scene, the [loft walls scream](references/loft-scream.mp3) if you’re upstairs in alternate Christmas. One wall answers the other. Going downstairs cuts the sound short. Missed calls never play on arrival.

Stand near the cat by the hearth before pressing **H** to see the whole transformation. Over eight seconds the tabby wakes, darkens and grows a rat's muzzle, horns and claws. The growl gives you just under two seconds to back away. Once it leaps, it pins you to the floor until the screen goes black. Press **R** to restart.

The transformation keeps the same collision boundaries. The original music crossfades to [Baklengs jul](music/baklengs-jul.mp3), a music-box variation on the opening motif. M controls both arrangements. Render the alternate loop with `python3 music/midnight.py`.

Stay in alternate Christmas for 90 seconds of active play and the music cuts out. Listen for the saw. After a short warning, the woodsman follows you through the garden, doors and up the stairs. Hold Shift to run. H restores ordinary Christmas immediately. After death, press R or click the restart button to return to the garden. Hiding the tab pauses the countdown and pursuit.

M mutes the saw, ambience and all music. Render the 150 BPM chase loop [Slåtten ved midnatt](music/slatten.mp3) with `python3 music/pursuit.py` using NumPy and FFmpeg. The delay is set by `delaySeconds` in `src/chase.js`.

## Christmas Maximalism

This collection started on 17 December 2026. The other pieces are [Midwinter](artifacts/index.html), [Christmas Warden](banners/christmas-warden.png) and [Midnight Express](banners/midnight-express.png).
