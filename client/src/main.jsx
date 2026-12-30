import React, { useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const naira = (n) => '₦' + Number(n).toLocaleString('en-NG');

async function api(path, body) {
  const res = await fetch('/api' + path, body && {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

function Dashboard({ data }) {
  return (
    <>
      <section className="cards">
        <div className="card"><span>Products</span><strong>{data.products}</strong></div>
        <div className="card"><span>Units in stock</span><strong>{data.units}</strong></div>
        <div className="card"><span>Stock value</span><strong>{naira(data.value)}</strong></div>
        <div className="card warn"><span>Low stock</span><strong>{data.lowStock.length}</strong></div>
      </section>
      <section className="columns">
        <div className="panel">
          <h2>Needs reordering</h2>
          {data.lowStock.map((p) => (
            <div className="row" key={p.id}>
              <span>{p.name}</span><b className="low">{p.quantity} left</b>
            </div>
          ))}
        </div>
        <div className="panel">
          <h2>Recent activity</h2>
          {data.recent.map((m) => (
            <div className="row" key={m.id}>
              <span>{m.name} <small>{m.note}</small></span>
              <b className={m.change < 0 ? 'low' : 'ok'}>{m.change > 0 ? '+' : ''}{m.change}</b>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

const empty = { sku: '', name: '', category: '', quantity: '', reorder_level: '', unit_price: '' };

function Products({ products, search, setSearch, run }) {
  const [form, setForm] = useState(empty);
  const add = async (e) => {
    e.preventDefault();
    const ok = await run(() => api('/products', {
      ...form,
      quantity: Number(form.quantity),
      reorder_level: Number(form.reorder_level),
      unit_price: Number(form.unit_price),
    }));
    if (ok) setForm(empty);
  };
  const move = (id, change) => run(() => api(`/products/${id}/movements`, {
    change, note: change > 0 ? 'Restock' : 'Sale',
  }));

  return (
    <>
      <form className="panel add" onSubmit={add}>
        {Object.keys(empty).map((key) => (
          <input key={key} required value={form[key]}
            aria-label={key.replace('_', ' ')} placeholder={key.replace('_', ' ')}
            type={['sku', 'name', 'category'].includes(key) ? 'text' : 'number'} min="0"
            onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
        ))}
        <button>Add product</button>
      </form>
      <div className="panel">
        <input className="search" placeholder="Search by name or SKU" value={search}
          onChange={(e) => setSearch(e.target.value)} />
        <div className="scroll">
          <table>
            <thead>
              <tr><th>SKU</th><th>Name</th><th>Category</th><th>Qty</th><th>Price</th><th>Stock</th></tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>{p.sku}</td><td>{p.name}</td><td>{p.category}</td>
                  <td className={p.quantity <= p.reorder_level ? 'low' : ''}>{p.quantity}</td>
                  <td>{naira(p.unit_price)}</td>
                  <td>
                    <button aria-label={`Remove one ${p.name}`} disabled={!p.quantity} onClick={() => move(p.id, -1)}>−</button>
                    <button aria-label={`Add one ${p.name}`} onClick={() => move(p.id, 1)}>+</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function App() {
  const [tab, setTab] = useState('Dashboard');
  const [data, setData] = useState(null);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const [d, p] = await Promise.all([
      api('/dashboard'), api('/products?search=' + encodeURIComponent(search)),
    ]);
    setData(d);
    setProducts(p);
  }, [search]);

  useEffect(() => { load().catch((e) => setError(e.message)); }, [load]);

  const run = async (action) => {
    try {
      setError('');
      await action();
      await load();
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    }
  };

  return (
    <main>
      <header>
        <h1>StockTrack</h1>
        <nav>
          {['Dashboard', 'Products'].map((t) => (
            <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{t}</button>
          ))}
        </nav>
      </header>
      {error && <p className="error" role="alert">{error}</p>}
      {tab === 'Dashboard'
        ? data && <Dashboard data={data} />
        : <Products {...{ products, search, setSearch, run }} />}
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
