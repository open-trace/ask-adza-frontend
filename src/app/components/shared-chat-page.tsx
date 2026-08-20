import { useEffect, useState } from 'react';
import { getSharedChat } from '../../services/chat';
import { handleApiError } from '../../services/api';

const formatInlineContent = (text: string, citations: any[]) => {
  const citationById = new Map(citations.map((citation) => [String(citation.id), citation]));
  const parts = text.split(/(\*\*[^*]+\*\*|\[\d+\])/g);

  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={`${part}-${index}`}>{part.slice(2, -2)}</strong>;
    }

    const markerMatch = part.match(/^\[(\d+)\]$/);
    if (markerMatch) {
      const citation = citationById.get(markerMatch[1]);
      if (citation) {
        return <a key={`${part}-${index}`} href={`#source-${citation.id}`} aria-label={`Jump to source ${citation.id}`} className="font-medium text-[#166616] underline decoration-dotted underline-offset-2 hover:text-[#0f4d0f] dark:text-[#9eff9c]">{part}</a>;
      }
      return <span key={`${part}-${index}`} className="font-medium text-[#166616] dark:text-[#9eff9c]">{part}</span>;
    }

    return <span key={`${part}-${index}`}>{part}</span>;
  });
};


const getCitations = (message: any) => {
  if (message?.role !== 'assistant') return [];
  const citations = message?.metadata?.citations;
  return Array.isArray(citations) ? citations.filter((citation) => citation?.text) : [];
};

const getShortCitationName = (text: string): string => {
  if (!text) return '';
  if (text.length <= 25) return text;
  
  const delimiters = [':', '.', ' - ', ' ('];
  for (const delimiter of delimiters) {
    const parts = text.split(delimiter);
    if (parts.length > 1) {
      const candidate = parts[0].trim();
      if (candidate.length > 0 && candidate.length <= 40) {
        return candidate;
      }
    }
  }
  
  return text.substring(0, 30) + '...';
};

function Sources({ citations }: { citations: any[] }) {
  if (citations.length === 0) return null;

  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {citations.map((citation) => {
        const shortName = getShortCitationName(citation.text);
        
        const content = (
          <span className="px-3 py-1.5 rounded-full text-xs font-medium border transition-colors flex items-center justify-center text-center leading-none
            dark:bg-[#1a1b1d] dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800
            bg-neutral-100 border-neutral-200 text-neutral-700 hover:bg-neutral-200"
          >
            {shortName}
          </span>
        );

        if (citation.url) {
          return (
            <a 
              key={`${citation.id}-${citation.text}`}
              href={citation.url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="no-underline"
              title={citation.text}
            >
              {content}
            </a>
          );
        }

        return (
          <div key={`${citation.id}-${citation.text}`} title={citation.text}>
            {content}
          </div>
        );
      })}
    </div>
  );
}

const formatContent = (text: string, citations: any[]) => {
  return text.split(/\n{2,}/).map((paragraph, pIndex) => (
    <p key={`p-${pIndex}`} className="leading-7 text-sm sm:text-[15px] whitespace-pre-line">
      {formatInlineContent(paragraph, citations)}
    </p>
  ));
};

const renderAcf = (message: any) => {
  const acf = message?.metadata?.acf;
  if (!acf) return null;
  return (
    <div title={acf.explanation} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#166616]/10 dark:bg-[#166616]/20 text-xs font-medium text-[#166616] dark:text-[#9eff9c] mt-4 mb-2 cursor-help border border-[#166616]/20 dark:border-[#9eff9c]/20">
      <div className="w-1.5 h-1.5 rounded-full bg-[#166616] dark:bg-[#9eff9c]" />
      <span>Confidence: {acf.band_label}</span>
    </div>
  );
};

export function SharedChatPage({ shareToken }: { shareToken: string }) {
  const [chat, setChat] = useState<any>(null);
  const [error, setError] = useState('');
  useEffect(() => { (async () => { try { setChat(await getSharedChat(shareToken)); } catch (e) { setError(handleApiError(e)); } })(); }, [shareToken]);
  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-[#131314] text-neutral-900 dark:text-white">
      <header className="sticky top-0 z-10 border-b border-neutral-200/80 dark:border-neutral-800 bg-white/90 dark:bg-[#1e1f20]/95 backdrop-blur">
        <div className="mx-auto max-w-4xl px-4 py-3 flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-[#166616] text-white font-semibold text-sm flex items-center justify-center">AA</div>
          <div>
            <p className="font-semibold leading-tight">Ask ADZA</p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">Shared conversation</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-6 sm:py-8">
        <div className="rounded-2xl border border-neutral-200/80 dark:border-neutral-800 bg-white dark:bg-[#1e1f20] p-4 sm:p-6 space-y-4">
          {error && <p className="rounded-xl border border-red-300/60 bg-red-50 dark:bg-red-950/30 dark:border-red-900 px-3 py-2 text-red-700 dark:text-red-300 text-sm">{error}</p>}
          {!chat ? (
            <p className="text-sm text-neutral-500 dark:text-neutral-400">Loading shared chat…</p>
          ) : (
            <div className="space-y-4">
              {(chat.messages || []).map((m: any) => (
                <div key={m.id} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {m.role !== 'user' && (
                    <div className="h-8 w-8 rounded-full bg-[#166616] text-white text-xs font-semibold flex items-center justify-center shrink-0 mt-1">
                      AA
                    </div>
                  )}
                  <div className={`max-w-[85%] rounded-2xl px-4 py-3 space-y-2 border ${
                    m.role === 'user'
                      ? 'bg-[#166616] text-white border-[#166616]'
                      : 'bg-neutral-50 dark:bg-[#26272b] border-neutral-200 dark:border-neutral-700'
                  }`}>
                    {formatContent(m.content || '', getCitations(m))}
                    {m.role !== 'user' && (
                      <>
                        {renderAcf(m)}
                        <Sources citations={getCitations(m)} />
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6 space-y-4 text-center">
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
            Shared from Ask ADZA. Responses may contain errors, please verify important information.
          </p>
          <a href="https://www.askadza.com" target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center rounded-xl bg-[#166616] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#115411] transition-colors">
            Start your own chat
          </a>
        </div>
      </main>
    </div>
  );
}
