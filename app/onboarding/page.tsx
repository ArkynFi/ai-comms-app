'use client';

import { useState } from 'react';
import { Slack, CheckCircle } from 'lucide-react';

export default function OnboardingPage() {
  const [step] = useState(1);

  const handleConnectSlack = () => {
    const clientId = process.env.NEXT_PUBLIC_SLACK_CLIENT_ID;
    const redirectUri = process.env.NEXT_PUBLIC_SLACK_REDIRECT_URI;

    if (!clientId || !redirectUri) {
      alert('Slack configuration is missing. Please check your environment variables.');
      return;
    }

    const scopes = [
      'channels:history',
      'channels:read',
      'chat:write',
      'groups:history',
      'groups:read',
      'im:write',
      'users:read',
      'users:read.email',
    ].join(',');

    const authUrl = `https://slack.com/oauth/v2/authorize?client_id=${clientId}&scope=${scopes}&redirect_uri=${encodeURIComponent(redirectUri)}`;
    window.location.href = authUrl;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="flex items-center justify-center mb-8">
            <div className="bg-blue-600 p-4 rounded-xl">
              <Slack className="w-10 h-10 text-white" />
            </div>
          </div>

          <h1 className="text-3xl font-bold text-center text-slate-900 mb-2">
            Connect Your Workspace
          </h1>
          <p className="text-center text-slate-600 mb-8">
            Let's get started by connecting your Slack workspace
          </p>

          <div className="space-y-4 mb-8">
            <div className="flex items-start space-x-4">
              <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                step >= 1 ? 'bg-blue-600' : 'bg-slate-200'
              }`}>
                {step > 1 ? (
                  <CheckCircle className="w-5 h-5 text-white" />
                ) : (
                  <span className="text-white font-medium">1</span>
                )}
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 mb-1">
                  Authorize Slack Access
                </h3>
                <p className="text-sm text-slate-600">
                  Grant permissions to read messages and send notifications
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-4">
              <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                step >= 2 ? 'bg-blue-600' : 'bg-slate-200'
              }`}>
                {step > 2 ? (
                  <CheckCircle className="w-5 h-5 text-white" />
                ) : (
                  <span className={`font-medium ${step >= 2 ? 'text-white' : 'text-slate-400'}`}>2</span>
                )}
              </div>
              <div>
                <h3 className={`font-semibold mb-1 ${step >= 2 ? 'text-slate-900' : 'text-slate-400'}`}>
                  Select Channels to Monitor
                </h3>
                <p className={`text-sm ${step >= 2 ? 'text-slate-600' : 'text-slate-400'}`}>
                  Choose which channels you want to track for friction
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-4">
              <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                step >= 3 ? 'bg-blue-600' : 'bg-slate-200'
              }`}>
                <span className={`font-medium ${step >= 3 ? 'text-white' : 'text-slate-400'}`}>3</span>
              </div>
              <div>
                <h3 className={`font-semibold mb-1 ${step >= 3 ? 'text-slate-900' : 'text-slate-400'}`}>
                  Configure Notifications
                </h3>
                <p className={`text-sm ${step >= 3 ? 'text-slate-600' : 'text-slate-400'}`}>
                  Set up how you want to receive friction alerts
                </p>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-8">
            <h4 className="font-semibold text-blue-900 mb-2">What We'll Access:</h4>
            <ul className="space-y-1 text-sm text-blue-800">
              <li>• Read messages from selected channels</li>
              <li>• View basic channel and user information</li>
              <li>• Send direct messages for friction alerts</li>
            </ul>
          </div>

          <button
            onClick={handleConnectSlack}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-4 px-6 rounded-lg transition flex items-center justify-center space-x-3"
          >
            <Slack className="w-5 h-5" />
            <span>Connect to Slack</span>
          </button>

          <p className="text-center text-sm text-slate-500 mt-4">
            You can disconnect at any time from your settings
          </p>
        </div>
      </div>
    </div>
  );
}
