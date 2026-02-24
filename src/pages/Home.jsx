import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  PlusCircle,
  Briefcase,
  TrendingUp,
  Star,
  MapPin,
  Clock,
  ChevronLeft,
  Shield,
  Crown,
  Sparkles,
  Zap,
  Lightbulb,
  Loader2 } from
'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { motion } from 'framer-motion';
import RecommendedJobs from '../components/RecommendedJobs';
import RecommendedProviders from '../components/RecommendedProviders';
import AvailabilityToggle from '../components/AvailabilityToggle';

import WelcomeDialog from '../components/WelcomeDialog';
import { AlertCircle } from 'lucide-react';
import confetti from 'canvas-confetti';

const categoryIcons = {
  cleaning: '🧹',
  assembly: '🔧',
  repairs: '🔨',
  delivery: '📦',
  hanging: '🖼️',
  tutoring: '📚',
  errands: '📮',
  rides: '🚗',
  babysitting: '👶',
  dog_walking: '🐕',
  other: '⚡'
};

const categoryNames = {
  cleaning: 'ניקיון',
  assembly: 'פירוק והרכבה',
  repairs: 'תיקונים',
  delivery: 'שליחויות',
  hanging: 'תלייה',
  tutoring: 'עזרה בלימודים',
  errands: 'תור לדואר',
  rides: 'טרמפים',
  babysitting: 'בייביסיטר',
  dog_walking: 'דוגווקר',
  other: 'אחר'
};

export default function HomePage() {
  const navigate = useNavigate();

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me()
  });

  const { data: profile } = useQuery({
    queryKey: ['userProfile', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const profiles = await base44.entities.UserProfile.filter({ user_id: user.id });
      return profiles[0] || null;
    },
    enabled: !!user?.id
  });



  const { data: recentJobs = [], isLoading: jobsLoading } = useQuery({
    queryKey: ['recentJobs'],
    queryFn: async () => {
      return base44.entities.Job.filter({ status: 'open' }, '-created_date', 5);
    }
  });

  const { data: myActiveJobs = [] } = useQuery({
    queryKey: ['myActiveJobs', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const asRequester = await base44.entities.Job.filter({
        requester_id: user.id,
        status: { $in: ['open', 'claimed', 'in_progress', 'provider_arrived'] }
      });
      const asProvider = await base44.entities.Job.filter({
        provider_id: user.id,
        status: { $in: ['claimed', 'in_progress', 'provider_arrived'] }
      });
      return [...asRequester, ...asProvider];
    },
    enabled: !!user?.id
  });

  // System Statistics
  const { data: systemStats } = useQuery({
    queryKey: ['systemStats'],
    queryFn: async () => {
      const [allJobs, allTransactions, allProfiles] = await Promise.all([
      base44.entities.Job.list('', 10000),
      base44.entities.Transaction.list('', 10000),
      base44.entities.UserProfile.list('', 10000)]
      );

      return {
        activeJobs: allJobs.filter((j) => ['claimed', 'in_progress', 'provider_arrived'].includes(j.status)).length,
        openJobs: allJobs.filter((j) => j.status === 'open').length,
        completedJobs: allJobs.filter((j) => j.status === 'completed').length,
        inProgressValue: allTransactions.filter((t) => t.status === 'pending').reduce((sum, t) => sum + (t.amount || 0), 0),
        totalProviders: allProfiles.length
      };
    },
    refetchInterval: 60000
  });

  // AI Recommendations
  const { data: recommendations, isLoading: recommendationsLoading } = useQuery({
    queryKey: ['recommendations', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const response = await base44.functions.invoke('getRecommendations', {});
      return response.data;
    },
    enabled: !!user?.id && !!profile,
    staleTime: 300000 // Cache for 5 minutes
  });

  const needsOnboarding = user && profile === null;
  const needsKYC = profile && profile.kyc_status !== 'verified';
  const isAdmin = user?.role === 'admin';
  const isFirstTimeVisit = profile && !localStorage.getItem(`welcome_shown_${user?.id}`);

  // Auto-redirect to onboarding if user just logged in and has no profile
  useEffect(() => {
    if (needsOnboarding && profile === null) {
      const timer = setTimeout(() => {
        navigate(createPageUrl('Onboarding'));
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [needsOnboarding, profile, navigate]);

  // Trigger confetti when KYC verification is approved (once per user)
  useEffect(() => {
    if (profile && profile.kyc_status === 'verified' && profile.is_verified) {
      const confettiShown = localStorage.getItem(`confetti_shown_${user?.id}`);
      if (!confettiShown) {
        confetti({
          particleCount: 150,
          spread: 100,
          origin: { y: 0.5 },
          duration: 4000
        });
        localStorage.setItem(`confetti_shown_${user?.id}`, 'true');
      }
    }
  }, [profile?.kyc_status, profile?.is_verified, user?.id]);

  // Show loading state while checking user profile
  if (user && profile === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin mx-auto text-[#7CC546] mb-4" />
          <p className="text-gray-600">טוען...</p>
        </div>
      </div>);

  }

  return (
    <div className="min-h-screen pb-8">
      <WelcomeDialog isOpen={isFirstTimeVisit} profile={profile} user={user} />
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-[#004080] via-[#005fa3] to-[#88D64C] text-white py-16 px-4 shadow-xl overflow-hidden">
        {/* Background Image with Opacity */}
        <div
          className="absolute inset-0 bg-cover opacity-20"
          style={{
            backgroundImage: "url('https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/698352a60ffae19a8c0cf3ce/bd2b67576_Gemini_Generated_Image_wk18m1wk18m1wk18.png')",
            backgroundBlendMode: 'overlay',
            backgroundPosition: '65% center'
          }} />

        <div className="max-w-7xl mx-auto relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center">

            <div className="mb-6 md:mb-8 mx-auto max-w-3xl">
              <h2 className="text-white font-bold text-center leading-tight text-4xl md:text-5xl lg:text-6xl" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif', fontWeight: 700, letterSpacing: '-0.02em' }}>החיבור שלך לרווח מיידי

              </h2>
            </div>
            
            <h1 className="text-2xl md:text-4xl lg:text-5xl font-bold mb-2 md:mb-3" style={{ fontFamily: 'IBM Plex Sans Hebrew, Noto Sans Hebrew, sans-serif', fontWeight: 700 }}>
              שלום, {user?.full_name?.split(' ')[0] || 'משתמש'}! 👋
            </h1>
            <p className="text-white/90 text-base md:text-xl" style={{ fontFamily: 'Rubik, sans-serif' }}>
              בחר עכשיו ותתחיל להרוויח כבר היום
            </p>
          </motion.div>

          {/* Quick Actions */}
          <div className="flex flex-col sm:flex-row gap-3 md:gap-4 mt-8 md:mt-12">
            <Link to={createPageUrl('PostJob')} className="flex-1">
              <Button className="w-full h-12 md:h-16 bg-gradient-to-r from-[#004080] to-[#88D64C] hover:from-[#003366] hover:to-[#7CC546] text-white text-base md:text-lg font-semibold rounded-xl shadow-xl hover:shadow-2xl transition-all hover:-translate-y-1" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif', borderRadius: '12px' }}>
                <PlusCircle className="w-5 h-5 md:w-6 md:h-6 ml-2" />
                פרסם עבודה
              </Button>
            </Link>
            <Link to={createPageUrl('FindJobs')} className="flex-1">
              <Button variant="outline" className="w-full h-12 md:h-16 bg-white hover:bg-white/90 text-[#003366] border-2 border-[#003366] hover:border-[#7CC546] text-base md:text-lg font-semibold rounded-xl transition-all hover:-translate-y-1" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif', borderRadius: '12px' }}>
                <Search className="w-5 h-5 md:w-6 md:h-6 ml-2" />
                חפש עבודות
              </Button>
            </Link>
          </div>

          {/* Quick Stats */}
          {profile &&
          <div className="grid grid-cols-3 gap-3 md:gap-6 mt-8 md:mt-12">
              <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="bg-white/15 backdrop-blur-md rounded-2xl md:rounded-3xl p-3 md:p-6 text-center border border-white/20">

                <p className="text-2xl md:text-4xl font-bold" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif' }}>₪{profile.wallet_balance?.toLocaleString() || 0}</p>
                <p className="text-white/80 text-xs md:text-sm mt-1 md:mt-2" style={{ fontFamily: 'Rubik, sans-serif' }}>יתרה בארנק</p>
              </motion.div>
              <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="bg-white/15 backdrop-blur-md rounded-2xl md:rounded-3xl p-3 md:p-6 text-center border border-white/20">

                <p className="text-2xl md:text-4xl font-bold" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif' }}>{profile.jobs_completed || 0}</p>
                <p className="text-white/80 text-xs md:text-sm mt-1 md:mt-2" style={{ fontFamily: 'Rubik, sans-serif' }}>עבודות הושלמו</p>
              </motion.div>
              <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
              className="bg-white/15 backdrop-blur-md rounded-2xl md:rounded-3xl p-3 md:p-6 text-center border border-white/20">

                <div className="flex items-center justify-center gap-1">
                  <Star className="w-4 h-4 md:w-6 md:h-6 text-yellow-400 fill-yellow-400" />
                  <span className="text-2xl md:text-4xl font-bold" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif' }}>{profile.rating ? profile.rating.toFixed(1) : '0.0'}</span>
                </div>
                <p className="text-white/80 text-xs md:text-sm mt-1 md:mt-2" style={{ fontFamily: 'Rubik, sans-serif' }}>דירוג</p>
              </motion.div>
            </div>
          }
        </div>
      </section>



      {/* System Statistics */}
      {isAdmin && systemStats &&
      <div className="max-w-7xl mx-auto px-4 -mt-6 mb-12">
        <Card className="bg-gradient-to-br from-[#003366] to-[#1A2B40] text-white border-0 shadow-2xl rounded-3xl">
            <CardContent className="p-8">
              <h3 className="text-xl font-bold mb-6 flex items-center gap-2" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif' }}>
                <TrendingUp className="w-6 h-6" />
                סטטיסטיקות המערכת
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
                <div className="text-center">
                  <p className="text-4xl font-bold text-[#7CC546]" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif' }}>{systemStats.activeJobs}</p>
                  <p className="text-sm text-white/80 mt-2" style={{ fontFamily: 'Rubik, sans-serif' }}>עבודות פעילות</p>
                </div>
                <div className="text-center">
                  <p className="text-4xl font-bold text-[#88D64C]" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif' }}>{systemStats.openJobs}</p>
                  <p className="text-sm text-white/80 mt-2" style={{ fontFamily: 'Rubik, sans-serif' }}>עבודות פתוחות</p>
                </div>
                <div className="text-center">
                  <p className="text-4xl font-bold text-[#7CC546]" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif' }}>{systemStats.completedJobs}</p>
                  <p className="text-sm text-white/80 mt-2" style={{ fontFamily: 'Rubik, sans-serif' }}>עבודות הושלמו</p>
                </div>
                <div className="text-center">
                  <p className="text-4xl font-bold text-[#88D64C]" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif' }}>₪{systemStats.inProgressValue.toLocaleString()}</p>
                  <p className="text-sm text-white/80 mt-2" style={{ fontFamily: 'Rubik, sans-serif' }}>בתהליך</p>
                </div>
                <div className="text-center">
                  <p className="text-4xl font-bold text-[#7CC546]" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif' }}>{systemStats.totalProviders}</p>
                  <p className="text-sm text-white/80 mt-2" style={{ fontFamily: 'Rubik, sans-serif' }}>מבצעים</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      }

      {/* Alerts */}
      <div className="max-w-7xl mx-auto px-4 space-y-4">
        {needsOnboarding &&
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Link to={createPageUrl('Onboarding')}>
              <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white border-0">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Sparkles className="w-6 h-6" />
                    <div>
                      <p className="font-semibold">השלם את הפרופיל שלך</p>
                      <p className="text-white/80 text-sm">כדי להתחיל להשתמש באפליקציה</p>
                    </div>
                  </div>
                  <ChevronLeft className="w-5 h-5" />
                </CardContent>
              </Card>
            </Link>
          </motion.div>
        }

        {needsKYC && !needsOnboarding &&
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Link to={createPageUrl('KYC')}>
              <Card className="bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Shield className="w-6 h-6" />
                    <div>
                      <p className="font-semibold">אמת את החשבון שלך</p>
                      <p className="text-white/80 text-sm">נדרש לפני פרסום או קבלת עבודות</p>
                    </div>
                  </div>
                  <ChevronLeft className="w-5 h-5" />
                </CardContent>
              </Card>
            </Link>
          </motion.div>
        }

        {/* Availability Toggle */}
        {profile && !needsKYC &&
        <AvailabilityToggle profile={profile} />
        }


      </div>

      {/* Active Jobs */}
      {myActiveJobs.length > 0 &&
      <section className="max-w-7xl mx-auto px-4 mt-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">עבודות פעילות</h2>
            <Link to={createPageUrl('MyJobs')} className="text-[#1DBA9E] text-sm font-medium flex items-center hover:text-[#00B8A9] transition-colors" style={{ fontFamily: 'Rubik, sans-serif' }}>
              הצג הכל
              <ChevronLeft className="w-4 h-4" />
            </Link>
          </div>
          <div className="space-y-3">
            {myActiveJobs.slice(0, 2).map((job) =>
          <Link key={job.id} to={createPageUrl(`JobDetails?id=${job.id}`)}>
              <Card className="hover:shadow-xl transition-all hover:-translate-y-1 border-r-4 border-r-[#7CC546] rounded-2xl bg-white shadow-sm">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-2xl">{categoryIcons[job.category]}</span>
                        <h3 className="font-semibold text-gray-900" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif' }}>{job.title}</h3>
                      </div>
                      <div className="flex items-center gap-3 text-sm text-gray-500" style={{ fontFamily: 'Rubik, sans-serif' }}>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          {job.location?.city || 'לא צוין'}
                        </span>
                      </div>
                    </div>
                    <div className="text-left">
                      <Badge className={`
                        ${job.status === 'open' ? 'bg-[#7CC546]/10 text-[#7CC546]' : ''}
                        ${job.status === 'claimed' ? 'bg-[#004080]/10 text-[#004080]' : ''}
                        ${job.status === 'in_progress' ? 'bg-[#88D64C]/10 text-[#88D64C]' : ''}
                      `} style={{ fontFamily: 'Rubik, sans-serif' }}>
                        {job.status === 'open' && 'פתוח'}
                        {job.status === 'claimed' && 'נתפס'}
                        {job.status === 'in_progress' && 'בביצוע'}
                        {job.status === 'provider_arrived' && 'הגיע'}
                      </Badge>
                      <p className="text-xl font-bold text-[#003366] mt-1" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif' }}>₪{job.price}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              </Link>
          )}
          </div>
        </section>
      }

      {/* AI Recommendations for Jobs */}
      {recommendations?.recommended_jobs && recommendations.recommended_jobs.length > 0 &&
      <section className="max-w-7xl mx-auto px-4 mt-8">
          <div className="flex items-center gap-2 mb-6">
            <div className="flex items-center gap-2">
              <Lightbulb className="w-6 h-6 text-[#7CC546]" />
              <h2 className="text-2xl font-bold text-[#003366]" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif' }}>מומלץ במיוחד בשבילך</h2>
            </div>
            <Badge className="bg-gradient-to-r from-[#004080] to-[#88D64C] text-white shadow-sm" style={{ fontFamily: 'Rubik, sans-serif' }}>
              <Sparkles className="w-3 h-3 ml-1" />
              AI
            </Badge>
          </div>
          <RecommendedJobs jobs={recommendations.recommended_jobs} />
        </section>
      }

      {/* AI Recommendations for Providers */}
      {recommendations?.recommended_providers && recommendations.recommended_providers.length > 0 &&
      <section className="max-w-7xl mx-auto px-4 mt-8">
          <div className="flex items-center gap-2 mb-6">
            <div className="flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-[#7CC546]" />
              <h2 className="text-2xl font-bold text-[#003366]" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif' }}>מבצעים מומלצים לעבודות שלך</h2>
            </div>
            <Badge className="bg-gradient-to-r from-[#004080] to-[#88D64C] text-white shadow-sm" style={{ fontFamily: 'Rubik, sans-serif' }}>
              <Sparkles className="w-3 h-3 ml-1" />
              AI
            </Badge>
          </div>
          <RecommendedProviders providers={recommendations.recommended_providers} />
        </section>
      }

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 mt-8 md:mt-12">
        <h2 className="text-xl md:text-2xl font-bold text-[#003366] mb-4 md:mb-6" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif' }}>קטגוריות</h2>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3 md:gap-4">
          {Object.entries(categoryNames).map(([key, name]) =>
          <Link
            key={key}
            to={createPageUrl(`PostJob?category=${key}`)}
            className="flex flex-col items-center p-3 md:p-5 bg-white rounded-xl md:rounded-2xl shadow-md hover:shadow-xl transition-all hover:-translate-y-2 hover:border-[#7CC546] border-2 border-transparent">

              <span className="text-3xl md:text-5xl mb-2 md:mb-3">{categoryIcons[key]}</span>
              <span className="text-xs md:text-sm font-medium text-[#1A2B40] text-center" style={{ fontFamily: 'Rubik, sans-serif' }}>{name}</span>
            </Link>
          )}
        </div>
      </section>

      {/* Recent Jobs */}
      <section className="max-w-7xl mx-auto px-4 mt-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-[#003366]" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif' }}>עבודות אחרונות</h2>
          <Link to={createPageUrl('FindJobs')} className="text-[#7CC546] text-sm font-medium flex items-center hover:text-[#88D64C] transition-colors" style={{ fontFamily: 'Rubik, sans-serif' }}>
            הצג הכל
            <ChevronLeft className="w-4 h-4" />
          </Link>
        </div>
        
        {jobsLoading ?
        <div className="space-y-3">
            {[1, 2, 3].map((i) =>
          <Card key={i}>
                <CardContent className="p-4">
                  <Skeleton className="h-6 w-48 mb-2" />
                  <Skeleton className="h-4 w-32" />
                </CardContent>
              </Card>
          )}
          </div> :
        recentJobs.length === 0 ?
        <Card className="bg-gray-50">
            <CardContent className="p-8 text-center">
              <Briefcase className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">אין עבודות פתוחות כרגע</p>
            </CardContent>
          </Card> :

        <div className="space-y-4">
            {recentJobs.map((job) =>
          <Link key={job.id} to={createPageUrl(`JobDetails?id=${job.id}`)}>
                <Card className="hover:shadow-xl transition-all hover:-translate-y-1 rounded-2xl bg-white shadow-sm">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between">
                      <div className="flex gap-3">
                        <span className="text-4xl">{categoryIcons[job.category]}</span>
                        <div>
                          <h3 className="font-semibold text-[#003366]" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif' }}>{job.title}</h3>
                          <p className="text-sm text-[#1A2B40]/70 line-clamp-1" style={{ fontFamily: 'Rubik, sans-serif' }}>{job.description}</p>
                          <div className="flex items-center gap-3 mt-2 text-sm text-[#1A2B40]/70" style={{ fontFamily: 'Rubik, sans-serif' }}>
                            <span className="flex items-center gap-1">
                              <MapPin className="w-4 h-4" />
                              {job.location?.city || 'לא צוין'}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-4 h-4" />
                              {new Date(job.created_date).toLocaleDateString('he-IL')}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-left">
                        <p className="text-2xl font-bold text-[#003366]" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif' }}>₪{job.price}</p>
                        <Badge variant="outline" className="text-[#7CC546] border-[#7CC546]" style={{ fontFamily: 'Rubik, sans-serif' }}>
                          פתוח
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
          )}
          </div>
        }
      </section>

      {/* How it Works */}
      <section className="max-w-7xl mx-auto px-4 mt-16 mb-12">
        <h2 className="text-3xl font-bold text-[#003366] mb-10 text-center" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif' }}>איך זה עובד?</h2>
        <div className="grid md:grid-cols-3 gap-8">
          <Card className="text-center hover:shadow-2xl transition-all rounded-3xl bg-white shadow-sm border-0">
            <CardContent className="p-8">
              <div className="w-20 h-20 bg-gradient-to-br from-[#004080]/20 to-[#88D64C]/20 rounded-full flex items-center justify-center mx-auto mb-5">
                <PlusCircle className="w-10 h-10 text-[#003366]" />
              </div>
              <h3 className="font-semibold mb-3 text-lg text-[#003366]" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif' }}>1. פרסם עבודה</h3>
              <p className="text-[#1A2B40]/70 text-sm" style={{ fontFamily: 'Rubik, sans-serif' }}>תאר את המשימה, הוסף תמונות וקבע מחיר</p>
            </CardContent>
          </Card>
          <Card className="text-center hover:shadow-2xl transition-all rounded-3xl bg-white shadow-sm border-0">
            <CardContent className="p-8">
              <div className="w-20 h-20 bg-[#7CC546]/10 rounded-full flex items-center justify-center mx-auto mb-5">
                <Zap className="w-10 h-10 text-[#7CC546]" />
              </div>
              <h3 className="font-semibold mb-3 text-lg text-[#003366]" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif' }}>2. התאמה מיידית</h3>
              <p className="text-[#1A2B40]/70 text-sm" style={{ fontFamily: 'Rubik, sans-serif' }}>מבצעים באזור מקבלים התראה ותופסים את העבודה</p>
            </CardContent>
          </Card>
          <Card className="text-center hover:shadow-2xl transition-all rounded-3xl bg-white shadow-sm border-0">
            <CardContent className="p-8">
              <div className="w-20 h-20 bg-[#7CC546]/10 rounded-full flex items-center justify-center mx-auto mb-5">
                <Star className="w-10 h-10 text-[#7CC546]" />
              </div>
              <h3 className="font-semibold mb-3 text-lg text-[#003366]" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif' }}>3. ביצוע ותשלום</h3>
              <p className="text-[#1A2B40]/70 text-sm" style={{ fontFamily: 'Rubik, sans-serif' }}>העבודה מתבצעת והתשלום מועבר בבטחה</p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-4 py-8 mt-8 border-t border-gray-200">
        <div className="text-center">
          <p className="text-sm text-gray-600 mb-2">
            על ידי שימוש בשירות אתה מסכים ל
            <Link to={createPageUrl('Terms')} className="text-[#7CC546] hover:text-[#88D64C] font-medium mx-1">
              תקנון ומדיניות החזרים וביטולים
            </Link>
          </p>
          <p className="text-xs text-gray-500">© 2026 WeGig. כל הזכויות שמורות.</p>
        </div>
      </footer>
    </div>);

}