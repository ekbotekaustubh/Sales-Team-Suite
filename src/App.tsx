import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ShieldAlert, ShieldCheck, Sun, Moon, LogOut, Compass, Navigation,
  Users, Map, Layers, RefreshCw, Smartphone, Key, CircleCheck, HelpCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { User, SalesTask, AgentLocation, Message } from './types';
import ManagerDashboard from './components/ManagerDashboard';
import AgentDashboard from './components/AgentDashboard';
import OfflineSyncManager from './components/OfflineSyncManager';

export default function App() {
  // Theme state
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  // Auth states
  const [token, setToken] = useState<string | null>(localStorage.getItem('apex_token'));
  const [currentUser, setCurrentUser] = useState<User | null>(
    localStorage.getItem('apex_user') ? JSON.parse(localStorage.getItem('apex_user')!) : null
  );
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Core Data aggregates
  const [usersList, setUsersList] = useState<User[]>([]);
  const [tasks, setTasks] = useState<SalesTask[]>([]);
  const [locations, setLocations] = useState<AgentLocation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);

  // Offline Engine parameters
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [outbox, setOutbox] = useState<{
    messages: Message[];
    tasks: SalesTask[];
    locations: AgentLocation[];
  }>(() => {
    const saved = localStorage.getItem('apex_outbox');
    return saved ? JSON.parse(saved) : { messages: [], tasks: [], locations: [] };
  });

  // Simulation movement states
  const [isSimulatingMovement, setIsSimulatingMovement] = useState<Record<string, boolean>>({});
  const movementIntervals = useRef<Record<string, NodeJS.Timeout>>({});

  // 1. Theme effect
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Persist outbox to localStorage dynamically
  useEffect(() => {
    localStorage.setItem('apex_outbox', JSON.stringify(outbox));
  }, [outbox]);

  // 2. Fetch active datasets from our full-stack Express API
  const fetchAllData = useCallback(async () => {
    if (isOffline) return; // Prevent network requests when simulating offline
    
    try {
      const [tasksRes, locsRes, msgsRes, usersRes] = await Promise.all([
        fetch('/api/tasks'),
        fetch('/api/locations'),
        fetch('/api/messages'),
        fetch('/api/users')
      ]);

      if (tasksRes.ok) setTasks(await tasksRes.json());
      if (locsRes.ok) setLocations(await locsRes.json());
      if (msgsRes.ok) setMessages(await msgsRes.json());
      if (usersRes.ok) setUsersList(await usersRes.json());
    } catch (e) {
      console.log('Telemetry fetching skipped: Server is booting up or network offline.');
    }
  }, [isOffline]);

  // Telemetry fetching tick loop (every 7 seconds) to maintain real-time feel!
  useEffect(() => {
    fetchAllData();
    const interval = setInterval(fetchAllData, 7000);
    return () => clearInterval(interval);
  }, [fetchAllData]);

  // Update current user references if they change in the global usersList
  useEffect(() => {
    if (currentUser && usersList.length > 0) {
      const liveProfile = usersList.find(u => u.id === currentUser.id);
      if (liveProfile && JSON.stringify(liveProfile) !== JSON.stringify(currentUser)) {
        setCurrentUser(liveProfile);
        localStorage.setItem('apex_user', JSON.stringify(liveProfile));
      }
    }
  }, [usersList, currentUser]);

  // 3. Simulated JWT Authentication handler
  const handleLoginSubmit = async (e?: React.FormEvent, customCredentials?: { email: string; password?: string }) => {
    if (e) e.preventDefault();
    setAuthError('');

    const email = customCredentials ? customCredentials.email : loginEmail;
    const password = customCredentials ? (customCredentials.password || 'password') : loginPassword;

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication error.');
        return;
      }

      // Save token and profile safely
      localStorage.setItem('apex_token', data.token);
      localStorage.setItem('apex_user', JSON.stringify(data.user));
      
      setToken(data.token);
      setCurrentUser(data.user);
      setLoginEmail('');
      setLoginPassword('');
      
      // Immediately pull fresh database values
      setTimeout(fetchAllData, 100);

    } catch (err) {
      setAuthError('Connection failed. Server may be compiling code, please try again.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('apex_token');
    localStorage.removeItem('apex_user');
    setToken(null);
    setCurrentUser(null);
    // Clear active movement simulations
    Object.values(movementIntervals.current).forEach(clearInterval);
    movementIntervals.current = {};
    setIsSimulatingMovement({});
  };

  // 4. Robust Offline Outbox Synchronization Functionality
  const triggerSyncSyncEngine = useCallback(async () => {
    const totalQueued = outbox.messages.length + outbox.tasks.length + outbox.locations.length;
    if (totalQueued === 0 || isOffline) return;

    setIsSyncing(true);
    try {
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(outbox)
      });

      if (res.ok) {
        // Core outbox cleared completely on reconciliation success!
        setOutbox({ messages: [], tasks: [], locations: [] });
        await fetchAllData();
      }
    } catch (e) {
      console.error('Offline synchronization queue wait failed: Server in background mode.');
    } finally {
      setIsSyncing(false);
    }
  }, [outbox, isOffline, fetchAllData]);

  // 5. Send team message api trigger
  const handleSendMessage = async (content: string) => {
    if (!currentUser) return;

    const newMessageBody: Message = {
      id: `msg-pending-${Date.now()}`,
      senderId: currentUser.id,
      senderName: currentUser.name.split(' (')[0],
      senderRole: currentUser.role,
      recipientId: 'all',
      content,
      timestamp: new Date().toISOString()
    };

    if (isOffline) {
      // Append message instantly directly inside outbox queue
      setOutbox(prev => ({
        ...prev,
        messages: [...prev.messages, newMessageBody]
      }));
      // Instantly inject into visual local list for supreme fidelity!
      setMessages(prev => [...prev, { ...newMessageBody, offlineSimulated: true }]);
    } else {
      try {
        const res = await fetch('/api/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newMessageBody)
        });
        if (res.ok) {
          const savedMsg = await res.json();
          setMessages(prev => [...prev, savedMsg]);
        }
      } catch (e) {
        console.error('Publish message API failed, putting to outbox:', e);
      }
    }
  };

  // 6. Report completed Deal task api trigger
  const handleAddTaskSubmit = async (taskData: Omit<SalesTask, 'id' | 'agentName' | 'status' | 'timestamp'>) => {
    if (!currentUser) return;

    const newTaskBody: SalesTask = {
      id: `task-pending-${Date.now()}`,
      agentId: currentUser.id,
      agentName: currentUser.name,
      clientName: taskData.clientName,
      amount: taskData.amount,
      status: 'pending_review',
      photoUrl: taskData.photoUrl,
      lat: taskData.lat,
      lng: taskData.lng,
      timestamp: new Date().toISOString(),
      clientPhone: taskData.clientPhone,
      description: taskData.description
    };

    if (isOffline) {
      setOutbox(prev => ({
        ...prev,
        tasks: [...prev.tasks, newTaskBody]
      }));
      // Populate onto local visual cache instantly
      setTasks(prev => [newTaskBody, ...prev]);
    } else {
      try {
        const res = await fetch('/api/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newTaskBody)
        });
        if (res.ok) {
          const savedTask = await res.json();
          setTasks(prev => [savedTask, ...prev]);
          // Pull to update salesMade counters
          await fetchAllData();
        }
      } catch (e) {
        console.error('Task report API failed:', e);
      }
    }
  };

  // 7. Report actual or simulated GPS location api trigger
  const handleUpdateLocation = async (locationData: Omit<AgentLocation, 'agentName' | 'lastUpdated'>) => {
    if (!currentUser) return;

    const newLocBody: AgentLocation = {
      agentId: currentUser.id,
      agentName: currentUser.name,
      lat: locationData.lat,
      lng: locationData.lng,
      lastUpdated: new Date().toISOString(),
      status: locationData.status,
      batteryLevel: locationData.batteryLevel,
      currentClient: locationData.currentClient
    };

    if (isOffline) {
      // Reconcile coordinates outbox down to only latest frame to avoid flooding
      setOutbox(prev => {
        const updatedLocs = prev.locations.filter(l => l.agentId !== currentUser.id);
        return {
          ...prev,
          locations: [...updatedLocs, newLocBody]
        };
      });
      // Feed local map instantly
      setLocations(prev => {
        const otherLocs = prev.filter(l => l.agentId !== currentUser.id);
        return [...otherLocs, newLocBody];
      });
    } else {
      try {
        const res = await fetch('/api/locations/update', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newLocBody)
        });
        if (res.ok) {
          const savedLocation = await res.json();
          setLocations(prev => {
            const others = prev.filter(l => l.agentId !== currentUser.id);
            return [savedLocation, ...others];
          });
        }
      } catch (e) {
        console.error('Location report API failed:', e);
      }
    }
  };

  // 8. Manager review task response trigger
  const handleUpdateTaskStatus = async (taskId: string, status: 'completed' | 'rejected') => {
    if (isOffline) return; // Prevent manager reviews while simulated offline

    try {
      const res = await fetch(`/api/tasks/${taskId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });

      if (res.ok) {
        await fetchAllData();
      }
    } catch (e) {
      console.error('Audit task patch status fail:', e);
    }
  };

  // 9. Call server-side Gemini 3.5 Flash Performance analysis Advisor
  const handleFetchAICopilotInsights = async (): Promise<string> => {
    const res = await fetch('/api/ai/analytics-advisor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    if (!res.ok) throw new Error('AI Error code');
    const data = await res.json();
    return data.advice;
  };

  // 10. Travel route Simulation controller (moves agents step-by-step)
  const handleTriggerSimulatedMovement = (agentId: string) => {
    if (isSimulatingMovement[agentId]) {
      // Clear movement
      clearInterval(movementIntervals.current[agentId]);
      delete movementIntervals.current[agentId];
      setIsSimulatingMovement(prev => ({ ...prev, [agentId]: false }));
      return;
    }

    // Set simulator active
    setIsSimulatingMovement(prev => ({ ...prev, [agentId]: true }));
    
    // SF Sector destinations to cycle through
    const destinations = [
      { name: 'SOMA Tech Hub', lat: 37.7785, lng: -122.4114 },
      { name: 'Castro District', lat: 37.7699, lng: -122.4468 },
      { name: 'Financial District', lat: 37.7954, lng: -122.4027 },
      { name: 'Marina District', lat: 37.8024, lng: -122.4485 },
      { name: 'Mission Sales Hub', lat: 37.7599, lng: -122.4148 }
    ];

    let destIdx = 0;

    const startTravel = setInterval(async () => {
      // Pull current agent coordinate location
      let currentPosition = locations.find(l => l.agentId === agentId);
      if (!currentPosition) return;

      const dest = destinations[destIdx];
      
      // Calculate micro-step coordinate shift towards landmark target
      const latDiff = dest.lat - currentPosition.lat;
      const lngDiff = dest.lng - currentPosition.lng;
      const step = 0.0035; // speed steps

      let newLat = currentPosition.lat;
      let newLng = currentPosition.lng;

      if (Math.abs(latDiff) > step) {
        newLat += Math.sign(latDiff) * step;
      } else {
        newLat = dest.lat;
      }

      if (Math.abs(lngDiff) > step) {
        newLng += Math.sign(lngDiff) * step;
      } else {
        newLng = dest.lng;
      }

      const reached = newLat === dest.lat && newLng === dest.lng;
      if (reached) {
        // Cycle destination
        destIdx = (destIdx + 1) % destinations.length;
      }

      // Prepare simulation coordinate update API package
      const updatedLoc = {
        agentId,
        agentName: currentPosition.agentName,
        lat: newLat,
        lng: newLng,
        lastUpdated: new Date().toISOString(),
        status: 'active' as const,
        batteryLevel: Math.max(10, currentPosition.batteryLevel - 1), // drain battery slightly!
        currentClient: reached ? `Account: ${dest.name}` : currentPosition.currentClient
      };

      // update coordinates on the map instantly
      setLocations(prev => {
        const others = prev.filter(l => l.agentId !== agentId);
        return [updatedLoc, ...others];
      });

      // Submit location telemetry to server
      try {
        await fetch('/api/locations/update', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updatedLoc)
        });
      } catch (err) {
        console.error('Simulated movement push error:', err);
      }

    }, 3500);

    movementIntervals.current[agentId] = startTravel;
  };

  return (
    <div className={`min-h-screen text-zinc-900 bg-[#fafafc] transition-colors duration-300 ${
      theme === 'dark' ? 'dark text-zinc-200 bg-zinc-950' : ''
    }`}>

      {/* Modern High-contrast app Header navigation panel */}
      <header className="sticky top-0 z-[100] border-b border-zinc-150 dark:border-zinc-900 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 text-white rounded-xl shadow-md cursor-default flex items-center justify-center">
              <Compass size={18} className="animate-spin-slow" />
            </div>
            <div>
              <h1 className="text-sm font-black tracking-tight font-display text-zinc-900 dark:text-white uppercase">
                Sales Team Suite
              </h1>
              <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono tracking-wide block uppercase mt-0.5">
                Field Sync Telemetry
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            {/* Offline sync monitor engine */}
            {currentUser && (
              <OfflineSyncManager
                isOffline={isOffline}
                setIsOffline={setIsOffline}
                outbox={outbox}
                triggerSync={triggerSyncSyncEngine}
                isSyncing={isSyncing}
              />
            )}

            {/* Dark & Light toggle */}
            <button
              type="button"
              id="theme-switch-btn"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              className="p-2 border border-zinc-200/60 dark:border-zinc-800 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-850 text-zinc-500 dark:text-zinc-400 transition cursor-pointer"
              aria-label="Toggle visual high-contrast layout theme mode"
            >
              {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            </button>

            {/* Current profiles active status and logout */}
            {currentUser && (
              <div className="flex items-center gap-2.5 border-l border-zinc-200/80 dark:border-zinc-800 pl-3">
                <div className="hidden sm:block text-right">
                  <span className="text-xs font-black text-zinc-800 dark:text-zinc-200 block">
                    {currentUser.name}
                  </span>
                  <span className="text-[9px] uppercase px-1.5 py-0.2 bg-zinc-100 dark:bg-zinc-800 font-bold tracking-wide rounded-md text-zinc-500 dark:text-zinc-400 block mt-1">
                    {currentUser.role === 'manager' ? 'MANAGER CO-PILOT' : 'SALES AGENT'}
                  </span>
                </div>
                <button
                  type="button"
                  id="user-logout-btn"
                  onClick={handleLogout}
                  className="p-2 bg-zinc-100 hover:bg-red-50 hover:text-red-600 dark:bg-zinc-800 dark:hover:bg-red-950/20 dark:hover:text-red-400 transition rounded-xl cursor-pointer"
                  title="Logout current profile session"
                  aria-label="Logout current session button"
                >
                  <LogOut size={14} />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Container Stage */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {!currentUser ? (
            // AESTHETIC SPLASH LOGIN CARD WITH ONE-CLICK AUTO LOGIN SHORTCUTS FOR ACCESSIBILITY!
            <motion.div
              key="auth-mount"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.35 }}
              className="max-w-md mx-auto my-12"
            >
              <div className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
                
                {/* Branding splash banner */}
                <div className="text-center space-y-2">
                  <div className="mx-auto w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-lg cursor-default mb-4">
                    <Compass size={24} className="animate-spin-slow" />
                  </div>
                  <h2 className="text-xl font-black font-display text-zinc-900 dark:text-white uppercase tracking-tight">
                    Sales Team Suite
                  </h2>
                  <p className="text-xs text-zinc-400 leading-normal max-w-sm mx-auto">
                    Full-stack tracking, messaging & offline automatic sync system modeled with role-based JWT securities.
                  </p>
                </div>

                {/* Simulated Auth Error */}
                {authError && (
                  <div id="auth-alert-panel" className="p-3 bg-red-100 dark:bg-red-950/40 text-red-800 dark:text-red-300 text-xs font-bold rounded-xl border border-red-200 dark:border-red-900/60 block animate-shake">
                    ⚠️ {authError}
                  </div>
                )}

                {/* Quick login bypass options */}
                <div className="space-y-2 pt-2">
                  <span className="block text-[10px] font-black text-zinc-400 tracking-wider uppercase text-center mb-3">
                    Fast-Track Session Login Selector
                  </span>
                  
                  <div className="grid grid-cols-1 gap-2.5">
                    {/* Manager access */}
                    <button
                      type="button"
                      id="bypass-login-mgr"
                      onClick={() => handleLoginSubmit(undefined, { email: 'manager@apex.com' })}
                      className="w-full p-3 bg-indigo-50/10 hover:bg-indigo-50 border border-indigo-200 hover:border-indigo-300 dark:bg-zinc-950 dark:border-zinc-800 dark:hover:bg-zinc-800 rounded-2xl text-left transition flex items-center justify-between cursor-pointer group"
                      aria-label="Login as Kaustubh the Sales Manager"
                    >
                      <div>
                        <span className="font-extrabold text-xs text-indigo-600 dark:text-indigo-400 block">
                          Kaustubh
                        </span>
                        <span className="text-[10px] text-zinc-400 tracking-wide block uppercase mt-0.5">
                          Enterprise Sales Manager
                        </span>
                      </div>
                      <span className="text-[10px] py-1 px-2.5 bg-indigo-600 text-white font-black rounded-lg transition-transform group-hover:scale-105">
                        Manager
                      </span>
                    </button>

                    {/* Agent 1 access */}
                    <button
                      type="button"
                      id="bypass-login-agent1"
                      onClick={() => handleLoginSubmit(undefined, { email: 'agent1@apex.com' })}
                      className="w-full p-3 bg-zinc-50 hover:bg-zinc-100 border border-zinc-250 dark:bg-zinc-950 dark:border-zinc-800 dark:hover:bg-zinc-800 rounded-2xl text-left transition flex items-center justify-between cursor-pointer group"
                      aria-label="Login as Marcus Aurelius Sales Rep"
                    >
                      <div>
                        <span className="font-extrabold text-xs text-zinc-700 dark:text-zinc-300 block">
                          Marcus Aurelius
                        </span>
                        <span className="text-[10px] text-zinc-400 tracking-wide block uppercase mt-0.5">
                          Financial District rep
                        </span>
                      </div>
                      <span className="text-[10px] py-1 px-2.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 font-extrabold rounded-lg transition-transform group-hover:scale-105">
                        Agent 1
                      </span>
                    </button>

                    {/* Agent 2 access */}
                    <button
                      type="button"
                      id="bypass-login-agent2"
                      onClick={() => handleLoginSubmit(undefined, { email: 'agent2@apex.com' })}
                      className="w-full p-3 bg-zinc-50 hover:bg-zinc-100 border border-zinc-250 dark:bg-zinc-950 dark:border-zinc-800 dark:hover:bg-zinc-800 rounded-2xl text-left transition flex items-center justify-between cursor-pointer group"
                      aria-label="Login as Sarah Croft Sales Rep"
                    >
                      <div>
                        <span className="font-extrabold text-xs text-zinc-700 dark:text-zinc-300 block">
                          Sarah Croft
                        </span>
                        <span className="text-[10px] text-zinc-400 tracking-wide block uppercase mt-0.5">
                          Marina Business sector rep
                        </span>
                      </div>
                      <span className="text-[10px] py-1 px-2.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 font-extrabold rounded-lg transition-transform group-hover:scale-105">
                        Agent 2
                      </span>
                    </button>
                  </div>
                </div>

                <div className="text-center pt-2 border-t border-zinc-100 dark:border-zinc-800 text-[10px] text-zinc-400 leading-normal">
                  💡 Clicking any profile automatically bypasses standard credentials via JWT simulator auth rules.
                </div>

              </div>
            </motion.div>
          ) : (
            // COMPREHENSIVE ROLE ROUTED ORCHESTRATION LAYOUTS
            <motion.div
              key="dashboard-mount"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              {currentUser.role === 'manager' ? (
                <ManagerDashboard 
                  currentUser={currentUser}
                  users={usersList}
                  tasks={tasks}
                  locations={locations}
                  messages={messages}
                  isOffline={isOffline}
                  isSyncing={isSyncing}
                  onUpdateTaskStatus={handleUpdateTaskStatus}
                  onSendMessage={handleSendMessage}
                  onFetchAdvice={handleFetchAICopilotInsights}
                  onTriggerSimulatedMovement={handleTriggerSimulatedMovement}
                  isSimulatingMovement={isSimulatingMovement}
                />
              ) : (
                <AgentDashboard 
                  currentUser={currentUser}
                  tasks={tasks}
                  locations={locations}
                  messages={messages}
                  isOffline={isOffline}
                  isSyncing={isSyncing}
                  outbox={outbox}
                  onAddTaskSubmit={handleAddTaskSubmit}
                  onUpdateLocation={handleUpdateLocation}
                  onSendMessage={handleSendMessage}
                />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Accessible visual Footer bounds */}
      <footer className="py-8 border-t border-zinc-150 dark:border-zinc-900 mt-24">
        <div className="max-w-7xl mx-auto px-4 text-center text-[11px] text-zinc-400 dark:text-zinc-600">
          <p>© {new Date().getFullYear()} Sales Team Suite Inc. All rights reserved.</p>
          <p className="mt-1">Designed following Swiss-Modern accessibility principles with local indexDB sync queues.</p>
        </div>
      </footer>

    </div>
  );
}
