import { useState } from 'react';
import { useAccount, useBalance } from 'wagmi';
import { Plus, Minus, ArrowRightLeft } from 'lucide-react';

export default function MintForm() {
  const { address } = useAccount();
  const { data: ethBalance } = useBalance({
    address,
    watch: true,
  });

  const [action, setAction] = useState<'mint' | 'burn'>('mint');
  const [amount, setAmount] = useState('');
  const [collateralType, setCollateralType] = useState('ETH');
  const [loading, setLoading] = useState(false);

  const collateralTypes = [
    { id: 'ETH', name: 'Ethereum', symbol: 'ETH', icon: '⟠' },
    { id: 'WBTC', name: 'Wrapped Bitcoin', symbol: 'WBTC', icon: '₿' },
    { id: 'USDC', name: 'USD Coin', symbol: 'USDC', icon: '$' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || parseFloat(amount) <= 0) return;

    setLoading(true);
    // Simulate transaction
    await new Promise(resolve => setTimeout(resolve, 2000));
    setLoading(false);
    setAmount('');
  };

  const handleMaxAmount = () => {
    if (ethBalance && action === 'mint') {
      setAmount(parseFloat(ethBalance.formatted).toString());
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">
        {action === 'mint' ? 'Mint Stablecoins' : 'Burn Stablecoins'}
      </h2>

      {/* Action Toggle */}
      <div className="mb-8">
        <div className="bg-gray-100 rounded-lg p-1 inline-flex">
          <button
            onClick={() => setAction('mint')}
            className={`flex items-center px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              action === 'mint'
                ? 'bg-white text-primary-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Plus className="w-4 h-4 mr-2" />
            Mint
          </button>
          <button
            onClick={() => setAction('burn')}
            className={`flex items-center px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              action === 'burn'
                ? 'bg-white text-primary-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Minus className="w-4 h-4 mr-2" />
            Burn
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Form */}
        <div className="bg-white rounded-lg p-6 shadow-sm border">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Collateral Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Collateral Type
              </label>
              <div className="grid grid-cols-3 gap-2">
                {collateralTypes.map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setCollateralType(type.id)}
                    className={`p-3 rounded-lg border text-center transition-colors ${
                      collateralType === type.id
                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="text-lg mb-1">{type.icon}</div>
                    <div className="text-xs font-medium">{type.symbol}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Amount Input */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {action === 'mint' ? 'Collateral Amount' : 'Stablecoin Amount'}
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  step="0.0001"
                  min="0"
                />
                <button
                  type="button"
                  onClick={handleMaxAmount}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-primary-600 hover:text-primary-700"
                >
                  MAX
                </button>
              </div>
              {action === 'mint' && ethBalance && (
                <p className="text-sm text-gray-500 mt-1">
                  Available: {parseFloat(ethBalance.formatted).toFixed(4)} ETH
                </p>
              )}
            </div>

            {/* Estimated Output */}
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">
                  {action === 'mint' ? 'Estimated Stablecoins' : 'Estimated Collateral'}
                </span>
                <span className="font-mono">
                  {amount ? (parseFloat(amount) * (action === 'mint' ? 0.95 : 1.05)).toFixed(4) : '0.0000'} 
                  {action === 'mint' ? ' USD' : ' ETH'}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm mt-1">
                <span className="text-gray-600">Fee</span>
                <span className="font-mono">
                  {amount ? (parseFloat(amount) * 0.005).toFixed(4) : '0.0000'} 
                  {action === 'mint' ? ' USD' : ' ETH'}
                </span>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={!amount || parseFloat(amount) <= 0 || loading}
              className="w-full bg-primary-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Processing...
                </div>
              ) : (
                `${action === 'mint' ? 'Mint' : 'Burn'} Stablecoins`
              )}
            </button>
          </form>
        </div>

        {/* Information Panel */}
        <div className="space-y-6">
          {/* Current Position */}
          <div className="bg-white rounded-lg p-6 shadow-sm border">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Your Position</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Collateral Value</span>
                <span className="font-mono">$0.00</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Debt</span>
                <span className="font-mono">$0.00</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Collateralization Ratio</span>
                <span className="font-mono">—</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Liquidation Price</span>
                <span className="font-mono">—</span>
              </div>
            </div>
          </div>

          {/* Risk Information */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <h4 className="font-medium text-yellow-800 mb-2">Risk Information</h4>
            <ul className="text-sm text-yellow-700 space-y-1">
              <li>• Maintain collateralization ratio above 150%</li>
              <li>• Monitor liquidation price closely</li>
              <li>• Consider market volatility when minting</li>
              <li>• Fees apply to all transactions</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
