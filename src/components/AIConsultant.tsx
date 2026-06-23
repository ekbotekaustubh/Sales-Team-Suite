import { useState } from 'react';
import { Sparkles, Brain, Volume2, VolumeX, Eye, Milestone, Download } from 'lucide-react';

interface AIConsultantProps {
  onFetchAdvice: () => Promise<string>;
}

export default function AIConsultant({ onFetchAdvice }: AIConsultantProps) {
  const [advice, setAdvice] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [speaking, setSpeaking] = useState<boolean>(false);

  const getAIReport = async () => {
    setLoading(true);
    setAdvice('');
    cancelSpeech();

    try {
      const data = await onFetchAdvice();
      setAdvice(data);
    } catch (e) {
      setAdvice('### Error Querying Strategic Insights\nUnable to access the server Gemini API. Please make sure the API key is configured.');
    } finally {
      setLoading(false);
    }
  };

  // Speaks current advice aloud using web synthesis to fulfill the user's Accessibility criteria!
  const triggerSpeechAloud = () => {
    if (!advice) return;
    
    if (speaking) {
      cancelSpeech();
      return;
    }

    if (typeof window === 'undefined' || !window.speechSynthesis) {
      console.warn('Speech synthesis is not supported or is blocked in this environment.');
      return;
    }

    // Clean markdown notation to make the speech sound amazing and human
    const textToSpeak = advice
      .replace(/[#*`_-]/g, '')
      .replace(/---/g, '')
      .replace(/\[.*?\]/g, '');

    try {
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;

      utterance.onend = () => {
        setSpeaking(false);
      };

      utterance.onerror = () => {
        setSpeaking(false);
      };

      setSpeaking(true);
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.error('Speech synthesis execution failed:', e);
      setSpeaking(false);
    }
  };

  const cancelSpeech = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {
        console.error('Speech synthesis cancel failed:', e);
      }
    }
    setSpeaking(false);
  };

  // Convert simple markdown elements cleanly to beautiful HTML
  const formatMarkdown = (markdown: string) => {
    if (!markdown) return null;

    return markdown.split('\n').map((line, idx) => {
      const trimmed = line.trim();
      
      if (trimmed.startsWith('###')) {
        return <h4 key={idx} className="text-sm font-black text-indigo-700 dark:text-indigo-400 mt-4 mb-2 tracking-tight">{trimmed.replace('###', '')}</h4>;
      }
      if (trimmed.startsWith('####')) {
        return <h5 key={idx} className="text-xs font-black text-zinc-800 dark:text-zinc-200 mt-3 mb-1.5 uppercase letter-spacing-1">{trimmed.replace('####', '')}</h5>;
      }
      if (trimmed.startsWith('**Prepared for**:') || trimmed.startsWith('**Date**:')) {
        return <p key={idx} className="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono mb-1">{trimmed}</p>;
      }
      if (trimmed.startsWith('**') && trimmed.endsWith('**')) {
        return <strong key={idx} className="block text-zinc-900 dark:text-white font-bold my-2">{trimmed.replace(/\*\*/g, '')}</strong>;
      }
      if (trimmed.startsWith('*') || trimmed.startsWith('-')) {
        const text = trimmed.substring(1).trim();
        // Parse simple inline bolding in lists
        const parts = text.split('**');
        return (
          <li key={idx} className="ml-4 list-disc text-xs text-zinc-600 dark:text-zinc-400 mb-1.5 leading-relaxed">
            {parts.map((p, pIdx) => pIdx % 2 === 1 ? <strong key={pIdx} className="font-bold text-zinc-900 dark:text-white">{p}</strong> : p)}
          </li>
        );
      }
      if (trimmed.startsWith('1.') || trimmed.startsWith('2.') || trimmed.startsWith('3.')) {
        const text = trimmed.substring(2).trim();
        const parts = text.split('**');
        return (
          <li key={idx} className="ml-4 list-decimal text-xs text-zinc-600 dark:text-zinc-400 mb-2 leading-relaxed">
            {parts.map((p, pIdx) => pIdx % 2 === 1 ? <strong key={pIdx} className="font-bold text-zinc-900 dark:text-white">{p}</strong> : p)}
          </li>
        );
      }
      if (!trimmed) {
        return <div key={idx} className="h-2" />;
      }

      // Check inline bolding
      const parts = line.split('**');
      return (
        <p key={idx} className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed mb-1.5">
          {parts.map((p, pIdx) => pIdx % 2 === 1 ? <strong key={pIdx} className="font-bold text-indigo-600 dark:text-indigo-400">{p}</strong> : p)}
        </p>
      );
    });
  };

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl p-4 sm:p-5 shadow-sm">
      <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3 mb-4">
        <div className="flex items-center gap-2">
          <Brain className="text-indigo-600 dark:text-indigo-400 animate-pulse" size={20} />
          <div>
            <h3 className="font-bold text-xs tracking-wider text-zinc-700 dark:text-zinc-300 uppercase">
              Gemini Executive Co-Pilot
            </h3>
            <p className="text-[10px] text-zinc-400 mt-0.5">Real-time team analytics strategic review</p>
          </div>
        </div>

        {/* AI Action trigger */}
        <button
          type="button"
          id="trigger-ai-review-btn"
          disabled={loading}
          onClick={getAIReport}
          className="flex items-center gap-1.5 py-1.5 px-3 rounded-lg font-bold text-[11px] text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-zinc-200 dark:disabled:bg-zinc-800 disabled:text-zinc-400 dark:disabled:text-zinc-500 shadow-md cursor-pointer transition-all hover:scale-[1.02]"
          aria-label="Generate AI Strategy Insights Review"
        >
          <Sparkles size={12} className={loading ? 'animate-spin' : ''} />
          {loading ? 'Analyzing...' : 'Generate AI Review'}
        </button>
      </div>

      {advice ? (
        <div className="space-y-3">
          {/* Controls toolbar */}
          <div className="flex items-center justify-between bg-zinc-50 dark:bg-zinc-950 p-2 rounded-lg border border-zinc-100 dark:border-zinc-800">
            <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono">
              REPORT ID: APEX-AI-CO-PILOT
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={triggerSpeechAloud}
                className={`flex items-center gap-1 py-1 px-2.5 rounded font-bold text-[10px] border transition ${
                  speaking
                    ? 'border-red-200 bg-red-50 text-red-600 dark:border-red-950/40 dark:bg-red-950/40 dark:text-red-400'
                    : 'border-zinc-200 hover:bg-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                }`}
                aria-label={speaking ? 'Stop Speech synthesis audio reading' : 'Read performance report aloud for accessibility'}
              >
                {speaking ? <VolumeX size={11} /> : <Volume2 size={11} />}
                <span>{speaking ? 'Stop Speaking' : 'Listen Report'}</span>
              </button>
            </div>
          </div>

          {/* Report body content */}
          <div className="p-4 bg-zinc-50 dark:bg-zinc-950/30 rounded-xl border border-zinc-100 dark:border-zinc-800 leading-relaxed font-sans max-h-[350px] overflow-y-auto">
            {formatMarkdown(advice)}
          </div>
        </div>
      ) : loading ? (
        <div className="flex flex-col items-center justify-center py-12 text-center text-zinc-500">
          <Sparkles className="animate-spin text-indigo-500 mb-2.5" size={24} />
          <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Auditing Sales Logs & Coordinates...</p>
          <p className="text-[10px] text-zinc-400 mt-1 max-w-[280px]">
            Gemini is compiling representative tasks, calculating revenue conversion metrics, and generating your custom playbook.
          </p>
        </div>
      ) : (
        <div className="p-8 text-center bg-zinc-50 dark:bg-zinc-950/20 border border-dashed border-zinc-100 dark:border-zinc-800 rounded-xl">
          <Brain className="text-zinc-300 dark:text-zinc-700 mx-auto mb-2" size={28} />
          <p className="text-xs font-bold text-zinc-600 dark:text-zinc-400 mb-1">AI Business Analytics Empty</p>
          <p className="text-[10px] text-zinc-400 leading-normal max-w-[320px] mx-auto">
            Click &quot;Generate AI Review&quot; to invoke Gemini 3.5 Flash intelligence, review team quota limits, and target high-performing SF sectors.
          </p>
        </div>
      )}
    </div>
  );
}
