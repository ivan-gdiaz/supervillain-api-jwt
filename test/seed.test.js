const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { connect, disconnect } = require('./helpers');
const { seed } = require('../scripts/seed');
const Villain = require('../models/Villain');
const Lair = require('../models/Lair');
const Minion = require('../models/Minion');
const Device = require('../models/Device');
const User = require('../models/User');
const locations = require('../scripts/data/locations.json');
before(connect);
after(disconnect);

test('seed persiste 50 retratos distintos y 150 guaridas georreferenciadas con recursos vinculados', async () => {
  assert.deepEqual(await seed(), { villains: 50, lairs: 150, minions: 300, devices: 150 });
  const villains = await Villain.find().lean();
  const lairs = await Lair.find().lean();
  assert.equal(new Set(villains.map((v) => v.name)).size, 50);
  assert.equal(new Set(villains.map((v) => v.imageUrl)).size, 50);
  assert.equal(new Set(lairs.map((l) => l.name)).size, 150);
  const distribution = {};
  for (const villain of villains) {
    const count = lairs.filter((l) => String(l.villain) === String(villain._id)).length;
    assert.ok(count >= 1 && count <= 5);
    distribution[count] = (distribution[count] || 0) + 1;
    const image = new URL(villain.imageUrl);
    assert.equal(image.hostname, 'api.dicebear.com');
    assert.equal(image.searchParams.get('size'), '512');
  }
  assert.deepEqual(distribution, { 1: 10, 2: 10, 3: 10, 4: 10, 5: 10 });
  for (const lair of lairs) {
    assert.ok(locations.some((p) => p.latitude === lair.latitude && p.longitude === lair.longitude));
    assert.equal(await Minion.countDocuments({ lair: lair._id }), 2);
    assert.equal(await Device.countDocuments({ lair: lair._id }), 1);
  }
});

test('repetir seed conserva datos y cambios del usuario sin duplicar registros', async () => {
  const original = await Villain.findOne();
  original.alias = 'Alias editado por un estudiante';
  await original.save();
  assert.deepEqual(await seed(), { skipped: true });
  assert.equal(await Villain.countDocuments(), 50);
  assert.equal((await Villain.findById(original._id)).alias, original.alias);
  assert.equal(await Lair.countDocuments(), 150);
});

test('--force reemplaza datos de negocio y conserva usuarios; las referencias no quedan huérfanas', async () => {
  const user = await User.create({ username: 'conservar', password: 'Password_de_prueba_2026', email: 'seed@example.test' });
  const old = await Villain.findOne();
  await seed({ force: true });
  assert.ok(await User.findById(user._id));
  assert.equal(await Villain.findById(old._id), null);
  const ids = await Lair.distinct('_id');
  assert.equal(await Minion.countDocuments({ lair: { $nin: ids } }), 0);
  assert.equal(await Device.countDocuments({ lair: { $nin: ids } }), 0);
  assert.equal(await Villain.countDocuments(), 50);
  assert.equal(await Lair.countDocuments(), 150);
});
