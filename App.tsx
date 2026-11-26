import { useEffect, useMemo, useState } from 'react';
import {
  Wallet,
  Plus,
  Trash2,
  Loader2,
  AlertCircle,
  Utensils,
  Car,
  ShoppingBag,
  Home,
  Clapperboard,
  HeartPulse,
  CircleDollarSign,
} from 'lucide-react';
import { supabase, type Expense } from '@/lib/supabase';

const CATEGORIES = [
  { name: 'Food & Drink', icon: Utensils, color: 'bg-orange-100 text-orange-700' },
  { name: 'Transport', icon: Car, color: 'bg-blue-100 text-blue-700' },
  { name: 'Shopping', icon: ShoppingBag, color: 'bg-pink-100 text-pink-700' },
  { name: 'Housing', icon: Home, color: 'bg-emerald-100 text-emerald-700' },
  { name: 'Entertainment', icon: Clapperboard, color: 'bg-amber-100 text-amber-700' },
  { name: 'Health', icon: HeartPulse, color: 'bg-rose-100 text-rose-700' },
  { name: 'Other', icon: CircleDollarSign, color: 'bg-slate-100 text-slate-700' },
];

const CATEGORY_NAMES = CATEGORIES.map((c) => c.name);

function categoryStyle(name: string) {
  return (
    CATEGORIES.find((c) => c.name === name) ?? CATEGORIES[CATEGORIES.length - 1]
  );
}

function formatMoney(value: number) {
  return value.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
  });
}

function formatDate(dateStr: string) {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function App() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(CATEGORY_NAMES[0]);
  const [spentOn, setSpentOn] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );

  async function loadExpenses() {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from('expenses')
      .select('id, description, amount, category, spent_on, created_at')
      .order('spent_on', { ascending: false })
      .order('created_at', { ascending: false });

    if (err) {
      setError('Could not load your expenses. Please try again.');
    } else if (data) {
      setExpenses(data);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadExpenses();
  }, []);

  async function addExpense(e: React.FormEvent) {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (!description.trim() || isNaN(parsedAmount) || parsedAmount < 0) return;

    setSaving(true);
    setError(null);
    const { data, error: err } = await supabase
      .from('expenses')
      .insert({
        description: description.trim(),
        amount: parsedAmount,
        category,
        spent_on: spentOn,
      })
      .select()
      .maybeSingle();

    if (err || !data) {
      setError('Could not save the expense. Please try again.');
    } else {
      setExpenses((prev) => [data, ...prev]);
      setDescription('');
      setAmount('');
    }
    setSaving(false);
  }

  async function deleteExpense(id: string) {
    setError(null);
    const prev = expenses;
    setExpenses((cur) => cur.filter((e) => e.id !== id));
    const { error: err } = await supabase
      .from('expenses')
      .delete()
      .eq('id', id);
    if (err) {
      setExpenses(prev);
      setError('Could not delete the expense. Please try again.');
    }
  }

  const total = useMemo(
    () => expenses.reduce((sum, e) => sum + Number(e.amount), 0),
    [expenses],
  );

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of expenses) {
      map.set(e.category, (map.get(e.category) ?? 0) + Number(e.amount));
    }
    return CATEGORIES.filter((c) => map.has(c.name)).map((c) => ({
      ...c,
      total: map.get(c.name)!,
    }));
  }, [expenses]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 py-5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Expense Tracker</h1>
            <p className="text-sm text-slate-500">
              Keep an eye on where your money goes
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-8">
        {error && (
          <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Total spent</p>
            <p className="mt-1 text-3xl font-bold tracking-tight">
              {loading ? '—' : formatMoney(total)}
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">By category</p>
            {byCategory.length === 0 && !loading && (
              <p className="mt-1 text-sm text-slate-400">No expenses yet</p>
            )}
            <div className="mt-2 space-y-1.5">
              {byCategory.map((c) => {
                const Icon = c.icon;
                return (
                  <div key={c.name} className="flex items-center gap-2 text-sm">
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${c.color}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-slate-600 truncate">{c.name}</span>
                    <span className="ml-auto font-semibold tabular-nums">
                      {formatMoney(c.total)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="rounded-2xl bg-white border border-slate-200 shadow-sm">
          <form
            onSubmit={addExpense}
            className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4"
          >
            <div className="sm:col-span-2">
              <label
                htmlFor="description"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Description
              </label>
              <input
                id="description"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What did you spend on?"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition"
                required
              />
            </div>

            <div>
              <label
                htmlFor="amount"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Amount
              </label>
              <input
                id="amount"
                type="number"
                min="0"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition"
                required
              />
            </div>

            <div>
              <label
                htmlFor="spentOn"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Date
              </label>
              <input
                id="spentOn"
                type="date"
                value={spentOn}
                onChange={(e) => setSpentOn(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <span className="block text-sm font-medium text-slate-700 mb-1.5">
                Category
              </span>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((c) => {
                  const Icon = c.icon;
                  const selected = c.name === category;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setCategory(c.name)}
                      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm border transition ${
                        selected
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white border-slate-300 text-slate-600 hover:border-slate-400'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                {saving ? 'Adding…' : 'Add expense'}
              </button>
            </div>
          </form>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-3">Your expenses</h2>
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin" />
              Loading…
            </div>
          ) : expenses.length === 0 ? (
            <div className="rounded-2xl bg-white border border-dashed border-slate-300 p-12 text-center text-slate-500">
              No expenses yet. Add your first one above.
            </div>
          ) : (
            <ul className="space-y-2">
              {expenses.map((e) => {
                const cat = categoryStyle(e.category);
                const Icon = cat.icon;
                return (
                  <li
                    key={e.id}
                    className="flex items-center gap-3 rounded-2xl bg-white border border-slate-200 p-4 shadow-sm hover:shadow transition"
                  >
                    <span
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${cat.color}`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-medium truncate">{e.description}</p>
                      <p className="text-sm text-slate-500">
                        {e.category} · {formatDate(e.spent_on)}
                      </p>
                    </div>
                    <span className="ml-auto font-semibold tabular-nums">
                      {formatMoney(Number(e.amount))}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteExpense(e.id)}
                      aria-label={`Delete ${e.description}`}
                      className="ml-1 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
