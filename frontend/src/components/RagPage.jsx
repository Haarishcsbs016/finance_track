import React, { useState, useEffect } from 'react';
import { BookOpen, Upload, Trash2, CheckCircle2, AlertCircle, FileText, Sparkles } from 'lucide-react';

export default function RagPage({ token }) {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [file, setFile] = useState(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState({ success: false, error: '' });
  const [indexingSample, setIndexingSample] = useState(false);

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://127.0.0.1:8000/api/rag/documents', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setDocuments(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, [token]);

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
    setUploadStatus({ success: false, error: '' });
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;

    setUploadLoading(true);
    setUploadStatus({ success: false, error: '' });

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('http://127.0.0.1:8000/api/rag/upload', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || 'Failed to index file.');
      }

      setUploadStatus({ success: true, error: '' });
      setFile(null);
      document.getElementById('file-input').value = '';
      fetchDocuments();
    } catch (err) {
      setUploadStatus({ success: false, error: err.message });
    } finally {
      setUploadLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this document? All vector indices will be deleted.')) return;
    
    try {
      const response = await fetch(`http://127.0.0.1:8000/api/rag/documents/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        fetchDocuments();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleIndexSampleDocs = async () => {
    setIndexingSample(true);
    
    const samples = [
      {
        name: "50-30-20_Saving_Rule_Guide.txt",
        content: 
          "The 50/30/20 budget rule is a simple, intuitive method to manage personal finance. " +
          "It splits your net income into three distinct buckets: 50% for Needs, 30% for Wants, and 20% for Savings. " +
          "Needs include core expenses like rent, bills, insurance, health care, and groceries. " +
          "Wants include optional lifestyle choices like dining out, shopping, subscriptions, and entertainment. " +
          "Savings include debt repayment, emergency fund deposits, and retirement accounts. " +
          "By implementing this rule, you ensure your essential needs are met while steadily building wealth without sacrificing fun."
      },
      {
        name: "Student_Budgeting_Strategies.txt",
        content: 
          "Students often face unique financial pressures. The recommended student budget focuses on low-friction savings: " +
          "1. Food Management: Meal prepping at home instead of ordering out can save up to ₹3,000 monthly. " +
          "2. Travel Discounts: Utilizing public transit, student train tickets, or bus passes cuts transport costs by 30%. " +
          "3. Education Material: Use library reserves and digital student downloads to avoid buying textbooks. " +
          "4. Entertainment: Stick to free local events, college festivals, and utilize student discounts at theaters and streaming services. " +
          "Always maintain a buffer of ₹1,000 in your account for emergencies."
      },
      {
        name: "Emergency_Fund_Essentials.txt",
        content: 
          "An emergency fund is a cash reserve set aside for unexpected costs, such as medical issues, car repairs, or job loss. " +
          "Financial planners recommend accumulating 3 to 6 months of living expenses in a separate high-yield savings account. " +
          "To build this fund, treat it as a recurring bill: automate a monthly transfer of 10% of your salary on payday. " +
          "Having this emergency buffer prevents you from accumulating credit card debt or liquidating investments during crises."
      }
    ];

    try {
      const headers = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };
      
      const uploadPromises = samples.map(sample => {
        const blob = new Blob([sample.content], { type: 'text/plain' });
        const fileObj = new File([blob], sample.name, { type: 'text/plain' });
        
        const formData = new FormData();
        formData.append('file', fileObj);
        
        return fetch('http://127.0.0.1:8000/api/rag/upload', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` },
          body: formData
        });
      });

      await Promise.all(uploadPromises);
      fetchDocuments();
    } catch (err) {
      console.error(err);
    } finally {
      setIndexingSample(false);
    }
  };

  return (
    <div className="space-y-6 animate-slide-in">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white font-sans">Document Library</h1>
        <p className="text-slate-400 text-sm mt-1">Upload and manage trusted financial documents to ground your AI Chatbot's responses.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Info & Upload Console */}
        <div className="space-y-6 lg:col-span-1">
          
          {/* How RAG Works Info Card */}
          <div className="glass-panel p-5 space-y-4">
            <h2 className="text-sm font-bold text-brand-500 flex items-center gap-2">
              <BookOpen size={18} />
              Retrieval-Augmented Generation
            </h2>
            <p className="text-slate-355 text-xs leading-relaxed font-medium">
              Grounding prevents AI chatbot hallucinations. By indexing trusted personal finance guides, the system searches these articles first to answer questions with accurate facts and strategies.
            </p>
            <div className="border-t border-slate-800 pt-3">
              <span className="text-[9px] text-slate-550 font-bold uppercase tracking-wider block mb-2">RAG Pipeline Stages</span>
              <ul className="text-xs text-slate-400 space-y-1.5 list-disc pl-4 font-semibold">
                <li>Extract text from PDF, MD, or TXT</li>
                <li>Split text into 350-word chunks</li>
                <li>Generate vector embeddings</li>
                <li>Compute similarity metrics at query time</li>
              </ul>
            </div>
          </div>

          {/* Upload Box */}
          <div className="glass-panel p-5 space-y-4">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Upload size={18} className="text-brand-500" />
              Upload Reference Guides
            </h2>
            
            {uploadStatus.success && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold rounded-xl flex items-center gap-2">
                <CheckCircle2 size={14} className="flex-shrink-0" />
                Document uploaded and indexed!
              </div>
            )}

            {uploadStatus.error && (
              <div className="p-3 bg-red-500/10 border border-red-500/25 text-red-400 text-xs font-semibold rounded-xl flex items-center gap-2">
                <AlertCircle size={14} className="flex-shrink-0" />
                {uploadStatus.error}
              </div>
            )}

            <form onSubmit={handleUpload} className="space-y-4">
              <div className="border-2 border-dashed border-slate-800 hover:border-slate-700 rounded-2xl p-6 text-center transition-all cursor-pointer relative bg-[#0b0f19]">
                <input
                  id="file-input"
                  type="file"
                  required
                  accept=".pdf,.txt,.md"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  onChange={handleFileChange}
                />
                <FileText size={32} className="mx-auto text-slate-600 mb-2.5" />
                <span className="block text-xs font-bold text-slate-300">
                  {file ? file.name : "Select PDF, TXT, or MD"}
                </span>
                <span className="block text-[9px] text-slate-550 mt-1">Maximum size 8MB</span>
              </div>
              <button
                type="submit"
                disabled={!file || uploadLoading}
                className="w-full glass-button-primary text-xs py-2.5 flex items-center justify-center gap-1.5"
              >
                {uploadLoading ? 'Indexing...' : 'Index Document'}
              </button>
            </form>
          </div>

        </div>

        {/* Document List Console */}
        <div className="glass-panel lg:col-span-2 flex flex-col">
          <div className="glass-card-header bg-[#0e1424]/60">
            <h2 className="text-sm font-bold text-white">Indexed Reference Library</h2>
            <button 
              onClick={handleIndexSampleDocs}
              disabled={indexingSample}
              className="text-xs bg-brand-500/10 border border-brand-500/20 hover:bg-brand-500/20 px-3 py-1.5 rounded-xl text-brand-500 font-bold transition-all flex items-center gap-1 active:scale-95 disabled:opacity-50"
            >
              <Sparkles size={12} className={indexingSample ? "animate-spin" : ""} />
              {indexingSample ? "Indexing..." : "Load Demo Guides"}
            </button>
          </div>
          <div className="p-6 flex-1 bg-[#131d30]/40 rounded-b-2xl">
            {loading && documents.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 bg-transparent">
                <div className="w-8 h-8 border-2 border-brand-500/20 border-t-brand-500 rounded-full animate-spin mb-3"></div>
                <p className="text-slate-500 text-xs font-semibold">Scanning index tables...</p>
              </div>
            ) : documents.length === 0 ? (
              <div className="text-center py-16 text-slate-500 bg-transparent animate-pulse-subtle">
                <FileText size={48} className="mx-auto text-slate-600 mb-3" />
                <p className="text-sm font-semibold text-slate-400">Your reference library is empty.</p>
                <p className="text-xs mt-1 text-slate-500">Upload a financial guide or click 'Load Demo Guides' to load test resources.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {documents.map((doc) => (
                  <div key={doc.id} className="p-4 bg-[#0e1424] border border-slate-800 rounded-xl flex items-center justify-between gap-4">
                    <div className="space-y-1 overflow-hidden">
                      <h3 className="text-sm font-bold text-slate-200 truncate">{doc.title}</h3>
                      <div className="flex items-center gap-3 text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                        <span>Chunks: <strong className="text-slate-355 font-bold">{doc.chunk_count}</strong></span>
                        <span>•</span>
                        <span>Indexed: {doc.created_at.split('T')[0]}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDelete(doc.id)}
                      className="p-2 hover:bg-red-500/10 rounded-xl text-slate-500 hover:text-red-400 transition-all flex-shrink-0"
                      title="Delete document indices"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
