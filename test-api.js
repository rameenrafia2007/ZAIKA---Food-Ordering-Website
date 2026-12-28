// Quick automatic test of all CRUD endpoints. Run with:  npm test
// Uses a separate database (zaika_test) so your real data is not touched.
// It is created automatically on the first run.
process.env.DB_NAME = process.env.TEST_DB_NAME || 'zaika_test';
const assert = require('assert');
const app = require('./app');
const { pool, init } = require('./config/db');

(async () => {
  // start every test run with fresh tables
  await init();   // creates zaika_test if it does not exist yet
  await pool.query('DROP TABLE IF EXISTS orders, menu_items, users');
  await init();
})().then(() => {
const server = app.listen(0, async () => {
  const base = 'http://localhost:' + server.address().port;
  let cookie = '';

  async function call(method, url, body) {
    const res = await fetch(base + url, {
      method,
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: body ? JSON.stringify(body) : undefined,
      redirect: 'manual'
    });
    const sc = res.headers.get('set-cookie');
    if (sc) cookie = sc.split(';')[0];
    let data = null;
    try { data = await res.json(); } catch (e) {}
    return { status: res.status, data };
  }
  const ok = (name) => console.log('PASS  ' + name);

  try {
    let r = await call('GET', '/api/menu');
    assert.equal(r.status, 200); assert.equal(r.data.length, 8); ok('READ all menu items');

    r = await call('POST', '/api/menu', { name: 'Test', price: 100 });
    assert.equal(r.status, 401); ok('Create without login is blocked (401)');

    const login = await fetch(base + '/login', {
      method: 'POST', redirect: 'manual',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'username=ali&password=1234'
    });
    cookie = login.headers.get('set-cookie').split(';')[0];
    assert.equal(login.status, 302); ok('Login with a user from the database');

    r = await call('GET', '/api/auth/me');
    assert.equal(r.data.loggedIn, true); ok('Session info (/api/auth/me)');

    // registration (Lab 02 form saved in the database)
    const reg = { fullName: 'Test Customer', phone: '0300-1234567', email: 'test@example.com', branch: 'Attock', address: 'House 5, Main Road, Attock', password: 'abcd1234' };
    r = await call('POST', '/api/register', { ...reg, email: 'bad' });
    assert.equal(r.status, 400); ok('Register: bad email rejected (400)');
    r = await call('POST', '/api/register', reg);
    assert.equal(r.status, 201); ok('Register: new customer saved (201)');
    r = await call('POST', '/api/register', reg);
    assert.equal(r.status, 409); ok('Register: duplicate email rejected (409)');
    // log back in as ali
    const login2 = await fetch(base + '/login', { method: 'POST', redirect: 'manual',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'username=ali&password=1234' });
    cookie = login2.headers.get('set-cookie').split(';')[0];

    r = await call('POST', '/api/menu', { name: 'Zinger Burger', price: 550, category: 'Fast Food' });
    assert.equal(r.status, 201); const id = r.data.id; ok('CREATE menu item (id ' + id + ')');

    r = await call('POST', '/api/menu', { name: '', price: -5 });
    assert.equal(r.status, 400); ok('Validation rejects bad data (400)');

    r = await call('GET', '/api/menu/' + id);
    assert.equal(r.data.name, 'Zinger Burger'); ok('READ one menu item');

    r = await call('PUT', '/api/menu/' + id, { name: 'Zinger Burger', price: 600, category: 'Fast Food' });
    assert.equal(r.data.price, 600); ok('UPDATE menu item');

    r = await call('POST', '/api/orders', { menu_item_id: id, quantity: 2, address: 'Attock' });
    assert.equal(r.status, 201); assert.equal(r.data.total, 1200); const oid = r.data.id; ok('CREATE order (total 1200)');

    r = await call('PUT', '/api/orders/' + oid, { quantity: 3, address: 'Attock', status: 'Preparing' });
    assert.equal(r.data.total, 1800); assert.equal(r.data.status, 'Preparing'); ok('UPDATE order');

    r = await call('GET', '/api/orders');
    assert.equal(r.data.length, 1); ok('READ my orders');

    r = await call('DELETE', '/api/orders/' + oid);
    assert.equal(r.status, 200); ok('DELETE order');

    r = await call('DELETE', '/api/menu/' + id);
    assert.equal(r.status, 200);
    r = await call('GET', '/api/menu/' + id);
    assert.equal(r.status, 404); ok('DELETE menu item, then 404');

    console.log('\nAll tests passed');
  } catch (e) {
    console.error('FAIL', e.message); process.exitCode = 1;
  }
  server.close();
  await pool.end();
});
}).catch((e) => { console.error('Could not prepare test database:', e.message); process.exit(1); });
