module.exports = {
    apps: [
        {
            name: 'fitquest-api',
            script: './backend/dist/main.js',
            instances: 1,
            exec_mode: 'cluster',
            env: {
                NODE_ENV: 'production',
                PORT: 3000,
            },
            error_file: './logs/api-error.log',
            out_file: './logs/api-out.log',
            log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
            merge_logs: true,
            autorestart: true,
            max_restarts: 10,
            min_uptime: '10s',
            max_memory_restart: '500M',
        },
        {
            name: 'fitquest-frontend',
            script: 'http-server',
            args: '-p 8080 -c-1',
            instances: 1,
            autorestart: true,
        },
    ],
};
