import React, { useState } from 'react';
import { Bot, Filter, LayoutDashboard, Send, Sparkles, X } from 'lucide-react';
import type {
  AppLanguage,
  AssistantSuggestedFilters,
  Listing,
  UserRole,
} from '../types/domain';
import { t } from '../utils/i18n';
import type { AppSection } from './TopNav';
import type { WorkspaceTab } from './WorkspaceView';

interface ChatTurn {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  suggestedFilters?: AssistantSuggestedFilters | null;
  suggestedWorkspaceTab?: WorkspaceTab | null;
  suggestedActionLabel?: string | null;
}

interface AssistantChatWidgetProps {
  language: AppLanguage;
  activeSection: AppSection;
  isAuthenticated: boolean;
  activeRole: UserRole;
  listings: Listing[];
  workspaceSummary: string;
  onApplySearchFilters: (filters: AssistantSuggestedFilters) => void;
  onNavigateWorkspaceTab: (tab: WorkspaceTab) => void;
}

export const AssistantChatWidget: React.FC<AssistantChatWidgetProps> = ({
  language,
  activeSection,
  isAuthenticated,
  activeRole,
  listings,
  workspaceSummary,
  onApplySearchFilters,
  onNavigateWorkspaceTab,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      id: 'welcome-1',
      sender: 'assistant',
      text: isAuthenticated
        ? `Ask me to refine Browse property filters (e.g., commercial offices, PGs, NRI flats) or guide your ${activeRole.toUpperCase()} Workspace tasks like deposit tracking, police KYC, or NOCs.`
        : 'Ask me to find matching residential, PG, or commercial properties across India—I can apply smart search filters for you directly.',
    },
  ]);

  const starterPrompts = isAuthenticated
    ? [
        'Find Commercial Office or Coworking in Mumbai or Bengaluru',
        'Show verified PGs or Co-Living under ₹25,000',
        activeRole === 'owner'
          ? 'Which owner approvals, deposit checks, or NRI forms need action?'
          : 'How do I complete Police Verification & track my deposit?',
      ]
    : [
        'Find Commercial Office or Warehouse listings',
        'Show verified NRI properties in Mumbai',
        'Find Furnished PG or Co-Living under ₹25,000',
      ];

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userTurn: ChatTurn = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };
    setTurns((prev) => [...prev, userTurn]);
    setInput('');
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/chat/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          role: isAuthenticated ? activeRole : 'guest',
          activeSection,
          catalogSummary: listings
            .filter((l) => l.status === 'active')
            .slice(0, 15)
            .map((l) => ({
              code: l.propertyCode,
              title: l.title,
              city: l.city,
              type: l.premisesType,
              nature: l.natureCategory,
              rentInr: l.monthlyRentInr,
              depositInr: l.depositInr,
              nri: l.isNRIProperty,
            })),
          workspaceSummary: isAuthenticated ? workspaceSummary : 'Not logged in',
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Assistant service unavailable.');
      }

      const botTurn: ChatTurn = {
        id: `a-${Date.now()}`,
        sender: 'assistant',
        text: data.reply || 'Here is what I found for your query.',
        suggestedFilters: data.suggestedFilters || null,
        suggestedWorkspaceTab: data.suggestedWorkspaceTab || null,
        suggestedActionLabel: data.suggestedActionLabel || null,
      };
      setTurns((prev) => [...prev, botTurn]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Assistant.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-4 left-4 z-40">
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          data-testid="open-ai-assistant"
          className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-3 text-xs font-semibold text-white shadow-lg transition-transform hover:scale-[1.02] hover:bg-slate-800 cursor-pointer"
        >
          <Sparkles className="h-4 w-4 text-amber-400" aria-hidden="true" />
          <span>{t(language, 'assistantTitle')}</span>
        </button>
      ) : (
        <div
          role="dialog"
          aria-label="NivasDirect AI Search and Workspace Assistant"
          className="flex h-[480px] w-[min(92vw,390px)] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold">{t(language, 'assistantTitle')}</p>
                <p className="text-[10px] text-slate-300">
                  Search Refinement &amp;{' '}
                  {isAuthenticated ? `${activeRole.toUpperCase()} Guidance` : 'Property Discovery'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close AI Assistant"
              className="rounded-md p-1 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Starter Prompts */}
          <div className="flex gap-1.5 overflow-x-auto border-b border-slate-100 bg-slate-50 px-3 py-2">
            {starterPrompts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => void sendMessage(p)}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-blue-900 hover:text-blue-900 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>

          {/* Conversation Thread */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-[#FAFBFC] p-3.5 text-xs">
            {turns.map((turn) => (
              <div
                key={turn.id}
                className={`rounded-lg p-3 leading-relaxed ${
                  turn.sender === 'user'
                    ? 'ml-8 bg-blue-900 text-white'
                    : 'mr-4 border border-slate-200 bg-white text-slate-800'
                }`}
              >
                <p>{turn.text}</p>

                {turn.sender === 'assistant' && turn.suggestedFilters && (
                  <button
                    type="button"
                    onClick={() => onApplySearchFilters(turn.suggestedFilters!)}
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-md bg-blue-50 border border-blue-200 px-2.5 py-1.5 text-[11px] font-semibold text-blue-900 hover:bg-blue-100 cursor-pointer"
                  >
                    <Filter className="h-3 w-3" aria-hidden="true" />
                    {turn.suggestedActionLabel || 'Apply Search Filters to Browse'}
                  </button>
                )}

                {turn.sender === 'assistant' &&
                  isAuthenticated &&
                  turn.suggestedWorkspaceTab && (
                    <button
                      type="button"
                      onClick={() => onNavigateWorkspaceTab(turn.suggestedWorkspaceTab!)}
                      className="mt-2 ml-1.5 inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800 cursor-pointer"
                    >
                      <LayoutDashboard className="h-3 w-3" aria-hidden="true" />
                      Open {turn.suggestedWorkspaceTab} Tab
                    </button>
                  )}
              </div>
            ))}
            {loading && (
              <div className="mr-4 rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-500">
                Analyzing properties &amp; compliance workflow...
              </div>
            )}
            {error && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-[11px] font-medium text-red-800">
                {error}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex gap-2 border-t border-slate-200 bg-white p-3"
          >
            <input
              type="text"
              aria-label="Ask search or workspace assistant"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask to filter listings or manage deals..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-900 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message to assistant"
              className="inline-flex items-center justify-center rounded-lg bg-blue-900 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
