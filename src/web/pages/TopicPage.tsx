import { useEffect, useState } from 'react';
import { api, type Topic, type DigestRun } from '../api.js';

type Props = { topicId: number; onBack: () => void };

const STATUS_LABEL: Record<string, string> = { success: '✅ Отправлен', no_news: '— Нет новостей', error: '❌ Ошибка' };
const STATUS_COLOR: Record<string, string> = { success: '#d1fae5', no_news: '#f3f4f6', error: '#fee2e2' };

export function TopicPage({ topicId, onBack }: Props) {
  const [topic, setTopic] = useState<Topic | null>(null);
  const [digests, setDigests] = useState<DigestRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    try {
      const [topics, runs] = await Promise.all([api.getTopics(), api.getDigests(topicId)]);
      setTopic(topics.find(t => t.id === topicId) ?? null);
      setDigests(runs);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [topicId]);

  async function handlePauseResume() {
    if (!topic) return;
    await api.setTopicStatus(topicId, topic.status === 'active' ? 'paused' : 'active');
    load();
  }

  async function handleDelete() {
    if (!topic || !confirm(`Удалить тему "${topic.title}"?`)) return;
    await api.deleteTopic(topicId);
    onBack();
  }

  if (loading) return <div style={s.page}><p style={s.muted}>Загрузка...</p></div>;
  if (error) return <div style={s.page}><p style={s.err}>{error}</p></div>;
  if (!topic) return <div style={s.page}><p>Тема не найдена.</p></div>;

  return (
    <div style={s.page}>
      <div style={s.inner}>
        <button style={s.back} onClick={onBack}>← Мои темы</button>

        <div style={s.header}>
          <div>
            <h2 style={s.h2}>{topic.title}</h2>
            {topic.description && <p style={s.desc}>{topic.description}</p>}
            <span style={{ ...s.badge, background: topic.status === 'active' ? '#d1fae5' : '#f3f4f6', color: topic.status === 'active' ? '#065f46' : '#6b7280' }}>
              {topic.status === 'active' ? '● Активна' : '⏸ Пауза'}
            </span>
          </div>
          <div style={s.actions}>
            <button style={s.btnOutline} onClick={handlePauseResume}>
              {topic.status === 'active' ? 'Поставить на паузу' : 'Возобновить'}
            </button>
            <button style={{ ...s.btnOutline, color: '#dc2626', borderColor: '#fca5a5' }} onClick={handleDelete}>
              Удалить тему
            </button>
          </div>
        </div>

        <h3 style={s.h3}>Источники ({topic.sources.length})</h3>
        <div style={s.sourceList}>
          {topic.sources.map(src => (
            <div key={src.id} style={s.sourceItem}>
              <span style={s.srcType}>{src.type}</span>
              <span style={s.srcVal}>{(src.config as any).query ?? (src.config as any).url}</span>
            </div>
          ))}
        </div>

        <h3 style={{ ...s.h3, marginTop: 32 }}>История дайджестов</h3>
        {digests.length === 0 ? (
          <p style={s.muted}>Дайджесты ещё не запускались.</p>
        ) : (
          <div style={s.digestList}>
            {digests.map(d => (
              <div key={d.id} style={{ ...s.digestItem, background: STATUS_COLOR[d.status] }}>
                <div style={s.digestRow}>
                  <span style={s.digestDate}>{d.runDate}</span>
                  <span style={s.digestStatus}>{STATUS_LABEL[d.status] ?? d.status}</span>
                </div>
                {d.status === 'success' && <span style={s.muted}>{d.itemsFound} новостей найдено</span>}
                {d.errorMessage && <span style={s.err}>{d.errorMessage}</span>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: '100vh', background: '#f5f5f5', padding: '32px 16px' },
  inner: { maxWidth: 700, margin: '0 auto' },
  back: { background: 'none', border: 'none', color: '#2563eb', fontSize: 14, marginBottom: 20, padding: 0, cursor: 'pointer' },
  header: { background: '#fff', borderRadius: 10, padding: 24, marginBottom: 24, boxShadow: '0 1px 4px rgba(0,0,0,.07)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' },
  h2: { fontSize: 22, fontWeight: 700, marginBottom: 6 },
  desc: { color: '#6b7280', fontSize: 14, marginBottom: 10 },
  badge: { fontSize: 12, fontWeight: 600, padding: '2px 10px', borderRadius: 99 },
  actions: { display: 'flex', flexDirection: 'column', gap: 8 },
  btnOutline: { background: 'none', border: '1px solid #d1d5db', borderRadius: 8, padding: '7px 14px', fontSize: 13, cursor: 'pointer' },
  h3: { fontSize: 16, fontWeight: 700, marginBottom: 12 },
  sourceList: { display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 8 },
  sourceItem: { background: '#fff', borderRadius: 8, padding: '10px 14px', fontSize: 13, display: 'flex', gap: 12, alignItems: 'center' },
  srcType: { fontWeight: 600, color: '#2563eb', minWidth: 80 },
  srcVal: { color: '#374151' },
  digestList: { display: 'flex', flexDirection: 'column', gap: 8 },
  digestItem: { borderRadius: 8, padding: '10px 14px' },
  digestRow: { display: 'flex', justifyContent: 'space-between', marginBottom: 2 },
  digestDate: { fontSize: 14, fontWeight: 600 },
  digestStatus: { fontSize: 13 },
  muted: { color: '#9ca3af', fontSize: 13 },
  err: { color: '#dc2626', fontSize: 13 },
};
