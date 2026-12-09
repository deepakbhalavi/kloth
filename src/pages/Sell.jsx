import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import FormField from '../components/ui/FormField';
import PageHeader from '../components/ui/PageHeader';
import ImageUpload from '../components/sell/ImageUpload';
import MyListings from '../components/sell/MyListings';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import {
  ALL_SIZES,
  CATEGORIES,
  DEMO_ADMIN,
  addListing,
  deleteListing,
  getListings,
  isAdminSignedIn,
  signInAdmin,
  signOutAdmin,
} from '../services/storeService';
import { validateListing } from '../utils/validation';

const EMPTY = { name: '', category: '', price: '', sizes: [], description: '', image: '' };

export default function Sell() {
  const { reload: reloadCart } = useCart();
  const { showToast } = useToast();

  const [isAdmin, setIsAdmin] = useState(() => isAdminSignedIn());
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [adminError, setAdminError] = useState('');

  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [listings, setListings] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [lastListed, setLastListed] = useState(null);

  useEffect(() => {
    if (isAdmin) {
      getListings().then(setListings);
    }
  }, [isAdmin]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setAdminError('');
    if (!adminEmail.trim() || !adminPass) {
      setAdminError('Please enter admin email and password.');
      return;
    }
    try {
      await signInAdmin({ email: adminEmail, password: adminPass });
      setIsAdmin(true);
      setAdminEmail('');
      setAdminPass('');
      showToast('Signed in to kloth Admin');
    } catch (err) {
      setAdminError(err.message);
    }
  };

  const handleAdminLogout = async () => {
    await signOutAdmin();
    setIsAdmin(false);
    showToast('Signed out of Admin');
  };

  const setField = (field, value) => {
    setValues((v) => ({ ...v, [field]: value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const toggleSize = (s) =>
    setField(
      'sizes',
      values.sizes.includes(s)
        ? values.sizes.filter((x) => x !== s)
        : ALL_SIZES.filter((x) => x === s || values.sizes.includes(x))
    );

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validateListing(values);
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.querySelector('[aria-invalid="true"], [role="alert"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setSubmitting(true);
    try {
      const listing = await addListing({
        name: values.name.trim(),
        category: values.category,
        price: Number(values.price),
        sizes: values.sizes,
        description: values.description.trim(),
        image: values.image,
      });
      setListings(await getListings());
      setValues(EMPTY);
      setLastListed(listing);
      showToast(`"${listing.name}" added to the Shop`);
    } catch (err) {
      showToast(err.message || 'Could not save product.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (p) => {
    if (!window.confirm(`Delete "${p.name}" from the store? This cannot be undone.`)) return;
    await deleteListing(p.id);
    setListings(await getListings());
    reloadCart();
    if (lastListed?.id === p.id) setLastListed(null);
    showToast(`Deleted "${p.name}"`);
  };

  if (!isAdmin) {
    return (
      <div className="container-k py-14 sm:py-20">
        <div className="auth-card-in mx-auto max-w-md rounded-2xl border border-line bg-white p-8 shadow-xs">
          <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold tracking-wide text-primary uppercase">
            Admin Only
          </span>
          <h1 className="mt-4 text-2xl font-bold tracking-tight">kloth Admin Sign In</h1>
          <p className="mt-2 text-sm text-muted">
            Adding and managing store products is restricted to kloth administrators.
          </p>

          {adminError && (
            <div role="alert" className="mt-5 rounded-lg border border-primary/25 bg-primary/5 px-4 py-3 text-sm text-primary">
              {adminError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} noValidate className="mt-6 space-y-5">
            <FormField label="Admin email" required>
              <input
                className="input"
                type="email"
                value={adminEmail}
                onChange={(e) => {
                  setAdminEmail(e.target.value);
                  if (adminError) setAdminError('');
                }}
                placeholder="kloth@gmail.com"
                autoComplete="username"
              />
            </FormField>

            <FormField label="Admin password" required>
              <input
                className="input"
                type="password"
                value={adminPass}
                onChange={(e) => {
                  setAdminPass(e.target.value);
                  if (adminError) setAdminError('');
                }}
                placeholder="Enter admin password"
                autoComplete="current-password"
              />
            </FormField>

            <button type="submit" className="btn-primary w-full py-3.5">
              Unlock Admin Panel
            </button>
          </form>

          <div className="mt-6 rounded-xl bg-soft p-4 text-xs text-muted">
            <p className="font-semibold text-ink">Demo admin credentials</p>
            <p className="mt-1">Email: <code className="font-mono text-ink">{DEMO_ADMIN.email}</code></p>
            <p>Password: <code className="font-mono text-ink">{DEMO_ADMIN.passcode}</code></p>
            <p className="mt-2 text-[11px]">Frontend-only demo lock. Connect a backend later for real admin auth.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-k">
      <PageHeader
        title="Admin · Manage Products"
        subtitle="Add new kloth products directly to the Shop or remove existing admin listings."
      >
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden />
            Admin Mode
          </span>
          <button
            type="button"
            onClick={handleAdminLogout}
            className="btn-outline px-4 py-2 text-xs"
          >
            Sign out
          </button>
        </div>
      </PageHeader>

      <div className="grid gap-12 lg:grid-cols-[1fr_380px]">
        <form onSubmit={handleSubmit} noValidate className="space-y-6" data-testid="sell-form">
          {lastListed && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink/10 bg-soft px-4 py-3 text-sm" role="status">
              <span>
                <span className="font-semibold">{lastListed.name}</span> was added to the catalog.
              </span>
              <Link to={`/product/${lastListed.id}`} className="font-medium text-primary hover:underline">View in Shop →</Link>
            </div>
          )}

          <FormField label="Product name" required error={errors.name}>
            <input className="input" value={values.name} onChange={(e) => setField('name', e.target.value)} placeholder="e.g. Linen Summer Shirt" maxLength={80} />
          </FormField>

          <div className="grid gap-6 sm:grid-cols-2">
            <FormField label="Category" required error={errors.category}>
              <select className="input" value={values.category} onChange={(e) => setField('category', e.target.value)}>
                <option value="">Select category</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Price (₹)" required error={errors.price}>
              <input className="input" type="number" inputMode="numeric" min="1" step="1" value={values.price} onChange={(e) => setField('price', e.target.value)} placeholder="e.g. 1499" />
            </FormField>
          </div>

          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">
              Available sizes <span className="text-primary">*</span>
            </legend>
            <div className="flex flex-wrap gap-2" aria-invalid={!!errors.sizes}>
              {ALL_SIZES.map((s) => {
                const on = values.sizes.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleSize(s)}
                    className={`h-11 min-w-12 cursor-pointer rounded-lg border px-3 text-sm font-medium transition-colors ${
                      on ? 'border-ink bg-ink text-white' : `bg-white hover:border-ink ${errors.sizes ? 'border-primary' : 'border-line'}`
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
            {errors.sizes && <p className="mt-1.5 text-sm text-primary" role="alert">{errors.sizes}</p>}
          </fieldset>

          <FormField label="Description" required error={errors.description} hint={`${values.description.trim().length}/500 characters`}>
            <textarea className="input min-h-28 resize-y" value={values.description} onChange={(e) => setField('description', e.target.value)} placeholder="Fabric, fit, care instructions, and key details." />
          </FormField>

          <ImageUpload
            value={values.image}
            onChange={(img) => setField('image', img)}
            error={errors.image}
            onError={(msg) => setErrors((er) => ({ ...er, image: msg }))}
          />

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5 sm:w-auto sm:px-10">
            {submitting ? 'Adding…' : 'Add Product'}
          </button>
        </form>

        <section aria-labelledby="my-listings-title">
          <h2 id="my-listings-title" className="mb-4 text-xl font-semibold">
            Added Products {listings.length > 0 && <span className="text-muted">({listings.length})</span>}
          </h2>
          <MyListings listings={listings} onDelete={handleDelete} />
        </section>
      </div>
    </div>
  );
}
