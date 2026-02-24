import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import {
  Briefcase,
  Clock,
  MapPin,
  Star,
  ChevronLeft,
  CheckCircle,
  XCircle,
  Loader2,
  Filter
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { motion, AnimatePresence } from 'framer-motion';

const categoryIcons = {
  cleaning: '🧹',
  assembly: '🔧',
  delivery: '📦',
  hanging: '🖼️',
  tutoring: '📚',
  errands: '📮',
  other: '⚡'
};

const statusLabels = {
  open: 'פתוח',
  claimed: 'נתפס',
  in_progress: 'בביצוע',
  provider_arrived: 'הגיע',
  completed: 'הושלם',
  cancelled: 'בוטל'
};

const statusColors = {
  open: 'bg-green-100 text-green-700',
  claimed: 'bg-blue-100 text-blue-700',
  in_progress: 'bg-orange-100 text-orange-700',
  provider_arrived: 'bg-purple-100 text-purple-700',
  completed: 'bg-gray-100 text-gray-700',
  cancelled: 'bg-red-100 text-red-700'
};

export default function MyJobsPage() {
  const [activeTab, setActiveTab] = useState('active');
  const [roleFilter, setRoleFilter] = useState('all');

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const { data: myJobsAsRequester = [], isLoading: loadingRequester } = useQuery({
    queryKey: ['myJobsRequester', user?.id],
    queryFn: () => base44.entities.Job.filter({ requester_id: user.id }, '-created_date', 100),
    enabled: !!user?.id,
  });

  const { data: myJobsAsProvider = [], isLoading: loadingProvider } = useQuery({
    queryKey: ['myJobsProvider', user?.id],
    queryFn: () => base44.entities.Job.filter({ provider_id: user.id }, '-created_date', 100),
    enabled: !!user?.id,
  });

  const isLoading = loadingRequester || loadingProvider;

  const allJobs = [
    ...myJobsAsRequester.map(j => ({ ...j, role: 'requester' })),
    ...myJobsAsProvider.map(j => ({ ...j, role: 'provider' }))
  ].sort((a, b) => new Date(b.created_date) - new Date(a.created_date));

  // Remove duplicates (in case user is both requester and provider for same job)
  const uniqueJobs = allJobs.filter((job, index, self) => 
    index === self.findIndex(j => j.id === job.id)
  );

  const activeStatuses = ['open', 'claimed', 'in_progress', 'provider_arrived'];
  const completedStatuses = ['completed', 'cancelled'];

  const filteredJobs = uniqueJobs.filter(job => {
    // Tab filter
    const isActive = activeStatuses.includes(job.status);
    if (activeTab === 'active' && !isActive) return false;
    if (activeTab === 'history' && isActive) return false;
    
    // Role filter
    if (roleFilter === 'requester' && job.role !== 'requester') return false;
    if (roleFilter === 'provider' && job.role !== 'provider') return false;
    
    return true;
  });

  const activeCount = uniqueJobs.filter(j => activeStatuses.includes(j.status)).length;
  const historyCount = uniqueJobs.filter(j => completedStatuses.includes(j.status)).length;

  const JobCard = ({ job }) => (
    <Link to={createPageUrl(`JobDetails?id=${job.id}`)}>
      <Card className="hover:shadow-lg transition-all group">
        <CardContent className="p-4">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 bg-gray-100 rounded-xl flex items-center justify-center text-3xl flex-shrink-0 group-hover:scale-110 transition-transform">
              {categoryIcons[job.category]}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-gray-900 truncate">{job.title}</h3>
                <Badge className={statusColors[job.status]}>
                  {statusLabels[job.status]}
                </Badge>
              </div>
              <div className="flex items-center gap-3 mt-2 text-sm text-gray-500">
                <span className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  {job.location?.city || 'לא צוין'}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  {new Date(job.created_date).toLocaleDateString('he-IL')}
                </span>
              </div>
              <div className="flex items-center justify-between mt-3">
                <Badge variant="outline" className={job.role === 'requester' ? 'text-[#7CC546] border-[#7CC546]' : 'text-[#004080] border-[#004080]'}>
                  {job.role === 'requester' ? 'מזמין' : 'מבצע'}
                </Badge>
                <span className="text-lg font-bold text-[#003366]">₪{job.price}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-white border-b sticky top-16 z-40">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <h1 className="text-xl font-bold text-gray-900 mb-4">העבודות שלי</h1>
          
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="w-full grid grid-cols-2">
              <TabsTrigger value="active" className="gap-2">
                <Loader2 className="w-4 h-4" />
                פעילות ({activeCount})
              </TabsTrigger>
              <TabsTrigger value="history" className="gap-2">
                <CheckCircle className="w-4 h-4" />
                היסטוריה ({historyCount})
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Role Filter */}
          <div className="flex gap-2 mt-4 overflow-x-auto pb-2">
            {[
              { id: 'all', label: 'הכל' },
              { id: 'requester', label: 'הזמנות שלי' },
              { id: 'provider', label: 'עבודות שביצעתי' }
            ].map((filter) => (
              <button
                key={filter.id}
                onClick={() => setRoleFilter(filter.id)}
                className={`px-4 py-2 rounded-full whitespace-nowrap transition-all text-sm ${
                  roleFilter === filter.id
                    ? 'bg-gradient-to-r from-[#004080] to-[#88D64C] text-white shadow-md'
                    : 'bg-white border text-gray-700 hover:border-[#7CC546]'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    <Skeleton className="w-14 h-14 rounded-xl" />
                    <div className="flex-1">
                      <Skeleton className="h-5 w-48 mb-2" />
                      <Skeleton className="h-4 w-32" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredJobs.length === 0 ? (
          <Card className="bg-gray-50 border-dashed">
            <CardContent className="p-12 text-center">
              <Briefcase className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-700 mb-2">
                {activeTab === 'active' ? 'אין עבודות פעילות' : 'אין היסטוריה'}
              </h3>
              <p className="text-gray-500 mb-6">
                {activeTab === 'active' 
                  ? 'התחל בחיפוש עבודות או פרסם עבודה חדשה'
                  : 'העבודות שהושלמו יופיעו כאן'}
              </p>
              <div className="flex gap-3 justify-center">
                <Link to={createPageUrl('FindJobs')}>
                  <Button variant="outline">חפש עבודות</Button>
                </Link>
                <Link to={createPageUrl('PostJob')}>
                  <Button className="bg-gradient-to-r from-[#004080] to-[#88D64C] hover:shadow-lg transition-all">פרסם עבודה</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {filteredJobs.map((job, index) => (
                <motion.div
                  key={job.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <JobCard job={job} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* Stats Summary for History */}
        {activeTab === 'history' && filteredJobs.length > 0 && (
          <Card className="mt-6">
            <CardContent className="p-6">
              <h3 className="font-semibold mb-4">סיכום</h3>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold text-[#7CC546]">
                    {filteredJobs.filter(j => j.status === 'completed').length}
                  </p>
                  <p className="text-sm text-gray-500">הושלמו</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-[#FF6D00]">
                    {filteredJobs.filter(j => j.status === 'cancelled').length}
                  </p>
                  <p className="text-sm text-gray-500">בוטלו</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-[#7CC546]">
                    ₪{filteredJobs
                      .filter(j => j.status === 'completed' && j.role === 'provider')
                      .reduce((sum, j) => sum + (j.price || 0), 0)
                      .toLocaleString()}
                  </p>
                  <p className="text-sm text-gray-500">הרווחת</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}