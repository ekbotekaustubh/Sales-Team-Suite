import React, { useRef, useEffect, useState } from 'react';
import { MapPin, Navigation, Compass, Shield, Users, HelpCircle, Activity } from 'lucide-react';
import { AgentLocation, SalesTask } from '../types';

interface LocationMapProps {
  locations: AgentLocation[];
  tasks: SalesTask[];
  onTriggerSimulatedMovement?: (agentId: string) => void;
  isSimulatingMovement?: Record<string, boolean>;
}

// Map Landmark Definitions of San Francisco (scaled to coordinates)
const LANDMARKS = [
  { name: 'Financial District', lat: 37.7954, lng: -122.4027, radius: 15 },
  { name: 'Marina District', lat: 37.8024, lng: -122.4485, radius: 15 },
  { name: 'Castro District', lat: 37.7699, lng: -122.4468, radius: 15 },
  { name: 'SOMA Tech Hub', lat: 37.7785, lng: -122.4114, radius: 20 },
  { name: 'Mission Sales Hub', lat: 37.7599, lng: -122.4148, radius: 18 },
  { name: 'Fisherman\'s Wharf', lat: 37.8080, lng: -122.4177, radius: 15 },
  { name: 'Golden Gate Park Corp', lat: 37.7694, lng: -122.4862, radius: 25 },
];

export default function LocationMap({
  locations,
  tasks,
  onTriggerSimulatedMovement,
  isSimulatingMovement = {}
}: LocationMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 750, height: 420 });
  const [selectedAgent, setSelectedAgent] = useState<AgentLocation | null>(null);
  const [selectedTask, setSelectedTask] = useState<SalesTask | null>(null);
  const [mapScale, setMapScale] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });

  // Handle Canvas Resizing
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (let entry of entries) {
        const { width, height } = entry.contentRect;
        setDimensions({
          width: Math.max(width, 320),
          height: Math.max(height || 380, 420)
        });
      }
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Map SF Lat/Lng coordinates directly into Canvas Cartesian boundaries
  // SF Bounds: Lat 37.75 - 37.82, Lng -122.49 - -122.39
  const coordinateToCanvas = (lat: number, lng: number) => {
    const minLat = 37.75;
    const maxLat = 37.82;
    const minLng = -122.49;
    const maxLng = -122.39;

    // percentage of coordinate range
    const xPercent = (lng - minLng) / (maxLng - minLng);
    const yPercent = (maxLat - lat) / (maxLat - minLat); // y splits downwards in math coordinate spaces

    // scale to dimensions
    const padding = 45;
    const x = padding + xPercent * (dimensions.width - 2 * padding) + panOffset.x;
    const y = padding + yPercent * (dimensions.height - 2 * padding) + panOffset.y;

    return { x, y };
  };

  // Map Canvas clicks back into proximity of objects
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    let clickedOnSomething = false;

    // 1. Check check clicks on Agents
    for (const loc of locations) {
      const pos = coordinateToCanvas(loc.lat, loc.lng);
      const distance = Math.hypot(pos.x - clickX, pos.y - clickY);
      if (distance < 20) {
        setSelectedAgent(loc);
        setSelectedTask(null);
        clickedOnSomething = true;
        break;
      }
    }

    // 2. Check check clicks on Tasks if no agent clicked
    if (!clickedOnSomething) {
      for (const task of tasks) {
        const pos = coordinateToCanvas(task.lat, task.lng);
        const distance = Math.hypot(pos.x - clickX, pos.y - clickY);
        if (distance < 16) {
          setSelectedTask(task);
          setSelectedAgent(null);
          clickedOnSomething = true;
          break;
        }
      }
    }

    if (!clickedOnSomething) {
      setSelectedAgent(null);
      setSelectedTask(null);
    }
  };

  // Perform dynamic HTML5 Canvas graphic drawing!
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isDarkMode = document.documentElement.classList.contains('dark');

    // Clear background
    ctx.clearRect(0, 0, dimensions.width, dimensions.height);
    
    // Base colors based on active theme matching "Clean Minimalism" guidelines
    const gridColor = isDarkMode ? 'rgba(30, 41, 59, 0.35)' : 'rgba(226, 232, 240, 0.6)';
    const coastColor = isDarkMode ? '#0f1115' : '#f1f5f9';
    const textColor = isDarkMode ? '#e2e8f0' : '#0f172a';
    const subTextColor = isDarkMode ? '#94a3b8' : '#475569';
    const landmarkFill = isDarkMode ? 'rgba(59, 130, 246, 0.04)' : 'rgba(37, 99, 235, 0.02)';
    const landmarkStroke = isDarkMode ? 'rgba(59, 130, 246, 0.2)' : 'rgba(37, 99, 235, 0.1)';

    // 1. Draw Grid telemetry lines
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    const gridSpacing = 40;
    for (let x = 0; x < dimensions.width; x += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, dimensions.height);
      ctx.stroke();
    }
    for (let y = 0; y < dimensions.height; y += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(dimensions.width, y);
      ctx.stroke();
    }

    // 2. Draw Simulated San Francisco Bay coastline shape
    ctx.fillStyle = coastColor;
    ctx.beginPath();
    // Start at bottom left
    ctx.moveTo(0, dimensions.height);
    ctx.lineTo(dimensions.width * 0.45, dimensions.height);
    // Draw coastline curvature
    ctx.quadraticCurveTo(dimensions.width * 0.48, dimensions.height * 0.72, dimensions.width * 0.52, dimensions.height * 0.65);
    ctx.bezierCurveTo(dimensions.width * 0.55, dimensions.height * 0.50, dimensions.width * 0.68, dimensions.height * 0.42, dimensions.width * 0.75, dimensions.height * 0.35);
    ctx.quadraticCurveTo(dimensions.width * 0.85, dimensions.height * 0.20, dimensions.width, dimensions.height * 0.10);
    ctx.lineTo(dimensions.width, dimensions.height);
    ctx.closePath();
    ctx.fill();

    // 3. Render Landmark visual zones
    LANDMARKS.forEach(l => {
      const pos = coordinateToCanvas(l.lat, l.lng);
      
      // Outer ripple
      ctx.fillStyle = landmarkFill;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, l.radius * 2.2, 0, 2 * Math.PI);
      ctx.fill();

      // Inner boundary
      ctx.strokeStyle = landmarkStroke;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, l.radius * 1.5, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]); // clear dash

      // Landmark Label
      ctx.fillStyle = subTextColor;
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(l.name.toUpperCase(), pos.x, pos.y + l.radius * 2.8);
    });

    // 4. Draw route pathways overlays for active agents to client marks
    locations.forEach(loc => {
      if (loc.currentClient) {
        // Find if we have a task for this client
        const t = tasks.find(tsk => tsk.clientName === loc.currentClient && tsk.agentId === loc.agentId);
        if (t) {
          const start = coordinateToCanvas(loc.lat, loc.lng);
          const end = coordinateToCanvas(t.lat, t.lng);

          // Path Line
          ctx.strokeStyle = 'rgba(99, 102, 241, 0.4)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([2, 5]);
          ctx.beginPath();
          ctx.moveTo(start.x, start.y);
          ctx.lineTo(end.x, end.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    });

    // 5. Draw Task pins (submitted completions)
    tasks.forEach(task => {
      const pos = coordinateToCanvas(task.lat, task.lng);
      const isPending = task.status === 'pending_review';
      const isRejected = task.status === 'rejected';

      const taskColor = isPending ? '#f59e0b' : isRejected ? '#ef4444' : '#10b981';

      // Outer circle aura
      ctx.fillStyle = isPending ? 'rgba(245, 158, 11, 0.15)' : isRejected ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 14, 0, 2 * Math.PI);
      ctx.fill();

      // Mini diamond node
      ctx.fillStyle = taskColor;
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y - 7);
      ctx.lineTo(pos.x + 7, pos.y);
      ctx.lineTo(pos.x, pos.y + 7);
      ctx.lineTo(pos.x - 7, pos.y);
      ctx.closePath();
      ctx.fill();

      // Core white dot
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 2.5, 0, 2 * Math.PI);
      ctx.fill();

      // Client caption
      ctx.fillStyle = textColor;
      ctx.font = 'semibold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`$${task.amount}`, pos.x, pos.y - 12);
    });

    // 6. Draw Agents glowing nodes
    locations.forEach(loc => {
      const pos = coordinateToCanvas(loc.lat, loc.lng);
      const isSelected = selectedAgent?.agentId === loc.agentId;
      
      const statusColor = loc.status === 'active' ? '#10b981' : loc.status === 'away' ? '#f59e0b' : '#6b7280';

      // Concentric GPS waves for active agents
      if (loc.status === 'active') {
        const pulseRadius = 14 + (Date.now() % 1000) / 100;
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, pulseRadius, 0, 2 * Math.PI);
        ctx.stroke();
      }

      // Pin backing shield
      ctx.fillStyle = statusColor;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 9, 0, 2 * Math.PI);
      ctx.fill();

      // White ring
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 9, 0, 2 * Math.PI);
      ctx.stroke();

      // Core agent initial abbreviation
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const initials = loc.agentName.split(' ').map(n => n[0]).join('').substring(0, 2);
      ctx.fillText(initials, pos.x, pos.y);

      // Selected ring helper
      if (isSelected) {
        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 13, 0, 2 * Math.PI);
        ctx.stroke();
      }

      // Name flag annotation
      ctx.fillStyle = isDarkMode ? 'rgba(24, 24, 27, 0.85)' : 'rgba(255, 255, 255, 0.85)';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(` ${loc.agentName.split(' ')[0]}`, pos.x + 11, pos.y + 3);
    });

    // 7. Add Topographic map borders aligned with Clean Minimalism border lines
    ctx.strokeStyle = isDarkMode ? '#1e293b' : '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, dimensions.width, dimensions.height);

    ctx.fillStyle = subTextColor;
    ctx.font = '8px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('GIS FIELD MONITOR: REGION-CA-SF7', 15, dimensions.height - 15);

  }, [dimensions, locations, tasks, selectedAgent, panOffset]);

  return (
    <div className="flex flex-col h-full">
      {/* Map Interactive Control Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 rounded-t-xl text-zinc-700 dark:text-zinc-300">
        <div className="flex items-center gap-2">
          <Activity size={16} className="text-emerald-500 animate-pulse" />
          <span className="text-xs font-bold tracking-wider">SF SECTOR TRACKING GRID</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-zinc-400">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500"></span> Agent Active
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 bg-yellow-500 transform rotate-45 inline-block"></span> Order Completed
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 flex-1">
        
        {/* HTML5 Canvas Telemetry View */}
        <div ref={containerRef} className="lg:col-span-3 relative bg-zinc-50 dark:bg-zinc-950 flex-1 min-h-[380px]">
          <canvas
            ref={canvasRef}
            width={dimensions.width}
            height={dimensions.height}
            onClick={handleCanvasClick}
            className="w-full h-full block cursor-crosshair transition-colors"
          />

          {/* Compass Icon Overlay */}
          <div className="absolute top-4 right-4 bg-white/70 dark:bg-black/40 backdrop-blur-md p-1.5 rounded-full border border-zinc-200/50 dark:border-zinc-800/50 pointer-events-none">
            <Compass size={22} className="text-indigo-600 dark:text-indigo-400 animate-spin-slow" />
          </div>

          {/* Selected Overlay detail popup */}
          {selectedAgent && (
            <div className="absolute bottom-4 left-4 right-4 sm:left-4 sm:right-auto bg-white dark:bg-zinc-900 p-3 rounded-xl shadow-xl border border-zinc-100 dark:border-zinc-800 max-w-sm text-xs z-50 animate-fade-in">
              <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2 mb-2">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-emerald-500"></div>
                  <span className="font-bold text-zinc-900 dark:text-white">{selectedAgent.agentName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAgent(null)}
                  className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                >
                  ✕
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 text-zinc-600 dark:text-zinc-400 leading-relaxed text-[11px]">
                <div>
                  <span className="text-zinc-400 block text-[9px]">COORDINATES</span>
                  <span className="font-mono text-zinc-800 dark:text-zinc-200 text-[10px]">
                    {selectedAgent.lat.toFixed(5)}N, {selectedAgent.lng.toFixed(5)}W
                  </span>
                </div>
                <div>
                  <span className="text-zinc-400 block text-[9px]">BATTERY POWER</span>
                  <span className="font-bold text-zinc-800 dark:text-zinc-200">
                    🔋 {selectedAgent.batteryLevel}%
                  </span>
                </div>
                <div>
                  <span className="text-zinc-400 block text-[9px]">STATUS</span>
                  <span className="capitalize px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-[10px] font-semibold">
                    {selectedAgent.status}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-400 block text-[9px]">ACTIVE CLIENT</span>
                  <span className="truncate block font-bold text-indigo-600 dark:text-indigo-400">
                    {selectedAgent.currentClient || 'No Account assigned'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Selected Task details overlay */}
          {selectedTask && (
            <div className="absolute bottom-4 left-4 right-4 sm:left-4 sm:right-auto bg-white dark:bg-zinc-900 p-3 rounded-xl shadow-xl border border-zinc-100 dark:border-zinc-800 max-w-sm text-xs z-50 animate-fade-in">
              <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2 mb-2">
                <span className="font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                  💼 Deal Completion Audit
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedTask(null)}
                  className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                >
                  ✕
                </button>
              </div>
              <div className="flex items-start gap-2.5">
                {taskPhotoElement(selectedTask.photoUrl)}
                <div className="flex-1 text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  <div>
                    <span className="text-zinc-400 text-[9px] block">CLIENT</span>
                    <span className="font-bold text-zinc-900 dark:text-white">{selectedTask.clientName}</span>
                  </div>
                  <div>
                    <span className="text-zinc-400 text-[9px] block">AMOUNT</span>
                    <span className="text-indigo-600 dark:text-indigo-400 font-bold">$ {selectedTask.amount.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-zinc-400 text-[9px] block">REPRESENTATIVE</span>
                    <span>{selectedTask.agentName}</span>
                  </div>
                  <div>
                    <span className="text-zinc-400 text-[9px] block">STATUS</span>
                    <span className={`px-1 rounded-full text-[9px] font-bold ${
                      selectedTask.status === 'completed'
                        ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                        : selectedTask.status === 'pending_review'
                        ? 'bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                        : 'bg-red-100 dark:bg-red-950/40 text-red-800 dark:text-red-300'
                    }`}>
                      {selectedTask.status}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Rep Simulation Sidebar Telemetry */}
        <div id="reps-telemetry-panel" className="bg-white dark:bg-zinc-900 border-t lg:border-t-0 lg:border-l border-zinc-100 dark:border-zinc-800 p-3 sm:p-4 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-zinc-700 dark:text-zinc-300 mb-3">
            <Users size={14} className="text-indigo-500" />
            <span>Rep Sim Telemetry</span>
          </div>
          
          <p className="text-zinc-500 dark:text-zinc-400 leading-relaxed text-[11px] mb-4">
            Test manager coordinate viewing by triggering instant representative travels. Moves their icons around SF landmarks in real-time.
          </p>

          <div className="space-y-3.5">
            {locations.map((loc) => {
              const moving = isSimulatingMovement[loc.agentId];
              return (
                <div
                  key={loc.agentId}
                  className="p-2.5 rounded-xl border border-zinc-100 dark:border-zinc-800 hover:border-zinc-200 dark:hover:border-zinc-700 transition"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-zinc-800 dark:text-zinc-200">
                      {loc.agentName.split(' ')[0]}
                    </span>
                    <span className={`h-1.5 w-1.5 rounded-full ${
                      loc.status === 'active' ? 'bg-emerald-500' : 'bg-yellow-500'
                    }`} />
                  </div>
                  
                  <div className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono mb-2">
                    {loc.lat.toFixed(4)}N, {loc.lng.toFixed(4)}W
                  </div>

                  {onTriggerSimulatedMovement && (
                    <button
                      type="button"
                      onClick={() => onTriggerSimulatedMovement(loc.agentId)}
                      className={`w-full py-1.5 px-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition ${
                        moving
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 cursor-not-allowed'
                          : 'bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/60 text-indigo-600 dark:text-indigo-400'
                      }`}
                    >
                      <Navigation size={10} className={moving ? 'animate-spin' : ''} />
                      {moving ? 'Travel Active...' : 'Simulate Ride'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// Helper block to avoid code breaks
function taskPhotoElement(photoUrl: string) {
  if (photoUrl.startsWith('data:')) {
    return <img src={photoUrl} alt="Audit Invoice snapshot" className="w-16 h-16 object-cover rounded-md border border-zinc-200" referrerPolicy="no-referrer" />;
  }
  return <img src={photoUrl} alt="Audit Invoice snapshot" className="w-16 h-16 object-cover rounded-md border border-zinc-200" referrerPolicy="no-referrer" />;
}
