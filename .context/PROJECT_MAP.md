# Project: controlQuality
_llm_extractor v3.0 · 2026-11-30 10:14 · 37 files · ~10,570 tokens_

> **How to read:** comments and import/using/package lines are stripped; files marked `[sig]` show signatures only: `{ … }` / `...` = body omitted; `[omitted]` = exists in the project but left out (token budget); `***` = redacted secret.

## Overview
**Stack:** React 18, Vite, Axios, Express, Mongoose, Socket.IO
**Files:** jsx 101, js 62, css 11, md 4, dockerfile 3, bash 2, yaml 2, json 2, html 1
**Manifests:**
- `Frontend/package.json` — scripts: dev=`vite --host 0.0.0.0` | build=`vite build` | lint=`eslint .` | preview=`vite preview --host 0.0.0.0 --port 5173` · deps: axios@1.7.9, docx@9.6.1, react@18.3.1, react-dom@18.3.1, react-icons@5.5.0, react-select@5.10.2, recharts@3.4.1, socket.io-client@4.7.5, xlsx@0.18.5 · devDeps: @eslint/js, @types/react, @types/react-dom, @vitejs/plugin-react, eslint, eslint-plugin-react-hooks, eslint-plugin-react-refresh, globals, vite
- `backend/package.json` — scripts: dev=`node server.js` | start=`node server.js` · deps: axios@1.7.9, bcryptjs@2.4.3, cors@2.8.5, dotenv@16.4.7, express@4.21.2, jsonwebtoken@***, mongoose@8.12.1, multer@1.4.5-lts.1, mysql2@3.22.5, socket.io@4.8.1, xlsx@0.18.5

### API endpoints
- **backend/routes/calls.routes.js**: GET /dates · GET / · GET /stream/:date/:filename
- **backend/routes/cq.routes.js**: GET /pilots · GET /pilots/search · GET /stats
- **backend/routes/grid.routes.js**: GET /my · GET /names · GET /pending · GET /my-proposals · POST /propose · POST /:id/approve · POST /:id/reject · GET /:id
- **backend/routes/management.routes.js**: GET /evaluations · POST /scores/:id/contest · GET io
- **backend/routes/notification.routes.js**: GET /mine · POST /:id/read · POST /read-all
- **backend/routes/powerbi.routes.js**: GET / · POST / · PUT /:id · DELETE /:id
- **backend/routes/referentials.routes.js**: GET /${path} · POST /${path} · PATCH /${path}/:id · DELETE /${path}/:id · GET /objectives · PUT /objectives · DELETE /objectives/:id · GET /targets · PUT /targets · DELETE /targets/:id · GET /settings · PUT /settings
- **backend/routes/samples.routes.js**: GET / · GET /batches · POST / · PATCH /:id · POST /:id/start · DELETE /:id
- **backend/routes/users.routes.js**: GET /evaluators
- **backend/server.js**: GET /

### Front routes
- pages: `/AdminDashboard` · `/AgentPerformance` · `/CQDashboard` · `/CallsPage` · `/Login` · `/ManagementDashboard` · `/PilotCoachingsPage` · `/PilotDashboard` · `/PilotEvaluations` · `/SupervisionDashboard` · `/TrainingPage` · `/admin/AdminAudit` · `/admin/AdminEvaluations` · `/admin/AdminHealth` · `/admin/CoachingView` · `/admin/ContractTree` · `/admin/DashboardView` · `/admin/GridBrowser` · `/admin/GridsView` · `/admin/NotificationsView` · `/admin/ObjectivesEditor` · `/admin/PowerBIView` · `/admin/QualitySettingsView` · `/admin/UsersStructuresView` · `/admin/components/Card` · `/admin/components/EditScoreModal` · `/admin/components/FiltersBar` · `/admin/components/Pager` · `/admin/components/ScoresTable` · `/admin/components/StatsCards` · `/admin/components/exportXlsx` · `/cq/CQCoaching` · `/cq/CQEvaluations` · `/cq/CQGrids` · `/cq/CQHome` · `/cq/CQProgressView` · `/cq/CQSettings` · `/cq/ObjectivesProgress` · `/formateur/PilotOnboardingPage` · `/kpi/DashboardIndicators` · `/kpi/KpiDashboard` · `/management/MgmtCoaching` · `/management/MgmtEvaluations` · `/management/MgmtHome` · `/shared/CalibrationsPage` · `/shared/ContestationsPage` · `/shared/EvaluationsList` · `/shared/NewEvaluationPage` · `/shared/PickingListPage` · `/shared/PickingPage` · `/shared/SamplesPage` · `/shared/TeamPage`

### Data models
Activity, AppSetting, AuditLog, Cell, ClosureCode, Contract, EvaluationTarget, LoginEvent, Notification, PowerBIReport, Project, Sample

## Structure
```
controlQuality/
  .github/workflows/ (1 files omitted)
  Frontend/
    src/
      components/
        ContextHelp.jsx [sig]
        … +21 files omitted
      hooks/
        useRealtimeScores.js [sig]
      pages/ (48 files omitted)
      styles/ (3 files omitted)
      theme/ (1 files omitted)
      toast/
        ToastProvider.jsx [sig]
        toast.css [omitted]
        toastBus.js [omitted]
      ui/ (4 files omitted)
      utils/ (6 files omitted)
      App.jsx [sig]
      main.jsx
      … +5 files omitted
    README.md
    eslint.config.js
    index.html
    vite.config.js
    Dockerfile [omitted]
    package.json [omitted]
  backend/
    config/
      recordings.js [sig]
    controllers/
      gridController.js [sig]
    middleware/
      authMiddleware.js [sig]
    models/
      Activity.js
      AppSetting.js
      AuditLog.js
      Cell.js
      ClosureCode.js
      Contract.js
      EvaluationTarget.js
      LoginEvent.js
      Notification.js
      PowerBIReport.js
      Project.js
      Sample.js
    routes/
      calls.routes.js [sig]
      cq.routes.js [sig]
      grid.routes.js [sig]
      management.routes.js [sig]
      notification.routes.js [sig]
      powerbi.routes.js [sig]
      referentials.routes.js [sig]
      samples.routes.js [sig]
      users.routes.js [sig]
    scripts/ (2 files omitted)
    src/
      components/ (7 files omitted)
      pages/ (23 files omitted)
      utils/ (1 files omitted)
      App.jsx [sig]
      main.jsx
      api.js [omitted]
      index.css [omitted]
      socket.js [omitted]
    tests/ (3 files omitted)
    utils/ (9 files omitted)
    server.js [sig]
    vite.config.js
    .env.example [omitted]
    Dockerfile [omitted]
    createAdmin.js [omitted]
    package.json [omitted]
  … +6 files omitted
```

## Files

### Frontend/README.md
```md
# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
```

### Frontend/eslint.config.js
```js
import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs['recommended-latest'],
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
    },
  },
])
```

### Frontend/index.html
```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/kyntus.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Kyntus CQ</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

### Frontend/vite.config.js
```js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173
  },
  preview: {
    host: true,
    port: 5173
  }
});
```

### Frontend/src/App.jsx · signatures only
```jsx
import React, { useEffect, useState } from "react";
import Login from "./pages/Login.jsx";
import CQDashboard from "./pages/CQDashboard.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import PilotDashboard from "./pages/PilotDashboard.jsx";
import PilotEvaluations from "./pages/PilotEvaluations.jsx";
import PilotCoachingsPage from "./pages/PilotCoachingsPage.jsx";
import ManagementDashboard from "./pages/ManagementDashboard.jsx";
import AgentPerformance from "./pages/AgentPerformance.jsx";
import TrainingPage from "./pages/TrainingPage.jsx";
import SupervisionDashboard from "./pages/SupervisionDashboard.jsx";
import ContestationsPage from "./pages/shared/ContestationsPage.jsx";
import TeamPage from "./pages/shared/TeamPage.jsx";
import DashboardIndicators from "./pages/kpi/DashboardIndicators.jsx";

import { ThemeProvider } from "./theme/theme.js";
import { ToastProvider } from "./toast/ToastProvider.jsx";
import AppShell from "./components/AppShell.jsx";
import { resetSocketAuth } from "./socket.js";
import {
  FiBarChart2,
  FiList,
  FiHeadphones,
  FiSettings,
  FiGrid,
  FiUsers,
  FiPlus,
  FiActivity,
  FiFileText,
  FiPhone,
  FiBookOpen,
  FiTarget,
  FiTrendingUp,
  FiLayers,
  FiSliders,
  FiPieChart,
  FiAlertTriangle,
  FiUserPlus,
  FiShare2,
} from "react-icons/fi";

function App() { … }

export default App;
```

### Frontend/src/main.jsx
```jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import './styles/luxe.css';
import './styles/polish.css';
import './styles/features.css';
import api from './api.js';
import { initRipple, attachNetworkProgress, initCardGlow } from './ui/motion.js';
import { initPerf } from './ui/perf.js';

try {
  const t = localStorage.getItem('theme');
  if (t === 'dark' || t === 'light') document.documentElement.classList.add(t);
} catch {  }

initPerf();
initRipple();
initCardGlow();
attachNetworkProgress(api);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
```

### Frontend/src/components/ContextHelp.jsx · signatures only
```jsx
import React, { useMemo } from "react";
import "./contextHelp.css";

const HELP = {
  new_evaluation: {
    title: "Créer / modifier une évaluation",
    bullets: [
      "Renseigne les informations, puis complète les critères.",
      "La conformité est calculée en temps réel.",
    ],
    shortcuts: [
      { k: "Ctrl + Entrée", v: "Créer / enregistrer" },
      { k: "Échap", v: "Fermer un modal" },
    ],
  },
  cq_evaluations: {
    title: "Mes évaluations (CQ)",
    bullets: [
      "Utilise les filtres pour cibler la période et l’agent.",
      "Traite les contestations via le filtre “Contestées”.",
    ],
    shortcuts: [
      { k: "Ctrl + E", v: "Exporter Excel" },
    ],
  },
  mgmt_evaluations: {
    title: "Évaluations (Management)",
    bullets: [
      "Conteste une évaluation pour demander une réévaluation au CQ.",
    ],
    shortcuts: [
      { k: "Ctrl + E", v: "Exporter Excel" },
    ],
  },
  admin_audit: {
    title: "Audit log (Admin)",
    bullets: [
      "Traçabilité des actions sensibles (contestation, réévaluation, suppression).",
    ],
    shortcuts: [
      { k: "Ctrl + E", v: "Exporter" },
    ],
  },
  admin_health: {
    title: "Santé (Admin)",
    bullets: [
      "État API, MongoDB et Socket en temps réel.",
    ],
    shortcuts: [],
  },
};

export default function ContextHelp({ pageKey }) { … }
```

### Frontend/src/hooks/useRealtimeScores.js · signatures only
```js
import { useEffect, useRef } from "react";
import { getSocket } from "../socket.js";

export default function useRealtimeScores(onRefresh, { enabled = true } = {}) { … }
```

### Frontend/src/toast/ToastProvider.jsx · signatures only
```jsx
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import "./toast.css";
import { setToastApi } from "./toastBus";

const ToastContext = createContext(null);

let idSeq = 1;

export function ToastProvider({ children }) { … }

export function useToast() { … }
```

### backend/server.js · signatures only
```js
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const http = require("http");
const jwt = require("jsonwebtoken");
const path = require("path");
const fs = require("fs");
const { Server: SocketIOServer } = require("socket.io");

const User = require("./models/User");

const authRoutes = require("./routes/auth.routes");
const adminRoutes = require("./routes/admin.routes");
const scoreRoutes = require("./routes/score.routes");
const managementRoutes = require("./routes/management.routes");
const gridRoutes = require("./routes/grid.routes");
const cqRoutes = require("./routes/cq.routes");
const notificationRoutes = require("./routes/notification.routes");
const coachingRoutes = require("./routes/coaching.routes");
const usersRoutes = require("./routes/users.routes");
const trainingRoutes = require("./routes/training.routes");
const callsRoutes = require("./routes/calls.routes");

const app = express();
app.set("startedAt", new Date().toISOString());

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

app.disable("x-powered-by");

const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use("/uploads", express.static(uploadsDir, { maxAge: "7d", etag: true }));

app.get("/", (req, res) => { … });

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/scores", scoreRoutes);
app.use("/api/management", managementRoutes);
app.use("/api/grids", gridRoutes);
app.use("/api/cq", cqRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/coaching", coachingRoutes);
app.use("/api/powerbi", require("./routes/powerbi.routes"));
app.use("/api/users", usersRoutes);
app.use("/api/training", trainingRoutes);
app.use("/api/calls", callsRoutes);
app.use("/api/kpi", require("./routes/kpi.routes"));
app.use("/api/samples", require("./routes/samples.routes"));
app.use("/api/referentials", require("./routes/referentials.routes"));

const server = http.createServer(app);

let socketClients = 0;

const io = new SocketIOServer(server, {
  cors: { origin: "*", methods: ["GET", "POST", "PATCH", "DELETE"] },
});

app.set("io", io);
app.set("socketClients", () => socketClients);

io.on("connection", async (socket) => { … });

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/kcq";

mongoose
  .connect(MONGO_URI)
  .then(() => { … })
  .catch((err) => { … });

module.exports = app;
```

### backend/vite.config.js
```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
})
```

### backend/config/recordings.js · signatures only
```js
const mysql = require("mysql2/promise");

const RECORDINGS_MODE = (
  process.env.RECORDINGS_MODE || "mysql"
).toLowerCase();

const RECORDINGS_BASE_URL = (
  process.env.RECORDINGS_BASE_URL ||
  "http://enreg.kyntus.fr:8085"
).replace(/\/+$/, "");

const RECORDINGS_HTTP_USER =
  process.env.RECORDINGS_HTTP_USER || "";

const RECORDINGS_HTTP_PASS =
  process.env.RECORDINGS_HTTP_PASS || "";

const AUDIO_BASE_PATH =
  process.env.AUDIO_BASE_PATH ||
  process.env.PICKING_AUDIO_DIR ||
  "/app/audio_mails";

const DB_HOST = process.env.DB_HOST || "10.10.10.55";
const DB_PORT = Number(process.env.DB_PORT || 3306);
const DB_NAME =
  process.env.DB_NAME || "enregistrement_audio";
const DB_USER = process.env.DB_USER || "kpi";
const DB_PASSWORD = process.env.DB_PASSWORD || "";

let mysqlPool = null;

function isHttpMode() { … }

function isLocalMode() { … }

function isMysqlMode() { … }

function httpAuth() { … }

function getMysqlPool() { … }

module.exports = {
  RECORDINGS_MODE,
  RECORDINGS_BASE_URL,
  RECORDINGS_HTTP_USER,
  RECORDINGS_HTTP_PASS,
  AUDIO_BASE_PATH,

  DB_HOST,
  DB_PORT,
  DB_NAME,
  DB_USER,

  isHttpMode,
  isLocalMode,
  isMysqlMode,

  httpAuth,
  getMysqlPool,
};
```

### backend/controllers/gridController.js · signatures only
```js
const Grid = require("../models/gridModel");

const createGrid = async (req, res) => { … };

const getGrids = async (req, res) => { … };

const getGridById = async (req, res) => { … };

const updateGrid = async (req, res) => { … };

const deleteGrid = async (req, res) => { … };

const assignGrid = async (req, res) => { … };

const getAssignedGrids = async (req, res) => { … };

module.exports = {
  createGrid,
  getGrids,
  getGridById,
  updateGrid,
  deleteGrid,
  assignGrid,
  getAssignedGrids,
};
```

### backend/middleware/authMiddleware.js · signatures only
```js
const jwt = require("jsonwebtoken");
const User = require("../models/userModel");

const protect = async (req, res, next) => { … };

module.exports = { protect };
```

### backend/models/Activity.js
```js
const mongoose = require("mongoose");

const ActivitySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    contract: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: "", maxlength: 500 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

ActivitySchema.index({ contract: 1, name: 1 }, { unique: true });

module.exports = mongoose.model("Activity", ActivitySchema);
```

### backend/models/AppSetting.js
```js
const mongoose = require("mongoose");

const AppSettingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, trim: true },
    value: { type: mongoose.Schema.Types.Mixed, default: null },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AppSetting", AppSettingSchema);
```

### backend/models/AuditLog.js
```js
const mongoose = require("mongoose");

const AuditLogSchema = new mongoose.Schema(
  {
    action: { type: String, required: true, index: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    actorRole: { type: String, default: "" },
    targetType: { type: String, required: true, index: true },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    metadata: { type: Object, default: {} },
    ip: { type: String, default: "" },
    userAgent: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AuditLog", AuditLogSchema);
```

### backend/models/Cell.js
```js
const mongoose = require("mongoose");

const CellSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
    },
    project: { type: String, default: "", trim: true },
    contract: { type: String, default: "", trim: true },
    activity: { type: String, default: "", trim: true },
    active: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Cell", CellSchema);
```

### backend/models/ClosureCode.js
```js
const mongoose = require("mongoose");

const ClosureCodeSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, trim: true, maxlength: 120 },
    label: { type: String, default: "", trim: true, maxlength: 200 },
    contract: { type: String, default: "", trim: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

ClosureCodeSchema.index({ code: 1, contract: 1 }, { unique: true });

module.exports = mongoose.model("ClosureCode", ClosureCodeSchema);
```

### backend/models/Contract.js
```js
const mongoose = require("mongoose");

const ContractSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true, maxlength: 120 },
    project: { type: String, default: "", trim: true, maxlength: 120 },
    description: { type: String, default: "", maxlength: 500 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Contract", ContractSchema);
```

### backend/models/EvaluationTarget.js
```js
const mongoose = require("mongoose");

const EvaluationTargetSchema = new mongoose.Schema(
  {
    month: { type: String, required: true, match: /^\d{4}-\d{2}$/ },
    cell: { type: String, default: "", trim: true },
    project: { type: String, default: "", trim: true },
    contract: { type: String, default: "", trim: true },
    target: { type: Number, required: true, min: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

EvaluationTargetSchema.index({ month: 1, cell: 1, project: 1, contract: 1 }, { unique: true });

module.exports = mongoose.model("EvaluationTarget", EvaluationTargetSchema);
```

### backend/models/LoginEvent.js
```js
const mongoose = require("mongoose");

const LoginEventSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, default: "" },
    cell: { type: String, default: "" },
    project: { type: String, default: "" },
    contract: { type: String, default: "" },
    at: { type: Date, default: Date.now },
    ip: { type: String, default: "" },
    userAgent: { type: String, default: "" },
  },
  { versionKey: false }
);

LoginEventSchema.index({ at: -1 });
LoginEventSchema.index({ user: 1, at: -1 });

module.exports = mongoose.model("LoginEvent", LoginEventSchema);
```

### backend/models/Notification.js
```js
const mongoose = require("mongoose");

const NotificationSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["information", "notification", "alerte"], required: true },
    title: { type: String, default: "" },
    message: { type: String, required: true },

    targetAll: { type: Boolean, default: false },
    targetCells: { type: [String], default: [] },
    targetUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", default: [] }],

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

NotificationSchema.index({ targetAll: 1, createdAt: -1 });
NotificationSchema.index({ targetUsers: 1, createdAt: -1 });

module.exports = mongoose.model("Notification", NotificationSchema);
```

### backend/models/PowerBIReport.js
```js
const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  title: { type: String, required: true, maxlength: 120 },
  url: { type: String, required: true, maxlength: 6000 },
  pageName: { type: String, default: "", maxlength: 200 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });
module.exports = mongoose.model("PowerBIReport", schema);
```

### backend/models/Project.js
```js
const mongoose = require("mongoose");

const ProjectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true, maxlength: 120 },
    contract: { type: String, default: "", trim: true, maxlength: 120, index: true },
    description: { type: String, default: "", maxlength: 500 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Project", ProjectSchema);
```

### backend/models/Sample.js
```js
const mongoose = require("mongoose");

const SAMPLE_STATUSES = ["pending", "assigned", "in_progress", "standby", "done", "cancelled"];
const STANDBY_REASONS = ["", "blocked", "waiting_info", "audio_missing", "other"];

const SampleSchema = new mongoose.Schema(
  {
    batch: { type: String, default: "", trim: true, maxlength: 120 },

    eps: { type: String, default: "", trim: true },
    phone: { type: String, default: "" },
    callDate: { type: Date, default: null },
    callDirection: { type: String, enum: ["", "inbound", "outbound"], default: "" },
    audioDay: { type: String, default: "" },
    audioFile: { type: String, default: "" },
    callRef: { type: String, default: "" },

    pilot: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    gridId: { type: mongoose.Schema.Types.ObjectId, ref: "Grid", default: null },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },

    cell: { type: String, default: "" },
    project: { type: String, default: "" },
    contract: { type: String, default: "" },

    status: { type: String, enum: SAMPLE_STATUSES, default: "pending" },
    standbyReason: { type: String, enum: STANDBY_REASONS, default: "" },
    standbyComment: { type: String, default: "", maxlength: 1000 },
    dueDate: { type: Date, default: null },

    score: { type: mongoose.Schema.Types.ObjectId, ref: "Score", default: null },
    startedAt: { type: Date, default: null },
    doneAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

SampleSchema.index({ status: 1, createdAt: -1 });
SampleSchema.index({ assignedTo: 1, status: 1 });
SampleSchema.index({ cell: 1, contract: 1 });

const Sample = mongoose.model("Sample", SampleSchema);
Sample.STATUSES = SAMPLE_STATUSES;
Sample.STANDBY_REASONS = STANDBY_REASONS;
module.exports = Sample;
```

### backend/routes/calls.routes.js · signatures only
```js
const express = require("express");
const fs = require("fs");
const path = require("path");
const axios = require("axios");

const {
  RECORDINGS_BASE_URL,
  AUDIO_BASE_PATH,
  isHttpMode,
  httpAuth,
} = require("../config/recordings");

const router = express.Router();

const ALLOWED_EXTENSIONS = new Set([".mp3", ".wav", ".m4a", ".ogg", ".flac"]);

function isValidDateFolder(value) { … }

function parseAudioFilename(filename) { … }

async function httpGetDates() { … }

async function httpGetCalls(date, search) { … }

async function httpStreamCall(date, filename, req, res) { … }

function localGetDates() { … }

function localGetCalls(date, search) { … }

function localStreamCall(date, filename, req, res) { … }

router.get("/dates", async (req, res) => { … });

router.get("/", async (req, res) => { … });

router.get("/stream/:date/:filename", async (req, res) => { … });

module.exports = router;
```

### backend/routes/cq.routes.js · signatures only
```js
const express = require("express");
const mongoose = require("mongoose");

const Score = require("../models/Score");
const User = require("../models/User");

const auth = require("../middleware/auth");
const permit = require("../middleware/roles");

const router = express.Router();

router.use(auth);
router.use(permit("cq", "management", "formateur", "supervision", "admin", "superviseur", "referent", "cdp"));
const { getScope, userFilterForScope } = require("../utils/scope");

async function withScope(req, where) { … }

function computeAverageScore(scoreDoc) { … }

router.get("/pilots", async (req, res) => { … });

router.get("/pilots/search", async (req, res) => { … });

router.get("/stats", async (req, res) => { … });

module.exports = router;
```

### backend/routes/grid.routes.js · signatures only
```js
const express = require("express");
const auth = require("../middleware/auth");
const permit = require("../middleware/roles");
const User = require("../models/User");
const Grid = require("../models/Grid");

const router = express.Router();

const normalizeGridItems = (items) => { … };

router.get("/my", auth, async (req, res) => { … });

router.get("/names", auth, async (req, res) => { … });

router.get("/pending", auth, permit("admin"), async (req, res) => { … });

router.get("/my-proposals", auth, permit("cq", "formateur"), async (req, res) => { … });

router.post("/propose", auth, permit("cq", "formateur"), async (req, res) => { … });

router.post("/:id/approve", auth, permit("admin"), async (req, res) => { … });

router.post("/:id/reject", auth, permit("admin"), async (req, res) => { … });

router.get("/:id", auth, async (req, res) => { … });

module.exports = router;
```

### backend/routes/management.routes.js · signatures only
```js
const express = require("express");
const mongoose = require("mongoose");
const Score = require("../models/Score");
const User = require("../models/User");
const Notification = require("../models/Notification");
const { logAudit } = require("../utils/audit");
const auth = require("../middleware/auth");
const permit = require("../middleware/roles");
const { getScope, isPilotInScope } = require("../utils/scope");

const router = express.Router();

router.get(
  "/evaluations",
  auth,
  permit("management", "superviseur", "referent", "cdp"),
  async (req, res) => { … }
);

router.post(
  "/scores/:id/contest",
  auth,
  permit("management", "superviseur", "referent"),
  async (req, res) => { … }
);

module.exports = router;
```

### backend/routes/notification.routes.js · signatures only
```js
const express = require("express");
const mongoose = require("mongoose");
const auth = require("../middleware/auth");
const Notification = require("../models/Notification");
const User = require("../models/User");

const router = express.Router();
router.use(auth);

router.get("/mine", async (req, res) => { … });

router.post("/:id/read", async (req, res) => { … });

router.post("/read-all", async (req, res) => { … });

module.exports = router;
```

### backend/routes/powerbi.routes.js · signatures only
```js
const router = require("express").Router();
const mongoose = require("mongoose");
const auth = require("../middleware/auth");
const permit = require("../middleware/roles");
const Report = require("../models/PowerBIReport");
const { normalizeReport } = require("../utils/powerbi");
router.use(auth, permit("admin"));
router.get("/", async (req, res) => { … });
function validate(req, res, next) { … }
router.post("/", validate, async (req, res) => { … });
router.param("id", (req, res, next, id) => { … });
router.put("/:id", validate, async (req, res) => { … });
router.delete("/:id", async (req, res) => { … });
module.exports = router;
```

### backend/routes/referentials.routes.js · signatures only
```js
const express = require("express");
const mongoose = require("mongoose");
const auth = require("../middleware/auth");
const permit = require("../middleware/roles");
const Project = require("../models/Project");
const Contract = require("../models/Contract");
const ClosureCode = require("../models/ClosureCode");
const EvaluationTarget = require("../models/EvaluationTarget");
const QualityObjective = require("../models/QualityObjective");
const Cell = require("../models/Cell");
const Activity = require("../models/Activity");
const { getSettings, updateSettings, DEFAULTS } = require("../utils/settings");
const { logAudit } = require("../utils/audit");

const router = express.Router();
router.use(auth);

const READERS = ["admin", "cq", "management", "formateur", "supervision", "superviseur", "referent", "cdp"];
const str = (v, max = 200) => String(v === undefined || v === null ? "" : v).trim().slice(0, max);

router.param("id", (req, res, next, id) => { … });

function handleError(res, err, fallback) { … }

function crud(path, Model, { build, sort, before, validate, after }) { … }

function requireName(v) { … }

async function requireContract(v) { … }

let projectsBackfilled = null;
function backfillProjectContracts() { … }

crud("projects", Project, {
  sort: { contract: 1, name: 1 },
  before: backfillProjectContracts,
  validate: async (o, isNew) => { … },
  build: (b, isNew) => { … },
});

crud("contracts", Contract, {
  sort: { name: 1 },
  after: async (doc, body) => { … },
  build: (b, isNew) => { … },
});

crud("activities", Activity, {
  sort: { contract: 1, name: 1 },
  validate: async (o, isNew) => { … },
  build: (b, isNew) => { … },
});

crud("closure-codes", ClosureCode, {
  sort: { code: 1 },
  build: (b, isNew) => { … },
});

function cleanCounts(raw) { … }

router.get("/objectives", permit(...READERS), async (req, res) => { … });

router.put("/objectives", permit("admin"), async (req, res) => { … });

router.delete("/objectives/:id", permit("admin"), async (req, res) => { … });

router.get("/targets", permit(...READERS), async (req, res) => { … });

router.put("/targets", permit("admin"), async (req, res) => { … });

router.delete("/targets/:id", permit("admin"), async (req, res) => { … });

router.get("/settings", permit(...READERS, "pilote"), async (req, res) => { … });

router.put("/settings", permit("admin"), async (req, res) => { … });

module.exports = router;
```

### backend/routes/samples.routes.js · signatures only
```js
const express = require("express");
const mongoose = require("mongoose");
const auth = require("../middleware/auth");
const permit = require("../middleware/roles");
const Sample = require("../models/Sample");
const User = require("../models/User");
const Cell = require("../models/Cell");
const Grid = require("../models/Grid");
const { dateRange } = require("../utils/dateRange");
const { normalizeDirection } = require("../utils/evalTypes");
const { getScope, sampleFilterForScope, isPilotInScope, matchesScopeFields, DENY } = require("../utils/scope");
const { getSetting } = require("../utils/settings");
const { logAudit } = require("../utils/audit");

const router = express.Router();
router.use(auth);

const READERS = ["admin", "cq", "formateur", "management", "supervision", "superviseur", "cdp"];
const WRITERS = ["admin", "cq", "formateur", "management", "cdp"];
const isId = (v) => !!v && mongoose.Types.ObjectId.isValid(String(v));
const str = (v, max = 200) => String(v === undefined || v === null ? "" : v).trim().slice(0, max);
const csv = (v) => ( … );
const escapeRx = (v) => String(v).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function sampleInScope(scope, s) { … }

async function perimeterFor(pilotId, cellName) { … }

async function validAssignee(id) { … }

const populateSample = (q) =>
  q.populate("pilot", "name cell")
    .populate("assignedTo", "name role")
    .populate("gridId", "name gridType usage")
    .populate("score", "createdAt evaluator closureCode")
    .populate("createdBy", "name");

async function buildQuery(req, { withStatus = true } = {}) { … }

router.get("/", permit(...READERS), async (req, res) => { … });

router.get("/batches", permit(...READERS), async (req, res) => { … });

router.post("/", permit(...WRITERS), async (req, res) => { … });

async function loadForWrite(req, res) { … }

router.patch("/:id", permit(...WRITERS), async (req, res) => { … });

router.post("/:id/start", permit(...WRITERS), async (req, res) => { … });

router.delete("/:id", permit(...WRITERS), async (req, res) => { … });

module.exports = router;
module.exports._test = { sampleInScope };
```

### backend/routes/users.routes.js · signatures only
```js
const express = require("express");

const User = require("../models/User");
const auth = require("../middleware/auth");
const permit = require("../middleware/roles");

const router = express.Router();

router.use(auth);

router.get(
  "/evaluators",
  permit("management", "admin", "cq", "formateur", "supervision", "superviseur", "referent", "cdp"),
  async (req, res) => { … }
);

module.exports = router;
```

### backend/src/App.jsx · signatures only
```jsx
import React, { useEffect, useState } from "react";
import Login from "./pages/Login.jsx";
import CQDashboard from "./pages/CQDashboard.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import PilotDashboard from "./pages/PilotDashboard.jsx";
import ManagementDashboard from "./pages/ManagementDashboard.jsx";

import { ThemeProvider } from "./theme/theme.js";
import AppShell from "./components/AppShell.jsx";
import { resetSocketAuth } from "./socket.js";
import {
  FiBarChart2,
  FiList,
  FiHeadphones,
  FiSettings,
  FiGrid,
  FiUsers,
  FiPlus,
} from "react-icons/fi";

function App() { … }

export default App;
```

### backend/src/main.jsx
```jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
```
## Not included
- omitted (budget): 151 files — see `[omitted]` in Structure
