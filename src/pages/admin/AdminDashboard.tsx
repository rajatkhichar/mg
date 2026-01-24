import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  ArrowLeft,
  Users,
  Wrench,
  IndianRupee,
  TrendingUp,
  CheckCircle,
  XCircle,
  Search,
  Filter
} from 'lucide-react';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'providers' | 'users' | 'earnings'>('providers');

  const stats = {
    totalUsers: 1250,
    totalProviders: 89,
    pendingApprovals: 12,
    totalRevenue: 125000,
    commission: 15000,
  };

  const pendingProviders = [
    { id: '1', name: 'Vikram Motors', phone: '+91 98765 11111', area: 'Rohini', services: ['Car Repair'] },
    { id: '2', name: 'Clean Car Studio', phone: '+91 98765 22222', area: 'Dwarka', services: ['Car Wash'] },
    { id: '3', name: 'Two Wheeler Expert', phone: '+91 98765 33333', area: 'Janakpuri', services: ['Bike Repair'] },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-foreground text-background px-4 py-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate('/')} className="p-2 -ml-2">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl font-bold">Admin Dashboard</h1>
              <p className="text-sm opacity-70">MotorGadi Management</p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="card-elevated p-4">
            <div className="flex items-center gap-2 mb-2">
              <Users className="w-5 h-5 text-primary" />
              <span className="text-sm text-muted-foreground">Total Users</span>
            </div>
            <p className="text-2xl font-bold text-foreground">{stats.totalUsers}</p>
          </div>
          <div className="card-elevated p-4">
            <div className="flex items-center gap-2 mb-2">
              <Wrench className="w-5 h-5 text-success" />
              <span className="text-sm text-muted-foreground">Providers</span>
            </div>
            <p className="text-2xl font-bold text-foreground">{stats.totalProviders}</p>
          </div>
          <div className="card-elevated p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-5 h-5 text-warning" />
              <span className="text-sm text-muted-foreground">Pending</span>
            </div>
            <p className="text-2xl font-bold text-foreground">{stats.pendingApprovals}</p>
          </div>
          <div className="card-elevated p-4">
            <div className="flex items-center gap-2 mb-2">
              <IndianRupee className="w-5 h-5 text-primary" />
              <span className="text-sm text-muted-foreground">Revenue</span>
            </div>
            <p className="text-2xl font-bold text-foreground">₹{(stats.totalRevenue / 1000).toFixed(0)}K</p>
          </div>
        </div>

        {/* Commission Card */}
        <div className="card-elevated p-6 bg-gradient-to-r from-primary/10 to-orange-500/10">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">This Month's Commission</p>
              <p className="text-3xl font-bold text-foreground">₹{stats.commission.toLocaleString()}</p>
            </div>
            <Button variant="outline">
              View Details
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-border">
          {[
            { id: 'providers', label: 'Provider Approvals', count: stats.pendingApprovals },
            { id: 'users', label: 'All Users' },
            { id: 'earnings', label: 'Earnings' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`px-4 py-3 font-medium text-sm transition-colors relative ${activeTab === tab.id
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground'
                }`}
            >
              {tab.label}
              {tab.count && (
                <span className="ml-2 bg-destructive text-destructive-foreground text-xs px-2 py-0.5 rounded-full">
                  {tab.count}
                </span>
              )}
              {activeTab === tab.id && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary"></div>
              )}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'providers' && (
          <div className="space-y-4">
            {/* Search Bar */}
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search providers..."
                  className="input-field pl-10"
                />
              </div>
              <Button variant="outline">
                <Filter className="w-4 h-4 mr-2" />
                Filter
              </Button>
            </div>

            {/* Pending Approvals */}
            <h3 className="font-semibold text-foreground">Pending Approvals</h3>
            <div className="space-y-3">
              {pendingProviders.map((provider) => (
                <div key={provider.id} className="card-elevated p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center text-white font-bold">
                        {provider.name.charAt(0)}
                      </div>
                      <div>
                        <h4 className="font-semibold text-foreground">{provider.name}</h4>
                        <p className="text-sm text-muted-foreground">{provider.phone}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs bg-secondary px-2 py-0.5 rounded-full">
                            {provider.area}
                          </span>
                          {provider.services.map((s) => (
                            <span key={s} className="text-xs bg-accent text-accent-foreground px-2 py-0.5 rounded-full">
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm">
                        <XCircle className="w-4 h-4 mr-1" />
                        Reject
                      </Button>
                      <Button variant="success" size="sm">
                        <CheckCircle className="w-4 h-4 mr-1" />
                        Approve
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="text-center py-12 text-muted-foreground">
            <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>User management coming soon...</p>
          </div>
        )}

        {activeTab === 'earnings' && (
          <div className="text-center py-12 text-muted-foreground">
            <IndianRupee className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Earnings analytics coming soon...</p>
          </div>
        )}
      </div>
    </div>
  );
}
