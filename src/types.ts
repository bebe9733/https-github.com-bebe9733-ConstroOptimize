export interface DailyReport {
  id: string;
  date: string;
  workItems: string;
  manpower: number; // Number of workers
  equipment: string;
  materials: string;
  cost: number; // Daily cost in KRW
  progress: number; // Percentage 0-100
  issues: string;
}

export interface OptimizationAdvice {
  summary: string;
  durationOptimization: string;
  costOptimization: string;
  riskManagement: string;
}
