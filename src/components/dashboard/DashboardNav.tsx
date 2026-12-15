import {
  BarChart3,
  CreditCard,
  Lock,
  LogOut,
  MessageSquare,
  Inbox,
  Mic,
  Scale,
  UserRound,
  Users,
} from 'lucide-react';

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { getPlanRules } from '@/config/planRules';

interface DashboardNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentPlan?: string;
}

const navigationItems = [
  {
    id: 'profile',
    label: 'Profile',
    icon: UserRound,
  },
  {
    id: 'attorneys',
    label: 'Attorneys',
    icon: Users,
  },
  {
    id: 'reviews',
    label: 'Reviews',
    icon: MessageSquare,
  },
  {
    id: 'analytics',
    label: 'Analytics',
    icon: BarChart3,
  },
  {
    id: 'inquiries',
    label: 'Inquiries',
    icon: Inbox,
  },
  {
    id: 'media-community',
    label: 'Media & Community',
    icon: Mic,
  },
  {
    id: 'subscription',
    label: 'Subscription',
    icon: CreditCard,
  },
  {
    id: 'security',
    label: 'Security',
    icon: Lock,
  },
];

export function DashboardNav({
  activeTab,
  setActiveTab,
  currentPlan = 'free',
}: DashboardNavProps) {
  const planRules = getPlanRules(currentPlan);
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;
    setIsAdmin(false);
    if (!user || !supabase) return;
    void supabase.from('admin_users').select('role').eq('user_id', user.id).maybeSingle()
      .then(({ data, error }) => {
        if (active) setIsAdmin(!error && data?.role === 'super_admin');
      });
    return () => { active = false; };
  }, [user]);

  const handleSignOut = async () => {
    const { error } =
      await supabase.auth.signOut();

    if (error) {
      console.error(
        'Unable to sign out:',
        error
      );
      return;
    }

    window.location.href = '/';
  };

  const handleNavigation = (
    itemId: string
  ) => {
    if (
      itemId === 'analytics' &&
      !planRules.analytics
    ) {
      return;
    }

    setActiveTab(itemId);
  };

  return (
    <header className="border-b bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col gap-4 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1FA8A1]">
                <Scale className="h-6 w-6 text-white" />
              </div>

              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  El Paso&apos;s Best Lawyers
                </h1>

                <p className="text-sm text-gray-500">
                  Firm Dashboard
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100 hover:text-gray-900"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>

          <nav className="flex flex-wrap gap-2">
            {navigationItems.map(
              (item) => {
                const Icon = item.icon;

                const isActive =
                  activeTab === item.id;

                const isLocked =
                  item.id ===
                    'analytics' &&
                  !planRules.analytics;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      handleNavigation(
                        item.id
                      )
                    }
                    disabled={isLocked}
                    title={
                      isLocked
                        ? 'Analytics is available with Expert, Category Featured, and Category Exclusive.'
                        : undefined
                    }
                    className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                      isLocked
                        ? 'cursor-not-allowed bg-gray-50 text-gray-400'
                        : isActive
                          ? 'bg-[#1FA8A1] text-white'
                          : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="h-4 w-4" />

                    {item.label}

                    {isLocked && (
                      <Lock className="h-3.5 w-3.5" />
                    )}
                  </button>
                );
              }
            )}
            {isAdmin && (
              <Link to="/admin" className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-100">
                <ShieldCheck className="h-4 w-4" />
                Admin Dashboard
              </Link>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}
