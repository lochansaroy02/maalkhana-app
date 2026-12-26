// pm2 start ecosystem.config.cjs && pm2 save
const { existsSync } = require("node:fs");
const { join } = require("node:path");

const mediaEnvFile = join(__dirname, ".env");
const envFile = existsSync(mediaEnvFile) ? mediaEnvFile : join(__dirname, "..", ".env");

module.exports = {
    apps: [
        {
            name: "maalkhana-media",
            script: "server.mjs",
            cwd: __dirname,
            node_args: [`--env-file=${envFile}`],
            exec_mode: "fork",
            instances: 1,
            autorestart: true,
            max_memory_restart: "300M",
            time: true,
        },
    ],
};
