const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { connect, disconnect, authenticate } = require('./helpers');
const app = require('../app');
const Villain = require('../models/Villain');
let token;
before(async () => { await connect(); token = await authenticate(app); });
after(disconnect);
const api = (method, path) => request(app)[method](path).set('Authorization', `Bearer ${token}`);
const data = { name: 'Villano ilustrado', alias: 'El Retrato', evilLevel: 42 };
const imageUrl = require('../scripts/data/catalog')[0].imageUrl;

test('API persiste la imagen al crear, listar, consultar, modificar y borrar su enlace', async () => {
  const created = await api('post', '/api/villains').send({ ...data, imageUrl }).expect(201);
  const id = created.body.data._id;
  assert.equal((await Villain.findById(id)).imageUrl, imageUrl);
  const list = await request(app).get('/api/villains').expect(200);
  assert.equal(list.body.data.find((v) => v._id === id).imageUrl, imageUrl);
  assert.equal((await api('get', `/api/villains/${id}`).expect(200)).body.imageUrl, imageUrl);
  const next = imageUrl.replace('villain-01', 'villain-02');
  await api('put', `/api/villains/${id}`).send({ imageUrl: next }).expect(200);
  assert.equal((await Villain.findById(id)).imageUrl, next);
  await api('put', `/api/villains/${id}`).send({ imageUrl: '' }).expect(200);
  assert.equal((await Villain.findById(id)).imageUrl, '');
});

test('URL inválida o insegura se rechaza y el JWT sigue siendo obligatorio', async () => {
  for (const imageUrl of ['javascript:alert(1)', 'data:image/svg+xml,test', 'http://example.test/a.png', 'no-es-url', 'https://user:pass@example.test/a.png']) {
    await api('post', '/api/villains').send({ ...data, imageUrl }).expect(400);
  }
  await request(app).post('/api/villains').send({ ...data, imageUrl }).expect(401);
});

test('documentos antiguos sin imagen siguen siendo consultables y editables', async () => {
  const old = await Villain.collection.insertOne(data);
  assert.equal((await api('get', `/api/villains/${old.insertedId}`).expect(200)).body.imageUrl, '');
  await api('put', `/api/villains/${old.insertedId}`).send({ alias: 'Actualizado' }).expect(200);
});
