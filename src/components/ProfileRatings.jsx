import React from 'react';
import { Star, Award, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

export default function ProfileRatings({ profile, reviews = [] }) {
  const ratingCategories = [
    { 
      key: 'timeliness', 
      label: 'עמידה בזמנים', 
      icon: '⏰',
      value: profile?.timeliness_avg || 0 
    },
    { 
      key: 'quality', 
      label: 'איכות עבודה', 
      icon: '✨',
      value: profile?.quality_avg || 0 
    },
    { 
      key: 'communication', 
      label: 'תקשורת', 
      icon: '💬',
      value: profile?.communication_avg || 0 
    }
  ];

  const overallRating = profile?.rating || 0;
  const totalReviews = profile?.total_ratings || 0;

  const getRatingDistribution = () => {
    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach(review => {
      const rating = Math.round(review.overall_rating);
      if (rating >= 1 && rating <= 5) {
        distribution[rating]++;
      }
    });
    return distribution;
  };

  const distribution = getRatingDistribution();

  return (
    <div className="space-y-4">
      {/* Overall Rating */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-6">
            <div className="text-center">
              <div className="text-5xl font-bold text-[#7CC546] mb-2">
                {overallRating.toFixed(1)}
              </div>
              <div className="flex items-center justify-center gap-1 mb-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-5 h-5 ${
                      star <= overallRating
                        ? 'fill-[#FFD700] text-[#FFD700]'
                        : 'text-gray-300'
                    }`}
                  />
                ))}
              </div>
              <p className="text-sm text-gray-500">{totalReviews} דירוגים</p>
            </div>

            <div className="flex-1 space-y-2">
              {[5, 4, 3, 2, 1].map((rating) => (
                <div key={rating} className="flex items-center gap-2">
                  <span className="text-sm text-gray-600 w-8">{rating} ⭐</span>
                  <Progress
                    value={totalReviews > 0 ? (distribution[rating] / totalReviews) * 100 : 0}
                    className="flex-1 h-2"
                  />
                  <span className="text-sm text-gray-500 w-8">{distribution[rating]}</span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Category Ratings */}
      {totalReviews > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">דירוג לפי קטגוריות</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {ratingCategories.map((category) => (
              <div key={category.key} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{category.icon}</span>
                  <span className="text-sm font-medium">{category.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          star <= category.value
                            ? 'fill-[#FFD700] text-[#FFD700]'
                            : 'text-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-sm font-semibold text-gray-700 w-8">
                    {category.value.toFixed(1)}
                  </span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Recent Reviews */}
      {reviews.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">ביקורות אחרונות</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {reviews.slice(0, 5).map((review, index) => (
              <div key={review.id || index} className="border-b last:border-0 pb-4 last:pb-0">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          star <= review.overall_rating
                            ? 'fill-[#FFD700] text-[#FFD700]'
                            : 'text-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-gray-500">
                    {new Date(review.created_date).toLocaleDateString('he-IL')}
                  </span>
                </div>
                {review.review_text && (
                  <p className="text-sm text-gray-700">{review.review_text}</p>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}