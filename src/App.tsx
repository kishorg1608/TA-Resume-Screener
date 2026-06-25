import React, { useState, useRef } from 'react';
import { Upload, FileText, FolderOpen, Loader2, Award, Briefcase, Trash2, ShieldAlert } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Result {
  fileName: string;
  score: number;
  reasoning: string;
}

export default function App() {
  const [jd, setJd] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [error, setError] = useState('');
  const [isFolderUpload, setIsFolderUpload] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const handleFilesChosen = (e: React.ChangeEvent<HTMLInputElement>, isFolder: boolean = false) => {
    if (e.target.files) {
      if (isFolder) {
        setIsFolderUpload(true);
      } else {
        setIsFolderUpload(false);
      }

      const allowedExtensions = ['.pdf', '.doc', '.docx', '.txt'];
      const newFiles = Array.from(e.target.files).filter(f => 
        allowedExtensions.some(ext => f.name.toLowerCase().endsWith(ext))
      );
      
      setFiles(prev => {
        const existingNames = new Set(prev.map(f => f.name));
        return [...prev, ...newFiles.filter(f => !existingNames.has(f.name))];
      });
    }
  };

  const removeFile = (name: string) => {
    setFiles(prev => prev.filter(f => f.name !== name));
  };

  const handleProcess = async () => {
     if (!jd.trim()) {
       setError("Please paste the job description.");
       return;
     }
     if (files.length === 0) {
       setError("Please select at least one resume to scan.");
       return;
     }

     setError('');
     setIsProcessing(true);
     setResults([]);

     try {
       const formData = new FormData();
       formData.append('jobDescription', jd);
       files.forEach(file => {
         formData.append('resumes', file);
       });

       const res = await fetch('/api/screen', {
         method: 'POST',
         body: formData,
       });

       const contentType = res.headers.get("content-type");
       if (!res.ok) {
         if (contentType && contentType.includes("application/json")) {
           const errData = await res.json();
           throw new Error(errData.error || "Screening failed via API");
         } else {
           throw new Error(`Server err: ${res.status} ${res.statusText}`);
         }
       }

       const data = await res.json();
       setResults(data.results || []);
     } catch (err: any) {
       setError(err.message);
     } finally {
       setIsProcessing(false);
     }
  };

  return (
    <div 
      className="h-screen flex flex-col font-sans text-slate-100 bg-slate-900 overflow-hidden selection:bg-sky-500/30"
      style={{
        background: 'radial-gradient(at 0% 0%, #0f172a 0, transparent 50%), radial-gradient(at 100% 0%, #0c4a6e 0, transparent 50%), radial-gradient(at 50% 50%, #0f172a 0, transparent 80%), radial-gradient(at 80% 100%, #1e3a8a 0, transparent 50%)'
      }}
    >
      {/* Header Navigation */}
      <header className="flex items-center justify-between px-6 lg:px-8 py-4 lg:py-6 border-b border-white/10 backdrop-blur-md bg-slate-900/60 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-sky-500 rounded-xl flex items-center justify-center shadow-lg shadow-sky-500/30">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04M12 21.438c-1.578 0-3.042-.287-4.394-.807M12 21.438c1.578 0 3.042-.287 4.394-.807M12 3c1.325 0 2.583.242 3.738.682"></path></svg>
          </div>
          <span className="text-xl font-bold tracking-tight text-white">TalentMatch <span className="text-sky-400">AI</span></span>
        </div>
        <div className="flex items-center gap-6">
          <div className="hidden sm:flex items-center gap-2 text-sm text-slate-300 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]"></span>
            Smart Analysis Ready
          </div>
          <div className="w-10 h-10 rounded-full bg-slate-800 border border-white/20 flex items-center justify-center text-sm font-semibold text-white">TA</div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-4 lg:p-8 flex flex-col relative z-10 w-full max-w-[1600px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full">
          
          {/* Left Column: Input Form */}
          <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-6">
            {/* Job Description Input */}
            <div className="flex-1 flex flex-col p-6 rounded-3xl bg-slate-900/50 border border-slate-700/50 backdrop-blur-xl shadow-2xl min-h-[250px]">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3 block">Primary Job Description</label>
              <textarea
                className="flex-1 w-full bg-slate-950/50 border border-slate-700/50 rounded-xl p-4 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/50 resize-none transition-all placeholder:text-slate-400"
                placeholder="Paste the focus requirements here..."
                value={jd}
                onChange={(e) => setJd(e.target.value)}
              />
            </div>

            {/* File/Folder Selection */}
            <div className="p-6 rounded-3xl bg-slate-900/50 border border-slate-700/50 backdrop-blur-xl shadow-2xl">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-4 block">Resume Data Source</label>
              <div className="grid grid-cols-2 gap-3 mb-4">
              <input 
                type="file" 
                multiple 
                accept=".pdf,.doc,.docx,.txt" 
                ref={fileInputRef} 
                className="hidden" 
                onChange={(e) => handleFilesChosen(e, false)} 
              />
              <input 
                type="file" 
                webkitdirectory="true" 
                ref={folderInputRef} 
                className="hidden" 
                onChange={(e) => handleFilesChosen(e, true)} 
              />
              
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-800/80 rounded-xl text-sm font-medium hover:bg-slate-700/80 border border-slate-600/50 transition-colors text-slate-200"
              >
                <FileText className="w-4 h-4 text-slate-400" /> Files
              </button>
              
              <button 
                onClick={() => folderInputRef.current?.click()}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-sky-600/90 rounded-xl text-sm font-medium hover:bg-sky-500 transition-all border border-sky-400/30 text-white shadow-lg shadow-sky-900/20"
              >
                <FolderOpen className="w-4 h-4" /> Folder
              </button>
            </div>

            {files.length === 0 ? (
              <div className="border-2 border-dashed border-slate-600/50 rounded-xl p-8 flex flex-col items-center justify-center gap-2 bg-slate-950/50">
                <div className="text-sky-400"><Upload className="w-8 h-8" /></div>
                <span className="text-xs text-slate-400">Select files or folder above</span>
              </div>
            ) : (
              <div className="bg-slate-950/50 border border-slate-700/50 rounded-xl p-4 max-h-40 overflow-y-auto custom-scrollbar">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">Selected ({files.length})</div>
                <div className="space-y-2">
                  <AnimatePresence>
                    {files.map(file => (
                      <motion.div 
                        initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                        key={file.name} 
                        className="flex items-center justify-between bg-slate-800/50 border border-slate-700/50 rounded-lg py-2 px-3 group transition"
                      >
                        <span className="text-sm text-slate-200 truncate pr-4 font-medium">{file.name}</span>
                        <button onClick={() => removeFile(file.name)} className="text-slate-500 hover:text-red-400 transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            )}

            {error && (
              <div className="mt-4 p-4 bg-red-950/30 border border-red-900/50 rounded-xl flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                <p className="text-sm text-red-300">{error}</p>
              </div>
            )}

            <button
              onClick={handleProcess}
              disabled={isProcessing || files.length === 0 || !jd.trim()}
              className="w-full py-4 bg-white disabled:bg-slate-800/50 disabled:text-slate-500 text-slate-900 rounded-2xl font-bold text-base hover:bg-slate-100 shadow-xl shadow-white/10 active:scale-[0.98] transition-all flex items-center justify-center gap-2 border border-transparent disabled:border-slate-700"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-sky-600" /> Analyzing...
                </>
              ) : (
                <>
                  Run AI Match Analysis
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Panel: Results */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col h-full min-h-[600px]">
          <div className="flex-1 flex flex-col p-6 sm:p-8 rounded-[32px] bg-slate-900/50 border border-slate-700/50 backdrop-blur-2xl shadow-inner overflow-hidden">
            <div className="flex items-center justify-between mb-8 shrink-0">
              <div>
                <h2 className="text-2xl font-bold text-white">Semantic Ranking</h2>
                <p className="text-slate-300 text-sm mt-1">Matching profiles based on technical depth and experience.</p>
              </div>
              {results.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 bg-slate-800/80 border border-slate-600/50 rounded-full text-xs font-mono text-slate-300 font-medium">
                    TOTAL: {results.length}
                  </span>
                  <span className="px-3 py-1 bg-emerald-500/15 border border-emerald-500/30 rounded-full text-xs font-mono text-emerald-300 font-bold">
                    {results.filter(r => r.score >= 80).length} POSITIVE
                  </span>
                  <span className="px-3 py-1 bg-orange-500/15 border border-orange-500/30 rounded-full text-xs font-mono text-orange-300 font-bold">
                    {results.filter(r => r.score >= 60 && r.score < 80).length} ORANGE
                  </span>
                  <span className="px-3 py-1 bg-red-500/15 border border-red-500/30 rounded-full text-xs font-mono text-red-300 font-bold">
                    {results.filter(r => r.score < 60).length} RED
                  </span>
                </div>
              )}
            </div>
            
            {!isProcessing && results.length === 0 && (
              <div className="flex flex-col items-center justify-center h-[400px] text-center opacity-70">
                <FileText className="w-16 h-16 text-slate-600 mb-4" />
                <p className="text-slate-300 font-medium text-lg">Match results will appear here</p>
                <p className="text-slate-400 text-sm mt-1">Select resumes and click 'Run AI Match Analysis'</p>
              </div>
            )}

            {isProcessing && (
              <div className="flex flex-col items-center justify-center h-[400px] text-center">
                 <Loader2 className="w-12 h-12 text-sky-500 animate-spin mb-6" />
                 <p className="text-slate-200 font-medium text-lg">AI is evaluating semantic fit</p>
                 <p className="text-slate-400 text-sm mt-2">Processing {files.length} documents. This may take a moment...</p>
                 <div className="w-48 h-1 bg-slate-800 rounded-full mt-6 overflow-hidden relative">
                    <motion.div 
                      className="absolute top-0 left-0 h-full bg-sky-500"
                      initial={{ width: "0%" }}
                      animate={{ width: "100%" }}
                      transition={{ duration: 2, repeat: Infinity }}
                    />
                 </div>
              </div>
            )}

            <div className="flex-1 flex flex-col gap-4 overflow-y-auto custom-scrollbar pr-2 pb-4">
              <AnimatePresence>
                {!isProcessing && results.length > 0 && results.map((result, i) => {
                  const isPositive = result.score >= 80;
                  const isModerate = result.score >= 60 && result.score < 80;
                  const isNegative = result.score < 60;

                  return (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                      key={result.fileName}
                      className={`p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all shadow-lg ${
                        isPositive 
                          ? 'bg-emerald-950/20 border-emerald-500/40 hover:bg-emerald-950/35 hover:border-emerald-400' 
                          : isModerate 
                            ? 'bg-orange-950/25 border-orange-500/45 hover:bg-orange-950/40 hover:border-orange-400' 
                            : 'bg-red-950/25 border-red-500/45 hover:bg-red-950/40 hover:border-red-400'
                      }`}
                    >
                      <div className="flex items-center gap-5">
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-black shrink-0 shadow-inner ${
                          isPositive 
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' 
                            : isModerate 
                              ? 'bg-orange-500/20 text-orange-300 border border-orange-500/40' 
                              : 'bg-red-500/20 text-red-300 border border-red-500/40'
                        }`}>
                          {result.score}
                        </div>
                        <div>
                          <h3 className="font-bold text-white break-all text-base">{result.fileName}</h3>
                          <p className="text-sm text-slate-200 mt-1 italic leading-relaxed">"{result.reasoning}"</p>
                        </div>
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-2 shrink-0 sm:ml-4">
                        {isPositive && (
                          <span className="px-3 py-1.5 bg-emerald-500/20 text-emerald-300 text-xs rounded-xl uppercase border border-emerald-500/40 font-extrabold tracking-wider whitespace-nowrap shadow-sm">
                            Positive Match
                          </span>
                        )}
                        {isModerate && (
                          <span className="px-3 py-1.5 bg-orange-500/20 text-orange-300 text-xs rounded-xl uppercase border border-orange-500/40 font-extrabold tracking-wider whitespace-nowrap shadow-sm">
                            Moderate (Orange)
                          </span>
                        )}
                        {isNegative && (
                          <span className="px-3 py-1.5 bg-red-500/20 text-red-300 text-xs rounded-xl uppercase border border-red-500/40 font-extrabold tracking-wider whitespace-nowrap shadow-sm">
                            Negative (Red)
                          </span>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>
        </div>
        </div>
      </main>

      {/* Bottom Footer Status */}
      <footer className="px-6 lg:px-8 py-3 bg-slate-900/80 backdrop-blur-xl border-t border-slate-800/50 flex flex-col sm:flex-row items-center justify-between shrink-0 gap-2">
        <div className="flex items-center gap-4 text-[10px] uppercase tracking-widest text-slate-400 font-medium">
          <span>V 1.0.4-BETA</span>
          <span className="w-1 h-1 bg-slate-600 rounded-full hidden sm:block"></span>
          <span className="hidden sm:block">Secure Sandboxed Analysis</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]"></div>
          <span className="text-[10px] uppercase tracking-widest text-slate-300 font-bold">{isProcessing ? 'Analyzing Data...' : 'System Ready'}</span>
        </div>
      </footer>
      
      {/* Global CSS overrides for custom simple scrollbar */}
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: #334155;
          border-radius: 20px;
        }
      `}} />
    </div>
  );
}
