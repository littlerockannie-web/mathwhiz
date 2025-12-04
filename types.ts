
export interface GraphPoint {
  x: number;
  y: number;
}

export interface MathStep {
  id: number;
  title: string;
  summary: string; // Brief description
  explanation: string;
  latex?: string; // Optional LaTeX representation
  svgVisualization?: string; // SVG code string for this specific step (for geometry/visual proofs)
}

export interface PracticeProblem {
  id: number;
  question: string;
  hint: string;
  answer: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD'; // New field for adaptive difficulty
}

export interface Concept {
  name: string;
  explanation: string; // Detailed explanation for review
  exercises: PracticeProblem[]; // Specific exercises for this concept
}

export interface SolutionMethod {
  name: string; // e.g., "方法一：代入消元法"
  description: string; // Brief overview of this method
  steps: MathStep[];
  graphData?: GraphPoint[]; // Method-specific graph data
  graphLabel?: string;
}

export interface MathSolution {
  problemTitle: string;
  finalAnswer: string;
  methods: SolutionMethod[]; // Supports multiple ways to solve
  relatedConcepts: Concept[];
  type?: 'GEOMETRY' | 'ALGEBRA' | 'GENERAL'; // Hint for UI rendering
}

// --- NEW TYPES FOR HOMEWORK CORRECTION ---

export interface GradedItem {
  id: number;
  questionText: string; // The recognized question
  studentAnswer: string; // The recognized student answer
  isCorrect: boolean;
  correctAnswer: string; // The right answer (if wrong)
  explanation: string; // Brief reason why it's wrong or a "Great job" note
  errorType?: string; // e.g., "计算错误", "概念错误", "符号错误", "审题错误"
  boundingBox?: number[]; // [ymin, xmin, ymax, xmax] normalized to 1000
}

export interface HomeworkCorrection {
  summary: string; // Overall teacher comment (e.g., "整体做得不错，注意符号细节")
  score: number; // Estimated score (0-100)
  items: GradedItem[];
}

export enum LoadingState {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING',
  SOLVING = 'SOLVING',
  DRAWING = 'DRAWING',
  GRADING = 'GRADING', // New state
  COMPLETE = 'COMPLETE',
  ERROR = 'ERROR',
}

export type AppMode = 'SOLVER' | 'CORRECTION';
