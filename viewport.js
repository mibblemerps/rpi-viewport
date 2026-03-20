import { ProtectApi } from "unifi-protect";
import {Layouts} from './layouts.js';
import {Player} from './player.js';

export default class Viewport {
    /**
     * @param {ProtectApi} protect
     * @param {object} liveview
     * @param {number} width
     * @param {number} height
     */
    constructor(protect, liveview, width, height) {
        this._protect = protect;
        this._liveview = liveview;
        this._width = width;
        this._height = height;

        this._players = [];
        this._streams = [];
    }

    async start() {
        const layout = Layouts[this._liveview.layout.toString()];

        if (!layout) {
            console.error('Unknown layout: ' + this._liveview.layout);
            return;
        }

        let i = 0;
        for (const slot of this._liveview.slots) {
            let camera = this._protect.bootstrap.cameras.find(c => c.id === slot.cameras[0]);
            if (camera) {
                const isLarge = layout[i][3] > 0.49; // large size is greater than 50% of width
                const channel = isLarge ? parseInt(process.env.LARGE_QUALITY) : parseInt(process.env.SMALL_QUALITY);

                if (!camera.channels[channel].isRtspEnabled) {
                    try {
                        camera = await this._protect.enableRtsp(camera);
                        if (!camera.channels[channel].isRtspEnabled) {
                            // still didn't enable
                            throw new Error('Unable to enable rtsp channel: ' + channel);
                        }
                    } catch (e) {
                        console.warn(`Failed to enable RTSP on ${camera.name}!`);
                        i++;
                        continue;
                    }
                }

                const rtspUrl = 'rtsps://10.1.1.1:7441/' + camera.channels[channel].rtspAlias + '?enableSrtp';

                const player = new Player(rtspUrl, layout[i][1] * this._height, layout[i][0] * this._width, layout[i][2] * this._width, layout[i][3] * this._height);
                this._players.push(player);
            }
            i++;
        }
    }

    stop() {
        for (const player of this._players) {
            player.stop();
        }

        for (let stream of this._streams) {
            stream.stop();
        }
    }
}
