module.exports = {
  apps: [
    {
      name: 'metas-2027-bot',
      script: 'dist/main.js',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '300M',
      env: {
        NODE_ENV: 'production',
        TZ: 'America/Asuncion',
      },
    },
  ],
};
