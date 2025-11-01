require('dotenv').config();
const http = require('http');

const test = async () => {
    const data = JSON.stringify({
        email: 'admin@techpulsebd.com',
        password: 'admin123'
    });

    console.log('Testing authentication with:', data);

    const options = {
        hostname: 'localhost',
        port: 3000,
        path: '/api/auth/login',
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Content-Length': data.length
        },
        timeout: 5000
    };

    return new Promise((resolve, reject) => {
        const req = http.request(options, (res) => {
            let data = '';

            res.on('data', (chunk) => {
                data += chunk;
            });

            res.on('end', () => {
                try {
                    const response = JSON.parse(data);
                    console.log('Response:', {
                        statusCode: res.statusCode,
                        headers: res.headers,
                        body: response
                    });
                    resolve(response);
                } catch (error) {
                    console.error('Error parsing response:', error);
                    reject(error);
                }
            });
        });

        req.on('error', (error) => {
            console.error('Request error:', error);
            reject(error);
        });

        req.on('timeout', () => {
            req.destroy();
            console.error('Request timed out');
            reject(new Error('Request timed out'));
        });

        req.write(data);
        req.end();
    });
};

test().catch(error => {
    console.error('Test failed:', error);
    process.exit(1);
});