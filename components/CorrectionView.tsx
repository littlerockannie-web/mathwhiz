import React, { useState, useRef } from 'react';
import { HomeworkCorrection } from '../types';
import { CheckCircle2, XCircle, AlertCircle, Award, ChevronDown, ChevronUp, BrainCircuit, ArrowRight, AlertTriangle, GraduationCap } from 'lucide-react';

interface CorrectionViewProps {
  correction: HomeworkCorrection;
  imageBase64?: string;
  onAskDetails: (question: string, studentAnswer?: string) => void;
}

export const CorrectionView: React.FC<CorrectionViewProps> = ({ correction, imageBase64, onAskDetails }) => {
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const listRefs = useRef<{ [key: number]: HTMLDivElement | null }>({});

  const toggleExpand = (id: number) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const scrollToItem = (id: number) => {
      setExpandedId(id);
      listRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-emerald-600 bg-emerald-50 border-emerald-200';
    if (score >= 75) return 'text-blue-600 bg-blue-50 border-blue-200';
    if (score >= 60) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  const totalQuestions = correction.items.length;
  const wrongQuestions = correction.items.filter(i => !i.isCorrect);
  const wrongCount = wrongQuestions.length;
  
  const errorTypeCounts = wrongQuestions.reduce((acc, item) => {
      const type = item.errorType || '未知错误';
      acc[type] = (acc[type] || 0) + 1;
      return acc;
  }, {} as Record<string, number>);
  
  const sortedErrorTypes = Object.entries(errorTypeCounts).sort((a, b) => b[1] - a[1]);
  const mainError = sortedErrorTypes.length > 0 ? sortedErrorTypes[0] : null;

  return (
    <div className="w-full max-w-7xl mx-auto mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fadeIn pb-12">
      <div className="lg:col-span-5 space-y-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 relative overflow-hidden">
             <div className="flex justify-between items-start mb-6 relative z-10">
                <div>
                    <h2 className="text-xl font-bold text-slate-800 flex items-center">
                        <Award className="text-emerald-500 mr-2" />
                        作业评分
                    </h2>
                    <p className="text-slate-500 text-sm mt-1">AI 老师阅卷完成</p>
                </div>
                <div className={`px-4 py-2 rounded-xl border-2 font-black text-3xl ${getScoreColor(correction.score)}`}>
                    {correction.score}
                </div>
             </div>

             <div className="grid grid-cols-2 gap-3 mb-4 relative z-10">
                 <div className="bg-red-50 p-3 rounded-xl border border-red-100 flex flex-col items-center justify-center text-center">
                     <span className="text-xs font-bold text-red-400 uppercase tracking-wide flex items-center mb-1">
                        <XCircle size={12} className="mr-1"/> 错题数
                     </span>
                     <span className="text-xl font-black text-red-600">
                        {wrongCount} <span className="text-sm font-medium text-red-400">/ {totalQuestions}</span>
                     </span>
                 </div>
                 <div className="bg-orange-50 p-3 rounded-xl border border-orange-100 flex flex-col items-center justify-center text-center">
                     <span className="text-xs font-bold text-orange-400 uppercase tracking-wide flex items-center mb-1">
                        <AlertTriangle size={12} className="mr-1"/> 频发错误
                     </span>
                     <span className="text-sm font-bold text-orange-700 mt-1">
                        {mainError ? mainError[0] : '无'}
                     </span>
                 </div>
             </div>
             
             <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-slate-700 relative z-10">
                <p className="font-medium mb-1 flex items-center text-sm text-slate-400 uppercase tracking-wide">
                    <GraduationCap size={14} className="mr-1.5" /> 老师评语
                </p>
                <p className="leading-relaxed text-sm">{correction.summary}</p>
             </div>
             
             <div className="absolute top-0 right-0 -mt-4 -mr-4 w-32 h-32 bg-gradient-to-br from-emerald-100 to-teal-50 rounded-full opacity-50 blur-2xl"></div>
        </div>

        {imageBase64 && (
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-700 mb-3 text-sm flex justify-between">
                    <span>作业原图 (点击红框查看错题)</span>
                    <span className="text-xs font-normal text-slate-400">已标注 {correction.items.length} 处</span>
                </h3>
                <div className="relative rounded-xl overflow-hidden border border-slate-100 bg-slate-100 group">
                    <img src={`data:image/jpeg;base64,${imageBase64}`} alt="Homework" className="w-full h-auto block" />
                    
                    {correction.items.map((item) => {
                        if (!item.boundingBox || item.boundingBox.length < 4) return null;
                        
                        const [ymin, xmin, ymax, xmax] = item.boundingBox;
                        
                        const top = (ymin / 1000) * 100;
                        const left = (xmin / 1000) * 100;
                        const height = ((ymax - ymin) / 1000) * 100;
                        const width = ((xmax - xmin) / 1000) * 100;
                        
                        const isHovered = hoveredId === item.id;
                        const isExpanded = expandedId === item.id;
                        
                        return (
                            <div
                                key={item.id}
                                onClick={() => scrollToItem(item.id)}
                                onMouseEnter={() => setHoveredId(item.id)}
                                onMouseLeave={() => setHoveredId(null)}
                                className={`absolute border-2 cursor-pointer transition-all duration-300 z-10
                                    ${item.isCorrect 
                                        ? 'border-emerald-400/50 hover:border-emerald-500 hover:bg-emerald-400/10' 
                                        : 'border-red-500 hover:border-red-600 hover:bg-red-500/20'
                                    }
                                    ${(isHovered || isExpanded) ? 'ring-2 ring-white shadow-lg opacity-100 scale-[1.02]' : 'opacity-60'}
                                    ${(!item.isCorrect && !isHovered && !isExpanded) ? 'animate-pulse' : ''} 
                                `}
                                style={{
                                    top: `${top}%`,
                                    left: `${left}%`,
                                    height: `${height}%`,
                                    width: `${width}%`
                                }}
                            >
                                {(isHovered || isExpanded || !item.isCorrect) && (
                                    <div className={`absolute -top-6 left-0 px-1.5 py-0.5 rounded text-[10px] font-bold text-white shadow-sm whitespace-nowrap
                                        ${item.isCorrect ? 'bg-emerald-500' : 'bg-red-500'}
                                    `}>
                                        #{item.id} {item.isCorrect ? '正确' : '错题'}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        )}
      </div>

      <div className="lg:col-span-7 space-y-4">
        <h3 className="font-bold text-slate-800 text-lg flex items-center">
            <CheckCircle2 className="text-emerald-500 mr-2" />
            详细批改 ({correction.items.length} 题)
        </h3>

        <div className="space-y-4">
            {correction.items.map((item) => {
                const isExpanded = expandedId === item.id;
                const isHovered = hoveredId === item.id;
                
                return (
                    <div 
                        key={item.id} 
                        ref={(el) => { if (listRefs.current) listRefs.current[item.id] = el; }}
                        className={`bg-white rounded-xl border transition-all duration-300 overflow-hidden ${
                            item.isCorrect 
                                ? 'border-slate-200 hover:border-emerald-200 hover:shadow-md' 
                                : 'border-red-100 hover:border-red-300 shadow-sm hover:shadow-red-100/50'
                        } ${isHovered ? 'transform -translate-x-1 ring-2 ring-blue-100' : ''}`}
                        onMouseEnter={() => setHoveredId(item.id)}
                        onMouseLeave={() => setHoveredId(null)}
                    >
                        <div 
                            className="p-4 flex items-start cursor-pointer"
                            onClick={() => toggleExpand(item.id)}
                        >
                            <div className="mr-4 mt-1 shrink-0">
                                {item.isCorrect ? (
                                    <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                                        <CheckCircle2 size={20} />
                                    </div>
                                ) : (
                                    <div className="w-8 h-8 rounded-full bg-red-100 text-red-600 flex items-center justify-center animate-bounce-short">
                                        <XCircle size={20} />
                                    </div>
                                )}
                            </div>
                            
                            <div className="flex-1">
                                <div className="flex justify-between items-start">
                                    <h4 className="font-medium text-slate-800 text-lg mb-1">
                                        第 {item.id} 题
                                    </h4>
                                    <div className="flex items-center space-x-2">
                                        {item.errorType && !item.isCorrect && (
                                            <span className="text-[10px] font-bold text-red-500 bg-red-50 px-2 py-1 rounded-full border border-red-100">
                                                {item.errorType}
                                            </span>
                                        )}
                                        <button className="text-slate-400">
                                            {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                                        </button>
                                    </div>
                                </div>
                                <p className="text-slate-600 text-sm line-clamp-2 font-medium mb-1">
                                    {item.questionText}
                                </p>
                                <div className="flex items-center text-sm">
                                    <span className="text-slate-400 mr-2">你的答案:</span>
                                    <span className={`font-mono font-bold ${item.isCorrect ? 'text-emerald-600' : 'text-red-500 line-through decoration-2'}`}>
                                        {item.studentAnswer}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {isExpanded && (
                            <div className="bg-slate-50 px-4 pb-4 pt-0 border-t border-slate-100 animate-fadeIn">
                                <div className="pl-12 pt-4 space-y-3">
                                    {!item.isCorrect && (
                                        <div className="bg-white p-3 rounded-lg border border-red-100 flex items-start">
                                            <AlertCircle className="text-red-500 shrink-0 mr-2 mt-0.5" size={16} />
                                            <div>
                                                <span className="text-xs font-bold text-red-500 uppercase">正确答案</span>
                                                <p className="text-slate-800 font-bold font-mono text-lg">{item.correctAnswer}</p>
                                            </div>
                                        </div>
                                    )}
                                    
                                    <div className="text-slate-600 text-sm leading-relaxed">
                                        <span className="font-bold text-slate-700">解析：</span>
                                        {item.explanation}
                                    </div>

                                    {!item.isCorrect && (
                                        <button 
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onAskDetails(item.questionText, item.studentAnswer);
                                            }}
                                            className="mt-3 w-full sm:w-auto inline-flex items-center justify-center px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg hover:-translate-y-0.5 transition-all font-bold text-sm"
                                        >
                                            <BrainCircuit size={18} className="mr-2" />
                                            AI 错题深度解析
                                            <ArrowRight size={16} className="ml-2 opacity-80" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
      </div>
    </div>
  );
};