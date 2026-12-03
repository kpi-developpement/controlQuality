import React from "react";
import PowerBIView from "./admin/PowerBIView.jsx";
import CoachingView from "./admin/CoachingView.jsx";
import UsersStructuresView from "./admin/UsersStructuresView.jsx";
import GridsView from "./admin/GridsView.jsx";
import NotificationsView from "./admin/NotificationsView.jsx";
import AdminHealth from "./admin/AdminHealth.jsx";
import AdminAudit from "./admin/AdminAudit.jsx";
import EvaluationsList from "./shared/EvaluationsList.jsx";
import TrainingPage from "./TrainingPage.jsx";
import CalibrationsPage from "./shared/CalibrationsPage.jsx";
import PickingPage from "./shared/PickingPage.jsx";
import KpiDashboard from "./kpi/KpiDashboard.jsx";
import DashboardIndicators from "./kpi/DashboardIndicators.jsx";
import CQProgressView from "./cq/CQProgressView.jsx";
import QualitySettingsView from "./admin/QualitySettingsView.jsx";
import Ico from "../ui/Ico.jsx";
import NewEvaluationPage from "./shared/NewEvaluationPage.jsx";

/** En-tête commun pour les vues admin qui n'en avaient pas. */
function Frame({ icon, title, subtitle, children }) {
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="page-title"><Ico n={icon} /> {title}</div>
          {subtitle ? <div>{subtitle}</div> : null}
        </div>
      </div>
      {children}
    </div>
  );
}

export default function AdminDashboard({ controlledTab, editScoreId = "" }) {
  const tab = controlledTab || "dashboard";
  if (tab === "calibration_new") return <NewEvaluationPage key="calibration_new" title="Nouveau calibrage" mode="calibration" />;
  if (tab === "new") return <NewEvaluationPage key={editScoreId || "new"} title={editScoreId ? "Modifier l'évaluation" : "Nouvelle évaluation"} editScoreId={editScoreId} />;
  if (tab === "powerbi") return <PowerBIView />;
  // Contrat Orange
  if (tab === "calibrations") return <CalibrationsPage />;
  if (tab === "samples") return <PickingPage />;
  if (tab === "kpi") return <KpiDashboard />;
  if (tab === "cqprogress") return <CQProgressView />;
  if (tab === "quality") return <Frame icon="settings" title="Paramètres qualité" subtitle="Contrôle d'accès, profils, codes de clôture et définitions des indicateurs."><QualitySettingsView /></Frame>;
  if (tab === "coaching") return <CoachingView />;
  if (tab === "grids") return <Frame icon="grid" title="Grilles d'évaluation" subtitle="Création, paramétrage et validation des grilles."><GridsView /></Frame>;
  if (tab === "notifications") return <Frame icon="bell" title="Notifications" subtitle="Messages envoyés aux équipes, cellules ou utilisateurs."><NotificationsView /></Frame>;
  if (tab === "health") return <AdminHealth />;
  if (tab === "audit") return <AdminAudit />;
  if (tab === "training") return <TrainingPage />;
  if (tab === "settings") return <Frame icon="users" title="Utilisateurs & structures" subtitle="Collaborateurs, contrats, projets, cellules et équipes."><UsersStructuresView /></Frame>;
  if (tab === "evaluations") return <Frame icon="clipboard" title="Évaluations" subtitle="Toutes les évaluations CQ et Management dans un seul tableau, avec filtres et exports."><EvaluationsList role="admin" embedded /></Frame>;
  // Tableau de bord : indicateurs qualité intégrés (filtres, affichage selon le rôle)
  return <DashboardIndicators role="admin" />;
}
