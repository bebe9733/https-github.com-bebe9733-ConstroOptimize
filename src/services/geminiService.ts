import { GoogleGenAI } from "@google/genai";
import { DailyReport, OptimizationAdvice } from "../types";

let aiClient: GoogleGenAI | null = null;

function getAiClient() {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not defined. Please set it in your environment variables.");
    }
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

export async function analyzeConstructionReports(reports: DailyReport[]): Promise<OptimizationAdvice> {
  try {
    const ai = getAiClient();
    const reportsSummary = reports.map(r => 
      `Date: ${r.date}, Work: ${r.workItems}, Manpower: ${r.manpower}, Cost: ${r.cost}, Progress: ${r.progress}%, Issues: ${r.issues}`
    ).join("\n");

    const prompt = `
      You are a professional construction project manager and optimization expert.
      Analyze the following daily construction reports and provide optimization strategies for duration and cost.
      
      Reports:
      ${reportsSummary}
      
      Return the analysis in JSON format with the following keys:
      - summary: A brief overview of the current project status.
      - durationOptimization: Specific advice to shorten the construction period.
      - costOptimization: Specific advice to reduce unnecessary costs.
      - riskManagement: Potential risks identified and mitigation plans.
      
      The response must be valid JSON.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    return JSON.parse(response.text || "{}") as OptimizationAdvice;
  } catch (error) {
    console.error("Gemini analysis failed:", error);
    const errorMessage = error instanceof Error ? error.message : "분석 중 오류가 발생했습니다.";
    return {
      summary: errorMessage.includes("GEMINI_API_KEY") ? "API 키 설정이 필요합니다." : "분석 중 오류가 발생했습니다.",
      durationOptimization: "Vercel 설정에서 GEMINI_API_KEY를 확인해 주세요.",
      costOptimization: "데이터를 확인해 주세요.",
      riskManagement: "데이터를 확인해 주세요."
    };
  }
}
