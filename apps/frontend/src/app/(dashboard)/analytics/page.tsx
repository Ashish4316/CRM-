'use client';

import { useState } from 'react';
import { 
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  AreaChart, Area
} from 'recharts';

// Mock Data
const timeSeriesData = [
  { date: 'Mon', sent: 4000, delivered: 3800, opened: 2400, clicked: 800 },
  { date: 'Tue', sent: 3000, delivered: 2900, opened: 1398, clicked: 400 },
  { date: 'Wed', sent: 2000, delivered: 1950, opened: 9800, clicked: 2000 },
  { date: 'Thu', sent: 2780, delivered: 2700, opened: 3908, clicked: 1008 },
  { date: 'Fri', sent: 1890, delivered: 1800, opened: 4800, clicked: 1200 },
  { date: 'Sat', sent: 2390, delivered: 2300, opened: 3800, clicked: 800 },
  { date: 'Sun', sent: 3490, delivered: 3300, opened: 4300, clicked: 1300 },
];

const campaignComparisonData = [
  { name: 'Summer Sale', sent: 12000, delivered: 11500, opened: 5600, clicked: 2300 },
  { name: 'Welcome Series', sent: 5000, delivered: 4900, opened: 3200, clicked: 1500 },
  { name: 'Re-engagement', sent: 8000, delivered: 7200, opened: 1500, clicked: 400 },
  { name: 'Product Launch', sent: 15000, delivered: 14800, opened: 8900, clicked: 4200 },
];

export default function AnalyticsDashboard() {
  const [timeRange, setTimeRange] = useState('7d');

  return (
    <div className="flex flex-col gap-8 w-full max-w-7xl mx-auto pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Analytics Dashboard</h1>
          <p className="text-muted-foreground mt-1">Monitor engagement and campaign performance.</p>
        </div>
        <div className="flex items-center gap-2 bg-muted p-1 rounded-md">
          {['24h', '7d', '30d', '90d'].map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-3 py-1.5 text-sm font-medium rounded-sm transition-colors ${
                timeRange === range ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      {/* Primary Funnel Chart (Area) */}
      <div className="grid gap-8 grid-cols-1 lg:grid-cols-2">
        <div className="rounded-xl border bg-card text-card-foreground shadow-sm">
          <div className="p-6 border-b">
            <h3 className="font-semibold leading-none tracking-tight">Engagement Funnel Over Time</h3>
            <p className="text-sm text-muted-foreground mt-1">Sent vs Delivered vs Opened vs Clicked</p>
          </div>
          <div className="p-6 h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeSeriesData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSent" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#94a3b8" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorDelivered" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorOpened" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorClicked" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}`} />
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                <Area type="monotone" dataKey="sent" stroke="#94a3b8" fillOpacity={1} fill="url(#colorSent)" name="Sent" />
                <Area type="monotone" dataKey="delivered" stroke="#3b82f6" fillOpacity={1} fill="url(#colorDelivered)" name="Delivered" />
                <Area type="monotone" dataKey="opened" stroke="#10b981" fillOpacity={1} fill="url(#colorOpened)" name="Opened" />
                <Area type="monotone" dataKey="clicked" stroke="#8b5cf6" fillOpacity={1} fill="url(#colorClicked)" name="Clicked" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Campaign Comparison Chart (Bar) */}
        <div className="rounded-xl border bg-card text-card-foreground shadow-sm">
          <div className="p-6 border-b">
            <h3 className="font-semibold leading-none tracking-tight">Campaign Comparison</h3>
            <p className="text-sm text-muted-foreground mt-1">Compare performance metrics across top campaigns</p>
          </div>
          <div className="p-6 h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={campaignComparisonData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <Tooltip 
                  cursor={{ fill: '#f3f4f6' }}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                <Bar dataKey="sent" fill="#94a3b8" radius={[4, 4, 0, 0]} name="Sent" />
                <Bar dataKey="delivered" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Delivered" />
                <Bar dataKey="opened" fill="#10b981" radius={[4, 4, 0, 0]} name="Opened" />
                <Bar dataKey="clicked" fill="#8b5cf6" radius={[4, 4, 0, 0]} name="Clicked" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Detailed Rates */}
      <div className="grid gap-4 md:grid-cols-4">
        {campaignComparisonData.map((campaign) => {
          const deliveryRate = ((campaign.delivered / campaign.sent) * 100).toFixed(1);
          const openRate = ((campaign.opened / campaign.delivered) * 100).toFixed(1);
          const clickRate = ((campaign.clicked / campaign.opened) * 100).toFixed(1);

          return (
            <div key={campaign.name} className="rounded-xl border bg-card shadow-sm p-6">
              <h4 className="font-bold mb-4">{campaign.name}</h4>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-muted-foreground">Delivery Rate</span>
                    <span className="font-medium text-blue-600">{deliveryRate}%</span>
                  </div>
                  <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full" style={{ width: `${deliveryRate}%` }}></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-muted-foreground">Open Rate</span>
                    <span className="font-medium text-emerald-600">{openRate}%</span>
                  </div>
                  <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${openRate}%` }}></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-muted-foreground">Click-to-Open</span>
                    <span className="font-medium text-purple-600">{clickRate}%</span>
                  </div>
                  <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-purple-500 rounded-full" style={{ width: `${clickRate}%` }}></div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
