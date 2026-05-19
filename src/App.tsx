/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area,
  ReferenceLine,
  ReferenceArea,
  Label,
  Legend
} from 'recharts';

const ReferenceAreaAny = ReferenceArea as any;

import { 
  LayoutDashboard, 
  Settings, 
  Bell, 
  User, 
  ChevronDown, 
  Plus, 
  Edit2, 
  Trash2, 
  RefreshCw, 
  Zap,
  Calendar,
  Clock,
  Info,
  ArrowRight,
  Menu,
  Database,
  BarChart3,
  FileText,
  ShieldCheck,
  Search,
  Lock,
  X
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---

interface PricePoint {
  time: string;
  price: number; // for legacy/simple view if needed
  predictedPrice?: number;
  settlementPrice?: number;
  type: 'Peak' | 'High' | 'Normal' | 'Low' | 'DeepLow';
}

interface PriceConfig {
  id: string;
  dateRange: string;
  updateTime: string;
  intervals: {
    timeRange: string;
    type: string;
    price: number;
  }[];
}

// --- Mock Data Generators ---

const generateIntervalData = (intervalMinutes: number = 30): PricePoint[] => {
  const data: PricePoint[] = [];
  const steps = (24 * 60) / intervalMinutes;
  
  for (let i = 0; i < steps; i++) {
    const totalMinutes = i * intervalMinutes;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    const timeStr = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    
    // Base price
    let basePrice = 0.6;
    let type: PricePoint['type'] = 'Normal';

    if (hours >= 0 && hours < 6) {
      basePrice = 0.28;
      type = 'Low';
    } else if (hours >= 6 && hours < 8) {
      basePrice = 0.65;
      type = 'Normal';
    } else if (hours >= 8 && hours < 11) {
      basePrice = 1.05;
      type = 'High';
    } else if (hours >= 11 && hours < 14) {
      basePrice = 0.18;
      type = 'DeepLow';
    } else if (hours >= 14 && hours < 16) {
      basePrice = 0.65;
      type = 'Normal';
    } else if (hours >= 16 && hours < 19) {
      basePrice = 1.21;
      type = 'Peak';
    } else if (hours >= 19 && hours < 22) {
      basePrice = 1.05;
      type = 'High';
    } else {
      basePrice = 0.65;
      type = 'Normal';
    }

    const predicted = basePrice + (Math.random() - 0.5) * 0.1;
    const settlement = predicted + (Math.random() - 0.5) * 0.05;

    data.push({ 
      time: timeStr, 
      price: Number(predicted.toFixed(4)), // fallback
      predictedPrice: Number(predicted.toFixed(4)),
      settlementPrice: Number(settlement.toFixed(4)),
      type 
    });
  }
  return data;
};

const MOCK_CONFIGS: PriceConfig[] = [
  {
    id: '1',
    dateRange: '2026-02-01 ~ 2026-02-28',
    updateTime: '2026-02-02 09:59:43',
    intervals: [
      { timeRange: '16:00~19:00', type: '尖峰', price: 1.1629 },
      { timeRange: '07:00~09:00、19:00~21:00', type: '高峰', price: 1.0086 },
      { timeRange: '00:00~02:00、06:00~07:00、09:00~10:00、15:00~16:00、21:00~24:00', type: '平段', price: 0.6480 },
      { timeRange: '02:00~06:00、10:00~11:00、14:00~15:00', type: '低谷', price: 0.2876 },
      { timeRange: '11:00~14:00', type: '深谷', price: 0.1846 },
    ]
  },
  {
    id: '2',
    dateRange: '2026-01-01 ~ 2026-01-31',
    updateTime: '2025-12-31 14:19:43',
    intervals: [
      { timeRange: '16:00~19:00', type: '尖峰', price: 1.2023 },
      { timeRange: '07:00~09:00、19:00~21:00', type: '高峰', price: 1.0407 },
      { timeRange: '00:00~02:00、06:00~07:00、09:00~10:00、15:00~16:00、21:00~24:00', type: '平段', price: 0.6638 },
      { timeRange: '02:00~06:00、10:00~11:00、14:00~15:00', type: '低谷', price: 0.2870 },
      { timeRange: '11:00~14:00', type: '深谷', price: 0.1793 },
    ]
  }
];

// --- Components ---

const SidebarItem = ({ icon: Icon, label, active, children }: { icon: any, label: string, active?: boolean, children?: React.ReactNode }) => (
  <div className="mb-1">
    <button className={cn(
      "w-full flex items-center justify-between px-4 py-2.5 text-sm font-medium transition-colors rounded-lg group",
      active ? "bg-emerald-500/10 text-emerald-500" : "text-slate-400 hover:text-white hover:bg-slate-800"
    )}>
      <div className="flex items-center gap-3">
        <Icon size={18} className={active ? "text-emerald-500" : "text-slate-400 group-hover:text-white"} />
        <span>{label}</span>
      </div>
      {children && <ChevronDown size={14} className="opacity-50" />}
    </button>
    {active && children && (
      <div className="mt-1 ml-4 border-l border-slate-700 pl-4 space-y-1">
        {children}
      </div>
    )}
  </div>
);

const SubItem = ({ label, active }: { label: string, active?: boolean }) => (
  <button className={cn(
    "w-full text-left px-3 py-2 text-xs rounded-md transition-colors",
    active ? "bg-emerald-500 text-white" : "text-slate-500 hover:text-slate-300 hover:bg-slate-800"
  )}>
    {label}
  </button>
);

export default function App() {
  const [activeConfigTab, setActiveConfigTab] = useState<'grid' | 'pv'>('grid');
  const [activeHeaderTab, setActiveHeaderTab] = useState('price');
  
  const [isAutoSyncFixed, setIsAutoSyncFixed] = useState(true);
  const [useDynamicPrice, setUseDynamicPrice] = useState(true);
  const [usePvDynamicPrice, setUsePvDynamicPrice] = useState(true);
  const [interval, setInterval] = useState<5 | 15 | 30 | 60>(30);
  const [pvInterval, setPvInterval] = useState<5 | 15 | 30 | 60>(30);
  const [selectedDate, setSelectedDate] = useState('2026-03-03');
  const [pvSelectedDate, setPvSelectedDate] = useState('2026-03-03');
  
  const handleToggleDynamicPrice = () => {
    setUseDynamicPrice(!useDynamicPrice);
  };

  const handleTogglePvDynamicPrice = () => {
    setUsePvDynamicPrice(!usePvDynamicPrice);
  };
  
  // Note: Reference areas for peak/valley background removed as requested

  
  // Static fixed price data for the chart when dynamic is off
  const fixedPriceData = useMemo(() => {
    const data: PricePoint[] = [];
    const steps = (24 * 60) / interval;
    for (let i = 0; i < steps; i++) {
      const totalMinutes = i * interval;
      const hours = Math.floor(totalMinutes / 60);
      const mins = totalMinutes % 60;
      const timeStr = `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
      
      let price = 0.6480;
      let type: PricePoint['type'] = 'Normal';

      if (hours >= 16 && hours < 19) { price = 1.1629; type = 'Peak'; }
      else if ((hours >= 7 && hours < 9) || (hours >= 19 && hours < 21)) { price = 1.0086; type = 'High'; }
      else if ((hours >= 2 && hours < 6) || (hours >= 10 && hours < 11) || (hours >= 14 && hours < 15)) { price = 0.2876; type = 'Low'; }
      else if (hours >= 11 && hours < 14) { price = 0.1846; type = 'DeepLow'; }
      
      data.push({ time: timeStr, price, type });
    }
    return data;
  }, [interval]);

  // Dynamic price data with fluctuations
  const dynamicPriceData = useMemo(() => generateIntervalData(interval), [interval, selectedDate]);
  const pvDynamicPriceData = useMemo(() => generateIntervalData(pvInterval), [pvInterval, pvSelectedDate]);

  const chartData = useMemo(() => {
    return useDynamicPrice ? dynamicPriceData : fixedPriceData;
  }, [useDynamicPrice, dynamicPriceData, fixedPriceData]);

  const pvChartData = useMemo(() => {
    // For PV, fixed price is just one value, so we show dynamic as trend always
    return pvDynamicPriceData;
  }, [pvDynamicPriceData]);



  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      
      return (
        <div className="bg-white p-3 border border-slate-200 shadow-xl rounded-lg text-xs">
          <p className="font-bold text-slate-900 mb-2 flex items-center gap-2">
            <Clock size={12} /> {label}
          </p>
          <div className="space-y-2">
            {data.predictedPrice !== undefined && (
              <p className="flex justify-between gap-6">
                <span className="text-slate-500">预测电价:</span>
                <span className="font-mono font-bold text-blue-500">¥{data.predictedPrice.toFixed(4)}</span>
              </p>
            )}
            {data.settlementPrice !== undefined && (
              <p className="flex justify-between gap-6">
                <span className="text-slate-500">结算电价:</span>
                <span className="font-mono font-bold text-emerald-600">¥{data.settlementPrice.toFixed(4)}</span>
              </p>
            )}
            {!data.predictedPrice && data.price && (
               <p className="flex justify-between gap-6">
                <span className="text-slate-500">执行电价:</span>
                <span className="font-mono font-bold text-slate-900">¥{data.price.toFixed(4)}</span>
              </p>
            )}
            <p className="text-[10px] text-slate-400 mt-1 pt-1 border-t border-slate-100 italic">
              {useDynamicPrice ? "市场化实时估算" : "标准固定分时"}
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="flex h-screen bg-slate-50 font-sans overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-[#1e293b] text-slate-300 flex flex-col shrink-0">
        <div className="p-6 flex items-center gap-2 border-b border-slate-800">
          <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center text-white font-bold">T</div>
          <span className="text-lg font-bold tracking-tight text-white">TrinaStorage</span>
          <span className="text-[10px] bg-slate-700 px-1.5 py-0.5 rounded text-slate-400">智能微网</span>
        </div>
        
        <nav className="flex-1 overflow-y-auto p-4 custom-scrollbar">
          <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-4 px-2">主导航</div>
          
          <SidebarItem icon={LayoutDashboard} label="微网总览" />
          <SidebarItem icon={BarChart3} label="监控中心" />
          <SidebarItem icon={Bell} label="报警管理" />
          <SidebarItem icon={Database} label="统计报表" />
          <SidebarItem icon={ShieldCheck} label="策略管理" />
          <SidebarItem icon={Settings} label="微网管理" active>
            <SubItem label="站点管理" />
            <SubItem label="设备管理" />
            <SubItem label="拓扑管理" />
            <SubItem label="电价配置" active />
            <SubItem label="指标配置" />
          </SidebarItem>
          <SidebarItem icon={FileText} label="系统日志" />
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer">
            <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center">
              <User size={16} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-white truncate">Admin User</p>
              <p className="text-[10px] text-slate-500 truncate">System Administrator</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-4">
            <button className="p-2 hover:bg-slate-100 rounded-lg lg:hidden">
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500 font-medium">
              智能微网
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="搜索站点或设备..." 
                className="pl-10 pr-4 py-1.5 bg-slate-100 border-transparent focus:bg-white focus:border-emerald-500 rounded-full text-sm w-64 transition-all outline-none border"
              />
            </div>
            <div className="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              1#站
              <ChevronDown size={14} />
            </div>
            <button className="p-2 text-slate-400 hover:text-slate-600 relative">
              <Bell size={20} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
            <div className="h-8 w-[1px] bg-slate-200"></div>
            <button className="bg-purple-600 text-white px-4 py-1.5 rounded-md text-sm font-bold hover:bg-purple-700 transition-colors">
              易立
            </button>
          </div>
        </header>

        {/* Top Navbar Tabs */}
        <div className="bg-white border-b border-slate-200 px-8 flex items-center justify-between shrink-0">
          <div className="flex items-center">
            {[
              { id: 'overview', label: '运行概览' },
              { id: 'usage', label: '电量报表' },
              { id: 'revenue', label: '收益报表' },
              { id: 'strategy', label: '策略监控' },
              { id: 'price', label: '电价配置', removable: true },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveHeaderTab(tab.id)}
                className={cn(
                  "px-4 py-3 text-xs font-medium transition-all relative border-b-2 flex items-center gap-2",
                  activeHeaderTab === tab.id 
                    ? "text-emerald-500 border-emerald-500 bg-emerald-50/30" 
                    : "text-slate-500 border-transparent hover:text-slate-700 hover:bg-slate-50"
                )}
              >
                {tab.label}
                {tab.removable && <X size={12} className="text-slate-400 hover:text-slate-600" />}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-2 text-slate-500 bg-slate-100 px-3 py-1 rounded-md">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              1#站
              <ChevronDown size={12} />
            </div>
            <button className="p-1 text-slate-400 hover:bg-slate-100 rounded">
              <RefreshCw size={14} />
            </button>
            <button className="p-1 text-slate-400 hover:bg-slate-100 rounded">
              <ChevronDown size={14} />
            </button>
          </div>
        </div>

        {/* Dashboard Content */}
        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
          <div className="max-w-[1600px] mx-auto space-y-4">
            
            {/* Sub Tabs Section */}
            <div className="flex items-center gap-8 border-b border-slate-200 pb-px mb-4">
              <button 
                onClick={() => setActiveConfigTab('grid')}
                className={cn(
                  "pb-2 text-sm font-bold transition-all relative",
                  activeConfigTab === 'grid' ? "text-slate-900" : "text-slate-400 hover:text-slate-600"
                )}
              >
                电网购电
                {activeConfigTab === 'grid' && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-emerald-500 rounded-full" />}
              </button>
              <button 
                onClick={() => setActiveConfigTab('pv')}
                className={cn(
                  "pb-2 text-sm font-bold transition-all relative",
                  activeConfigTab === 'pv' ? "text-slate-900" : "text-slate-400 hover:text-slate-600"
                )}
              >
                光伏售电
                {activeConfigTab === 'pv' && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-emerald-500 rounded-full" />}
              </button>
            </div>

            {activeConfigTab === 'grid' ? (
              <div className="space-y-4">
                {/* Grid Price Chart */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Chart Card */}
                  <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
                    <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                          <Zap size={18} />
                        </div>
                        <h3 className="font-bold text-slate-900 text-sm">24小时电价趋势</h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-2 bg-slate-50 px-2 py-1 rounded border border-slate-200">
                          <Calendar size={12} className="text-slate-400" />
                          <input 
                            type="date" 
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            className="bg-transparent text-[10px] font-medium text-slate-600 outline-none cursor-pointer"
                          />
                        </div>
                        <div className="flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200">
                          <button 
                            onClick={() => setUseDynamicPrice(false)}
                            className={cn(
                              "px-3 py-1 text-[10px] font-bold rounded-md transition-all",
                              !useDynamicPrice ? "bg-white text-emerald-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
                            )}
                          >
                            固定分时
                          </button>
                          <button 
                            onClick={() => setUseDynamicPrice(true)}
                            className={cn(
                              "px-3 py-1 text-[10px] font-bold rounded-md transition-all",
                              useDynamicPrice ? "bg-white text-emerald-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
                            )}
                          >
                            市场化电价
                          </button>
                        </div>
                        {useDynamicPrice && (
                          <div className="flex items-center gap-1 bg-slate-50 px-2 py-1 rounded border border-slate-200">
                             <span className="text-[10px] font-bold text-emerald-600">30m</span>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex-1 p-4 min-h-[340px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <defs>
                            <linearGradient id="colorSettlement" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                              <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                            </linearGradient>
                            <linearGradient id="colorPredicted" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.05}/>
                              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis 
                            dataKey="time" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fill: '#94a3b8', fontSize: 10 }}
                            interval={interval === 30 ? 3 : 7}
                          />
                          <YAxis 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fill: '#94a3b8', fontSize: 10 }}
                            tickFormatter={(val) => `¥${val.toFixed(1)}`}
                          />
                          <Tooltip content={<CustomTooltip />} />
                          <Legend 
                            verticalAlign="top" 
                            align="right" 
                            iconType="plainline"
                            wrapperStyle={{ 
                              paddingBottom: '10px', 
                              fontSize: '10px', 
                              fontWeight: '600',
                              color: '#64748b'
                            }}
                          />
                          
                          {useDynamicPrice ? (
                            <>
                              <Area 
                                type="monotone" 
                                dataKey="predictedPrice" 
                                stroke="#3b82f6" 
                                strokeWidth={2}
                                strokeDasharray="5 5"
                                fillOpacity={1} 
                                fill="url(#colorPredicted)" 
                                name="预测电价"
                              />
                              <Area 
                                type="monotone" 
                                dataKey="settlementPrice" 
                                stroke="#10b981" 
                                strokeWidth={3}
                                fillOpacity={1} 
                                fill="url(#colorSettlement)" 
                                name="实际结算电价"
                              />
                            </>
                          ) : (
                            <Area 
                              type="stepAfter" 
                              dataKey="price" 
                              stroke="#64748b" 
                              strokeWidth={3}
                              fillOpacity={1} 
                              fill="url(#colorPredicted)" 
                              name="固定分时电价"
                            />
                          )}
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Legend removed as requested */}
                  </div>

                  {/* Stats / Info Card */}
                  <div className="space-y-6">
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm h-full flex flex-col justify-between">
                      <h4 className="text-sm font-bold text-slate-900 mb-2 flex items-center gap-2">
                        <Info size={16} className="text-emerald-500" />
                        当前价格详情
                      </h4>
                      <div className="flex-1 flex flex-col justify-center space-y-6 py-4">
                        <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                          <div className="flex flex-col">
                            <span className="text-xs text-slate-500">当前时段价格</span>
                            <span className="text-[10px] text-slate-400 font-medium font-mono text-nowrap">16:00 - 19:00</span>
                          </div>
                          <span className="text-xl font-mono font-bold text-emerald-600">¥1.1629</span>
                        </div>
                        <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                          <div className="flex flex-col max-w-[60%]">
                            <span className="text-xs text-slate-500">今日最高价</span>
                            <div className="flex flex-wrap gap-x-2 leading-tight">
                              <span className="text-[10px] text-slate-400 font-medium font-mono">16:00-19:00</span>
                              <span className="text-[10px] text-slate-400 font-medium font-mono">20:00-21:00</span>
                            </div>
                          </div>
                          <span className="text-sm font-mono font-bold text-red-500">¥1.2140</span>
                        </div>
                        <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                          <div className="flex flex-col max-w-[60%]">
                            <span className="text-xs text-slate-500">今日最低价</span>
                            <div className="flex flex-wrap gap-x-2 leading-tight">
                              <span className="text-[10px] text-slate-400 font-medium font-mono">02:00-06:00</span>
                              <span className="text-[10px] text-slate-400 font-medium font-mono">11:00-14:00</span>
                            </div>
                          </div>
                          <span className="text-sm font-mono font-bold text-purple-500">¥0.1846</span>
                        </div>
                      </div>
                      <div className="pt-4 border-t border-slate-100 shrink-0">
                          <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                            <Database size={12} />
                            数据来源
                          </div>
                          <p className="text-[10px] text-slate-500 leading-relaxed">
                            数据同步自第三方电力交易平台。固定分时电价由系统策略自动维护，市场化电价实时更新。
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                {/* Table Section */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-900">固定分时电价</h2>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-400 flex items-center gap-1">
                          <Info size={14} /> 自动同步电价
                        </span>
                        <button 
                          onClick={() => setIsAutoSyncFixed(!isAutoSyncFixed)}
                          className={cn(
                            "w-8 h-3.5 rounded-full transition-colors relative",
                            isAutoSyncFixed ? "bg-emerald-500" : "bg-slate-300"
                          )}
                        >
                          <div className={cn(
                            "absolute top-0.5 w-2.5 h-2.5 bg-white rounded-full transition-all",
                            isAutoSyncFixed ? "left-5" : "left-0.5"
                          )} />
                        </button>
                      </div>
                      <button className="px-3 py-1.5 bg-emerald-500 text-white rounded text-[11px] font-medium hover:bg-emerald-600 transition-all shadow-sm">
                        电价类型配置
                      </button>
                      <button className="px-3 py-1.5 bg-emerald-500 text-white rounded text-[11px] font-medium hover:bg-emerald-600 transition-all flex items-center gap-1 shadow-sm">
                        <Plus size={14} /> 新增电价配置
                      </button>
                    </div>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden min-h-[400px]">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/80 border-b border-slate-200">
                          <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">适用日期</th>
                          <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">适用时段</th>
                          <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">电价类型</th>
                          <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">电价 (元/度)</th>
                          <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">更新时间</th>
                          <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-right">操作</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {MOCK_CONFIGS.map((config) => (
                          <React.Fragment key={config.id}>
                            {config.intervals.map((interval, idx) => (
                              <tr key={`${config.id}-${idx}`} className="group hover:bg-slate-50/50 transition-colors">
                                {idx === 0 && (
                                  <td className="px-6 py-4 text-xs font-medium text-slate-600 align-top font-mono border-r border-slate-100" rowSpan={config.intervals.length}>
                                    {config.dateRange}
                                  </td>
                                )}
                                <td className="px-6 py-4 text-xs text-slate-500 font-mono">
                                  {interval.timeRange}
                                </td>
                                <td className="px-6 py-4">
                                  <span className={cn(
                                    "px-2 py-0.5 rounded text-[10px] font-bold",
                                    interval.type === '尖峰' && "bg-red-50 text-red-600 border border-red-100",
                                    interval.type === '高峰' && "bg-orange-50 text-orange-600 border border-orange-100",
                                    interval.type === '平段' && "bg-blue-50 text-blue-600 border border-blue-100",
                                    interval.type === '低谷' && "bg-emerald-50 text-emerald-600 border border-emerald-100",
                                    interval.type === '深谷' && "bg-purple-50 text-purple-600 border border-purple-100",
                                  )}>
                                    {interval.type}
                                  </span>
                                </td>
                                <td className="px-6 py-4 text-xs font-mono font-bold text-slate-900">
                                  {interval.price.toFixed(4)}
                                </td>
                                {idx === 0 && (
                                  <td className="px-6 py-4 text-[10px] text-slate-400 align-top font-mono" rowSpan={config.intervals.length}>
                                    {config.updateTime}
                                  </td>
                                )}
                                {idx === 0 && (
                                  <td className="px-6 py-4 text-right align-top" rowSpan={config.intervals.length}>
                                    <div className="flex items-center justify-end gap-4">
                                      <button className="text-emerald-500 hover:text-emerald-600 text-[10px] font-bold">编辑</button>
                                      <button className="text-red-500 hover:text-red-600 text-[10px] font-bold">删除</button>
                                    </div>
                                  </td>
                                )}
                              </tr>
                            ))}
                          </React.Fragment>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  
                  <div className="p-4 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
                    <p className="text-[10px] text-slate-500">共 2 条记录 第1/1页</p>
                    <div className="flex items-center gap-2">
                       <div className="flex items-center gap-1">
                          <button className="w-6 h-6 flex items-center justify-center border border-emerald-500 text-emerald-500 rounded text-[10px] font-bold">1</button>
                       </div>
                       <div className="flex items-center gap-2 text-[10px] text-slate-500 ml-4">
                          <span>10 条/页</span>
                          <ChevronDown size={12} />
                       </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
              <div className="space-y-6">
                {/* Independent Fixed Price Card - Always Visible */}
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm max-w-xl">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-slate-50 text-slate-400 rounded-xl">
                        <Zap size={24} />
                      </div>
                      <div>
                        <h3 className="text-xs font-semibold text-slate-500 mb-1 flex items-center gap-1 uppercase tracking-wider">
                          光伏固定上网价格 <Info size={12} className="text-slate-300" />
                        </h3>
                        <div className="flex items-baseline gap-2">
                          <span className="text-3xl font-mono font-bold text-slate-900">0.1</span>
                          <span className="text-xs text-slate-400 font-medium">元/kWh</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="flex flex-col">
                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">协议截止日期</span>
                        <span className="text-xs text-slate-600 font-medium font-mono">2027-12-31</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button className="p-2 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-xl transition-all">
                        <Edit2 size={16} />
                      </button>
                      <button className="p-2 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-xl transition-all">
                        <FileText size={16} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* PV Price Chart Section - Only shown for Market sites */}
                {usePvDynamicPrice && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    {/* Chart Card */}
                    <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
                      <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                            <Zap size={18} />
                          </div>
                          <h3 className="font-bold text-slate-900 text-sm">24小时光伏电价趋势</h3>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="flex items-center gap-2 bg-slate-50 px-2 py-1 rounded border border-slate-200">
                            <Calendar size={12} className="text-slate-400" />
                            <input 
                              type="date" 
                              value={pvSelectedDate}
                              onChange={(e) => setPvSelectedDate(e.target.value)}
                              className="bg-transparent text-[10px] font-medium text-slate-600 outline-none cursor-pointer"
                            />
                          </div>
                          
                          <div className="flex items-center gap-1 bg-slate-50 px-2 py-1 rounded border border-slate-200">
                             <span className="text-[10px] font-bold text-emerald-600">30m</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex-1 p-4 min-h-[340px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={pvChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <defs>
                              <linearGradient id="pvColorSettlement" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                              </linearGradient>
                              <linearGradient id="pvColorPredicted" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.05}/>
                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis 
                              dataKey="time" 
                              axisLine={false} 
                              tickLine={false} 
                              tick={{ fill: '#94a3b8', fontSize: 10 }}
                              interval={pvInterval === 30 ? 3 : 7}
                            />
                            <YAxis 
                              axisLine={false} 
                              tickLine={false} 
                              tick={{ fill: '#94a3b8', fontSize: 10 }}
                              tickFormatter={(val) => `¥${val.toFixed(1)}`}
                            />
                            <Tooltip content={<CustomTooltip />} />
                            <Legend 
                              verticalAlign="top" 
                              align="right" 
                              iconType="plainline"
                              wrapperStyle={{ 
                                paddingBottom: '10px', 
                                fontSize: '10px', 
                                fontWeight: '600',
                                color: '#64748b'
                              }}
                            />
                            
                            <Area 
                              type="monotone" 
                              dataKey="predictedPrice" 
                              stroke="#3b82f6" 
                              strokeWidth={2}
                              strokeDasharray="5 5"
                              fillOpacity={1} 
                              fill="url(#pvColorPredicted)" 
                              name="预测电价"
                            />
                            <Area 
                              type="monotone" 
                              dataKey="settlementPrice" 
                              stroke="#10b981" 
                              strokeWidth={3}
                              fillOpacity={1} 
                              fill="url(#pvColorSettlement)" 
                              name="实际结算电价"
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* PV Right Side Info */}
                    <div className="space-y-6">
                      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm h-full flex flex-col justify-between">
                        <h4 className="text-sm font-bold text-slate-900 mb-2 flex items-center gap-2">
                          <Info size={16} className="text-emerald-500" />
                          市场售电详情
                        </h4>
                        <div className="flex-1 flex flex-col justify-center space-y-4 py-4">
                          <div className="flex items-center justify-between p-4 bg-emerald-50/30 border border-emerald-100 rounded-xl">
                            <div className="flex flex-col">
                              <span className="text-xs text-slate-600 font-medium">当前实时结算价</span>
                              <span className="text-[10px] text-slate-400 font-medium font-mono text-nowrap">11:00 - 14:00</span>
                            </div>
                            <span className="text-xl font-mono font-bold text-emerald-600">¥0.1846</span>
                          </div>
                          <div className="flex items-center justify-between p-4 bg-blue-50/30 border border-blue-100 rounded-xl">
                            <div className="flex flex-col">
                              <span className="text-xs text-slate-600 font-medium">今日最高预测价</span>
                            </div>
                            <span className="text-sm font-mono font-bold text-blue-600">¥1.2140</span>
                          </div>
                          <div className="flex items-center justify-between p-4 bg-purple-50/30 border border-purple-100 rounded-xl">
                            <div className="flex flex-col">
                              <span className="text-xs text-slate-600 font-medium">今日最低预测价</span>
                            </div>
                            <span className="text-sm font-mono font-bold text-purple-600">¥0.1520</span>
                          </div>
                        </div>
                        <div className="pt-4 border-t border-slate-100 shrink-0">
                            <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                              <Database size={12} />
                              数据来源
                            </div>
                            <p className="text-[10px] text-slate-500 leading-relaxed font-medium">
                              光伏售电价格参考区域电力交易中心实时行情曲线。
                            </p>
                          </div>
                        </div>
                    </div>
                  </div>
                )}
              </div>
          )}
{/*
}��

*/}
            {/* Footer Attribution */}
            <div className="pt-12 pb-4 text-center">
              <p className="text-[10px] text-slate-400">© Trina Power 2017-2026 All Rights Reserved 苏ICP备17009083号</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
