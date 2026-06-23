import React, { useState, useRef } from 'react';
import {
  Cloud, CloudOff, RefreshCw, Send, CheckCircle2, TrendingUp,
  MapPin, Camera, ClipboardList, Phone, UploadCloud, Check, UserCheck, AlertTriangle
} from 'lucide-react';
import { User, SalesTask, AgentLocation, Message } from '../types';
import MessageBoard from './MessageBoard';

interface AgentDashboardProps {
  currentUser: User;
  tasks: SalesTask[];
  locations: AgentLocation[];
  messages: Message[];
  isOffline: boolean;
  isSyncing: boolean;
  outbox: {
    messages: Message[];
    tasks: SalesTask[];
    locations: AgentLocation[];
  };
  onAddTaskSubmit: (taskData: Omit<SalesTask, 'id' | 'agentName' | 'status' | 'timestamp'>) => void;
  onUpdateLocation: (locationData: Omit<AgentLocation, 'agentName' | 'lastUpdated'>) => void;
  onSendMessage: (content: string) => void;
}

// Stylized contract receipt placeholders agents can quickly "mock scan"
const MOCK_INVOICES = [
  { name: 'SaaS Agreement Approved', url: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=300&q=80' },
  { name: 'Retail Hardware POS Delivered', url: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=300&q=80' },
  { name: 'Logistics Fleet Agreement Signing', url: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=300&q=80' },
  { name: 'Telecom Infrastructure Audit Completed', url: 'https://images.unsplash.com/photo-1542744173-8e0856274439?auto=format&fit=crop&w=300&q=80' }
];

export default function AgentDashboard({
  currentUser,
  tasks,
  locations,
  messages,
  isOffline,
  isSyncing,
  outbox,
  onAddTaskSubmit,
  onUpdateLocation,
  onSendMessage
}: AgentDashboardProps) {
  // Deal Submission states
  const [clientName, setClientName] = useState('');
  const [dealAmount, setDealAmount] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [dealDescription, setDealDescription] = useState('');
  const [selectedInvoiceUrl, setSelectedInvoiceUrl] = useState(MOCK_INVOICES[0].url);
  const [customPhotoBase64, setCustomPhotoBase64] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState('');

  // Agent location states
  const myLocationState = locations.find(l => l.agentId === currentUser.id) || {
    lat: 37.7749,
    lng: -122.4194,
    status: 'active' as const,
    batteryLevel: 98,
    currentClient: ''
  };

  const [currentLat, setCurrentLat] = useState(myLocationState.lat);
  const [currentLng, setCurrentLng] = useState(myLocationState.lng);
  const [agentStatus, setAgentStatus] = useState<'active' | 'away' | 'offline'>(myLocationState.status);
  const [batteryCharge, setBatteryCharge] = useState(myLocationState.batteryLevel);

  // File drag & drop references
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Quota accomplishments
  const quotaPercentage = Math.min(100, Math.round((currentUser.salesMade / currentUser.targetQuota) * 100));

  // Handle Photo selection/drag
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCustomPhotoBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Preset predefined Landmark Coordinates SF quick update
  const PRESET_LANDMARKS = [
    { name: 'Downtown SF Hub', lat: 37.7954, lng: -122.4027 },
    { name: 'Castro District Office', lat: 37.7699, lng: -122.4468 },
    { name: 'Marina Business Sector', lat: 37.8024, lng: -122.4485 },
    { name: 'SOMA Incubator Base', lat: 37.7785, lng: -122.4114 },
    { name: 'Golden Gate Park Corp Area', lat: 37.7694, lng: -122.4862 }
  ];

  const handleApplyPresetCoordinates = (landmark: typeof PRESET_LANDMARKS[0]) => {
    setCurrentLat(landmark.lat);
    setCurrentLng(landmark.lng);
    
    onUpdateLocation({
      agentId: currentUser.id,
      lat: landmark.lat,
      lng: landmark.lng,
      status: agentStatus,
      batteryLevel: batteryCharge,
      currentClient: myLocationState.currentClient
    });

    triggerTemporaryToast(`GPS coordinate simulated to ${landmark.name}`);
  };

  const triggerTemporaryToast = (message: string) => {
    setSuccessToast(message);
    setTimeout(() => setSuccessToast(''), 3000);
  };

  const handleTaskFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName || !dealAmount) return;

    const taskPhoto = customPhotoBase64 || selectedInvoiceUrl;

    onAddTaskSubmit({
      agentId: currentUser.id,
      clientName,
      amount: parseFloat(dealAmount) || 0,
      photoUrl: taskPhoto,
      lat: currentLat,
      lng: currentLng,
      clientPhone,
      description: dealDescription
    });

    // Reset Form
    setClientName('');
    setDealAmount('');
    setClientPhone('');
    setDealDescription('');
    setCustomPhotoBase64(null);

    triggerTemporaryToast(
      isOffline 
        ? "Task saved locally to Outbox! Auto-syncs when online." 
        : "Deal submitted to manager audit queue successfully!"
    );
  };

  const handleUpdateStatusOrBattery = (statusVal: typeof agentStatus, batteryVal: number) => {
    setAgentStatus(statusVal);
    setBatteryCharge(batteryVal);
    onUpdateLocation({
      agentId: currentUser.id,
      lat: currentLat,
      lng: currentLng,
      status: statusVal,
      batteryLevel: batteryVal,
      currentClient: myLocationState.currentClient
    });
  };

  return (
    <div className="space-y-6">

      {/* Sync State Banner warnings */}
      {isOffline && (
        <div id="offline-agent-alert-banner" className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 p-3 sm:p-4 rounded-xl flex items-start gap-3">
          <AlertTriangle className="text-amber-500 shrink-0 mt-0.5" size={18} />
          <div>
            <h4 className="font-bold text-xs text-amber-800 dark:text-amber-300">Offline Field mode is ACTIVE</h4>
            <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5 leading-normal">
              Any coordinate movements, sales contract reports, or team postings will log locally into the outbox. 
              They will automatically reconcile and publish to manager {locations.find(l => l.agentId === 'manager1')?.agentName || 'Kaustubh'} once connections restore.
            </p>
          </div>
        </div>
      )}

      {/* Top metrics: Target Quota achievement gauge */}
      <section aria-label="Personal Quota progress bar" className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-bold uppercase tracking-wider block">
              QUOTA PROGRESS GRAPH
            </span>
            <span className="text-lg font-black text-zinc-800 dark:text-zinc-100 mt-1 block">
              You closed <span className="text-indigo-600 dark:text-indigo-400">${currentUser.salesMade.toLocaleString()}</span> out of your target quota of ${currentUser.targetQuota.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center gap-2 bg-indigo-50 dark:bg-indigo-950/40 px-3 py-1.5 rounded-full text-indigo-700 dark:text-indigo-300 text-xs font-black self-start sm:self-auto">
            <TrendingUp size={14} />
            <span>{quotaPercentage}% Accomplished</span>
          </div>
        </div>

        {/* Quota Progress Bar */}
        <div className="relative w-full h-3 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
          <div
            className="absolute top-0 bottom-0 left-0 bg-indigo-600 dark:bg-indigo-500 rounded-full transition-all duration-500"
            style={{ width: `${quotaPercentage}%` }}
          />
        </div>
        <div className="flex justify-between items-center mt-2 text-[10px] text-zinc-400">
          <span>Starting Sales: $0</span>
          <span>Target Quota Limit: ${currentUser.targetQuota.toLocaleString()}</span>
        </div>
      </section>

      {/* Main Form Fields and Map Presets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Contract submit task form */}
        <div id="contract-deal-submission-panel" className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl p-4 sm:p-5 shadow-sm space-y-4">
          <div className="border-b border-zinc-100 dark:border-zinc-800 pb-3">
            <h3 className="font-bold text-xs text-zinc-700 dark:text-zinc-300 tracking-wider uppercase flex items-center gap-1.5">
              <ClipboardList size={14} className="text-indigo-500" />
              <span>Log Completed Sale Contract</span>
            </h3>
            <p className="text-[10px] text-zinc-400 mt-0.5">Will automatically seal your current location as deal coordinates</p>
          </div>

          <form onSubmit={handleTaskFormSubmit} className="space-y-4 text-xs">
            
            {/* Client Name \& Deal Amount row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1" htmlFor="client-name">
                  Client Account Name *
                </label>
                <input
                  type="text"
                  id="client-name"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="e.g. Centurion Technology Inc."
                  required
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-850 rounded-xl focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1" htmlFor="deal-amount">
                  Contract Amount ($ USD) *
                </label>
                <input
                  type="number"
                  id="deal-amount"
                  value={dealAmount}
                  onChange={(e) => setDealAmount(e.target.value)}
                  placeholder="e.g. 4500"
                  required
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-850 rounded-xl focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>

            {/* Client phone \& detailed description */}
            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1" htmlFor="client-phone">
                  Contact Phone Number
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-3 flex items-center text-zinc-400">
                    <Phone size={12} />
                  </span>
                  <input
                    type="tel"
                    id="client-phone"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="e.g. +1 (415) 555-0199"
                    className="w-full pl-9 pr-3 py-2 bg-zinc-50 dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-850 rounded-xl focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1" htmlFor="deal-desc">
                  Deal Deliverable Details
                </label>
                <textarea
                  id="deal-desc"
                  rows={2}
                  value={dealDescription}
                  onChange={(e) => setDealDescription(e.target.value)}
                  placeholder="e.g. Implemented 5 license keys, customized CRM dashboard, finalized setup complete."
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-850 rounded-xl focus:border-indigo-600 focus:outline-none placeholder-zinc-500"
                />
              </div>
            </div>

            {/* Photo upload \& document mock select */}
            <div>
              <span className="block text-[10px] font-bold text-zinc-400 uppercase mb-1">
                Receipt Verification Document *
              </span>
              
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
                {MOCK_INVOICES.map((inv) => {
                  const isSelected = selectedInvoiceUrl === inv.url && !customPhotoBase64;
                  return (
                    <button
                      key={inv.name}
                      type="button"
                      onClick={() => {
                        setSelectedInvoiceUrl(inv.url);
                        setCustomPhotoBase64(null);
                      }}
                      className={`relative rounded-xl overflow-hidden aspect-square border-2 transition ${
                        isSelected
                          ? 'border-indigo-600 scale-[1.03] shadow-md'
                          : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300'
                      }`}
                    >
                      <img
                        src={inv.url}
                        alt={inv.name}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-black/40 flex items-end p-1">
                        <span className="text-[8px] text-white opacity-90 truncate w-full block">
                          {inv.name}
                        </span>
                      </div>
                      {isSelected && (
                        <span className="absolute top-1 right-1 bg-indigo-600 text-white p-0.5 rounded-full">
                          <Check size={8} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Advanced Custom Camera scan simulator uploader standard */}
              <div
                id="camera-scan-dropzone"
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-3 text-center transition-all cursor-pointer ${
                  customPhotoBase64
                    ? 'border-indigo-500 bg-indigo-50/10'
                    : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-350 dark:hover:border-zinc-700'
                }`}
              >
                {customPhotoBase64 ? (
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                      <img src={customPhotoBase64} alt="Preloaded camera proof copy" className="w-8 h-8 object-cover rounded-md border border-indigo-200" referrerPolicy="no-referrer" />
                      <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold">Custom Photo file attached!</span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCustomPhotoBase64(null);
                      }}
                      className="text-red-500 font-bold hover:text-red-700 text-[10px]"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center">
                    <Camera size={18} className="text-zinc-400 dark:text-zinc-500 mb-1" />
                    <p className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold">Tap to Camera Snap / File Drag Drop</p>
                    <p className="text-[9px] text-zinc-400 dark:text-zinc-500 mt-0.5">Captures actual camera lens details</p>
                  </div>
                )}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/*"
                  className="hidden"
                />
              </div>

            </div>

            {/* Submission triggers */}
            <button
              type="submit"
              id="submit-deal-form-btn"
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold tracking-wider uppercase shadow-md transition-all hover:scale-[1.01] hover:shadow-lg cursor-pointer"
            >
              Sign & Report Contract
            </button>

          </form>
        </div>

        {/* GPS location telemetry controller */}
        <div id="simulated-field-coordinate-panel" className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl p-4 sm:p-5 shadow-sm space-y-4">
          <div className="border-b border-zinc-100 dark:border-zinc-800 pb-3">
            <h3 className="font-bold text-xs text-zinc-700 dark:text-zinc-300 tracking-wider uppercase flex items-center gap-1.5">
              <MapPin size={14} className="text-emerald-500" />
              <span>Simulated Field GPS Tracking</span>
            </h3>
            <p className="text-[10px] text-zinc-400 mt-0.5">Simulate real-time location coordinate tracking feeds (San Francisco Area)</p>
          </div>

          <div className="space-y-4">
            
            {/* Presets Grid */}
            <div>
              <span className="block text-[10px] font-bold text-zinc-400 uppercase mb-2">
                Fast Travel Presets Landmarks
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PRESET_LANDMARKS.map((landmark) => {
                  const isActive = Math.abs(currentLat - landmark.lat) < 0.001 && Math.abs(currentLng - landmark.lng) < 0.001;
                  return (
                    <button
                      key={landmark.name}
                      type="button"
                      onClick={() => handleApplyPresetCoordinates(landmark)}
                      className={`p-2.5 rounded-xl text-left border transition flex flex-col ${
                        isActive
                          ? 'bg-emerald-50 border-emerald-300 dark:bg-emerald-950/20 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                          : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-150 dark:border-zinc-850 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100'
                      }`}
                    >
                      <span className="font-bold text-[10px] block truncate">{landmark.name}</span>
                      <span className="font-mono text-[9px] text-zinc-400 mt-0.5 block">
                        {landmark.lat.toFixed(3)}, {landmark.lng.toFixed(3)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Manual controls override */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-2">
              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1">
                  Manual Latitude
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={currentLat}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 37.7749;
                    setCurrentLat(val);
                    onUpdateLocation({ agentId: currentUser.id, lat: val, lng: currentLng, status: agentStatus, batteryLevel: batteryCharge });
                  }}
                  className="w-full px-3 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-850 rounded-xl focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1">
                  Manual Longitude
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={currentLng}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || -122.4194;
                    setCurrentLng(val);
                    onUpdateLocation({ agentId: currentUser.id, lat: currentLat, lng: val, status: agentStatus, batteryLevel: batteryCharge });
                  }}
                  className="w-full px-3 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-850 rounded-xl focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>

            {/* Battery state \& active status indicators */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-zinc-100 dark:border-zinc-800 pt-4">
              <div>
                <span className="block text-[10px] font-bold text-zinc-400 uppercase mb-2">Simulated Duty Status</span>
                <div className="flex gap-2">
                  {(['active', 'away'] as const).map((status) => {
                    const isActive = agentStatus === status;
                    return (
                      <button
                        key={status}
                        type="button"
                        onClick={() => handleUpdateStatusOrBattery(status, batteryCharge)}
                        className={`capitalize py-1.5 px-3.5 rounded-xl font-bold text-xs transition ${
                          isActive
                            ? 'bg-indigo-600 text-white shadow-md'
                            : 'bg-zinc-50 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 border border-zinc-200'
                        }`}
                      >
                        {status}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Battery slide */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="block text-[10px] font-bold text-zinc-400 uppercase">Sim Battery Power</span>
                  <span className="text-[10px] font-bold text-zinc-800 dark:text-zinc-200 font-mono">🔋 {batteryCharge}%</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="100"
                  value={batteryCharge}
                  onChange={(e) => {
                    const val = parseInt(e.target.value);
                    handleUpdateStatusOrBattery(agentStatus, val);
                  }}
                  className="w-full accent-indigo-600 block h-1.5 bg-zinc-100 rounded-lg cursor-pointer"
                />
              </div>
            </div>

          </div>
        </div>

      </div>

      {/* Team wide messaging chat board */}
      <div className="grid grid-cols-1">
        <div id="agent-wide-chat-board" className="h-[430px]">
          <MessageBoard
            currentUser={currentUser}
            messages={messages}
            onSendMessage={onSendMessage}
            isOffline={isOffline}
          />
        </div>
      </div>

      {/* Success telemetry notifications widget */}
      {successToast && (
        <div id="agent-telemetry-success-toast" className="fixed bottom-6 right-6 bg-zinc-900 border border-zinc-800 p-3.5 rounded-2xl shadow-2xl z-[300] flex items-center gap-2.5 max-w-sm text-xs text-white animate-bounce">
          <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
          <span className="font-semibold leading-normal">{successToast}</span>
        </div>
      )}

    </div>
  );
}
