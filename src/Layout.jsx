import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from './utils';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { 
  Home, 
  Search, 
  PlusCircle, 
  Wallet, 
  User,
  Bell,
  Menu,
  X,
  Shield,
  Crown,
  LogOut,
  Settings,
  Briefcase,
  MessageSquare,
  MessageCircle,
  TrendingUp,
  MapPin
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import RealtimeNotifications from '@/components/RealtimeNotifications';
import PushNotifications from '@/components/PushNotifications';
import { Toaster } from '@/components/ui/sonner';


export default function Layout({ children, currentPageName }) {
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      try {
        return await base44.auth.me();
      } catch (error) {
        return null; // User not logged in
      }
    },
  });

  const { data: profile } = useQuery({
    queryKey: ['userProfile', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const profiles = await base44.entities.UserProfile.filter({ user_id: user.id });
      return profiles[0] || null;
    },
    enabled: !!user?.id,
  });



  const { data: unreadNotifications = [] } = useQuery({
    queryKey: ['unreadNotifications', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      return base44.entities.Notification.filter({ user_id: user.id, is_read: false });
    },
    enabled: !!user?.id,
    refetchInterval: 30000,
  });

  const isAdmin = user?.role === 'admin';

  const { data: pendingVerifications = [] } = useQuery({
    queryKey: ['pendingVerifications'],
    queryFn: async () => {
      return base44.entities.VerificationRequest.filter({ status: 'submitted' });
    },
    enabled: isAdmin,
    refetchInterval: 30000,
  });
  const isPro = profile?.is_pro;
  const isVerified = profile?.is_verified;

  const navItems = [
    { name: 'בית', icon: Home, page: 'Home' },
    { name: 'חיפוש עבודות', icon: Search, page: 'FindJobs' },
    { name: 'מפה', icon: TrendingUp, page: 'JobHeatmap' },
    { name: 'פרסם עבודה', icon: PlusCircle, page: 'PostJob' },
    { name: 'העבודות שלי', icon: Briefcase, page: 'MyJobs' },
  ];

  const handleLogout = async () => {
    await base44.auth.logout();
  };

  // Hide layout on certain pages
  const hideLayout = ['Onboarding', 'KYC'].includes(currentPageName);
  
  if (hideLayout) {
    return <div dir="rtl" className="min-h-screen bg-gray-50">{children}</div>;
  }

  return (
    <div dir="rtl" className="min-h-screen bg-gray-50 flex flex-col">
      <RealtimeNotifications />
      <PushNotifications />
      <Toaster position="top-center" dir="rtl" />
      <style>{`
        :root {
          --primary: #003366;
          --primary-light: #004080;
          --primary-gradient-start: #004080;
          --primary-gradient-end: #88D64C;
          --success: #7CC546;
          --cta: #7CC546;
          --dark-bg: #1A2B40;
          --text-light: #F7F9FC;
          --secondary-bg: #F7F9FC;
          --body-text: #1A2B40;
        }

        .btn-primary {
          background: linear-gradient(45deg, #004080 0%, #88D64C 100%);
          transition: all 0.3s ease;
          border-radius: 12px;
        }

        .btn-primary:hover {
          background: linear-gradient(45deg, #003366 0%, #7CC546 100%);
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(0, 64, 128, 0.4);
        }

        .btn-cta {
          background: linear-gradient(45deg, #004080 0%, #88D64C 100%);
          transition: all 0.3s ease;
          border-radius: 12px;
        }

        .btn-cta:hover {
          background: linear-gradient(45deg, #003366 0%, #7CC546 100%);
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(124, 197, 70, 0.4);
        }
      `}</style>
      
      {/* Top Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link to={createPageUrl('Home')} className="flex items-center">
            <img 
              src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/698352a60ffae19a8c0cf3ce/91893ac0b_WeGig-Logo.png" 
              alt="WeGig" 
              className="h-20 w-auto object-contain"
            />
          </Link>



          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <Link
                key={item.page}
                to={createPageUrl(item.page)}
                className={`flex items-center gap-1.5 md:gap-2 px-3 md:px-4 py-2 rounded-xl transition-all ${
                  currentPageName === item.page
                    ? 'bg-gradient-to-r from-[#004080] to-[#88D64C] text-white shadow-md'
                    : 'text-[#1A2B40] hover:bg-[#F7F9FC]'
                }`}
              >
                <item.icon className="w-4 h-4 md:w-5 md:h-5" />
                <span className="text-xs md:text-sm font-medium">{item.name}</span>
              </Link>
              ))}

              <Link
              to={createPageUrl('AIAssistant')}
              className={`flex items-center gap-1.5 md:gap-2 px-3 md:px-4 py-2 rounded-xl transition-all ${
                currentPageName === 'AIAssistant'
                  ? 'bg-gradient-to-r from-[#004080] to-[#88D64C] text-white shadow-md'
                  : 'text-[#1A2B40] hover:bg-[#F7F9FC]'
              }`}
              >
              <MessageCircle className="w-4 h-4 md:w-5 md:h-5" />
              <span className="text-xs md:text-sm font-medium">עוזר AI</span>
              </Link>

              {isAdmin && (
                <Link
                  to={createPageUrl('AdminVerifications')}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#7CC546] text-white shadow-md hover:bg-[#6BB535] transition-all relative"
                >
                  <Shield className="w-5 h-5" />
                  <span className="text-sm font-medium">אימותים</span>
                  {pendingVerifications.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center shadow-sm">
                      {pendingVerifications.length}
                    </span>
                  )}
                </Link>
              )}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-3">
            {/* Pro Badge */}
            {isPro && (
              <Badge className="bg-gradient-to-r from-[#004080] to-[#88D64C] text-white border-0 shadow-sm">
                <Crown className="w-3 h-3 ml-1" />
                PRO
              </Badge>
            )}

            {/* Notifications */}
            <div className="flex items-center gap-1">
              <Link to={createPageUrl('NotificationSettings')} className="p-2 hover:bg-[#F7F9FC] rounded-lg transition-all">
                <Settings className="w-5 h-5 text-[#003366]" />
              </Link>
              <Link to={createPageUrl('Notifications')} className="relative p-2 hover:bg-[#F7F9FC] rounded-lg transition-all">
                <Bell className="w-5 h-5 text-[#003366]" />
                {unreadNotifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#7CC546] text-white text-xs rounded-full flex items-center justify-center shadow-sm">
                    {unreadNotifications.length > 9 ? '9+' : unreadNotifications.length}
                  </span>
                )}
              </Link>
            </div>

            {/* Profile Menu - Desktop */}
            <div className="hidden md:flex items-center">
              <Link 
                to={createPageUrl('Profile')}
                className="flex items-center gap-2 p-2 hover:bg-[#F7F9FC] rounded-lg transition-all"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#004080]/20 to-[#88D64C]/20 flex items-center justify-center overflow-hidden">
                    {profile?.profile_image ? (
                      <img src={profile.profile_image} alt="" className="w-full h-full object-cover object-center" />
                    ) : (
                      <User className="w-4 h-4 text-[#003366]" />
                    )}
                </div>
                {isVerified && <Shield className="w-4 h-4 text-[#7CC546]" />}
              </Link>
            </div>

            {/* Admin Link */}
            {isAdmin && (
              <Link 
                to={createPageUrl('Admin')}
                className="hidden md:flex items-center gap-2 px-3 py-2 bg-[#003366] text-white rounded-xl text-sm hover:bg-[#004080] transition-all shadow-sm"
              >
                <Settings className="w-4 h-4" />
                ניהול
              </Link>
            )}

            {/* Mobile Menu */}
            <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-80 overflow-y-auto" dir="rtl">
                <div className="flex flex-col min-h-full pb-6">


                  {/* Profile Section */}
                  <div className="flex items-center gap-3 pb-6 border-b">
                    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#004080]/20 to-[#88D64C]/20 flex items-center justify-center overflow-hidden">
                      {profile?.profile_image ? (
                        <img src={profile.profile_image} alt="" className="w-full h-full object-cover object-center" />
                      ) : (
                        <User className="w-7 h-7 text-[#003366]" />
                      )}
                    </div>
                    <div>
                      <p className="font-semibold">{user?.full_name || 'משתמש'}</p>
                      <div className="flex items-center gap-2">
                        {isVerified && (
                          <Badge variant="outline" className="text-[#7CC546] border-[#7CC546]">
                            <Shield className="w-3 h-3 ml-1" />
                            מאומת
                          </Badge>
                        )}
                        {isPro && (
                          <Badge className="bg-gradient-to-r from-[#004080] to-[#88D64C] text-white border-0">PRO</Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Navigation */}
                  <nav className="flex-1 py-4 space-y-1">
                                {navItems.map((item) => (
                                  <Link
                                    key={item.page}
                                    to={createPageUrl(item.page)}
                                    onClick={() => setIsMenuOpen(false)}
                                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                                      currentPageName === item.page
                                        ? 'bg-gradient-to-r from-[#004080] to-[#88D64C] text-white shadow-md'
                                        : 'text-[#1A2B40] hover:bg-[#F7F9FC]'
                                        }`}
                                  >
                                    <item.icon className="w-5 h-5" />
                                    <span className="font-medium">{item.name}</span>
                                  </Link>
                                ))}

                                <Link
                                  to={createPageUrl('Chat')}
                                  onClick={() => setIsMenuOpen(false)}
                                  className="flex items-center gap-3 px-4 py-3 rounded-xl text-[#1A2B40] hover:bg-[#F7F9FC] transition-all"
                                >
                                  <MessageCircle className="w-5 h-5" />
                                  <span className="font-medium">הודעות</span>
                                </Link>

                                <Link
                                  to={createPageUrl('Profile')}
                                  onClick={() => setIsMenuOpen(false)}
                                  className="flex items-center gap-3 px-4 py-3 rounded-xl text-[#1A2B40] hover:bg-[#F7F9FC] transition-all"
                                >
                                  <User className="w-5 h-5" />
                                  <span className="font-medium">הפרופיל שלי</span>
                                </Link>

                                <Link
                                to={createPageUrl('NotificationSettings')}
                                onClick={() => setIsMenuOpen(false)}
                                className="flex items-center gap-3 px-4 py-3 rounded-xl text-[#1A2B40] hover:bg-[#F7F9FC] transition-all"
                                >
                                <Bell className="w-5 h-5" />
                                <span className="font-medium">הגדרות התראות</span>
                                </Link>

                                <Link
                                to={createPageUrl('JobHistory')}
                                onClick={() => setIsMenuOpen(false)}
                                className="flex items-center gap-3 px-4 py-3 rounded-xl text-[#1A2B40] hover:bg-[#F7F9FC] transition-all"
                                >
                                <Briefcase className="w-5 h-5" />
                                <span className="font-medium">היסטוריית עבודות</span>
                                </Link>



                                <Link
                                to={createPageUrl('Help')}
                                onClick={() => setIsMenuOpen(false)}
                                className="flex items-center gap-3 px-4 py-3 rounded-xl text-[#1A2B40] hover:bg-[#F7F9FC] transition-all"
                                >
                                <MessageSquare className="w-5 h-5" />
                                <span className="font-medium">מרכז תמיכה</span>
                                </Link>

                                <Link
                                to={createPageUrl('Terms')}
                                onClick={() => setIsMenuOpen(false)}
                                className="flex items-center gap-3 px-4 py-3 rounded-xl text-[#1A2B40] hover:bg-[#F7F9FC] transition-all"
                                >
                                <Shield className="w-5 h-5" />
                                <span className="font-medium">תנאי שימוש ופרטיות</span>
                                </Link>



                                {isAdmin && (
                                <>
                                <Link
                                to={createPageUrl('AdminVerifications')}
                                onClick={() => setIsMenuOpen(false)}
                                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#7CC546] text-white shadow-md hover:bg-[#6BB535] transition-all relative"
                                >
                                <Shield className="w-5 h-5" />
                                <span className="font-medium">אימותים</span>
                                {pendingVerifications.length > 0 && (
                                  <Badge className="bg-red-500 text-white mr-auto">{pendingVerifications.length}</Badge>
                                )}
                                </Link>
                                <Link
                                to={createPageUrl('Admin')}
                                onClick={() => setIsMenuOpen(false)}
                                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#003366] text-white shadow-md hover:bg-[#004080] transition-all"
                                >
                                <Settings className="w-5 h-5" />
                                <span className="font-medium">ניהול מערכת</span>
                                </Link>
                                </>
                                )}
                  </nav>

                  {/* Logout */}
                  <div className="pt-4 border-t">
                    <Button 
                      variant="ghost" 
                      className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50"
                      onClick={handleLogout}
                    >
                      <LogOut className="w-5 h-5 ml-2" />
                      התנתק
                    </Button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {children}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 safe-area-bottom z-50">
        <div className="flex items-center justify-around h-16">
          {[
          { name: 'בית', icon: Home, page: 'Home' },
          { name: 'חיפוש', icon: Search, page: 'FindJobs' },
          { name: 'פרסם', icon: PlusCircle, page: 'PostJob' },
          { name: 'מפה', icon: TrendingUp, page: 'JobHeatmap' },
          { name: 'הודעות', icon: MessageCircle, page: 'Chat' }
          ].map((item) => (
          <Link
            key={item.page}
            to={createPageUrl(item.page)}
            className={`flex flex-col items-center gap-1 px-3 py-2 transition-all ${
              currentPageName === item.page
                ? 'text-[#7CC546] scale-110'
                : 'text-[#003366] hover:text-[#7CC546]'
            }`}
          >
            <item.icon className={`w-5 h-5 transition-all ${item.page === 'PostJob' ? 'w-7 h-7 text-[#7CC546]' : ''}`} />
            <span className="text-xs">{item.name}</span>
          </Link>
          ))}
        </div>
      </nav>

      {/* Spacer for bottom nav on mobile */}
      <div className="h-16 md:hidden" />
    </div>
  );
}