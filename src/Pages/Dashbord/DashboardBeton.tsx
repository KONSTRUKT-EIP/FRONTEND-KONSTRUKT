import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Download, Plus } from "lucide-react";
import { siteService } from "../../services/siteService";
import { concreteService } from "../../services/concreteService";
import { BetonDashboard, BetonOuvrage, BetonZone, computeTotals } from "../../Components/Beton/metrics";
import BetonOverview from "../../Components/Beton/BetonOverview";
import ZoneCards from "../../Components/Beton/ZoneCards";
import DailyPoursChart from "../../Components/Beton/DailyPoursChart";
import PourLog from "../../Components/Beton/PourLog";
import OuvrageTable from "../../Components/Beton/OuvrageTable";
import PourFormModal from "../../Components/Beton/PourFormModal";
import { fullDate, m3 } from "../../Components/Beton/format";

// Export du détail des ouvrages au format CSV (s'ouvre directement dans Excel)
const exportOuvragesCsv = (zones: BetonZone[], ouvrages: BetonOuvrage[]) => {
  const number = (value: number) =>
    value.toLocaleString("fr-FR", { maximumFractionDigits: 2, useGrouping: false });
  const zoneLabel = (id: string) => zones.find((z) => z.id === id)?.label ?? id;
  const header = [
    "Zone", "Ouvrage", "Quantité marché (m³)", "Prévu à date (m³)",
    "Coulé réel (m³)", "Écart (m³)", "Avancement (%)",
  ];
  const rows = ouvrages.map((o) => [
    zoneLabel(o.zoneId), o.name, number(o.market), number(o.plannedToDate),
    number(o.poured), number(o.poured - o.plannedToDate),
    number(o.market > 0 ? (o.poured / o.market) * 100 : 0),
  ]);
  const csv = [header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(";"))
    .join("\r\n");

  // Le BOM permet à Excel de lire correctement les accents
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "suivi-coulages-beton.csv";
  link.click();
  URL.revokeObjectURL(url);
};

export default function DashboardBeton() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [chantierName, setChantierName] = useState("Chantier");
  const [data, setData] = useState<BetonDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [showPourModal, setShowPourModal] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    siteService
      .getSite(id)
      .then((site) => {
        if (active) setChantierName(site.name);
      })
      .catch((err) => console.error("Erreur lors du chargement du chantier:", err));
    concreteService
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

  // Recharge après une saisie pour récupérer le coulé recalculé par le serveur
  const reloadDashboard = useCallback(async () => {
    if (!id) return;
    setData(await concreteService.getDashboard(id));
  }, [id]);

  const zones = useMemo(() => data?.zones ?? [], [data]);
  const ouvrages = useMemo(() => data?.ouvrages ?? [], [data]);
  const pours = useMemo(() => data?.pours ?? [], [data]);

  const totals = useMemo(() => computeTotals(ouvrages), [ouvrages]);
  const zoneTotals = useMemo(
    () => zones.map((zone) => ({ zone, totals: computeTotals(ouvrages.filter((o) => o.zoneId === zone.id)) })),
    [zones, ouvrages],
  );
  const selected = zoneTotals.find((z) => z.zone.id === selectedZoneId) ?? zoneTotals[0];
  const selectedOuvrages = selected ? ouvrages.filter((o) => o.zoneId === selected.zone.id) : [];
  const startedZones = zoneTotals.filter((z) => z.totals.started > 0).map((z) => z.zone.label);

  const lastPour = useMemo(
    () =>
      [...pours]
        .filter((p) => p.volume !== null)
        .sort((a, b) => b.date.getTime() - a.date.getTime())[0],
    [pours],
  );

  const handleAddPour = async ({ date, ouvrage, volume }: { date: string; ouvrage: BetonOuvrage; volume: number | null }) => {
    if (!id) return;
    await concreteService.createPour(id, {
      date,
      structureId: ouvrage.id,
      ...(volume !== null ? { volume } : {}),
    });
    await reloadDashboard();
    setSelectedZoneId(ouvrage.zoneId);
    setShowPourModal(false);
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
      <span className="text-gray-900 font-semibold">Béton</span>
    </nav>
  );

  if (loading || error || !data || !selected) {
    return (
      <div className="min-h-screen bg-gray-100 p-8" role="main">
        {breadcrumb}
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Béton — suivi des coulages</h1>
        <div className="mt-6 bg-white rounded-2xl shadow-sm p-8 text-center text-sm">
          {loading ? (
            <p className="text-gray-500">Chargement du suivi béton…</p>
          ) : error ? (
            <p className="font-medium text-red-700">Impossible de charger le suivi béton : {error}</p>
          ) : (
            <p className="text-gray-600">Aucun ouvrage béton n'est encore défini pour ce chantier.</p>
          )}
        </div>
      </div>
    );
  }

  // La période du graphique s'élargit si un coulage est saisi en dehors
  const chartFrom = new Date(Math.min(data.periodStart.getTime(), ...pours.map((p) => p.date.getTime())));
  const chartTo = new Date(Math.max(data.situationDate.getTime(), ...pours.map((p) => p.date.getTime())));

  return (
    <div className="min-h-screen bg-gray-100 p-8 flex flex-col gap-6" role="main">
      {/* En-tête */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {breadcrumb}
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Béton — suivi des coulages</h1>
          <p className="text-sm text-gray-600 mt-1">
            {chantierName} · {totals.count} ouvrages · {m3(totals.market, "fixed")} au marché · situation au{" "}
            {fullDate(data.situationDate)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => exportOuvragesCsv(zones, ouvrages)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-800 text-sm font-semibold transition-colors"
          >
            <Download className="w-4 h-4" aria-hidden="true" /> Exporter Excel
          </button>
          <button
            onClick={() => setShowPourModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" /> Saisir un coulage
          </button>
        </div>
      </div>

      <BetonOverview totals={totals} lastPour={lastPour} startedZones={startedZones} />

      <ZoneCards zones={zoneTotals} selectedId={selected.zone.id} onSelect={setSelectedZoneId} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <DailyPoursChart pours={pours} from={chartFrom} to={chartTo} />
        <PourLog pours={pours} />
      </div>

      <OuvrageTable
        zones={zones}
        selectedZone={selected.zone}
        ouvrages={selectedOuvrages}
        totals={selected.totals}
        onSelectZone={setSelectedZoneId}
      />

      {showPourModal && (
        <PourFormModal
          zones={zones}
          ouvrages={ouvrages}
          defaultDate={new Date()}
          defaultOuvrageId={selectedOuvrages[0]?.id}
          onClose={() => setShowPourModal(false)}
          onSubmit={handleAddPour}
        />
      )}
    </div>
  );
}
