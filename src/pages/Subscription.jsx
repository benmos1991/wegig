import React from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Crown, Check, Zap, Shield, Star, ArrowLeft, Loader2, Sparkles, Rocket, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function SubscriptionPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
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

  const { data: subscription } = useQuery({
    queryKey: ['subscription', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const subs = await base44.entities.Subscription.filter({ 
        user_id: user.id, 
        is_active: true 
      }, '-created_date', 1);
      return subs[0] || null;
    },
    enabled: !!user?.id,
  });

  const subscribeMutation = useMutation({
    mutationFn: async (plan) => {
      const { data } = await base44.functions.invoke('createSubscriptionCheckout', {
        user_id: user.id,
        plan: plan
      });
      
      // Check if running in iframe
      if (window.self !== window.top) {
        alert('תשלום אפשרי רק מאפליקציה מפורסמת. אנא פתח את האפליקציה בחלון חדש.');
        return;
      }

      // Redirect to Stripe checkout
      window.location.href = data.checkout_url;
    },
  });

  const cancelSubscriptionMutation = useMutation({
    mutationFn: async () => {
      await base44.entities.Subscription.update(subscription.id, {
        is_active: false,
        cancelled_at: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscription'] });
      alert('המנוי בוטל בהצלחה. לא תחויב יותר.');
    },
  });

  const plans = [
    {
      id: 'basis',
      name: 'בסיס',
      price: 29,
      jobs: 3,
      icon: Rocket,
      description: 'התחלה חזקה',
      features: ['3 עבודות', 'תמיכה בסיסית', 'גישה למערכת'],
      badge: 'מתחילים'
    },
    {
      id: 'momentum',
      name: 'תנופה',
      price: 59,
      jobs: 10,
      icon: TrendingUp,
      description: 'התקדמות מהירה',
      features: ['10 עבודות', 'תמיכה מועדפת', 'דוחות מתקדמים'],
      badge: 'מומלץ'
    },
    {
      id: 'unlimited',
      name: 'ללא הגבלה',
      price: 99,
      jobs: -1,
      icon: Crown,
      description: 'חופש מוחלט',
      features: ['עבודות ללא הגבלה', 'תמיכה VIP', 'גישה מוקדמת לפיצ\'רים'],
      badge: 'המומלץ ביותר',
      recurring: true
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#004080]/5 via-white to-[#88D64C]/5 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button 
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-white rounded-lg transition-colors"
          >
            <ArrowLeft className="w-6 h-6 rotate-180" />
          </button>
          <h1 className="text-2xl font-bold">בחר את החבילה שלך</h1>
        </div>

        {/* Current Status */}
        {subscription && (
          <Card className={`mb-6 rounded-xl ${
            subscription.jobs_remaining <= 2 && subscription.jobs_included !== -1
              ? 'border-orange-500 bg-gradient-to-r from-orange-50 to-red-50'
              : 'border-[#7CC546] bg-gradient-to-r from-[#004080]/10 to-[#88D64C]/10'
          }`}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Crown className={`w-8 h-8 ${
                    subscription.jobs_remaining <= 2 && subscription.jobs_included !== -1
                      ? 'text-orange-500'
                      : 'text-[#7CC546]'
                  }`} />
                  <div>
                    <p className="font-bold text-lg">
                      {subscription.jobs_remaining === 0 
                        ? 'החבילה נגמרה' 
                        : subscription.jobs_remaining <= 2 && subscription.jobs_included !== -1
                        ? 'החבילה כמעט נגמרת!'
                        : 'יש לך חבילה פעילה! 🎉'
                      }
                    </p>
                    <p className="text-sm text-gray-600">
                      {subscription.jobs_included === -1 ? 
                        'חבילה ללא הגבלה' : 
                        `נותרו ${subscription.jobs_remaining} עבודות מתוך ${subscription.jobs_included}`
                      }
                      {subscription.end_date && ` | תוקף עד ${new Date(subscription.end_date).toLocaleDateString('he-IL')}`}
                    </p>
                  </div>
                </div>
                {subscription.jobs_included !== -1 && (
                  <div className="text-center">
                    <div className="relative w-20 h-20">
                      <svg className="transform -rotate-90 w-20 h-20">
                        <circle
                          cx="40"
                          cy="40"
                          r="32"
                          stroke="#e5e7eb"
                          strokeWidth="8"
                          fill="none"
                        />
                        <circle
                          cx="40"
                          cy="40"
                          r="32"
                          stroke={subscription.jobs_remaining <= 2 ? '#f97316' : '#7CC546'}
                          strokeWidth="8"
                          fill="none"
                          strokeDasharray={`${(subscription.jobs_remaining / subscription.jobs_included) * 200} 200`}
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className={`text-xl font-bold ${
                          subscription.jobs_remaining <= 2 ? 'text-orange-600' : 'text-[#003366]'
                        }`}>
                          {Math.round((subscription.jobs_remaining / subscription.jobs_included) * 100)}%
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              {subscription.is_recurring && (
                <div className="mt-4 pt-4 border-t">
                  <Button
                    onClick={() => {
                      if (window.confirm('האם אתה בטוח שברצונך לבטל את המנוי? לא תחויב יותר אך המנוי יפוג בתום התקופה הנוכחית.')) {
                        cancelSubscriptionMutation.mutate();
                      }
                    }}
                    disabled={cancelSubscriptionMutation.isPending}
                    variant="outline"
                    className="w-full text-red-600 border-red-600 hover:bg-red-50"
                  >
                    {cancelSubscriptionMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin ml-2" />
                    ) : null}
                    ביטול מנוי חודשי
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Plans Grid */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          {plans.map((plan) => {
            const PlanIcon = plan.icon;
            return (
              <Card 
                key={plan.id}
                className={`relative overflow-hidden border-2 transition-all hover:shadow-xl ${
                  plan.id === 'unlimited' ? 'border-purple-500 scale-110 shadow-2xl' : plan.id === 'momentum' ? 'border-[#7CC546] scale-105' : 'border-gray-200'
                }`}
              >
                {plan.badge && (
                  <Badge className="absolute top-4 left-4 bg-gradient-to-r from-[#004080] to-[#88D64C] text-white">
                    {plan.badge}
                  </Badge>
                )}
                <CardContent className="p-6 text-center">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#004080]/10 to-[#88D64C]/10 flex items-center justify-center mx-auto mb-4">
                    <PlanIcon className="w-8 h-8 text-[#003366]" />
                  </div>
                  <h3 className="text-xl font-bold mb-2">{plan.name}</h3>
                  <p className="text-sm text-gray-500 mb-4">{plan.description}</p>
                  
                  <div className="mb-4">
                    <div className="flex items-baseline justify-center gap-1">
                      <span className="text-4xl font-bold text-[#003366]">₪{plan.price}</span>
                      {plan.recurring && <span className="text-gray-500">/חודש</span>}
                    </div>
                    <p className="text-sm text-gray-500 mt-1">
                      {plan.jobs === -1 ? 'ללא הגבלת עבודות' : `${plan.jobs} עבודות`}
                    </p>
                  </div>

                  <ul className="space-y-2 mb-6 text-sm text-right">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-[#7CC546] flex-shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <Button
                    onClick={() => subscribeMutation.mutate(plan.id)}
                    disabled={subscribeMutation.isPending}
                    className={`w-full ${
                      plan.id === 'momentum' 
                        ? 'bg-gradient-to-r from-[#004080] to-[#88D64C] text-white' 
                        : 'bg-white text-[#003366] border-2 border-[#003366]'
                    }`}
                  >
                    {subscribeMutation.isPending ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      'בחר חבילה'
                    )}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* FAQ */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">שאלות נפוצות</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="font-semibold text-sm mb-1">איך עובדות החבילות?</p>
              <p className="text-sm text-gray-600">כל חבילה כוללת מספר עבודות שניתן לפרסם. בחבילת פרימיום אין הגבלה.</p>
            </div>
            <div>
              <p className="font-semibold text-sm mb-1">מה קורה כשנגמרות העבודות?</p>
              <p className="text-sm text-gray-600">תוכל לרכוש חבילה חדשה בכל עת. בחבילת פרימיום החיוב חודשי אוטומטי.</p>
            </div>
            <div>
              <p className="font-semibold text-sm mb-1">ניתן לבטל?</p>
              <p className="text-sm text-gray-600">חבילות ההתחלה והצמיחה חד-פעמיות. חבילת פרימיום ניתנת לביטול בכל עת.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}