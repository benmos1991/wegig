import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, Send, User, Image as ImageIcon, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import MessageBubble from '@/components/chat/MessageBubble';
import { toast } from 'sonner';

export default function JobChatPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const messagesEndRef = useRef(null);
  const [message, setMessage] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  // Get job ID from URL
  const urlParams = new URLSearchParams(window.location.search);
  const jobId = urlParams.get('id');

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const { data: job, isLoading: jobLoading } = useQuery({
    queryKey: ['job', jobId],
    queryFn: async () => {
      const jobs = await base44.entities.Job.filter({ id: jobId });
      return jobs[0];
    },
    enabled: !!jobId,
  });

  const { data: messages = [], isLoading: messagesLoading } = useQuery({
    queryKey: ['chatMessages', jobId],
    queryFn: async () => {
      return base44.entities.ChatMessage.filter({ job_id: jobId }, 'created_date');
    },
    enabled: !!jobId,
    refetchInterval: 3000,
  });

  // Get profiles
  const otherUserId = job?.requester_id === user?.id ? job?.provider_id : job?.requester_id;

  const { data: myProfile } = useQuery({
    queryKey: ['userProfile', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const profiles = await base44.entities.UserProfile.filter({ user_id: user.id });
      return profiles[0] || null;
    },
    enabled: !!user?.id,
  });

  const { data: otherProfile } = useQuery({
    queryKey: ['otherProfile', otherUserId],
    queryFn: async () => {
      if (!otherUserId) return null;
      const profiles = await base44.entities.UserProfile.filter({ user_id: otherUserId });
      return profiles[0] || null;
    },
    enabled: !!otherUserId,
  });

  const { data: otherUser } = useQuery({
    queryKey: ['otherUser', otherUserId],
    queryFn: async () => {
      if (!otherUserId) return null;
      const users = await base44.entities.User.filter({ id: otherUserId });
      return users[0] || null;
    },
    enabled: !!otherUserId,
  });

  // Mark messages as read
  useEffect(() => {
    if (messages.length > 0 && user?.id) {
      const unreadMessages = messages.filter(
        (msg) => !msg.is_read && msg.sender_id !== user.id
      );

      unreadMessages.forEach(async (msg) => {
        await base44.entities.ChatMessage.update(msg.id, { is_read: true });
      });

      if (unreadMessages.length > 0) {
        queryClient.invalidateQueries({ queryKey: ['unreadCounts'] });
      }
    }
  }, [messages, user?.id]);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (messageData) => {
      return base44.entities.ChatMessage.create(messageData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chatMessages', jobId] });
      queryClient.invalidateQueries({ queryKey: ['lastMessages'] });
      setMessage('');
    },
  });

  const handleSendMessage = () => {
    if (!message.trim() || !user?.id || !jobId) return;

    sendMessageMutation.mutate({
      job_id: jobId,
      sender_id: user.id,
      message: message.trim(),
      type: 'text',
    });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !user?.id || !jobId) return;

    setIsUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      
      await base44.entities.ChatMessage.create({
        job_id: jobId,
        sender_id: user.id,
        message: file_url,
        type: 'image',
      });

      queryClient.invalidateQueries({ queryKey: ['chatMessages', jobId] });
      queryClient.invalidateQueries({ queryKey: ['lastMessages'] });
      toast.success('התמונה נשלחה');
    } catch (error) {
      toast.error('שגיאה בהעלאת התמונה');
    } finally {
      setIsUploading(false);
    }
  };

  if (jobLoading || messagesLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#1B5E20]" />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-gray-600">העבודה לא נמצאה</p>
            <Button onClick={() => navigate(-1)} className="mt-4">
              חזור
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="px-4 py-3">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(-1)} className="p-2 -mr-2">
              <ChevronLeft className="w-6 h-6 rotate-180" />
            </button>

            {/* Other user info */}
            <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
              {otherProfile?.profile_image ? (
                <img src={otherProfile.profile_image} alt="" className="w-full h-full object-cover" />
              ) : (
                <User className="w-5 h-5 text-gray-500" />
              )}
            </div>

            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h1 className="font-semibold">{otherUser?.full_name || 'משתמש'}</h1>
                {otherProfile?.is_verified && (
                  <Badge variant="outline" className="text-[#1B5E20] border-[#1B5E20] text-xs">
                    מאומת
                  </Badge>
                )}
              </div>
              <p className="text-xs text-gray-500">{job.title}</p>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(createPageUrl(`JobDetails?id=${jobId}`))}
            >
              פרטי העבודה
            </Button>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="max-w-4xl mx-auto">
          {messages.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500">אין הודעות עדיין</p>
              <p className="text-sm text-gray-400 mt-1">שלח הודעה כדי להתחיל שיחה</p>
            </div>
          ) : (
            messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                isOwn={msg.sender_id === user?.id}
                senderProfile={msg.sender_id === user?.id ? myProfile : otherProfile}
              />
            ))
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input */}
      <div className="bg-white border-t px-4 py-3 safe-area-bottom">
        <div className="max-w-4xl mx-auto flex items-center gap-2">
          {/* Image upload */}
          <label className="cursor-pointer">
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageUpload}
              disabled={isUploading}
            />
            <div className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
              {isUploading ? (
                <Loader2 className="w-5 h-5 text-gray-400 animate-spin" />
              ) : (
                <ImageIcon className="w-5 h-5 text-gray-400" />
              )}
            </div>
          </label>

          {/* Text input */}
          <Input
            placeholder="כתוב הודעה..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            className="flex-1"
          />

          {/* Send button */}
          <Button
            onClick={handleSendMessage}
            disabled={!message.trim() || sendMessageMutation.isPending}
            className="bg-[#1B5E20] hover:bg-[#2E7D32]"
          >
            {sendMessageMutation.isPending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}