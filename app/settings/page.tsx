'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Subscription, Workspace } from '@/lib/types';
import { Settings, CreditCard, Bell, Slack, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function SettingsPage() {
  const [user, setUser] = useState<any>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [portalLoading, setPortalLoading] = useState(false);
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
      const { data: subData } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      setSubscription(subData);

      const { data: workspacesData } = await supabase
        .from('workspaces')
        .select('*')
        .eq('user_id', user.id);

      setWorkspaces(workspacesData || []);
    } catch (error) {
      console.error('Error loading settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleManageBilling = async () => {
    setPortalLoading(true);

    try {
      const response = await fetch('/api/stripe/create-portal-session', {
        method: 'POST',
      });

      const { url } = await response.json();
      if (url) {
        window.location.href = url;
      }
    } catch (error) {
      console.error('Error opening billing portal:', error);
      alert('Failed to open billing portal. Please try again.');
    } finally {
      setPortalLoading(false);
    }
  };

  const handleDisconnectWorkspace = async (workspaceId: string) => {
    const confirmed = window.confirm(
      'Are you sure you want to disconnect this workspace?'
    );

    if (confirmed) {
      await supabase
        .from('workspaces')
        .update({ is_active: false })
        .eq('id', workspaceId);

      loadData();
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  const getPlanColor = (tier: string) => {
    switch (tier) {
      case 'free':
        return 'bg-slate-100 text-slate-700';
      case 'starter':
        return 'bg-blue-100 text-blue-700';
      case 'pro':
        return 'bg-green-100 text-green-700';
      case 'enterprise':
        return 'bg-purple-100 text-purple-700';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  };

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
              <Settings className="w-8 h-8 text-blue-600" />
              <h1 className="text-xl font-bold text-slate-900">Settings</h1>
            </div>
            <div className="flex items-center space-x-4">
              <a
                href="/dashboard"
                className="text-slate-600 hover:text-slate-900 transition"
              >
                Dashboard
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

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center space-x-3">
              <CreditCard className="w-5 h-5 text-slate-600" />
              <h2 className="text-xl font-bold text-slate-900">Subscription</h2>
            </div>
            <div className="px-6 py-6">
              {subscription ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${getPlanColor(
                          subscription.plan_tier
                        )}`}
                      >
                        {subscription.plan_tier.toUpperCase()} Plan
                      </span>
                      <p className="text-sm text-slate-600 mt-2">
                        Status: {subscription.status}
                      </p>
                    </div>
                    <div className="flex gap-3">
                      <a
                        href="/pricing"
                        className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition"
                      >
                        Upgrade Plan
                      </a>
                      {subscription.stripe_customer_id && (
                        <button
                          onClick={handleManageBilling}
                          disabled={portalLoading}
                          className="bg-slate-600 hover:bg-slate-700 text-white font-medium py-2 px-4 rounded-lg transition disabled:opacity-50"
                        >
                          {portalLoading ? 'Loading...' : 'Manage Billing'}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-200">
                    <div>
                      <p className="text-sm text-slate-600">Max Users</p>
                      <p className="text-2xl font-bold text-slate-900">
                        {subscription.max_users}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-600">Max Alerts/Day</p>
                      <p className="text-2xl font-bold text-slate-900">
                        {subscription.max_alerts_per_day}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-200">
                    <p className="text-sm text-slate-600">
                      Current period ends:{' '}
                      {new Date(subscription.current_period_end).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-slate-600">No subscription found</p>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center space-x-3">
              <Slack className="w-5 h-5 text-slate-600" />
              <h2 className="text-xl font-bold text-slate-900">Connected Workspaces</h2>
            </div>
            <div className="divide-y divide-slate-200">
              {workspaces.length === 0 ? (
                <div className="px-6 py-6 text-center text-slate-600">
                  No workspaces connected
                </div>
              ) : (
                workspaces.map((workspace) => (
                  <div
                    key={workspace.id}
                    className="px-6 py-4 flex items-center justify-between"
                  >
                    <div className="flex items-center space-x-3">
                      <Slack className="w-5 h-5 text-slate-600" />
                      <div>
                        <p className="font-medium text-slate-900">
                          {workspace.slack_team_name}
                        </p>
                        <p className="text-sm text-slate-500">
                          {workspace.is_active ? 'Active' : 'Inactive'}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDisconnectWorkspace(workspace.id)}
                      className="text-sm text-red-600 hover:text-red-700 font-medium"
                    >
                      Disconnect
                    </button>
                  </div>
                ))
              )}
            </div>
            <div className="px-6 py-4 border-t border-slate-200">
              <a
                href="/onboarding"
                className="inline-flex items-center space-x-2 text-blue-600 hover:text-blue-700 font-medium"
              >
                <Slack className="w-4 h-4" />
                <span>Connect Another Workspace</span>
              </a>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center space-x-3">
              <Bell className="w-5 h-5 text-slate-600" />
              <h2 className="text-xl font-bold text-slate-900">Notifications</h2>
            </div>
            <div className="px-6 py-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-slate-900">Slack Direct Messages</p>
                    <p className="text-sm text-slate-600">
                      Receive friction alerts via Slack DM
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" defaultChecked />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                  <div>
                    <p className="font-medium text-slate-900">Daily Digest Time</p>
                    <p className="text-sm text-slate-600">
                      When to receive daily friction summary
                    </p>
                  </div>
                  <select className="px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none">
                    <option value="09:00">9:00 AM</option>
                    <option value="12:00">12:00 PM</option>
                    <option value="15:00">3:00 PM</option>
                    <option value="18:00">6:00 PM</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
