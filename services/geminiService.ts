import { GoogleGenAI, Type, Schema } from "@google/genai";
import { MathSolution, HomeworkCorrection } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper to clean Markdown code blocks from JSON string
const cleanJson = (text: string): string => {
  if (!text) return "{}";
  // Remove ```json ... ``` or just ``` ... ``` wrapping
  return text.replace(/^```json\s*/, '').replace(/^```\s*/, '').replace(/\s*```$/, '').trim();
};

// --- SOLVER SCHEMA ---
const mathSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    problemTitle: { type: Type.STRING, description: "Identified math problem title (in Chinese)." },
    type: { type: Type.STRING, enum: ['GEOMETRY', 'ALGEBRA', 'GENERAL'], description: "The type of math problem." },
    finalAnswer: { type: Type.STRING, description: "The final answer (in Chinese)." },
    methods: {
      type: Type.ARRAY,
      description: "Provide at least 2 different solution methods if possible (e.g., 'Algebraic Method' and 'Graphical Method').",
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING, description: "Name of the method (e.g., '方法一：公式法')." },
          description: { type: Type.STRING, description: "Brief summary of this approach." },
          steps: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.INTEGER },
                title: { type: Type.STRING, description: "Step title (e.g., '设定变量' or '计算导数')." },
                summary: { type: Type.STRING, description: "A concise summary (10-20 words) of this step in Chinese." },
                explanation: { type: Type.STRING, description: "Detailed, conversational explanation of this step in Chinese. Use simple language suitable for children. Include rhetorical questions to guide thinking." },
                latex: { type: Type.STRING, description: "Mathematical expression for this step." },
                svgVisualization: { 
                  type: Type.STRING, 
                  description: "CRITICAL for GEOMETRY: Return a raw SVG string (viewBox='0 0 600 400'). Style it like a dark blackboard: stroke='white' stroke-width='2', fill='none' or transparent colors. IMPORTANT: Use <animate> or <set> tags to highlight the changes/action in THIS specific step (e.g., a line drawing itself using stroke-dasharray, or a shape flashing color). Use distinct colors (Yellow #FACC15, Blue #60A5FA, Pink #F472B6) for the active elements." 
                }
              },
              required: ["id", "title", "summary", "explanation"]
            }
          },
          graphData: {
            type: Type.ARRAY,
            description: "Generate 50-100 (x, y) points if this method implies a function/equation. Range approx -10 to 10. Empty if not applicable.",
            items: {
              type: Type.OBJECT,
              properties: {
                x: { type: Type.NUMBER },
                y: { type: Type.NUMBER }
              },
              required: ["x", "y"]
            }
          },
          graphLabel: { type: Type.STRING, description: "Label for the graph (e.g., 'y = x^2')." }
        },
        required: ["name", "steps"]
      }
    },
    relatedConcepts: {
      type: Type.ARRAY,
      description: "3 related mathematical concepts. For EACH concept, provide detailed explanation and practice exercises.",
      items: {
         type: Type.OBJECT,
         properties: {
            name: { type: Type.STRING, description: "Concept Name" },
            explanation: { type: Type.STRING, description: "Detailed definition/explanation of the concept. Include key formulas if applicable. Be comprehensive." },
            exercises: {
              type: Type.ARRAY,
              description: "Exactly 3 problems: 1 EASY (Foundation), 1 MEDIUM (Application), 1 HARD (Challenge).",
              items: {
                  type: Type.OBJECT,
                  properties: {
                      id: { type: Type.INTEGER },
                      difficulty: { type: Type.STRING, enum: ['EASY', 'MEDIUM', 'HARD'], description: "Difficulty level." },
                      question: { type: Type.STRING, description: "The practice problem question." },
                      hint: { type: Type.STRING, description: "A helpful hint." },
                      answer: { type: Type.STRING, description: "The correct answer." }
                  },
                  required: ["id", "difficulty", "question", "hint", "answer"]
              }
            }
         },
         required: ["name", "explanation", "exercises"]
      }
    }
  },
  required: ["problemTitle", "finalAnswer", "methods", "relatedConcepts"]
};

// --- HOMEWORK CORRECTION SCHEMA ---
const correctionSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING, description: "Overall teacher comment on the homework (in Chinese). Be encouraging but point out general bad habits if any." },
    score: { type: Type.INTEGER, description: "Estimated score from 0 to 100 based on accuracy." },
    items: {
      type: Type.ARRAY,
      description: "List of all identified math problems in the image.",
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.INTEGER },
          questionText: { type: Type.STRING, description: "The math question text identified." },
          studentAnswer: { type: Type.STRING, description: "The answer the student wrote." },
          isCorrect: { type: Type.BOOLEAN, description: "True if the student's answer is correct." },
          correctAnswer: { type: Type.STRING, description: "The correct answer (if user is wrong)." },
          explanation: { type: Type.STRING, description: "Brief explanation of why it is right or wrong." },
          errorType: { type: Type.STRING, description: "If incorrect, categorize the error using standard types: '计算错误', '概念错误', '符号错误', '单位错误', '审题错误', '书写不规范', '抄写错误'. If correct, leave empty or null." },
          boundingBox: {
             type: Type.ARRAY,
             description: "The bounding box of the problem area in the image, format [ymin, xmin, ymax, xmax] on a 0-1000 scale.",
             items: { type: Type.INTEGER }
          }
        },
        required: ["id", "questionText", "studentAnswer", "isCorrect", "correctAnswer", "explanation"]
      }
    }
  },
  required: ["summary", "score", "items"]
};

// --- SOLVE FUNCTION ---
export const solveMathProblem = async (prompt: string, imageBase64?: string): Promise<MathSolution> => {
  try {
    const parts: any[] = [];
    
    if (imageBase64) {
      parts.push({
        inlineData: {
          mimeType: "image/jpeg",
          data: imageBase64
        }
      });
    }

    parts.push({
      text: `You are a friendly, patient, and encouraging AI math teacher designed for Elementary and Junior High School students (ages 8-15).
      
      CRITICAL INSTRUCTIONS:
      1.  **VISUAL RECOGNITION (Symbol Accuracy)**:
          - If an image is provided, recognize mathematical symbols with extreme precision.
          - Distinguish variables (x, y) from operators (×, +).
          - Identify exponents ($x^2$), subscripts ($a_n$), roots, and fractions accurately.
          - Use mathematical context to correct any OCR ambiguities (e.g., if it looks like "2x+5=1s", it's likely "15").
      2.  **AUDIENCE & TONE**: 
          - Use simple, vivid, and warm language. Imagine you are explaining to a child.
          - Avoid complex academic jargon unless you explain it simply.
          - Be encouraging! (e.g., "Great! Now let's see what happens next.")
      3.  **STEP-BY-STEP**: 
          - Break the solution down into small, digestible steps. Do not skip logic.
          - **THINKING PROMPTS**: In your 'explanation', guide the student's thinking. Ask rhetorical questions like "What do you think we should do with this number? ... That's right! We need to move it." to give them a moment to think before revealing the answer.
      4.  **VISUALS**: 
          - For **GEOMETRY** problems, you MUST generate an 'svgVisualization' string for EACH step.
          - **Blackboard Theme**: Dark background (#0f172a), white chalk strokes.
          - **Animation**: Use SVG <animate> tags to DRAW the lines or move objects. This helps the child follow the logic visually.
      5.  **LANGUAGE**: All text content MUST be in **SIMPLIFIED CHINESE (简体中文)**.
      6.  **STRUCTURE**:
          - Provide multiple methods if helpful (e.g., Method 1: Drawing, Method 2: Calculation).
          - Include graph data for functions.
          - Provide 3 related concepts. For EACH concept, include **detailed explanations** (with formulas) and **3 adaptive practice exercises** (Easy, Medium, Hard).
      
      Problem Input: ${prompt}`
    });

    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: mathSchema,
        thinkingConfig: { thinkingBudget: 4096 }
      }
    });

    if (response.text) {
      return JSON.parse(cleanJson(response.text)) as MathSolution;
    }
    
    throw new Error("No response text generated");
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};

// --- CORRECTION FUNCTION ---
export const checkHomework = async (imageBase64: string, context: string): Promise<HomeworkCorrection> => {
  try {
    const parts: any[] = [
      {
        inlineData: {
          mimeType: "image/jpeg",
          data: imageBase64
        }
      },
      {
        text: `Role: Professional Math Teacher grading homework.
        Task: Analyze the image containing one or more math problems. 

        **CRITICAL OCR INSTRUCTIONS (High Precision Symbol Recognition):**
        - **Handwriting Analysis**: Recognize messy student handwriting carefully.
        - **Symbol Distinction**: 
          - Distinguish 'x' (variable) from '×' (multiplication) or '*'.
          - Distinguish '5' from 's', '2' from 'z', 'q' from '9', 'l' from '1'.
          - Identify decimal points vs multiplication dots.
        - **Structure**: Accurately capture fractions, exponents ($x^2$), roots ($\sqrt{x}$), and absolute values.
        - **Signs**: Pay close attention to negative signs (-). A missing negative sign is a major error.
        - **Contextual Correction**: Use mathematical logic to infer likely symbols if handwriting is ambiguous (e.g., in "3x + 4 = 1c", 'c' is likely '0' or '6' depending on context).

        **Grading Steps:**
        1. Identify each distinct problem and its **bounding box**.
        2. Read the Question.
        3. Read the Student's handwritten Answer.
        4. Calculate the actual correct answer.
        5. Compare and grade.
        6. **Categorize Errors**: If the answer is wrong, strictly classify the error into one of the following types:
           - '计算错误' (Calculation Error): Arithmetic mistakes, e.g., 2+2=5.
           - '概念错误' (Concept Error): Using wrong formula, logic, or principle.
           - '符号错误' (Sign/Symbol Error): **Crucial**: Positive/negative sign mistakes, using wrong operators.
           - '单位错误' (Unit Error): Missing or incorrect units.
           - '审题错误' (Reading Error): Misunderstood the question requirements.
           - '书写不规范' (Format Error): Unclear handwriting or non-standard notation.
           - '抄写错误' (Copying Error): Copied numbers from question incorrectly.
        
        Context provided by user: "${context}"
        
        Output Language: Simplified Chinese (简体中文).
        
        Note: If the image is blurry or unclear, do your best to guess or mark as "Unclear".
        Be strict on accuracy but kind in the comments.
        IMPORTANT: Return the bounding box [ymin, xmin, ymax, xmax] (0-1000 scale) for where the problem is located in the image.`
      }
    ];

    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: correctionSchema,
        thinkingConfig: { thinkingBudget: 4096 }
      }
    });

    if (response.text) {
      return JSON.parse(cleanJson(response.text)) as HomeworkCorrection;
    }
    
    throw new Error("No response text generated");
  } catch (error) {
    console.error("Gemini Grading Error:", error);
    throw error;
  }
};
