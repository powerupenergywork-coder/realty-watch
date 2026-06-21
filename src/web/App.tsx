import { useEffect, useState } from 'react';
import { api, type User } from './api.js';
import { LoginPage } from './pages/LoginPage.js';
import { DashboardPage } from './pages/DashboardPage.js';
import { NewTopicPage } from './pages/NewTopicPage.js';
import { TopicPage } from './pages/TopicPage.js';

type Page =
  | { name: 'login' }
  | { name: 'dashboard' }
  | { name: 'new-topic' }
  | { name: 'topic'; id: number };

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [page, setPage] = useState<Page>({ name: 'login' });
  const [checking, setChecking] = useState(true);

  // При загрузке проверяем сессию
  useEffect(() => {
    api.me()
      .then(u => { setUser(u); setPage({ name: 'dashboard' }); })
      .catch(() => {})
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af' }}>Загрузка...</div>;
  }

  if (!user || page.name === 'login') {
    return <LoginPage onLogin={() => {
      api.me().then(u => { setUser(u); setPage({ name: 'dashboard' }); });
    }} />;
  }

  if (page.name === 'dashboard') {
    return <DashboardPage
      user={user}
      onNewTopic={() => setPage({ name: 'new-topic' })}
      onViewTopic={id => setPage({ name: 'topic', id })}
      onLogout={() => { setUser(null); setPage({ name: 'login' }); }}
    />;
  }

  if (page.name === 'new-topic') {
    return <NewTopicPage
      onCreated={() => setPage({ name: 'dashboard' })}
      onBack={() => setPage({ name: 'dashboard' })}
    />;
  }

  if (page.name === 'topic') {
    return <TopicPage
      topicId={page.id}
      onBack={() => setPage({ name: 'dashboard' })}
    />;
  }

  return null;
}
