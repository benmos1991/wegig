import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Crown, Check, X } from 'lucide-react';
import { toast } from 'sonner';

export default function SubscriptionOfferDialog({ open, onOpenChange, profile }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const markAsSeenMutation = useMutation({
    mutationFn: async () => {
      return base44.entities.UserProfile.update(profile.id, {
        seen_subscription_offer: true
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['userProfile']);
    },
  });

  const handleUpgrade = () => {
    markAsSeenMutation.mutate();
    navigate(createPageUrl('Subscription'));
  };

  const handleContinueFree = () => {
    markAsSeenMutation.mutate();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl">
            ברוך הבא ל-GigIt! 🎉
          </DialogTitle>
          <DialogDescription className="text-center">
            בחר את החבילה המתאימה לך
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* PRO Plan */}
          <div className="border-2 border-[#7CC546] rounded-xl p-5 bg-gradient-to-br from-[#004080]/5 to-[#88D64C]/5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Crown className="w-6 h-6 text-[#7CC546]" />
                <h3 className="text-xl font-bold">PRO</h3>
              </div>
              <div className="text-left">
                <div className="text-2xl font-bold text-[#003366]">₪59</div>
                <div className="text-sm text-gray-500">לחודש</div>
              </div>
            </div>
            
            <ul className="space-y-2 mb-4">
              <li className="flex items-center gap-2 text-sm">
                <Check className="w-4 h-4 text-[#7CC546] flex-shrink-0" />
                <span>עבודות ללא הגבלה</span>
              </li>
              <li className="flex items-center gap-2 text-sm">
                <Check className="w-4 h-4 text-[#7CC546] flex-shrink-0" />
                <span>ללא עמלה - 0%!</span>
              </li>
              <li className="flex items-center gap-2 text-sm">
                <Check className="w-4 h-4 text-[#7CC546] flex-shrink-0" />
                <span>תמיכה מועדפת</span>
              </li>
              <li className="flex items-center gap-2 text-sm">
                <Check className="w-4 h-4 text-[#7CC546] flex-shrink-0" />
                <span>תג PRO בפרופיל</span>
              </li>
            </ul>
            
            <Button 
              onClick={handleUpgrade}
              className="w-full bg-gradient-to-r from-[#004080] to-[#88D64C] hover:opacity-90"
            >
              שדרג ל-PRO
            </Button>
          </div>

          {/* Free Plan */}
          <div className="border rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xl font-bold">חינם</h3>
              <div className="text-2xl font-bold text-gray-600">₪0</div>
            </div>
            
            <ul className="space-y-2 mb-4">
              <li className="flex items-center gap-2 text-sm text-gray-600">
                <Check className="w-4 h-4 flex-shrink-0" />
                <span>עבודות ללא הגבלה</span>
              </li>
              <li className="flex items-center gap-2 text-sm text-gray-600">
                <X className="w-4 h-4 flex-shrink-0" />
                <span>עמלה של 15% על כל עבודה</span>
              </li>
            </ul>
            
            <Button 
              onClick={handleContinueFree}
              variant="outline"
              className="w-full"
            >
              המשך בחינם
            </Button>
          </div>
        </div>

        <p className="text-xs text-center text-gray-500">
          ניתן לשדרג או לבטל בכל עת
        </p>
      </DialogContent>
    </Dialog>
  );
}