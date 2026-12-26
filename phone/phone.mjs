import { FlightControls, pilot, title, validInput } from './flight.mjs';

export function setupPhone(player) {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = './phone.css';
    document.head.append(style);

    const panel = document.createElement('aside');
    panel.id = 'phone';
    panel.style.setProperty('--pilot', pilot.playerColor);
    panel.innerHTML = `
        <button id="phone-toggle" aria-live="polite" aria-controls="phone-panel" aria-expanded="false">Phone controls</button>
        <section id="phone-panel" hidden>
            <h2>Phone controls</h2>
            <p role="status"></p>
            <div id="phone-invite" hidden>
                <img alt="Scan with your phone camera">
                <div id="phone-code"></div>
                <p>Scan with your phone camera<span> or use <b>Enter code</b> on controller.plus</span>. Choose <b>Join in your browser</b>, then <b>Play</b> or <b>Skip</b>.</p>
            </div>
            <p class="phone-help">Slide the throttle up to start. At takeoff speed, pull down on the horizon to climb. Drag sideways to roll.</p>
            <p>Use <b>Select</b> for views and systems. <b>Start</b> returns to the cockpit.</p>
            <button id="phone-action"></button>
        </section>`;
    document.body.append(panel);
    const toggle = panel.querySelector('#phone-toggle');
    const details = panel.querySelector('section');
    const status = panel.querySelector('[role=status]');
    const action = panel.querySelector('#phone-action');
    const invite = panel.querySelector('#phone-invite');
    const qr = panel.querySelector('img');
    const code = panel.querySelector('#phone-code');

    let room, players, seat, expiry;
    let connecting = false;
    let attempt = 0;
    const press = key => document.dispatchEvent(new KeyboardEvent('keypress', { key }));
    const controls = new FlightControls(player, press, view => {
        if (seat?.connected) room.view(seat.id, view);
    });

    function expand(open) {
        if (!open && details.contains(document.activeElement)) toggle.focus();
        details.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
    }

    function display(label, message, button) {
        panel.classList.toggle('paired', !!seat?.connected);
        toggle.textContent = label;
        status.textContent = message;
        action.textContent = button;
        panel.querySelector('.phone-help').hidden = false;
        invite.hidden = true;
        qr.removeAttribute('src');
        code.textContent = '';
    }

    function stop(error) {
        ++attempt;
        connecting = false;
        clearTimeout(expiry);
        players?.close();
        players = seat = undefined;
        controls.reset();
        const previous = room;
        room = undefined;
        previous?.close();
        if (error) {
            display('Phone offline', error, 'Retry');
        } else {
            display('Phone controls', 'Connect one phone as P1. Controller+ (controller.plus) relays the controls over the internet. No app or account needed.', 'Connect');
        }
    }

    function roster(all) {
        const previous = seat;
        seat = all.values().next().value;
        if (previous && previous.id !== seat?.id) controls.reset();
        if (!all.online || (seat && !seat.connected)) {
            controls.release();
            display('P1 PHONE · Reconnecting', 'Connection lost. Keep the same phone tab open to resume. Keyboard and joystick still work.', 'Disconnect');
        } else if (seat) {
            display(pilot.playerLabel, 'Connected as P1. Keyboard and joystick remain available.', 'Disconnect');
            room.view(seat.id, controls.view());
            if (!previous) expand(false);
        } else {
            display('Pair phone', 'Waiting for one pilot', 'Cancel');
            panel.querySelector('.phone-help').hidden = true;
            invite.hidden = false;
            qr.hidden = !room.qrSVG;
            if (room.qrSVG) qr.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(room.qrSVG);
            invite.querySelector('span').hidden = !room.joinCode;
            if (room.joinCode) code.textContent = 'ENTER CODE   ' + room.joinCode;
        }
    }

    async function connect() {
        const id = ++attempt;
        connecting = true;
        display('Connecting…', 'Opening a Controller+ room for P1…', 'Cancel');
        try {
            const { createRoom, trackPlayers } = await import(/* webpackChunkName: "controller-plus" */ 'controller-plus-host');
            if (id !== attempt) return;
            const opened = await createRoom({
                game: { id: 'retroflightsim', name: title },
                // Older apps hard-code FIRE on the gear key. Browser play is ungated.
                requires: { controller: '1.29.1' },
                relay: 'https://controller.plus', maxPlayers: 1, localControllers: false, peer: false,
                inputFilter: validInput
            });
            if (id !== attempt) return opened.close();
            connecting = false;
            room = opened;
            if (!room.qrSVG && !room.joinCode) return stop('No invitation available. Try again.');
            const remaining = Date.parse(room.expires) - Date.now();
            if (Number.isFinite(remaining)) {
                expiry = setTimeout(() => stop('Room expired. Connect again to get a new code.'), remaining);
            }
            players = trackPlayers(room, { changed: roster });
            room.on('input', ({ playerId, input, recovered }) => {
                if (seat?.id === playerId && seat.connected && room.session.ready && room.players.get(playerId)?.connected) {
                    controls.input(input, recovered);
                }
            });
            room.on('event', ({ playerId, event }) => {
                if (!seat?.connected || playerId !== seat.id) return;
                if (event === 'controller-leave') room.remove(playerId);
                if (event === 'restart' && player.isCrashed) press('Enter');
            });
            room.on('error', ({ code }) => {
                if (id === attempt && code) stop('Room unavailable. Check the connection and try again.');
            });
            room.session.on('disconnected', () => {
                if (id === attempt && !room.session.reconnect) stop('Room closed. Connect again to get a new code.');
            });
        } catch {
            if (id === attempt) stop('Could not connect to controller.plus. You can keep flying offline.');
        }
    }

    qr.onerror = () => {
        if (invite.hidden) return;
        qr.hidden = true;
        if (!room.joinCode) stop('Could not display the code. Try again.');
    };
    toggle.onclick = () => expand(details.hidden);
    action.onclick = () => {
        if (room || connecting) stop();
        else connect();
    };
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !details.hidden) {
            expand(false);
            toggle.focus();
        }
    });
    window.addEventListener('pagehide', () => stop());
    stop();
    return controls;
}
