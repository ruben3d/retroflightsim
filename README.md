# Retro Flight Simulator

Quick and dirty attempt to replicate the visuals of late 80s / early 90s flight simulators, using as a reference MicroProse's F-117A Nighthawk Stealth Fighter 2.0 (1991).

## Live demo

[https://ruben3d.github.io/retroflightsim/dist](https://ruben3d.github.io/retroflightsim/dist)

## Screenshots

[<img src="doc/cga-day.png" width="320" height="200" />](doc/cga-day.png)
[<img src="doc/cga-night.png" width="320" height="200" />](doc/cga-night.png)

[<img src="doc/ega-day.png" width="320" height="200" />](doc/ega-day.png)
[<img src="doc/ega-night.png" width="320" height="200" />](doc/ega-night.png)

[<img src="doc/vga-day.png" width="320" height="200" />](doc/vga-day.png)
[<img src="doc/vga-night.png" width="320" height="200" />](doc/vga-night.png)

[<img src="doc/svga-day.png" width="320" height="200" />](doc/svga-day.png)
[<img src="doc/svga-night.png" width="320" height="200" />](doc/svga-night.png)

## How to build

You need node.js installed globally (I have been using 14.16.0).

```
$ cd retroflightsim
$ npm i
$ npm run build
```

## How to run

Start the local web server:

```
$ cd retroflightsim
$ npm run serve
```
Then open `localhost:8000` in your web browser (tested on Chrome/Linux).

### Optional phone controls

To use a separate phone as the joystick, build this edition instead. From the game directory with the usual build dependencies installed, use Node.js 22 or newer and a clean [Controller+ SDK](https://github.com/controller-plus/sdk) checkout:

```
$ git clone --depth 1 --branch v0.40.4 https://github.com/controller-plus/sdk.git ../sdk
$ npm run build:phone -- --env sdk=../sdk
$ python3 -m http.server 8000 --bind 127.0.0.1 --directory dist-phone
```

Open `http://127.0.0.1:8000` on the computer. Choose **Phone controls** and **Connect**. Scan the code on the computer with the phone camera, or use **Enter code** on controller.plus when a short code is shown. Choose **Join in your browser**, then **Play** or **Skip**. No app or account is needed. Look for **P1 PHONE** on both screens.

* Slide the throttle up and let go. Pull the horizon down to pitch up once you have enough airspeed. Drag sideways to roll. Hold **Yaw L/R** to steer. Use **Gear** after takeoff and **Flaps** as needed.
* **Select** cycles through Flight, Views and Systems. The stick and throttle stay available. Select a target before using Track. **Start** returns to the cockpit and Flight controls.
* After a crash, tap **Restart**. If the lever was up, set it where you want it and press **Start** to apply power again.
* Reopen **P1 PHONE** to disconnect. A lost connection releases phone input. Keep the phone tab open to resume the same seat. The keyboard and joystick still work.

Only **Connect** or **Retry** loads the local `controller-plus.js` chunk (SDK `src/relay-host.mjs` and its imports) and requests a one-player room from `https://controller.plus/relay/api/rooms`. The service supplies the invitation, runs the browser controller on the phone and relays input and private control layouts over WebSocket. The game sends its title, identifier, controller requirements and seat limit, with no flight telemetry. Keep invitations private. Disconnect or close the page to end the room.

The optional build checks SDK revision `6576f93d770b32155411834ddc157269d927481c`. Keep `controller-plus.LICENSE.md` (Controller+ SDK Integration License 0.1) with this edition. The game remains MIT. Use the regular build and `dist` for offline play without the adapter or SDK. Run the input tests with `node --test phone/flight.test.mjs`.

## Instructions

### Settings

#### Generation

The generation of choice will simulate the experience of a game of that era:
* 286/CGA: mid-80s
* 286/EGA: late 80s
* 386/VGA: early 90s
* 486/SVGA: mid-90s before texture mapping 

#### Flight model

The flight model selects the realism of the simulation:
* Debug: Very simple flight model intended for debug purposes only. The plane can be stopped midair.
* Arcade: Vaguely based on realistic parameters but closer to late 80s arcade experiences.

#### Keyboard layout

Choose your keyboard layout, for users using AZERTY or Dvorak keyboards.

### Plane controls

#### Keyboard

Use the OSD settings to select the keyboard layout.

QWERTY (default):
* `W`/`S`: Pitch
* `A`/`D`: Roll
* `Q`/`E`: Yaw
* `Z`/`X`: Throttle

AZERTY:
* `Z`/`S`: Pitch
* `Q`/`D`: Roll
* `A`/`E`: Yaw
* `W`/`X`: Throttle

Dvorak:
* `,`/`O`: Pitch
* `A`/`E`: Roll
* `'`/`.`: Yaw
* `Q`/`J`: Throttle

#### Joystick

The system supports a single device connected only. If the device has less than four axes the keyboard can be used to complement the missing controls. Joystick information displayed in the OSD help.

* `Axis 1`: Pitch
* `Axis 0`: Roll
* `Axis 3`: Yaw
* `Axis 2`: Throttle

### Systems
* `G`: Landing gear
* `F`: Flaps
* `T`: Select target
* `I`: Toggle night (386/VGA) or IR (486/SVGA) for the tracking camera
* `H`: Cycle through HUD focus modes (disabled, partial, full)

### Views
* `N`: Toggle day/night
* `1`: Cockpit
* `2`: Toggle exterior back/front
* `3`: Toggle exterior left/right
* `4`: Toggle to/from target

On reaching the limits of the detailed scenario the player position wraps around.
