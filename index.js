import 'dotenv/config';
import { ProtectApi } from "unifi-protect";
import Viewport from './viewport.js';

const protect = new ProtectApi();

(async function() {
    while (true) {
        console.log(`Logging in as ${process.env.UNIFI_USERNAME}...`);
        try {
            if (!await protect.login(process.env.UNIFI_IP, process.env.UNIFI_USERNAME, process.env.UNIFI_PASSWORD)) {
                console.error('Login failed');
                return;
            }
            console.log('Logged in');
            break;
        } catch (e) {
            console.error('Login error. Retrying in 15 seconds...', e);
            await new Promise(resolve => setTimeout(resolve, 15000));
        }
    }

    let viewport;
    let liveview;

    async function start() {
        while (true) {
            try {
                if (!await protect.getBootstrap()) {
                    throw new Error('Bootstrap failed');
                }
                break;
            } catch (e) {
                console.error('Bootstrap failed. Retry in 15 seconds...', e);
                await new Promise(resolve => setTimeout(resolve, 15000));
            }
        }

        liveview = protect.bootstrap.liveviews.find(l => l.name === process.env.UNIFI_LIVEVIEW);
        if (!liveview) throw new Error('Liveview not found!');
        viewport = new Viewport(protect, liveview, 1920, 1080);
        await viewport.start();
    }

    protect.on('message', (message) => {
        if (message.header.modelKey !== 'liveview') return;
        if (message.header.id !== liveview.id) return;

        // Liveview updated
        console.log('Liveview updated. Restart viewport...');
        if (viewport) viewport.stop();
        start();
    });

    await start();
})();


