import { useEffect, useState } from 'react';
import { api, type Topic, type User } from '../api.js';

type Props = { user: User; onNewTopic: () => void; onViewTopic: (id: number) => void; onLogout: () => void };

export function DashboardPage({ user, onNewTopic, onViewTopic, onLogout }: Props) {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    try {
      setTopics(await api.getTopics());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handlePauseResume(t: Topic) {
    const next = t.status === 'active' ? 'paused' : 'active';
    await api.setTopicStatus(t.id, next);
    load();
  }

  async function handleDelete(t: Topic) {
    if (!confirm(`Удалить тему "${t.title}"?`)) return;
    await api.deleteTopic(t.id);
    load();
  }

  async function handleLogout() {
    await api.logout();
    onLogout();
  }

  return (
    <div style={s.page}>
      <header style={s.header}>
        <span style={s.logo}>Realty Watch</span>
        <div style={s.headerRight}>
          <span style={s.username}>@{user.telegramUsername ?? user.telegramId}</span>
          <button style={s.btnOutline} onClick={handleLogout}>Выйти</button>
        </div>
      </header>

      <main style={s.main}>
        <div style={s.titleRow}>
          <h2 style={s.h2}>Мои темы</h2>
          <button style={s.btnPrimary} onClick={onNewTopic}>+ Добавить тему</button>
        </div>

        {loading && <p style={s.muted}>Загрузка...</p>}
        {error && <p style={s.err}>{error}</p>}

        {!loading && topics.length === 0 && (
          <div style={s.empty}>
            <p>Тем пока нет.</p>
            <p style={s.muted}>Нажмите «Добавить тему» чтобы начать.</p>
          </div>
        )}

        <div style={s.grid}>
          {topics.map(t => (
            <div key={t.id} style={s.card}>
              <div style={s.cardHeader}>
                <span style={{ ...s.badge, background: t.status === 'active' ? '#d1fae5' : '#f3f4f6', color: t.status === 'active' ? '#065f46' : '#6b7280' }}>
                  {t.status === 'active' ? '● Активна' : '⏸ Пауза'}
                </span>
                <span style={s.muted}>{t.sources.length} источн.</span>
              </div>
              <h3 style={s.cardTitle}>{t.title}</h3>
              {t.description && <p style={s.cardDesc}>{t.description}</p>}
              <div style={s.cardActions}>
                <button style={s.btnSm} onClick={() => onViewTopic(t.id)}>История</button>
                <button style={s.btnSm} onClick={() => handlePauseResume(t)}>
                  {t.status === 'active' ? 'Пауза' : 'Возобновить'}
                </button>
                <button style={{ ...s.btnSm, color: '#dc2626' }} onClick={() => handleDelete(t)}>Удалить</button>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: '100vh', background: '#f5f5f5' },
  header: { background: '#fff', borderBottom: '1px solid #e5e7eb', padding: '0 24px', height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  logo: { fontWeight: 700, fontSize: 18 },
  headerRight: { display: 'flex', alignItems: 'center', gap: 16 },
  username: { color: '#6b7280', fontSize: 14 },
  main: { maxWidth: 900, margin: '0 auto', padding: '32px 24px' },
  titleRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  h2: { fontSize: 22, fontWeight: 700 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 },
  card: { background: '#fff', borderRadius: 10, padding: 20, boxShadow: '0 1px 4px rgba(0,0,0,.08)' },
  cardHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  badge: { fontSize: 12, fontWeight: 600, padding: '2px 8px', borderRadius: 99 },
  cardTitle: { fontSize: 16, fontWeight: 600, marginBottom: 6 },
  cardDesc: { fontSize: 13, color: '#6b7280', marginBottom: 14, lineHeight: 1.5 },
  cardActions: { display: 'flex', gap: 8, flexWrap: 'wrap' },
  btnPrimary: { background: '#2563eb', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 18px', fontWeight: 600, fontSize: 14 },
  btnOutline: { background: 'none', border: '1px solid #d1d5db', borderRadius: 8, padding: '6px 14px', fontSize: 14 },
  btnSm: { background: 'none', border: '1px solid #d1d5db', borderRadius: 6, padding: '4px 10px', fontSize: 13 },
  empty: { textAlign: 'center', padding: '60px 0', fontSize: 16 },
  muted: { color: '#9ca3af', fontSize: 14, marginTop: 4 },
  err: { color: '#dc2626', marginBottom: 16 },
};
