import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, Download, Plus } from "lucide-react";
import { siteService } from "../../services/siteService";
import { CreateMeshOrderPayload, MeshDashboard, MeshLot, MeshPlan, meshService } from "../../services/meshService";
import PanelTypeCards from "../../Components/Mesh/PanelTypeCards";
import BudgetCard from "../../Components/Mesh/BudgetCard";
import OrdersCard from "../../Components/Mesh/OrdersCard";
import MeshPlanList from "../../Components/Mesh/MeshPlanList";
import OrderFormModal from "../../Components/Mesh/OrderFormModal";
import { coverageChip, euro, perTonne, signedTonnes, tonnes } from "../../Components/Mesh/format";

// Export des plans TS au format CSV (s'ouvre directement dans Excel)
const exportPlansCsv = (plans: MeshPlan[], lot: MeshLot) => {
  const number = (value: number | null, decimals = 2) =>
    value === null ? "" : value.toLocaleString("fr-FR", { maximumFractionDigits: decimals, useGrouping: false });
  const header = ["Plan", "Référence", "Poids (T)", "Panneaux", "Achat (€)", "Pose (€)", "Posés", "Total panneaux", "Statut"];
  const rows = plans.map((plan) => [
    plan.name,
    plan.reference,
    number(plan.weight, 3),
    plan.items.map((i) => `${i.quantity} × ${i.code} (${coverageChip[i.coverage].label})`).join(", "),
    number(plan.weight === null ? null : plan.weight * lot.purchaseUnitPrice),
    number(plan.weight === null ? null : plan.weight * lot.laborUnitPrice),
    plan.posed,
    plan.panels,
    plan.toComplete ? "À compléter" : plan.ordered ? "Commandé" : "Non commandé",
  ]);
  const csv = [header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(";"))
    .join("\r\n");

  // Le BOM permet à Excel de lire correctement les accents
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "suivi-armature-ts.csv";
  link.click();
  URL.revokeObjectURL(url);
};

export default function DashboardArmatureTs() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [chantierName, setChantierName] = useState("Chantier");
  const [data, setData] = useState<MeshDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // null : modale fermée ; sinon quantités pré-remplies
  const [orderDraft, setOrderDraft] = useState<Record<string, number> | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    siteService
      .getSite(id)
      .then((site) => {
        if (active) setChantierName(site.name);
      })
      .catch((err) => console.error("Erreur lors du chargement du chantier:", err));
    meshService
      .getDashboard(id)
      .then((dashboard) => {
        if (active) setData(dashboard);
      })
      .catch((err: Error) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const reload = useCallback(async () => {
    if (!id) return;
    setData(await meshService.getDashboard(id));
  }, [id]);

  const toOrder = useMemo(() => (data?.panelTypes ?? []).filter((t) => t.toOrder > 0), [data]);

  const budget = useMemo(() => {
    if (!data?.lot) return null;
    // Prévisionnel : poids connu des plans entièrement couverts par les commandes
    const plannedWeight = data.plans
      .filter((p) => p.ordered && p.weight !== null)
      .reduce((sum, p) => sum + (p.weight ?? 0), 0);
    const orderedWeight = data.orders.reduce((sum, o) => sum + o.weight, 0);
    const orderedPurchase = data.orders.reduce((sum, o) => sum + o.purchaseAmount, 0);
    return { plannedWeight, orderedWeight, orderedPurchase };
  }, [data]);

  const handleCreateOrder = async (payload: CreateMeshOrderPayload) => {
    if (!id) return;
    await meshService.createOrder(id, payload);
    await reload();
    setOrderDraft(null);
  };

  const handleSaveStock = async (panelTypeId: string, realStock: number | null) => {
    if (!id) return;
    await meshService.updatePanelStock(id, panelTypeId, realStock);
    setData((current) =>
      current && {
        ...current,
        panelTypes: current.panelTypes.map((t) => (t.id === panelTypeId ? { ...t, realStock } : t)),
      },
    );
  };

  const breadcrumb = (
    <nav className="mb-2 flex items-center gap-2 text-sm" aria-label="Breadcrumb">
      <button
        onClick={() => navigate("/dashboard")}
        className="text-gray-700 hover:text-orange-500 font-medium transition-colors"
      >
        Tous les chantiers
      </button>
      <span className="text-gray-400">/</span>
      <button
        onClick={() => navigate(`/dashboard/${id}`)}
        className="text-gray-700 hover:text-orange-500 font-medium transition-colors"
      >
        {chantierName}
      </button>
      <span className="text-gray-400">/</span>
      <span className="text-gray-900 font-semibold">Armature TS</span>
    </nav>
  );

  if (loading || error || !data || !data.lot || !budget) {
    return (
      <div className="min-h-screen bg-gray-100 p-8" role="main">
        {breadcrumb}
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Armature TS — treillis soudés</h1>
        <div className="mt-6 bg-white rounded-2xl shadow-sm p-8 text-center text-sm">
          {loading ? (
            <p className="text-gray-500">Chargement du lot armature TS…</p>
          ) : error ? (
            <p className="font-medium text-red-700">Impossible de charger le lot armature TS : {error}</p>
          ) : (
            <p className="text-gray-600">Aucun lot armature TS n'est encore défini pour ce chantier.</p>
          )}
        </div>
      </div>
    );
  }

  const { lot, orders, plans, panelTypes } = data;
  const missingPanels = toOrder.reduce((sum, t) => sum + t.toOrder, 0);
  const lastOrder = orders[orders.length - 1];
  const weightGap = budget.orderedWeight - budget.plannedWeight;

  return (
    <div className="min-h-screen bg-gray-100 p-8 flex flex-col gap-6" role="main">
      {/* En-tête */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {breadcrumb}
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Armature TS — treillis soudés</h1>
          <p className="text-sm text-gray-600 mt-1">
            Achat {lot.supplier} {euro(lot.marketWeight * lot.purchaseUnitPrice)} · {perTonne(lot.purchaseUnitPrice)} ·
            Pose {lot.subcontractor} {euro(lot.marketWeight * lot.laborUnitPrice)} · {perTonne(lot.laborUnitPrice)} ·{" "}
            {tonnes(lot.marketWeight)} au marché
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => exportPlansCsv(plans, lot)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-800 text-sm font-semibold transition-colors"
          >
            <Download className="w-4 h-4" aria-hidden="true" /> Exporter Excel
          </button>
          <button
            onClick={() => setOrderDraft({})}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" /> Nouvelle commande
          </button>
        </div>
      </div>

      {/* Alerte : panneaux manquants pour couvrir les plans */}
      {missingPanels > 0 && (
        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-red-200 bg-red-50 px-5 py-3" role="alert">
          <AlertTriangle className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-red-700">
              {missingPanels} panneau{missingPanels > 1 ? "x restent" : " reste"} à commander pour couvrir les plans
            </p>
            <p className="text-xs text-red-700">
              {toOrder.map((t) => `${t.toOrder} ${t.code}`).join(" · ")}
              {lastOrder &&
                (orders.length > 1
                  ? " — les commandes passées ne couvrent pas tout le besoin."
                  : ` — la commande ${lastOrder.reference} ne couvre pas tout le besoin.`)}
            </p>
          </div>
          <button
            onClick={() => setOrderDraft(Object.fromEntries(toOrder.map((t) => [t.id, t.toOrder])))}
            className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 transition-colors"
          >
            Préparer la commande
          </button>
        </div>
      )}

      <PanelTypeCards panelTypes={panelTypes} onSaveStock={handleSaveStock} />

      <div className="grid gap-4 lg:grid-cols-3">
        <BudgetCard
          title="Budget achat TS"
          planned={budget.plannedWeight * lot.purchaseUnitPrice}
          actual={budget.orderedPurchase}
          footer={
            <>
              Poids : {tonnes(budget.plannedWeight)} prévu · {tonnes(budget.orderedWeight)} commandé
              {weightGap !== 0 && ` (${signedTonnes(weightGap)})`}
            </>
          }
        />
        <BudgetCard
          title="Budget pose ST"
          planned={budget.plannedWeight * lot.laborUnitPrice}
          actual={budget.orderedWeight * lot.laborUnitPrice}
          footer={`À ${perTonne(lot.laborUnitPrice)} sur les ${tonnes(budget.orderedWeight)} commandées`}
        />
        <OrdersCard orders={orders} toOrder={toOrder} laborUnitPrice={lot.laborUnitPrice} />
      </div>

      <MeshPlanList plans={plans} lot={lot} />

      {orderDraft && (
        <OrderFormModal
          panelTypes={panelTypes}
          initialQuantities={orderDraft}
          purchaseUnitPrice={lot.purchaseUnitPrice}
          onClose={() => setOrderDraft(null)}
          onSubmit={handleCreateOrder}
        />
      )}
    </div>
  );
}
