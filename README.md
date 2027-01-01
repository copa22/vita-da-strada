# VITA DA LADRO — Nova Vela

Browser-based third-person 3D game prototype built with Three.js modules.

## Project structure

- `index.html` — game shell and interface structure.
- `styles.css` — responsive HUD, touch layout and intro screen.
- `src/main.js` — scene lifecycle, mission logic, camera and game loop.
- `src/World.js` — streets, buildings, props, collisions and mission objects.
- `src/Player.js` — player model, animation mixer and stealth pose.
- `src/Controls.js` — independent movement joystick, camera drag, run and crouch inputs.
- `src/HUD.js` — cash, mission messages and north-up minimap.
- `assets/models/Xbot.glb` — rigged animated humanoid example model from the Three.js examples collection.

## Controls

### Touch
- Left stick: movement.
- Drag on the right half: camera.
- Hold RUN: sprint.
- ACCOV.: toggle stealth stance.
- AZIONE: interact with mission objects.

### Keyboard
- WASD / arrow keys: movement.
- Shift: sprint.
- Ctrl: toggle stealth stance.
- E / Space: interact.

## Current playable loop

Find the bag, collect it, evade the pursuing police car and reach the marked escape point. The minimap stays north-up; only the player marker turns.

The character uses a skinned GLB model with idle, walk, run and sneak-pose clips. Crouch-walking combines the walk cycle with a procedural skeletal crouch overlay.

## Asset note

The included Xbot GLB is copied from the Three.js repository example model at `examples/models/gltf/Xbot.glb`. The project uses Three.js r160 modules. Refer to the upstream Three.js repository and asset metadata for their applicable license and attribution details.

## Scope

This is a playable foundation, not a finished commercial open world. Interiors, resident/police AI behaviours, vehicles the player can drive, inventory and multiple missions remain future systems.
