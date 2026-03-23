import {spawn} from 'child_process';

export class Player {
    constructor(src, top, left, width, height) {
        this._stop = false;

        const self = this;

        function start() {
            self.ffplay = spawn('ffplay', [
                '-rtsp_transport', 'tcp',
                '-fflags', 'nobuffer',
                '-flags', 'low_delay',
                '-probesize', '32',
                '-analyzeduration', '0',
                '-top', top, '-left', left,
                '-x', width, '-y', height,
                '-noborder',
                src
            ]);

            console.log(`spawn: ffplay ${self.ffplay.spawnargs.join(' ')}`);

            self.ffplay.stderr.on('data', data => {
                if (process.env.FFPLAY_LOG === 'true') console.log('[ffplay] ' + data);
            });

            self.ffplay.stdout.on('data', data => {});

            self.ffplay.on('close', () => {
                if (!self._stop) {
                    // restart
                    console.log('Player for "' + src + '" unexpectedly stopped. Restarting...');
                    start();
                }
            });
        }

        console.log('Starting player for "' + src + '"...')
        start();
    }

    stop() {
        this._stop = true; // so it doesn't get restarted
        this.ffplay.kill();
    }
}
