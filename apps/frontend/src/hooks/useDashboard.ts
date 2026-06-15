import { useQuery } from '@tanstack/react-query';

export interface DashboardMetrics {
  totalCustomers: number;
  totalOrders: number;
  totalRevenue: number;
  activeCampaigns: number;
  recentActivity: {
    id: string;
    description: string;
    time: string;
  }[];
}

// Mock API call
const fetchDashboardMetrics = async (): Promise<DashboardMetrics> => {
  // Simulate network delay
  await new Promise((resolve) => setTimeout(resolve, 800));

  return {
    totalCustomers: 12450,
    totalOrders: 38910,
    totalRevenue: 245980.50,
    activeCampaigns: 4,
    recentActivity: [
      { id: '1', description: 'Campaign "Summer Sale" completed', time: '2 hours ago' },
      { id: '2', description: 'Audience Segment "VIPs" updated', time: '5 hours ago' },
      { id: '3', description: 'New order #9042 received', time: '12 hours ago' },
      { id: '4', description: 'Campaign "Re-engagement" started', time: '1 day ago' },
    ]
  };
};

export function useDashboard() {
  return useQuery({
    queryKey: ['dashboard', 'metrics'],
    queryFn: fetchDashboardMetrics,
  });
}
