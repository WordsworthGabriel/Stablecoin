import { useState, useEffect } from 'react';
import { Vote, Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

interface Proposal {
  id: number;
  title: string;
  description: string;
  category: string;
  status: 'active' | 'passed' | 'failed' | 'executed';
  votesFor: number;
  votesAgainst: number;
  totalVotes: number;
  startTime: string;
  endTime: string;
  proposer: string;
}

export default function Governance() {
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'active' | 'all'>('active');

  useEffect(() => {
    // Simulate loading proposals
    const timer = setTimeout(() => {
      setProposals([
        {
          id: 1,
          title: 'Increase Minimum Collateral Ratio to 160%',
          description: 'This proposal aims to increase the minimum collateral ratio from 150% to 160% to improve system stability and reduce liquidation risk.',
          category: 'Parameter Change',
          status: 'active',
          votesFor: 1250000,
          votesAgainst: 450000,
          totalVotes: 1700000,
          startTime: '2023-03-01',
          endTime: '2023-03-08',
          proposer: '0x1234...5678',
        },
        {
          id: 2,
          title: 'Add USDC as Collateral Type',
          description: 'Proposal to add USDC as a supported collateral type with 90% collateral factor.',
          category: 'Collateral Management',
          status: 'passed',
          votesFor: 2100000,
          votesAgainst: 300000,
          totalVotes: 2400000,
          startTime: '2023-02-15',
          endTime: '2023-02-22',
          proposer: '0xabcd...efgh',
        },
        {
          id: 3,
          title: 'Emergency Pause Protocol',
          description: 'Emergency proposal to pause the protocol due to detected vulnerability.',
          category: 'Emergency Action',
          status: 'executed',
          votesFor: 1800000,
          votesAgainst: 0,
          totalVotes: 1800000,
          startTime: '2023-02-01',
          endTime: '2023-02-01',
          proposer: '0x9876...5432',
        },
      ]);
      setLoading(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <Clock className="w-4 h-4 text-blue-600" />;
      case 'passed':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-600" />;
      case 'executed':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      default:
        return <AlertCircle className="w-4 h-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-blue-100 text-blue-800';
      case 'passed':
        return 'bg-green-100 text-green-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'executed':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredProposals = activeTab === 'active' 
    ? proposals.filter(p => p.status === 'active')
    : proposals;

  if (loading) {
    return (
      <div className="animate-pulse">
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-gray-200 rounded-lg h-32"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Governance</h2>
        
        <div className="flex space-x-2">
          <button
            onClick={() => setActiveTab('active')}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
              activeTab === 'active'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Active Proposals
          </button>
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
              activeTab === 'all'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            All Proposals
          </button>
        </div>
      </div>

      {/* Governance Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-lg p-6 shadow-sm border">
          <div className="flex items-center">
            <Vote className="w-8 h-8 text-blue-600 mr-3" />
            <div>
              <p className="text-sm font-medium text-gray-600">Total Proposals</p>
              <p className="text-2xl font-bold text-gray-900">{proposals.length}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg p-6 shadow-sm border">
          <div className="flex items-center">
            <CheckCircle className="w-8 h-8 text-green-600 mr-3" />
            <div>
              <p className="text-sm font-medium text-gray-600">Passed Proposals</p>
              <p className="text-2xl font-bold text-gray-900">
                {proposals.filter(p => p.status === 'passed' || p.status === 'executed').length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg p-6 shadow-sm border">
          <div className="flex items-center">
            <Clock className="w-8 h-8 text-orange-600 mr-3" />
            <div>
              <p className="text-sm font-medium text-gray-600">Active Proposals</p>
              <p className="text-2xl font-bold text-gray-900">
                {proposals.filter(p => p.status === 'active').length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Proposals List */}
      <div className="space-y-4">
        {filteredProposals.length === 0 ? (
          <div className="text-center py-12">
            <Vote className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No proposals found</h3>
            <p className="text-gray-600">There are no {activeTab} proposals at the moment.</p>
          </div>
        ) : (
          filteredProposals.map((proposal) => (
            <div key={proposal.id} className="bg-white rounded-lg p-6 shadow-sm border hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">{proposal.title}</h3>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(proposal.status)}`}>
                      {getStatusIcon(proposal.status)}
                      <span className="ml-1 capitalize">{proposal.status}</span>
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">{proposal.description}</p>
                  <div className="flex items-center space-x-4 text-sm text-gray-500">
                    <span>Category: {proposal.category}</span>
                    <span>Proposer: {proposal.proposer}</span>
                    <span>Ends: {proposal.endTime}</span>
                  </div>
                </div>
              </div>

              {/* Voting Progress */}
              <div className="mb-4">
                <div className="flex justify-between text-sm text-gray-600 mb-2">
                  <span>Votes For: {proposal.votesFor.toLocaleString()}</span>
                  <span>Votes Against: {proposal.votesAgainst.toLocaleString()}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-green-500 h-2 rounded-full"
                    style={{
                      width: `${(proposal.votesFor / proposal.totalVotes) * 100}%`,
                    }}
                  ></div>
                </div>
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>{((proposal.votesFor / proposal.totalVotes) * 100).toFixed(1)}% For</span>
                  <span>{((proposal.votesAgainst / proposal.totalVotes) * 100).toFixed(1)}% Against</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-3">
                {proposal.status === 'active' && (
                  <>
                    <button className="flex-1 bg-green-600 text-white py-2 px-4 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors">
                      Vote For
                    </button>
                    <button className="flex-1 bg-red-600 text-white py-2 px-4 rounded-lg text-sm font-medium hover:bg-red-700 transition-colors">
                      Vote Against
                    </button>
                  </>
                )}
                {proposal.status === 'passed' && (
                  <button className="flex-1 bg-primary-600 text-white py-2 px-4 rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors">
                    Execute Proposal
                  </button>
                )}
                <button className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
                  View Details
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
