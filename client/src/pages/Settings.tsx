import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';
import {
  User as UserIcon, Camera, Save, Loader2, Trash2, Shield,
  Key, Mail, Bell, Globe
} from 'lucide-react';

const Settings: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState({
    full_name: user?.full_name || '',
    username: user?.username || '',
    bio: user?.bio || '',
    twitter_handle: user?.twitter_handle || '',
  });
  const [passwords, setPasswords] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [notifications, setNotifications] = useState({
    email_posts: true,
    email_billing: true,
    email_tips: false,
    email_updates: true,
  });

  const tabs = [
    { id: 'profile', label: 'Profile', icon: <UserIcon className="h-4 w-4" /> },
    { id: 'password', label: 'Password', icon: <Key className="h-4 w-4" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="h-4 w-4" /> },
    { id: 'danger', label: 'Danger Zone', icon: <Trash2 className="h-4 w-4" /> },
  ];

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      await authAPI.updateProfile(profile);
      await refreshUser();
      toast.success('Profile updated successfully');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (passwords.new_password !== passwords.confirm_password) {
      return toast.error('New passwords do not match');
    }
    setSaving(true);
    try {
      await authAPI.changePassword({
        current_password: passwords.current_password,
        new_password: passwords.new_password,
      });
      toast.success('Password changed successfully');
      setPasswords({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to change password');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!confirm('Are you sure? This action cannot be undone. Your account and all data will be permanently deleted.')) {
      return;
    }
    try {
      await authAPI.deleteAccount();
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to delete account');
    }
  };

  return (
    <div className="max-w-4xl mx-auto animate-fade-in">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Settings</h1>

      <div className="flex flex-col md:flex-row gap-6">
        {/* Tabs */}
        <div className="md:w-56 flex-shrink-0">
          <nav className="flex md:flex-col gap-1 overflow-x-auto pb-2 md:pb-0">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {activeTab === 'profile' && (
            <div className="card space-y-6">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Profile Information</h2>
                <p className="text-sm text-gray-500 mt-1">Update your personal information and public profile.</p>
              </div>

              {/* Avatar */}
              <div className="flex items-center gap-4">
                <div className="h-20 w-20 bg-brand-100 rounded-full flex items-center justify-center relative">
                  <span className="text-2xl font-bold text-brand-700">
                    {user?.full_name?.[0] || user?.email?.[0] || 'U'}
                  </span>
                  <button className="absolute -bottom-1 -right-1 h-7 w-7 bg-brand-600 text-white rounded-full flex items-center justify-center hover:bg-brand-700 transition-colors">
                    <Camera className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div>
                  <p className="font-medium text-gray-900">{user?.full_name || 'User'}</p>
                  <p className="text-sm text-gray-500">{user?.email}</p>
                  {user?.subscription_tier !== 'free' && (
                    <span className="badge-green mt-1">{user?.subscription_tier} Plan</span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Full Name</label>
                  <input
                    type="text"
                    value={profile.full_name}
                    onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label">Username</label>
                  <input
                    type="text"
                    value={profile.username}
                    onChange={(e) => setProfile({ ...profile, username: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="label">Bio</label>
                <textarea
                  value={profile.bio}
                  onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                  rows={3}
                  className="input-field resize-none"
                  placeholder="Tell us about yourself..."
                />
              </div>

              <div>
                <label className="label">Twitter Handle</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">@</span>
                  <input
                    type="text"
                    value={profile.twitter_handle}
                    onChange={(e) => setProfile({ ...profile, twitter_handle: e.target.value })}
                    className="input-field pl-8"
                    placeholder="twitterhandle"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button onClick={handleSaveProfile} disabled={saving} className="btn-primary">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save Changes
                </button>
              </div>
            </div>
          )}

          {activeTab === 'password' && (
            <div className="card space-y-6">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Change Password</h2>
                <p className="text-sm text-gray-500 mt-1">Ensure your account stays secure by updating your password.</p>
              </div>

              <div>
                <label className="label">Current Password</label>
                <input
                  type="password"
                  value={passwords.current_password}
                  onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label">New Password</label>
                <input
                  type="password"
                  value={passwords.new_password}
                  onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label">Confirm New Password</label>
                <input
                  type="password"
                  value={passwords.confirm_password}
                  onChange={(e) => setPasswords({ ...passwords, confirm_password: e.target.value })}
                  className="input-field"
                />
              </div>

              <div className="flex justify-end">
                <button onClick={handleChangePassword} disabled={saving} className="btn-primary">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Key className="h-4 w-4" />}
                  Update Password
                </button>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="card space-y-6">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Notification Preferences</h2>
                <p className="text-sm text-gray-500 mt-1">Choose how and when you want to be notified.</p>
              </div>

              {[
                { key: 'email_posts', label: 'Post Activity', desc: 'Get notified when your posts are published or receive engagement' },
                { key: 'email_billing', label: 'Billing Updates', desc: 'Receive payment confirmations and subscription updates' },
                { key: 'email_tips', label: 'Growth Tips', desc: 'Receive tips and strategies to grow your audience' },
                { key: 'email_updates', label: 'Product Updates', desc: 'Be the first to know about new features and improvements' },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                  <div>
                    <p className="font-medium text-gray-900 text-sm">{item.label}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{item.desc}</p>
                  </div>
                  <button
                    onClick={() => setNotifications({ ...notifications, [item.key]: !notifications[item.key as keyof typeof notifications] })}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      notifications[item.key as keyof typeof notifications] ? 'bg-brand-600' : 'bg-gray-200'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        notifications[item.key as keyof typeof notifications] ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'danger' && (
            <div className="card border-red-200 space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-red-600">Danger Zone</h2>
                <p className="text-sm text-gray-500 mt-1">Irreversible and destructive actions.</p>
              </div>

              <div className="bg-red-50 rounded-lg p-4 border border-red-100">
                <h3 className="font-medium text-red-800 text-sm">Delete Account</h3>
                <p className="text-xs text-red-600 mt-1">
                  Permanently delete your account and all associated data. This action cannot be undone.
                </p>
                <button onClick={handleDeleteAccount} className="btn-danger text-sm mt-3">
                  <Trash2 className="h-4 w-4" />
                  Delete My Account
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Settings;