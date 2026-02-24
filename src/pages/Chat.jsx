import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, MessageSquare, User, Search } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { motion } from 'framer-motion';

const categoryIcons = {
  cleaning: '🧹',
  assembly: '🔧',
  delivery: '📦',
  hanging: '🖼️',
  tutoring: '📚',
  errands: '📮',
  other: '⚡'
};

export default function ChatPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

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

  // Get all jobs where user is involved
  const { data: myJobs = [], isLoading } = useQuery({
    queryKey: ['myJobsForChat', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const asRequester = await base44.entities.Job.filter({ requester_id: user.id });
      const asProvider = await base44.entities.Job.filter({ provider_id: user.id });
      
      const allJobs = [...asRequester, ...asProvider];
      
      // Filter jobs that have both requester and provider (chat is possible)
      return allJobs.filter(job => job.requester_id && job.provider_id);
    },
    enabled: !!user?.id,
  });

  // Get last message for each job
  const { data: lastMessages = {} } = useQuery({
    queryKey: ['lastMessages', myJobs.map(j => j.id)],
    queryFn: async () => {
      const messagesMap = {};
      
      for (const job of myJobs) {
        const messages = await base44.entities.ChatMessage.filter(
          { job_id: job.id },
          '-created_date',
          1
        );
        if (messages.length > 0) {
          messagesMap[job.id] = messages[0];
        }
      }
      
      return messagesMap;
    },
    enabled: myJobs.length > 0,
  });

  // Get unread count for each job
  const { data: unreadCounts = {} } = useQuery({
    queryKey: ['unreadCounts', user?.id, myJobs.map(j => j.id)],
    queryFn: async () => {
      const countsMap = {};
      
      for (const job of myJobs) {
        const unreadMessages = await base44.entities.ChatMessage.filter({
          job_id: job.id,
          is_read: false,
          sender_id: { $ne: user.id }
        });
        countsMap[job.id] = unreadMessages.length;
      }
      
      return countsMap;
    },
    enabled: !!user?.id && myJobs.length > 0,
    refetchInterval: 5000,
  });

  // Get other user profiles
  const { data: otherProfiles = {} } = useQuery({
    queryKey: ['chatProfiles', myJobs.map(j => `${j.requester_id}-${j.provider_id}`)],
    queryFn: async () => {
      const profilesMap = {};
      const userIds = new Set();
      
      myJobs.forEach(job => {
        if (job.requester_id !== user.id) userIds.add(job.requester_id);
        if (job.provider_id !== user.id) userIds.add(job.provider_id);
      });
      
      for (const userId of userIds) {
        const profiles = await base44.entities.UserProfile.filter({ user_id: userId });
        if (profiles.length > 0) {
          profilesMap[userId] = profiles[0];
        }
      }
      
      return profilesMap;
    },
    enabled: myJobs.length > 0,
  });

  // Get users data
  const { data: users = {} } = useQuery({
    queryKey: ['chatUsers', Array.from(new Set(myJobs.flatMap(j => [j.requester_id, j.provider_id])))],
    queryFn: async () => {
      const usersMap = {};
      const allUsers = await base44.entities.User.list();
      
      allUsers.forEach(u => {
        usersMap[u.id] = u;
      });
      
      return usersMap;
    },
    enabled: myJobs.length > 0,
  });

  // Sort jobs by last message time
  const sortedJobs = [...myJobs].sort((a, b) => {
    const lastA = lastMessages[a.id]?.created_date || a.created_date;
    const lastB = lastMessages[b.id]?.created_date || b.created_date;
    return new Date(lastB) - new Date(lastA);
  });

  // Filter by search
  const filteredJobs = sortedJobs.filter(job => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      job.title.toLowerCase().includes(query) ||
      job.description?.toLowerCase().includes(query)
    );
  });

  const totalUnread = Object.values(unreadCounts).reduce((sum, count) => sum + count, 0);

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold">הודעות</h1>
              {totalUnread > 0 && (
                <Badge className="bg-red-500 text-white">
                  {totalUnread}
                </Badge>
              )}
            </div>
          </div>
          
          {/* Search */}
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <Input
              placeholder="חפש שיחה..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pr-10"
            />
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-4">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <div className="flex gap-3">
                    <Skeleton className="w-12 h-12 rounded-full" />
                    <div className="flex-1">
                      <Skeleton className="h-5 w-32 mb-2" />
                      <Skeleton className="h-4 w-48" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredJobs.length === 0 ? (
          <Card className="bg-white">
            <CardContent className="p-12 text-center">
              <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {searchQuery ? 'לא נמצאו שיחות' : 'אין שיחות פעילות'}
              </h3>
              <p className="text-gray-500">
                {searchQuery ? 'נסה לחפש משהו אחר' : 'שיחות יופיעו כאן כשתתחיל לעבוד עם משתמשים אחרים'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {filteredJobs.map((job, index) => {
              const otherUserId = job.requester_id === user?.id ? job.provider_id : job.requester_id;
              const otherProfile = otherProfiles[otherUserId];
              const otherUser = users[otherUserId];
              const lastMessage = lastMessages[job.id];
              const unreadCount = unreadCounts[job.id] || 0;

              return (
                <motion.div
                  key={job.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05, duration: 0.3 }}
                >
                  <Link to={createPageUrl(`JobChat?id=${job.id}`)}>
                    <Card className={`hover:shadow-md transition-all ${unreadCount > 0 ? 'border-r-4 border-r-[#1B5E20]' : ''}`}>
                    <CardContent className="p-4">
                      <div className="flex gap-3">
                        {/* Avatar */}
                        <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden flex-shrink-0">
                          {otherProfile?.profile_image ? (
                            <img src={otherProfile.profile_image} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <User className="w-6 h-6 text-gray-500" />
                          )}
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between mb-1">
                            <div className="flex items-center gap-2">
                              <h3 className="font-semibold text-gray-900 truncate">
                                {otherUser?.full_name || 'משתמש'}
                              </h3>
                              {otherProfile?.is_verified && (
                                <Badge variant="outline" className="text-[#1B5E20] border-[#1B5E20] text-xs">
                                  מאומת
                                </Badge>
                              )}
                            </div>
                            {lastMessage && lastMessage.created_date && (
                              <span className="text-xs text-gray-400 flex-shrink-0">
                                {new Date(lastMessage.created_date).toLocaleDateString('he-IL', {
                                  day: 'numeric',
                                  month: 'short',
                                })}
                              </span>
                            )}
                          </div>

                          {/* Job title */}
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-lg">{categoryIcons[job.category]}</span>
                            <p className="text-sm text-gray-600 truncate">{job.title}</p>
                          </div>

                          {/* Last message */}
                          {lastMessage && (
                            <p className={`text-sm truncate ${unreadCount > 0 ? 'font-semibold text-gray-900' : 'text-gray-500'}`}>
                              {lastMessage.type === 'image' ? '📷 תמונה' : lastMessage.message}
                            </p>
                          )}
                        </div>

                        {/* Unread badge */}
                        {unreadCount > 0 && (
                          <div className="flex items-center">
                            <Badge className="bg-[#1B5E20] text-white rounded-full w-6 h-6 flex items-center justify-center p-0">
                              {unreadCount > 9 ? '9+' : unreadCount}
                            </Badge>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}