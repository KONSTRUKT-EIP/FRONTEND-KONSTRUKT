import React, { useState, useEffect, useCallback } from 'react';
import { Building2, TriangleAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ChantierCard from '../../Components/Dashboard/JobsitCard/JobsitCard';
import type { Chantier } from '../Dashbord/JobsitList';
import { useSitePhotos } from '../../hooks/useSitePhotos';
import { siteService, type SiteInput, type SiteListItem, type SiteStatus, type SiteUpdateInput } from '../../services/siteService';
import SiteListToolbar, { filterAndSortSites, SiteSortKey } from '../../Components/Dashboard/SiteListToolbar/SiteListToolbar';

type Worksite = Chantier & SiteListItem;
type SiteForm = Omit<SiteInput, 'budget' | 'endDate'> & {
  budget: string;
  endDate: string;
};

const emptyForm: SiteForm = {
  name: '',
  address: '',
  city: '',
  postalCode: '',
  startDate: '',
  endDate: '',
  status: 'EN_COURS',
  budget: '',
};

const toWorksite = (site: SiteListItem): Worksite => ({
  ...site,
  id: String(site.id),
  location: site.city ? `${site.city}${site.postalCode ? `, ${site.postalCode}` : ''}` : site.address,
  progressPct: site.progressPct ?? null,
  hasPhoto: Boolean(site.photo),
  photoVersion: site.photo?.updatedAt,
});

const Worksites: React.FC = () => {
  const navigate = useNavigate();
  const [chantiers, setChantiers] = useState<Worksite[]>([]);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingSite, setEditingSite] = useState<Worksite | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [showArchived, setShowArchived] = useState(false);
  const [archivingId, setArchivingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SiteSortKey>('name-asc');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSites = useCallback(() => siteService.getSites(showArchived), [showArchived]);

  const refreshSites = async () => {
    setFetchLoading(true);
    setFetchError(null);
    try {
      const sites = await fetchSites();
      setChantiers(sites.map(toWorksite));
    } catch (loadError) {
      setFetchError(loadError instanceof Error ? loadError.message : 'Impossible de charger les chantiers.');
    } finally {
      setFetchLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchSites()
      .then((sites) => {
        if (!active) return;
        setFetchError(null);
        setChantiers(sites.map(toWorksite));
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setFetchError(loadError instanceof Error ? loadError.message : 'Impossible de charger les chantiers.');
      })
      .finally(() => {
        if (active) setFetchLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchSites]);

  const { photos, uploading, uploadPhoto } = useSitePhotos(chantiers);

  const openCreateModal = () => {
    setEditingSite(null);
    setForm(emptyForm);
    setError(null);
    setShowModal(true);
  };

  const openEditModal = (site: Worksite) => {
    setEditingSite(site);
    setForm({
      name: site.name,
      address: site.address,
      city: site.city,
      postalCode: site.postalCode,
      startDate: site.startDate.slice(0, 10),
      endDate: site.endDate?.slice(0, 10) ?? '',
      status: site.status ?? 'EN_COURS',
      budget: String(site.budget),
    });
    setError(null);
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const payload: SiteInput = {
        name: form.name.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        postalCode: form.postalCode.trim(),
        startDate: form.startDate,
        ...(form.endDate ? { endDate: form.endDate } : {}),
        status: form.status,
        budget: Number(form.budget),
      };
      if (editingSite) {
        const updatePayload: SiteUpdateInput = {
          ...payload,
          endDate: form.endDate || null,
        };
        await siteService.updateSite(editingSite.id, updatePayload);
      } else {
        await siteService.createSite(payload);
      }
      setShowModal(false);
      setEditingSite(null);
      setForm(emptyForm);
      await refreshSites();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Impossible d’enregistrer le chantier.');
    } finally {
      setLoading(false);
    }
  };

  const handleArchive = async (site: Worksite) => {
    if (!window.confirm(`Archiver le chantier « ${site.name} » ?`)) return;
    setArchivingId(site.id);
    setActionError(null);
    try {
      await siteService.archiveSite(site.id);
      await refreshSites();
    } catch (archiveError) {
      setActionError(archiveError instanceof Error ? archiveError.message : 'Impossible d’archiver le chantier.');
    } finally {
      setArchivingId(null);
    }
  };

  const closeModal = () => {
    if (loading) return;
    setShowModal(false);
    setEditingSite(null);
    setError(null);
  };

  const filtered = filterAndSortSites(chantiers, search, sortKey);

  return (
    <main className="min-h-screen bg-gray-100">
      {/* Banner */}
      <div className="w-full bg-orange-700 px-20 py-12">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-orange-200 text-xs font-extrabold uppercase tracking-widest mb-1">Konstrukt</p>
            <h1 className="text-4xl font-extrabold text-white tracking-tight">Mes Chantiers</h1>
            <p className="text-orange-200 text-sm mt-1">
              {chantiers.length} chantier{chantiers.length > 1 ? 's' : ''} {showArchived ? 'affiché' : 'actif'}
              {chantiers.length > 1 ? 's' : ''}
            </p>
          </div>
          <div className="flex items-center gap-5">
            <label className="flex items-center gap-2 text-sm font-semibold text-white">
              <input
                type="checkbox"
                checked={showArchived}
                onChange={(event) => {
                  setFetchLoading(true);
                  setShowArchived(event.target.checked);
                }}
                className="h-4 w-4 accent-orange-500"
              />
              Afficher les archives
            </label>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 bg-white text-orange-600 font-bold text-base px-6 py-3 rounded-xl shadow-lg hover:shadow-xl hover:bg-orange-50 transition-all duration-200"
            >
              <span className="text-xl">+</span> Créer un chantier
            </button>
          </div>
        </div>
      </div>

      {/* Recherche et tri */}
      <div className="px-20 pt-8 pb-2">
        <SiteListToolbar search={search} onSearchChange={setSearch} sortKey={sortKey} onSortChange={setSortKey} resultCount={filtered.length} />
      </div>

      {/* Grid */}
      <div className="px-20 py-6">
        {actionError && (
          <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {actionError}
          </p>
        )}
        {fetchLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-gray-400">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-orange-500 mb-4"></div>
            <p className="text-sm">Chargement des chantiers…</p>
          </div>
        ) : fetchError ? (
          <div className="flex flex-col items-center justify-center py-24 text-red-400">
            <TriangleAlert className="w-12 h-12 mb-4" strokeWidth={1.5} aria-hidden="true" />
            <p className="text-lg font-semibold">{fetchError}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-gray-400">
            <Building2 className="w-14 h-14 mb-4" strokeWidth={1.5} aria-hidden="true" />
            <p className="text-lg font-semibold">Aucun chantier trouvé</p>
            <p className="text-sm mt-1">Essayez un autre terme ou créez un nouveau chantier.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-7">
            {filtered.map((chantier) => (
              <ChantierCard
                key={chantier.id}
                {...chantier}
                photo={photos[chantier.id]}
                photoUploading={uploading[chantier.id]}
                isArchived={Boolean(chantier.archivedAt)}
                actionLoading={archivingId === chantier.id}
                onPhotoChange={uploadPhoto}
                onEdit={chantier.archivedAt ? undefined : () => openEditModal(chantier)}
                onArchive={chantier.archivedAt ? undefined : () => void handleArchive(chantier)}
                onClick={() => navigate(`/dashboard/${chantier.id}`)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Modal création et modification */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={closeModal}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 p-8" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-extrabold text-gray-900">{editingSite ? 'Modifier le chantier' : 'Nouveau chantier'}</h2>
              <button
                type="button"
                disabled={loading}
                onClick={closeModal}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition text-xl"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSave} className="flex flex-col gap-4 max-h-[70vh] overflow-y-auto pr-1">
              {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Nom du chantier</label>
                <input
                  type="text"
                  placeholder="Ex : Tour Horizon"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Adresse</label>
                <input
                  type="text"
                  placeholder="Ex : 12 rue de la Paix"
                  value={form.address}
                  onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Ville</label>
                  <input
                    type="text"
                    placeholder="Ex : Paris"
                    value={form.city}
                    onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Code postal</label>
                  <input
                    type="text"
                    placeholder="Ex : 75012"
                    value={form.postalCode}
                    onChange={(e) => setForm((f) => ({ ...f, postalCode: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Date de début</label>
                  <input
                    type="date"
                    value={form.startDate}
                    onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Date de fin</label>
                  <input
                    type="date"
                    value={form.endDate}
                    onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Statut</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        status: e.target.value as SiteStatus,
                      }))
                    }
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-white"
                  >
                    <option value="EN_COURS">En cours</option>
                    <option value="PLANIFIE">Planifié</option>
                    <option value="TERMINE">Terminé</option>
                    <option value="SUSPENDU">Suspendu</option>
                    <option value="ANNULE">Annulé</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Budget (€)</label>
                  <input
                    type="number"
                    placeholder="Ex : 500000"
                    value={form.budget}
                    onChange={(e) => setForm((f) => ({ ...f, budget: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                    min="0"
                    required
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={closeModal}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white text-sm font-bold transition shadow"
                >
                  {loading ? 'Enregistrement…' : editingSite ? 'Enregistrer' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
};

export default Worksites;
