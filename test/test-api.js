/**
 * Quick test script to verify all API endpoints.
 * Run: node test/test-api.js
 */

const BASE = 'http://localhost:3000/api';

async function request(method, path, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json();
  return { status: res.status, data };
}

function log(label, result) {
  const icon = result.status < 400 ? '✅' : '❌';
  console.log(`${icon} [${result.status}] ${label}`);
  if (result.status >= 400) console.log('   ', JSON.stringify(result.data));
}

async function run() {
  console.log('\n=== EVENT BOOKING SYSTEM — API TEST ===\n');

  // 1. Register organizer
  let r = await request('POST', '/auth/register', {
    name: 'Test Organizer', email: 'organizer@test.com', password: 'pass123', role: 'organizer',
  });
  log('Register organizer', r);
  const orgToken = r.data?.data?.token;

  // 2. Register customer
  r = await request('POST', '/auth/register', {
    name: 'Test Customer', email: 'customer@test.com', password: 'pass123', role: 'customer',
  });
  log('Register customer', r);
  const custToken = r.data?.data?.token;

  // 3. Login organizer
  r = await request('POST', '/auth/login', { email: 'organizer@test.com', password: 'pass123' });
  log('Login organizer', r);

  // 4. Create event (as organizer)
  r = await request('POST', '/events', {
    title: 'Tech Conference 2026',
    description: 'Annual tech conference with workshops',
    date: '2026-06-15T09:00:00Z',
    location: 'Bangalore',
    totalTickets: 50,
    ticketPrice: 500,
  }, orgToken);
  log('Create event (organizer)', r);
  const eventId = r.data?.data?._id;

  // 5. Try create event as customer (should fail 403)
  r = await request('POST', '/events', {
    title: 'Hack', description: 'test', date: '2026-07-01T00:00:00Z',
    location: 'X', totalTickets: 1, ticketPrice: 0,
  }, custToken);
  log('Create event (customer → 403)', r);

  // 6. List events (as customer)
  r = await request('GET', '/events', null, custToken);
  log('List events (customer)', r);

  // 7. Get single event
  r = await request('GET', `/events/${eventId}`, null, custToken);
  log('Get event by ID', r);

  // 8. Book tickets (as customer)
  r = await request('POST', '/bookings', { eventId, ticketCount: 2 }, custToken);
  log('Book 2 tickets (customer)', r);
  const bookingId = r.data?.data?._id;

  // 9. Try book as organizer (should fail 403)
  r = await request('POST', '/bookings', { eventId, ticketCount: 1 }, orgToken);
  log('Book tickets (organizer → 403)', r);

  // 10. List my bookings (as customer)
  r = await request('GET', '/bookings', null, custToken);
  log('List my bookings (customer)', r);

  // 11. Update event (triggers notification job)
  r = await request('PUT', `/events/${eventId}`, { location: 'Mumbai' }, orgToken);
  log('Update event location (organizer)', r);

  // 12. Cancel booking (as customer)
  r = await request('DELETE', `/bookings/${bookingId}`, null, custToken);
  log('Cancel booking (customer)', r);

  // 13. Check available tickets restored
  r = await request('GET', `/events/${eventId}`, null, custToken);
  log('Verify tickets restored', r);
  console.log(`   Available tickets: ${r.data?.data?.availableTickets} (should be 50)`);

  // 14. Unauthenticated access (should fail 401)
  r = await request('GET', '/events');
  log('Unauthenticated access → 401', r);

  console.log('\n=== TEST COMPLETE ===\n');
}

run().catch(console.error);
