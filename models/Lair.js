const mongoose = require('mongoose');
const { Schema } = mongoose;

// null significa «ubicación desconocida»; nunca suponemos que está en (0, 0).
function coordinate(min, max) {
  return {
    type: Number, default: null, min, max,
    set: (value) => value === null || typeof value === 'number' ? value : NaN,
    validate: (value) => value === null || Number.isFinite(value)
  };
}

const lairSchema = new Schema({
  villain:  { type: Schema.ObjectId, ref: 'Villain', required: true },
  name:     { type: String, required: true, trim: true },
  location: { type: String, trim: true },
  latitude: coordinate(-90, 90),
  longitude: coordinate(-180, 180)
});

// Exigimos la pareja completa, también al editar o eliminar coordenadas.
lairSchema.pre('validate', function () {
  if ((this.latitude == null) !== (this.longitude == null)) {
    this.invalidate('longitude', 'Indica latitud y longitud juntas, o ambas a null.');
  }
});

module.exports = mongoose.model('Lair', lairSchema);
