// PM2 process definition for the Job Tailor API.
//
// The Express app reads secrets from the repo-root .env itself (via dotenv), so
// PM2 only needs to set NODE_ENV and point at the compiled entrypoint.
//
//   pm2 start ecosystem.config.cjs
//   pm2 logs job-tailor
//   pm2 restart job-tailor
//   pm2 save            # persist across reboots (after `pm2 startup`)
module.exports = {
  apps: [
    {
      name: "job-tailor",
      cwd: "./server",
      script: "dist/index.js",
      instances: 1,
      exec_mode: "fork",
      max_memory_restart: "400M",
      env: {
        NODE_ENV: "production",
      },
    },
  ],
};
