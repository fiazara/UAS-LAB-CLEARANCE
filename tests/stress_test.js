
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
    scenarios: {
        load_test: {
            executor: 'ramping-vus',
            startVUs: 0,
            stages: [
                { duration: '20s', target: 10 },
                { duration: '20s', target: 20 },
                { duration: '20s', target: 30 },
            ],
            gracefulRampDown: '10s',
        },
    },
    thresholds: {
        http_req_failed: ['rate<0.01'],
        http_req_duration: ['p(95)<300'],
    },
};

export default function () {
    const response = http.get('http://localhost:8081/health');

    check(response, {
        'status is 200': (r) => r.status === 200,
        'has X-Handled-By header': (r) =>
            r.headers['X-Handled-By'] !== undefined,
    });

    sleep(1);
}
