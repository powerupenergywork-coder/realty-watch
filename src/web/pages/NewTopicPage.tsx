import { useState } from 'react';
import { api, type Topic } from '../api.js';

type Props = { onCreated: (topicId: number) => void; onBack: () => void };
type SourceType = 'news_api' | 'rss' | 'web_search' | 'telegram_channel' | 'youtube' | 'reddit';

const SOURCE_LABELS: Record<SourceType, string> = {
  news_api: '📰 Новостные сайты (NewsAPI)',
  rss: '🔗 RSS-лента',
  web_search: '🔎 Веб-поиск',
  telegram_channel: '✈️ Telegram-канал',
  youtube: '▶️ YouTube-канал',
  reddit: '🟠 Reddit',
};
const SOURCE_PLACEHOLDER: Record<SourceType, string> = {
  news_api: 'Ключевые слова, например: недвижимость Алматы цены',
  rss: 'Ссылка на RSS, например: https://tengrinews.kz/rss/',
  web_search: 'Поисковый запрос, например: ТОО Ромашка новости 2024',
  telegram_channel: 'Имя канала без @, например: tengrinews_kz',
  youtube: 'Ссылка на канал, например: https://youtube.com/@channel',
  reddit: 'Название сабреддита, например: r/Kazakhstan',
};

export function NewTopicPage({ onCreated, onBack }: Props) {
  const [step, setStep] = useState<'topic' | 'sources'>('topic');
  const [topic, setTopic] = useState<Topic | null>(null);

  // Шаг 1 — создание темы
  const [title, setTitle] = useState('');
  const [entityType, setEntityType] = useState<'general' | 'person' | 'company'>('general');
  const [entityName, setEntityName] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Шаг 2 — добавление источников
  const [sourceType, setSourceType] = useState<SourceType>('news_api');
  const [sourceValue, setSourceValue] = useState('');
  const [addingSource, setAddingSource] = useState(false);
  const [sources, setSources] = useState<Array<{ type: string; value: string }>>([]);

  async function handleCreateTopic(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      const created = await api.createTopic({
        title: title.trim(),
        description: description.trim() || undefined,
        entityType,
        entityName: entityType !== 'general' ? entityName.trim() || undefined : undefined,
      });
      setTopic(created);
      setStep('sources');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddSource(e: React.FormEvent) {
    e.preventDefault();
    if (!sourceValue.trim() || !topic) return;
    setAddingSource(true);
    try {
      const config =
        sourceType === 'rss' || sourceType === 'youtube'
          ? { url: sourceValue.trim() }
          : sourceType === 'telegram_channel'
          ? { channel: sourceValue.trim() }
          : { query: sourceValue.trim() };
      await api.addSource(topic.id, { type: sourceType, config });
      setSources(prev => [...prev, { type: sourceType, value: sourceValue.trim() }]);
      setSourceValue('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAddingSource(false);
    }
  }

  if (step === 'sources' && topic) {
    return (
      <div style={s.page}>
        <div style={s.card}>
          <button style={s.back} onClick={onBack}>← Назад</button>
          <h2 style={s.h2}>Тема создана ✅</h2>
          <p style={s.sub}>«{topic.title}» — теперь добавьте источники для мониторинга</p>

          {sources.length > 0 && (
            <div style={s.sourceList}>
              {sources.map((src, i) => (
                <div key={i} style={s.sourceItem}>
                  <span style={s.srcType}>{SOURCE_LABELS[src.type as SourceType]}</span>
                  <span style={s.srcVal}>{src.value}</span>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleAddSource} style={s.form}>
            <label style={s.label}>Тип источника</label>
            <select style={s.select} value={sourceType} onChange={e => setSourceType(e.target.value as SourceType)}>
              {(Object.keys(SOURCE_LABELS) as SourceType[]).map(k => (
                <option key={k} value={k}>{SOURCE_LABELS[k]}</option>
              ))}
            </select>

            <label style={s.label}>Значение</label>
            <input style={s.input} value={sourceValue} onChange={e => setSourceValue(e.target.value)}
              placeholder={SOURCE_PLACEHOLDER[sourceType]} />

            {error && <p style={s.err}>{error}</p>}

            <button style={s.btnSecondary} type="submit" disabled={addingSource}>
              {addingSource ? 'Добавляю...' : '+ Добавить источник'}
            </button>
          </form>

          <button style={{ ...s.btnPrimary, marginTop: 8 }} onClick={() => onCreated(topic.id)}
            disabled={sources.length === 0}>
            Готово {sources.length === 0 ? '(добавьте хотя бы один источник)' : `(${sources.length} источн.)`}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={s.page}>
      <div style={s.card}>
        <button style={s.back} onClick={onBack}>← Назад</button>
        <h2 style={s.h2}>Новая тема</h2>

        <form onSubmit={handleCreateTopic} style={s.form}>
          <label style={s.label}>Название темы *</label>
          <input style={s.input} value={title} onChange={e => setTitle(e.target.value)}
            placeholder='Например: "Недвижимость Алматы" или "ТОО Ромашка"' required />

          <label style={s.label}>Тип</label>
          <div style={s.radioGroup}>
            {(['general', 'person', 'company'] as const).map(v => (
              <label key={v} style={s.radioLabel}>
                <input type="radio" name="entityType" value={v} checked={entityType === v}
                  onChange={() => setEntityType(v)} />
                {v === 'general' ? '🌍 Общая тема' : v === 'person' ? '👤 Человек' : '🏢 Компания'}
              </label>
            ))}
          </div>

          {entityType !== 'general' && (
            <>
              <label style={s.label}>{entityType === 'person' ? 'Имя человека' : 'Название компании'}</label>
              <input style={s.input} value={entityName} onChange={e => setEntityName(e.target.value)}
                placeholder={entityType === 'person' ? 'Иван Иванов' : 'ТОО Ромашка'} />
            </>
          )}

          <label style={s.label}>Описание (что именно интересует)</label>
          <textarea style={{ ...s.input, height: 80, resize: 'vertical' }} value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder='Цены, новые проекты, судебные споры — чем точнее, тем лучше фильтрация' />

          {error && <p style={s.err}>{error}</p>}

          <button style={s.btnPrimary} type="submit" disabled={submitting || !title.trim()}>
            {submitting ? 'Создаю...' : 'Создать тему →'}
          </button>
        </form>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: '100vh', background: '#f5f5f5', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '40px 16px' },
  card: { background: '#fff', borderRadius: 12, padding: '32px 36px', boxShadow: '0 1px 8px rgba(0,0,0,.09)', width: '100%', maxWidth: 480 },
  back: { background: 'none', border: 'none', color: '#2563eb', fontSize: 14, marginBottom: 20, padding: 0 },
  h2: { fontSize: 22, fontWeight: 700, marginBottom: 6 },
  sub: { color: '#6b7280', fontSize: 14, marginBottom: 20 },
  form: { display: 'flex', flexDirection: 'column', gap: 12 },
  label: { fontSize: 13, fontWeight: 600, color: '#374151' },
  input: { border: '1px solid #d1d5db', borderRadius: 8, padding: '9px 12px', fontSize: 14, width: '100%', outline: 'none' },
  select: { border: '1px solid #d1d5db', borderRadius: 8, padding: '9px 12px', fontSize: 14, background: '#fff' },
  radioGroup: { display: 'flex', flexDirection: 'column', gap: 8 },
  radioLabel: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, cursor: 'pointer' },
  btnPrimary: { background: '#2563eb', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 20px', fontWeight: 600, fontSize: 15, marginTop: 4 },
  btnSecondary: { background: '#f9fafb', color: '#374151', border: '1px solid #d1d5db', borderRadius: 8, padding: '9px 16px', fontWeight: 600, fontSize: 14 },
  err: { color: '#dc2626', fontSize: 13 },
  sourceList: { display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 },
  sourceItem: { background: '#f0fdf4', borderRadius: 8, padding: '8px 12px', fontSize: 13 },
  srcType: { fontWeight: 600, color: '#065f46', display: 'block', marginBottom: 2 },
  srcVal: { color: '#374151' },
};
