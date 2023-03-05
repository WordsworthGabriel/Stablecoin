import { useState, useEffect } from 'react';
import { useAccount, useBalance } from 'wagmi';
import { TrendingUp, TrendingDown, Shield, DollarSign } from 'lucide-react';

interface DashboardStats {
  totalSupply: string;
  totalCollateral: string;
  collateralRatio: string;
  price: string;
  change24h: number;
}

export default function Dashboard() {
  const { address } = useAccount();
  const { data: ethBalance } = useBalance({
    address,
    watch: true,
  });

  const [stats, setStats] = useState<DashboardStats>({
    totalSupply: '0',
    totalCollateral: '0',
    collateralRatio: '0',
    price: '1.00',
    change24h: 0,
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate loading data
    const timer = setTimeout(() => {
      setStats({
        totalSupply: '1,234,567.89',
        totalCollateral: '1,850,000.00',
        collateralRatio: '150.0%',
        price: '1.00',
        change24h: 0.02,
      });
      setLoading(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  const statCards = [
    {
      title: 'Total Supply',
      value: stats.totalSupply,
      subtitle: 'USD',
      icon: DollarSign,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Total Collateral',
      value: stats.totalCollateral,
      subtitle: 'USD',
      icon: Shield,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      title: 'Collateral Ratio',
      value: stats.collateralRatio,
      subtitle: 'Average',
      icon: TrendingUp,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
    {
      title: 'Price',
      value: `$${stats.price}`,
      subtitle: stats.change24h >= 0 ? `+${stats.change24h}%` : `${stats.change24h}%`,
      icon: stats.change24h >= 0 ? TrendingUp : TrendingDown,
      color: stats.change24h >= 0 ? 'text-green-600' : 'text-red-600',
      bgColor: stats.change24h >= 0 ? 'bg-green-50' : 'bg-red-50',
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
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Protocol Overview</h2>
      
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((stat, index) => (
          <div key={index} className="bg-white rounded-lg p-6 shadow-sm border">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
                <p className="text-sm text-gray-500 mt-1">{stat.subtitle}</p>
              </div>
              <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* User Portfolio */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg p-6 shadow-sm border">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Your Portfolio</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">ETH Balance</span>
              <span className="font-mono">
                {ethBalance ? parseFloat(ethBalance.formatted).toFixed(4) : '0.0000'} ETH
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Stablecoin Balance</span>
              <span className="font-mono">0.00 USD</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Collateral Value</span>
              <span className="font-mono">$0.00</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Debt</span>
              <span className="font-mono">$0.00</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-6 shadow-sm border">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
          <div className="space-y-3">
            <div className="text-sm text-gray-500 text-center py-8">
              No recent activity
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
