import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  User,
  Phone,
  Mail,
  Camera,
  Check,
  ChevronLeft,
  Loader2,
  Wrench,
  Briefcase
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import confetti from 'canvas-confetti';

const skills = [
  { id: 'cleaning', name: 'ניקיון', icon: '🧹' },
  { id: 'assembly', name: 'הרכבה', icon: '🔧' },
  { id: 'delivery', name: 'שליחויות', icon: '📦' },
  { id: 'hanging', name: 'תלייה', icon: '🖼️' },
  { id: 'tutoring', name: 'עזרה בלימודים', icon: '📚' },
  { id: 'errands', name: 'תור לדואר', icon: '📮' },
];

const equipment = [
  { id: 'car', name: 'רכב', icon: '🚗' },
  { id: 'drill', name: 'מקדחה', icon: '🔧' },
  { id: 'ladder', name: 'סולם', icon: '🪜' },
  { id: 'tools', name: 'ארגז כלים', icon: '🧰' },
  { id: 'cleaning_supplies', name: 'ציוד ניקיון', icon: '🧽' },
];

export default function OnboardingPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    phone: '',
    profile_image: '',
    skills: [],
    equipment: [],
  });
  const [isUploading, setIsUploading] = useState(false);

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const { data: existingProfile } = useQuery({
    queryKey: ['userProfile', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const profiles = await base44.entities.UserProfile.filter({ user_id: user.id });
      return profiles[0] || null;
    },
    enabled: !!user?.id,
  });

  // Redirect if profile exists - use useEffect to avoid state update during render
  useEffect(() => {
    if (existingProfile) {
      navigate(createPageUrl('Home'));
    }
  }, [existingProfile, navigate]);

  const createProfileMutation = useMutation({
    mutationFn: async (data) => {
      return base44.entities.UserProfile.create({
        user_id: user.id,
        ...data,
        kyc_status: 'pending',
        wallet_balance: 0,
        rating: 5.0,
        total_ratings: 0,
        jobs_completed: 0,
        is_verified: false,
        is_pro: false,
        launch_promotion_started: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['userProfile']);
      
      // Confetti animation
      const duration = 3000;
      const end = Date.now() + duration;
      const colors = ['#004080', '#88D64C', '#7CC546', '#FFD700'];

      (function frame() {
        confetti({
          particleCount: 7,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors: colors
        });
        confetti({
          particleCount: 7,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors: colors
        });

        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      }());

      // Welcome message
      setTimeout(() => {
        toast.success('🎉 ברוכים הבאים ל-WeGig!', {
          description: 'פלטפורמה חברתית שמאפשרת לך להרוויח כסף מהזמן הפנוי שלך. קיבלת חודש שימוש חינם!',
          duration: 6000,
        });
      }, 500);

      setTimeout(() => {
        navigate(createPageUrl('KYC'));
      }, 3500);
    },
    onError: () => {
      toast.error('שגיאה ביצירת הפרופיל. נסה שוב.');
    },
  });

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData(prev => ({ ...prev, profile_image: file_url }));
      toast.success('התמונה הועלתה בהצלחה');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('שגיאה בהעלאת התמונה');
    }
    setIsUploading(false);
  };

  const toggleSkill = (skillId) => {
    setFormData(prev => ({
      ...prev,
      skills: prev.skills.includes(skillId)
        ? prev.skills.filter(s => s !== skillId)
        : [...prev.skills, skillId]
    }));
  };

  const toggleEquipment = (equipId) => {
    setFormData(prev => ({
      ...prev,
      equipment: prev.equipment.includes(equipId)
        ? prev.equipment.filter(e => e !== equipId)
        : [...prev.equipment, equipId]
    }));
  };

  const handleSubmit = () => {
    createProfileMutation.mutate(formData);
  };

  const canProceed = () => {
    if (step === 1) return formData.phone.length >= 9;
    if (step === 2) return true;
    if (step === 3) return true;
    return true;
  };

  if (existingProfile) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1B5E20] via-[#2E7D32] to-[#4CAF50]">
      <div className="max-w-lg mx-auto px-4 py-8">
        {/* Progress */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-2 rounded-full transition-all ${
                s === step ? 'w-8 bg-white' : s < step ? 'w-8 bg-white/60' : 'w-8 bg-white/30'
              }`}
            />
          ))}
        </div>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
            >
              <Card className="rounded-3xl shadow-xl">
                <CardContent className="p-8">
                  <div className="text-center mb-8">
                    <div className="w-20 h-20 bg-[#1B5E20]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                      <User className="w-10 h-10 text-[#1B5E20]" />
                    </div>
                    <h1 className="text-2xl font-bold text-gray-900">ברוכים הבאים ל-WeGig!</h1>
                    <p className="text-gray-500 mt-2">בואו נתחיל עם הפרטים הבסיסיים</p>
                  </div>

                  {/* Profile Image */}
                  <div className="flex justify-center mb-6">
                    <label className="relative cursor-pointer">
                      <div className="w-28 h-28 rounded-full bg-gray-100 flex items-center justify-center overflow-hidden border-4 border-[#1B5E20]/20">
                        {formData.profile_image ? (
                          <img 
                            src={formData.profile_image} 
                            alt="Profile" 
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Camera className="w-10 h-10 text-gray-400" />
                        )}
                        {isUploading && (
                          <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-full">
                            <Loader2 className="w-8 h-8 text-white animate-spin" />
                          </div>
                        )}
                      </div>
                      <div className="absolute bottom-0 left-0 w-8 h-8 bg-[#1B5E20] rounded-full flex items-center justify-center">
                        <Camera className="w-4 h-4 text-white" />
                      </div>
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={handleImageUpload}
                      />
                    </label>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <Label className="text-gray-700">מספר טלפון</Label>
                      <div className="relative mt-1">
                        <Phone className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <Input
                          type="tel"
                          placeholder="050-1234567"
                          value={formData.phone}
                          onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                          className="pr-10 h-12 text-lg"
                          dir="ltr"
                        />
                      </div>
                    </div>

                    <div className="bg-gray-50 rounded-xl p-4">
                      <div className="flex items-center gap-2 text-gray-600">
                        <Mail className="w-5 h-5" />
                        <span>{user?.email}</span>
                      </div>
                      <p className="text-xs text-gray-400 mt-1">האימייל מחובר לחשבון שלך</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
            >
              <Card className="rounded-3xl shadow-xl">
                <CardContent className="p-8">
                  <div className="text-center mb-8">
                    <div className="w-20 h-20 bg-[#FF6D00]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Briefcase className="w-10 h-10 text-[#FF6D00]" />
                    </div>
                    <h1 className="text-2xl font-bold text-gray-900">במה אתה טוב?</h1>
                    <p className="text-gray-500 mt-2">בחר את הקטגוריות שבהן תרצה לעבוד</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {skills.map((skill) => (
                      <button
                        key={skill.id}
                        onClick={() => toggleSkill(skill.id)}
                        className={`p-4 rounded-xl border-2 transition-all text-right ${
                          formData.skills.includes(skill.id)
                            ? 'border-[#1B5E20] bg-[#1B5E20]/5'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <span className="text-2xl block mb-2">{skill.icon}</span>
                        <span className="font-medium text-gray-700">{skill.name}</span>
                        {formData.skills.includes(skill.id) && (
                          <Check className="w-5 h-5 text-[#1B5E20] absolute top-2 left-2" />
                        )}
                      </button>
                    ))}
                  </div>

                  <p className="text-sm text-gray-400 text-center mt-4">
                    ניתן לדלג ולעדכן אחר כך
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
            >
              <Card className="rounded-3xl shadow-xl">
                <CardContent className="p-8">
                  <div className="text-center mb-8">
                    <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Wrench className="w-10 h-10 text-blue-600" />
                    </div>
                    <h1 className="text-2xl font-bold text-gray-900">איזה ציוד יש לך?</h1>
                    <p className="text-gray-500 mt-2">עוזר למצוא עבודות מתאימות</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {equipment.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => toggleEquipment(item.id)}
                        className={`p-4 rounded-xl border-2 transition-all text-right ${
                          formData.equipment.includes(item.id)
                            ? 'border-[#1B5E20] bg-[#1B5E20]/5'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <span className="text-2xl block mb-2">{item.icon}</span>
                        <span className="font-medium text-gray-700">{item.name}</span>
                      </button>
                    ))}
                  </div>

                  <p className="text-sm text-gray-400 text-center mt-4">
                    ניתן לדלג ולעדכן אחר כך
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation */}
        <div className="flex gap-3 mt-6">
          {step > 1 && (
            <Button
              variant="outline"
              onClick={() => setStep(step - 1)}
              className="flex-1 h-14 bg-white/10 border-white/30 text-white hover:bg-white/20"
            >
              חזור
            </Button>
          )}
          
          {step < 3 ? (
            <Button
              onClick={() => setStep(step + 1)}
              disabled={!canProceed()}
              className="flex-1 h-14 bg-white text-[#1B5E20] hover:bg-white/90"
            >
              המשך
              <ChevronLeft className="w-5 h-5 mr-2" />
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={createProfileMutation.isPending}
              className="flex-1 h-14 bg-[#FF6D00] hover:bg-[#FF9E40] text-white"
            >
              {createProfileMutation.isPending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  סיום והמשך לאימות
                  <ChevronLeft className="w-5 h-5 mr-2" />
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}