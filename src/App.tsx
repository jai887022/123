import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, 
  Search, 
  CheckSquare, 
  FileText, 
  Send, 
  Clock, 
  CheckCircle, 
  Layers, 
  Trash2, 
  Copy, 
  Globe, 
  ArrowRight, 
  Info, 
  Zap,
  RotateCcw,
  Settings,
  HelpCircle,
  Plus,
  Compass
} from 'lucide-react';
import MarkdownView from './components/MarkdownView';
import { ChatMessage, TaskItem, GroundedSearchResult } from './types';

export default function App() {
  // Navigation Tabs: 'chat' | 'search' | 'planner' | 'refiner'
  const [activeTab, setActiveTab] = useState<'chat' | 'search' | 'planner' | 'refiner'>('chat');

  // --- STATE 1: SMART DIGITAL BRAIN ---
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem('smart_workspace_chat');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { return []; }
    }
    return [
      {
        id: 'welcome',
        role: 'assistant',
        text: "**Welcome to your Intelligent Personal Workspace!** 🧠\n\nI am your digital brain assistant powered by Gemini. You can brainstorm new projects, ask challenging layout or programming questions, or explore complex items.\n\nUse the tabs on the left to activate different cognitive expansion modules:\n1. **Digital Brain Chat** for general questions & concepts.\n2. **Grounded Search** to find real-time, validated facts and current news using Google Search.\n3. **Loose Ideas Planner** to instantly structure messy notes into optimized actions.\n4. **Tone Refiner** to customize drafts with professional copyediting rewrite presets .\n\nWhat can we conceptualize together today?",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ];
  });
  const [chatLoading, setChatLoading] = useState(false);
  const [systemContext, setSystemContext] = useState(() => {
    return localStorage.getItem('smart_workspace_context') || "Tech enthusiast, eager to learn high-efficiency workflows and clean interfaces.";
  });
  const [isEditingContext, setIsEditingContext] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // --- STATE 2: GROUNDED REALTIME SEARCH ---
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<{
    text: string;
    sources: { title: string; url: string; }[];
  } | null>(() => {
    const saved = localStorage.getItem('smart_workspace_search');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { return null; }
    }
    return null;
  });

  // --- STATE 3: STRUCTURED LOOSE IDEAS PLANNER ---
  const [rawTextNotes, setRawTextNotes] = useState(() => {
    return localStorage.getItem('smart_workspace_raw_tasks') || "Need to rewrite server.ts to make sure it handles high load. Also remind myself to jog 3 kilometers at 6 PM. Must pay utility bill online takes 5 minutes.";
  });
  const [plannerLoading, setPlannerLoading] = useState(false);
  const [structuredPlan, setStructuredPlan] = useState<{
    summary: string;
    tasks: (TaskItem & { completedSubsteps?: boolean[] })[];
  } | null>(() => {
    const saved = localStorage.getItem('smart_workspace_plan');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { return null; }
    }
    return null;
  });

  // --- STATE 4: TONE REFINER ---
  const [refinerInput, setRefinerInput] = useState(() => {
    return localStorage.getItem('smart_workspace_refiner_input') || "Hey team, the build is kind of broken and server.ts isn't working as expected. Can someone take a look ASAP before we ship this tonight? Thanks.";
  });
  const [refinerTone, setRefinerTone] = useState<'professional' | 'friendly' | 'bullet' | 'punchy'>('professional');
  const [refinerResult, setRefinerResult] = useState('');
  const [refinerLoading, setRefinerLoading] = useState(false);
  const [copiedIndicator, setCopiedIndicator] = useState(false);

  // Common errors/notifications state
  const [apiError, setApiError] = useState<string | null>(null);

  // Auto-scroll chat
  useEffect(() => {
    if (activeTab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory, activeTab]);

  // Persists
  useEffect(() => {
    localStorage.setItem('smart_workspace_chat', JSON.stringify(chatHistory));
  }, [chatHistory]);

  useEffect(() => {
    if (searchResults) {
      localStorage.setItem('smart_workspace_search', JSON.stringify(searchResults));
    } else {
      localStorage.removeItem('smart_workspace_search');
    }
  }, [searchResults]);

  useEffect(() => {
    if (structuredPlan) {
      localStorage.setItem('smart_workspace_plan', JSON.stringify(structuredPlan));
    } else {
      localStorage.removeItem('smart_workspace_plan');
    }
  }, [structuredPlan]);

  useEffect(() => {
    localStorage.setItem('smart_workspace_raw_tasks', rawTextNotes);
  }, [rawTextNotes]);

  useEffect(() => {
    localStorage.setItem('smart_workspace_refiner_input', refinerInput);
  }, [refinerInput]);

  useEffect(() => {
    localStorage.setItem('smart_workspace_context', systemContext);
  }, [systemContext]);

  // --- HANDLERS ---

  // Chat API call
  const handleSendChatMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;

    const userMsgText = chatInput.trim();
    setChatInput('');
    setApiError(null);

    const userMsg: ChatMessage = {
      id: Math.random().toString(36).substring(7),
      role: 'user',
      text: userMsgText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const updatedHistory = [...chatHistory, userMsg];
    setChatHistory(updatedHistory);
    setChatLoading(true);

    try {
      // Package payload with current system user context to make it smart
      const inputWithContext = systemContext.trim() 
        ? `[Current Digital Brain Personality/Context: ${systemContext}]\n\nUser Question:\n${userMsgText}`
        : userMsgText;

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: inputWithContext,
          // Limit actual context array history to avoid bloat
          messages: updatedHistory.slice(-8, -1)
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Server responded with an error status.');
      }

      const data = await response.json();
      const assistantMsg: ChatMessage = {
        id: Math.random().toString(36).substring(7),
        role: 'assistant',
        text: data.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatHistory(prev => [...prev, assistantMsg]);
    } catch (err: any) {
      console.error(err);
      setApiError(err.message || 'Connecting to Gemini failed. Check your API Key.');
    } finally {
      setChatLoading(false);
    }
  };

  // Grounded Search API Call
  const handleGroundedSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim() || searchLoading) return;

    setSearchLoading(true);
    setApiError(null);

    try {
      const response = await fetch('/api/grounded-search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ query: searchQuery.trim() })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Grounded search failed');
      }

      const data = await response.json();
      
      // Parse sources from response candidates or grounding metadata
      const sourcesList: { title: string; url: string; }[] = [];
      const metadata = data.groundingMetadata;
      if (metadata && Array.isArray(metadata.groundingChunks)) {
        metadata.groundingChunks.forEach((chunk: any) => {
          if (chunk.web?.uri && chunk.web?.title) {
            // Avoid duplicate URLs
            if (!sourcesList.some(s => s.url === chunk.web.uri)) {
              sourcesList.push({
                title: chunk.web.title,
                url: chunk.web.uri
              });
            }
          }
        });
      }

      // If no metadata web chunks, check queries/supports
      if (sourcesList.length === 0 && metadata && Array.isArray(metadata.webSearchQueries)) {
        metadata.webSearchQueries.forEach((q: string, idx: number) => {
          sourcesList.push({
            title: `Google Search Query: "${q}"`,
            url: `https://www.google.com/search?q=${encodeURIComponent(q)}`
          });
        });
      }

      setSearchResults({
        text: data.text,
        sources: sourcesList
      });
    } catch (err: any) {
      console.error(err);
      setApiError(err.message || 'Grounded Search request failed. Ensure API configuration is active.');
    } finally {
      setSearchLoading(false);
    }
  };

  // Task Planner API Call
  const handleTaskPlanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawTextNotes.trim() || plannerLoading) return;

    setPlannerLoading(true);
    setApiError(null);

    try {
      const response = await fetch('/api/task-planner', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ rawTasks: rawTextNotes.trim() })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Structuring tasks failed.');
      }

      const data = await response.json();
      
      // Initialize interactive checklist state for each task's actionPlan array items
      const tasksWithChecklist = (data.tasks || []).map((t: TaskItem) => ({
        ...t,
        completedSubsteps: new Array(t.actionPlan ? t.actionPlan.length : 0).fill(false)
      }));

      setStructuredPlan({
        summary: data.summary || "Organized checklist generated from your thoughts.",
        tasks: tasksWithChecklist
      });
    } catch (err: any) {
      console.error(err);
      setApiError(err.message || 'Task planning structuring failed.');
    } finally {
      setPlannerLoading(false);
    }
  };

  // Tone Refiner API Call
  const handleToneRefining = async () => {
    if (!refinerInput.trim() || refinerLoading) return;

    setRefinerLoading(true);
    setApiError(null);

    try {
      const response = await fetch('/api/tone-refiner', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          text: refinerInput.trim(),
          tone: refinerTone
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Tone refining failed.');
      }

      const data = await response.json();
      setRefinerResult(data.refinedText || 'Could not refine text.');
    } catch (err: any) {
      console.error(err);
      setApiError(err.message || 'Copyediting failed.');
    } finally {
      setRefinerLoading(false);
    }
  };

  // Helper to copy content to clipboard
  const handleCopyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIndicator(true);
    setTimeout(() => setCopiedIndicator(false), 2000);
  };

  // Inline interactive task substep toggle
  const toggleSubstep = (taskIdx: number, stepIdx: number) => {
    if (!structuredPlan) return;
    const copiedPlan = { ...structuredPlan };
    const task = copiedPlan.tasks[taskIdx];
    if (task && task.completedSubsteps) {
      task.completedSubsteps[stepIdx] = !task.completedSubsteps[stepIdx];
      setStructuredPlan(copiedPlan);
    }
  };

  // Clear specific state helpers
  const clearChat = () => {
    if (window.confirm("Are you sure you want to clear your digital brain conversation?")) {
      setChatHistory([
        {
          id: 'cleared',
          role: 'assistant',
          text: 'Brain chat buffer cleared. Ready for your next creative thread! ✨',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 font-sans text-zinc-800 flex flex-col selection:bg-indigo-100 selection:text-indigo-900">
      
      {/* HEADER BAR */}
      <header className="sticky top-0 z-40 bg-white border-b border-zinc-200/80 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-200 animate-pulse">
            <Sparkles className="w-5 h-5 text-indigo-100" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-zinc-900 tracking-tight flex items-center gap-2">
              Smart Workspace
              <span className="text-[10px] bg-indigo-50 text-indigo-700 font-semibold px-2 py-0.5 rounded-full border border-indigo-100 uppercase tracking-widest">
                Gemini 3.5 Core
              </span>
            </h1>
            <p className="text-xs text-zinc-500">Real-time search, automated task decomposition, and digital companion</p>
          </div>
        </div>

        {/* Live system state indicators */}
        <div className="flex items-center gap-4 text-xs font-medium">
          <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-100">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
            <span>Digital Brain Active</span>
          </div>
          <div className="hidden md:flex items-center gap-1 text-zinc-500 bg-zinc-100 px-3 py-1 rounded-full border border-zinc-200/60 font-mono">
            <span>GMT-TIME: 2026-06-10</span>
          </div>
        </div>
      </header>

      {/* ERROR ALERT REGION */}
      {apiError && (
        <div className="mx-6 mt-4 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-3 shadow-xs">
          <span className="p-1.5 bg-rose-100 rounded-lg text-rose-600 mt-1 flex-shrink-0">
            <Info className="w-4 h-4" />
          </span>
          <div className="space-y-1">
            <p className="font-semibold">Cognitive Service Exception</p>
            <p className="text-rose-700/90">{apiError}</p>
            <p className="text-xs text-rose-600/80 font-mono pt-1">
              Tip: Go to "Settings &gt; Secrets" in Google AI Studio to verify your GEMINI_API_KEY environment variable.
            </p>
          </div>
          <button 
            onClick={() => setApiError(null)} 
            className="ml-auto text-rose-400 hover:text-rose-600 font-bold p-1"
          >
            &times;
          </button>
        </div>
      )}

      {/* WORKSPACE AREA */}
      <div className="flex-1 flex flex-col md:flex-row max-w-7xl w-full mx-auto p-4 md:p-6 gap-6 min-h-0">
        
        {/* SIDEBAR NAVIGATION / CONTROLS (Left side) */}
        <nav className="w-full md:w-80 flex-shrink-0 space-y-5">
          
          {/* Main Action Modules */}
          <div className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-sm space-y-1.5">
            <p className="text-[10px] font-bold text-zinc-400 tracking-wider uppercase px-3 pb-2 select-none">
              Expansion Cognitive Channels
            </p>

            <button
              id="tab-brain-chat"
              onClick={() => { setActiveTab('chat'); setApiError(null); }}
              className={`w-full flex items-center justify-between px-3 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === 'chat' 
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100/50' 
                  : 'text-zinc-600 hover:bg-zinc-100/80 hover:text-zinc-950'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Sparkles className={`w-4 h-4 ${activeTab === 'chat' ? 'text-indigo-100' : 'text-zinc-500'}`} />
                <span>Digital Brain Companion</span>
              </div>
              <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                activeTab === 'chat' ? 'bg-indigo-500 text-indigo-50' : 'bg-zinc-100 text-zinc-500'
              }`}>
                General
              </span>
            </button>

            <button
              id="tab-grounded-search"
              onClick={() => { setActiveTab('search'); setApiError(null); }}
              className={`w-full flex items-center justify-between px-3 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === 'search' 
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100/50' 
                  : 'text-zinc-600 hover:bg-zinc-100/80 hover:text-zinc-950'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Globe className={`w-4 h-4 ${activeTab === 'search' ? 'text-indigo-100' : 'text-zinc-500'}`} />
                <span>Grounded Web Search</span>
              </div>
              <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                activeTab === 'search' ? 'bg-indigo-500 text-indigo-50' : 'bg-emerald-50 text-emerald-700'
              }`}>
                Live
              </span>
            </button>

            <button
              id="tab-task-planner"
              onClick={() => { setActiveTab('planner'); setApiError(null); }}
              className={`w-full flex items-center justify-between px-3 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === 'planner' 
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100/50' 
                  : 'text-zinc-600 hover:bg-zinc-100/80 hover:text-zinc-950'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <CheckSquare className={`w-4 h-4 ${activeTab === 'planner' ? 'text-indigo-100' : 'text-zinc-500'}`} />
                <span>Sloppy Thoughts Planner</span>
              </div>
              <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                activeTab === 'planner' ? 'bg-indigo-500 text-indigo-50' : 'bg-amber-50 text-amber-700'
              }`}>
                Deconstruct
              </span>
            </button>

            <button
              id="tab-tone-refiner"
              onClick={() => { setActiveTab('refiner'); setApiError(null); }}
              className={`w-full flex items-center justify-between px-3 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === 'refiner' 
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100/50' 
                  : 'text-zinc-600 hover:bg-zinc-100/80 hover:text-zinc-950'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <FileText className={`w-4 h-4 ${activeTab === 'refiner' ? 'text-indigo-100' : 'text-zinc-500'}`} />
                <span>Tone Refinement Deck</span>
              </div>
              <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                activeTab === 'refiner' ? 'bg-indigo-500 text-indigo-50' : 'bg-purple-50 text-purple-700'
              }`}>
                Edit
              </span>
            </button>
          </div>

          {/* Persona / Cognitive Anchors Configuration */}
          <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-900 tracking-tight flex items-center gap-1.5">
                <Settings className="w-3.5 h-3.5 text-zinc-500" />
                Adaptive Personality Anchor
              </span>
              <button 
                onClick={() => setIsEditingContext(!isEditingContext)}
                className="text-[10px] font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
              >
                {isEditingContext ? "Save" : "Adjust"}
              </button>
            </div>

            {isEditingContext ? (
              <div className="space-y-2">
                <textarea
                  className="w-full min-h-[90px] text-xs bg-zinc-50 rounded-xl p-3 border border-zinc-200 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 leading-normal"
                  value={systemContext}
                  onChange={(e) => setSystemContext(e.target.value)}
                  placeholder="Define who you are, what you're building, or specific guidelines for the digital companion..."
                />
                <p className="text-[10px] text-zinc-400 leading-normal">
                  Defining your current focus anchors the Digital companion's context, refining ideas with precision.
                </p>
              </div>
            ) : (
              <div className="bg-zinc-50/50 hover:bg-zinc-50 rounded-xl p-3 border border-zinc-100 transition-colors">
                <p className="text-xs text-zinc-600 leading-relaxed italic">
                  "{systemContext || 'None declared yet. Tap adjust to anchor.'}"
                </p>
              </div>
            )}
            
            <div className="pt-2 border-t border-zinc-100 flex items-center gap-2">
              <span className="p-1 bg-amber-50 rounded text-amber-600">
                <Zap className="w-3 h-3" />
              </span>
              <span className="text-[10px] text-zinc-500 leading-normal">
                Anchoring shapes the tone across chat modules dynamically.
              </span>
            </div>
          </div>

          {/* Quick Stats/Insights Container */}
          <div className="bg-gradient-to-br from-zinc-90 w-full text-zinc-800 bg-linear-to-b from-indigo-950/5 to-slate-950/5 rounded-2xl p-5 border border-zinc-200/60 shadow-xs space-y-3">
            <span className="text-[10px] font-bold text-indigo-950/60 uppercase tracking-widest block">
              Cognitive Session Metrics
            </span>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="bg-white p-2.5 rounded-xl border border-zinc-100 flex flex-col">
                <span className="text-[10px] text-zinc-400">Total Queries</span>
                <span className="text-sm font-bold text-zinc-900">{chatHistory.length + (searchResults ? 1 : 0)}</span>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-zinc-100 flex flex-col">
                <span className="text-[10px] text-zinc-400">Active Mode</span>
                <span className="text-sm font-bold text-indigo-600 capitalize">{activeTab}</span>
              </div>
            </div>
          </div>
        </nav>

        {/* ACTIVE MODULE CONTAINER (Center/Right side) */}
        <main className="flex-1 bg-white rounded-2xl border border-zinc-200 p-5 md:p-6 shadow-sm flex flex-col min-h-[500px]">
          
          {/* --- TAB 1: USER CHAT COMPANION --- */}
          {activeTab === 'chat' && (
            <div className="flex-1 flex flex-col h-full min-h-0">
              
              {/* Header inside chat */}
              <div className="flex items-center justify-between border-b border-zinc-100 pb-4 mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </span>
                  <div>
                    <h2 className="text-sm font-bold text-zinc-900">Digital Brain Companion</h2>
                    <p className="text-[11px] text-zinc-400">Context-enabled multi-turn dialogue playground</p>
                  </div>
                </div>
                
                <button
                  onClick={clearChat}
                  title="Clear conversation history text"
                  className="p-1.5 text-zinc-400 hover:text-rose-500 rounded-lg hover:bg-zinc-50 transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Chat Conversation Buffer */}
              <div className="flex-1 overflow-y-auto space-y-4 pr-1 min-h-[350px] max-h-[500px] mb-4">
                {chatHistory.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-3.5 max-w-[85%] ${
                      msg.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'
                    }`}
                  >
                    {/* User vs Bot avatar */}
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-semibold ${
                      msg.role === 'user' 
                        ? 'bg-zinc-950 text-zinc-100' 
                        : 'bg-indigo-600 text-indigo-50'
                    }`}>
                      {msg.role === 'user' ? 'Me' : 'AI'}
                    </div>

                    <div className="space-y-1">
                      <div className={`rounded-2xl p-4 overflow-hidden shadow-xs ${
                        msg.role === 'user'
                          ? 'bg-zinc-150 text-zinc-800 bg-zinc-100 border border-zinc-200'
                          : 'bg-zinc-50/50 border border-zinc-200/70 text-zinc-800'
                      }`}>
                        {msg.role === 'user' ? (
                          <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text.replace(/\[Current Digital Brain Personality.*?\]\n\nUser Question:\n/, '')}</p>
                        ) : (
                          <MarkdownView content={msg.text} />
                        )}
                      </div>
                      <p className="text-[9px] text-zinc-400 px-1 font-mono text-right">
                        {msg.timestamp}
                      </p>
                    </div>
                  </div>
                ))}

                {chatLoading && (
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-600 text-indigo-50 flex items-center justify-center text-xs animate-spin">
                      ⏳
                    </div>
                    <div className="bg-zinc-50 border border-zinc-100 rounded-2xl px-5 py-4 flex items-center gap-3">
                      <span className="flex space-x-1">
                        <span className="w-1.5 h-1.5 bg-zinc-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="w-1.5 h-1.5 bg-zinc-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="w-1.5 h-1.5 bg-zinc-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </span>
                      <span className="text-xs font-medium text-zinc-500">Gemini is structuring reply...</span>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Quick Prompt Ideas/Tags */}
              {chatHistory.length <= 1 && (
                <div className="pb-4">
                  <p className="text-[10px] text-zinc-400 font-semibold mb-2 uppercase tracking-wider">Suggested cognitive threads</p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      "Brainstorm three startup core values concerning space sustainability",
                      "How do I structure a real clean node.js production server?",
                      "Write an optimal script strategy to learn complex rust concepts",
                      "Help me outline a strategy for continuous self-guided upskilling"
                    ].map((idea, idx) => (
                      <button
                        key={idx}
                        onClick={() => { setChatInput(idea); }}
                        className="text-xs bg-zinc-100 hover:bg-zinc-200/70 text-zinc-700 px-3 py-1.5 rounded-lg border border-zinc-200/50 transition cursor-pointer text-left"
                      >
                        {idea}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Chat Input form */}
              <form onSubmit={handleSendChatMessage} className="mt-auto">
                <div className="flex gap-2 p-1.5 bg-zinc-50 hover:bg-zinc-100/50 rounded-xl border border-zinc-200 focus-within:ring-1 focus-within:ring-indigo-500 focus-within:bg-white transition-all">
                  <input
                    type="text"
                    className="flex-1 bg-transparent border-0 outline-hidden px-3 text-sm text-zinc-800 placeholder:text-zinc-400"
                    placeholder="Enter what you wish to conceptualize..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    disabled={chatLoading}
                  />
                  <button
                    type="submit"
                    disabled={!chatInput.trim() || chatLoading}
                    className="p-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg transition shadow-xs flex-shrink-0 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* --- TAB 2: GROUNDED WEB SEARCH --- */}
          {activeTab === 'search' && (
            <div className="flex-1 flex flex-col h-full">
              <div className="border-b border-zinc-100 pb-4 mb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                      <Globe className="w-4 h-4" />
                    </span>
                    <div>
                      <h2 className="text-sm font-bold text-zinc-900">Grounded Search Engine</h2>
                      <p className="text-[11px] text-zinc-400">Powered by live Google Search grounding</p>
                    </div>
                  </div>
                  {searchResults && (
                    <button
                      onClick={() => setSearchResults(null)}
                      className="text-xs text-zinc-500 hover:text-rose-600 cursor-pointer border border-zinc-200 hover:bg-zinc-50 rounded-lg px-2.5 py-1 transition"
                    >
                      Reset Clean
                    </button>
                  )}
                </div>
              </div>

              {/* Search Bar Action */}
              <form onSubmit={handleGroundedSearch} className="mb-6">
                <div className="relative">
                  <Search className="absolute left-4 top-3.5 w-4 h-4 text-zinc-400" />
                  <input
                    type="text"
                    required
                    className="w-full bg-zinc-50 hover:bg-zinc-100/50 focus:bg-white border border-zinc-200 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 rounded-xl pl-11 pr-32 py-3 text-sm placeholder:text-zinc-400 transition"
                    placeholder="Ask about live events, weather alerts, news, stock updates..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <button
                    type="submit"
                    disabled={searchLoading}
                    className="absolute right-2 top-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs px-4 py-1.5 rounded-lg font-semibold transition cursor-pointer"
                  >
                    {searchLoading ? 'Searching...' : 'Explore'}
                  </button>
                </div>
                <div className="flex items-center gap-1.5 mt-2.5 px-1.5">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full shrink-0" />
                  <span className="text-[10px] text-zinc-500 leading-normal">
                    Real-time query grounding checks Google search indexes & provides hyper-accurate links.
                  </span>
                </div>
              </form>

              {/* Search Results Display */}
              <div className="flex-1 overflow-y-auto space-y-6">
                {searchLoading ? (
                  <div className="py-20 flex flex-col items-center justify-center gap-3">
                    <div className="w-10 h-10 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
                    <span className="text-zinc-500 text-xs font-semibold animate-pulse">Checking internet indexes & parsing responses...</span>
                  </div>
                ) : searchResults ? (
                  <div className="space-y-6">
                    {/* Main content return block */}
                    <div className="bg-zinc-50/50 border border-zinc-200/70 rounded-xl p-5 md:p-6 shadow-xs leading-relaxed">
                      <h3 className="text-xs font-bold text-indigo-950 uppercase tracking-widest mb-3.5 border-b border-indigo-100 pb-1.5">
                        Synthesized Grounded Answer
                      </h3>
                      <MarkdownView content={searchResults.text} />
                    </div>

                    {/* Citations block */}
                    <div>
                      <h4 className="text-xs font-bold text-zinc-400 tracking-wider uppercase mb-3">
                        Grounded Sources & Citations
                      </h4>
                      {searchResults.sources && searchResults.sources.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {searchResults.sources.map((src, sIdx) => (
                            <a
                              key={sIdx}
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="bg-white hover:bg-zinc-50 p-3 rounded-xl border border-zinc-200/70 hover:border-indigo-400 hover:shadow-xs transition flex items-start gap-2.5 overflow-hidden text-left"
                            >
                              <span className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg shrink-0 text-xs font-bold">
                                {sIdx + 1}
                              </span>
                              <div className="truncate min-w-0">
                                <p className="text-xs font-semibold text-zinc-900 truncate">{src.title}</p>
                                <p className="text-[10px] text-zinc-400 truncate">{src.url}</p>
                              </div>
                            </a>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-zinc-500 italic px-1">
                          No direct link references detected, query answers constructed through synthesis grounding.
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="h-full border border-dashed border-zinc-200 bg-zinc-50/40 rounded-2xl py-16 flex flex-col items-center justify-center text-center px-6">
                    <div className="w-12 h-12 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-500 mb-3.5">
                      <Globe className="w-6 h-6" />
                    </div>
                    <h3 className="text-sm font-semibold text-zinc-900">Search Grounding Engine Idle</h3>
                    <p className="text-xs text-zinc-500 mt-1.5 max-w-sm">
                      Type your structured questions (e.g., "Current weather in Sydney", "Apple stock status June 2026", "Recent AI updates") above to check live results.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* --- TAB 3: SLOPPY NOTES PLANNER --- */}
          {activeTab === 'planner' && (
            <div className="flex-1 flex flex-col h-full">
              <div className="border-b border-zinc-100 pb-4 mb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                      <CheckSquare className="w-4 h-4" />
                    </span>
                    <div>
                      <h2 className="text-sm font-bold text-zinc-900">Sloppy Thought Decomposition</h2>
                      <p className="text-[11px] text-zinc-400">Transform loose drafts/ideas into step-by-step interactive plans</p>
                    </div>
                  </div>
                  {structuredPlan && (
                    <button
                      onClick={() => setStructuredPlan(null)}
                      className="text-xs text-zinc-500 hover:text-rose-600 cursor-pointer border border-zinc-200 hover:bg-zinc-50 rounded-lg px-2.5 py-1 transition"
                    >
                      Clear Plan
                    </button>
                  )}
                </div>
              </div>

              {/* Input Area */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
                <div className="lg:col-span-5 flex flex-col space-y-4">
                  <div className="bg-zinc-50 rounded-xl p-4 border border-zinc-200 shadow-xs flex-1 flex flex-col">
                    <label className="text-xs font-bold text-zinc-400 tracking-wider uppercase mb-2 block">
                      Spill your ideas & tasks loosely
                    </label>
                    <textarea
                      className="w-full flex-1 min-h-[180px] bg-white rounded-lg p-3 text-sm text-zinc-800 border border-zinc-300 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 leading-relaxed resize-none font-sans"
                      placeholder="Write anything without caring about layout! E.g.: 'Must replace batteries. I also have to schedule a team syncing call with Sarah tomorrow morning at 10 AM, and write up the marketing outline which takes roughly an hour...'"
                      value={rawTextNotes}
                      onChange={(e) => setRawTextNotes(e.target.value)}
                    />
                    <div className="mt-4 pt-4 border-t border-zinc-200 flex items-center justify-between">
                      <button
                        onClick={() => setRawTextNotes('')}
                        className="text-xs font-semibold text-zinc-400 hover:text-zinc-600 transition cursor-pointer"
                      >
                        Reset Paper
                      </button>
                      <button
                        onClick={handleTaskPlanner}
                        disabled={!rawTextNotes.trim() || plannerLoading}
                        className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs px-4 py-2 rounded-lg font-semibold transition cursor-pointer flex items-center gap-1.5 shadow-sm"
                      >
                        {plannerLoading ? (
                          <>
                            <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent animate-spin rounded-full" />
                            Decomposing...
                          </>
                        ) : (
                          <>
                            <span>Refine Action Board</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="bg-indigo-50/50 text-indigo-950 p-4 rounded-xl border border-indigo-100 flex gap-2.5 relative overflow-hidden">
                    <Sparkles className="w-5 h-5 text-indigo-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-bold text-indigo-900 tracking-tight">Structured Output Architecture</h4>
                      <p className="text-[11px] text-indigo-800/90 leading-relaxed mt-1">
                        We don't just organize names; Gemini scans estimated completion metrics, sorts by critical priority, categorizes action streams, and devises 2 to 3 micro-steps per card so you can track real progress immediately.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Structured Output Dashboard */}
                <div className="lg:col-span-7 flex flex-col min-h-[300px]">
                  {plannerLoading ? (
                    <div className="flex-1 bg-zinc-50 border border-dashed border-zinc-200 rounded-2xl flex flex-col items-center justify-center text-center p-6">
                      <div className="w-14 h-14 rounded-full border-4 border-indigo-600 border-t-transparent animate-spin mb-4" />
                      <h3 className="text-sm font-semibold text-zinc-900 animate-pulse">Running Planner Schema Deconstruction</h3>
                      <p className="text-xs text-zinc-500 mt-1 max-w-xs leading-normal">
                        Gemini is organizing the priority buckets and dividing tasks into checkable progress nodes. Almost there!
                      </p>
                    </div>
                  ) : structuredPlan ? (
                    <div className="space-y-4 overflow-y-auto pr-1 flex-1 max-h-[500px]">
                      
                      {/* AI Summary Bar */}
                      <div className="bg-indigo-605 text-indigo bg-indigo-600 p-4 rounded-xl shadow-xs text-white">
                        <div className="flex gap-2 items-start">
                          <CheckCircle className="w-4 h-4 text-indigo-100 shrink-0 mt-0.5" />
                          <div>
                            <p className="text-[10px] font-bold text-indigo-150 uppercase tracking-widest">
                              Dynamic Goal Summary
                            </p>
                            <p className="text-xs text-indigo-50 leading-relaxed mt-1">
                              {structuredPlan.summary}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Display of Structured Tasks */}
                      <div className="space-y-3">
                        {structuredPlan.tasks && structuredPlan.tasks.length > 0 ? (
                          structuredPlan.tasks.map((task, tIdx) => {
                            const priorityColor = 
                              task.priority.toLowerCase() === 'high' 
                                ? 'bg-rose-50 text-rose-700 border-rose-200' 
                                : task.priority.toLowerCase() === 'medium' 
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200';

                            // Compute simple completion percentage
                            const totalSteps = task.actionPlan ? task.actionPlan.length : 0;
                            const completedSteps = task.completedSubsteps 
                              ? task.completedSubsteps.filter(Boolean).length 
                              : 0;
                            const percent = totalSteps ? Math.round((completedSteps / totalSteps) * 100) : 0;

                            return (
                              <div key={tIdx} className="bg-white border border-zinc-200 hover:border-zinc-300 rounded-xl p-4 shadow-xs transition-all">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-100 pb-2.5 mb-3">
                                  <div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <h4 className="text-sm font-bold text-zinc-900">{task.title}</h4>
                                      <span className="text-[10px] bg-zinc-100 text-zinc-600 font-medium px-2 py-0.5 rounded-md border border-zinc-200">
                                        {task.category || 'General'}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2 mt-1">
                                      <Clock className="w-3 h-3 text-zinc-400" />
                                      <span className="text-[11px] text-zinc-500 font-semibold">{task.estimatedMinutes} mins estimated</span>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${priorityColor}`}>
                                      {task.priority || 'Medium'}
                                    </span>
                                  </div>
                                </div>

                                {/* Step Sequence Action Plan Progress bar */}
                                {totalSteps > 0 && (
                                  <div className="space-y-2">
                                    <div className="flex justify-between items-center text-[10px] font-semibold text-zinc-400">
                                      <span>ACTION MODULE TRACKING</span>
                                      <span className="text-indigo-600">{percent}% Done</span>
                                    </div>
                                    <div className="w-full h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                                      <div 
                                        className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                                        style={{ width: `${percent}%` }}
                                      />
                                    </div>

                                    <div className="pt-1.5 space-y-1.5">
                                      {task.actionPlan.map((action, stepIdx) => (
                                        <button
                                          key={stepIdx}
                                          onClick={() => toggleSubstep(tIdx, stepIdx)}
                                          className={`w-full text-left flex items-start gap-2.5 p-2 rounded-lg text-xs transition cursor-pointer select-none ${
                                            task.completedSubsteps?.[stepIdx]
                                              ? 'bg-emerald-50/40 text-zinc-400 line-through'
                                              : 'bg-zinc-50 hover:bg-indigo-50/50 text-zinc-700 hover:text-indigo-950'
                                          }`}
                                        >
                                          <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold ${
                                            task.completedSubsteps?.[stepIdx]
                                              ? 'bg-emerald-500 border-emerald-500 text-white'
                                              : 'bg-white border-zinc-300 text-transparent'
                                          }`}>
                                            ✓
                                          </div>
                                          <span>{action}</span>
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })
                        ) : (
                          <p className="text-xs text-zinc-500 italic p-3 text-center bg-zinc-50 border border-zinc-200/50 rounded-xl">
                            Could not formulate explicit task items. Clarify raw items above and try planning again.
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 border border-dashed border-zinc-200 bg-zinc-50/20 rounded-2xl p-6 flex flex-col items-center justify-center text-center">
                      <div className="w-12 h-12 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-500 mb-3 ml-3">
                        <CheckSquare className="w-6 h-6" />
                      </div>
                      <h3 className="text-sm font-semibold text-zinc-900">Task Planner Blueprint Idle</h3>
                      <p className="text-xs text-zinc-500 mt-1 max-w-xs">
                        Enter raw chaotic action thoughts on details and hit "Refine Action Board" to visualize prioritized cards.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* --- TAB 4: TONE REFINER DECK --- */}
          {activeTab === 'refiner' && (
            <div className="flex-1 flex flex-col h-full">
              <div className="border-b border-zinc-100 pb-4 mb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                      <FileText className="w-4 h-4" />
                    </span>
                    <div>
                      <h2 className="text-sm font-bold text-zinc-900">Smart Copyeditor & Tone Deck</h2>
                      <p className="text-[11px] text-zinc-400">Instantly optimize draft correspondence, reports or bulletins</p>
                    </div>
                  </div>
                  {refinerResult && (
                    <button
                      onClick={() => setRefinerResult('')}
                      className="text-xs text-zinc-500 hover:text-rose-600 cursor-pointer border border-zinc-200 hover:bg-zinc-50 rounded-lg px-2.5 py-1 transition"
                    >
                      Reset Comparison
                    </button>
                  )}
                </div>
              </div>

              {/* Tone Presets Selector */}
              <div className="mb-4">
                <label className="text-[10px] font-bold text-zinc-400 tracking-wider uppercase mb-2 block">
                  Select Target Tone Preset
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'professional', label: '👔 Professional', desc: 'Elegant, official' },
                    { id: 'friendly', label: '🌸 Warm & Friendly', desc: 'Caring, polite' },
                    { id: 'bullet', label: '📋 High-Impact Bullets', desc: 'Crisp, scannable' },
                    { id: 'punchy', label: '⚡ Persuasive Cop', desc: 'Punchy copy' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setRefinerTone(t.id as any)}
                      className={`p-3 rounded-xl border text-left transition text-xs cursor-pointer ${
                        refinerTone === t.id
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-zinc-50 hover:bg-zinc-100/70 text-zinc-700 border-zinc-200'
                      }`}
                    >
                      <p className="font-bold">{t.label}</p>
                      <p className={`text-[10px] mt-0.5 ${refinerTone === t.id ? 'text-indigo-200' : 'text-zinc-400'}`}>
                        {t.desc}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Comparative Editor deck */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 min-h-0">
                
                {/* Draft Input */}
                <div className="bg-zinc-50 p-4 border border-zinc-200 rounded-xl flex flex-col">
                  <div className="flex justify-between items-center mb-2.5">
                    <span className="text-xs font-bold text-zinc-400 tracking-wider uppercase">Original Sloppy Draft</span>
                    <button 
                      onClick={() => { setRefinerInput(''); setRefinerResult(''); }}
                      className="text-[10px] text-zinc-400 hover:text-zinc-600"
                    >
                      Clean Draft
                    </button>
                  </div>
                  <textarea
                    className="w-full flex-1 min-h-[160px] bg-white text-zinc-800 border border-zinc-300 rounded-lg p-3 text-sm focus:outline-hidden focus:ring-1 focus:ring-indigo-500 resize-none font-sans leading-relaxed"
                    value={refinerInput}
                    onChange={(e) => setRefinerInput(e.target.value)}
                    placeholder="Enter drafts, raw notes, or emails here to polish..."
                  />
                  <div className="mt-3 text-right">
                    <button
                      onClick={handleToneRefining}
                      disabled={!refinerInput.trim() || refinerLoading}
                      className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs px-5 py-2 rounded-lg font-semibold transition cursor-pointer flex items-center gap-1.5 ml-auto shadow-xs"
                    >
                      {refinerLoading ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent animate-spin rounded-full" />
                          Refining...
                        </>
                      ) : (
                        <>
                          <span>Apply Copyedit Redirection</span>
                          <Sparkles className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Optimized Refined Result Card */}
                <div className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-col">
                  <div className="flex justify-between items-center mb-2.5">
                    <span className="text-xs font-bold text-zinc-400 tracking-wider uppercase">Polished Optimized Result</span>
                    {refinerResult && (
                      <button
                        onClick={() => handleCopyToClipboard(refinerResult)}
                        className={`text-xs px-2.5 py-1 rounded-lg border transition duration-150 flex items-center gap-1 cursor-pointer ${
                          copiedIndicator 
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700' 
                            : 'bg-zinc-50 border-zinc-200 hover:bg-zinc-50 hover:text-zinc-950 text-zinc-500'
                        }`}
                      >
                        <Copy className="w-3 h-3" />
                        <span>{copiedIndicator ? 'Copied !' : 'Copy'}</span>
                      </button>
                    )}
                  </div>
                  
                  {refinerLoading ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
                      <div className="w-10 h-10 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin mb-3" />
                      <span className="text-xs text-zinc-500 font-semibold animate-pulse">Rewriting draft using targeted tone maps...</span>
                    </div>
                  ) : refinerResult ? (
                    <div className="flex-1 bg-zinc-50/50 border border-zinc-100 rounded-lg p-3.5 text-zinc-800 text-sm overflow-y-auto leading-relaxed">
                      <div className="whitespace-pre-wrap">{refinerResult}</div>
                    </div>
                  ) : (
                    <div className="flex-1 border border-dashed border-zinc-200 bg-zinc-50/25 rounded-lg p-6 flex flex-col items-center justify-center text-center">
                      <HelpCircle className="w-7 h-7 text-zinc-300 mb-2.5" />
                      <h4 className="text-xs font-semibold text-zinc-500">Awaiting Copyedit Trigger</h4>
                      <p className="text-[11px] text-zinc-400 mt-1 max-w-xs">
                        Refined, clean output text with optimal professional formatting will appear here instantly.
                      </p>
                    </div>
                  )}
                </div>

              </div>
            </div>
          )}

        </main>

      </div>

      {/* FOOTER METADATA CARD */}
      <footer className="bg-white border-t border-zinc-200 text-zinc-400 text-xs py-5 px-6 mt-auto text-center font-medium">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="tracking-tight text-zinc-500">
            Smart Personal Workspace &copy; 2026. Fully secure, server-proxied API integration.
          </p>
          <div className="flex items-center gap-4 text-[11px]">
            <span className="flex items-center gap-1 text-indigo-600 hover:underline cursor-pointer">
              <Sparkles className="w-3 h-3" />
              Intelligence Anchors On
            </span>
            <span className="text-zinc-300">|</span>
            <span className="font-mono text-zinc-400">STATUS: STABLE</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
