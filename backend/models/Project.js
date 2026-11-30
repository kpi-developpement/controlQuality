// backend/models/Project.js — référentiel des projets (contrat Orange)
const mongoose = require("mongoose");

const ProjectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true, maxlength: 120 },
    // Contrat parent (nom) : un projet appartient toujours à un contrat (Contrat → Projets / Activités)
    contract: { type: String, default: "", trim: true, maxlength: 120, index: true },
    description: { type: String, default: "", maxlength: 500 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Project", ProjectSchema);
