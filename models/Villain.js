const mongoose = require('mongoose');
const { Schema } = mongoose;

const villainSchema = new Schema({
  name:      { type: String, required: true, trim: true },
  alias:     { type: String, required: true, trim: true },
  evilLevel: { type: Number, required: true, min: 0, validate: Number.isInteger },
  // URL opcional: los documentos antiguos continúan siendo válidos.
  imageUrl: {
    type: String, trim: true, default: '', maxlength: 2048,
    validate: {
      validator(value) {
        if (!value) return true;
        try {
          const url = new URL(value);
          return url.protocol === 'https:' && !url.username && !url.password;
        } catch { return false; }
      },
      message: 'La imagen debe ser una URL HTTPS válida y sin credenciales.'
    }
  },
  created:   { type: Date, default: Date.now }
});

module.exports = mongoose.model('Villain', villainSchema);
