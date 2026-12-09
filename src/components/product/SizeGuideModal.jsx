import { useEffect, useState } from 'react';
import { CloseIcon } from '../ui/Icons';

const TOPS_IN = [
  { size: 'XS', chest: '34–36', length: '26.5', shoulder: '16.5' },
  { size: 'S', chest: '36–38', length: '27.5', shoulder: '17.2' },
  { size: 'M', chest: '38–40', length: '28.5', shoulder: '18.0' },
  { size: 'L', chest: '40–42', length: '29.5', shoulder: '18.8' },
  { size: 'XL', chest: '42–44', length: '30.5', shoulder: '19.5' },
  { size: 'XXL', chest: '44–46', length: '31.5', shoulder: '20.3' },
];

const BOTTOMS_IN = [
  { size: '28', waist: '28–29', hip: '36', inseam: '30' },
  { size: '30', waist: '30–31', hip: '38', inseam: '30.5' },
  { size: '32', waist: '32–33', hip: '40', inseam: '31' },
  { size: '34', waist: '34–35', hip: '42', inseam: '31.5' },
  { size: '36', waist: '36–37', hip: '44', inseam: '32' },
];

function toCm(val) {
  if (val.includes('–')) {
    return val
      .split('–')
      .map((n) => Math.round(Number(n) * 2.54))
      .join('–');
  }
  return (Number(val) * 2.54).toFixed(1);
}

export default function SizeGuideModal({ open, onClose, sizes = [] }) {
  const [unit, setUnit] = useState('in');

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isBottoms = sizes.some((s) => /^\d{2}$/.test(s));
  const rows = isBottoms ? BOTTOMS_IN : TOPS_IN;
  const cols = isBottoms ? ['Waist', 'Hip', 'Inseam'] : ['Chest', 'Length', 'Shoulder'];
  const keys = isBottoms ? ['waist', 'hip', 'inseam'] : ['chest', 'length', 'shoulder'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="size-guide-title"
      onClick={onClose}
    >
      <div
        className="auth-card-in w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="size-guide-title" className="text-xl font-bold tracking-tight">
              Size Guide
            </h2>
            <p className="mt-1 text-xs text-muted">
              Garment measurements in {unit === 'in' ? 'inches' : 'centimetres'}. Relaxed modern fit.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close size guide"
            className="cursor-pointer rounded-lg p-1.5 text-muted hover:bg-soft hover:text-ink"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Unit toggle */}
        <div className="mt-5 flex justify-end">
          <div className="inline-flex rounded-lg bg-soft p-1 text-xs font-semibold">
            {['in', 'cm'].map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => setUnit(u)}
                className={`cursor-pointer rounded-md px-3 py-1 uppercase transition-colors ${
                  unit === u ? 'bg-white text-ink shadow-xs' : 'text-muted hover:text-ink'
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 overflow-x-auto rounded-xl border border-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-soft text-xs font-semibold uppercase text-muted">
              <tr>
                <th className="px-4 py-3">Size</th>
                {cols.map((c) => (
                  <th key={c} className="px-4 py-3">
                    {c} ({unit})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.size} className="hover:bg-soft/50">
                  <td className="px-4 py-2.5 font-semibold">{r.size}</td>
                  {keys.map((k) => (
                    <td key={k} className="px-4 py-2.5 text-muted">
                      {unit === 'in' ? r[k] : toCm(r[k])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs text-muted">
          Between sizes? Size up for a more relaxed drape, or pick your usual size for a clean everyday fit.
        </p>
      </div>
    </div>
  );
}
