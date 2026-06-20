import React, { useEffect, useState } from 'react';
import {
  Users, DollarSign, FileText, TrendingUp,
  Search, Shield, Ban, Eye, Loader2
} from 'lucide-react';
import { adminAPI } from '../services/api';
import type { AdminStats, AdminUser } from '../types';
import toast from 'react-hot-toast';
import clsx from 'clsx';

const Admin: React.FC = () => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [tierFilter, setTierFilter] = useState<string>('all');

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [statsRes, usersRes] = await Promise.all([
          adminAPI.getStats(),
          adminAPI.getUsers({ search, tier: tierFilter !== 'all' ? tierFilter : undefined }),
        ]);
        setStats(statsRes.data);
        setUsers(usersRes.data.users);
      } catch (err: any) {
        if (err.response?.status === 403) {
          toast.error('Admin access required');
        }
        console.error('Failed to load admin data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [search, tierFilter]);

  const handleToggleActive = async (userId: number) => {
    try {
      await adminAPI.toggleUserActive(userId);
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, is_active: !u.is_active } : u))
      );
      toast.success('User status updated');
    } catch (err) {
      toast.error('Failed to update user');
    }
  };

  const handleRoleChange = async (userId: number, role: string) => {
    try {
      await adminAPI.updateUserRole(userId, role);
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role } : u))
      );
      toast.success('User role updated');
    } catch (err) {
      toast.error('Failed to update role');
    }
  };

  return (
    <div className="max-w-6xl mx-auto animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Manage users, monitor platform health, and view revenue.</p>
      </div>

      {/* Stats overview */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="card">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-50 rounded-lg">
                <Users className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Users</p>
                <p className="text-xl font-bold">{stats.users.total_users}</p>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-green-50 rounded-lg">
                <DollarSign className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Monthly Revenue</p>
                <p className="text-xl font-bold">${stats.revenue.totalMonthly.toLocaleString()}</p>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-purple-50 rounded-lg">
                <FileText className="h-5 w-5 text-purple-500" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Posts</p>
                <p className="text-xl font-bold">{stats.posts.total_posts}</p>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-yellow-50 rounded-lg">
                <TrendingUp className="h-5 w-5 text-yellow-500" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Paying Users</p>
                <p className="text-xl font-bold">{stats.users.pro_users + stats.users.enterprise_users}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Revenue breakdown */}
      {stats && stats.revenue.byPlan.length > 0 && (
        <div className="card mb-8">
          <h3 className="section-title">Revenue by Plan</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {stats.revenue.byPlan.map((plan: any) => (
              <div key={plan.subscription_tier} className="text-center p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-500 capitalize">{plan.subscription_tier}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  ${(Number(plan.monthly_revenue) || 0).toLocaleString()}
                </p>
                <p className="text-xs text-gray-400 mt-1">{plan.count} subscribers</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Users table */}
      <div className="card">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <h3 className="section-title mb-0 flex items-center gap-2">
            <Users className="h-5 w-5 text-gray-400" />
            User Management
          </h3>
          <div className="flex gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search users..."
                className="input-field pl-10 text-sm py-2"
              />
            </div>
            <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
              {['all', 'free', 'pro', 'enterprise'].map((tier) => (
                <button
                  key={tier}
                  onClick={() => setTierFilter(tier)}
                  className={clsx(
                    'px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors',
                    tierFilter === tier ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
                  )}
                >
                  {tier}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-3 px-4 font-medium text-gray-500">User</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Plan</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Role</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Status</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">AI Credits</th>
                <th className="text-right py-3 px-4 font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                  <td className="py-3 px-4">
                    <div>
                      <p className="font-medium text-gray-900">{user.full_name || user.username || 'N/A'}</p>
                      <p className="text-xs text-gray-400">{user.email}</p>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span className={clsx(
                      'badge',
                      user.subscription_tier === 'pro' && 'badge-blue',
                      user.subscription_tier === 'enterprise' && 'badge-purple',
                      user.subscription_tier === 'free' && 'bg-gray-100 text-gray-600',
                    )}>
                      {user.subscription_tier}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={user.role}
                      onChange={(e) => handleRoleChange(user.id, e.target.value)}
                      className="text-xs border border-gray-200 rounded-md px-2 py-1 bg-white"
                    >
                      <option value="user">User</option>
                      <option value="moderator">Moderator</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="py-3 px-4">
                    <span className={clsx(
                      'badge',
                      user.is_active ? 'badge-green' : 'badge-red',
                    )}>
                      {user.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs text-gray-500">
                    {user.ai_credits_used}/{user.ai_credits_limit}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => handleToggleActive(user.id)}
                      className={clsx(
                        'p-1.5 rounded-lg transition-colors',
                        user.is_active ? 'text-red-500 hover:bg-red-50' : 'text-green-500 hover:bg-green-50'
                      )}
                      title={user.is_active ? 'Deactivate user' : 'Activate user'}
                    >
                      {user.is_active ? <Ban className="h-4 w-4" /> : <Shield className="h-4 w-4" />}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Admin;