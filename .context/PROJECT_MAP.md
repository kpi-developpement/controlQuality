# Project: controlQuality
_llm_extractor v3.0 · 2026-12-08 11:55 · 19 files · ~7,892 tokens_

> **How to read:** comments and import/using/package lines are stripped; files marked `[sig]` show signatures only: `{ … }` / `...` = body omitted; `[omitted]` = exists in the project but left out (token budget); `***` = redacted secret.

## Overview
**Stack:** React 18, Vite, Axios, Express, Mongoose, Socket.IO
**Files:** jsx 111, js 92, css 16, md 4, dockerfile 3, bash 2, yaml 2, json 2, html 1
**Manifests:**
- `Frontend/package.json` — scripts: dev=`vite --host 0.0.0.0` | build=`vite build` | lint=`eslint .` | preview=`vite preview --host 0.0.0.0 --port 5173` · deps: axios@1.7.9, docx@9.6.1, react@18.3.1, react-dom@18.3.1, react-icons@5.5.0, react-select@5.10.2, recharts@3.4.1, socket.io-client@4.7.5, xlsx@0.18.5 · devDeps: @eslint/js, @types/react, @types/react-dom, @vitejs/plugin-react, eslint, eslint-plugin-react-hooks, eslint-plugin-react-refresh, globals, vite
- `backend/package.json` — scripts: dev=`node server.js` | start=`node server.js` · deps: axios@1.7.9, bcryptjs@2.4.3, cors@2.8.5, dotenv@16.4.7, express@4.21.2, jsonwebtoken@***, mongoose@8.12.1, multer@1.4.5-lts.1, mysql2@3.22.5, nodemailer@6.9.16, socket.io@4.8.1, xlsx@0.18.5

### API endpoints
- **backend/routes/admin.routes.js**: GET /users · GET /pilots · POST /users · POST /pilots · POST /pilots/:id/trainings · PATCH /users/:id/cell · PATCH /users/:id/hierarchy · POST /users/bulk · GET /users/incomplete · PATCH /users/bulk-scope · POST /users/apply-cell-scope · PATCH /users/:id · DELETE /users/:id · GET /cells · POST /cells · PATCH /cells/:id · DELETE /cells/:id · GET /grids · POST /grids/duplicate · POST /grids · PATCH /grids/:id/items · PATCH /grids/:id · DELETE /grids/:id · GET /stats · GET /item-stats · GET /cq-stats · GET /evaluations/cq · GET /evaluations/management · GET /notifications · POST /notifications · GET io · DELETE /notifications/:id · DELETE /evaluations/:id · GET /audit · GET /health · GET startedAt · GET socketClients · POST /ai/chat · GET /config · PATCH /config · GET /supervision · GET socketClients · GET /users/:id/password
- **backend/routes/auth.routes.js**: POST /login · GET /ping · GET /me · PATCH /profile
- **backend/routes/calibrationSessions.routes.js**: GET io · GET /participants-options · GET / · POST / · GET /:id · POST /:id/publish · DELETE /:id
- **backend/routes/calls.routes.js**: GET /dates · GET / · GET /stream/:date/:filename
- **backend/routes/coaching.routes.js**: GET /filter-options · POST / · GET io · GET /mine · GET / · PATCH /:id · DELETE /:id · GET /my-coachings · POST /:id/acknowledge · GET io
- **backend/routes/cq.routes.js**: GET /pilots · GET /pilots/search · GET /stats
- **backend/routes/grid.routes.js**: GET /my · GET /names · GET /pending · GET /my-proposals · POST /propose · POST /:id/approve · POST /:id/reject · GET /:id
- **backend/routes/kpi.routes.js**: GET /summary · GET /dashboard · GET /breakdown · GET /cq-progress · GET /objectives-progress
- **backend/routes/management.routes.js**: GET /evaluations · POST /scores/:id/contest · GET io
- **backend/routes/notification.routes.js**: GET /mine · POST /:id/read · POST /read-all
- **backend/routes/powerbi.routes.js**: GET / · POST / · PUT /:id · DELETE /:id
- **backend/routes/referentials.routes.js**: GET /${path} · POST /${path} · PATCH /${path}/:id · DELETE /${path}/:id · GET /objectives · PUT /objectives · DELETE /objectives/:id · GET /targets · PUT /targets · DELETE /targets/:id · GET /settings · PUT /settings
- **backend/routes/samples.routes.js**: GET / · GET /batches · POST / · PATCH /:id · POST /:id/start · DELETE /:id
- **backend/routes/score.routes.js**: GET /check-eps · POST / · GET io · GET /evaluators · GET /stats · GET /mine · GET /me · GET / · GET /contested · GET /picking-calls · GET /picking-audio/:day/:file · GET /:id · PATCH /:id · GET io · POST /:id/contest · GET io · POST /:id/validate · GET io · DELETE /:id · POST /:id/arbitrate · GET io · GET io
- **backend/routes/training.routes.js**: POST /upload · GET /admin · GET /history/me · GET /stats/global · GET / · POST / · GET io · GET /:id · PATCH /:id · DELETE /:id · POST /:id/start · POST /:id/attempt · GET /:id/results
- **backend/routes/users.routes.js**: GET /evaluators
- **backend/server.js**: GET /

### Front routes
- pages: `/AdminDashboard` · `/AgentPerformance` · `/CQDashboard` · `/CallsPage` · `/Login` · `/ManagementDashboard` · `/PilotCoachingsPage` · `/PilotDashboard` · `/PilotEvaluations` · `/SupervisionDashboard` · `/TrainingPage` · `/admin/AdminAudit` · `/admin/AdminEvaluations` · `/admin/AdminHealth` · `/admin/AffectationFields` · `/admin/CoachingView` · `/admin/ContractTree` · `/admin/DashboardView` · `/admin/GridBrowser` · `/admin/GridDuplicate` · `/admin/GridsView` · `/admin/NotificationsView` · `/admin/ObjectivesEditor` · `/admin/PowerBIView` · `/admin/QualitySettingsView` · `/admin/UsersStructuresView` · `/admin/components/Card` · `/admin/components/EditScoreModal` · `/admin/components/FiltersBar` · `/admin/components/Pager` · `/admin/components/ScoresTable` · `/admin/components/StatsCards` · `/admin/components/exportXlsx` · `/cq/CQCoaching` · `/cq/CQEvaluations` · `/cq/CQGrids` · `/cq/CQHome` · `/cq/CQProgressView` · `/cq/CQSettings` · `/cq/ObjectivesProgress` · `/formateur/PilotOnboardingPage` · `/kpi/DashCards` · `/kpi/DashboardIndicators` · `/kpi/KpiDashboard` · `/management/MgmtCoaching` · `/management/MgmtEvaluations` · `/management/MgmtHome` · `/shared/CalibrationSessions` · `/shared/CalibrationsPage` · `/shared/ContestationsPage` · `/shared/EvaluationsList` · `/shared/NewEvaluationPage` · `/shared/PickingListPage` · `/shared/PickingPage` · `/shared/SamplesPage` · `/shared/TeamPage`

### Data models
Activity, AppSetting, AuditLog, CalibrationSession, Cell, ClosureCode, Coaching, Contract, EvaluationTarget, Grid, LoginEvent, Notification, PowerBIReport, Project, QualityObjective, Sample, Score, Training, User

## Structure
```
controlQuality/
  .github/workflows/ (1 files omitted)
  Frontend/
    src/
      components/ (28 files omitted)
      hooks/ (2 files omitted)
      pages/ (52 files omitted)
      styles/ (8 files omitted)
      theme/ (1 files omitted)
      toast/ (3 files omitted)
      ui/ (4 files omitted)
      utils/ (11 files omitted)
      App.jsx [sig]
      main.jsx
      … +5 files omitted
    README.md
    index.html
    Dockerfile [omitted]
    eslint.config.js [omitted]
    package.json [omitted]
    vite.config.js [omitted]
  backend/
    config/ (1 files omitted)
    controllers/
      gridController.js [sig]
    middleware/ (3 files omitted)
    models/ (19 files omitted)
    routes/
      auth.routes.js [sig]
      calibrationSessions.routes.js [sig]
      calls.routes.js [sig]
      cq.routes.js [sig]
      grid.routes.js [sig]
      management.routes.js [sig]
      notification.routes.js [sig]
      powerbi.routes.js [sig]
      referentials.routes.js [sig]
      training.routes.js [sig]
      users.routes.js [sig]
      … +5 files omitted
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
    tests/ (6 files omitted)
    utils/ (14 files omitted)
    server.js [sig]
    … +5 files omitted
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
import './styles/sidebar.css';
import './styles/v9.css';
import './styles/saas.css';
import './styles/grid.css';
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
app.use("/api/calibration-sessions", require("./routes/calibrationSessions.routes"));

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

### backend/routes/auth.routes.js · signatures only
```js
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const auth = require("../middleware/auth");
const LoginEvent = require("../models/LoginEvent");

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || process.env.SECRET;

router.post("/login", async (req, res) => { … });

router.get("/ping", auth, (req, res) => { … });

router.get("/me", auth, async (req, res) => { … });

router.patch("/profile", auth, async (req, res) => { … });

module.exports = router;
```

### backend/routes/calibrationSessions.routes.js · signatures only
```js
const express = require("express");
const mongoose = require("mongoose");
const auth = require("../middleware/auth");
const permit = require("../middleware/roles");
const CalibrationSession = require("../models/CalibrationSession");
const Score = require("../models/Score");
const User = require("../models/User");
const Grid = require("../models/Grid");
const Notification = require("../models/Notification");
const { sendMailLater } = require("../utils/mailer");
const { logAudit } = require("../utils/audit");

const router = express.Router();
router.use(auth);

const PARTICIPANT_ROLES = ["referent", "cq", "formateur", "superviseur"];
const DEFAULT_HOURS = 24;
const isId = (v) => mongoose.Types.ObjectId.isValid(String(v || ""));
const str = (v, max = 200) => String(v === undefined || v === null ? "" : v).trim().slice(0, max);
const me = (req) => String(req.user.id || req.user._id);
const DIR_LABEL = { inbound: "Entrant", outbound: "Sortant" };

router.param("id", (req, res, next, id) => ( … ));

async function notify(req, { userIds, title, message, sessionId }) { … }

function summarize(s, scores, viewerId, isAdmin) { … }

router.get("/participants-options", permit("admin"), async (_req, res) => { … });

router.get("/", permit("admin", ...PARTICIPANT_ROLES), async (req, res) => { … });

router.post("/", permit("admin"), async (req, res) => { … });

router.get("/:id", permit("admin", ...PARTICIPANT_ROLES), async (req, res) => { … });

router.post("/:id/publish", permit("admin"), async (req, res) => { … });

router.delete("/:id", permit("admin"), async (req, res) => { … });

module.exports = router;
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

### backend/routes/training.routes.js · signatures only
```js
const express = require("express");
const path = require("path");
const multer = require("multer");
const auth = require("../middleware/auth");
const permit = require("../middleware/roles");
const Training = require("../models/Training");
const Notification = require("../models/Notification");
const router = express.Router();
router.use(auth);

function parseDueDate(v) { … }

function parseTimeLimit(v) { … }
function uploadedPath(v) { … }
const QUIZ_GRACE_MS = 60 * 1000;

const storage = multer.diskStorage({
  destination: (req, file, cb) => { … },
  filename: (req, file, cb) => { … },
});
const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 },
  fileFilter: (req, file, cb) => { … },
});

function convertToPdf(filePath) { … }

router.post("/upload", permit("admin", "formateur"), upload.single("file"), async (req, res) => { … });

router.get("/admin", permit("admin", "formateur"), async (req, res) => { … });

router.get("/history/me", async (req, res) => { … });

router.get("/stats/global", permit("admin", "formateur"), async (req, res) => { … });

const { quizAttemptInfo: myAttemptInfo } = require("../utils/evalRules");
const isTrainingManager = (req) => ["admin", "formateur"].includes(req.user.role);

router.get("/", async (req, res) => { … });

router.post("/", permit("admin", "formateur"), async (req, res) => { … });

router.get("/:id", async (req, res) => { … });

router.patch("/:id", permit("admin", "formateur"), async (req, res) => { … });

router.delete("/:id", permit("admin"), async (req, res) => { … });

router.post("/:id/start", async (req, res) => { … });

router.post("/:id/attempt", async (req, res) => { … });

router.get("/:id/results", permit("admin", "formateur"), async (req, res) => { … });

module.exports = router;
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
- omitted (budget): 214 files — see `[omitted]` in Structure
