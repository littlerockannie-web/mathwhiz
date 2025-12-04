
import React, { useState, useRef } from 'react';
import { Camera, Image as ImageIcon, Send, X, Calculator, CheckSquare, Search } from 'lucide-react';
import { AppMode } from '../types';

interface InputSectionProps {
  onSolve: (text: string, image: string | undefined, mode: AppMode) => void;
  isLoading: boolean;
  activeMode: AppMode;
  onModeChange: (mode: AppMode) => void;
}

export const InputSection: React.FC<InputSectionProps> = ({ onSolve, isLoading, activeMode, onModeChange }) => {
  const [text, setText] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        const base64 = result.split(',')[1];
        setImage(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !image) return;
    onSolve(text, image || undefined, activeMode);
  };

  const isCorrectionMode = activeMode === 'CORRECTION';

  return (
    <div className="w-full max-w-3xl mx-auto">
      {/* Mode Tabs */}
      <div className="flex space-x-2 mb-2 px-2">
        <button
          onClick={() => onModeChange('SOLVER')}
          className={`flex items-center px-6 py-2.5 rounded-t-xl font-bold text-sm transition-all ${
            !isCorrectionMode 
              ? 'bg-white text-blue-600 shadow-lg translate-y-1 z-10' 
              : 'bg-slate-200 text-slate-500 hover:bg-slate-300'
          }`}
        >
          <Search size={16} className="mr-2" />
          搜题讲解
        </button>
        <button
          onClick={() => onModeChange('CORRECTION')}
          className={`flex items-center px-6 py-2.5 rounded-t-xl font-bold text-sm transition-all ${
            isCorrectionMode 
              ? 'bg-white text-emerald-600 shadow-lg translate-y-1 z-10' 
              : 'bg-slate-200 text-slate-500 hover:bg-slate-300'
          }`}
        >
          <CheckSquare size={16} className="mr-2" />
          拍照批改
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-xl p-6 transition-all duration-300 border border-slate-100 relative overflow-hidden z-20">
        {/* Decorative gradient blur */}
        <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${isCorrectionMode ? 'from-emerald-500 via-green-500 to-teal-500' : 'from-blue-500 via-indigo-500 to-purple-500'}`}></div>
        
        <form onSubmit={handleSubmit} className="space-y-4 relative z-10">
          <div className="relative">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={isCorrectionMode ? "添加备注 (可选，例如：请重点看第三题)..." : "请输入您的数学问题 (例如: '求解方程 2x + 5 = 15' 或 '绘制 y = x^2 的图像')..."}
              className={`w-full h-32 p-4 pr-12 text-slate-700 bg-slate-50 rounded-xl border focus:ring-2 transition-all resize-none outline-none font-medium text-lg placeholder:text-slate-400
                ${isCorrectionMode ? 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-100' : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100'}
              `}
              disabled={isLoading}
            />
            
            <div className="absolute bottom-3 right-3 flex space-x-2">
              {/* Gallery Upload */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`p-2 rounded-full transition-colors ${isCorrectionMode ? 'text-slate-400 hover:text-emerald-500 hover:bg-emerald-50' : 'text-slate-400 hover:text-blue-500 hover:bg-blue-50'}`}
                title="上传图片"
                disabled={isLoading}
              >
                <ImageIcon size={20} />
              </button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImageUpload}
                accept="image/*"
                className="hidden"
              />

              {/* Direct Camera Capture */}
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className={`p-2 rounded-full transition-colors ${isCorrectionMode ? 'text-slate-400 hover:text-emerald-500 hover:bg-emerald-50' : 'text-slate-400 hover:text-blue-500 hover:bg-blue-50'}`}
                title="拍照"
                disabled={isLoading}
              >
                <Camera size={20} />
              </button>
              <input
                type="file"
                ref={cameraInputRef}
                onChange={handleImageUpload}
                accept="image/*"
                capture="environment" 
                className="hidden"
              />
            </div>
          </div>

          {image && (
            <div className="relative inline-block animate-fadeIn">
              <div className={`w-24 h-24 rounded-lg overflow-hidden border-2 shadow-sm ${isCorrectionMode ? 'border-emerald-100' : 'border-blue-100'}`}>
                <img 
                  src={`data:image/jpeg;base64,${image}`} 
                  alt="Uploaded problem" 
                  className="w-full h-full object-cover"
                />
              </div>
              <button
                type="button"
                onClick={() => setImage(null)}
                className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full shadow-md hover:bg-red-600 transition-transform hover:scale-110"
              >
                <X size={12} />
              </button>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isLoading || (!text && !image)}
              className={`flex items-center space-x-2 px-8 py-3 rounded-xl font-bold text-white transition-all transform hover:-translate-y-0.5 active:translate-y-0 shadow-lg
                ${isLoading || (!text && !image)
                  ? 'bg-slate-300 cursor-not-allowed shadow-none'
                  : isCorrectionMode 
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:shadow-emerald-500/30' 
                      : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-blue-500/30'
                }`}
            >
              {isLoading ? (
                <span className="flex items-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  {isCorrectionMode ? "正在批改..." : "正在解析..."}
                </span>
              ) : (
                <>
                  <span>{isCorrectionMode ? "开始批改" : "开始解答"}</span>
                  {isCorrectionMode ? <CheckSquare size={18} /> : <Send size={18} />}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
