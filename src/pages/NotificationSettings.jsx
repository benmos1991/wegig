import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { 
  Bell, 
  MapPin, 
  DollarSign, 
  Sparkles,
  ChevronLeft,
  Save,
  Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';

const categories = [
  { id: 'cleaning', name: 'ניקיון', icon: '🧹' },
  { id: 'assembly', name: 'הרכבה', icon: '🔧' },
  { id: 'delivery', name: 'שליחויות', icon: '📦' },
  { id: 'hanging', name: 'תלייה', icon: '🖼️' },
  { id: 'tutoring', name: 'עזרה בלימודים', icon: '📚' },
  { id: 'errands', name: 'תור לדואר', icon: '📮' },
  { id: 'rides', name: 'טרמפים', icon: '🚗' },
  { id: 'other', name: 'אחר', icon: '⚡' }
];

export default function NotificationSettingsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [preferences, setPreferences] = useState({
    enabled: true,
    categories: [],
    radius_km: 10,
    min_price: null,
    max_price: null,
    ai_personalization: true
  });

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const { data: profile, isLoading } = useQuery({
    queryKey: ['userProfile', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const profiles = await base44.entities.UserProfile.filter({ user_id: user.id });
      return profiles[0] || null;
    },
    enabled: !!user?.id,
  });

  useEffect(() => {
    if (profile?.notification_preferences) {
      setPreferences({
        enabled: profile.notification_preferences.enabled ?? true,
        categories: profile.notification_preferences.categories || [],
        radius_km: profile.notification_preferences.radius_km || 10,
        min_price: profile.notification_preferences.min_price || null,
        max_price: profile.notification_preferences.max_price || null,
        ai_personalization: profile.notification_preferences.ai_personalization ?? true
      });
    }
  }, [profile]);

  const updatePreferencesMutation = useMutation({
    mutationFn: async (newPreferences) => {
      return base44.entities.UserProfile.update(profile.id, {
        notification_preferences: newPreferences
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['userProfile', user?.id]);
      toast.success('ההגדרות נשמרו בהצלחה!');
    },
  });

  const toggleCategory = (categoryId) => {
    const newCategories = preferences.categories.includes(categoryId)
      ? preferences.categories.filter(c => c !== categoryId)
      : [...preferences.categories, categoryId];
    
    const newPreferences = { ...preferences, categories: newCategories };
    setPreferences(newPreferences);
    updatePreferencesMutation.mutate(newPreferences);
  };

  const handleToggleEnabled = (checked) => {
    const newPreferences = { ...preferences, enabled: checked };
    setPreferences(newPreferences);
    updatePreferencesMutation.mutate(newPreferences);
  };

  const handleToggleAI = (checked) => {
    const newPreferences = { ...preferences, ai_personalization: checked };
    setPreferences(newPreferences);
    updatePreferencesMutation.mutate(newPreferences);
  };

  const handleSave = () => {
    updatePreferencesMutation.mutate(preferences);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#1B5E20]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(-1)} className="p-2 -mr-2">
              <ChevronLeft className="w-6 h-6 rotate-180" />
            </button>
            <div>
              <h1 className="text-xl font-bold">הגדרות התראות</h1>
              <p className="text-sm text-gray-500">התאם התראות לפי הצרכים שלך</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {/* Main Toggle */}
        <Card>
          <CardContent className="p-6">
            <button 
              onClick={() => handleToggleEnabled(!preferences.enabled)}
              className="flex items-center justify-between w-full text-right"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#1B5E20]/10 rounded-lg flex items-center justify-center">
                  <Bell className="w-5 h-5 text-[#1B5E20]" />
                </div>
                <div>
                  <p className="font-semibold">התראות</p>
                  <p className="text-sm text-gray-500">הפעל/כבה התראות</p>
                </div>
              </div>
              <Switch
                checked={preferences.enabled}
                onCheckedChange={handleToggleEnabled}
              />
            </button>
          </CardContent>
        </Card>

        {preferences.enabled && (
          <>
            {/* AI Personalization */}
            <Card className="border-[#FF6D00]">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#FF6D00]" />
                  <CardTitle className="text-lg">התאמה אישית חכמה</CardTitle>
                </div>
                <CardDescription>
                  המערכת תלמד את ההעדפות שלך ותשלח התראות מותאמות אישית
                </CardDescription>
              </CardHeader>
              <CardContent>
                <button 
                  onClick={() => handleToggleAI(!preferences.ai_personalization)}
                  className="flex items-center justify-between w-full text-right"
                >
                  <p className="text-sm">הפעל התאמה אישית AI</p>
                  <Switch
                    checked={preferences.ai_personalization}
                    onCheckedChange={handleToggleAI}
                  />
                </button>
              </CardContent>
            </Card>

            {/* Categories */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">קטגוריות עבודה</CardTitle>
                <CardDescription>בחר את הקטגוריות שמעניינות אותך</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-2">
                  {categories.map((category) => (
                    <button
                      key={category.id}
                      onClick={() => toggleCategory(category.id)}
                      className={`p-4 rounded-lg border-2 transition-all ${
                        preferences.categories.includes(category.id)
                          ? 'border-[#1B5E20] bg-[#1B5E20]/5'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="text-2xl mb-1">{category.icon}</div>
                      <p className="text-sm font-medium">{category.name}</p>
                    </button>
                  ))}
                </div>
                {preferences.categories.length === 0 && (
                  <p className="text-center text-gray-400 text-sm mt-4">
                    בחר לפחות קטגוריה אחת
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Location Radius */}
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#1B5E20]" />
                  <CardTitle className="text-lg">רדיוס מיקום</CardTitle>
                </div>
                <CardDescription>
                  קבל התראות על עבודות במרחק של עד {preferences.radius_km} ק"מ
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div dir="ltr">
                  <Slider
                    value={[preferences.radius_km]}
                    onValueChange={([value]) => setPreferences(prev => ({ ...prev, radius_km: value }))}
                    min={1}
                    max={50}
                    step={1}
                    className="w-full"
                  />
                </div>
                <div className="flex justify-between text-sm text-gray-500" dir="ltr">
                  <span>1 km</span>
                  <span className="font-semibold text-[#1B5E20]">{preferences.radius_km} km</span>
                  <span>50 km</span>
                </div>
              </CardContent>
            </Card>

            {/* Price Range */}
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-[#1B5E20]" />
                  <CardTitle className="text-lg">טווח מחירים</CardTitle>
                </div>
                <CardDescription>הגדר מחיר מינימלי ומקסימלי (אופציונלי)</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm mb-2 block">מחיר מינימלי (₪)</Label>
                    <Input
                      type="number"
                      placeholder="ללא הגבלה"
                      value={preferences.min_price || ''}
                      onChange={(e) => setPreferences(prev => ({ 
                        ...prev, 
                        min_price: e.target.value ? Number(e.target.value) : null 
                      }))}
                    />
                  </div>
                  <div>
                    <Label className="text-sm mb-2 block">מחיר מקסימלי (₪)</Label>
                    <Input
                      type="number"
                      placeholder="ללא הגבלה"
                      value={preferences.max_price || ''}
                      onChange={(e) => setPreferences(prev => ({ 
                        ...prev, 
                        max_price: e.target.value ? Number(e.target.value) : null 
                      }))}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Save Button */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-4 safe-area-bottom">
        <div className="max-w-3xl mx-auto">
          <Button 
            onClick={handleSave}
            disabled={updatePreferencesMutation.isPending}
            className="w-full h-12 bg-[#1B5E20] hover:bg-[#1B5E20]/90"
          >
            {updatePreferencesMutation.isPending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <Save className="w-5 h-5 ml-2" />
                שמור הגדרות
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}