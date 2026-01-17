
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { 
  PlusIcon, 
  SparklesIcon, 
  ArrowPathIcon, 
  DocumentDuplicateIcon, 
  ArrowDownTrayIcon,
  TrashIcon,
  PhotoIcon,
  XMarkIcon,
  ArrowsRightLeftIcon,
  CheckBadgeIcon
} from '@heroicons/react/24/outline';
import { ImageData, EditHistoryItem } from './types';
import { fileToBase64, getImageDimensions, downloadImage } from './utils/imageUtils';
import { editImageWithGemini } from './services/geminiService';

const App: React.FC = () => {
  const [selectedImage, setSelectedImage] = useState<ImageData | null>(null);
  const [prompt, setPrompt] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [history, setHistory] = useState<EditHistoryItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'side' | 'overlay'>('side');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load history from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('edit_history');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
  }, []);

  // Save history to localStorage
  useEffect(() => {
    localStorage.setItem('edit_history', JSON.stringify(history));
  }, [history]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = async (file: File) => {
    try {
      setError(null);
      const base64 = await fileToBase64(file);
      const { width, height } = await getImageDimensions(base64, file.type);
      setSelectedImage({
        base64,
        mimeType: file.type,
        width,
        height,
        name: file.name
      });
      setResultImage(null);
    } catch (err) {
      setError("Không thể xử lý ảnh này. Vui lòng thử lại.");
    }
  };

  const handlePaste = useCallback(async (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf("image") !== -1) {
        const blob = items[i].getAsFile();
        if (blob) {
          processFile(blob);
        }
      }
    }
  }, []);

  const handleRunEdit = async () => {
    if (!selectedImage || !prompt.trim()) return;

    setIsProcessing(true);
    setError(null);
    try {
      const result = await editImageWithGemini(
        selectedImage.base64,
        selectedImage.mimeType,
        prompt
      );

      if (result) {
        setResultImage(result);
        const newItem: EditHistoryItem = {
          id: Date.now().toString(),
          original: { ...selectedImage },
          edited: result,
          prompt,
          timestamp: Date.now()
        };
        setHistory(prev => [newItem, ...prev].slice(0, 20));
      } else {
        setError("AI không thể tạo kết quả. Hãy thử prompt khác.");
      }
    } catch (err: any) {
      setError(err.message || "Đã xảy ra lỗi khi gửi yêu cầu đến Gemini.");
    } finally {
      setIsProcessing(false);
    }
  };

  const clearSession = () => {
    setSelectedImage(null);
    setResultImage(null);
    setPrompt('');
    setError(null);
  };

  const removeFromHistory = (id: string) => {
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  return (
    <div 
      className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8 flex flex-col items-center custom-scrollbar"
      onPaste={handlePaste}
    >
      <header className="w-full max-w-7xl mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent flex items-center gap-3">
            <SparklesIcon className="w-8 h-8 text-blue-400" />
            Pixel-Perfect Editor
          </h1>
          <p className="text-slate-400 mt-1 flex items-center gap-2">
            <CheckBadgeIcon className="w-4 h-4 text-emerald-400" />
            Bảo toàn 100% Font, Style và Chất lượng gốc
          </p>
        </div>
        
        <div className="flex gap-2">
          {selectedImage && (
            <button 
              onClick={() => setViewMode(viewMode === 'side' ? 'overlay' : 'side')}
              className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 transition-colors rounded-lg text-sm font-medium border border-slate-700"
            >
              <ArrowsRightLeftIcon className="w-4 h-4" />
              {viewMode === 'side' ? 'Chế độ Đè' : 'Chế độ Cạnh nhau'}
            </button>
          )}
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 transition-colors rounded-lg text-sm font-medium shadow-lg"
          >
            <PhotoIcon className="w-4 h-4" />
            Import Ảnh
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept="image/*" 
            onChange={handleFileChange} 
          />
        </div>
      </header>

      <main className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Editor */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          
          <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden min-h-[500px] flex flex-col shadow-2xl relative">
            {selectedImage ? (
              <div className="flex-1 relative flex flex-col bg-slate-950">
                <div className="absolute top-4 right-4 z-20 flex gap-2">
                  <button 
                    onClick={clearSession}
                    className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-full transition-colors backdrop-blur-md border border-red-500/20"
                    title="Xóa phiên"
                  >
                    <XMarkIcon className="w-5 h-5" />
                  </button>
                </div>

                <div className={`flex-1 flex ${viewMode === 'side' ? 'flex-col md:flex-row' : 'relative'} overflow-hidden`}>
                  {/* Original */}
                  <div className={`${viewMode === 'side' ? 'flex-1 border-r border-slate-800' : 'absolute inset-0 z-0'} flex flex-col p-4`}>
                    <span className="absolute top-6 left-6 z-10 text-[10px] font-bold uppercase tracking-widest bg-slate-900/80 text-slate-400 px-2 py-1 rounded border border-slate-700 backdrop-blur-sm pointer-events-none">Gốc</span>
                    <div className="flex-1 flex items-center justify-center overflow-hidden rounded-xl">
                      <img 
                        src={`data:${selectedImage.mimeType};base64,${selectedImage.base64}`} 
                        alt="Original" 
                        className="max-w-full max-h-[600px] object-contain shadow-2xl transition-opacity duration-300"
                        style={{ opacity: viewMode === 'overlay' && resultImage && !isProcessing ? 0 : 1 }}
                      />
                    </div>
                  </div>

                  {/* Result */}
                  <div className={`${viewMode === 'side' ? 'flex-1' : 'absolute inset-0 z-10 pointer-events-none'} flex flex-col p-4 bg-slate-900/10`}>
                    {(resultImage || isProcessing) && (
                      <span className="absolute top-6 left-6 z-20 text-[10px] font-bold uppercase tracking-widest bg-blue-600 text-white px-2 py-1 rounded shadow-lg pointer-events-none">Kết quả 1:1</span>
                    )}
                    <div className="flex-1 flex items-center justify-center overflow-hidden rounded-xl pointer-events-auto">
                      {isProcessing ? (
                        <div className="flex flex-col items-center gap-4 animate-pulse-slow bg-slate-900/50 p-8 rounded-3xl backdrop-blur-xl border border-slate-800">
                          <div className="w-12 h-12 rounded-full border-2 border-t-blue-400 border-r-transparent border-b-indigo-400 border-l-transparent animate-spin"></div>
                          <p className="text-blue-400 text-sm font-semibold tracking-wide">Đang phân tích Font & Texture...</p>
                        </div>
                      ) : resultImage ? (
                        <img 
                          src={resultImage} 
                          alt="Result" 
                          className="max-w-full max-h-[600px] object-contain shadow-2xl"
                        />
                      ) : null}
                    </div>
                  </div>
                </div>

                {resultImage && !isProcessing && (
                  <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30">
                     <button 
                      onClick={() => downloadImage(resultImage, `perfect_edit_${selectedImage.name}`)}
                      className="flex items-center gap-2 px-6 py-3 bg-white text-slate-950 hover:bg-blue-50 rounded-full text-sm font-bold transition-all shadow-2xl hover:scale-105 active:scale-95 group"
                    >
                      <ArrowDownTrayIcon className="w-5 h-5 group-hover:animate-bounce" />
                      Tải về Ảnh Chất lượng Cao
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div 
                className="flex-1 flex flex-col items-center justify-center p-12 m-8 border-2 border-dashed border-slate-800 rounded-3xl hover:border-blue-500/50 hover:bg-slate-800/20 transition-all cursor-pointer group"
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="w-20 h-20 bg-slate-800/50 border border-slate-700 rounded-[2rem] flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-2xl group-hover:shadow-blue-500/10">
                  <PlusIcon className="w-10 h-10 text-slate-500 group-hover:text-blue-400" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Bắt đầu Chỉnh sửa</h3>
                <p className="text-slate-500 text-center max-w-sm text-sm">
                  Dán ảnh (Ctrl+V) hoặc kéo thả vào đây. AI sẽ tự động khớp <b>Font</b>, <b>Size</b> và <b>Style</b> của nội dung cũ.
                </p>
              </div>
            )}

            {/* Prompt Input Area */}
            <div className="p-8 bg-slate-900/80 backdrop-blur-md border-t border-slate-800">
              <div className="flex flex-col gap-5">
                <div className="relative group">
                  <textarea 
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Yêu cầu thay đổi: 'Sửa số 12.345 thành 99.000', 'Đổi tên thành Nguyễn Văn A'..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-5 pr-12 text-slate-200 placeholder:text-slate-600 focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none h-28 text-lg font-light leading-relaxed shadow-inner"
                    disabled={!selectedImage || isProcessing}
                  />
                  <div className="absolute right-4 top-4">
                    <SparklesIcon className={`w-6 h-6 ${prompt ? 'text-blue-400' : 'text-slate-700'}`} />
                  </div>
                </div>
                
                <div className="flex flex-col sm:flex-row justify-between items-center gap-6">
                  <div className="flex items-center gap-3 text-xs text-slate-500 uppercase tracking-widest font-bold">
                    <span className="flex gap-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                      <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
                    </span>
                    AI-Powered Style Replication Active
                  </div>
                  <button 
                    onClick={handleRunEdit}
                    disabled={!selectedImage || !prompt.trim() || isProcessing}
                    className={`
                      min-w-[200px] flex items-center justify-center gap-3 px-10 py-4 rounded-2xl font-black transition-all shadow-2xl uppercase tracking-tighter
                      ${!selectedImage || !prompt.trim() || isProcessing 
                        ? 'bg-slate-800 text-slate-600 cursor-not-allowed border border-slate-700' 
                        : 'bg-gradient-to-br from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500 hover:scale-[1.02] active:scale-95 text-white ring-1 ring-white/20'
                      }
                    `}
                  >
                    {isProcessing ? (
                      <>
                        <ArrowPathIcon className="w-5 h-5 animate-spin" />
                        Đang Xử Lý...
                      </>
                    ) : (
                      <>
                        <SparklesIcon className="w-5 h-5" />
                        Tạo Thay Đổi
                      </>
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div className="mt-6 p-4 bg-red-500/5 border border-red-500/20 rounded-2xl text-red-400 text-sm flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
                  <div className="p-1 bg-red-500/20 rounded-full">
                    <XMarkIcon className="w-4 h-4" />
                  </div>
                  {error}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: History */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden flex flex-col h-full shadow-xl">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900/50 backdrop-blur-md">
              <h2 className="font-bold text-lg flex items-center gap-2">
                <DocumentDuplicateIcon className="w-5 h-5 text-blue-400" />
                Dự án gần đây
              </h2>
              <span className="text-[10px] font-black px-2 py-0.5 bg-slate-800 rounded border border-slate-700 text-slate-500 uppercase tracking-widest">
                {history.length} / 20
              </span>
            </div>
            
            <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4 max-h-[calc(100vh-300px)] custom-scrollbar bg-slate-900/20">
              {history.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-slate-700 italic text-center px-4">
                   <DocumentDuplicateIcon className="w-16 h-16 mb-4 opacity-5" />
                   <p className="text-sm">Chưa có chỉnh sửa nào được lưu lại.</p>
                </div>
              ) : (
                history.map((item) => (
                  <div key={item.id} className="bg-slate-950 border border-slate-800/50 rounded-2xl p-4 group hover:border-blue-500/30 transition-all relative overflow-hidden">
                    <button 
                      onClick={() => removeFromHistory(item.id)}
                      className="absolute top-4 right-4 p-1.5 bg-slate-900/80 rounded-lg text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all border border-slate-800 backdrop-blur-sm z-10"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>

                    <div className="flex flex-col gap-3">
                      <div className="aspect-video w-full rounded-xl overflow-hidden bg-black border border-slate-800">
                        <img src={item.edited} alt="Preview" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-slate-400 line-clamp-2 italic mb-3 leading-relaxed">"{item.prompt}"</p>
                        <div className="flex gap-2">
                           <button 
                            onClick={() => {
                              setSelectedImage(item.original);
                              setResultImage(item.edited);
                              setPrompt(item.prompt);
                            }}
                            className="flex-1 text-[10px] font-black text-blue-400 hover:text-blue-300 uppercase tracking-widest bg-blue-400/5 py-2 rounded-lg border border-blue-400/10 transition-colors"
                          >
                            Khôi phục
                          </button>
                          <button 
                            onClick={() => downloadImage(item.edited, `edit_saved_${item.id}.png`)}
                            className="flex-1 text-[10px] font-black text-emerald-400 hover:text-emerald-300 uppercase tracking-widest bg-emerald-400/5 py-2 rounded-lg border border-emerald-400/10 transition-colors"
                          >
                            Lưu về
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-gradient-to-br from-indigo-900/20 to-blue-900/20 border border-blue-500/10 rounded-3xl p-6">
            <h4 className="text-sm font-bold text-blue-300 mb-2 flex items-center gap-2">
              <CheckBadgeIcon className="w-4 h-4" />
              Mẹo chỉnh sửa
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Mô tả càng chi tiết vị trí và nội dung cần thay đổi sẽ giúp AI khớp <b>đúng font chữ</b> hơn. Ví dụ: "Sửa dòng số dư màu đen ở giữa màn hình thành..."
            </p>
          </div>
        </div>
      </main>

      <footer className="w-full max-w-7xl mt-16 py-8 border-t border-slate-900/50 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-6">
          <p className="text-slate-600 text-xs font-bold uppercase tracking-widest flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
            Ultra-High Fidelity
          </p>
          <p className="text-slate-600 text-xs font-bold uppercase tracking-widest">Pixel Dimensions 1:1</p>
        </div>
        <p className="text-slate-700 text-[10px] uppercase font-black tracking-[0.2em]">© 2024 Pixel-Perfect AI Engine</p>
      </footer>
    </div>
  );
};

export default App;
