import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Crown, CheckCircle2, ArrowLeft } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import confetti from 'canvas-confetti';

export default function WelcomeDialog({ isOpen, profile, user }) {


  useEffect(() => {
    if (isOpen) {
      // Trigger confetti animation
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        duration: 3000
      });
      // Mark as shown
      if (user?.id) {
        localStorage.setItem(`welcome_shown_${user.id}`, 'true');
      }
    }
  }, [isOpen, user?.id]);

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen}>
      <DialogContent className="max-w-md mx-auto border-0 rounded-3xl shadow-2xl p-0 overflow-hidden" dir="rtl">
        {/* Header with gradient */}
        <div className="bg-gradient-to-r from-[#004080] to-[#88D64C] text-white p-8 pb-6">
          <DialogTitle className="text-2xl font-bold text-center mb-2" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif' }}>
            ברוכים הבאים ל-WeGig! 🎉
          </DialogTitle>
          <p className="text-center text-white/90 text-sm" style={{ fontFamily: 'Rubik, sans-serif' }}>
            {user?.full_name?.split(' ')[0] || 'משתמש'}, אתה זה!
          </p>
        </div>

        <div className="p-8 space-y-6">
          {/* Welcome message */}
          <div className="bg-[#88D64C]/10 rounded-2xl p-5 border-2 border-[#88D64C]">
            <div className="flex items-start gap-3">
              <Crown className="w-6 h-6 text-[#88D64C] flex-shrink-0 mt-1" />
              <div>
                <p className="font-bold text-[#003366] text-lg mb-1" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif' }}>
                  מערכת חינמית לחלוטין!
                </p>
                <p className="text-sm text-[#1A2B40]" style={{ fontFamily: 'Rubik, sans-serif' }}>
                  פרסם ותפוס עבודות ללא הגבלה, בחינם
                </p>
              </div>
            </div>
          </div>

          {/* Requirements checklist */}
          <div className="space-y-3">
            <p className="font-semibold text-[#003366] text-sm" style={{ fontFamily: 'IBM Plex Sans Hebrew, sans-serif' }}>
              שלבים להתחלה:
            </p>
            <div className="space-y-2">
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <div className="w-5 h-5 rounded-full bg-[#7CC546] text-white flex items-center justify-center flex-shrink-0 text-xs font-bold">
                  ✓
                </div>
                <p className="text-sm text-[#1A2B40]" style={{ fontFamily: 'Rubik, sans-serif' }}>
                  סיום פרופיל
                </p>
              </div>
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <div className="w-5 h-5 rounded-full bg-[#DCDCE0] text-[#7CC546] flex items-center justify-center flex-shrink-0 text-xs font-bold">
                  2
                </div>
                <p className="text-sm text-[#1A2B40]" style={{ fontFamily: 'Rubik, sans-serif' }}>
                  אימות זהות (ID וסלפי)
                </p>
              </div>
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <div className="w-5 h-5 rounded-full bg-[#DCDCE0] text-[#7CC546] flex items-center justify-center flex-shrink-0 text-xs font-bold">
                  3
                </div>
                <p className="text-sm text-[#1A2B40]" style={{ fontFamily: 'Rubik, sans-serif' }}>
                  התחל לעבוד!
                </p>
              </div>
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="space-y-3 pt-2">
            <Link to={createPageUrl('KYC')} className="w-full">
              <Button 
                className="w-full h-12 bg-gradient-to-r from-[#004080] to-[#88D64C] hover:from-[#003366] hover:to-[#7CC546] text-white font-semibold rounded-xl"
              >
                התחל אימות זהות
                <ArrowLeft className="w-4 h-4 mr-2" />
              </Button>
            </Link>
            <Link to={createPageUrl('Home')} className="w-full">
              <Button 
                variant="outline"
                className="w-full h-12 border-2 border-gray-300 text-[#003366] font-semibold rounded-xl"
              >
                לעוד מאוחר
              </Button>
            </Link>
          </div>

          <p className="text-xs text-center text-gray-500" style={{ fontFamily: 'Rubik, sans-serif' }}>
            אתה יכול להתחיל את האימות בכל עת מהגדרות הפרופיל
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}