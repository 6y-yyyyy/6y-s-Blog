'use client';
import { useEffect, useState, type FormEvent } from 'react';

export default function Login() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [message, setMessage] = useState(''),
    [pending, setPending] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    setMessage('');
    try {
      const result = await fetch('/api/auth/sign-in/email', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          email: data.get('email'),
          password: data.get('password'),
          rememberMe: false,
        }),
      });
      if (result.ok) {
        window.location.assign('/admin/posts');
        return;
      }
      setMessage(result.status === 429 ? '尝试次数过多，请稍后再试。' : '邮箱或密码有误，请重试。');
    } catch {
      setMessage('连接失败，请重试。');
    }
    setPending(false);
  }
  return (
    <section className="page auth-page">
      <title>博主登录 · 6y's Blog</title>
      <meta name="robots" content="noindex" />
      <h1>博主登录</h1>
      <form method="post" action="/api/auth/sign-in/email" onSubmit={submit} className="login-form">
        <label>
          邮箱
          <input type="email" name="email" autoComplete="username" required />
        </label>
        <label>
          密码
          <input type="password" name="password" autoComplete="current-password" required />
        </label>
        <button disabled={!ready || pending}>{pending ? '登录中…' : '登录'}</button>
        <p role="status">{message}</p>
      </form>
    </section>
  );
}
