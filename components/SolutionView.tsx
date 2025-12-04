import React, { useEffect, useState, useRef } from 'react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  ReferenceLine,
  ReferenceArea
} from 'recharts';
import { 
  CheckCircle2, 
  ChevronRight, 
  Lightbulb, 
  Calculator, 
  GraduationCap,
  Play,
  Pause,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Volume2,
  VolumeX,
  Gauge,
  ChevronLeft,
  MonitorPlay,
  BookOpen,
  Hourglass,
  Star,
  Trophy,
  Lock,
  Eye,
  Hand,
  MousePointer2,
  Split,
  Layers,
  X,
  BrainCircuit
} from 'lucide-react';
import { MathSolution, Concept, PracticeProblem } from '../types';
import { Confetti } from './Confetti';

interface SolutionViewProps {
  solution: MathSolution;
}

export const SolutionView: React.FC<SolutionViewProps> = ({ solution }) => {
  const [activeMethodIndex, setActiveMethodIndex] = useState(0);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [speechRate, setSpeechRate] = useState(1.0);
  const [thinkingDelay, setThinkingDelay] = useState(3000); // Default 3 seconds thinking time
  const [isWaiting, setIsWaiting] = useState(false); // State for "Thinking Time" delay
  
  // Interactive Learning State
  const [selectedConcept, setSelectedConcept] = useState<Concept | null>(null);
  
  // State for Concept Modal Exercises
  const [revealedHints, setRevealedHints] = useState<Set<number>>(new Set());
  const [revealedAnswers, setRevealedAnswers] = useState<Set<number>>(new Set());
  const [completedExercises, setCompletedExercises] = useState<Set<number>>(new Set());
  const [showConfetti, setShowConfetti] = useState(false);
  
  // Graph State (for Algebra)
  const [graphData, setGraphData] = useState<any[]>([]);
  const [left, setLeft] = useState<number | 'dataMin'>('dataMin');
  const [right, setRight] = useState<number | 'dataMax'>('dataMax');
  const [top, setTop] = useState<number | 'dataMax'>('dataMax');
  const [bottom, setBottom] = useState<number | 'dataMin'>('dataMin');
  const [refAreaLeft, setRefAreaLeft] = useState<string | number>('');
  const [refAreaRight, setRefAreaRight] = useState<string | number>('');

  // Interaction Modes: 'SELECT' | 'PAN'
  const [interactionMode, setInteractionMode] = useState<'SELECT' | 'PAN'>('SELECT');
  
  const graphContainerRef = useRef<HTMLDivElement>(null);
  
  // Refs for logic
  const dragStartRef = useRef<{ x: number, left: number, right: number } | null>(null);
  const touchState = useRef({
      mode: 'IDLE',
      startX: 0,
      startY: 0,
      startLeft: 0,
      startRight: 0,
      startDist: 0,
      startCenter: 0
  });

  const speechRef = useRef<SpeechSynthesisUtterance | null>(null);
  const stepsContainerRef = useRef<HTMLDivElement>(null);
  const isPlayingRef = useRef(isPlaying);
  const lastSpeechRateRef = useRef(speechRate);
  const thinkingDelayRef = useRef(thinkingDelay);

  // Helper to get current method safely
  const currentMethod = solution.methods[activeMethodIndex] || solution.methods[0];
  const steps = currentMethod.steps;

  // Sync ref with state for use in callbacks
  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    thinkingDelayRef.current = thinkingDelay;
  }, [thinkingDelay]);

  useEffect(() => {
    // Reset state when solution changes
    setActiveMethodIndex(0);
    setActiveStepIndex(0);
    setIsPlaying(false);
    setIsWaiting(false);
    setInteractionMode('SELECT');
    window.speechSynthesis.cancel();
    
    return () => {
        window.speechSynthesis.cancel();
    };
  }, [solution]);

  // Reset modal state when concept changes
  useEffect(() => {
      setRevealedHints(new Set());
      setRevealedAnswers(new Set());
      setCompletedExercises(new Set());
      setShowConfetti(false);
  }, [selectedConcept]);

  // Update Graph Data when method changes
  useEffect(() => {
    if (currentMethod.graphData && currentMethod.graphData.length > 0) {
      setGraphData(currentMethod.graphData);
      setLeft('dataMin');
      setRight('dataMax');
      setTop('dataMax');
      setBottom('dataMin');
    } else {
        setGraphData([]);
    }
  }, [currentMethod]);

  // Scroll active step into view
  useEffect(() => {
    if (stepsContainerRef.current) {
        const activeElement = document.getElementById(`step-${activeStepIndex}`);
        if (activeElement) {
            activeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }
  }, [activeStepIndex]);

  // --- SPEECH LOGIC ---

  const speakText = (text: string, onEndCallback?: () => void) => {
    const synth = window.speechSynthesis;
    synth.cancel();

    if (isMuted) {
        if (onEndCallback) setTimeout(onEndCallback, 3000);
        return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = speechRate;
    lastSpeechRateRef.current = speechRate;
    
    utterance.onend = () => {
        // Safety check: verify this is still the current valid utterance
        if (speechRef.current === utterance) {
            if (onEndCallback) onEndCallback();
        }
    };

    utterance.onerror = (e) => {
        console.warn("Speech synthesis error:", e);
    };
    
    speechRef.current = utterance;
    synth.speak(utterance);
  };

  const speakCurrentStep = () => {
    const step = steps[activeStepIndex];
    if (!step) return;

    setIsWaiting(false);

    speakText(step.explanation, () => {
        if (isPlayingRef.current) {
            if (activeStepIndex < steps.length - 1) {
                // THINKING TIME
                const delay = thinkingDelayRef.current;
                
                if (delay > 0) {
                    setIsWaiting(true);
                    setTimeout(() => {
                        if (isPlayingRef.current) {
                            setIsWaiting(false);
                            setActiveStepIndex(prev => prev + 1);
                        }
                    }, delay);
                } else {
                    setActiveStepIndex(prev => prev + 1);
                }
            } else {
                setIsPlaying(false);
                setIsWaiting(false);
            }
        }
    });
  };

  // Effect: Handle Step Changes
  useEffect(() => {
    if (isPlaying) {
        speakCurrentStep();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStepIndex]);

  // Effect: Handle Speed Change
  useEffect(() => {
    if (isPlaying) {
        speakCurrentStep();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speechRate]);

  // Effect: Handle Mute
  useEffect(() => {
    if (isPlaying) {
        speakCurrentStep();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMuted]);

  const togglePlay = () => {
    const synth = window.speechSynthesis;
    
    if (isPlaying) {
        setIsPlaying(false);
        setIsWaiting(false);
        synth.pause();
    } else {
        setIsPlaying(true);
        if (synth.paused) {
            if (speechRate !== lastSpeechRateRef.current) {
                synth.cancel();
                speakCurrentStep();
            } else {
                synth.resume();
            }
        } else {
            speakCurrentStep();
        }
    }
  };

  const handleManualStepChange = (index: number) => {
    window.speechSynthesis.cancel();
    setActiveStepIndex(index);
    setIsPlaying(false);
    setIsWaiting(false);
  };

  const handleMethodChange = (index: number) => {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
      setIsWaiting(false);
      setActiveStepIndex(0);
      setActiveMethodIndex(index);
  };

  const handleReplayStep = (e: React.MouseEvent) => {
    e.stopPropagation(); 
    setIsPlaying(true);
    speakCurrentStep();
  };
  
  // Toggle logic for Concept Exercises
  const toggleHint = (id: number) => {
      setRevealedHints(prev => {
          const next = new Set(prev);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          return next;
      });
  };

  const toggleAnswer = (id: number) => {
      setRevealedAnswers(prev => {
          const next = new Set(prev);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          return next;
      });
  };

  const markExerciseCorrect = (id: number) => {
      setCompletedExercises(prev => {
          const next = new Set(prev);
          next.add(id);
          return next;
      });
      // Trigger confetti celebration
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 5000);
  };

  // --- Graph Interaction Handlers (Algebra) ---
  
  const getMinX = () => (!graphData.length ? 0 : Math.min(...graphData.map(d => d.x)));
  const getMaxX = () => (!graphData.length ? 0 : Math.max(...graphData.map(d => d.x)));

  const getNumericDomain = () => {
    const dataMin = getMinX();
    const dataMax = getMaxX();
    const currentLeft = typeof left === 'number' ? left : dataMin;
    const currentRight = typeof right === 'number' ? right : dataMax;
    return { currentLeft, currentRight, dataMin, dataMax };
  };

  const zoom = () => {
    if (refAreaLeft === refAreaRight || refAreaRight === '') {
      setRefAreaLeft('');
      setRefAreaRight('');
      return;
    }
    let x1 = typeof refAreaLeft === 'number' ? refAreaLeft : 0;
    let x2 = typeof refAreaRight === 'number' ? refAreaRight : 0;
    if (x1 > x2) [x1, x2] = [x2, x1];
    setLeft(x1);
    setRight(x2);
    setRefAreaLeft('');
    setRefAreaRight('');
  };

  const zoomOut = () => {
    const { currentLeft, currentRight } = getNumericDomain();
    const range = currentRight - currentLeft;
    const padding = range * 0.5;
    setLeft(currentLeft - padding);
    setRight(currentRight + padding);
  };
  
  const zoomIn = () => {
    const { currentLeft, currentRight } = getNumericDomain();
    const range = currentRight - currentLeft;
    const padding = range * 0.25;
    setLeft(currentLeft + padding);
    setRight(currentRight - padding);
  };

  const resetGraph = () => {
    setLeft('dataMin');
    setRight('dataMax');
    setTop('dataMax');
    setBottom('dataMin');
    setRefAreaLeft('');
    setRefAreaRight('');
  };

  // --- Custom Pan/Pinch Logic ---

  const handleTouchStart = (e: React.TouchEvent) => {
    const { currentLeft, currentRight } = getNumericDomain();
    
    if (e.touches.length === 1) {
        touchState.current = {
            mode: 'PAN',
            startX: e.touches[0].clientX,
            startY: e.touches[0].clientY,
            startLeft: currentLeft,
            startRight: currentRight,
            startDist: 0,
            startCenter: 0
        };
    } else if (e.touches.length === 2) {
        const dist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
        );
        const center = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        
        touchState.current = {
            mode: 'PINCH',
            startX: 0,
            startY: 0,
            startLeft: currentLeft,
            startRight: currentRight,
            startDist: dist,
            startCenter: center
        };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const containerWidth = graphContainerRef.current?.clientWidth;
    if (!containerWidth) return;

    if (touchState.current.mode === 'PAN' && e.touches.length === 1) {
        const clientX = e.touches[0].clientX;
        const { startX, startLeft, startRight } = touchState.current;
        
        const dx = startX - clientX;
        const domainRange = startRight - startLeft;
        const unitsPerPixel = domainRange / containerWidth;
        const shift = dx * unitsPerPixel;
        
        setLeft(startLeft + shift);
        setRight(startRight + shift);
        
    } else if (touchState.current.mode === 'PINCH' && e.touches.length === 2) {
        const dist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
        );
        
        const { startDist, startLeft, startRight } = touchState.current;
        if (startDist === 0) return;
        
        const scale = startDist / dist;
        const range = startRight - startLeft;
        const newRange = range * scale;
        
        const mid = (startLeft + startRight) / 2;
        setLeft(mid - newRange / 2);
        setRight(mid + newRange / 2);
    }
  };

  const handleTouchEnd = () => {
    touchState.current.mode = 'IDLE';
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (interactionMode !== 'PAN') return;

    const { currentLeft, currentRight } = getNumericDomain();
    dragStartRef.current = {
        x: e.clientX,
        left: currentLeft,
        right: currentRight
    };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (interactionMode !== 'PAN' || !dragStartRef.current) return;
    
    const containerWidth = graphContainerRef.current?.clientWidth;
    if (!containerWidth) return;
    
    const dx = dragStartRef.current.x - e.clientX;
    const domainRange = dragStartRef.current.right - dragStartRef.current.left;
    const unitsPerPixel = domainRange / containerWidth;
    const shift = dx * unitsPerPixel;
    
    setLeft(dragStartRef.current.left + shift);
    setRight(dragStartRef.current.right + shift);
  };

  const handleMouseUp = () => {
    dragStartRef.current = null;
  };

  // Helper to sort and render exercises adaptively
  const renderAdaptiveExercises = (exercises: PracticeProblem[]) => {
      const difficultyValue = { 'EASY': 0, 'MEDIUM': 1, 'HARD': 2 };
      const sortedExercises = [...exercises].sort((a, b) => difficultyValue[a.difficulty] - difficultyValue[b.difficulty]);

      return sortedExercises.map((exercise, idx) => {
          const previousCompleted = idx === 0 || completedExercises.has(sortedExercises[idx - 1].id);
          const isCompleted = completedExercises.has(exercise.id);
          const isLocked = !previousCompleted;
          
          let difficultyColor = 'bg-blue-100 text-blue-600';
          let difficultyLabel = '基础';
          if (exercise.difficulty === 'MEDIUM') {
              difficultyColor = 'bg-indigo-100 text-indigo-600';
              difficultyLabel = '进阶';
          } else if (exercise.difficulty === 'HARD') {
              difficultyColor = 'bg-purple-100 text-purple-600';
              difficultyLabel = '挑战';
          }

          return (
            <div key={idx} className={`relative transition-all duration-500 ${isLocked ? 'opacity-70 blur-[1px]' : 'opacity-100'}`}>
                {isLocked && (
                    <div className="absolute inset-0 z-10 bg-slate-100/50 flex items-center justify-center rounded-xl border border-slate-200">
                        <div className="bg-white px-4 py-2 rounded-full shadow-lg flex items-center text-slate-500 text-sm font-bold">
                            <Lock size={16} className="mr-2" />
                            请先完成上一级挑战
                        </div>
                    </div>
                )}

                <div className={`bg-white border rounded-xl overflow-hidden shadow-sm transition-all ${isCompleted ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-200 hover:border-indigo-200'}`}>
                    <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                        <div className="flex items-center">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold mr-3 uppercase ${difficultyColor}`}>
                                {difficultyLabel}
                            </span>
                            <span className="text-slate-700 font-medium text-sm">
                                第 {idx + 1} 关
                            </span>
                        </div>
                        {isCompleted && (
                            <div className="flex items-center text-emerald-600 text-xs font-bold animate-fadeIn">
                                <Trophy size={14} className="mr-1" />
                                已通关
                            </div>
                        )}
                    </div>
                    
                    <div className="p-4">
                        <p className="text-slate-800 font-medium text-sm mb-4 leading-relaxed">
                            {exercise.question}
                        </p>
                        
                        <div className="flex flex-col sm:flex-row gap-3">
                            <div className="flex-1">
                                {revealedHints.has(exercise.id) ? (
                                    <div className="bg-yellow-50 text-yellow-800 text-xs p-3 rounded-lg border border-yellow-100 animate-fadeIn">
                                        <strong>💡 提示：</strong> {exercise.hint}
                                    </div>
                                ) : (
                                    <button 
                                        onClick={() => toggleHint(exercise.id)}
                                        disabled={isLocked || isCompleted}
                                        className="text-slate-500 hover:text-yellow-600 text-xs font-medium flex items-center transition-colors px-2 py-1 disabled:opacity-50"
                                    >
                                        <Lightbulb size={14} className="mr-1" />
                                        需要提示?
                                    </button>
                                )}
                            </div>

                            <div className="flex-1 flex flex-col items-end">
                                {revealedAnswers.has(exercise.id) ? (
                                     <div className="w-full animate-fadeIn space-y-2">
                                        <div className="bg-indigo-50 text-indigo-900 text-xs p-3 rounded-lg border border-indigo-100">
                                            <strong>✅ 答案：</strong> {exercise.answer}
                                        </div>
                                        
                                        {!isCompleted && (
                                            <div className="flex justify-end space-x-2 pt-1">
                                                <span className="text-xs text-slate-500 flex items-center mr-2">你做对了吗?</span>
                                                <button 
                                                    onClick={() => markExerciseCorrect(exercise.id)}
                                                    className="px-3 py-1 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-xs font-bold transition-colors flex items-center shadow-sm"
                                                >
                                                    <CheckCircle2 size={12} className="mr-1.5" />
                                                    做对了 (解锁下一关)
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <button 
                                        onClick={() => toggleAnswer(exercise.id)}
                                        disabled={isLocked || isCompleted}
                                        className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg text-xs font-bold transition-colors flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <Eye size={14} className="mr-1.5" />
                                        显示答案
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
          );
      });
  };

  const currentStep = steps[activeStepIndex];
  const hasSvg = currentStep && !!currentStep.svgVisualization;
  const hasGraph = !!currentMethod.graphData && currentMethod.graphData.length > 0;

  return (
    <>
    {showConfetti && <Confetti />}
    <div className="w-full max-w-7xl mx-auto mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fadeIn pb-12">
      
      {/* LEFT COLUMN: Steps & Explanation */}
      {/* Adjusted height for Mobile usability */}
      <div className="lg:col-span-4 space-y-4 h-[600px] lg:h-[calc(100vh-140px)] flex flex-col">
         {/* Title & Answer Card */}
         <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 shrink-0">
            <h2 className="text-xl font-bold text-slate-800 flex items-center mb-2">
               <Calculator className="text-indigo-600 mr-2" size={20} />
               {solution.problemTitle}
            </h2>
            <div className="p-3 bg-green-50 rounded-xl border border-green-100 flex items-start space-x-3">
                <CheckCircle2 className="text-green-600 shrink-0 mt-0.5" size={18} />
                <div>
                    <span className="text-xs font-bold text-green-800 uppercase tracking-wide">最终答案</span>
                    <p className="text-base font-medium text-green-900 mt-0.5 break-all">{solution.finalAnswer}</p>
                </div>
            </div>
        </div>

        {/* Method Selector Tabs */}
        {solution.methods.length > 1 && (
            <div className="flex space-x-2 bg-slate-100 p-1 rounded-xl shrink-0 overflow-x-auto no-scrollbar">
                {solution.methods.map((method, idx) => (
                    <button
                        key={idx}
                        onClick={() => handleMethodChange(idx)}
                        className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-all flex items-center
                            ${activeMethodIndex === idx 
                                ? 'bg-white text-blue-600 shadow-sm ring-1 ring-black/5' 
                                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200'
                            }`}
                    >
                        {idx === 0 ? <Split size={14} className="mr-1.5"/> : <Layers size={14} className="mr-1.5"/>}
                        {method.name}
                    </button>
                ))}
            </div>
        )}

        {/* Scrollable Steps List */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col flex-1">
            <div className="p-3 bg-slate-50 border-b border-slate-100 flex justify-between items-center shrink-0">
                <h3 className="font-semibold text-slate-700 flex items-center text-sm">
                    <GraduationCap className="mr-2 text-blue-500" size={18}/>
                    {currentMethod.name} ({activeStepIndex + 1}/{steps.length})
                </h3>
            </div>
            
            <div ref={stepsContainerRef} className="p-4 space-y-6 overflow-y-auto custom-scrollbar flex-1 relative">
                <div className="text-xs text-slate-500 italic mb-4 bg-slate-50 p-2 rounded border border-slate-100">
                    {currentMethod.description}
                </div>

                {steps.map((step, index) => {
                    const isActive = index === activeStepIndex;
                    const isCompleted = index < activeStepIndex;

                    return (
                    <div 
                        key={step.id} 
                        className="relative pl-6 transition-all duration-300"
                        id={`step-${index}`}
                    >
                        {index < steps.length - 1 && (
                             <div className="absolute left-[9px] top-6 bottom-[-24px] w-0.5 bg-slate-200"></div>
                        )}
                        
                        <div className={`absolute left-0 top-1 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold border-2 z-10 transition-all duration-300
                            ${isActive 
                                ? 'bg-blue-600 border-blue-600 text-white ring-4 ring-blue-100 scale-110' 
                                : isCompleted 
                                    ? 'bg-green-500 border-green-500 text-white' 
                                    : 'bg-white border-slate-300 text-slate-400'
                            }`}
                        >
                            {isCompleted ? <CheckCircle2 size={12} /> : index + 1}
                        </div>

                        <div 
                          className={`group cursor-pointer rounded-xl p-3 -ml-2 transition-all duration-300 relative border 
                            ${isActive 
                                ? 'bg-blue-50/50 border-blue-100 shadow-sm' 
                                : 'bg-transparent border-transparent hover:bg-slate-50'
                            }`} 
                          onClick={() => handleManualStepChange(index)}
                        >
                            <div className="flex justify-between items-start">
                              <h4 className={`text-sm font-semibold mb-1 ${isActive ? 'text-blue-700' : 'text-slate-700'}`}>
                                  {step.title}
                              </h4>
                              {isActive && (
                                <button 
                                    onClick={(e) => handleReplayStep(e)}
                                    className="p-1 text-blue-400 hover:text-blue-600 hover:bg-blue-100 rounded-full transition-all"
                                    title="重播讲解"
                                >
                                    <Volume2 size={14} />
                                </button>
                              )}
                            </div>
                            
                            {isActive ? (
                                <div className="animate-slideInLeft">
                                    <p className="text-slate-700 text-sm leading-relaxed">
                                        {step.explanation}
                                    </p>
                                    {step.latex && (
                                        <div className="mt-2 p-2 bg-white rounded border border-slate-200 font-mono text-xs text-slate-600 overflow-x-auto">
                                            {step.latex}
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <p className="text-slate-400 text-xs leading-relaxed line-clamp-1">
                                    {step.summary || "..."}
                                </p>
                            )}
                        </div>
                    </div>
                    );
                })}
            </div>

            {/* Bottom Bar: Concepts List */}
            {solution.relatedConcepts && solution.relatedConcepts.length > 0 && (
              <div className="bg-indigo-50/50 border-t border-indigo-100 p-3 shrink-0">
                  <div className="flex items-center text-indigo-600 mb-2 text-xs font-bold uppercase tracking-wide">
                      <BrainCircuit size={14} className="mr-1.5" />
                      相关知识点 (点击查看 & 练习)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {solution.relatedConcepts.map((concept, idx) => (
                        <button 
                            key={idx} 
                            onClick={() => setSelectedConcept(concept)}
                            className="px-3 py-1.5 bg-white hover:bg-indigo-500 text-slate-600 hover:text-white rounded-xl text-xs font-semibold border border-indigo-100 hover:border-indigo-500 shadow-sm hover:shadow-md transition-all flex items-center group"
                        >
                            <BrainCircuit size={12} className="mr-1.5 text-indigo-400 group-hover:text-white"/>
                            {concept.name}
                        </button>
                    ))}
                  </div>
              </div>
            )}
        </div>
      </div>

      {/* RIGHT COLUMN (8/12): Blackboard / Visualizer */}
      <div className="lg:col-span-8 flex flex-col h-[500px] lg:h-[calc(100vh-140px)]">
        
        {/* Main Stage */}
        <div className="flex-1 bg-slate-900 rounded-2xl shadow-xl overflow-hidden flex flex-col border-4 border-slate-800 relative group">
            
            {/* Top Toolbar */}
            <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-start z-40 pointer-events-none">
                
                {/* Step Info */}
                <div className="bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-lg text-white/90 text-sm font-medium border border-white/10 pointer-events-auto flex items-center shadow-lg">
                   <span className="text-blue-400 mr-2 bg-blue-400/10 px-1.5 py-0.5 rounded text-xs">Step {activeStepIndex + 1}</span>
                   <span className="truncate max-w-[150px] sm:max-w-[200px]">{currentStep?.title || 'Loading...'}</span>
                   {isWaiting && <span className="ml-3 text-yellow-400 text-xs animate-pulse flex items-center"><Hourglass size={12} className="mr-1"/> 思考中...</span>}
                </div>
                
                {/* Interaction Controls */}
                <div className="flex flex-col items-end space-y-2 pointer-events-auto">
                    <div className="flex items-center space-x-1 bg-black/60 backdrop-blur-md rounded-lg border border-white/10 p-1 shadow-lg">
                      {hasGraph && !hasSvg && (
                        <>
                          <button 
                            onClick={() => setInteractionMode(interactionMode === 'PAN' ? 'SELECT' : 'PAN')}
                            className={`p-1.5 rounded transition-colors flex items-center space-x-1 ${interactionMode === 'PAN' ? 'bg-blue-500 text-white' : 'hover:bg-white/10 text-white/80'}`}
                            title={interactionMode === 'PAN' ? "平移模式" : "选择模式"}
                          >
                             {interactionMode === 'PAN' ? <Hand size={18} /> : <MousePointer2 size={18} />}
                          </button>
                          <div className="w-px h-4 bg-white/20 mx-1"></div>
                          <button onClick={zoomIn} className="p-1.5 hover:bg-white/10 rounded text-white/80" title="放大">
                            <ZoomIn size={18} />
                          </button>
                          <button onClick={zoomOut} className="p-1.5 hover:bg-white/10 rounded text-white/80" title="缩小">
                            <ZoomOut size={18} />
                          </button>
                          <button onClick={resetGraph} className="p-1.5 hover:bg-white/10 rounded text-white/80" title="重置视角">
                            <RotateCcw size={18} />
                          </button>
                        </>
                      )}
                    </div>
                </div>
            </div>

            {/* Stage Content Wrapper */}
            <div className="relative w-full h-full flex items-center justify-center bg-slate-900" ref={graphContainerRef}>
                <div className="absolute inset-0 z-10 w-full h-full p-4 flex items-center justify-center pointer-events-auto">
                    {currentStep && hasSvg ? (
                        <div 
                            key={`${activeMethodIndex}-${activeStepIndex}`} 
                            className="w-full h-full animate-fadeIn flex items-center justify-center"
                            dangerouslySetInnerHTML={{ __html: currentStep.svgVisualization! }}
                            style={{
                                filter: 'drop-shadow(0 0 15px rgba(255, 255, 255, 0.05))'
                            }}
                        />
                    ) : hasGraph ? (
                        <div 
                             className={`w-full h-full touch-none select-none ${interactionMode === 'PAN' ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'}`}
                             onMouseDown={handleMouseDown}
                             onMouseMove={handleMouseMove}
                             onMouseUp={handleMouseUp}
                             onMouseLeave={handleMouseUp}
                             onTouchStart={handleTouchStart}
                             onTouchMove={handleTouchMove}
                             onTouchEnd={handleTouchEnd}
                        >
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart 
                                  data={graphData} 
                                  margin={{ top: 20, right: 20, left: 10, bottom: 20 }}
                                  onMouseDown={(e) => interactionMode === 'SELECT' && e && setRefAreaLeft(e.activeLabel as any)}
                                  onMouseMove={(e) => interactionMode === 'SELECT' && e && refAreaLeft && setRefAreaRight(e.activeLabel as any)}
                                  onMouseUp={interactionMode === 'SELECT' ? zoom : undefined}
                                >
                                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                                    <XAxis 
                                        allowDataOverflow
                                        dataKey="x" 
                                        type="number" 
                                        domain={[left, right]}
                                        tick={{fontSize: 12, fill: '#94a3b8'}}
                                        stroke="#475569"
                                    />
                                    <YAxis 
                                        allowDataOverflow
                                        type="number" 
                                        domain={[bottom, top]}
                                        tick={{fontSize: 12, fill: '#94a3b8'}}
                                        stroke="#475569"
                                    />
                                    <Tooltip 
                                        contentStyle={{
                                            backgroundColor: '#1e293b', 
                                            borderRadius: '8px', 
                                            border: '1px solid #334155',
                                            color: '#f1f5f9'
                                        }}
                                        itemStyle={{ color: '#c084fc' }}
                                        formatter={(value: number) => [value.toFixed(2), 'y']}
                                        labelFormatter={(label: number) => `x: ${label.toFixed(2)}`}
                                    />
                                    <ReferenceLine x={0} stroke="#475569" strokeWidth={2} />
                                    <ReferenceLine y={0} stroke="#475569" strokeWidth={2} />
                                    <Line 
                                        type="monotone" 
                                        dataKey="y" 
                                        stroke="#a78bfa" 
                                        strokeWidth={3} 
                                        dot={false} 
                                        activeDot={{ r: 6, fill: '#8b5cf6', stroke: '#fff', strokeWidth: 2 }} 
                                        animationDuration={500}
                                    />
                                    {refAreaLeft && refAreaRight ? (
                                      <ReferenceArea x1={refAreaLeft} x2={refAreaRight} strokeOpacity={0.3} fill="#8b5cf6" fillOpacity={0.1} />
                                    ) : null}
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div className="text-slate-600 flex flex-col items-center justify-center h-full">
                            <MonitorPlay size={48} className="mb-2 opacity-50"/>
                            <p>暂无图像演示</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Video-like Controls (Bottom Bar) */}
            <div className="bg-slate-800 p-4 border-t border-slate-700 flex items-center space-x-4 z-20">
                <button
                    onClick={togglePlay}
                    className="w-12 h-12 flex items-center justify-center rounded-full bg-blue-600 hover:bg-blue-500 text-white shadow-lg transition-transform transform hover:scale-105 active:scale-95 shrink-0"
                    title={isPlaying ? "暂停" : "播放"}
                >
                    {isPlaying ? <Pause fill="currentColor" size={20} /> : <Play fill="currentColor" className="ml-1" size={20} />}
                </button>

                <div className="flex-1 flex flex-col space-y-1">
                    <input 
                        type="range" 
                        min="0" 
                        max={steps.length - 1} 
                        value={activeStepIndex}
                        onChange={(e) => handleManualStepChange(parseInt(e.target.value))}
                        className="w-full h-1.5 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-blue-500"
                    />
                    <div className="flex justify-between text-xs text-slate-400 font-medium px-0.5">
                        <span>00:00</span>
                        <span>步骤 {activeStepIndex + 1} / {steps.length}</span>
                    </div>
                </div>
                
                <div className="flex items-center space-x-2 border-l border-slate-600 pl-4">
                     <button
                        onClick={() => activeStepIndex > 0 && handleManualStepChange(activeStepIndex - 1)}
                        disabled={activeStepIndex === 0}
                        className="p-2 text-slate-400 hover:text-white disabled:opacity-30 transition-colors"
                     >
                        <ChevronLeft size={24} />
                     </button>
                     <button
                        onClick={() => activeStepIndex < steps.length - 1 && handleManualStepChange(activeStepIndex + 1)}
                        disabled={activeStepIndex === steps.length - 1}
                        className="p-2 text-slate-400 hover:text-white disabled:opacity-30 transition-colors"
                     >
                        <ChevronRight size={24} />
                     </button>
                </div>

                <div className="hidden sm:flex items-center space-x-3 border-l border-slate-600 pl-4">
                     <div className="flex items-center space-x-1 group relative">
                        <Gauge size={16} className="text-slate-400 group-hover:text-blue-400 transition-colors" />
                        <select 
                            value={speechRate}
                            onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
                            className="bg-transparent text-xs text-slate-400 font-medium focus:outline-none cursor-pointer w-12 appearance-none hover:text-white"
                        >
                            <option value="0.5">0.5x</option>
                            <option value="0.75">0.75x</option>
                            <option value="1.0">1.0x</option>
                            <option value="1.25">1.25x</option>
                            <option value="1.5">1.5x</option>
                            <option value="2.0">2.0x</option>
                        </select>
                    </div>

                    <div className="flex items-center space-x-1 group relative" title="设置思考暂停时间">
                        <Hourglass size={16} className="text-slate-400 group-hover:text-yellow-400 transition-colors" />
                        <select
                            value={thinkingDelay}
                            onChange={(e) => setThinkingDelay(parseInt(e.target.value))}
                            className="bg-transparent text-xs text-slate-400 font-medium focus:outline-none cursor-pointer w-16 appearance-none hover:text-white"
                        >
                            <option value="0">无暂停</option>
                            <option value="3000">3秒思考</option>
                            <option value="5000">5秒思考</option>
                            <option value="10000">10秒思考</option>
                        </select>
                    </div>

                    <button
                        onClick={() => setIsMuted(!isMuted)}
                        className={`transition-colors ${isMuted ? 'text-red-400 hover:text-red-300' : 'text-slate-400 hover:text-white'}`}
                        title={isMuted ? "取消静音" : "静音"}
                    >
                        {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
                    </button>
                </div>
            </div>
        </div>
      </div>
      
      {/* Modal ... */}
      {selectedConcept && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn" onClick={() => setSelectedConcept(null)}>
            <div 
                className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 relative transform transition-all scale-100 max-h-[90vh] overflow-y-auto custom-scrollbar" 
                onClick={e => e.stopPropagation()}
            >
                <button 
                    onClick={() => setSelectedConcept(null)}
                    className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-100 rounded-full transition-colors"
                >
                    <X size={20} />
                </button>
                
                <h3 className="text-xl font-bold text-slate-800 mb-4 flex items-center">
                    <BookOpen className="text-blue-600 mr-2" size={24} />
                    {selectedConcept.name}
                </h3>
                
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 text-slate-700 text-sm leading-relaxed mb-6">
                    {selectedConcept.explanation}
                    <div className="mt-3 flex justify-end">
                        <button 
                            onClick={() => speakText(selectedConcept.explanation)}
                            className="text-blue-600 text-xs font-semibold flex items-center hover:bg-blue-100 px-2 py-1 rounded transition-colors"
                        >
                            <Volume2 size={14} className="mr-1" /> 朗读解释
                        </button>
                    </div>
                </div>

                {selectedConcept.exercises && selectedConcept.exercises.length > 0 && (
                    <div className="border-t border-slate-100 pt-6">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center">
                                <BrainCircuit className="text-indigo-500 mr-2" size={20} />
                                <h4 className="font-bold text-slate-800">闯关练习</h4>
                                <span className="ml-2 px-2 py-0.5 bg-indigo-50 text-indigo-600 text-xs rounded-full font-medium">
                                    难度递增
                                </span>
                            </div>
                            <div className="flex space-x-1">
                                {[...Array(3)].map((_, i) => (
                                    <Star 
                                        key={i} 
                                        size={16} 
                                        className={i < completedExercises.size ? "text-yellow-400 fill-yellow-400" : "text-slate-200"} 
                                    />
                                ))}
                            </div>
                        </div>
                        
                        <div className="space-y-4">
                            {renderAdaptiveExercises(selectedConcept.exercises)}
                        </div>
                    </div>
                )}
                
                <div className="flex justify-end pt-6">
                    <button 
                        onClick={() => setSelectedConcept(null)}
                        className="px-6 py-2 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 font-bold text-sm transition-colors"
                    >
                        关闭
                    </button>
                </div>
            </div>
        </div>
      )}
    </div>
    </>
  );
};