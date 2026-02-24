import React, { useState } from 'react';
import { Star } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

export default function RatingDialog({ isOpen, onClose, onSubmit, targetUser, role }) {
  const [ratings, setRatings] = useState({
    overall: 0,
    timeliness: 0,
    quality: 0,
    communication: 0
  });
  const [reviewText, setReviewText] = useState('');
  const [hoveredCategory, setHoveredCategory] = useState(null);

  const categories = role === 'provider' 
    ? [
        { key: 'overall', label: 'דירוג כללי', icon: '⭐' },
        { key: 'timeliness', label: 'עמידה בזמנים', icon: '⏰' },
        { key: 'quality', label: 'איכות העבודה', icon: '✨' },
        { key: 'communication', label: 'תקשורת', icon: '💬' }
      ]
    : [
        { key: 'overall', label: 'דירוג כללי', icon: '⭐' },
        { key: 'timeliness', label: 'זמינות', icon: '⏰' },
        { key: 'quality', label: 'בהירות התיאור', icon: '📝' },
        { key: 'communication', label: 'תקשורת', icon: '💬' }
      ];

  const handleSubmit = () => {
    if (ratings.overall === 0) {
      return;
    }
    onSubmit({
      overall_rating: ratings.overall,
      timeliness_rating: ratings.timeliness || ratings.overall,
      quality_rating: ratings.quality || ratings.overall,
      communication_rating: ratings.communication || ratings.overall,
      review_text: reviewText
    });
  };

  const renderStars = (category, currentRating) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onMouseEnter={() => setHoveredCategory(category)}
            onMouseLeave={() => setHoveredCategory(null)}
            onClick={() => setRatings({ ...ratings, [category]: star })}
            className="transition-all hover:scale-110"
          >
            <Star
              className={`w-8 h-8 transition-all ${
                star <= (hoveredCategory === category ? currentRating : currentRating)
                  ? 'fill-[#FFD700] text-[#FFD700]'
                  : 'text-gray-300'
              }`}
            />
          </button>
        ))}
      </div>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-xl">
            דרג את {targetUser?.full_name || 'המשתמש'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {categories.map((category) => (
            <div key={category.key} className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{category.icon}</span>
                <Label className="text-base font-semibold">{category.label}</Label>
              </div>
              {renderStars(category.key, ratings[category.key])}
            </div>
          ))}

          <div className="space-y-2">
            <Label>ספר לנו עוד (אופציונלי)</Label>
            <Textarea
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="מה היה טוב? מה אפשר לשפר?"
              rows={4}
              className="resize-none"
            />
          </div>
        </div>

        <div className="flex gap-3">
          <Button variant="outline" onClick={onClose} className="flex-1">
            ביטול
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={ratings.overall === 0}
            className="flex-1 bg-gradient-to-r from-[#004080] to-[#88D64C]"
          >
            שלח דירוג
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}