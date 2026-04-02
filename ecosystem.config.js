module.exports = {
  apps: [
    {
      name: 'support-system',
      script: 'node_modules/.bin/next',
      args: 'start --port 3000',
      cwd: '/home/support-system',
      instances: 'max',
      exec_mode: 'cluster',
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
    },
  ],
};
