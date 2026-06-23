export type UserRole = 'manager' | 'agent';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar: string;
  phone: string;
  targetQuota: number;
  salesMade: number;
}

export interface SalesTask {
  id: string;
  agentId: string;
  agentName: string;
  clientName: string;
  amount: number;
  status: 'completed' | 'pending_review' | 'rejected';
  photoUrl: string; // Base64 or mock image url
  lat: number;
  lng: number;
  timestamp: string;
  clientPhone: string;
  description: string;
}

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  recipientId: string; // 'all' or specific user id
  content: string;
  timestamp: string;
  offlineSimulated?: boolean;
}

export interface AgentLocation {
  agentId: string;
  agentName: string;
  lat: number;
  lng: number;
  lastUpdated: string;
  status: 'active' | 'away' | 'offline';
  batteryLevel: number;
  currentClient?: string;
}

export interface SyncBundle {
  messages: Message[];
  tasks: SalesTask[];
  locations: AgentLocation[];
}
