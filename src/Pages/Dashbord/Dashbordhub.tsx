import { useNavigate, useParams } from "react-router-dom";
import DashboardCard from "../../Components/Dashboard/DashbordCard/DashbordCard";
import React, { useEffect, useState, useCallback } from 'react';
import { teamService, TeamStats, ATTENDANCE_UPDATED_EVENT } from '../../services/teamService';
import { siteService, SiteDetails, SiteWeather } from '../../services/siteService';
import SiteOverview from '../../Components/Dashboard/SiteOverview/SiteOverview';
import { LOT_DASHBOARDS, computeLotMetrics } from '../../mocks/lotDashboards';
import SiteSectionNav from '../../Components/Dashboard/SiteSectionNav';
import { meshService } from '../../services/meshService';

// Lots du chantier (données de démo) : l'avancement correspond à la quantité livrée sur le prévu
const dashboards = LOT_DASHBOARDS.map((lot) => ({
  id: lot.id,
  label: lot.label,
  description: lot.description,
  progress: computeLotMetrics(lot).progressPct,
}));

const StatCircle: React.FC<{ percentage: number; color: string; label: string; sublabel?: string }> = ({ percentage, color, label, sublabel }) => {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;
  return (
        <div className="flex flex-col items-center gap-2">
      <div className="relative w-24 h-24">
        <svg width="96" height="96" className="-rotate-90" viewBox="0 0 96 96">
          <circle cx="48" cy="48" r={radius} fill="none" style={{ stroke: "var(--color-gray-200, #e5e7eb)" }} strokeWidth="10" />
          <circle
            cx="48" cy="48" r={radius} fill="none"
            strokeWidth="10"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{ stroke: color, transition: 'stroke-dashoffset 0.6s ease' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-lg font-bold text-gray-900">{percentage}%</span>
        </div>
      </div>
          <span className="text-sm font-semibold text-gray-900 text-center">{label}</span>
      {sublabel && <span className="text-xs text-gray-900 text-center font-semibold">{sublabel}</span>}
    </div>
  );
};

export default function JobsiteHub() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [chantierName, setChantierName] = useState<string>("Chantier");
  // Avancement du lot armature TS : panneaux posés sur panneaux des plans (branché sur le back)
  const [meshProgress, setMeshProgress] = useState(0);

  useEffect(() => {
    if (!id) return;
    let active = true;
    meshService
      .getDashboard(id)
      .then(({ plans }) => {
        const panels = plans.reduce((sum, p) => sum + p.panels, 0);
        const posed = plans.reduce((sum, p) => sum + p.posed, 0);
        if (active) setMeshProgress(panels > 0 ? Math.round((posed / panels) * 100) : 0);
      })
      .catch((err) => console.error("Erreur lors du chargement de l'armature TS:", err));
    return () => {
      active = false;
    };
  }, [id]);

  const lotCards = dashboards.flatMap((db) =>
    db.id === 'armature'
      ? [db, { id: 'armature-ts', label: 'Armature TS', description: 'Treillis soudés', progress: meshProgress }]
      : [db],
  );

  const [stats, setStats] = useState<TeamStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [site, setSite] = useState<SiteDetails | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [weather, setWeather] = useState<SiteWeather | null>(null);
  const [weatherError, setWeatherError] = useState(false);

  // Infos, photo et météo du chantier : chargées une fois, indépendamment des stats
  useEffect(() => {
    if (!id) return;
    let active = true;

    siteService
      .getSite(id)
      .then((data) => {
        if (!active) return;
        setSite(data);
        setChantierName(data.name);
      })
      .catch((err) => console.error('Erreur lors du chargement du chantier:', err));

    siteService
      .getPhotoUrl(id)
      .then((url) => {
        if (active) setPhotoUrl(url);
      })
      .catch((err) => console.error('Erreur lors du chargement de la photo:', err));

    siteService
      .getWeather(id)
      .then((data) => {
        if (active) setWeather(data);
      })
      .catch((err) => {
        console.error('Erreur lors du chargement de la météo:', err);
        if (active) setWeatherError(true);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const fetchStats = useCallback(async () => {
    if (!id) {
      setError("ID de chantier invalide");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const data = await teamService.getTeamStats(id);
      setStats(data);
      setError(null);
    } catch (err) {
      console.error('Erreur lors du chargement des statistiques:', err);
      setError("Impossible de charger les statistiques");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void fetchStats();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [fetchStats]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchStats();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [fetchStats]);

  useEffect(() => {
    const handleAttendanceUpdate = () => {
      void fetchStats();
    };

    window.addEventListener(ATTENDANCE_UPDATED_EVENT, handleAttendanceUpdate);
    return () => {
      window.removeEventListener(
        ATTENDANCE_UPDATED_EVENT,
        handleAttendanceUpdate,
      );
    };
  }, [fetchStats]);

  const total = stats?.total ?? 0;
  const totalEmployees = stats?.totalEmployees ?? 0;
  const complete = stats?.complete ?? 0;
  const enCours = stats?.enCours ?? 0;
  const retards = stats?.retards ?? 0;
  const annule = stats?.annule ?? 0;
  const enAttente = stats?.enAttente ?? 0;
  const pctPresents = totalEmployees > 0 ? Math.round((complete / totalEmployees) * 100) : 0;
  const pctRetards = totalEmployees > 0 ? Math.round((retards / totalEmployees) * 100) : 0;
  const pctAbsents = totalEmployees > 0 ? Math.round((annule / totalEmployees) * 100) : 0;
  const pctEnAttente = totalEmployees > 0 ? Math.round((enAttente / totalEmployees) * 100) : 0;
  const pctSurSite = totalEmployees > 0 ? Math.round((enCours / totalEmployees) * 100) : 0;

  return (
    <main className="min-h-screen bg-gray-100 p-8" role="main">
      {/* Header */}
      <div className="mb-8">
        <nav className="mb-3 flex items-center gap-2 text-sm" aria-label="Breadcrumb">
          <span>
            <button
              onClick={() => navigate("/dashboard")}
              className="text-gray-700 hover:text-orange-500 font-medium transition-colors"
            >
              Tous les chantiers
            </button>
          </span>
          <span className="text-gray-400">/</span>
          <span className="text-gray-900 font-semibold">{chantierName}</span>
        </nav>
        {site ? (
          <SiteOverview
            site={site}
            photoUrl={photoUrl}
            weather={weather}
            weatherError={weatherError}
            totalEmployees={stats ? totalEmployees : null}
            presents={complete}
          />
        ) : (
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{chantierName}</h1>
        )}
      </div>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <SiteSectionNav siteId={id ?? ''} />
        <div className="flex min-w-0 flex-1 flex-col gap-8 xl:flex-row xl:items-start">
        <div className="flex flex-col gap-3 w-full xl:max-w-2xl flex-shrink-0">
          <h2 className="text-xl font-bold text-gray-900">Lots</h2>
          {lotCards.map((db) => (
            <DashboardCard
              key={db.id}
              {...db}
              onClick={() => navigate(`/dashboard/${id}/${db.id}`)}
            />
          ))}
        </div>

          <div className="w-full flex-1 min-w-0 bg-white rounded-2xl shadow p-6 border border-gray-200 flex flex-col gap-6">
          <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">Statistiques / {chantierName}</h2>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  fetchStats();
                }}
                title="Actualiser les statistiques"
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold transition-colors shadow-sm hover:shadow"
                disabled={loading}
              >
                <svg className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <span>Actualiser</span>
              </button>
              <button
                onClick={() => navigate(`/dashboard/${id}/equipe`)}
                title="Voir le tableau des effectifs"
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold transition-colors shadow-sm hover:shadow"
              >
                <span>Voir l&apos;équipe</span>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </button>
            </div>
          </div>

          {/* Loading & Error States */}
          {loading && (
            <div className="flex items-center justify-center py-8">
              <div className="text-gray-500">Chargement des statistiques...</div>
            </div>
          )}

          {error && (
            <div className="flex items-center justify-center py-8">
              <div className="text-red-500">{error}</div>
            </div>
          )}

          {!loading && !error && (
          <>
          {/* Donut circles */}
          <div className="flex flex-wrap justify-around gap-6 py-2">
            <StatCircle
              percentage={pctPresents}
              color="var(--color-emerald-500, #10b981)"
              label="Présents"
              sublabel={`${complete} / ${totalEmployees} travailleurs`}
            />
            <StatCircle
              percentage={pctRetards}
              color="var(--color-orange-500, #f97316)"
              label="Retards"
              sublabel={`${retards} / ${totalEmployees} travailleurs`}
            />
            <StatCircle
              percentage={pctAbsents}
              color="var(--color-rose-500, #f43f5e)"
              label="Absents/Congés"
              sublabel={`${annule} / ${totalEmployees} travailleurs`}
            />
            <StatCircle
              percentage={pctSurSite}
              color="var(--color-indigo-500, #6366f1)"
              label="Sur site"
              sublabel={`${enCours} / ${totalEmployees} travailleurs`}
            />
            <StatCircle
              percentage={pctEnAttente}
              color="var(--color-blue-500, #3b82f6)"
              label="En attente"
              sublabel={`${enAttente} / ${totalEmployees} employés`}
            />
          </div>

          {/* Summary bars */}
          <div className="border-t border-gray-100 pt-4">
            <h3 className="text-xs font-semibold text-gray-700 mb-3 uppercase tracking-widest">Présences du chantier (dernier jour avec données)</h3>
            <div className="flex flex-col gap-3">
              {(() => {
                const summaryTotal = totalEmployees > 0 ? totalEmployees : total;
                return [
                  { label: 'Présents', count: complete, color: 'bg-green-500' },
                  { label: 'Retards', count: retards, color: 'bg-orange-400' },
                  { label: 'Absents', count: annule, color: 'bg-red-400' },
                  { label: 'En attente', count: enAttente, color: 'bg-blue-500' },
                  { label: 'Sur site', count: enCours, color: 'bg-blue-500' },
                ].map((item) => {
                  const percentage =
                    summaryTotal > 0 ? Math.round((item.count / summaryTotal) * 100) : 0;
                  return (
                    <div key={item.label} className="flex items-center gap-3">
                      <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${item.color}`}></span>
                      <span className="text-sm text-gray-900 w-24 flex-shrink-0">{item.label}</span>
                      <div className="flex-1 bg-gray-200 rounded-full h-2">
                        {item.count > 0 && (
                          <div
                            className={`h-2 rounded-full ${item.color}`}
                            style={{ width: `${percentage}%`, transition: 'width 0.6s ease' }}
                          />
                        )}
                      </div>
                      <span className="text-sm font-medium text-gray-900 w-12 text-right">
                        {item.count} / {summaryTotal}
                      </span>
                    </div>
                  );
                });
              })()}
            </div>
          </div>
          </>
          )}
        </div>
      </div>
      </div>
    </main>
  );
}