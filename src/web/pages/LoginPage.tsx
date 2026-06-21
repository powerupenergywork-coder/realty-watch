import { useEffect, useRef } from 'react';
import { api } from '../api.js';

type Props = { onLogin: () => void };

export function LoginPage({ onLogin }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Telegram Login Widget добавляет скрипт динамически
    (window as any).onTelegramAuth = async (data: Record<string, string | number>) => {
      try {
        await api.authTelegram(data);
        onLogin();
      } catch (e) {
        alert('Ошибка входа: ' + (e as Error).message);
      }
    };

    const script = document.createElement('script');
    script.src = 'https://telegram.org/js/telegram-widget.js?22';
    script.setAttribute('data-telegram-login', import.meta.env.VITE_BOT_NAME ?? 'your_bot');
    script.setAttribute('data-size', 'large');
    script.setAttribute('data-onauth', 'onTelegramAuth(user)');
    script.setAttribute('data-request-access', 'write');
    script.async = true;
    containerRef.current?.appendChild(script);

    return () => { delete (window as any).onTelegramAuth; };
  }, []);

  const isDev = import.meta.env.DEV;

  async function devLogin() {
    try {
      const data = { id: 123456789, first_name: 'Test', username: 'testuser', auth_date: Math.floor(Date.now() / 1000) };
      // Хэш считается на сервере в тестовом скрипте, здесь нужен реальный — используем тестовый endpoint
      const res = await fetch('/api/auth/dev-login', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (res.ok) onLogin();
      else alert('Dev login не настроен на сервере');
    } catch (e) {
      alert('Ошибка: ' + (e as Error).message);
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.title}>Realty Watch</h1>
        <p style={styles.subtitle}>Мониторинг тем и дайджесты в Telegram</p>
        <div style={styles.widgetWrap} ref={containerRef} />
        {isDev && (
          <div style={{ marginTop: 24, borderTop: '1px solid #e5e7eb', paddingTop: 16 }}>
            <p style={{ fontSize: 12, color: '#9ca3af', marginBottom: 8 }}>Только для разработки</p>
            <button style={styles.devBtn} onClick={devLogin}>🛠 Войти как тестовый пользователь</button>
          </div>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  card: { background: '#fff', borderRadius: 12, padding: '40px 48px', boxShadow: '0 2px 16px rgba(0,0,0,.1)', textAlign: 'center', maxWidth: 360, width: '100%' },
  title: { fontSize: 28, fontWeight: 700, marginBottom: 8 },
  subtitle: { color: '#666', marginBottom: 32, lineHeight: 1.5 },
  widgetWrap: { display: 'flex', justifyContent: 'center' },
  devBtn: { width: '100%', background: '#f3f4f6', border: '1px solid #d1d5db', borderRadius: 8, padding: '9px 16px', fontSize: 13, color: '#374151' },
};
