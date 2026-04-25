/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Image as ImageIcon, 
  Upload, 
  Trash2, 
  Download, 
  CheckCircle2, 
  AlertCircle, 
  Loader2,
  ChevronRight,
  ShieldCheck,
  Zap,
  RotateCcw
} from "lucide-react";
import { cn } from "@/src/lib/utils";

interface ProcessingState {
  isUploading: boolean;
  isRemoving: boolean;
  error: string | null;
}

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [processing, setProcessing] = useState<ProcessingState>({
    isUploading: false,
    isRemoving: false,
    error: null,
  });
  const [removalsLeft, setRemovalsLeft] = useState(5); // Mocked for UI, actual logic in backend

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((selectedFile: File) => {
    if (!selectedFile.type.startsWith("image/")) {
      setProcessing(prev => ({ ...prev, error: "Please select an image file (PNG, JPG, WebP)." }));
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setProcessing(prev => ({ ...prev, error: "File size must be less than 10MB." }));
      return;
    }

    setFile(selectedFile);
    setPreview(URL.createObjectURL(selectedFile));
    setResult(null);
    setProcessing({ isUploading: false, isRemoving: false, error: null });
  }, []);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) handleFile(droppedFile);
  };

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) handleFile(selectedFile);
  };

  const removeBackground = async () => {
    if (!file) return;

    setProcessing({ isUploading: true, isRemoving: false, error: null });

    const formData = new FormData();
    formData.append("image", file);

    try {
      const response = await fetch("/api/remove-bg", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 429) {
          setRemovalsLeft(0);
        }
        throw new Error(data.error || "Failed to remove background");
      }

      setProcessing({ isUploading: false, isRemoving: true, error: null });
      
      // We set the result from the actual API response
      setResult(data.result);
      setProcessing({ isUploading: false, isRemoving: false, error: null });
      setRemovalsLeft(prev => Math.max(0, prev - 1));

    } catch (err: any) {
      setProcessing({ 
        isUploading: false, 
        isRemoving: false, 
        error: err.message || "Something went wrong" 
      });
    }
  };

  const reset = () => {
    setFile(null);
    setPreview(null);
    setResult(null);
    setProcessing({ isUploading: false, isRemoving: false, error: null });
  };

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden selection:bg-indigo-500/30">
      {/* Background elements */}
      <div className="mesh-gradient-1" />
      <div className="mesh-gradient-2" />
      <div className="mesh-gradient-3" />

      {/* Navigation */}
      <nav className="relative z-10 flex items-center justify-between px-6 md:px-12 py-8 bg-black/20 backdrop-blur-sm border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-fuchsia-500 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <ImageIcon className="w-6 h-6 text-white" />
          </div>
          <span className="text-2xl font-bold tracking-tight">BgEraser</span>
        </div>
        
        <div className="flex items-center gap-4 md:gap-8">
          <div className="hidden sm:flex backdrop-blur-md bg-white/5 border border-white/10 px-4 py-2 rounded-full text-xs font-medium text-slate-300 items-center">
            <span className={cn("inline-block w-2 h-2 rounded-full mr-2", removalsLeft > 0 ? "bg-green-500 animate-pulse" : "bg-red-500")} />
            {removalsLeft} of 5 Daily Removals Left
          </div>
          <button className="bg-white text-slate-950 px-6 py-2 rounded-full text-sm font-bold shadow-xl shadow-white/10 hover:bg-slate-100 transition-colors">
            Go Pro
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="relative z-10 flex-1 px-6 md:px-12 flex flex-col lg:flex-row items-center gap-12 py-12 md:py-20 lg:py-0">
        {/* Left Side: Copy */}
        <div className="w-full lg:w-1/2 space-y-8 text-center lg:text-left">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-5xl md:text-7xl font-extrabold leading-[1.1] tracking-tighter mb-6">
              Magic BG Removal <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 to-fuchsia-300">
                In One Click.
              </span>
            </h1>
            <p className="text-lg md:text-xl text-slate-400 max-w-xl mx-auto lg:mx-0 leading-relaxed">
              Professional-grade background removal for free. No login, no tracking, no credit card. Pure AI power delivered instantly to your browser.
            </p>
          </motion.div>

          <motion.div 
            className="flex flex-wrap justify-center lg:justify-start gap-6 pt-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            {[
              { icon: Trash2, label: "Instant Deletion" },
              { icon: Zap, label: "High Resolution" },
              { icon: ShieldCheck, label: "Privacy First" }
            ].map((item, idx) => (
              <div key={idx} className="flex items-center gap-2 text-sm text-slate-400">
                <item.icon className="w-4 h-4 text-indigo-400" />
                {item.label}
              </div>
            ))}
          </motion.div>
        </div>

        {/* Right Side: Upload Card */}
        <div className="w-full lg:w-1/2 max-w-2xl perspective-1000">
          <AnimatePresence mode="wait">
            {!preview ? (
              <motion.div
                key="upload"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.05 }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={onDrop}
                className="w-full h-[400px] md:h-[500px] frosted-glass rounded-[40px] p-8 flex flex-col items-center justify-center shadow-2xl relative group cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
              >
                {/* Background visualization grid */}
                <div className="absolute inset-0 p-8 opacity-10 pointer-events-none grid grid-cols-2 gap-4">
                  <div className="border-2 border-dashed border-white/20 rounded-3xl" />
                  <div className="border-2 border-dashed border-white/20 rounded-3xl bg-white/5" />
                </div>

                <div className="w-20 h-20 md:w-24 md:h-24 bg-indigo-500/20 border border-indigo-400/30 rounded-full flex items-center justify-center mb-8 group-hover:scale-110 transition-transform duration-300">
                  <Upload className="w-10 h-10 text-indigo-400" />
                </div>

                <h3 className="text-2xl md:text-3xl font-bold mb-3 tracking-tight">Drop an Image</h3>
                <p className="text-slate-400 text-center mb-8 max-w-[250px]">or click to browse from your device</p>

                <button className="bg-indigo-600 hover:bg-indigo-500 text-white px-10 py-4 rounded-2xl font-bold text-lg shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-3">
                  Choose Image
                </button>

                <p className="mt-8 text-[10px] text-slate-500 uppercase tracking-widest font-medium">
                  PNG, JPG, WebP up to 10MB
                </p>

                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={onFileSelect} 
                  className="hidden" 
                  accept="image/*"
                />
              </motion.div>
            ) : (
              <motion.div
                key="preview"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full min-h-[400px] md:min-h-[500px] frosted-glass rounded-[40px] p-6 md:p-8 flex flex-col"
              >
                {/* Preview Header */}
                <div className="flex items-center justify-between mb-6">
                  <button 
                    onClick={reset}
                    className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                    New Image
                  </button>
                  {result && (
                    <div className="flex items-center gap-2 text-xs font-medium text-green-400 bg-green-500/10 px-3 py-1 rounded-full border border-green-500/20">
                      <CheckCircle2 className="w-3 h-3" />
                      Ready to download
                    </div>
                  )}
                </div>

                {/* Main Preview Area */}
                <div className="flex-1 relative rounded-2xl overflow-hidden bg-slate-900/50 border border-white/5 group min-h-[250px]">
                  {!result ? (
                    <img 
                      src={preview} 
                      alt="Preview" 
                      className={cn(
                        "w-full h-full object-contain transition-all duration-700",
                        processing.isRemoving && "blur-xl scale-110 grayscale"
                      )}
                    />
                  ) : (
                    <div className="w-full h-full relative grid grid-cols-1 md:grid-cols-2 bg-[url('https://www.transparenttextures.com/patterns/checkerboard.png')]">
                       {/* Result View */}
                       <div className="relative group/res overflow-hidden h-full">
                         <div className="absolute top-4 left-4 z-10 bg-black/50 backdrop-blur-md px-2 py-1 rounded text-[10px] uppercase tracking-wider font-bold">Result</div>
                         <img src={result} alt="Result" className="w-full h-full object-contain" />
                       </div>
                       <div className="hidden md:block relative border-l border-white/10 h-full">
                         <div className="absolute top-4 left-4 z-10 bg-black/50 backdrop-blur-md px-2 py-1 rounded text-[10px] uppercase tracking-wider font-bold">Original</div>
                         <img src={preview} alt="Original" className="w-full h-full object-contain opacity-50" />
                       </div>
                    </div>
                  )}

                  {/* Processing Overlay */}
                  <AnimatePresence>
                    {(processing.isUploading || processing.isRemoving) && (
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-indigo-950/40 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center"
                      >
                        <Loader2 className="w-12 h-12 text-indigo-400 animate-spin mb-4" />
                        <h4 className="text-xl font-bold mb-2">
                          {processing.isUploading ? "Uploading Image..." : "Removing Background..."}
                        </h4>
                        <p className="text-slate-300 text-sm max-w-[200px]">
                          This usually takes 2-5 seconds depending on complexity.
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Error message */}
                {processing.error && (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    className="mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-400 text-sm"
                  >
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    {processing.error}
                  </motion.div>
                )}

                {/* Actions */}
                <div className="mt-6 flex flex-col sm:flex-row gap-4">
                  {!result ? (
                    <button
                      onClick={removeBackground}
                      disabled={processing.isUploading || processing.isRemoving}
                      className="flex-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-8 py-4 rounded-xl font-bold shadow-lg shadow-indigo-600/20 transition-all flex items-center justify-center gap-3"
                    >
                      Remove Background
                    </button>
                  ) : (
                    <>
                      <a
                        href={result}
                        download="bg-removed.png"
                        className="flex-1 bg-white text-slate-950 hover:bg-slate-100 px-8 py-4 rounded-xl font-bold shadow-lg shadow-white/10 transition-all flex items-center justify-center gap-3"
                      >
                        <Download className="w-5 h-5" />
                        Download HD Result
                      </a>
                      <button
                        onClick={reset}
                        className="sm:w-auto bg-white/5 hover:bg-white/10 text-white px-8 py-4 rounded-xl font-bold backdrop-blur-md border border-white/10 transition-all flex items-center justify-center gap-3"
                      >
                        Try Another
                      </button>
                    </>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 px-6 md:px-12 py-8 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-slate-500 mt-auto">
        <div className="flex flex-wrap justify-center gap-6 md:gap-12">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-500/70" />
            No server storage. Ever.
          </div>
          <div className="flex items-center gap-2 text-indigo-400/70">
            Cloudinary Powered
          </div>
          <div className="flex items-center gap-2 text-fuchsia-400/70">
            Remove.bg Engine
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/5 border border-indigo-500/10">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" /> 
            System Status: Operational
          </span>
        </div>
      </footer>
    </div>
  );
}
