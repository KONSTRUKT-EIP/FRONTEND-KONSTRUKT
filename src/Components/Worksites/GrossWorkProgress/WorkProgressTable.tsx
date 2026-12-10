import React from 'react';
import { ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  type ProgressCategory,
  type ProgressRecord,
  type ProgressWorkItem,
} from '../../../Pages/Worksites/grossWorkProgress.types';

interface WorkProgressTableProps {
  categories: ProgressCategory[];
  workItems: ProgressWorkItem[];
  records: ProgressRecord[];
  onSelect: (item: ProgressWorkItem) => void;
  onAddCategory: () => void;
  onEditCategory: (category: ProgressCategory) => void;
  onDeleteCategory: (category: ProgressCategory) => void;
  onAddWorkItem: (categoryId: string) => void;
  onEditWorkItem: (item: ProgressWorkItem) => void;
  onDeleteWorkItem: (item: ProgressWorkItem) => void;
}

function getItemProgress(item: ProgressWorkItem, records: ProgressRecord[]) {
  const actual = records.filter(record => record.workItemId === item.id)
    .reduce((sum, record) => sum + (record.actual ?? 0), 0);
  const percent = item.plannedTotal > 0 ? Math.min(100, Math.round(actual / item.plannedTotal * 100)) : 0;
  const status = percent >= 100 ? 'Terminé' : percent > 0 ? 'En cours' : 'À venir';
  return { actual, percent, status };
}

export default function WorkProgressTable({ categories, workItems, records, onSelect, onAddCategory, onEditCategory, onDeleteCategory, onAddWorkItem, onEditWorkItem, onDeleteWorkItem }: WorkProgressTableProps) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <h2 className="text-sm font-bold text-slate-900">Avancement par ouvrage</h2>
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-xs text-slate-500">Réalisé vs total prévu · cliquez sur un ouvrage pour consulter son détail.</p>
          <button type="button" onClick={onAddCategory} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Plus className="h-3.5 w-3.5" /> Ajouter une catégorie</button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-190 text-left text-xs">
          <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
            <tr><th className="px-5 py-3">Ouvrage</th><th className="px-3 py-3">Réalisé</th><th className="px-3 py-3">Total prévu</th><th className="min-w-60 px-3 py-3">Avancement</th><th className="px-3 py-3 text-right">Statut</th><th className="px-3 py-3 text-right">Actions</th><th className="w-10 px-3 py-3" /></tr>
          </thead>
          <tbody>
            {categories.map(category => {
              const items = workItems.filter(item => item.categoryId === category.id);
              return <React.Fragment key={category.id}>
                <tr className="border-y border-slate-100 bg-slate-50/80">
                  <th colSpan={7} className="px-5 py-2">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">{category.name} <span className="font-normal normal-case tracking-normal text-slate-400">({items.length} ouvrage{items.length > 1 ? 's' : ''})</span></span>
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => onAddWorkItem(category.id)} className="inline-flex items-center gap-1 rounded px-2 py-1 text-[10px] font-semibold text-orange-700 hover:bg-orange-50"><Plus className="h-3 w-3" /> Ajouter un ouvrage</button>
                        <button type="button" aria-label={`Modifier la catégorie ${category.name}`} title="Modifier la catégorie" onClick={() => onEditCategory(category)} className="rounded p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-700"><Pencil className="h-3.5 w-3.5" /></button>
                        <button type="button" aria-label={`Supprimer la catégorie ${category.name}`} title="Supprimer la catégorie" onClick={() => onDeleteCategory(category)} className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </div>
                  </th>
                </tr>
                {items.map(item => {
                  const { actual, percent, status } = getItemProgress(item, records);
                  return <tr key={item.id} className="border-b border-slate-100 hover:bg-violet-50/70">
                    <td onClick={() => onSelect(item)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(item); } }} tabIndex={0} role="button" className="cursor-pointer px-5 py-3 font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-violet-500">{item.name} <span className="font-normal text-slate-400">({item.unit})</span></td>
                    <td className="px-3 py-3 font-semibold text-slate-700">{actual.toLocaleString('fr-FR', { maximumFractionDigits: 2 })}</td>
                    <td className="px-3 py-3 text-slate-600">{item.plannedTotal.toLocaleString('fr-FR')} {item.unit}</td>
                    <td className="px-3 py-3"><div className="flex items-center gap-3"><div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-violet-600" style={{ width: `${percent}%` }} /></div><span className="w-10 text-right font-bold text-slate-700">{percent} %</span></div></td>
                    <td className="px-3 py-3 text-right"><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${percent >= 100 ? 'bg-emerald-100 text-emerald-700' : percent > 0 ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-500'}`}>{status}</span></td>
                    <td className="px-3 py-2"><div className="flex justify-end gap-1"><button type="button" aria-label={`Modifier ${item.name}`} title="Modifier" onClick={() => onEditWorkItem(item)} className="rounded p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-700"><Pencil className="h-3.5 w-3.5" /></button><button type="button" aria-label={`Supprimer ${item.name}`} title="Supprimer" onClick={() => onDeleteWorkItem(item)} className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700"><Trash2 className="h-3.5 w-3.5" /></button></div></td>
                    <td onClick={() => onSelect(item)} className="cursor-pointer px-3 py-3 text-slate-400"><ChevronRight className="h-4 w-4" /></td>
                  </tr>;
                })}
                {items.length === 0 && <tr><td colSpan={7} className="px-5 py-4 text-xs text-slate-400">Cette catégorie ne contient pas encore d’ouvrage. <button type="button" onClick={() => onAddWorkItem(category.id)} className="font-semibold text-orange-700 hover:underline">Ajouter un ouvrage</button></td></tr>}
              </React.Fragment>;
            })}
            {categories.length === 0 && <tr><td colSpan={7} className="px-5 py-14 text-center"><p className="text-sm font-semibold text-slate-700">Aucune catégorie d’ouvrage</p><p className="mt-1 text-xs text-slate-500">Créez une catégorie, par exemple « Fondation », puis ajoutez des ouvrages comme « Verticaux SS1 ».</p><button type="button" onClick={onAddCategory} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"><Plus className="h-4 w-4" /> Ajouter une catégorie</button></td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
