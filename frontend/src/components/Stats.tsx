import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, Activity, Users, DollarSign } from 'lucide-react';

interface StatData {
  value: string;
  change: number;
  changeType: 'positive' | 'negative' | 'neutral';
}

interface ChartData {
  time: string;
  value: number;
}

export default function Stats() {
  const [timeRange, setTimeRange] = useState<'1D' | '7D' | '30D' | '90D'>('7D');
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState({
    totalSupply: { value: '1,234,567.89', change: 2.5, changeType: 'positive' as const },
    totalCollateral: { value: '1,850,000.00', change: 1.8, changeType: 'positive' as const },
    activeUsers: { value: '1,234', change: 12.3, changeType: 'positive' as const },
    transactions: { value: '5,678', change: -3.2, changeType: 'negative' as const },
    avgCollateralRatio: { value: '156.7%', change: 0.5, changeType: 'positive' as const },
    liquidationCount: { value: '12', change: -25.0, changeType: 'positive' as const },
  });

  const [chartData, setChartData] = useState<ChartData[]>([]);

  useEffect(() => {
    // Simulate loading data
    const timer = setTimeout(() => {
      // Generate mock chart data
      const mockData: ChartData[] = [];
      const now = new Date();
      const points = timeRange === '1D' ? 24 : timeRange === '7D' ? 7 : timeRange === '30D' ? 30 : 90;
      
      for (let i = points - 1; i >= 0; i--) {
        const date = new Date(now);
        if (timeRange === '1D') {
          date.setHours(date.getHours() - i);
        } else if (timeRange === '7D') {
          date.setDate(date.getDate() - i);
        } else if (timeRange === '30D') {
          date.setDate(date.getDate() - i);
        } else {
          date.setDate(date.getDate() - i);
        }
        
        mockData.push({
          time: date.toLocaleDateString(),
          value: 1000000 + Math.random() * 500000,
        });
      }
      
      setChartData(mockData);
      setLoading(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, [timeRange]);

  const timeRanges = [
    { id: '1D', label: '1 Day' },
    { id: '7D', label: '7 Days' },
    { id: '30D', label: '30 Days' },
    { id: '90D', label: '90 Days' },
  ];

  const statCards = [
    {
      title: 'Total Supply',
      value: stats.totalSupply.value,
      change: stats.totalSupply.change,
      changeType: stats.totalSupply.changeType,
      icon: DollarSign,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Total Collateral',
      value: stats.totalCollateral.value,
      change: stats.totalCollateral.change,
      changeType: stats.totalCollateral.changeType,
      icon: TrendingUp,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      title: 'Active Users',
      value: stats.activeUsers.value,
      change: stats.activeUsers.change,
      changeType: stats.activeUsers.changeType,
      icon: Users,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
    {
      title: 'Transactions',
      value: stats.transactions.value,
      change: stats.transactions.change,
      changeType: stats.transactions.changeType,
      icon: Activity,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
    },
  ];

  const additionalStats = [
    {
      title: 'Average Collateral Ratio',
      value: stats.avgCollateralRatio.value,
      change: stats.avgCollateralRatio.change,
      changeType: stats.avgCollateralRatio.changeType,
    },
    {
      title: 'Liquidations (24h)',
      value: stats.liquidationCount.value,
      change: stats.liquidationCount.change,
      changeType: stats.liquidationCount.changeType,
    },
  ];

  if (loading) {
    return (
      <div className="animate-pulse">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-gray-200 rounded-lg h-32"></div>
          ))}
        </div>
        <div className="bg-gray-200 rounded-lg h-64"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Protocol Statistics</h2>
        
        {/* Time Range Selector */}
        <div className="flex bg-gray-100 rounded-lg p-1">
          {timeRanges.map((range) => (
            <button
              key={range.id}
              onClick={() => setTimeRange(range.id as any)}
              className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                timeRange === range.id
                  ? 'bg-white text-primary-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((stat, index) => (
          <div key={index} className="bg-white rounded-lg p-6 shadow-sm border">
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
              <div className={`flex items-center text-sm ${
                stat.changeType === 'positive' ? 'text-green-600' : 
                stat.changeType === 'negative' ? 'text-red-600' : 'text-gray-600'
              }`}>
                {stat.changeType === 'positive' ? (
                  <TrendingUp className="w-4 h-4 mr-1" />
                ) : stat.changeType === 'negative' ? (
                  <TrendingDown className="w-4 h-4 mr-1" />
                ) : null}
                {stat.change > 0 ? '+' : ''}{stat.change}%
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">{stat.title}</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart */}
        <div className="lg:col-span-2 bg-white rounded-lg p-6 shadow-sm border">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Total Supply Over Time</h3>
          <div className="h-64 flex items-center justify-center text-gray-500">
            <div className="text-center">
              <Activity className="w-12 h-12 mx-auto mb-2 text-gray-400" />
              <p>Chart visualization would go here</p>
              <p className="text-sm">Data points: {chartData.length}</p>
            </div>
          </div>
        </div>

        {/* Additional Stats */}
        <div className="space-y-6">
          <div className="bg-white rounded-lg p-6 shadow-sm border">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Additional Metrics</h3>
            <div className="space-y-4">
              {additionalStats.map((stat, index) => (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">{stat.title}</span>
                  <div className="text-right">
                    <div className="font-mono text-sm font-medium">{stat.value}</div>
                    <div className={`text-xs ${
                      stat.changeType === 'positive' ? 'text-green-600' : 
                      stat.changeType === 'negative' ? 'text-red-600' : 'text-gray-600'
                    }`}>
                      {stat.change > 0 ? '+' : ''}{stat.change}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-sm border">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Risk Metrics</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">System Health</span>
                <span className="text-sm font-medium text-green-600">Healthy</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Liquidation Risk</span>
                <span className="text-sm font-medium text-yellow-600">Low</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Price Stability</span>
                <span className="text-sm font-medium text-green-600">Stable</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
