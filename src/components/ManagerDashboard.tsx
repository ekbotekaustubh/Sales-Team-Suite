import { useState } from 'react';
import {
  Users, BarChart3, Clock, CheckCircle2, XCircle, Search, DollarSign,
  PieChart, ThumbsUp, ThumbsDown, MessageSquare, MapPin, Sparkles, Phone, Eye
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip as ChartTooltip, Legend, Cell, PieChart as ReChartsPie, Pie
} from 'recharts';
import { User, SalesTask, AgentLocation, Message } from '../types';
import LocationMap from './LocationMap';
import MessageBoard from './MessageBoard';
import AIConsultant from './AIConsultant';

interface ManagerDashboardProps {
  currentUser: User;
  users: User[];
  tasks: SalesTask[];
  locations: AgentLocation[];
  messages: Message[];
  isOffline: boolean;
  isSyncing: boolean;
  onUpdateTaskStatus: (taskId: string, status: 'completed' | 'rejected') => Promise<void>;
  onSendMessage: (content: string) => void;
  onFetchAdvice: () => Promise<string>;
  onTriggerSimulatedMovement: (agentId: string) => void;
  isSimulatingMovement: Record<string, boolean>;
}

export default function ManagerDashboard({
  currentUser,
  users,
  tasks,
  locations,
  messages,
  isOffline,
  isSyncing,
  onUpdateTaskStatus,
  onSendMessage,
  onFetchAdvice,
  onTriggerSimulatedMovement,
  isSimulatingMovement
}: ManagerDashboardProps) {
  const [taskFilter, setTaskFilter] = useState<'all' | 'completed' | 'pending_review' | 'rejected'>('all');
  const [selectedTaskPhoto, setSelectedTaskPhoto] = useState<string | null>(null);

  // Filter out agents
  const agents = users.filter(u => u.role === 'agent');

  // Chart telemetry data mapping (quota vs sales)
  const quotaChartData = agents.map(a => ({
    name: a.name.split(' ')[0],
    sales: a.salesMade,
    quota: a.targetQuota,
    remaining: Math.max(0, a.targetQuota - a.salesMade)
  }));

  // Calculations
  const completedSalesTotal = tasks
    .filter(t => t.status === 'completed')
    .reduce((sum, t) => sum + t.amount, 0);

  const pendingSalesTotal = tasks
    .filter(t => t.status === 'pending_review')
    .reduce((sum, t) => sum + t.amount, 0);

  const pendingCount = tasks.filter(t => t.status === 'pending_review').length;

  const filteredTasks = tasks.filter(t => {
    if (taskFilter === 'all') return true;
    return t.status === taskFilter;
  });

  return (
    <div className="space-y-6">
      
      {/* Top Overview Cards Grid */}
      <section aria-label="Executive Briefing metrics grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total revenue */}
        <div id="stat-revenue" className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl p-4 sm:p-5 flex items-center justify-between shadow-xs">
          <div>
            <span className="text-[10px] sm:text-xs font-bold text-zinc-400 dark:text-zinc-500 tracking-wider block uppercase">
              CONFIRMED PIPELINE
            </span>
            <span className="text-xl sm:text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1 block">
              ${completedSalesTotal.toLocaleString()}
            </span>
          </div>
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-2xl">
            <DollarSign size={20} />
          </div>
        </div>

        {/* Pending verification value */}
        <div id="stat-pending-val" className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl p-4 sm:p-5 flex items-center justify-between shadow-xs">
          <div>
            <span className="text-[10px] sm:text-xs font-bold text-zinc-400 dark:text-zinc-500 tracking-wider block uppercase">
              PENDING VERIFICATION
            </span>
            <span className="text-xl sm:text-2xl font-black text-amber-500 dark:text-amber-400 mt-1 block">
              ${pendingSalesTotal.toLocaleString()}
            </span>
          </div>
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 text-amber-500 dark:text-amber-400 rounded-2xl">
            <Clock size={20} />
          </div>
        </div>

        {/* Quota performance ratio */}
        <div id="stat-quota-progress" className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl p-4 sm:p-5 flex items-center justify-between shadow-xs">
          <div>
            <span className="text-[10px] sm:text-xs font-bold text-zinc-400 dark:text-zinc-500 tracking-wider block uppercase">
              TEAM ACCOMPLISHMENT
            </span>
            <span className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 block">
              72.5%
            </span>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-2xl">
            <ThumbsUp size={20} />
          </div>
        </div>

        {/* Active tracking count */}
        <div id="stat-agent-count" className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl p-4 sm:p-5 flex items-center justify-between shadow-xs">
          <div>
            <span className="text-[10px] sm:text-xs font-bold text-zinc-400 dark:text-zinc-500 tracking-wider block uppercase">
              PERSONNEL TRACKING
            </span>
            <span className="text-xl sm:text-2xl font-black text-zinc-800 dark:text-zinc-100 mt-1 block">
              {locations.filter(l => l.status === 'active').length} / {locations.length} Active
            </span>
          </div>
          <div className="p-3 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 rounded-2xl">
            <Users size={20} />
          </div>
        </div>

      </section>

      {/* Main GPS Sector Topographic Map Container */}
      <div className="grid grid-cols-1 gap-6">
        <div id="sector-map-section" className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl shadow-sm overflow-hidden min-h-[420px]">
          <LocationMap 
            locations={locations} 
            tasks={tasks}
            onTriggerSimulatedMovement={onTriggerSimulatedMovement}
            isSimulatingMovement={isSimulatingMovement}
          />
        </div>
      </div>

      {/* Dual Column Layout: ReCharts Performance visualization & Gemini Advisor */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Chart Column */}
        <div id="performance-chart-card" className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="border-b border-zinc-100 dark:border-zinc-800 pb-3 mb-4">
            <h3 className="font-bold text-xs text-zinc-700 dark:text-zinc-300 tracking-wider uppercase">
              REPRESENTATIVE QUOTA ACHIEVEMENT
            </h3>
            <p className="text-[10px] text-zinc-400 mt-0.5">Comparing sales logged vs targets Assigned (\$ USD)</p>
          </div>

          <div className="h-64 sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={quotaChartData}
                margin={{ top: 20, right: 30, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.15} />
                <XAxis dataKey="name" fontSize={11} stroke="#888888" tickLine={false} />
                <YAxis fontSize={11} stroke="#888888" tickLine={false} />
                <ChartTooltip 
                  cursor={{ fill: 'rgba(99,102,241,0.06)' }}
                  contentStyle={{
                    backgroundColor: '#1f2937',
                    borderRadius: '8px',
                    border: 'none',
                    color: '#f3f4f6',
                    fontSize: '11px'
                  }}
                />
                <Legend iconSize={8} iconType="circle" wrapperStyle={{ fontSize: '10px' }} />
                <Bar dataKey="sales" fill="#6366f1" name="Sales Closed (\$)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="quota" fill="#e4e4e7" name="Quota Target (\$)" radius={[4, 4, 0, 0]} className="dark:fill-zinc-800" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Gemini AI Strategic Review */}
        <AIConsultant onFetchAdvice={onFetchAdvice} />

      </div>

      {/* Tabular Auditing View for Completion photo uploads */}
      <div id="task-completed-audit-logs" className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl shadow-sm overflow-hidden">
        
        {/* Table header with filters */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 sm:p-5 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60">
          <div>
            <h3 className="font-bold text-xs text-zinc-700 dark:text-zinc-300 tracking-wider uppercase flex items-center gap-2">
              Deal Audit Ledger
              {pendingCount > 0 && (
                <span className="bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-[10px] font-black px-2 py-0.5 rounded-full animate-pulse">
                  {pendingCount} Pending Reviews
                </span>
              )}
            </h3>
            <p className="text-[10px] text-zinc-400 mt-0.5">Approve or reject representative completion photos</p>
          </div>

          {/* Filtering buttons */}
          <div className="flex bg-white dark:bg-zinc-850 p-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 gap-1.5">
            {(['all', 'pending_review', 'completed', 'rejected'] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setTaskFilter(filter)}
                className={`py-1 px-2.5 rounded-lg text-[10px] font-bold transition uppercase ${
                  taskFilter === filter
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                {filter.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        {/* Tasks List */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-150 dark:border-zinc-800 text-zinc-400 font-bold tracking-wider uppercase">
                <th className="p-4">Representative</th>
                <th className="p-4">Client / Contact</th>
                <th className="p-4">Contract Deal Name</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Submission Map</th>
                <th className="p-4">Invoice Photo</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 text-zinc-700 dark:text-zinc-300">
              {filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-zinc-400 italic">
                    No completion deal logs match the criteria selected.
                  </td>
                </tr>
              ) : (
                filteredTasks.map((task) => {
                  return (
                    <tr key={task.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-950/40 transition">
                      
                      {/* Name / rep profile */}
                      <td className="p-4">
                        <div className="flex items-center gap-2.5">
                          <span className="font-bold text-zinc-950 dark:text-white block">{task.agentName}</span>
                        </div>
                      </td>

                      {/* Client */}
                      <td className="p-4">
                        <div>
                          <p className="font-bold text-zinc-900 dark:text-zinc-100">{task.clientName}</p>
                          <span className="text-[10px] text-zinc-400 font-mono flex items-center gap-1 mt-0.5">
                            <Phone size={10} /> {task.clientPhone || 'No Phone logged'}
                          </span>
                        </div>
                      </td>

                      {/* Description */}
                      <td className="p-4 max-w-xs">
                        <p className="truncate text-zinc-500 dark:text-zinc-400 text-[11px]" title={task.description}>
                          {task.description || 'No description provided.'}
                        </p>
                      </td>

                      {/* Sum */}
                      <td className="p-4 font-mono font-bold text-indigo-600 dark:text-indigo-400 text-[13px]">
                        ${task.amount.toLocaleString()}
                      </td>

                      {/* GPS */}
                      <td className="p-4">
                        <span className="flex items-center gap-1 text-[10px] font-mono text-zinc-400">
                          <MapPin size={11} className="text-zinc-300" />
                          {task.lat.toFixed(4)}, {task.lng.toFixed(4)}
                        </span>
                      </td>

                      {/* Thumb */}
                      <td className="p-4">
                        <div className="relative group cursor-pointer" onClick={() => setSelectedTaskPhoto(task.photoUrl)}>
                          <img
                            src={task.photoUrl}
                            alt="Receipt invoice snapshot proof"
                            className="w-10 h-10 object-cover rounded-lg border border-zinc-250 dark:border-zinc-800 transition transform group-hover:scale-105"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 rounded-lg flex items-center justify-center transition">
                            <Eye size={12} className="text-white" />
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          task.status === 'completed'
                            ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                            : task.status === 'pending_review'
                            ? 'bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 animate-pulse'
                            : 'bg-red-100 dark:bg-red-950/40 text-red-800 dark:text-red-300'
                        }`}>
                          {task.status.replace('_', ' ')}
                        </span>
                      </td>

                      {/* Action controllers */}
                      <td className="p-4 text-right">
                        {task.status === 'pending_review' ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onUpdateTaskStatus(task.id, 'completed')}
                              className="p-1 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-[10px] transition cursor-pointer flex items-center gap-1"
                              aria-label={`Approve completion target signed for ${task.clientName}`}
                            >
                              <ThumbsUp size={11} /> Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateTaskStatus(task.id, 'rejected')}
                              className="p-1 px-2.5 bg-red-600 hover:bg-red-700 text-white rounded font-bold text-[10px] transition cursor-pointer flex items-center gap-1"
                              aria-label={`Reject deal signed for ${task.clientName}`}
                            >
                              <ThumbsDown size={11} /> Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-zinc-400 italic">Audited complete</span>
                        )}
                      </td>

                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

      </div>

      {/* Dual Column Bottom Drawer: Team messaging stream */}
      <div className="grid grid-cols-1">
        <div id="manager-team-chatboard-container" className="h-[450px]">
          <MessageBoard 
            currentUser={currentUser} 
            messages={messages} 
            onSendMessage={onSendMessage} 
            isOffline={isOffline}
          />
        </div>
      </div>

      {/* Modal Popup overlay for full receipt image previewing */}
      {selectedTaskPhoto && (
        <div
          id="photo-viewer-modal"
          onClick={() => setSelectedTaskPhoto(null)}
          className="fixed inset-0 bg-black/80 backdrop-blur-md z-[200] flex items-center justify-center p-4 animate-fade-in"
        >
          <div className="relative max-w-2xl bg-zinc-950 p-2 rounded-2xl overflow-hidden border border-zinc-800">
            <button
              type="button"
              className="absolute top-4 right-4 bg-black/60 hover:bg-black/90 p-2 rounded-full text-white cursor-pointer"
              onClick={() => setSelectedTaskPhoto(null)}
              aria-label="Close invoice snapshot"
            >
              ✕
            </button>
            <img
              src={selectedTaskPhoto}
              alt="Apex Sales complete invoice copy preview"
              className="max-h-[80vh] w-auto max-w-full rounded-xl object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>
      )}

    </div>
  );
}
