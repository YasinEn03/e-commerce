// Load test for reading products, with k6 (https://k6.io):
//   k6 run -e BASE_URL=http://localhost:3000 -e RATE=100 load-test/products.js
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
// Requests per second at the peak
const RATE = Number(__ENV.RATE || 50);
const PEAK = __ENV.PEAK || '3m';

export const options = {
  scenarios: {
    visitors: {
      executor: 'ramping-arrival-rate',
      startRate: 1,
      timeUnit: '1s',
      preAllocatedVUs: 50,
      maxVUs: 500,
      stages: [
        { target: RATE, duration: __ENV.RAMP || '1m' },
        { target: RATE, duration: PEAK },
      ],
    },
  },
  // The test fails if one of these is not met.
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
    // Requests that k6 could not even send, because the API was too slow.
    dropped_iterations: ['count<1'],
  },
};

export default function () {
  const response = http.get(`${BASE_URL}/products?limit=20`);
  check(response, { 'status is 200': ({ status }) => status === 200 });
}
