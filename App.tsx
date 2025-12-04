import React, { useState } from 'react';
import { InputSection } from './components/InputSection';
import { SolutionView } from './components/SolutionView';
import { CorrectionView } from './components/CorrectionView';
import { MathSolution, HomeworkCorrection, LoadingState, AppMode } from './types';
import { solveMathProblem, checkHomework } from './services/geminiService';
import { BrainCircuit, Bot } from 'lucide-react';
import { MathMascot } from './components/MathMascot';

export default function App() {
  const [activeMode, setActiveMode] = useState<AppMode>('SOLVER');
  const [loadingState, setLoadingState] = useState<LoadingState>(LoadingState.IDLE);
  
  const [solution, setSolution] = useState<MathSolution | null>(null);
  const [correction, setCorrection] = useState<HomeworkCorrection | null>(null);
  const [currentImage, setCurrentImage] = useState<string | undefined>(undefined);
  
  const [error, setError] = useState<string | null>(null);

  const getMascotStatus = () => {
    if (loadingState !== LoadingState.IDLE && loadingState !== LoadingState.COMPLETE && loadingState !== LoadingState.ERROR) return 'THINKING';
    if (solution || correction) return 'HAPPY';
    return 'IDLE';
  };

  const handleSolveOrCorrect = async (text: string, image: string | undefined, mode: AppMode) => {
    setLoadingState(LoadingState.ANALYZING);
    setError(null);
    setSolution(null);
    setCorrection(null);
    setCurrentImage(image);

    try {
      if (mode === 'SOLVER') {
          // Solver Mode
          setTimeout(() => setLoadingState(LoadingState.SOLVING), 800);
          const result = await solveMathProblem(text, image);
          setLoadingState(LoadingState.DRAWING);
          setTimeout(() => {
            setSolution(result);
            setLoadingState(LoadingState.COMPLETE);
          }, 500);

      } else {
          // Correction Mode
          if (!image) {
              throw new Error("请上传作业图片进行批改");
          }
          setLoadingState(LoadingState.GRADING);
          const result = await checkHomework(image, text);
          setTimeout(() => {
            setCorrection(result);
            setLoadingState(LoadingState.COMPLETE);
          }, 500);
      }

    } catch (err: any) {
      console.error(err);
      setError(err.message || "抱歉，解析过程中出现了问题，请重试。");
      setLoadingState(LoadingState.ERROR);
    }
  };

  // Helper to switch from Correction detail to Solver with context
  const handleDeepDive = (questionText: string, studentAnswer?: string) => {
      setActiveMode('SOLVER');
      // Scroll to top
      window.scrollTo({ top: 0, behavior: 'smooth' });
      
      // Construct a prompt that includes the mistake context
      const prompt = studentAnswer 
        ? `针对这道错题进行讲解：\n题目：${questionText}\n我写的错误答案：${studentAnswer}\n\n请提供：\n1. 详细的步骤解析\n2. 分析我可能犯错的原因\n3. 正确的解题思路` 
        : `请详细讲解这道题：${questionText}`;

      // Trigger solve automatically, passing the current image context so AI can see the problem
      handleSolveOrCorrect(prompt, currentImage, 'SOLVER');
  };

  return (
    <div className={`min-h-screen pb-20 transition-colors duration-500 ${activeMode === 'CORRECTION' ? 'bg-slate-50' : 'bg-slate-50'}`}>
      {/* Navbar */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {/* Mascot as Logo */}
            <div className={`relative w-10 h-10 transition-transform hover:scale-110`}>
                 <MathMascot status="IDLE" />
            </div>
            
            <div className="flex flex-col">
                <span className={`text-xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r ${activeMode === 'CORRECTION' ? 'from-emerald-700 to-teal-600' : 'from-blue-700 to-indigo-600'}`}>
                MathWhiz AI
                </span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest -mt-0.5">
                    {activeMode === 'CORRECTION' ? '智能作业批改' : 'AI 私人理科家教'}
                </span>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
             <div className="hidden sm:flex items-center text-xs font-medium text-slate-500 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
                <BrainCircuit size={14} className="mr-1.5 text-slate-400" />
                Powered by Gemini 3.0
             </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 relative">
        
        {/* Header Section */}
        <div className="text-center mb-10 max-w-2xl mx-auto animate-fadeIn relative">
          <h1 className="text-4xl font-extrabold text-slate-900 mb-4 tracking-tight">
            <span className={`inline-block ${activeMode === 'CORRECTION' ? 'text-emerald-600' : 'text-blue-600'}`}>
               {activeMode === 'CORRECTION' ? '拍照批改作业' : '数学搜题讲解'}
            </span>
          </h1>
          <p className="text-lg text-slate-600 font-medium">
            {activeMode === 'CORRECTION' 
                ? '上传作业照片，AI 老师帮你检查对错、分析薄弱点' 
                : '不懂的题拍下来，AI 老师一步步语音教你做'}
          </p>
          
          {/* Floating Mascot for idle/loading states */}
          <div className="absolute -right-20 -top-10 hidden lg:block w-32 h-32 animate-bounce-short">
             <MathMascot status={getMascotStatus()} />
          </div>
        </div>

        {/* Input */}
        <div className="relative z-10">
            <InputSection 
                onSolve={handleSolveOrCorrect} 
                isLoading={loadingState !== LoadingState.IDLE && loadingState !== LoadingState.COMPLETE && loadingState !== LoadingState.ERROR} 
                activeMode={activeMode}
                onModeChange={setActiveMode}
            />
        </div>

        {/* Loading Indicator */}
        {loadingState !== LoadingState.IDLE && loadingState !== LoadingState.COMPLETE && loadingState !== LoadingState.ERROR && (
           <div className="mt-12 text-center animate-pulse">
             <div className="inline-block px-6 py-3 bg-white rounded-full shadow-md border border-slate-100 flex items-center space-x-3">
               <div className="w-8 h-8">
                  <MathMascot status="THINKING" />
               </div>
               <span className={`font-medium text-lg ${activeMode === 'CORRECTION' ? 'text-emerald-600' : 'text-blue-600'}`}>
                 {loadingState === LoadingState.ANALYZING && "正在分析图片..."}
                 {loadingState === LoadingState.SOLVING && "正在生成解题步骤..."}
                 {loadingState === LoadingState.DRAWING && "正在绘制图表..."}
                 {loadingState === LoadingState.GRADING && "正在阅卷打分..."}
               </span>
             </div>
           </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mt-8 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-center max-w-2xl mx-auto flex items-center justify-center">
            <div className="w-10 h-10 mr-4">
                <MathMascot status="IDLE" /> {/* Ideally sad state but IDLE works */}
            </div>
            {error}
          </div>
        )}

        {/* Results View based on Mode */}
        {activeMode === 'SOLVER' && solution && (
            <SolutionView solution={solution} />
        )}
        
        {activeMode === 'CORRECTION' && correction && (
            <CorrectionView 
                correction={correction} 
                imageBase64={currentImage} 
                onAskDetails={handleDeepDive}
            />
        )}

      </main>
    </div>
  );
}