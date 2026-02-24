import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, MapPin, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';

const categoryIcons = {
  cleaning: '🧹',
  assembly: '🔧',
  delivery: '📦',
  hanging: '🖼️',
  tutoring: '📚',
  errands: '📮',
  rides: '🚗',
  other: '⚡'
};

export default function RecommendedJobs({ jobs }) {
  if (!jobs || jobs.length === 0) return null;

  return (
    <div className="space-y-3">
      {jobs.map((job, index) => (
        <motion.div
          key={job.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
        >
          <Link to={createPageUrl(`JobDetails?id=${job.id}`)}>
            <Card className="hover:shadow-lg transition-all border-2 border-[#FF6D00]/20 bg-gradient-to-br from-white to-orange-50/30">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex gap-3 flex-1">
                    <span className="text-3xl">{categoryIcons[job.category]}</span>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-gray-900">{job.title}</h3>
                        {job.match_score >= 8 && (
                          <Badge className="bg-gradient-to-r from-[#FF6D00] to-[#FF9E40] text-white text-xs">
                            <Sparkles className="w-3 h-3 ml-1" />
                            התאמה מושלמת
                          </Badge>
                        )}
                      </div>
                      
                      {job.recommendation_reason && (
                        <div className="flex items-start gap-2 mb-2">
                          <TrendingUp className="w-4 h-4 text-[#FF6D00] mt-0.5 flex-shrink-0" />
                          <p className="text-xs text-gray-600 line-clamp-2">{job.recommendation_reason}</p>
                        </div>
                      )}

                      <p className="text-sm text-gray-500 line-clamp-1 mb-2">{job.description}</p>
                      
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <MapPin className="w-4 h-4" />
                        {job.location?.city || 'לא צוין'}
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-left mr-2">
                    <p className="text-xl font-bold text-[#003366]">₪{job.price}</p>
                    <Badge variant="outline" className="text-[#7CC546] border-[#7CC546] mt-1">
                      פתוח
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        </motion.div>
      ))}
    </div>
  );
}