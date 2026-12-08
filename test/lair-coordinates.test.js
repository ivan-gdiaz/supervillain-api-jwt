const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { connect, disconnect, authenticate } = require('./helpers');
const app = require('../app');
const Lair = require('../models/Lair');
let token, base, villainId;
before(async () => {
  await connect();
  token = await authenticate(app);
  const r = await request(app).post('/api/villains').set('Authorization', `Bearer ${token}`)
    .send({ name: 'Cartógrafo', alias: 'Sin norte', evilLevel: 5000 });
  villainId = r.body.data._id;
  base = `/api/villains/${villainId}/lairs`;
});
after(disconnect);
const api = (method, path) => request(app)[method](path).set('Authorization', `Bearer ${token}`);

test('guaridas antiguas sin coordenadas siguen siendo válidas', async () => {
  // Insert directo simula un documento creado antes de ampliar el esquema.
  const old = await Lair.collection.insertOne({ villain: new (require('mongoose').Types.ObjectId)(villainId), name: 'Archivo antiguo', location: 'La Luna' });
  const r = await api('get', `${base}/${old.insertedId}`);
  assert.equal(r.status, 200);
  assert.equal(r.body.latitude, null);
  assert.equal(r.body.longitude, null);
  assert.equal((await api('put', `${base}/${old.insertedId}`).send({ name: 'Archivo conservado' })).status, 200);
});

test('POST persiste coordenadas y GET las devuelve sin perder ceros', async () => {
  const r = await api('post', base).send({ name: 'Origen', latitude: 0, longitude: 0 });
  assert.equal(r.status, 201);
  const stored = await Lair.findById(r.body.data._id).lean();
  assert.equal(stored.latitude, 0);
  assert.equal(stored.longitude, 0);
  const read = await api('get', `${base}/${stored._id}`);
  assert.equal(read.body.latitude, 0);
  assert.equal(read.body.longitude, 0);
});

test('rangos, tipos y parejas incompletas se rechazan con 400', async () => {
  for (const coordinates of [
    { latitude: 91, longitude: 0 }, { latitude: -91, longitude: 0 },
    { latitude: 0, longitude: 181 }, { latitude: 0, longitude: -181 },
    { latitude: 1 }, { longitude: 1 }, { latitude: null, longitude: 1 },
    { latitude: '', longitude: '' }, { latitude: true, longitude: 1 },
    { latitude: '40.1', longitude: -3 }, { latitude: {}, longitude: 0 }
  ]) {
    assert.equal((await api('post', base).send({ name: 'Inválida', ...coordinates })).status, 400, JSON.stringify(coordinates));
  }
  for (const latitude of [Infinity, -Infinity, NaN]) {
    await assert.rejects(new Lair({ villain: villainId, name: 'No finita', latitude, longitude: 0 }).validate());
  }
});

test('PUT añade, modifica y borra la pareja; un fallo no altera MongoDB', async () => {
  const created = await api('post', base).send({ name: 'Mazmorra' });
  const url = `${base}/${created.body.data._id}`;
  assert.equal((await api('put', url).send({ latitude: -90, longitude: 180 })).status, 200);
  assert.equal((await api('put', url).send({ latitude: 90, longitude: -180 })).status, 200);
  assert.equal((await api('put', url).send({ latitude: null })).status, 400);
  assert.equal((await api('get', url)).body.latitude, 90);
  assert.equal((await api('put', url).send({ latitude: 40.1 })).status, 200);
  assert.equal((await api('get', url)).body.longitude, -180);
  assert.equal((await api('put', url).send({ latitude: null, longitude: null })).status, 200);
  assert.equal((await api('get', url)).body.latitude, null);
});

test('escritura de coordenadas sigue requiriendo JWT', async () => {
  assert.equal((await request(app).post(base).send({ name: 'Intrusa', latitude: 1, longitude: 2 })).status, 401);
});
