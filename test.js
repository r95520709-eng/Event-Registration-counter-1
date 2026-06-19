/**
 * Test Suite for Event Registration Counter
 * Run with: npm test
 */

const http = require('http');
const assert = require('assert');

const API_URL = 'http://localhost:3000/api';

let testsPassed = 0;
let testsFailed = 0;

// Helper function to make HTTP requests
function makeRequest(method, path, data = null) {
    return new Promise((resolve, reject) => {
        const url = new URL(path, API_URL);
        const options = {
            hostname: url.hostname,
            port: url.port,
            path: url.pathname + url.search,
            method: method,
            headers: {
                'Content-Type': 'application/json',
            }
        };

        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => {
                try {
                    resolve({
                        status: res.statusCode,
                        headers: res.headers,
                        body: body ? JSON.parse(body) : null
                    });
                } catch (e) {
                    resolve({
                        status: res.statusCode,
                        headers: res.headers,
                        body: body
                    });
                }
            });
        });

        req.on('error', reject);
        if (data) {
            req.write(JSON.stringify(data));
        }
        req.end();
    });
}

// Test helper
async function test(name, fn) {
    try {
        await fn();
        console.log(`✅ PASS: ${name}`);
        testsPassed++;
    } catch (error) {
        console.log(`❌ FAIL: ${name}`);
        console.log(`   Error: ${error.message}`);
        testsFailed++;
    }
}

// Run tests
async function runTests() {
    console.log('\n🧪 Running Event Registration Counter Tests\n');
    console.log('=' .repeat(60));

    // Test 1: Health Check
    await test('API Health Check', async () => {
        const response = await makeRequest('GET', '/health');
        assert.strictEqual(response.status, 200, 'Expected status 200');
        assert.ok(response.body.status === 'OK', 'Expected status OK');
    });

    // Test 2: Fetch Events
    await test('Fetch Events - GET /api/events', async () => {
        const response = await makeRequest('GET', '/events');
        assert.strictEqual(response.status, 200, 'Expected status 200');
        assert.ok(Array.isArray(response.body), 'Expected array response');
        assert.ok(response.body.length > 0, 'Expected at least one event');
        assert.ok(response.body[0].id, 'Event should have id');
        assert.ok(response.body[0].event_name, 'Event should have name');
        assert.ok(typeof response.body[0].max_capacity === 'number', 'Event should have max_capacity');
        assert.ok(typeof response.body[0].registered_count === 'number', 'Event should have registered_count');
    });

    // Test 3: Get Logs
    await test('Fetch Logs - GET /api/logs', async () => {
        const response = await makeRequest('GET', '/logs');
        assert.strictEqual(response.status, 200, 'Expected status 200');
        assert.ok(Array.isArray(response.body), 'Expected array response');
    });

    // Test 4: Register for Event (Valid)
    await test('Register for Event - POST /api/register (Valid)', async () => {
        // First get events
        const eventsResponse = await makeRequest('GET', '/events');
        const eventId = eventsResponse.body[0].id;
        const initialCount = eventsResponse.body[0].registered_count;

        // Register
        const response = await makeRequest('POST', '/register', {
            event_id: eventId,
            attendee_note: 'Test registration'
        });

        assert.strictEqual(response.status, 201, 'Expected status 201');
        assert.ok(response.body.success === true, 'Expected success: true');
        assert.ok(response.body.registration_id, 'Expected registration_id in response');

        // Verify count increased
        const updatedResponse = await makeRequest('GET', '/events');
        const updatedCount = updatedResponse.body.find(e => e.id === eventId).registered_count;
        assert.strictEqual(updatedCount, initialCount + 1, 'Expected registered_count to increase by 1');
    });

    // Test 5: Register Without Event ID
    await test('Register - Missing event_id', async () => {
        const response = await makeRequest('POST', '/register', {
            attendee_note: 'Test'
        });
        assert.strictEqual(response.status, 400, 'Expected status 400');
        assert.ok(response.body.error, 'Expected error message');
    });

    // Test 6: Register for Non-existent Event
    await test('Register - Non-existent event', async () => {
        const response = await makeRequest('POST', '/register', {
            event_id: 99999,
            attendee_note: 'Test'
        });
        assert.strictEqual(response.status, 404, 'Expected status 404');
        assert.strictEqual(response.body.error, 'Event not found', 'Expected "Event not found" error');
    });

    // Test 7: Register with Empty Attendee Note
    await test('Register - Empty attendee note', async () => {
        const eventsResponse = await makeRequest('GET', '/events');
        const eventId = eventsResponse.body[0].id;

        const response = await makeRequest('POST', '/register', {
            event_id: eventId,
            attendee_note: ''
        });

        assert.strictEqual(response.status, 201, 'Expected status 201');
        
        // Check logs to verify default note was added
        const logsResponse = await makeRequest('GET', '/logs');
        const latestLog = logsResponse.body[0];
        assert.ok(latestLog.attendee_note, 'Expected attendee_note in log');
    });

    // Test 8: Check Logs Format
    await test('Logs - Response format', async () => {
        const response = await makeRequest('GET', '/logs');
        assert.strictEqual(response.status, 200, 'Expected status 200');
        
        if (response.body.length > 0) {
            const log = response.body[0];
            assert.ok(log.id, 'Log should have id');
            assert.ok(log.event_id, 'Log should have event_id');
            assert.ok(log.event_name, 'Log should have event_name');
            assert.ok(log.attendee_note, 'Log should have attendee_note');
            assert.ok(log.registered_at, 'Log should have registered_at timestamp');
        }
    });

    // Test 9: Verify Last 10 Limit
    await test('Logs - Limit to 10 records', async () => {
        const response = await makeRequest('GET', '/logs');
        assert.ok(response.body.length <= 10, 'Expected 10 or fewer logs');
    });

    // Test 10: Event Data Integrity
    await test('Events - Data integrity', async () => {
        const response = await makeRequest('GET', '/events');
        
        response.body.forEach(event => {
            assert.ok(event.id > 0, 'Event ID should be positive');
            assert.ok(event.max_capacity > 0, 'Max capacity should be positive');
            assert.ok(event.registered_count >= 0, 'Registered count should be non-negative');
            assert.ok(event.registered_count <= event.max_capacity, 'Registered count should not exceed capacity');
        });
    });

    // Test 11: Fetch Events - Empty Array Check
    await test('Events - Array structure', async () => {
        const response = await makeRequest('GET', '/events');
        assert.ok(Array.isArray(response.body), 'Response should be array');
        assert.ok(response.body.length >= 0, 'Array length should be >= 0');
    });

    // Test 12: Invalid Endpoint
    await test('Invalid endpoint - 404 error', async () => {
        const response = await makeRequest('GET', '/invalid');
        assert.strictEqual(response.status, 404, 'Expected status 404');
    });

    console.log('\n' + '='.repeat(60));
    console.log(`\n📊 Test Results:`);
    console.log(`   ✅ Passed: ${testsPassed}`);
    console.log(`   ❌ Failed: ${testsFailed}`);
    console.log(`   📈 Total: ${testsPassed + testsFailed}\n`);

    if (testsFailed === 0) {
        console.log('🎉 All tests passed!\n');
        process.exit(0);
    } else {
        console.log(`⚠️  ${testsFailed} test(s) failed!\n`);
        process.exit(1);
    }
}

// Wait for server to start then run tests
setTimeout(() => {
    runTests().catch(err => {
        console.error('\n❌ Test suite error:', err);
        process.exit(1);
    });
}, 2000);
