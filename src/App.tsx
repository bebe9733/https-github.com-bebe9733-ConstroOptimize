/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef } from 'react';
import * as XLSX from 'xlsx';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area
} from 'recharts';
import { 
  LayoutDashboard, 
  FileText, 
  TrendingUp, 
  AlertCircle, 
  Plus, 
  Calendar, 
  CreditCard,
  Zap,
  ChevronRight,
  Loader2
} from 'lucide-react';
import { DailyReport, OptimizationAdvice } from './types';
import { analyzeConstructionReports } from './services/geminiService';
import { RAW_REPORTS } from './data/constructionData';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const INITIAL_REPORTS: DailyReport[] = RAW_REPORTS.map((raw, index) => {
  const [date, manpower, issues] = raw;
  
  // Calculate progress linearly based on index
  const progress = Math.min(100, Math.round((index / (RAW_REPORTS.length - 1)) * 100));
  
  // Synthesize work items based on date
  let workItems = "일반 공정 진행";
  if (date.startsWith("2023-10")) workItems = "착공 및 부지 정리";
  else if (date.startsWith("2023-11")) workItems = "기초 토공사 및 배수공";
  else if (date.startsWith("2023-12")) workItems = "지하층 골조 공사";
  else if (date.startsWith("2024-01")) workItems = "지하층 벽체 거푸집 설치";
  else if (date.startsWith("2024-02")) workItems = "1층 골조 공사";
  else if (date.startsWith("2024-03")) workItems = "2층 골조 공사";
  else if (date.startsWith("2024-04")) workItems = "3층/4층 골조 공사";
  else if (date.startsWith("2024-05")) workItems = "최상층 지붕층 공사";
  else if (date.startsWith("2024-06")) workItems = "외부 마감 공사";
  else if (date.startsWith("2024-07")) workItems = "내부 수전 및 타일 공사";
  else if (date.startsWith("2024-08")) workItems = "내부 목공 및 도장 공사";
  else if (date.startsWith("2024-09")) workItems = "전기 및 조명 설치";
  else if (date.startsWith("2024-10")) workItems = "외부 조경 공사";
  else if (date.startsWith("2024-11")) workItems = "부대 토목 정리";
  else if (date.startsWith("2024-12")) workItems = "준공 청소 및 보완";
  else if (date.startsWith("2025-01")) workItems = "소방 및 승강기 검사";
  else if (date.startsWith("2025-02")) workItems = "자체 점검 및 보수";
  else if (date.startsWith("2025-03")) workItems = "준공 서류 정리";
  else if (date.startsWith("2025-04")) workItems = "최종 마감 확인";
  else if (date.startsWith("2025-05")) workItems = "현장 정리 및 준공";

  return {
    id: (index + 1).toString(),
    date,
    workItems,
    manpower,
    equipment: manpower > 0 ? "B/H 2대" : "없음",
    materials: manpower > 0 ? "현장 자재" : "없음",
    cost: manpower * 200000,
    progress,
    issues
  };
});

export default function App() {
  const [reports, setReports] = useState<DailyReport[]>(INITIAL_REPORTS);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [advice, setAdvice] = useState<OptimizationAdvice | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'reports' | 'optimization'>('dashboard');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const totalCost = useMemo(() => reports.reduce((sum, r) => sum + r.cost, 0), [reports]);
  const currentProgress = useMemo(() => reports.length > 0 ? reports[reports.length - 1].progress : 0, [reports]);
  const avgManpower = useMemo(() => reports.length > 0 ? Math.round(reports.reduce((sum, r) => sum + r.manpower, 0) / reports.length) : 0, [reports]);

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    const result = await analyzeConstructionReports(reports);
    setAdvice(result);
    setIsAnalyzing(false);
    setActiveTab('optimization');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: 'binary' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws);

      // Map Excel data to DailyReport structure
      // Assuming columns: Date, WorkItems, Manpower, Equipment, Materials, Cost, Progress, Issues
      const mappedReports: DailyReport[] = data.map((row: any, index) => {
        let dateStr = row.Date || row['날짜'] || '';
        
        // Handle Excel date serial numbers
        if (typeof dateStr === 'number') {
          const date = new Date((dateStr - 25569) * 86400 * 1000);
          dateStr = date.toISOString().split('T')[0];
        }

        return {
          id: `upload-${Date.now()}-${index}`,
          date: dateStr,
          workItems: row.WorkItems || row['작업내용'] || '',
          manpower: Number(row.Manpower || row['투입인원'] || 0),
          equipment: row.Equipment || row['장비'] || '',
          materials: row.Materials || row['자재'] || '',
          cost: Number(row.Cost || row['비용'] || 0),
          progress: Number(row.Progress || row['공정률'] || 0),
          issues: row.Issues || row['특이사항'] || '없음',
        };
      });

      if (mappedReports.length > 0) {
        setReports(mappedReports);
        alert(`${mappedReports.length}개의 데이터를 성공적으로 불러왔습니다.`);
      } else {
        alert('유효한 데이터를 찾을 수 없습니다. 엑셀 파일의 컬럼명을 확인해 주세요.');
      }
    };
    reader.readAsBinaryString(file);
  };

  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans selection:bg-[#141414] selection:text-[#E4E3E0]">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-64 border-r border-[#141414] bg-[#E4E3E0] z-20 hidden md:block">
        <div className="p-8 border-b border-[#141414]">
          <h1 className="font-serif italic text-2xl tracking-tight">ConstroOptimize</h1>
          <p className="text-[10px] uppercase tracking-widest opacity-50 mt-1">Construction Optimization v1.0</p>
        </div>
        
        <nav className="mt-8 px-4 space-y-2">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 text-xs uppercase tracking-widest transition-all",
              activeTab === 'dashboard' ? "bg-[#141414] text-[#E4E3E0]" : "hover:bg-[#141414]/5"
            )}
          >
            <LayoutDashboard size={16} /> Dashboard
          </button>
          <button 
            onClick={() => setActiveTab('reports')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 text-xs uppercase tracking-widest transition-all",
              activeTab === 'reports' ? "bg-[#141414] text-[#E4E3E0]" : "hover:bg-[#141414]/5"
            )}
          >
            <FileText size={16} /> Daily Reports
          </button>
          <button 
            onClick={() => setActiveTab('optimization')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 text-xs uppercase tracking-widest transition-all",
              activeTab === 'optimization' ? "bg-[#141414] text-[#E4E3E0]" : "hover:bg-[#141414]/5"
            )}
          >
            <Zap size={16} /> AI Optimization
          </button>
        </nav>

        <div className="absolute bottom-8 left-8 right-8">
          <button 
            onClick={handleAnalyze}
            disabled={isAnalyzing}
            className="w-full bg-[#141414] text-[#E4E3E0] py-4 text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {isAnalyzing ? <Loader2 className="animate-spin" size={14} /> : <Zap size={14} />}
            Run Analysis
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="md:ml-64 p-8">
        {/* Header Stats */}
        <header className="grid grid-cols-1 sm:grid-cols-3 gap-8 mb-12 border-b border-[#141414] pb-8">
          <div>
            <p className="font-serif italic text-[11px] uppercase opacity-50 mb-2">Total Accumulated Cost</p>
            <h2 className="text-4xl font-mono tracking-tighter">₩{(totalCost / 1000000).toFixed(1)}M</h2>
          </div>
          <div>
            <p className="font-serif italic text-[11px] uppercase opacity-50 mb-2">Current Progress</p>
            <h2 className="text-4xl font-mono tracking-tighter">{currentProgress}%</h2>
          </div>
          <div>
            <p className="font-serif italic text-[11px] uppercase opacity-50 mb-2">Avg. Daily Manpower</p>
            <h2 className="text-4xl font-mono tracking-tighter">{avgManpower} <span className="text-sm">persons</span></h2>
          </div>
        </header>

        {activeTab === 'dashboard' && (
          <div className="space-y-12">
            <section>
              <h3 className="font-serif italic text-lg mb-6 flex items-center gap-2">
                <TrendingUp size={20} /> Progress & Cost Trends
              </h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="h-80 border border-[#141414] p-6 bg-white/50">
                  <p className="text-[10px] uppercase tracking-widest mb-4 opacity-50">Cumulative Progress (%)</p>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={reports}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#141414" strokeOpacity={0.1} />
                      <XAxis dataKey="date" hide />
                      <YAxis hide />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#141414', color: '#E4E3E0', border: 'none', borderRadius: 0 }}
                        itemStyle={{ color: '#E4E3E0' }}
                      />
                      <Area type="monotone" dataKey="progress" stroke="#141414" fill="#141414" fillOpacity={0.1} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <div className="h-80 border border-[#141414] p-6 bg-white/50">
                  <p className="text-[10px] uppercase tracking-widest mb-4 opacity-50">Daily Cost (KRW)</p>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={reports}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#141414" strokeOpacity={0.1} />
                      <XAxis dataKey="date" hide />
                      <YAxis hide />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#141414', color: '#E4E3E0', border: 'none', borderRadius: 0 }}
                        itemStyle={{ color: '#E4E3E0' }}
                      />
                      <Bar dataKey="cost" fill="#141414" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="border border-[#141414] p-8">
                <h4 className="font-serif italic text-md mb-4">Recent Issues</h4>
                <div className="space-y-4">
                  {reports.filter(r => r.issues !== '없음').slice(-3).map(r => (
                    <div key={r.id} className="flex gap-4 items-start border-b border-[#141414]/10 pb-4">
                      <AlertCircle className="text-red-600 shrink-0 mt-1" size={16} />
                      <div>
                        <p className="text-[10px] uppercase tracking-widest opacity-50">{r.date}</p>
                        <p className="text-sm">{r.issues}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="border border-[#141414] p-8 bg-[#141414] text-[#E4E3E0]">
                <h4 className="font-serif italic text-md mb-4">AI Insight Preview</h4>
                {advice ? (
                  <p className="text-sm leading-relaxed opacity-80 italic">
                    "{advice.summary.slice(0, 150)}..."
                  </p>
                ) : (
                  <p className="text-sm opacity-50">Run AI Analysis to get optimization insights based on your daily reports.</p>
                )}
                <button 
                  onClick={() => setActiveTab('optimization')}
                  className="mt-6 text-[10px] uppercase tracking-widest flex items-center gap-2 hover:gap-4 transition-all"
                >
                  View Full Analysis <ChevronRight size={12} />
                </button>
              </div>
            </section>
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="space-y-8">
            <div className="flex justify-between items-end">
              <h3 className="font-serif italic text-lg">Daily Construction Reports</h3>
              <div className="flex gap-4">
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept=".xlsx, .xls" 
                  onChange={handleFileUpload}
                />
                <button 
                  onClick={triggerFileUpload}
                  className="border border-[#141414] px-4 py-2 text-[10px] uppercase tracking-widest flex items-center gap-2 hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors"
                >
                  <FileText size={14} /> Import Excel
                </button>
                <button className="bg-[#141414] text-[#E4E3E0] px-4 py-2 text-[10px] uppercase tracking-widest flex items-center gap-2">
                  <Plus size={14} /> Add New Report
                </button>
              </div>
            </div>
            
            <div className="overflow-x-auto border border-[#141414]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#141414] bg-[#141414]/5">
                    <th className="p-4 font-serif italic text-[11px] uppercase opacity-50">Date</th>
                    <th className="p-4 font-serif italic text-[11px] uppercase opacity-50">Work Items</th>
                    <th className="p-4 font-serif italic text-[11px] uppercase opacity-50">Manpower</th>
                    <th className="p-4 font-serif italic text-[11px] uppercase opacity-50">Cost (KRW)</th>
                    <th className="p-4 font-serif italic text-[11px] uppercase opacity-50">Progress</th>
                  </tr>
                </thead>
                <tbody>
                  {reports.map((report) => (
                    <tr key={report.id} className="border-b border-[#141414] hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors group cursor-pointer">
                      <td className="p-4 font-mono text-xs">{report.date}</td>
                      <td className="p-4 text-sm">{report.workItems}</td>
                      <td className="p-4 font-mono text-xs">{report.manpower}</td>
                      <td className="p-4 font-mono text-xs">{report.cost.toLocaleString()}</td>
                      <td className="p-4 font-mono text-xs">{report.progress}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'optimization' && (
          <div className="max-w-4xl space-y-12">
            <div className="flex justify-between items-center border-b border-[#141414] pb-4">
              <h3 className="font-serif italic text-2xl">AI Optimization Strategy</h3>
              <button 
                onClick={handleAnalyze}
                disabled={isAnalyzing}
                className="text-[10px] uppercase tracking-widest flex items-center gap-2 hover:underline disabled:opacity-50"
              >
                {isAnalyzing ? "Analyzing..." : "Refresh Analysis"}
              </button>
            </div>

            {!advice && !isAnalyzing && (
              <div className="py-20 text-center border border-dashed border-[#141414]/30">
                <Zap className="mx-auto mb-4 opacity-20" size={48} />
                <p className="text-sm opacity-50">No analysis data available. Click 'Run Analysis' to start.</p>
              </div>
            )}

            {isAnalyzing && (
              <div className="py-20 text-center">
                <Loader2 className="mx-auto mb-4 animate-spin opacity-50" size={48} />
                <p className="font-serif italic text-lg">Gemini is analyzing your construction data...</p>
                <p className="text-[10px] uppercase tracking-widest opacity-50 mt-2">Optimizing duration and cost</p>
              </div>
            )}

            {advice && !isAnalyzing && (
              <div className="grid grid-cols-1 gap-12">
                <section className="bg-white p-8 border border-[#141414] shadow-[8px_8px_0px_0px_rgba(20,20,20,1)]">
                  <h4 className="font-serif italic text-xl mb-4 border-b border-[#141414] pb-2">Status Summary</h4>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{advice.summary}</p>
                </section>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <section className="border border-[#141414] p-8">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-8 h-8 bg-[#141414] text-[#E4E3E0] flex items-center justify-center rounded-full">
                        <Calendar size={16} />
                      </div>
                      <h4 className="font-serif italic text-lg">Duration Optimization</h4>
                    </div>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap opacity-80">{advice.durationOptimization}</p>
                  </section>

                  <section className="border border-[#141414] p-8">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-8 h-8 bg-[#141414] text-[#E4E3E0] flex items-center justify-center rounded-full">
                        <CreditCard size={16} />
                      </div>
                      <h4 className="font-serif italic text-lg">Cost Optimization</h4>
                    </div>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap opacity-80">{advice.costOptimization}</p>
                  </section>
                </div>

                <section className="border border-[#141414] p-8 bg-red-50">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-8 h-8 bg-red-600 text-white flex items-center justify-center rounded-full shadow-lg">
                      <AlertCircle size={16} />
                    </div>
                    <h4 className="font-serif italic text-lg text-red-900">Risk Management</h4>
                  </div>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap text-red-800">{advice.riskManagement}</p>
                </section>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Mobile Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-[#E4E3E0] border-t border-[#141414] flex justify-around p-4 z-30">
        <button onClick={() => setActiveTab('dashboard')} className={cn("p-2", activeTab === 'dashboard' && "bg-[#141414] text-[#E4E3E0]")}><LayoutDashboard size={20} /></button>
        <button onClick={() => setActiveTab('reports')} className={cn("p-2", activeTab === 'reports' && "bg-[#141414] text-[#E4E3E0]")}><FileText size={20} /></button>
        <button onClick={() => setActiveTab('optimization')} className={cn("p-2", activeTab === 'optimization' && "bg-[#141414] text-[#E4E3E0]")}><Zap size={20} /></button>
      </nav>
    </div>
  );
}
