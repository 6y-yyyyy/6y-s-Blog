'use client';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import Markdown from '@/features/reading/markdown';
import { save, remove } from '@/app/admin/(protected)/posts/actions';
import type { Article, Saved, Status } from '@/server/content/manage-posts';

const labels = { draft: '草稿', published: '已发布', private: '私密' };
function dateField(date: string | null | undefined) {
  return date ? new Date(Date.parse(date) + 8 * 3600000).toISOString().slice(0, 16) : '';
}
export default function PostEditor({ initial, draftKey }: { initial?: Article; draftKey: string }) {
  const [key] = useState(draftKey);
  const [ready, setReady] = useState(false);
  const [record, setRecord] = useState<Saved | undefined>(initial);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [content, setContent] = useState(initial?.content ?? '');
  const [date, setDate] = useState(dateField(initial?.publishedAt));
  const [dirty, setDirty] = useState(false),
    [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false),
    [message, setMessage] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const body = useRef<HTMLTextAreaElement>(null);
  const retry = useRef({ signature: '', operation: '' });
  const working = useRef(false);
  const leavingAfterSave = useRef(false);
  useEffect(() => {
    setReady(true);
    if (initial && window.location.hash === '#saved') {
      setMessage('已保存 · ' + labels[initial.status]);
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    }
  }, [initial]);

  useEffect(() => {
    if (!dirty) return;
    let confirmed = false;
    const leave = (event: BeforeUnloadEvent) => {
      if (!confirmed && !leavingAfterSave.current) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    const check = (event: Event) => {
      const target = event.target instanceof Element ? event.target : null;
      const link = target?.closest<HTMLAnchorElement>('a[href]');
      const logout = event.type === 'submit' && target instanceof HTMLFormElement;
      if (!(logout || (link && link.target !== '_blank' && link.href !== location.href))) return;
      if (window.confirm('有未保存的修改，仍要离开吗？')) {
        confirmed = true;
        window.setTimeout(() => {
          confirmed = false;
        }, 500);
      } else {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    window.addEventListener('beforeunload', leave);
    document.addEventListener('click', check, true);
    document.addEventListener('submit', check, true);
    return () => {
      window.removeEventListener('beforeunload', leave);
      document.removeEventListener('click', check, true);
      document.removeEventListener('submit', check, true);
    };
  }, [dirty]);
  function insert(before: string, after = '') {
    const area = body.current;
    if (!area) return;
    const start = area.selectionStart,
      end = area.selectionEnd;
    setContent(
      (value) =>
        value.slice(0, start) + before + value.slice(start, end) + after + value.slice(end),
    );
    setDirty(true);
    requestAnimationFrame(() => {
      area.focus();
      area.setSelectionRange(start + before.length, end + before.length);
    });
  }
  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || working.current) return;
    if (file.size > 5 * 1024 * 1024) {
      setMessage('请选择 5 MiB 以内的图片。');
      return;
    }
    working.current = true;
    setBusy(true);
    try {
      const response = await fetch('/api/media?draft=' + key, { method: 'POST', body: file });
      if (!response.ok) throw new Error();
      const { url } = await response.json();
      insert('\n![图片](' + url + ')\n');
      setMessage('图片已插入，保存文章后生效。');
    } catch {
      setMessage('上传失败，请检查登录状态、图片格式及大小后重试。');
    } finally {
      working.current = false;
      setBusy(false);
    }
  }
  async function persist(status: Status) {
    if (working.current) return;
    const publishedAt =
      date === dateField(record?.publishedAt)
        ? (record?.publishedAt ?? null)
        : date
          ? new Date(date + ':00+08:00').toISOString()
          : null;
    const payload = {
      id: record?.id ?? null,
      revision: record?.revision ?? 0,
      draftKey: key,
      title,
      content,
      status,
      publishedAt,
    };
    const signature = JSON.stringify(payload);
    if (retry.current.signature !== signature)
      retry.current = { signature, operation: crypto.randomUUID() };
    working.current = true;
    setBusy(true);
    try {
      const result = await save({ ...payload, operation: retry.current.operation });
      if (!result.ok) {
        setMessage(result.error);
        return;
      }
      if (!record) {
        leavingAfterSave.current = true;
        window.location.replace('/admin/posts/' + result.saved.id + '/edit#saved');
        return;
      }
      setRecord(result.saved);
      setDate(dateField(result.saved.publishedAt));
      setDirty(false);
      setMessage('已保存 · ' + labels[result.saved.status]);
    } catch {
      setMessage('连接中断，输入已保留，可以重试。');
    } finally {
      working.current = false;
      setBusy(false);
    }
  }
  async function erase() {
    if (!record || working.current) return;
    working.current = true;
    setBusy(true);
    try {
      const result = await remove(record.id, record.revision);
      if (!result.ok) {
        setMessage(result.error);
        return;
      }
      setDirty(false);
      window.setTimeout(() => window.location.assign('/admin/posts'), 0);
    } catch {
      setMessage('删除失败，请重试。');
    } finally {
      working.current = false;
      setBusy(false);
      setConfirmDelete(false);
    }
  }
  return (
    <section className="editor">
      <header>
        <h1>{record ? '编辑文章' : '新建文章'}</h1>
        <span>{dirty ? '未保存' : record ? labels[record.status] : '草稿'}</span>
      </header>
      <fieldset disabled={!ready || busy}>
        <label>
          标题
          <input
            value={title}
            maxLength={240}
            onChange={(e) => {
              setTitle(e.target.value);
              setDirty(true);
            }}
          />
        </label>
        <label>
          发布时间（北京时间）
          <input
            type="datetime-local"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setDirty(true);
            }}
          />
        </label>
        <div className="editor-tools">
          <button onClick={() => setReading(!reading)}>{reading ? '返回编辑' : '阅读预览'}</button>
          {!reading && (
            <>
              <button onClick={() => insert('## ')}>标题格式</button>
              <button onClick={() => insert('**', '**')}>加粗</button>
              <button onClick={() => insert('- ')}>列表</button>
              <button onClick={() => insert('\n```\n', '\n```\n')}>代码块</button>
              <label className="upload">
                插入图片
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={upload} />
              </label>
            </>
          )}
        </div>
        <div className={reading ? 'reading-preview' : 'editor-panes'}>
          {!reading && (
            <label>
              Markdown 正文
              <textarea
                ref={body}
                value={content}
                onChange={(e) => {
                  setContent(e.target.value);
                  setDirty(true);
                }}
              />
            </label>
          )}
          <section aria-label="正文预览">
            <h2>{reading ? title || '文章预览' : '实时预览'}</h2>
            <Markdown text={content} />
          </section>
        </div>
        <div className="editor-actions">
          <button onClick={() => persist('draft')}>
            {record?.status === 'published' ? '撤回到草稿' : '保存草稿'}
          </button>
          <button onClick={() => persist('private')}>设为私密</button>
          <button className="primary" onClick={() => persist('published')}>
            {record?.status === 'published' ? '保存已发布文章' : '发布文章'}
          </button>
          {record && (
            <button className="danger" onClick={() => setConfirmDelete(true)}>
              删除文章
            </button>
          )}
        </div>
        {confirmDelete && (
          <div role="group" aria-label="确认删除">
            <p>要永久删除这篇文章及其图片吗？</p>
            <button onClick={() => setConfirmDelete(false)}>取消</button>{' '}
            <button onClick={erase}>确认删除</button>
          </div>
        )}
      </fieldset>
      <p role="status">{message}</p>
    </section>
  );
}
