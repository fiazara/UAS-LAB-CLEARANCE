
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
    scenarios: {
        load_test: {
            executor: 'constant-vus',
            vus: 30,
            duration: '60s',
        },
    },
    thresholds: {
        http_req_failed: ['rate<0.01'],
    },
};

export default function () {
    const response = http.get('http://localhost:8080/health');

    check(response, {
        'status is 200': (r) => r.status === 200,
        'has X-Handled-By header': (r) => r.headers['X-Handled-By'] !== undefined,
    });

    sleep(1);
}
