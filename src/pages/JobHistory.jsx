import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { 
  ChevronLeft, 
  History, 
  Star, 
  MapPin, 
  Calendar,
  TrendingUp,
  CheckCircle2,
  XCircle,
  Filter
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const categoryIcons = {
  cleaning: '🧹',
  assembly: '🔧',
  delivery: '📦',
  hanging: '🖼️',
  tutoring: '📚',
  errands: '📮',
  other: '⚡'
};

const categoryNames = {
  cleaning: 'ניקיון',
  assembly: 'הרכבה',
  delivery: 'שליחויות',
  hanging: 'תלייה',
  tutoring: 'עזרה בלימודים',
  errands: 'תור לדואר',
  other: 'אחר'
};

export default function JobHistoryPage() {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState('all');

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

  // Get completed and cancelled jobs
  const { data: completedJobs = [], isLoading: completedLoading } = useQuery({
    queryKey: ['completedJobs', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const asRequester = await base44.entities.Job.filter({ 
        requester_id: user.id, 
        status: 'completed'
      }, '-completed_at');
      const asProvider = await base44.entities.Job.filter({ 
        provider_id: user.id, 
        status: 'completed'
      }, '-completed_at');
      return [...asRequester, ...asProvider];
    },
    enabled: !!user?.id,
  });

  const { data: cancelledJobs = [], isLoading: cancelledLoading } = useQuery({
    queryKey: ['cancelledJobs', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const asRequester = await base44.entities.Job.filter({ 
        requester_id: user.id, 
        status: 'cancelled'
      }, '-updated_date');
      const asProvider = await base44.entities.Job.filter({ 
        provider_id: user.id, 
        status: 'cancelled'
      }, '-updated_date');
      return [...asRequester, ...asProvider];
    },
    enabled: !!user?.id,
  });

  // Filter by category
  const filterByCategory = (jobs) => {
    if (selectedCategory === 'all') return jobs;
    return jobs.filter(job => job.category === selectedCategory);
  };

  const filteredCompleted = filterByCategory(completedJobs);
  const filteredCancelled = filterByCategory(cancelledJobs);

  // Calculate stats
  const totalEarned = completedJobs
    .filter(job => job.provider_id === user?.id)
    .reduce((sum, job) => sum + (job.price || 0), 0);

  const totalSpent = completedJobs
    .filter(job => job.requester_id === user?.id)
    .reduce((sum, job) => sum + (job.price || 0), 0);

  const completedAsProvider = completedJobs.filter(job => job.provider_id === user?.id).length;
  const completedAsRequester = completedJobs.filter(job => job.requester_id === user?.id).length;

  const avgRatingAsProvider = completedJobs
    .filter(job => job.provider_id === user?.id && job.provider_rating)
    .reduce((sum, job, _, arr) => sum + job.provider_rating / arr.length, 0);

  const avgRatingAsRequester = completedJobs
    .filter(job => job.requester_id === user?.id && job.requester_rating)
    .reduce((sum, job, _, arr) => sum + job.requester_rating / arr.length, 0);

  const isLoading = completedLoading || cancelledLoading;

  const JobCard = ({ job, status }) => {
    const isProvider = job.provider_id === user?.id;
    const rating = isProvider ? job.provider_rating : job.requester_rating;

    return (
      <Link to={createPageUrl(`JobDetails?id=${job.id}`)}>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex gap-3 flex-1 min-w-0">
                <span className="text-3xl flex-shrink-0">{categoryIcons[job.category]}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-gray-900 truncate">{job.title}</h3>
                    <Badge variant="outline" className="text-xs flex-shrink-0">
                      {isProvider ? 'מבצע' : 'מזמין'}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-500 line-clamp-1 mb-2">{job.description}</p>
                  <div className="flex items-center gap-3 text-sm text-gray-500 flex-wrap">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-4 h-4" />
                      {job.location?.city || 'לא צוין'}
                    </span>
                    {status === 'completed' && job.completed_at && (
                      <span className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {new Date(job.completed_at).toLocaleDateString('he-IL')}
                      </span>
                    )}
                    {rating && (
                      <span className="flex items-center gap-1">
                        <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                        {rating.toFixed(1)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="text-left flex-shrink-0">
                <p className="text-lg font-bold text-[#1B5E20]">₪{job.price}</p>
                <Badge className={status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}>
                  {status === 'completed' ? 'הושלם' : 'בוטל'}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center gap-3 mb-4">
            <button onClick={() => navigate(-1)} className="p-2 -mr-2">
              <ChevronLeft className="w-6 h-6 rotate-180" />
            </button>
            <div>
              <h1 className="text-2xl font-bold">היסטוריית עבודות</h1>
              <p className="text-sm text-gray-500">כל העבודות שביצעת ופרסמת</p>
            </div>
          </div>

          {/* Stats */}
          {!isLoading && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white border-0">
                <CardContent className="p-4 text-center">
                  <CheckCircle2 className="w-6 h-6 mx-auto mb-1" />
                  <p className="text-2xl font-bold">{completedJobs.length}</p>
                  <p className="text-xs text-white/80">הושלמו</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-[#1B5E20] to-[#2E7D32] text-white border-0">
                <CardContent className="p-4 text-center">
                  <TrendingUp className="w-6 h-6 mx-auto mb-1" />
                  <p className="text-2xl font-bold">₪{totalEarned.toLocaleString()}</p>
                  <p className="text-xs text-white/80">הכנסות</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-0">
                <CardContent className="p-4 text-center">
                  <Star className="w-6 h-6 mx-auto mb-1 fill-white" />
                  <p className="text-2xl font-bold">{avgRatingAsProvider ? avgRatingAsProvider.toFixed(1) : '-'}</p>
                  <p className="text-xs text-white/80">דירוג כמבצע</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-red-500 to-red-600 text-white border-0">
                <CardContent className="p-4 text-center">
                  <XCircle className="w-6 h-6 mx-auto mb-1" />
                  <p className="text-2xl font-bold">{cancelledJobs.length}</p>
                  <p className="text-xs text-white/80">בוטלו</p>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Category Filter */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Filter className="w-4 h-4 text-gray-500" />
            <span className="text-sm font-medium text-gray-700">סינון לפי קטגוריה:</span>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2">
            <Button
              variant={selectedCategory === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedCategory('all')}
              className={selectedCategory === 'all' ? 'bg-[#1B5E20]' : ''}
            >
              הכל
            </Button>
            {Object.entries(categoryNames).map(([key, name]) => (
              <Button
                key={key}
                variant={selectedCategory === key ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedCategory(key)}
                className={selectedCategory === key ? 'bg-[#1B5E20]' : ''}
              >
                {categoryIcons[key]} {name}
              </Button>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="completed" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="completed" className="gap-2">
              <CheckCircle2 className="w-4 h-4" />
              הושלמו ({filteredCompleted.length})
            </TabsTrigger>
            <TabsTrigger value="cancelled" className="gap-2">
              <XCircle className="w-4 h-4" />
              בוטלו ({filteredCancelled.length})
            </TabsTrigger>
          </TabsList>

          {/* Completed Jobs */}
          <TabsContent value="completed" className="mt-6">
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Card key={i}>
                    <CardContent className="p-4">
                      <Skeleton className="h-6 w-48 mb-2" />
                      <Skeleton className="h-4 w-32" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : filteredCompleted.length === 0 ? (
              <Card className="bg-white">
                <CardContent className="p-12 text-center">
                  <CheckCircle2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">אין עבודות שהושלמו</h3>
                  <p className="text-gray-500">עבודות שתשלים יופיעו כאן</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {filteredCompleted.map((job) => (
                  <JobCard key={job.id} job={job} status="completed" />
                ))}
              </div>
            )}
          </TabsContent>

          {/* Cancelled Jobs */}
          <TabsContent value="cancelled" className="mt-6">
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Card key={i}>
                    <CardContent className="p-4">
                      <Skeleton className="h-6 w-48 mb-2" />
                      <Skeleton className="h-4 w-32" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : filteredCancelled.length === 0 ? (
              <Card className="bg-white">
                <CardContent className="p-12 text-center">
                  <XCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">אין עבודות שבוטלו</h3>
                  <p className="text-gray-500">עבודות שיבוטלו יופיעו כאן</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {filteredCancelled.map((job) => (
                  <JobCard key={job.id} job={job} status="cancelled" />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}