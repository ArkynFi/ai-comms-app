'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Workspace, FrictionSignal } from '@/lib/types';
import { AlertTriangle, TrendingUp, MessageSquare, LogOut, Settings, Slack } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function DashboardPage() {
  const [user, setUser] = useState<any>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [frictionSignals, setFrictionSignals] = useState<FrictionSignal[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    checkUser();
  }, []);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/login');
      return;
    }
    setUser(user);
  };

  const loadData = async () => {
    if (!user) return;

    try {
      const { data: workspacesData } = await supabase
        .from('workspaces')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true);

      setWorkspaces(workspacesData || []);

      if (workspacesData && workspacesData.length > 0) {
        const { data: frictionData } = await supabase
          .from('friction_signals')
          .select('*')
          .in('workspace_id', workspacesData.map(w => w.id))
          .eq('is_resolved', false)
          .order('detected_at', { ascending: false })
          .limit(10);

        setFrictionSignals(frictionData || []);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  const unresolvedCount = frictionSignals.length;
  const highSeverityCount = frictionSignals.filter(f => f.severity_score >= 7).length;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-slate-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <AlertTriangle className="w-8 h-8 text-blue-600" />
              <h1 className="text-xl font-bold text-slate-900">Friction Detector</h1>
            </div>
            <div className="flex items-center space-x-4">
              <a href="/settings" className="text-slate-600 hover:text-slate-900 transition">
                <Settings className="w-5 h-5" />
              </a>
              <button
                onClick={handleSignOut}
                className="flex items-center space-x-2 text-slate-600 hover:text-slate-900 transition"
              >
                <LogOut className="w-5 h-5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {workspaces.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <Slack className="w-16 h-16 text-slate-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-slate-900 mb-2">
              Connect Your Slack Workspace
            </h2>
            <p className="text-slate-600 mb-6">
              Get started by connecting your Slack workspace to detect friction points in your team's communication.
            </p>
            <a
              href="/onboarding"
              className="inline-flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-lg transition"
            >
              <Slack className="w-5 h-5" />
              <span>Connect Slack</span>
            </a>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="bg-red-100 p-3 rounded-lg">
                    <AlertTriangle className="w-6 h-6 text-red-600" />
                  </div>
                  <span className="text-3xl font-bold text-slate-900">{unresolvedCount}</span>
                </div>
                <h3 className="text-slate-600 font-medium">Active Friction Points</h3>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="bg-orange-100 p-3 rounded-lg">
                    <TrendingUp className="w-6 h-6 text-orange-600" />
                  </div>
                  <span className="text-3xl font-bold text-slate-900">{highSeverityCount}</span>
                </div>
                <h3 className="text-slate-600 font-medium">High Severity</h3>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="bg-blue-100 p-3 rounded-lg">
                    <MessageSquare className="w-6 h-6 text-blue-600" />
                  </div>
                  <span className="text-3xl font-bold text-slate-900">{workspaces.length}</span>
                </div>
                <h3 className="text-slate-600 font-medium">Connected Workspaces</h3>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="text-xl font-bold text-slate-900">Recent Friction Points</h2>
              </div>
              <div className="divide-y divide-slate-200">
                {frictionSignals.length === 0 ? (
                  <div className="px-6 py-12 text-center text-slate-600">
                    No friction detected yet. Data is being analyzed...
                  </div>
                ) : (
                  frictionSignals.map((signal) => (
                    <div key={signal.id} className="px-6 py-4 hover:bg-slate-50 transition">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              signal.severity_score >= 7
                                ? 'bg-red-100 text-red-700'
                                : signal.severity_score >= 4
                                ? 'bg-orange-100 text-orange-700'
                                : 'bg-yellow-100 text-yellow-700'
                            }`}>
                              Severity {signal.severity_score}/10
                            </span>
                            <span className="text-sm text-slate-500">
                              {signal.friction_type.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="text-slate-900 mb-1">
                            {signal.ai_analysis || 'Thread has been inactive'}
                          </p>
                          <p className="text-sm text-slate-500">
                            Delayed for {signal.delay_hours} hours
                          </p>
                        </div>
                        <button className="ml-4 text-sm text-blue-600 hover:text-blue-700 font-medium">
                          View Details
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
