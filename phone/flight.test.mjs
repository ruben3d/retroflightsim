import assert from 'node:assert/strict';
import test from 'node:test';
import { FlightControls, validInput } from './flight.mjs';

function rig() {
    const keys = [];
    const player = {
        isCrashed: false,
        setRoll(v) { this.roll = v; },
        setPitch(v) { this.pitch = v; },
        setThrottle(v) { this.throttleUnit = v; },
        setYaw(v) { this.yaw = v; }
    };
    const device = new FlightControls(player, key => keys.push(key), () => {});
    const send = (...down) => device.input({
        axes: [0.25, -0.5, 0, -0.8],
        buttons: Array.from({ length: 16 }, (_, i) => Number(down.includes(i)))
    });
    return { player, keys, device, send };
}

test('Flight axes, simultaneous yaw and gear, held button across a drop', () => {
    const { player, keys, device, send } = rig();
    assert.deepEqual(device.view().modes, ['flight']);
    assert.equal(device.view().faceLabels['face.south'], 'GEAR');
    const axes = () => [player.roll, player.pitch, player.throttleUnit, player.yaw];
    send(0, 2);
    assert.deepEqual(axes(), [0.25, -0.5, 0.8, -1]);
    device.release();
    assert.deepEqual(axes(), [0, 0, 0, 0]);
    send(0, 1);
    assert.deepEqual(axes(), [0.25, -0.5, 0.8, 1]);
    assert.deepEqual(keys, ['g']);
    player.setThrottle(0.6);
    send();
    device.release();
    assert.equal(player.throttleUnit, 0.6);
});

test('Select changes actions only on a new press, Start restores cockpit', () => {
    const { keys, device, send } = rig();
    send(8);
    send(8);
    send(3);
    send(8);
    send(0);
    send(9);
    send(3);
    assert.deepEqual(keys, ['2', 't', '1', 'f']);
    assert.equal(device.view().faceLabels['face.south'], 'GEAR');
});

test('restart ignores the retained lever until Start', () => {
    const { player, keys, device, send } = rig();
    send();
    player.isCrashed = true;
    device.update();
    assert.equal(device.view().surface.id, 'restart');
    send(0);
    assert.deepEqual(keys, []);
    player.isCrashed = false;
    device.update();
    send();
    assert.equal(player.throttleUnit, 0);
    send(9);
    assert.equal(player.throttleUnit, 0.8);
});

test('reject invalid input before it reaches the simulator', () => {
    const input = { axes: [1, -1, 0, -0.5], buttons: Array(16).fill(0) };
    assert.ok(validInput({ input }));
    input.axes[0] = NaN;
    assert.ok(!validInput({ input }));
    input.axes[0] = 0;
    input.buttons[1] = 2;
    assert.ok(!validInput({ input }));
});
