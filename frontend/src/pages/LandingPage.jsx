import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { api } from '../services/api.js';

const PHONE_REGEX = /^[+\d\s-]{6,30}$/;

export default function LandingPage() {
  const [requesterName, setRequesterName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [peopleCount, setPeopleCount] = useState(5);
  const [category, setCategory] = useState('water');
  const [itemName, setItemName] = useState('Drinking Water 20L Can');
  const [quantity, setQuantity] = useState(10);
  const [medicalUrgent, setMedicalUrgent] = useState(false);
  const [isolated, setIsolated] = useState(false);
  const [website, setWebsite] = useState('');
  const [contactError, setContactError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [status, setStatus] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSosSubmit(e) {
    e.preventDefault();
    const trimmedName = requesterName.trim();
    const trimmedPhone = contactPhone.trim();

    setContactError('');
    setPhoneError('');
    setError('');
    setStatus(null);

    if (!trimmedName && !trimmedPhone) {
      setContactError('Please provide at least a name or a contact phone number.');
      return;
    }

    if (trimmedPhone && !PHONE_REGEX.test(trimmedPhone)) {
      setPhoneError('Phone may only contain digits, +, spaces, and dashes (min 6 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/needs/sos', {
        requesterName: trimmedName,
        contactPhone: trimmedPhone,
        location: { type: 'Point', coordinates: [78.4867, 17.3713] },
        items: [{ category, name: itemName, quantity: Number(quantity), unit: 'units' }],
        peopleCount: Number(peopleCount),
        vulnerabilities: { medicalUrgent, isolated },
        website,
      });
      setStatus(`SOS received (Priority Score: ${res.data.data.priorityScore}/100)`);
      setRequesterName('');
      setContactPhone('');
      setPeopleCount(5);
      setCategory('water');
      setItemName('Drinking Water 20L Can');
      setQuantity(10);
      setMedicalUrgent(false);
      setIsolated(false);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Unable to submit SOS request');
    } finally {
      setSubmitting(false);
    }
  }

  const nameDescribedBy = contactError ? 'sos-contact-error' : undefined;
  const phoneDescribedBy =
    [contactError && 'sos-contact-error', phoneError && 'sos-phone-error']
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
      <section aria-labelledby="hero-heading" className="space-y-5 pt-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
          Autonomous Emergency Response &amp; Logistics Swarm
        </p>
        <h1 id="hero-heading" className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
          Setu
        </h1>
        <p className="text-lg text-slate-300">
          Bridging supply and need, autonomously.
        </p>
        <p className="text-sm leading-relaxed text-slate-400">
          During floods and disasters, Setu monitors live weather and fleet telemetry, locates
          regional supplies, computes hazard-aware routes, and coordinates relief deliveries with
          human-in-the-loop oversight.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            to="/auth"
            className="rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            Coordinator &amp; Responder Sign In
          </Link>
        </div>
      </section>

      <section
        aria-labelledby="sos-heading"
        className="rounded-xl border border-slate-800 bg-[#0b1430] p-6 shadow-lg"
      >
        <h2 id="sos-heading" className="text-xl font-semibold text-white">
          Public Emergency SOS Request
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          No login required. Provide at least a name or phone number.
        </p>

        <div className="mt-4 space-y-3">
          <ErrorBanner message={error} onDismiss={() => setError('')} />
          {status && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-lg border border-emerald-500/40 bg-emerald-950/60 px-4 py-3 text-sm text-emerald-200"
            >
              {status}
            </div>
          )}
        </div>

        <form onSubmit={handleSosSubmit} noValidate className="mt-4 space-y-4">
          <div className="hidden" aria-hidden="true">
            <label htmlFor="sos-website">Website</label>
            <input
              id="sos-website"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          {contactError && (
            <p id="sos-contact-error" role="alert" className="text-xs font-medium text-red-300">
              {contactError}
            </p>
          )}

          <div>
            <label htmlFor="sos-name" className="block text-xs font-medium text-slate-300">
              Name or Shelter
            </label>
            <input
              id="sos-name"
              value={requesterName}
              aria-invalid={Boolean(contactError)}
              aria-describedby={nameDescribedBy}
              onChange={(e) => {
                setRequesterName(e.target.value);
                if (contactError) setContactError('');
              }}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070d1f] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
              placeholder="e.g. Chaderghat Relief Camp"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sos-phone" className="block text-xs font-medium text-slate-300">
                Contact Phone
              </label>
              <input
                id="sos-phone"
                value={contactPhone}
                aria-invalid={Boolean(contactError || phoneError)}
                aria-describedby={phoneDescribedBy}
                onChange={(e) => {
                  setContactPhone(e.target.value);
                  if (contactError) setContactError('');
                  if (phoneError) setPhoneError('');
                }}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070d1f] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                placeholder="+91-98490..."
              />
              {phoneError && (
                <p id="sos-phone-error" role="alert" className="mt-1 text-xs font-medium text-red-300">
                  {phoneError}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="sos-people" className="block text-xs font-medium text-slate-300">
                People Affected
              </label>
              <input
                id="sos-people"
                type="number"
                min={1}
                required
                value={peopleCount}
                onChange={(e) => setPeopleCount(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070d1f] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="sos-category" className="block text-xs font-medium text-slate-300">
                Category
              </label>
              <select
                id="sos-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070d1f] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
              >
                <option value="water">Water</option>
                <option value="food">Food</option>
                <option value="medicine">Medicine</option>
                <option value="shelter">Shelter</option>
                <option value="power">Power</option>
                <option value="rescue">Rescue</option>
              </select>
            </div>
            <div>
              <label htmlFor="sos-item" className="block text-xs font-medium text-slate-300">
                Item Needed
              </label>
              <input
                id="sos-item"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070d1f] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="sos-qty" className="block text-xs font-medium text-slate-300">
                Quantity
              </label>
              <input
                id="sos-qty"
                type="number"
                min={1}
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070d1f] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 text-xs text-slate-300">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={medicalUrgent}
                onChange={(e) => setMedicalUrgent(e.target.checked)}
                className="h-4 w-4 accent-cyan-400"
              />
              Medical urgency
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isolated}
                onChange={(e) => setIsolated(e.target.checked)}
                className="h-4 w-4 accent-cyan-400"
              />
              Area isolated by flood
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-red-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-400 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            {submitting ? 'Submitting SOS...' : 'Submit Emergency SOS'}
          </button>
        </form>
      </section>
    </div>
  );
}
