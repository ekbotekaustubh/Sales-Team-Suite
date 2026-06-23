import { useState, useEffect } from 'react';
import { Wifi, WifiOff, CloudLightning, RefreshCw, Layers } from 'lucide-react';
import { Message, SalesTask, AgentLocation } from '../types';

interface OfflineSyncManagerProps {
  isOffline: boolean;
  setIsOffline: (status: boolean) => void;
  outbox: {
    messages: Message[];
    tasks: SalesTask[];
    locations: AgentLocation[];
  };
  triggerSync: () => Promise<void>;
  isSyncing: boolean;
}

export default function OfflineSyncManager({
  isOffline,
  setIsOffline,
  outbox,
  triggerSync,
  isSyncing
}: OfflineSyncManagerProps) {
  const [showStatusTooltip, setShowStatusTooltip] = useState(false);
  const totalQueued = outbox.messages.length + outbox.tasks.length + outbox.locations.length;

  // Listen to genuine window online/offline states to augment the user experience!
  useEffect(() => {
    const handleOnline = () => {
      // If user simulated offline, we respect their simulation toggle primarily.
      if (!isOffline) {
        triggerSync();
      }
    };
    
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [isOffline, triggerSync]);

  return (
    <div className="relative flex items-center gap-2">
      {/* Network Status Pill */}
      <button
        type="button"
        id="network-status-toggle-btn"
        className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all ${
          isOffline
            ? 'bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
            : 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
        }`}
        onClick={() => {
          const newStatus = !isOffline;
          setIsOffline(newStatus);
          if (!newStatus) {
            triggerSync();
          }
        }}
        onMouseEnter={() => setShowStatusTooltip(true)}
        onMouseLeave={() => setShowStatusTooltip(false)}
        aria-label={`Simulated Network Status: ${isOffline ? 'Offline Mode active' : 'Online Mode active'}. Click to toggle.`}
      >
        <span className="relative flex h-2 w-2">
          {isSyncing ? (
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
          ) : !isOffline ? (
            <span className="animate-pulse absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          ) : null}
          <span className={`relative inline-flex rounded-full h-2 w-2 ${
            isOffline ? 'bg-amber-500' : 'bg-emerald-500'
          }`}></span>
        </span>
        
        <span className="hidden sm:inline">
          {isOffline ? 'Demo: Offline' : 'Connected'}
        </span>
        <span className="sm:hidden text-[10px]">
          {isOffline ? 'Offline' : 'Online'}
        </span>

        {isOffline ? <WifiOff size={13} /> : <Wifi size={13} />}
      </button>

      {/* Sync Action Trigger Button (if queued files exist) */}
      {totalQueued > 0 && (
        <button
          type="button"
          id="sync-now-action-btn"
          disabled={isOffline || isSyncing}
          onClick={triggerSync}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all animate-bounce ${
            isOffline
              ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400 cursor-not-allowed'
              : 'bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer shadow-md'
          }`}
          aria-label={`${totalQueued} items pending sync. Click to sync now while online.`}
        >
          <RefreshCw size={12} className={isSyncing ? 'animate-spin' : ''} />
          <span>Sync ({totalQueued})</span>
        </button>
      )}

      {/* Tooltip Popup */}
      {showStatusTooltip && (
        <div id="sync-status-tooltip" className="absolute right-0 top-10 z-[100] w-64 p-3 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs rounded-xl shadow-xl border border-zinc-200 dark:border-zinc-700 transition-opacity">
          <div className="flex items-center gap-1.5 font-bold mb-1 text-zinc-900 dark:text-white">
            <CloudLightning size={14} className="text-indigo-500" />
            <span>Robust Offline Engine</span>
          </div>
          <p className="text-zinc-500 dark:text-zinc-400 leading-relaxed">
            Sales Team Suite is built for extreme reliability under field conditions. 
            Toggle <strong>Offline</strong> to simulate connectivity dropouts. 
          </p>
          <div className="mt-2 pt-2 border-t border-zinc-100 dark:border-zinc-700">
            <div className="flex justify-between text-[11px] mb-1">
              <span>Outbox outlays:</span>
              <span className="font-bold">{totalQueued} pending items</span>
            </div>
            <div className="grid grid-cols-3 gap-1 text-[10px] text-center text-zinc-400">
              <div className="bg-zinc-50 dark:bg-zinc-900/60 p-1 rounded">
                Chats: {outbox.messages.length}
              </div>
              <div className="bg-zinc-50 dark:bg-zinc-900/60 p-1 rounded">
                Tasks: {outbox.tasks.length}
              </div>
              <div className="bg-zinc-50 dark:bg-zinc-900/60 p-1 rounded">
                GPS: {outbox.locations.length}
              </div>
            </div>
          </div>
          <div className="mt-2 text-[10px] text-indigo-600 dark:text-indigo-400 font-medium">
            *Auto-syncs instantly when connection restores!
          </div>
        </div>
      )}
    </div>
  );
}
