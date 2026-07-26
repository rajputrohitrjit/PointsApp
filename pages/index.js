import { useEffect, useState, useCallback } from 'react';

const FIXED_PLAYERS = { p1: 'Sakshi', p2: 'Rohit' };

function fmtTime(ts) {
  const d = new Date(ts);
  return (
    d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) +
    '\n' +
    d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  );
}

export default function Home() {
  const [history, setHistory] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [modal, setModal] = useState(null); // { mode: 'award'|'use', player }
  const [amount, setAmount] = useState(1);
  const [note, setNote] = useState('');
  const [modalError, setModalError] = useState('');

  const loadHistory = useCallback(async () => {
    try {
      const res = await fetch('/api/history');
      const data = await res.json();
      setHistory(Array.isArray(data.history) ? data.history : []);
    } catch (e) {
      console.error('Failed to load history', e);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const saveHistory = useCallback(async (next) => {
    setHistory(next);
    try {
      const res = await fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ history: next }),
      });
      if (!res.ok) throw new Error('Save failed');
      setSaveError('');
    } catch (e) {
      console.error(e);
      setSaveError('Could not save that change — check your connection and try again.');
    }
  }, []);

  function balance(key) {
    return history
      .filter((e) => !e.deleted && e.player === key)
      .reduce((sum, e) => sum + e.amount, 0);
  }

  function openAward(player) {
    setModal({ mode: 'award', player });
    setAmount(1);
    setNote('');
    setModalError('');
  }

  function openUse(player) {
    if (balance(player) <= 0) return;
    setModal({ mode: 'use', player });
    setAmount(1);
    setNote('');
    setModalError('');
  }

  function closeModal() {
    setModal(null);
  }

  function confirmModal() {
    if (!modal) return;
    const qty = parseInt(amount, 10) || 1;
    if (modal.mode === 'use' && !note.trim()) {
      setModalError('Please describe the task or dare.');
      return;
    }
    if (modal.mode === 'use' && qty > balance(modal.player)) {
      setModalError("That's more points than they have available.");
      return;
    }
    const entry = {
      id: 'e' + Date.now() + Math.random().toString(36).slice(2, 6),
      ts: Date.now(),
      player: modal.player,
      type: modal.mode === 'award' ? 'earn' : 'use',
      amount: modal.mode === 'award' ? qty : -qty,
      note: note.trim(),
      deleted: false,
    };
    saveHistory([entry, ...history]);
    closeModal();
  }

  function deleteEntry(id) {
    const next = history.map((e) => (e.id === id ? { ...e, deleted: !e.deleted } : e));
    saveHistory(next);
  }

  if (!loaded) {
    return (
      <div className="page">
        <header>
          <h1>The Ledger</h1>
          <div className="subtitle">loading your history...</div>
        </header>
      </div>
    );
  }

  const b1 = balance('p1');
  const b2 = balance('p2');
  const activeCount = history.filter((e) => !e.deleted).length;
  const maxUseAmount = modal ? Math.min(5, balance(modal.player)) : 5;
  const maxAmount = modal && modal.mode === 'use' ? maxUseAmount : 5;

  return (
    <div className="page">
      <header>
        <h1>The Ledger</h1>
        <div className="subtitle">a running tally of wins &amp; dares owed</div>
      </header>

      {saveError && <div className="hint error" style={{ marginBottom: 14 }}>{saveError}</div>}

      <div className="scoreboard">
        <div className="card p1">
          <div className="name">{FIXED_PLAYERS.p1}</div>
          <div className="score">{b1}</div>
          <div className="tally">{'|'.repeat(Math.min(b1, 20))}</div>
          <div className="card-actions">
            <button className="btn solid" onClick={() => openAward('p1')}>+ Award points</button>
            <button className="btn" disabled={b1 <= 0} onClick={() => openUse('p1')}>Use points</button>
          </div>
        </div>
        <div className="card p2">
          <div className="name">{FIXED_PLAYERS.p2}</div>
          <div className="score">{b2}</div>
          <div className="tally">{'|'.repeat(Math.min(b2, 20))}</div>
          <div className="card-actions">
            <button className="btn solid" onClick={() => openAward('p2')}>+ Award points</button>
            <button className="btn" disabled={b2 <= 0} onClick={() => openUse('p2')}>Use points</button>
          </div>
        </div>
      </div>

      <div className="ledger-title">
        <span>History</span>
        <span className="count">
          {history.length ? `${activeCount} active entries, ${history.length} total` : ''}
        </span>
      </div>

      <div className="entries">
        {history.length === 0 && (
          <div className="empty">No entries yet — award your first point above.</div>
        )}
        {history.map((e) => {
          const name = FIXED_PLAYERS[e.player];
          const amtClass = e.amount > 0 ? 'pos' : 'neg';
          const amtText = (e.amount > 0 ? '+' : '') + e.amount;
          const typeLabel = e.type === 'earn' ? 'earned' : 'used';
          return (
            <div key={e.id} className={`entry ${e.player} ${e.deleted ? 'deleted' : ''}`}>
              <div className="ts">{fmtTime(e.ts)}</div>
              <div>
                <span className="who">{name}</span>{' '}
                <span className="note">{e.note ? `— ${e.note}` : `(${typeLabel})`}</span>
              </div>
              <div className={`amt ${amtClass}`}>{amtText}</div>
              <button className="del" onClick={() => deleteEntry(e.id)}>
                {e.deleted ? 'restore' : 'remove'}
              </button>
            </div>
          );
        })}
      </div>

      {modal && (
        <div className="modal-bg" onClick={(e) => e.target === e.currentTarget && closeModal()}>
          <div className="modal">
            <h3>{modal.mode === 'award' ? 'Award points' : 'Use points'}</h3>
            <label>{modal.mode === 'award' ? 'Points go to' : 'Spent by'}</label>
            <div style={{ marginBottom: 14, fontWeight: 600 }}>{FIXED_PLAYERS[modal.player]}</div>

            <label htmlFor="amountSelect">How many points?</label>
            <select id="amountSelect" value={amount} onChange={(e) => setAmount(e.target.value)}>
              {Array.from({ length: maxAmount }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>

            <label htmlFor="noteInput">
              {modal.mode === 'award' ? 'What was it for? (optional)' : 'What task or dare are they calling in?'}
            </label>
            <input
              id="noteInput"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={modal.mode === 'award' ? 'e.g. Won Ludo' : 'e.g. Do the dishes'}
            />
            {modalError && <div className="hint error">{modalError}</div>}
            <div className="modal-actions">
              <button className="cancel" onClick={closeModal}>Cancel</button>
              <button className="confirm" onClick={confirmModal}>Confirm</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
