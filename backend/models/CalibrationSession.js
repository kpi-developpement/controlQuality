// backend/models/CalibrationSession.js — séance de calibrage en ligne (besoins V3)
// L'admin soumet un dossier + une grille à plusieurs évaluateurs (référents, CQ, formateurs,
// superviseurs) qui ont 24 h pour le calibrer. Chacun ne voit que son évaluation jusqu'à la
// publication par l'admin ; les pilotes ne voient jamais ces calibrages.
const mongoose = require("mongoose");

const CalibrationSessionSchema = new mongoose.Schema(
  {
    eps: { type: String, required: true, trim: true, maxlength: 120 }, // dossier évalué
    pilot: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    gridId: { type: mongoose.Schema.Types.ObjectId, ref: "Grid", required: true },
    callDate: { type: Date, default: null },
    callTime: { type: String, default: "" },
    callDirection: { type: String, enum: ["", "inbound", "outbound"], default: "" },
    instructions: { type: String, default: "", maxlength: 1000 },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    deadline: { type: Date, required: true },
    status: { type: String, enum: ["open", "published", "cancelled"], default: "open" },
    publishedAt: { type: Date, default: null },
    publishedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

CalibrationSessionSchema.index({ participants: 1, createdAt: -1 });
CalibrationSessionSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("CalibrationSession", CalibrationSessionSchema);
