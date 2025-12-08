const mongoose = global.__mongoose || require('mongoose');
const LogoSchema = new mongoose.Schema({
  image: { type: Buffer, required: true },
  contentType: { type: String, required: true }
});
module.exports = mongoose.models.Logo || mongoose.model('Logo', LogoSchema);
