// npm run seed: carga solo si las colecciones de negocio están vacías.
// npm run seed -- --force: borra datos de negocio y recarga; conserva usuarios.
const mongoose = require('mongoose');
const Villain = require('../models/Villain');
const Lair = require('../models/Lair');
const Minion = require('../models/Minion');
const Device = require('../models/Device');
const catalog = require('./data/catalog');
const locations = require('./data/locations.json');

async function seed({ force = false } = {}) {
  const models = [Villain, Lair, Minion, Device];
  const counts = await Promise.all(models.map((model) => model.countDocuments()));
  if (counts.some(Boolean) && !force) {
    console.log('Ya hay datos de negocio. No se ha modificado nada. Para reemplazarlos: npm run seed -- --force (conserva usuarios).');
    return { skipped: true };
  }

  // Preparamos y validamos todo ANTES de borrar o escribir datos.
  const villains = [], lairs = [], minions = [], devices = [];
  const resourceNames = ['Rayo de los Calcetines Impares', 'Amplificador de Risas Malvadas', 'Generador de Niebla Dramática', 'Teletransportador de Bocadillos', 'Imán de Mandos a Distancia'];
  let position = 0;
  for (const [index, entry] of catalog.entries()) {
    const { lairs: names, ...data } = entry;
    const villain = new Villain(data);
    villains.push(villain);
    for (const [number, name] of names.entries()) {
      const place = locations[position++];
      const lair = new Lair({
        villain: villain._id, name,
        location: `${place.city} (${place.countryCode})`,
        latitude: place.latitude, longitude: place.longitude,
      });
      lairs.push(lair);
      minions.push(
        new Minion({ lair: lair._id, name: `Tuerca ${index + 1}.${number + 1}`, eyeCount: 2, expendable: true }),
        new Minion({ lair: lair._id, name: `Chispa ${index + 1}.${number + 1}`, eyeCount: 1, expendable: false }),
      );
      devices.push(new Device({
        lair: lair._id, name: resourceNames[(index + number) % resourceNames.length],
        status: ['Inactiva', 'Cargando', 'Lista'][(index + number) % 3],
        power: `${(number + 1) * 121} kilovatios`,
      }));
    }
  }
  await Promise.all([...villains, ...lairs, ...minions, ...devices].map((doc) => doc.validate()));
  if (force) await Promise.all(models.map((model) => model.deleteMany({})));
  // Referencias ObjectId explícitas: cada recurso pertenece a su guarida y villano.
  await Villain.insertMany(villains);
  await Lair.insertMany(lairs);
  await Minion.insertMany(minions);
  await Device.insertMany(devices);
  const result = { villains: villains.length, lairs: lairs.length, minions: minions.length, devices: devices.length };
  console.log(`Datos cargados: ${result.villains} villanos, ${result.lairs} guaridas, ${result.minions} esbirros y ${result.devices} máquinas.`);
  return result;
}

async function main() {
  if (!process.env.MONGODB_URI) throw new Error('Falta MONGODB_URI en el .env');
  const unknown = process.argv.slice(2).filter((arg) => arg !== '--force');
  if (unknown.length) throw new Error(`Opción desconocida: ${unknown.join(', ')}. Usa npm run seed o npm run seed -- --force.`);
  await mongoose.connect(process.env.MONGODB_URI);
  return seed({ force: process.argv.includes('--force') });
}
if (require.main === module) {
  main()
    .catch((err) => { console.error(err.message); process.exitCode = 1; })
    .finally(() => mongoose.disconnect());
}
module.exports = { seed };
