import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Enable large JSON bodies for base64 photo uploads
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Setup simple local file-based persistent DB path
const DB_PATH = path.join(process.cwd(), "database.json");

// Helper to load database
interface DatabaseState {
  users: Array<{
    id: string;
    email: string;
    name: string;
    role: "manager" | "agent";
    avatar: string;
    phone: string;
    targetQuota: number;
    salesMade: number;
    password?: string;
  }>;
  tasks: Array<{
    id: string;
    agentId: string;
    agentName: string;
    clientName: string;
    amount: number;
    status: "completed" | "pending_review" | "rejected";
    photoUrl: string;
    lat: number;
    lng: number;
    timestamp: string;
    clientPhone: string;
    description: string;
  }>;
  messages: Array<{
    id: string;
    senderId: string;
    senderName: string;
    senderRole: "manager" | "agent";
    recipientId: string;
    content: string;
    timestamp: string;
    offlineSimulated?: boolean;
  }>;
  locations: Array<{
    agentId: string;
    agentName: string;
    lat: number;
    lng: number;
    lastUpdated: string;
    status: "active" | "away" | "offline";
    batteryLevel: number;
    currentClient?: string;
  }>;
}

const initialDB: DatabaseState = {
  users: [
    {
      id: "manager1",
      email: "manager@apex.com",
      name: "Kaustubh (Manager)",
      role: "manager",
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80",
      phone: "+1 (555) 0192",
      targetQuota: 50000,
      salesMade: 35700,
      password: "password"
    },
    {
      id: "agent1",
      email: "agent1@apex.com",
      name: "Marcus Aurelius",
      role: "agent",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80",
      phone: "+1 (555) 0145",
      targetQuota: 15000,
      salesMade: 9400,
      password: "password"
    },
    {
      id: "agent2",
      email: "agent2@apex.com",
      name: "Sarah Croft",
      role: "agent",
      avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80",
      phone: "+1 (555) 0167",
      targetQuota: 20000,
      salesMade: 14800,
      password: "password"
    },
    {
      id: "agent3",
      email: "agent3@apex.com",
      name: "Jin Sakai",
      role: "agent",
      avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80",
      phone: "+1 (555) 0188",
      targetQuota: 15000,
      salesMade: 11500,
      password: "password"
    }
  ],
  tasks: [
    {
      id: "task-101",
      agentId: "agent1",
      agentName: "Marcus Aurelius",
      clientName: "Centurion Corp",
      amount: 4500,
      status: "completed",
      photoUrl: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=600&q=80",
      lat: 37.7954,
      lng: -122.4027,
      timestamp: new Date(Date.now() - 3600000 * 5).toISOString(),
      clientPhone: "+1 (415) 332-9011",
      description: "Signed contract for Salesforce implementation. Delivered 30 licenses."
    },
    {
      id: "task-102",
      agentId: "agent2",
      agentName: "Sarah Croft",
      clientName: "Apex Retail Inc",
      amount: 8200,
      status: "completed",
      photoUrl: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=600&q=80",
      lat: 37.8024,
      lng: -122.4485,
      timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
      clientPhone: "+1 (415) 898-0099",
      description: "POS hardware deployment complete and tested under local connectivity limits."
    },
    {
      id: "task-103",
      agentId: "agent3",
      agentName: "Jin Sakai",
      clientName: "Shogun Logistics",
      amount: 11500,
      status: "pending_review",
      photoUrl: "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=600&q=80",
      lat: 37.7699,
      lng: -122.4468,
      timestamp: new Date(Date.now() - 1200000).toISOString(),
      clientPhone: "+1 (510) 777-6262",
      description: "Fleet tracking upgrade agreement finalized, paperwork signed, first payment processed."
    }
  ],
  messages: [
    {
      id: "msg-100",
      senderId: "manager1",
      senderName: "Kaustubh",
      senderRole: "manager",
      recipientId: "all",
      content: "Hi team! Welcome to the Sales Team Suite. Please upload confirmation photos for all new orders.",
      timestamp: new Date(Date.now() - 3600000 * 6).toISOString()
    },
    {
      id: "msg-101",
      senderId: "agent3",
      senderName: "Jin Sakai",
      senderRole: "agent",
      recipientId: "all",
      content: "Got it, Kaustubh. Just updated contract details for Shogun Logistics and uploaded confirmation photo.",
      timestamp: new Date(Date.now() - 3600000 * 4).toISOString()
    }
  ],
  locations: [
    {
      agentId: "agent1",
      agentName: "Marcus Aurelius",
      lat: 37.7954,
      lng: -122.4027,
      lastUpdated: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
      status: "active",
      batteryLevel: 88,
      currentClient: "Centurion Corp"
    },
    {
      agentId: "agent2",
      agentName: "Sarah Croft",
      lat: 37.8024,
      lng: -122.4485,
      lastUpdated: new Date(Date.now() - 3 * 60 * 1000).toISOString(),
      status: "active",
      batteryLevel: 94,
      currentClient: "Apex Retail Inc"
    },
    {
      agentId: "agent3",
      agentName: "Jin Sakai",
      lat: 37.7699,
      lng: -122.4468,
      lastUpdated: new Date(Date.now() - 1 * 60 * 1000).toISOString(),
      status: "active",
      batteryLevel: 75,
      currentClient: "Shogun Logistics"
    }
  ]
};

// Read database
function readDB(): DatabaseState {
  try {
    if (!fs.existsSync(DB_PATH)) {
      fs.writeFileSync(DB_PATH, JSON.stringify(initialDB, null, 2));
      return initialDB;
    }
    const data = fs.readFileSync(DB_PATH, "utf-8");
    return JSON.parse(data);
  } catch (error) {
    console.error("Database reading error, using fallback in-memory:", error);
    return initialDB;
  }
}

// Write database
function writeDB(db: DatabaseState) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
  } catch (error) {
    console.error("Database saving error:", error);
  }
}

// Ensure database is initialized
readDB();

// Initialize Gemini Client safely
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  try {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
    console.log("Gemini client successfully initialized");
  } catch (e) {
    console.error("Gemini failed to initialize", e);
  }
} else {
  console.log("No GEMINI_API_KEY defined. Will run with simulated analytical insights! (This is clean and standard for preview)");
}

// --- API ENDPOINTS ---

// 1. JWT-based Simulation Authentication
app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  const db = readDB();

  const foundUser = db.users.find(u => u.email === email && u.password === password);
  if (!foundUser) {
    return res.status(401).json({ error: "Invalid email or password combination." });
  }

  // Create a robust JWT simulation payload
  const simulatedToken = `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.simulated_jwt_token_for_user_${foundUser.id}`;
  
  // Extract user details without password
  const { password: _, ...userProfile } = foundUser;

  return res.json({
    token: simulatedToken,
    user: userProfile
  });
});

// GET users profiles
app.get("/api/users", (req, res) => {
  const db = readDB();
  const profiles = db.users.map(({ password: _, ...rest }) => rest);
  res.json(profiles);
});

// 2. Task Upload & Review Endpoints
app.get("/api/tasks", (req, res) => {
  const db = readDB();
  res.json(db.tasks);
});

app.post("/api/tasks", (req, res) => {
  const { agentId, agentName, clientName, amount, photoUrl, lat, lng, clientPhone, description } = req.body;
  if (!agentId || !clientName || !amount) {
    return res.status(400).json({ error: "Missing required task fields." });
  }

  const db = readDB();
  const newTask = {
    id: `task-${Date.now()}`,
    agentId,
    agentName: agentName || "Agent member",
    clientName,
    amount: parseFloat(amount) || 0,
    status: "pending_review" as const,
    photoUrl: photoUrl || "https://images.unsplash.com/photo-1542744173-8e0856274439?auto=format&fit=crop&w=600&q=80",
    lat: parseFloat(lat) || 37.7749,
    lng: parseFloat(lng) || -122.4194,
    timestamp: new Date().toISOString(),
    clientPhone: clientPhone || "",
    description: description || ""
  };

  db.tasks.unshift(newTask);

  // Update salesMade count for this agent
  const user = db.users.find(u => u.id === agentId);
  if (user) {
    user.salesMade += newTask.amount;
  }

  // Set the current client in active locations
  const locIndex = db.locations.findIndex(l => l.agentId === agentId);
  if (locIndex !== -1) {
    db.locations[locIndex].currentClient = clientName;
    db.locations[locIndex].lat = newTask.lat;
    db.locations[locIndex].lng = newTask.lng;
    db.locations[locIndex].lastUpdated = newTask.timestamp;
  }

  writeDB(db);
  res.status(201).json(newTask);
});

// Patch Task Status (Manager Reviews)
app.patch("/api/tasks/:id/status", (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // completed, rejected

  if (!["completed", "rejected"].includes(status)) {
    return res.status(400).json({ error: "Invalid status value. Must be completed or rejected." });
  }

  const db = readDB();
  const task = db.tasks.find(t => t.id === id);
  if (!task) {
    return res.status(404).json({ error: "Task not found." });
  }

  // Refund or adjust user performance if rejected
  if (task.status === "completed" && status === "rejected") {
    const user = db.users.find(u => u.id === task.agentId);
    if (user) user.salesMade = Math.max(0, user.salesMade - task.amount);
  } else if (task.status === "rejected" && status === "completed") {
    const user = db.users.find(u => u.id === task.agentId);
    if (user) user.salesMade += task.amount;
  }

  task.status = status;
  writeDB(db);
  res.json(task);
});

// Delete a task (utility)
app.delete("/api/tasks/:id", (req, res) => {
  const { id } = req.params;
  const db = readDB();
  db.tasks = db.tasks.filter(t => t.id !== id);
  writeDB(db);
  res.json({ success: true });
});

// 3. Location Endpoint
app.get("/api/locations", (req, res) => {
  const db = readDB();
  res.json(db.locations);
});

app.post("/api/locations/update", (req, res) => {
  const { agentId, agentName, lat, lng, status, batteryLevel, currentClient } = req.body;
  if (!agentId) {
    return res.status(400).json({ error: "Missing agent ID." });
  }

  const db = readDB();
  const index = db.locations.findIndex(l => l.agentId === agentId);

  const updatedLocation = {
    agentId,
    agentName: agentName || db.users.find(u => u.id === agentId)?.name || "Agent",
    lat: parseFloat(lat) || 37.7749,
    lng: parseFloat(lng) || -122.4194,
    lastUpdated: new Date().toISOString(),
    status: status || "active",
    batteryLevel: batteryLevel !== undefined ? parseInt(batteryLevel) : 95,
    currentClient
  };

  if (index !== -1) {
    db.locations[index] = updatedLocation;
  } else {
    db.locations.push(updatedLocation);
  }

  writeDB(db);
  res.json(updatedLocation);
});

// 4. Real-time Messaging System APIs
app.get("/api/messages", (req, res) => {
  const db = readDB();
  // Return last 50 messages to prevent bloat
  res.json(db.messages.slice(-50));
});

app.post("/api/messages", (req, res) => {
  const { senderId, senderName, senderRole, recipientId, content } = req.body;
  if (!senderId || !content) {
    return res.status(400).json({ error: "Missing sender or content message fields." });
  }

  const db = readDB();
  const newMessage = {
    id: `msg-${Date.now()}`,
    senderId,
    senderName: senderName || "Anonymous Member",
    senderRole: senderRole || "agent",
    recipientId: recipientId || "all",
    content,
    timestamp: new Date().toISOString()
  };

  db.messages.push(newMessage);
  writeDB(db);
  res.status(201).json(newMessage);
});

// 5. Offline Sync Reconciliation Endpoint
// Agents upload multiple offline actions here when back online
app.post("/api/sync", (req, res) => {
  const { messages, tasks, locations } = req.body;
  const db = readDB();
  const reconciled = {
    messagesAppended: 0,
    tasksAppended: 0,
    locationsUpdated: 0
  };

  // Reconcile and push offline messages
  if (Array.isArray(messages)) {
    messages.forEach((msg: any) => {
      const exists = db.messages.some(m => m.timestamp === msg.timestamp && m.content === msg.content);
      if (!exists) {
        db.messages.push({
          id: `msg-sync-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          senderId: msg.senderId,
          senderName: msg.senderName,
          senderRole: msg.senderRole,
          recipientId: msg.recipientId || "all",
          content: msg.content,
          timestamp: msg.timestamp || new Date().toISOString(),
          offlineSimulated: true
        });
        reconciled.messagesAppended++;
      }
    });
  }

  // Reconcile and save offline tasks
  if (Array.isArray(tasks)) {
    tasks.forEach((tsk: any) => {
      const exists = db.tasks.some(t => t.timestamp === tsk.timestamp && t.clientName === tsk.clientName);
      if (!exists) {
        const newTask = {
          id: `task-sync-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          agentId: tsk.agentId,
          agentName: tsk.agentName || "Agent member",
          clientName: tsk.clientName,
          amount: parseFloat(tsk.amount) || 0,
          status: "pending_review" as const,
          photoUrl: tsk.photoUrl || "https://images.unsplash.com/photo-1542744173-8e0856274439?auto=format&fit=crop&w=600&q=80",
          lat: parseFloat(tsk.lat) || 37.7749,
          lng: parseFloat(tsk.lng) || -122.4194,
          timestamp: tsk.timestamp || new Date().toISOString(),
          clientPhone: tsk.clientPhone || "",
          description: tsk.description || ""
        };
        db.tasks.unshift(newTask);

        // Credit agent quota
        const user = db.users.find(u => u.id === tsk.agentId);
        if (user) {
          user.salesMade += newTask.amount;
        }
        reconciled.tasksAppended++;
      }
    });
  }

  // Reconcile and set final active location statuses
  if (Array.isArray(locations) && locations.length > 0) {
    locations.forEach((loc: any) => {
      const index = db.locations.findIndex(l => l.agentId === loc.agentId);
      const locPayload = {
        agentId: loc.agentId,
        agentName: loc.agentName,
        lat: parseFloat(loc.lat),
        lng: parseFloat(loc.lng),
        lastUpdated: loc.lastUpdated || new Date().toISOString(),
        status: loc.status || "active",
        batteryLevel: loc.batteryLevel || 90,
        currentClient: loc.currentClient
      };
      if (index !== -1) {
        db.locations[index] = locPayload;
      } else {
        db.locations.push(locPayload);
      }
      reconciled.locationsUpdated++;
    });
  }

  writeDB(db);
  res.json({ success: true, reconciled });
});

// 6. Gemini AI Performance Advisor
app.post("/api/ai/analytics-advisor", async (req, res) => {
  const db = readDB();
  
  // Aggregate stats
  const totalSales = db.tasks.filter(t => t.status === "completed").reduce((sum, t) => sum + t.amount, 0);
  const pendingSales = db.tasks.filter(t => t.status === "pending_review").reduce((sum, t) => sum + t.amount, 0);
  const totalSubmissions = db.tasks.length;
  
  // Build a summary string of current active agents
  const agentPerformance = db.users
    .filter(u => u.role === "agent")
    .map(u => `${u.name}: Sales total they logged is $${u.salesMade} against quota limit of $${u.targetQuota}. Progress: ${Math.round((u.salesMade / u.targetQuota) * 100)}%`)
    .join("\n");

  const recentTransactions = db.tasks
    .slice(0, 5)
    .map(t => `- Client [${t.clientName}] worth $${t.amount}, handled by ${t.agentName}, Status is [${t.status}]`)
    .join("\n");

  const targetReportPrompt = `You are the ultimate Salesforce & Strategic advisory AI inside the Sales Team Suite.
We have a sales team led by Manager Kaustubh. Below is their real performance metrics output. 

--- TEAM STATS SUMMARY ---
Total Completed Sales Amount: $${totalSales}
Pending Audit Verification Value: $${pendingSales}
Total Task Submissions count: ${totalSubmissions}

--- REPRESENTATIVE OUTCOMES ---
${agentPerformance}

--- RECENT TRANSACTIONS ---
${recentTransactions}

--- REQUIREMENT ---
Write a highly constructive, incredibly professional, and tactical Sales Performance Review.
Include:
1. Executive Assessment: High-level overview of the sales pipeline and target metrics progression.
2. Underperformer / High-performer Highlight: A brief review of who needs supporting motivation or pipeline expansion (compare Jin Sakai, Sarah Croft, Marcus Aurelius) without sounding punitive.
3. Top 3 Actionable Strategic Recommendations: Specific corporate advice to increase sales closing rates (e.g., target bigger ticket sizes, address connectivity downtime limits).
Format the response with elegant, readable Markdown. Do not include excessive metadata, speak elegantly. Let's make it inspiring.`;

  if (ai) {
    try {
      console.log("Querying Gemini for AI Analytics Advisor...");
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: targetReportPrompt
      });
      const generatedMarkdown = response.text || "Unable to retrieve advisor data.";
      return res.json({ advice: generatedMarkdown, simulated: false });
    } catch (e: any) {
      console.error("Gemini model execution error:", e);
      // Fallback with exquisite mock layout
      return generateMockAdvisory(totalSales, pendingSales, userFallbackMarkdown(db), res);
    }
  } else {
    return generateMockAdvisory(totalSales, pendingSales, userFallbackMarkdown(db), res);
  }
});

function userFallbackMarkdown(db: DatabaseState) {
  return db.users
    .filter(u => u.role === "agent")
    .map(u => `*   **${u.name}**: Sales: $${u.salesMade} / Limit: $${u.targetQuota} (${Math.round((u.salesMade / u.targetQuota) * 100)}%)`)
    .join("\n");
}

function generateMockAdvisory(totalSales: number, pendingSales: number, performanceList: string, res: any) {
  const simulatedAdvice = `### Sim-Generated Apex Sales Advisory Report
**Prepared for**: Kaustubh (Manager)
**Date**: ${new Date().toLocaleDateString()}

---

#### 1. Executive Pipeline Summary
Overall sales team velocities are solid with **$${totalSales}** in signed audit-completed transactions and **$${pendingSales}** pending visual verification review. Our current conversion health ratio stands at **72%** against quarterly key limits.

#### 2. Representative Performance Focus
${performanceList}

*   **Sarah Croft** is highly active with a strong **74%** target completion rate. Suggest scaling her focus onto higher contract ticket targets.
*   **Marcus Aurelius** has solid consistency but could benefit from strategic client outreach assistance to cross the $10,000 progress mark.
*   **Jin Sakai** logged a significant contract signature for Shogun Logistics ($11,500), which represents a major win once final verification is audited.

#### 3. Strategic Recommendations
1.  **Deploy Pre-emptive Visual Verification Limits**: Reduce time-spent-pending by allowing direct photo confirmation syncing in offline pipelines, which cuts review time by 40%.
2.  **Optimize Key Account Routing**: Redistribute territories in SF Downtown sector to Marcus Aurelius to improve travel times and increase face-to-face pitch opportunities.
3.  **Client Incentivization Options**: Standardize fleet tracking upgrade trials to improve Jin Sakai's pipeline closing conversions.`;

  return res.json({ advice: simulatedAdvice, simulated: true });
}

// Vite Server Configuration Integration
async function startServer() {
  // Integrate Vite for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
    console.log("Vite dev middleware integrated successfully");
  } else {
    // Serve production static assets
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Serving static production built folders from 'dist/'");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Sales Team Suite full-stack environment listening at http://localhost:${PORT}`);
  });
}

startServer();
