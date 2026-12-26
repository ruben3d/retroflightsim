export const pilot = { playerLabel: 'P1 PHONE', playerColor: '#54e4cc' };
export const title = 'Retro Flight Simulator';

// Flight has four face keys. SELECT changes their legends without rebuilding the stick.
// Each pair is a face label and the game's existing, layout-independent keypress.
const pages = [
    { name: 'FLIGHT', keys: [['GEAR', 'g'], ['YAW R'], ['YAW L'], ['FLAPS', 'f']] },
    { name: 'VIEWS', keys: [['COCKPIT', '1'], ['TRACK', '4'], ['SIDE', '3'], ['CHASE', '2']] },
    { name: 'SYSTEMS', keys: [['TARGET', 't'], ['IR', 'i'], ['HUD', 'h'], ['DAY-NITE', 'n']] }
];
const faces = ['face.south', 'face.east', 'face.west', 'face.north'];

export function validInput({ input }) {
    return Array.isArray(input?.axes) && input.axes.length === 4 &&
        input.axes.every(v => Number.isFinite(v) && Math.abs(v) <= 1) &&
        Array.isArray(input.buttons) && input.buttons.length === 16 &&
        input.buttons.every(v => Number.isFinite(v) && v >= 0 && v <= 1);
}

export class FlightControls {
    constructor(player, press, show) {
        this.player = player;
        this.press = press;
        this.show = show;
        this.page = 0;
        this.buttons = [];
        this.axes = [0, 0, 0, 0];
        this.crashed = player.isCrashed;
        this.powerHeld = false;
    }

    view() {
        if (this.crashed) {
            return {
                ...pilot, kind: 'surface',
                surface: { v: 1, id: 'restart', root: { type: 'column', children: [
                    { type: 'lcd', title: pilot.playerLabel, text: 'Plane crashed' },
                    { type: 'keys', keys: [{ id: 'restart', label: 'RESTART', event: 'restart', color: pilot.playerColor }] }
                ] } }
            };
        }
        const page = pages[this.page];
        return {
            ...pilot, title, kind: 'gamepad', modes: ['flight'],
            faceLabels: Object.fromEntries(faces.map((id, i) => [id, page.keys[i][0]])),
            instruments: { lcd: this.powerHeld ? [pilot.playerLabel, 'POWER AT IDLE', 'START: USE LEVER'] :
                [pilot.playerLabel + ' / ' + page.name,
                'SELECT: ' + pages[(this.page + 1) % pages.length].name, 'START: COCKPIT'] }
        };
    }

    update() {
        if (this.crashed === this.player.isCrashed) return;
        this.crashed = this.player.isCrashed;
        // Flight retains the physical lever position across a view change.
        if (this.crashed) this.powerHeld = this.axes[2] > 0;
        this.release();
        this.buttons = [];
        this.page = 0;
        this.show(this.view());
    }

    // Like JoystickControlDevice, write only changed axes. An idle phone must
    // not continually overwrite the keyboard or a physical stick.
    move(roll, pitch, throttle, yaw) {
        const [r, p, t, y] = this.axes;
        if (r !== roll) this.player.setRoll(roll);
        if (p !== pitch) this.player.setPitch(pitch);
        // A release must not cut power set more recently with the keyboard.
        if (t !== throttle && (throttle > 0 || this.player.throttleUnit === t)) {
            this.player.setThrottle(throttle);
        }
        if (y !== yaw) this.player.setYaw(yaw);
        this.axes = [roll, pitch, throttle, yaw];
    }

    release() {
        this.move(0, 0, 0, 0);
        // Remember edges across a brief drop so a held toggle is not pressed twice.
    }

    reset() {
        this.release();
        this.buttons = [];
        this.page = 0;
        this.powerHeld = false;
    }

    input({ axes, buttons }, recovered) {
        if (this.crashed || this.player.isCrashed) return;
        const pressed = i => !recovered && buttons[i] > 0.5 && !(this.buttons[i] > 0.5);
        if (pressed(9)) {
            this.powerHeld = false;
            this.page = 0;
            this.press('1');
            this.show(this.view());
        } else if (pressed(8)) {
            this.page = (this.page + 1) % pages.length;
            this.show(this.view());
        } else {
            pages[this.page].keys.forEach(([, key], i) => {
                if (key && pressed(i)) this.press(key);
            });
        }
        this.buttons = buttons;
        // Flight sends right Y from 0 (idle) to -1 (full), not a centred joystick axis.
        const yaw = this.page === 0 ? buttons[1] - buttons[2] : 0;
        this.move(axes[0], axes[1], this.powerHeld ? 0 : Math.max(0, -axes[3]), yaw);
    }
}
