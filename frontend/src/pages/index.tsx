import { useState, useEffect } from 'react';
import { useAccount, useBalance, useContractRead } from 'wagmi';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import Head from 'next/head';
import Header from '../components/Header';
import Dashboard from '../components/Dashboard';
import MintForm from '../components/MintForm';
import Stats from '../components/Stats';
import Governance from '../components/Governance';

export default function Home() {
  const { address, isConnected } = useAccount();
  const [activeTab, setActiveTab] = useState('dashboard');

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'mint', label: 'Mint/Burn', icon: '💰' },
    { id: 'stats', label: 'Statistics', icon: '📈' },
    { id: 'governance', label: 'Governance', icon: '🗳️' },
  ];

  return (
    <>
      <Head>
        <title>Stablecoin Protocol</title>
        <meta name="description" content="Decentralized stablecoin protocol with multi-collateral support" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <Header />
        
        <main className="container mx-auto px-4 py-8">
          {!isConnected ? (
            <div className="text-center py-20">
              <div className="max-w-md mx-auto">
                <h1 className="text-4xl font-bold text-gray-900 mb-4">
                  Welcome to Stablecoin Protocol
                </h1>
                <p className="text-lg text-gray-600 mb-8">
                  A decentralized stablecoin protocol with multi-collateral support, 
                  governance, and advanced risk management.
                </p>
                <div className="flex justify-center">
                  <ConnectButton />
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-7xl mx-auto">
              {/* Tab Navigation */}
              <div className="mb-8">
                <nav className="flex space-x-1 bg-white rounded-lg p-1 shadow-sm">
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex-1 flex items-center justify-center px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                        activeTab === tab.id
                          ? 'bg-primary-500 text-white shadow-sm'
                          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                      }`}
                    >
                      <span className="mr-2">{tab.icon}</span>
                      {tab.label}
                    </button>
                  ))}
                </nav>
              </div>

              {/* Tab Content */}
              <div className="bg-white rounded-lg shadow-sm p-6">
                {activeTab === 'dashboard' && <Dashboard />}
                {activeTab === 'mint' && <MintForm />}
                {activeTab === 'stats' && <Stats />}
                {activeTab === 'governance' && <Governance />}
              </div>
            </div>
          )}
        </main>
      </div>
    </>
  );
}
