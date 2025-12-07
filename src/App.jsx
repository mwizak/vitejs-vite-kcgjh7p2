import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Plus, 
  Trash2, 
  LayoutDashboard, 
  Table as TableIcon, 
  Download, 
  Upload,
  Search, 
  TrendingUp, 
  Briefcase, 
  XCircle, 
  CheckCircle,
  AlertCircle,
  Sparkles,
  MessageSquare,
  FileText,
  X,
  Loader2,
  Cloud
} from 'lucide-react';

// --- Helper Functions ---

// Format date from YYYY-MM-DD to DD/MM/YYYY safely
const formatDateDisplay = (dateString) => {
  if (typeof dateString !== 'string' || !dateString) return '';
  const parts = dateString.split('-');
  if (parts.length === 3) {
    if (parseInt(parts[0]) > 31) {
       return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateString.replace(/-/g, '/');
  }
  return dateString;
};

// --- Gemini API Helper ---
const generateGeminiContent = async (prompt) => {
  // 🔴 PASTE YOUR GEMINI API KEY BELOW 🔴
  const apiKey = "AIzaSyCpc707qaFki-N2rH-e1qMIx4hBfymR0IU"; 
  
  if (!apiKey) {
    return "Error: API Key is missing. Please add your Gemini API Key in the code.";
  }

  const delays = [1000, 2000, 4000, 8000, 16000];

  for (let i = 0; i <= delays.length; i++) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`API Error: ${response.statusText}`);
      }

      const data = await response.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.text || "No response generated.";
    } catch (error) {
      if (i === delays.length) {
        console.error("Gemini API failed after retries:", error);
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, delays[i]));
    }
  }
};

// --- Components ---

const Card = ({ children, className = "" }) => (
  <div className={`bg-white rounded-lg shadow-sm border border-slate-200 ${className}`}>
    {children}
  </div>
);

// Component to handle date editing with specific display format
const DateEditor = ({ date, onUpdate }) => {
  const [isEditing, setIsEditing] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing]);

  if (isEditing) {
    return (
      <input
        ref={inputRef}
        type="date"
        value={date || ''}
        onChange={(e) => onUpdate(e.target.value)}
        onBlur={() => setIsEditing(false)}
        className="bg-white text-slate-900 border border-slate-300 rounded px-2 py-1 text-sm w-32 focus:ring-2 focus:ring-blue-500 outline-none"
      />
    );
  }

  return (
    <div 
      onClick={() => setIsEditing(true)} 
      className="cursor-pointer hover:bg-slate-100 rounded px-2 py-1 min-h-[1.5rem] flex items-center"
      title="Click to edit date"
    >
      {date ? (
        <span className="text-slate-600 font-medium">{formatDateDisplay(date)}</span>
      ) : (
        <span className="text-slate-300 italic text-xs">Set Date</span>
      )}
    </div>
  );
};

// --- Word Cloud Component ---
const WordCloud = ({ data }) => {
  const words = useMemo(() => {
    const text = data.map(d => d.jobTitle).join(' ');
    const stopWords = ['a', 'an', 'the', 'senior', 'junior', 'mid', 'level', 'lead', 'iii', 'ii', 'i', 'dev', 'developer', 'engineer'];
    const wordCounts = {};
    
    text.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/).forEach(word => {
      if (word.length > 2 && !stopWords.includes(word)) {
        wordCounts[word] = (wordCounts[word] || 0) + 1;
      }
    });

    return Object.entries(wordCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20); // Top 20 words
  }, [data]);

  const maxCount = words.length > 0 ? words[0][1] : 0;

  return (
    <div className="flex flex-wrap justify-center gap-3 p-4">
      {words.length === 0 && <span className="text-slate-400">No job titles found.</span>}
      {words.map(([word, count]) => {
        const size = Math.max(0.8, (count / maxCount) * 2.5); // Scale between 0.8rem and 2.5rem
        const opacity = Math.max(0.6, (count / maxCount));
        return (
          <span 
            key={word} 
            className="capitalize text-blue-600 font-bold transition-all hover:scale-110 cursor-default"
            style={{ fontSize: `${size}rem`, opacity }}
            title={`${count} occurrences`}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
};

// --- AI Modal Component ---
const AIModal = ({ isOpen, onClose, app, onGenerate, isGenerating, content, error }) => {
  if (!isOpen || !app) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <div className="bg-purple-100 p-2 rounded-lg">
              <Sparkles className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">AI Assistant</h3>
              <p className="text-sm text-slate-500">For {app.jobTitle} at {app.company}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
          {!content && !isGenerating && !error && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button 
                onClick={() => onGenerate('prep')}
                className="flex flex-col items-center justify-center p-6 bg-white border-2 border-slate-200 hover:border-purple-500 hover:bg-purple-50 rounded-xl transition-all group"
              >
                <div className="bg-blue-100 p-3 rounded-full mb-3 group-hover:scale-110 transition-transform">
                  <FileText className="w-6 h-6 text-blue-600" />
                </div>
                <span className="font-semibold text-slate-700">Interview Prep</span>
                <span className="text-xs text-slate-500 text-center mt-1">Generate likely questions & key talking points</span>
              </button>

              <button 
                onClick={() => onGenerate('email')}
                className="flex flex-col items-center justify-center p-6 bg-white border-2 border-slate-200 hover:border-purple-500 hover:bg-purple-50 rounded-xl transition-all group"
              >
                <div className="bg-green-100 p-3 rounded-full mb-3 group-hover:scale-110 transition-transform">
                  <MessageSquare className="w-6 h-6 text-green-600" />
                </div>
                <span className="font-semibold text-slate-700">Draft Email</span>
                <span className="text-xs text-slate-500 text-center mt-1">Write a follow-up or cold email based on status</span>
              </button>
            </div>
          )}

          {isGenerating && (
            <div className="flex flex-col items-center justify-center h-48 space-y-4">
              <Loader2 className="w-8 h-8 text-purple-600 animate-spin" />
              <p className="text-slate-500 animate-pulse">Gemini is thinking...</p>
            </div>
          )}

          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-lg flex items-start">
              <AlertCircle className="w-5 h-5 mr-2 flex-shrink-0 mt-0.5" />
              <p>{error}</p>
            </div>
          )}

          {content && !isGenerating && (
            <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 whitespace-pre-wrap font-mono text-sm leading-relaxed text-slate-700">
              {content}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-white rounded-b-xl flex justify-between items-center">
          {content ? (
            <button 
              onClick={() => {navigator.clipboard.writeText(content)}}
              className="text-purple-600 text-sm font-medium hover:text-purple-700"
            >
              Copy to Clipboard
            </button>
          ) : <div></div>}
          <button 
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

// --- Sankey Diagram Component (4-Column Implementation) ---
const CustomSankey = ({ data }) => {
  const total = data.length;
  if (total === 0) return <div className="p-10 text-center text-slate-400">No data to display</div>;

  // --- Step 1: Aggregate Data ---
  
  // Column 1: Start (Total) matches data.length

  // Column 2: App Outcomes
  const appOutcomes = {
    'Ghosted/No Reply': data.filter(d => d.appOutcome === 'No Reply' || !d.appOutcome).length,
    'Rejected': data.filter(d => d.appOutcome === 'Rejected').length,
    'Interview': data.filter(d => d.appOutcome === 'Interview').length,
  };

  // Column 3: Interview Outcomes (Subset of "Interview")
  const interviews = data.filter(d => d.appOutcome === 'Interview');
  const interviewOutcomes = {
    'Rejected': interviews.filter(d => d.interviewOutcome === 'Rejected').length,
    'Pending': interviews.filter(d => d.interviewOutcome === 'Pending' || !d.interviewOutcome).length,
    'Offer': interviews.filter(d => d.interviewOutcome === 'Offer').length,
    'No Reply': interviews.filter(d => d.interviewOutcome === 'No Reply').length,
    'Redundant': interviews.filter(d => d.interviewOutcome === 'Role made redundant').length,
  };

  // Column 4: Reasons/Result (Subset of specific Interview Outcomes)
  const intRejected = interviews.filter(d => d.interviewOutcome === 'Rejected');
  const intOffers = interviews.filter(d => d.interviewOutcome === 'Offer');
  
  const reasons = {
    'Junior': intRejected.filter(d => d.resultReason === 'Selected a junior candidate').length,
    'More Exp': intRejected.filter(d => d.resultReason === 'Selected a candidate with more experience').length,
    'Accepted': intOffers.filter(d => d.resultReason === 'Accepted').length,
    'Declined': intOffers.filter(d => d.resultReason === 'Rejected').length, // User requested "Rejected" as option for Offer, effectively "Declined"
  };

  // --- Step 2: Draw Logic ---
  
  const width = 1000; // Wider for 4 columns
  const height = 500;
  const nodeWidth = 140;
  const col1X = 20;
  const col2X = 300;
  const col3X = 580;
  const col4X = 840;

  const paths = [];
  const nodes = [];
  const colors = {
    start: '#3b82f6', // blue
    bad: '#ef4444',   // red
    wait: '#f59e0b',  // amber
    good: '#22c55e',  // green
    neutral: '#94a3b8', // slate
    purple: '#a855f7' // purple
  };

  // --- Column 1: Applications ---
  nodes.push(
    <g key="start">
      <rect x={col1X} y={50} width={nodeWidth} height={400} fill={colors.start} rx={4} opacity={0.8} />
      <text x={col1X + 70} y={230} textAnchor="middle" fill="white" className="font-bold">Applications</text>
      <text x={col1X + 70} y={250} textAnchor="middle" fill="white" className="text-sm">{total}</text>
    </g>
  );

  // --- Column 2: App Outcomes ---
  let c2Y = 50;
  const gap = 20;
  const c2TotalH = 400;
  
  const c2Nodes = [
    { key: 'Rejected', label: 'App Rejected', color: colors.bad, count: appOutcomes['Rejected'] },
    { key: 'Ghosted/No Reply', label: 'Ghosted', color: colors.neutral, count: appOutcomes['Ghosted/No Reply'] },
    { key: 'Interview', label: 'Interview', color: colors.start, count: appOutcomes['Interview'] },
  ];

  const c2NodeMap = {}; // To store positions

  c2Nodes.forEach(node => {
    if (node.count === 0) return;
    const h = Math.max((node.count / total) * c2TotalH, 25);
    
    nodes.push(
      <g key={`c2-${node.key}`}>
        <rect x={col2X} y={c2Y} width={nodeWidth} height={h} fill={node.color} rx={4} opacity={0.8} />
        <text x={col2X + 70} y={c2Y + h/2 + 5} textAnchor="middle" fill="white" className="text-xs font-medium">
          {node.label} ({node.count})
        </text>
      </g>
    );
    c2NodeMap[node.key] = { y: c2Y, h };

    // Path C1 -> C2
    const pathD = `M ${col1X + nodeWidth} 250 C ${col1X + nodeWidth + 100} 250, ${col2X - 100} ${c2Y + h/2}, ${col2X} ${c2Y + h/2}`;
    paths.push(<path key={`p1-${node.key}`} d={pathD} stroke={node.color} strokeWidth={Math.max(node.count * 1.5, 1)} fill="none" opacity={0.3} />);

    c2Y += h + gap;
  });

  // --- Column 3: Interview Outcomes ---
  // Only draws if "Interview" node exists in C2
  const intNode = c2NodeMap['Interview'];
  const c3NodeMap = {};

  if (intNode && appOutcomes['Interview'] > 0) {
    let c3Y = 50; // Align to top for clarity
    const intTotal = appOutcomes['Interview'];
    const c3TotalH = 400; // Use full height for easier viewing

    const c3Nodes = [
      { key: 'Rejected', label: 'Int Rejected', color: colors.bad, count: interviewOutcomes['Rejected'] },
      { key: 'Pending', label: 'Pending', color: colors.wait, count: interviewOutcomes['Pending'] },
      { key: 'Offer', label: 'Offer', color: colors.good, count: interviewOutcomes['Offer'] },
      { key: 'No Reply', label: 'Ghosted (Int)', color: colors.neutral, count: interviewOutcomes['No Reply'] },
      { key: 'Redundant', label: 'Redundant', color: colors.neutral, count: interviewOutcomes['Redundant'] },
    ];

    c3Nodes.forEach(node => {
      if (node.count === 0) return;
      const h = Math.max((node.count / intTotal) * c3TotalH * 0.8, 25); // Scale slightly down
      
      nodes.push(
        <g key={`c3-${node.key}`}>
          <rect x={col3X} y={c3Y} width={nodeWidth} height={h} fill={node.color} rx={4} opacity={0.8} />
          <text x={col3X + 70} y={c3Y + h/2 + 5} textAnchor="middle" fill="white" className="text-xs font-medium">
            {node.label} ({node.count})
          </text>
        </g>
      );
      c3NodeMap[node.key] = { y: c3Y, h, color: node.color };

      // Path C2 (Interview) -> C3
      const startY = intNode.y + (intNode.h / 2);
      const endY = c3Y + (h / 2);
      const pathD = `M ${col2X + nodeWidth} ${startY} C ${col2X + nodeWidth + 100} ${startY}, ${col3X - 100} ${endY}, ${col3X} ${endY}`;
      paths.push(<path key={`p2-${node.key}`} d={pathD} stroke={node.color} strokeWidth={Math.max(node.count * 1.5, 1)} fill="none" opacity={0.3} />);

      c3Y += h + gap;
    });
  }

  // --- Column 4: Reasons ---
  // Connects from 'Rejected' and 'Offer' nodes in C3
  let c4Y = 50;
  
  const drawReasonNode = (parentKey, reasonKey, label, color, count) => {
    if (count <= 0 || !c3NodeMap[parentKey]) return;
    const parent = c3NodeMap[parentKey];
    const h = 30; // Fixed height for leaves usually

    nodes.push(
      <g key={`c4-${reasonKey}`}>
        <rect x={col4X} y={c4Y} width={nodeWidth} height={h} fill={color} rx={4} opacity={0.8} />
        <text x={col4X + 70} y={c4Y + h/2 + 4} textAnchor="middle" fill="white" className="text-[10px] font-medium">
          {label} ({count})
        </text>
      </g>
    );

    // Path C3 -> C4
    const startY = parent.y + (parent.h / 2);
    const endY = c4Y + (h / 2);
    const pathD = `M ${col3X + nodeWidth} ${startY} C ${col3X + nodeWidth + 80} ${startY}, ${col4X - 80} ${endY}, ${col4X} ${endY}`;
    paths.push(<path key={`p3-${reasonKey}`} d={pathD} stroke={color} strokeWidth={Math.max(count * 1.5, 1)} fill="none" opacity={0.3} />);

    c4Y += h + 10;
  };

  // Draw Reason Nodes
  // From Rejected
  drawReasonNode('Rejected', 'Junior', 'Junior Cand.', colors.bad, reasons['Junior']);
  drawReasonNode('Rejected', 'More Exp', 'Senior Cand.', colors.bad, reasons['More Exp']);
  
  // From Offer
  drawReasonNode('Offer', 'Accepted', 'Accepted', colors.good, reasons['Accepted']);
  drawReasonNode('Offer', 'Declined', 'Declined', colors.purple, reasons['Declined']);

  return (
    <div className="w-full overflow-x-auto bg-slate-50 rounded-lg p-4 border border-slate-200">
      <h3 className="text-sm font-semibold text-slate-500 mb-4 uppercase tracking-wider">Application Flow Analysis</h3>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {paths}
        {nodes}
      </svg>
    </div>
  );
};

// --- Main Application ---

export default function JobApplicationTracker() {
  const [activeTab, setActiveTab] = useState('tracker');
  const fileInputRef = useRef(null);
  
  // AI Modal State
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState(null);
  const [aiContent, setAiContent] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState('');
  
  // Initial Seed Data
  const initialData = [
    { id: 1, date: '2023-10-01', jobTitle: 'Senior Frontend Engineer', source: 'LinkedIn', company: 'Tech Corp', type: 'Full-time', location: 'London', appOutcome: 'Rejected', interviewDate: '', interviewOutcome: '', resultReason: '' },
    { id: 2, date: '2023-10-03', jobTitle: 'React Developer', source: 'Indeed', company: 'StartUp Inc', type: 'Contract', location: 'Remote', appOutcome: 'Interview', interviewDate: '2023-10-10', interviewOutcome: 'Offer', resultReason: 'Accepted' },
    { id: 3, date: '2023-10-05', jobTitle: 'Full Stack Dev', source: 'Referral', company: 'MegaSys', type: 'Full-time', location: 'Manchester', appOutcome: 'Interview', interviewDate: '2023-10-12', interviewOutcome: 'Pending', resultReason: '' },
    { id: 4, date: '2023-10-06', jobTitle: 'UX Engineer', source: 'Company Site', company: 'Design Studio', type: 'Full-time', location: 'London', appOutcome: 'No Reply', interviewDate: '', interviewOutcome: '', resultReason: '' },
    { id: 5, date: '2023-10-08', jobTitle: 'Software Engineer', source: 'LinkedIn', company: 'FinTech Ltd', type: 'Full-time', location: 'Hybrid', appOutcome: 'Interview', interviewDate: '2023-10-15', interviewOutcome: 'Rejected', resultReason: 'Selected a candidate with more experience' },
    { id: 6, date: '2023-10-10', jobTitle: 'Java Developer', source: 'Recruiter', company: 'Bank Co', type: 'Contract', location: 'London', appOutcome: 'Rejected', interviewDate: '', interviewOutcome: '', resultReason: '' },
  ];

  const [applications, setApplications] = useState(() => {
    try {
      const saved = localStorage.getItem('kamailoJobTracker');
      return saved ? JSON.parse(saved) : initialData;
    } catch (e) {
      console.error("Error parsing local storage", e);
      return initialData;
    }
  });

  // Save to local storage whenever data changes
  useEffect(() => {
    localStorage.setItem('kamailoJobTracker', JSON.stringify(applications));
  }, [applications]);

  // Form State
  const [newApp, setNewApp] = useState({
    date: new Date().toISOString().split('T')[0],
    jobTitle: '',
    source: '',
    company: '',
    type: 'Full-time',
    location: '',
    appOutcome: 'Applied',
    interviewDate: '',
    interviewOutcome: '',
    resultReason: ''
  });

  const handleAdd = () => {
    if (!newApp.company) return;
    setApplications([...applications, { ...newApp, id: Date.now() }]);
    setNewApp({
      date: new Date().toISOString().split('T')[0],
      jobTitle: '',
      source: '',
      company: '',
      type: 'Full-time',
      location: '',
      appOutcome: 'Applied',
      interviewDate: '',
      interviewOutcome: '',
      resultReason: ''
    });
  };

  const handleDelete = (id) => {
    setApplications(applications.filter(app => app.id !== id));
  };

  const handleUpdate = (id, field, value) => {
    setApplications(applications.map(app => {
      if (app.id === id) {
        const updated = { ...app, [field]: value };
        // Reset reason if outcome changes to something incompatible
        if (field === 'interviewOutcome') {
          if (value !== 'Rejected' && value !== 'Offer') {
            updated.resultReason = '';
          }
        }
        return updated;
      }
      return app;
    }));
  };

  const openAIModal = (app) => {
    setSelectedApp(app);
    setAiContent('');
    setAiError('');
    setAiModalOpen(true);
  };

  const handleGenerateAI = async (type) => {
    setIsGenerating(true);
    setAiError('');
    setAiContent('');

    try {
      let prompt = "";
      if (type === 'prep') {
        prompt = `I am applying for a "${selectedApp.jobTitle}" role at "${selectedApp.company}". Please generate: 
        1. 5 likely technical or behavioral interview questions specific to this role and company (if known).
        2. 3 key talking points or skills I should emphasize.
        3. A brief "elevator pitch" for why I'm a good fit.
        Format the output clearly using Markdown or bullet points.`;
      } else if (type === 'email') {
        const status = selectedApp.appOutcome === 'Interview' ? 'I have an interview scheduled.' : 
                       selectedApp.appOutcome === 'No Reply' ? 'I have not heard back yet.' :
                       selectedApp.appOutcome === 'Rejected' ? 'I was rejected.' : 'I just applied.';
        
        prompt = `Draft a professional, concise email for a "${selectedApp.jobTitle}" role at "${selectedApp.company}". 
        Current Context: ${status}
        If I haven't heard back, make it a polite follow-up. 
        If I have an interview, make it a thank you note or confirmation. 
        If I was rejected, make it a polite request for feedback.
        Keep the tone professional and courteous.`;
      }

      const result = await generateGeminiContent(prompt);
      setAiContent(result);
    } catch (err) {
      setAiError("Failed to generate content. Please try again later.");
    } finally {
      setIsGenerating(false);
    }
  };

  const exportCSV = () => {
    const headers = ["Application Date,Job Title,Job Source,Company,Job Type,Location,Application Outcome,Interview Date,Interview Outcome,Result Reason"];
    const rows = applications.map(app => 
      `${app.date},${app.jobTitle || ''},${app.source},${app.company},${app.type},${app.location},${app.appOutcome},${app.interviewDate},${app.interviewOutcome},${app.resultReason}`
    );
    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "David_Kamailo_Job_Tracker.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImportCSV = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      const lines = text.split('\n');
      
      const startIndex = lines[0].includes('Application Date') ? 1 : 0;
      const newApps = [];
      
      for (let i = startIndex; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        const cols = line.split(',');
        if (cols.length >= 4) { 
            newApps.push({
                id: Date.now() + i,
                date: cols[0]?.trim() || '',
                jobTitle: cols[1]?.trim() || '',
                source: cols[2]?.trim() || '',
                company: cols[3]?.trim() || '',
                type: cols[4]?.trim() || 'Full-time',
                location: cols[5]?.trim() || '',
                appOutcome: cols[6]?.trim() || 'Applied',
                interviewDate: cols[7]?.trim() || '',
                interviewOutcome: cols[8]?.trim() || '',
                resultReason: cols[9]?.trim() || ''
            });
        }
      }
      
      if (newApps.length > 0) {
        setApplications(prev => [...prev, ...newApps]);
        alert(`Successfully imported ${newApps.length} applications.`);
      } else {
        alert('No valid rows found in CSV.');
      }
    };
    reader.readAsText(file);
    event.target.value = ''; 
  };
  
  const triggerImport = () => {
    fileInputRef.current?.click();
  };

  // --- Statistics for Dashboard ---
  const stats = useMemo(() => {
    const total = applications.length;
    const interviews = applications.filter(a => a.appOutcome === 'Interview').length;
    const offers = applications.filter(a => a.interviewOutcome === 'Offer').length;
    const rejected = applications.filter(a => a.appOutcome === 'Rejected' || a.interviewOutcome === 'Rejected').length;
    
    return { total, interviews, offers, rejected };
  }, [applications]);

  const sourceStats = useMemo(() => {
    const sources = {};
    applications.forEach(app => {
      sources[app.source] = (sources[app.source] || 0) + 1;
    });
    return Object.entries(sources).sort((a,b) => b[1] - a[1]);
  }, [applications]);

  const weeklyStats = useMemo(() => {
    const weeks = {};
    if (applications.length === 0) return [];

    applications.forEach(app => {
      if (!app.date || typeof app.date !== 'string') return;
      
      let d = null;
      if (app.date.match(/^\d{4}-\d{2}-\d{2}$/)) {
         const [y, m, day] = app.date.split('-').map(Number);
         d = new Date(y, m - 1, day);
      } 
      else if (app.date.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/)) {
         const parts = app.date.split(/[\/-]/);
         const day = parseInt(parts[0], 10);
         const m = parseInt(parts[1], 10);
         const y = parseInt(parts[2], 10);
         d = new Date(y, m - 1, day);
      }

      if (!d || isNaN(d.getTime())) return;

      const currentDay = d.getDay(); 
      const diff = d.getDate() - currentDay + (currentDay === 0 ? -6 : 1); 
      const monday = new Date(d);
      monday.setDate(diff);
      
      try {
          const year = monday.getFullYear();
          const month = String(monday.getMonth() + 1).padStart(2, '0');
          const day = String(monday.getDate()).padStart(2, '0');
          const key = `${year}-${month}-${day}`;
          
          weeks[key] = (weeks[key] || 0) + 1;
      } catch (e) {
          console.warn("Skipping invalid date for stats:", app.date);
      }
    });

    return Object.entries(weeks)
      .sort((a, b) => a[0].localeCompare(b[0])) 
      .map(([date, count]) => ({ date, count }));
  }, [applications]);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 font-sans">
      {/* AI Modal */}
      <AIModal 
        isOpen={aiModalOpen} 
        onClose={() => setAiModalOpen(false)} 
        app={selectedApp}
        onGenerate={handleGenerateAI}
        isGenerating={isGenerating}
        content={aiContent}
        error={aiError}
      />

      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-blue-600 p-2 rounded-lg text-white">
              <Briefcase size={20} />
            </div>
            <h1 className="text-xl font-bold text-slate-800">David Kamailo's Job Application Tracker</h1>
          </div>
          <div className="flex space-x-2">
            <button 
              onClick={() => setActiveTab('tracker')}
              className={`px-4 py-2 rounded-md flex items-center text-sm font-medium transition-colors ${activeTab === 'tracker' ? 'bg-slate-100 text-blue-600' : 'text-slate-500 hover:bg-slate-50'}`}
            >
              <TableIcon className="w-4 h-4 mr-2" />
              Tracker Sheet
            </button>
            <button 
              onClick={() => setActiveTab('dashboard')}
              className={`px-4 py-2 rounded-md flex items-center text-sm font-medium transition-colors ${activeTab === 'dashboard' ? 'bg-slate-100 text-blue-600' : 'text-slate-500 hover:bg-slate-50'}`}
            >
              <LayoutDashboard className="w-4 h-4 mr-2" />
              Dashboard
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* --- TRACKER VIEW --- */}
        {activeTab === 'tracker' && (
          <div className="space-y-6">
            
            {/* Input Form */}
            <Card className="p-4">
              <h2 className="text-sm font-semibold text-slate-500 mb-4 uppercase tracking-wider flex items-center">
                <Plus className="w-4 h-4 mr-2" /> Add New Application
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-8 gap-3">
                <input type="date" className="p-2 border border-slate-300 rounded text-sm bg-white text-slate-900" value={newApp.date} onChange={e => setNewApp({...newApp, date: e.target.value})} title="Date Applied" />
                <input type="text" placeholder="Job Title" className="p-2 border border-slate-300 rounded text-sm bg-white text-slate-900" value={newApp.jobTitle} onChange={e => setNewApp({...newApp, jobTitle: e.target.value})} />
                <input type="text" placeholder="Company" className="p-2 border border-slate-300 rounded text-sm bg-white text-slate-900" value={newApp.company} onChange={e => setNewApp({...newApp, company: e.target.value})} />
                <input type="text" placeholder="Job Source" className="p-2 border border-slate-300 rounded text-sm bg-white text-slate-900" value={newApp.source} onChange={e => setNewApp({...newApp, source: e.target.value})} />
                <input type="text" placeholder="Job Type" className="p-2 border border-slate-300 rounded text-sm bg-white text-slate-900" value={newApp.type} onChange={e => setNewApp({...newApp, type: e.target.value})} />
                <input type="text" placeholder="Location" className="p-2 border border-slate-300 rounded text-sm bg-white text-slate-900" value={newApp.location} onChange={e => setNewApp({...newApp, location: e.target.value})} />
                <select className="p-2 border border-slate-300 rounded text-sm bg-white text-slate-900" value={newApp.appOutcome} onChange={e => setNewApp({...newApp, appOutcome: e.target.value})}>
                  <option>Applied</option>
                  <option>No Reply</option>
                  <option>Rejected</option>
                  <option>Interview</option>
                </select>
                <div className="lg:col-span-1 flex items-center">
                  <button onClick={handleAdd} className="w-full bg-blue-600 hover:bg-blue-700 text-white p-2 rounded text-sm font-medium transition-colors">
                    Add
                  </button>
                </div>
              </div>
            </Card>

            {/* Data Table */}
            <Card className="overflow-hidden">
              <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
                <div className="text-sm text-slate-500">
                  Total Records: <span className="font-bold text-slate-800">{applications.length}</span>
                </div>
                <div className="flex space-x-4">
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept=".csv" 
                    onChange={handleImportCSV} 
                  />
                  <button onClick={triggerImport} className="text-slate-500 hover:text-blue-600 text-sm flex items-center">
                    <Upload className="w-4 h-4 mr-1" /> Import CSV
                  </button>
                  <button onClick={exportCSV} className="text-blue-600 hover:text-blue-800 text-sm flex items-center">
                    <Download className="w-4 h-4 mr-1" /> Export CSV
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-100 text-slate-600 uppercase text-xs font-semibold">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Job Title</th>
                      <th className="px-4 py-3">Company</th>
                      <th className="px-4 py-3">Source</th>
                      <th className="px-4 py-3">App Outcome</th>
                      <th className="px-4 py-3">Interview Date</th>
                      <th className="px-4 py-3">Interview Outcome</th>
                      <th className="px-4 py-3">Result/Reason</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {applications.map(app => (
                      <tr key={app.id} className="hover:bg-slate-50 group">
                        <td className="px-4 py-3">
                          <DateEditor 
                            date={app.date} 
                            onUpdate={(val) => handleUpdate(app.id, 'date', val)} 
                          />
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-900">{app.jobTitle}</td>
                        <td className="px-4 py-3 text-slate-700">{app.company}</td>
                        <td className="px-4 py-3 text-slate-500">{app.source}</td>
                        <td className="px-4 py-3">
                          <select 
                            value={app.appOutcome} 
                            onChange={(e) => handleUpdate(app.id, 'appOutcome', e.target.value)}
                            className={`border-none bg-transparent rounded px-2 py-1 cursor-pointer font-medium ${
                              app.appOutcome === 'Rejected' ? 'text-red-600 bg-red-50' : 
                              app.appOutcome === 'Interview' ? 'text-blue-600 bg-blue-50' : 
                              'text-slate-600'
                            }`}
                          >
                            <option>Applied</option>
                            <option>No Reply</option>
                            <option>Rejected</option>
                            <option>Interview</option>
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <DateEditor 
                            date={app.interviewDate} 
                            onUpdate={(val) => handleUpdate(app.id, 'interviewDate', val)} 
                          />
                        </td>
                        <td className="px-4 py-3">
                          <select 
                            value={app.interviewOutcome} 
                            onChange={(e) => handleUpdate(app.id, 'interviewOutcome', e.target.value)}
                            className={`border-none bg-transparent rounded px-2 py-1 cursor-pointer font-medium ${
                              app.interviewOutcome === 'Offer' ? 'text-green-600 bg-green-50' : 
                              app.interviewOutcome === 'Rejected' ? 'text-red-600 bg-red-50' : 
                              'text-slate-500'
                            }`}
                          >
                            <option value="">-</option>
                            <option>Pending</option>
                            <option>Rejected</option>
                            <option>Offer</option>
                            <option>No Reply</option>
                            <option>Role made redundant</option>
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          {app.interviewOutcome === 'Rejected' ? (
                            <select
                              value={app.resultReason}
                              onChange={(e) => handleUpdate(app.id, 'resultReason', e.target.value)}
                              className="border-none bg-transparent rounded px-2 py-1 cursor-pointer font-medium text-slate-600 w-40"
                            >
                              <option value="">Select Reason...</option>
                              <option>Selected a junior candidate</option>
                              <option>Selected a candidate with more experience</option>
                            </select>
                          ) : app.interviewOutcome === 'Offer' ? (
                            <select
                              value={app.resultReason}
                              onChange={(e) => handleUpdate(app.id, 'resultReason', e.target.value)}
                              className="border-none bg-transparent rounded px-2 py-1 cursor-pointer font-medium text-slate-600 w-40"
                            >
                              <option value="">Select Result...</option>
                              <option>Accepted</option>
                              <option>Rejected</option>
                            </select>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right flex justify-end space-x-1">
                          <button 
                            onClick={() => openAIModal(app)}
                            className="text-purple-400 hover:text-purple-600 p-1 rounded transition-colors"
                            title="AI Assistant"
                          >
                            <Sparkles className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDelete(app.id)} 
                            className="text-slate-300 hover:text-red-500 p-1 rounded transition-colors"
                            title="Delete Row"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {applications.length === 0 && (
                      <tr>
                        <td colSpan="10" className="px-4 py-8 text-center text-slate-400">
                          No applications tracked yet. Use the form above to add one.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}

        {/* --- DASHBOARD VIEW --- */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card className="p-4 border-l-4 border-l-blue-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500 uppercase font-bold">Total Applied</p>
                    <p className="text-2xl font-bold text-slate-800">{stats.total}</p>
                  </div>
                  <TrendingUp className="text-blue-100 w-8 h-8" />
                </div>
              </Card>
              <Card className="p-4 border-l-4 border-l-purple-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500 uppercase font-bold">Interviews</p>
                    <p className="text-2xl font-bold text-slate-800">{stats.interviews}</p>
                  </div>
                  <CheckCircle className="text-purple-100 w-8 h-8" />
                </div>
              </Card>
              <Card className="p-4 border-l-4 border-l-green-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500 uppercase font-bold">Offers</p>
                    <p className="text-2xl font-bold text-slate-800">{stats.offers}</p>
                  </div>
                  <Briefcase className="text-green-100 w-8 h-8" />
                </div>
              </Card>
              <Card className="p-4 border-l-4 border-l-red-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500 uppercase font-bold">Rejections</p>
                    <p className="text-2xl font-bold text-slate-800">{stats.rejected}</p>
                  </div>
                  <XCircle className="text-red-100 w-8 h-8" />
                </div>
              </Card>
            </div>

            {/* Sankey / Flow Diagram */}
            <Card className="p-6">
              <div className="flex items-center justify-between mb-6">
                 <div>
                    <h2 className="text-lg font-bold text-slate-800">Job Search Funnel</h2>
                    <p className="text-sm text-slate-500">Flow: App → App Outcome → Interview Outcome → Reason</p>
                 </div>
              </div>
              <CustomSankey data={applications} />
            </Card>

            {/* Weekly Activity Chart & Word Cloud */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="p-6 md:col-span-2">
                <h3 className="text-sm font-semibold text-slate-500 mb-6 uppercase tracking-wider">Weekly Application Activity</h3>
                
                <div className="flex flex-row h-64">
                  {/* Y-Axis Scale (Max 25) */}
                  <div className="flex flex-col justify-between h-48 text-xs text-slate-400 font-mono text-right pr-3 border-r border-slate-200 flex-shrink-0">
                    <span>25</span>
                    <span>20</span>
                    <span>15</span>
                    <span>10</span>
                    <span>5</span>
                    <span>0</span>
                  </div>

                  {/* Bars Area */}
                  <div className="flex-1 overflow-x-auto pl-2">
                    <div className="flex items-end h-48 space-x-3 min-w-full">
                      {weeklyStats.length === 0 ? (
                        <div className="w-full text-center text-slate-400 self-center">No activity recorded yet.</div>
                      ) : (
                        weeklyStats.map((stat) => {
                            const heightPercent = Math.min((stat.count / 25) * 100, 100);
                            
                            return (
                              <div key={stat.date} className="flex flex-col items-center justify-end h-full w-14 flex-shrink-0 group relative">
                                {/* Tooltip */}
                                <div className="absolute bottom-full mb-2 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-white text-xs px-2 py-1 rounded whitespace-nowrap z-10 pointer-events-none">
                                  {stat.count} Application{stat.count !== 1 && 's'}
                                </div>
                                
                                {/* Bar */}
                                <div 
                                  className="w-full bg-blue-200 group-hover:bg-blue-600 transition-all duration-300 rounded-t-sm"
                                  style={{ height: `${heightPercent}%` }} 
                                ></div>
                                
                                {/* X-Axis Date Label */}
                                <div className="absolute top-full mt-2 text-[10px] text-slate-500 text-center font-medium w-full whitespace-nowrap overflow-hidden text-ellipsis">
                                  {formatDateDisplay(stat.date)}
                                </div>
                              </div>
                            );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </Card>

              {/* Word Cloud */}
              <Card className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Role Keywords</h3>
                  <Cloud className="w-4 h-4 text-blue-400" />
                </div>
                <WordCloud data={applications} />
              </Card>
            </div>

            {/* Secondary Charts */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="p-6">
                <h3 className="text-sm font-semibold text-slate-500 mb-4 uppercase tracking-wider">Applications by Source</h3>
                <div className="space-y-3">
                  {sourceStats.map(([source, count], idx) => {
                     const percent = Math.round((count / stats.total) * 100);
                     return (
                      <div key={source} className="group">
                        <div className="flex justify-between text-sm mb-1">
                          <span className="font-medium text-slate-700">{source || 'Unknown'}</span>
                          <span className="text-slate-500">{count} ({percent}%)</span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                          <div 
                            className="bg-blue-600 h-2.5 rounded-full" 
                            style={{ width: `${percent}%` }}
                          ></div>
                        </div>
                      </div>
                    )
                  })}
                  {sourceStats.length === 0 && <p className="text-slate-400 text-sm">No data available.</p>}
                </div>
              </Card>

              <Card className="p-6">
                <h3 className="text-sm font-semibold text-slate-500 mb-4 uppercase tracking-wider">Conversion Rates</h3>
                <div className="grid grid-cols-2 gap-4 mt-6">
                   <div className="bg-blue-50 p-4 rounded-lg text-center">
                      <p className="text-3xl font-bold text-blue-600">
                        {stats.total > 0 ? Math.round((stats.interviews / stats.total) * 100) : 0}%
                      </p>
                      <p className="text-xs font-semibold uppercase text-blue-400 mt-1">App to Interview</p>
                   </div>
                   <div className="bg-green-50 p-4 rounded-lg text-center">
                      <p className="text-3xl font-bold text-green-600">
                        {stats.interviews > 0 ? Math.round((stats.offers / stats.interviews) * 100) : 0}%
                      </p>
                      <p className="text-xs font-semibold uppercase text-green-400 mt-1">Interview to Offer</p>
                   </div>
                </div>
                <div className="mt-6 p-4 bg-slate-50 rounded text-sm text-slate-600">
                   <div className="flex items-start">
                     <AlertCircle className="w-5 h-5 mr-2 text-slate-400 flex-shrink-0" />
                     <p>
                       To improve your "App to Interview" rate, consider tailoring your resume keywords. To improve "Interview to Offer", focus on behavioral STAR method questions.
                     </p>
                   </div>
                </div>
              </Card>
            </div>

          </div>
        )}

      </main>
    </div>
  );
}