import { useEffect, useState } from 'react';
import { getSharedChat } from '../../services/chat';
import { handleApiError } from '../../services/api';

export function SharedChatPage({ shareToken }: { shareToken: string }) {
  const [chat, setChat] = useState<any>(null);
  const [error, setError] = useState('');
  useEffect(() => { (async () => { try { setChat(await getSharedChat(shareToken)); } catch (e) { setError(handleApiError(e)); } })(); }, [shareToken]);
  return <div className="min-h-screen bg-white dark:bg-[#131314] p-6"><div className="max-w-3xl mx-auto rounded-2xl border p-6 space-y-4"><h1 className="text-2xl">Shared chat</h1>{error && <p className="text-red-600">{error}</p>}{!chat ? <p>Loading...</p> : <>{(chat.messages || []).map((m:any)=><div key={m.id} className="rounded-xl border p-3"><p className="text-xs text-neutral-500 mb-1">{m.role}</p><p>{m.content}</p></div>)}</>}</div></div>;
}
