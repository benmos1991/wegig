import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { User, Star, Briefcase, Shield, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

export default function RecommendedProviders({ providers }) {
  if (!providers || providers.length === 0) return null;

  return (
    <div className="space-y-3">
      {providers.map((provider, index) => (
        <motion.div
          key={provider.user_id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
        >
          <Card className="hover:shadow-lg transition-all border-2 border-[#7CC546]/20 bg-gradient-to-br from-white to-green-50/30">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <Avatar className="w-12 h-12">
                  <AvatarImage src={provider.profile_image} />
                  <AvatarFallback className="bg-[#7CC546]/10">
                    <User className="w-6 h-6 text-[#003366]" />
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-gray-900">ספק מומלץ</h3>
                    {provider.is_verified && (
                      <Shield className="w-4 h-4 text-[#7CC546]" />
                    )}
                    {provider.is_pro && (
                      <Badge className="bg-[#FF6D00] text-white text-xs">PRO</Badge>
                    )}
                  </div>

                  {provider.recommendation_reason && (
                    <div className="flex items-start gap-2 mb-2">
                      <Sparkles className="w-4 h-4 text-[#FF6D00] mt-0.5 flex-shrink-0" />
                      <p className="text-xs text-gray-600">{provider.recommendation_reason}</p>
                    </div>
                  )}

                  <div className="flex items-center gap-4 text-sm">
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                      <span className="font-medium">{provider.rating?.toFixed(1) || '5.0'}</span>
                    </div>
                    <div className="flex items-center gap-1 text-gray-500">
                      <Briefcase className="w-4 h-4" />
                      <span>{provider.jobs_completed || 0} עבודות</span>
                    </div>
                  </div>

                  {provider.skills && provider.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {provider.skills.slice(0, 3).map((skill) => (
                        <Badge key={skill} variant="outline" className="text-xs">
                          {skill === 'cleaning' && 'ניקיון'}
                          {skill === 'assembly' && 'הרכבה'}
                          {skill === 'delivery' && 'שליחויות'}
                          {skill === 'hanging' && 'תלייה'}
                          {skill === 'tutoring' && 'הוראה'}
                          {skill === 'errands' && 'שליחויות'}
                          {skill === 'rides' && 'טרמפים'}
                          {skill === 'other' && 'אחר'}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}