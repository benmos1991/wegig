import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
        MapPin,
        Clock,
        User,
        Star,
        Phone,
        MessageSquare,
        Shield,
        Crown,
        ChevronLeft,
        Navigation,
        CheckCircle,
        AlertTriangle,
        Loader2,
        Camera,
        X,
        Share2,
        Navigation as NavigationIcon
      } from 'lucide-react';
import { Sheet, SheetTrigger, SheetContent } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import EmergencyReportButton from '../components/EmergencyReportButton';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import LiveTracking from '@/components/LiveTracking';
import RequestForm from '@/components/RequestForm';
import RequestsList from '@/components/RequestsList';
import RatingDialog from '@/components/RatingDialog';

const categoryNames = {
  cleaning: 'ניקיון',
  assembly: 'הרכבה',
  delivery: 'שליחויות',
  hanging: 'תלייה',
  tutoring: 'עזרה בלימודים',
  errands: 'תור לדואר',
  rides: 'טרמפים',
  babysitting: 'בייביסיטר',
  dog_walking: 'דוגווקר',
  other: 'אחר'
};

const categoryIcons = {
  cleaning: '🧹',
  assembly: '🔧',
  delivery: '📦',
  hanging: '🖼️',
  tutoring: '📚',
  errands: '📮',
  rides: '🚗',
  babysitting: '👶',
  dog_walking: '🐕',
  other: '⚡'
};

const statusLabels = {
  open: 'פתוח',
  claimed: 'נתפס',
  in_progress: 'יצאתי לדרך',
  provider_arrived: 'הגעתי',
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

export default function JobDetailsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const jobId = searchParams.get('id');
  const paymentStatus = searchParams.get('payment');
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [dialogAction, setDialogAction] = useState(null);
  const [chatMessage, setChatMessage] = useState('');
  const [showRatingDialog, setShowRatingDialog] = useState(false);

  // Show payment result notification
  useEffect(() => {
    if (paymentStatus === 'success') {
      setTimeout(() => {
        toast.success('התשלום בוצע בהצלחה! העבודה הושלמה. 🎉');
      }, 500);
    } else if (paymentStatus === 'cancelled') {
      setTimeout(() => {
        toast.error('התשלום בוטל. העבודה עדיין ממתינה לתשלום.');
      }, 500);
    }
  }, [paymentStatus]);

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

  const { data: job, isLoading } = useQuery({
    queryKey: ['job', jobId],
    queryFn: async () => {
      const jobs = await base44.entities.Job.filter({ id: jobId });
      return jobs[0] || null;
    },
    enabled: !!jobId,
    refetchInterval: 10000,
  });

  const { data: requesterProfile } = useQuery({
    queryKey: ['requesterProfile', job?.requester_id],
    queryFn: async () => {
      if (!job?.requester_id) return null;
      const profiles = await base44.entities.UserProfile.filter({ user_id: job.requester_id });
      return profiles[0] || null;
    },
    enabled: !!job?.requester_id,
  });

  const { data: providerProfile } = useQuery({
    queryKey: ['providerProfile', job?.provider_id],
    queryFn: async () => {
      if (!job?.provider_id) return null;
      const profiles = await base44.entities.UserProfile.filter({ user_id: job.provider_id });
      return profiles[0] || null;
    },
    enabled: !!job?.provider_id,
  });

  const { data: messages = [] } = useQuery({
    queryKey: ['chatMessages', jobId],
    queryFn: () => base44.entities.ChatMessage.filter({ job_id: jobId }, 'created_date', 100),
    enabled: !!jobId && !!job?.provider_id,
    refetchInterval: 5000,
  });

  const claimJobMutation = useMutation({
    mutationFn: async () => {
      return base44.entities.Job.update(jobId, {
        provider_id: user.id,
        status: 'claimed',
        claimed_at: new Date().toISOString()
      });
    },
    onSuccess: () => {
      // Invalidate and refetch to ensure fresh data
      queryClient.invalidateQueries(['job', jobId]);
      queryClient.refetchQueries(['job', jobId]);
      toast.success('תפסת את העבודה! 🚀');
      setShowConfirmDialog(false);
    },
    onError: (error) => {
      toast.error(error.message || 'שגיאה בתפיסת העבודה. נסה שוב.');
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async (status) => {
      const updates = { status };
      if (status === 'in_progress') {
        updates.started_at = new Date().toISOString();
        // Get initial location when starting
        if ('geolocation' in navigator) {
          const position = await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject);
          });
          updates.provider_current_location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            updated_at: new Date().toISOString()
          };
        }
      }
      if (status === 'completed') updates.completed_at = new Date().toISOString();
      return base44.entities.Job.update(jobId, updates);
    },
    onSuccess: (data, status) => {
      queryClient.invalidateQueries(['job', jobId]);
      if (status === 'in_progress') toast.success('יצאת לדרך! המזמין קיבל עדכון 🚗');
      if (status === 'provider_arrived') toast.success('הגעת! המזמין קיבל עדכון 📍');
      setShowConfirmDialog(false);
    },
    onError: () => {
      toast.error('שגיאה בעדכון הסטטוס. נסה שוב.');
    },
  });

  const updateLocationMutation = useMutation({
    mutationFn: async (location) => {
      return base44.entities.Job.update(jobId, {
        provider_current_location: location
      });
    },
  });

  const completeJobMutation = useMutation({
    mutationFn: async (ratingData) => {
      // Save review first
      await base44.entities.Review.create({
        job_id: jobId,
        reviewer_id: user.id,
        reviewed_id: job.provider_id,
        role: 'provider',
        overall_rating: ratingData.overall_rating,
        timeliness_rating: ratingData.timeliness_rating,
        quality_rating: ratingData.quality_rating,
        communication_rating: ratingData.communication_rating,
        review_text: ratingData.review_text
      });

      // Update job with rating and status
      await base44.entities.Job.update(jobId, {
        provider_rating: ratingData.overall_rating,
        status: 'completed',
        completed_at: new Date().toISOString()
      });

      // Update provider ratings
      const providerReviews = await base44.entities.Review.filter({ reviewed_id: job.provider_id, role: 'provider' });
      const allReviews = [...providerReviews, {
        overall_rating: ratingData.overall_rating,
        timeliness_rating: ratingData.timeliness_rating,
        quality_rating: ratingData.quality_rating,
        communication_rating: ratingData.communication_rating
      }];
      
      const avgOverall = allReviews.reduce((sum, r) => sum + r.overall_rating, 0) / allReviews.length;
      const avgTimeliness = allReviews.reduce((sum, r) => sum + (r.timeliness_rating || 5), 0) / allReviews.length;
      const avgQuality = allReviews.reduce((sum, r) => sum + (r.quality_rating || 5), 0) / allReviews.length;
      const avgCommunication = allReviews.reduce((sum, r) => sum + (r.communication_rating || 5), 0) / allReviews.length;

      await base44.entities.UserProfile.update(providerProfile.id, {
        rating: avgOverall,
        timeliness_avg: avgTimeliness,
        quality_avg: avgQuality,
        communication_avg: avgCommunication,
        total_ratings: allReviews.length,
        jobs_completed: (providerProfile.jobs_completed || 0) + 1
      });

      toast.success('העבודה הושלמה! 🎉');
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['job', jobId]);
      setShowRatingDialog(false);
      navigate(createPageUrl('MyJobs'));
    },
    onError: () => {
      toast.error('שגיאה בהשלמת העבודה. נסה שוב.');
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (message) => {
      return base44.entities.ChatMessage.create({
        job_id: jobId,
        sender_id: user.id,
        message,
        type: 'text'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['chatMessages', jobId]);
      setChatMessage('');
    },
    onError: () => {
      toast.error('שגיאה בשליחת ההודעה. נסה שוב.');
    },
  });

  const cancelJobMutation = useMutation({
    mutationFn: async () => {
      const updates = { status: 'cancelled' };
      
      // If provider cancels after claiming, apply penalty
      if (job.provider_id === user.id && ['in_progress', 'provider_arrived'].includes(job.status)) {
        // Create cancellation fee transaction for requester
        await base44.entities.Transaction.create({
          user_id: job.requester_id,
          job_id: jobId,
          type: 'cancellation_fee',
          amount: 40, // ₪30-50 range
          status: 'pending',
          description: 'פיצוי על ביטול עבודה'
        });
      }
      
      return base44.entities.Job.update(jobId, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['job', jobId]);
      toast.success('העבודה בוטלה');
      navigate(createPageUrl('MyJobs'));
    },
    onError: () => {
      toast.error('שגיאה בביטול העבודה. נסה שוב.');
    },
  });

  const isRequester = user?.id === job?.requester_id;
  const isProvider = user?.id === job?.provider_id;
  const canClaim = job?.status === 'open' && !isRequester && profile?.is_verified;
  const isActive = ['claimed', 'in_progress', 'provider_arrived'].includes(job?.status);

  const handleShare = (platform) => {
    const jobUrl = `${window.location.origin}${createPageUrl(`JobDetails?id=${jobId}`)}`;
    const totalPrice = job.is_urgent ? job.price + job.urgent_fee : job.price;
    const urgentText = job.is_urgent ? ' 🔥 *דחוף!*' : '';
    const shareText = `${urgentText}\n${categoryIcons[job.category]} *${job.title}*\n\n📍 ${job.location?.city}\n💰 ₪${totalPrice}\n\n${jobUrl}`;
    
    if (platform === 'whatsapp') {
      window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank');
    } else if (platform === 'telegram') {
      window.open(`https://t.me/share/url?url=${encodeURIComponent(jobUrl)}&text=${encodeURIComponent(shareText)}`, '_blank');
    }
  };

  const handleAction = (action) => {
    setDialogAction(action);
    setShowConfirmDialog(true);
  };

  const confirmAction = () => {
    switch (dialogAction) {
      case 'claim':
        claimJobMutation.mutate();
        break;
      case 'start':
        updateStatusMutation.mutate('in_progress');
        break;
      case 'arrived':
        updateStatusMutation.mutate('provider_arrived');
        break;
      case 'complete':
        setShowConfirmDialog(false);
        setShowRatingDialog(true);
        break;
      case 'cancel':
        cancelJobMutation.mutate();
        break;
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <AlertTriangle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold mb-2">העבודה לא נמצאה</h2>
        <Button onClick={() => navigate(createPageUrl('FindJobs'))}>
          חזור לרשימת העבודות
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-32">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <button onClick={() => navigate(-1)} className="p-2 -mr-2">
              <ChevronLeft className="w-6 h-6 rotate-180" />
            </button>
            <div className="flex items-center gap-2">
              {job.status === 'open' && (
                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="outline" size="icon" className="h-9 w-9">
                      <Share2 className="w-4 h-4" />
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="bottom" className="h-auto">
                    <div className="max-w-md mx-auto py-6">
                      <h3 className="text-lg font-semibold mb-4 text-center">שתף עבודה</h3>
                      <div className="grid grid-cols-2 gap-3">
                        <Button
                          onClick={() => handleShare('whatsapp')}
                          className="h-20 flex-col gap-2 bg-[#25D366] hover:bg-[#25D366]/90"
                        >
                          <span className="text-3xl">💬</span>
                          <span className="text-sm">WhatsApp</span>
                        </Button>
                        <Button
                          onClick={() => handleShare('telegram')}
                          className="h-20 flex-col gap-2 bg-[#0088cc] hover:bg-[#0088cc]/90"
                        >
                          <span className="text-3xl">✈️</span>
                          <span className="text-sm">Telegram</span>
                        </Button>
                      </div>
                    </div>
                  </SheetContent>
                </Sheet>
              )}
              <Badge className={statusColors[job.status]}>
                {statusLabels[job.status]}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {/* Main Info */}
        <Card className="relative overflow-hidden">
          {job.is_urgent && (
            <div className="absolute top-0 left-0 right-0 bg-gradient-to-r from-[#FF6D00] to-[#FF9E40] text-white py-2 px-4 flex items-center justify-center gap-2 text-sm font-bold">
              <span>⚡</span>
              עבודה דחופה - עדיפות גבוהה
            </div>
          )}
          <CardContent className={`p-6 ${job.is_urgent ? 'pt-14' : ''}`}>
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 bg-gray-100 rounded-xl flex items-center justify-center text-4xl">
                {categoryIcons[job.category]}
              </div>
              <div className="flex-1">
                <h1 className="text-xl font-bold text-gray-900">{job.title}</h1>
                <Badge variant="outline" className="mt-1">{categoryNames[job.category]}</Badge>
              </div>
              <div className="text-left">
                {job.is_urgent && job.urgent_fee > 0 ? (
                  <div>
                    <p className="text-sm text-gray-500 line-through">₪{job.price}</p>
                    <p className="text-2xl font-bold text-[#FF6D00]">₪{job.price + job.urgent_fee}</p>
                  </div>
                ) : (
                  <p className="text-2xl font-bold text-[#1B5E20]">₪{job.price}</p>
                )}
              </div>
            </div>

            <p className="mt-4 text-gray-600">{job.description}</p>

            {/* Media */}
            {job.media_urls?.length > 0 && (
              <div className="flex gap-2 mt-4 overflow-x-auto">
                {job.media_urls.map((url, i) => (
                  <img 
                    key={i} 
                    src={url} 
                    alt="" 
                    className="w-24 h-24 rounded-lg object-cover flex-shrink-0"
                  />
                ))}
              </div>
            )}

            {/* Location */}
            <div className="mt-4 pt-4 border-t">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-gray-600">
                  <MapPin className="w-5 h-5" />
                  <span>{job.location?.address}, {job.location?.city}</span>
                </div>
                {job.location?.lat && job.location?.lng && (
                  <Sheet>
                    <SheetTrigger asChild>
                      <Button variant="outline" size="sm" className="h-8 gap-1">
                        <Navigation className="w-4 h-4" />
                        נווט
                      </Button>
                    </SheetTrigger>
                    <SheetContent side="bottom" className="h-auto">
                      <div className="max-w-md mx-auto py-6">
                        <h3 className="text-lg font-semibold mb-4 text-center">בחר אפליקציית ניווט</h3>
                        <div className="grid grid-cols-2 gap-3">
                          <Button
                            onClick={() => window.open(`https://waze.com/ul?ll=${job.location.lat},${job.location.lng}&navigate=yes`, '_blank')}
                            className="h-20 flex-col gap-2 bg-blue-600 hover:bg-blue-700"
                          >
                            <span className="text-3xl">🗺️</span>
                            <span className="text-sm">Waze</span>
                          </Button>
                          <Button
                            onClick={() => window.open(`https://www.google.com/maps/search/?api=1&query=${job.location.lat},${job.location.lng}`, '_blank')}
                            className="h-20 flex-col gap-2 bg-red-600 hover:bg-red-700"
                          >
                            <span className="text-3xl">🗺️</span>
                            <span className="text-sm">Google Maps</span>
                          </Button>
                        </div>
                      </div>
                    </SheetContent>
                  </Sheet>
                )}
              </div>
              <div className="flex items-center gap-2 text-gray-600 mt-2">
                <Clock className="w-5 h-5" />
                <span>פורסם ב-{new Date(job.created_date).toLocaleDateString('he-IL')}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Requests Management (for requester) */}
        {isRequester && job.status === 'open' && (
          <RequestsList 
            jobId={jobId}
            isRequester={true}
            onRequestAccepted={() => window.scrollTo({ top: 0 })}
          />
        )}

        {/* Live Tracking Map */}
        {['in_progress', 'provider_arrived'].includes(job.status) && job.location?.lat && job.location?.lng && (
          <LiveTracking 
            job={job}
            isProvider={isProvider}
            onUpdateLocation={(location) => updateLocationMutation.mutate(location)}
          />
        )}

        {/* Static Map (for other statuses) */}
        {!['in_progress', 'provider_arrived'].includes(job.status) && job.location?.lat && job.location?.lng && (
          <Card>
            <CardContent className="p-0 overflow-hidden rounded-lg">
              <div className="h-64">
                <MapContainer
                  center={[job.location.lat, job.location.lng]}
                  zoom={14}
                  style={{ height: '100%', width: '100%' }}
                  zoomControl={false}
                >
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  
                  <Marker position={[job.location.lat, job.location.lng]}>
                    <Popup>
                      <div className="text-center">
                        <p className="font-semibold">📍 מיקום העבודה</p>
                        <p className="text-xs text-gray-600">{job.location.address}</p>
                      </div>
                    </Popup>
                  </Marker>
                </MapContainer>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Requester Info */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">מזמין העבודה</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <Avatar className="w-12 h-12">
                <AvatarImage src={requesterProfile?.profile_image} />
                <AvatarFallback><User className="w-6 h-6" /></AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">משתמש</span>
                  {requesterProfile?.is_verified && (
                    <Shield className="w-4 h-4 text-[#1B5E20]" />
                  )}
                </div>
                <div className="flex items-center gap-1 text-sm text-gray-500">
                  <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                  <span>{requesterProfile?.rating?.toFixed(1) || '5.0'}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Provider Info (if claimed) */}
        {job.provider_id && providerProfile && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">מבצע העבודה</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <Avatar className="w-12 h-12">
                  <AvatarImage src={providerProfile?.profile_image} />
                  <AvatarFallback><User className="w-6 h-6" /></AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">משתמש</span>
                    {providerProfile?.is_verified && (
                      <Shield className="w-4 h-4 text-[#1B5E20]" />
                    )}
                    {providerProfile?.is_pro && (
                      <Badge className="bg-[#FF6D00] text-white text-xs">PRO</Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-sm text-gray-500">
                    <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                    <span>{providerProfile?.rating?.toFixed(1) || '5.0'}</span>
                    <span className="mx-1">•</span>
                    <span>{providerProfile?.jobs_completed || 0} עבודות</span>
                  </div>
                </div>
                {isActive && isRequester && (
                  <Button variant="outline" size="icon">
                    <Phone className="w-5 h-5" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Chat (if active) */}
        {isActive && (isRequester || isProvider) && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                צ'אט
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-48 overflow-y-auto space-y-3 mb-4 border rounded-lg p-3 bg-gray-50">
                {messages.length === 0 ? (
                  <p className="text-center text-gray-400 text-sm py-8">אין הודעות עדיין</p>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.sender_id === user.id ? 'justify-start' : 'justify-end'}`}
                    >
                      <div className={`max-w-[80%] px-4 py-2 rounded-2xl ${
                        msg.sender_id === user.id 
                          ? 'bg-[#1B5E20] text-white rounded-br-none' 
                          : 'bg-white border rounded-bl-none'
                      }`}>
                        <p className="text-sm">{msg.message}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="flex gap-2">
                <Input
                  placeholder="כתוב הודעה..."
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && chatMessage && sendMessageMutation.mutate(chatMessage)}
                />
                <Button 
                  onClick={() => chatMessage && sendMessageMutation.mutate(chatMessage)}
                  disabled={!chatMessage || sendMessageMutation.isPending}
                  className="bg-[#1B5E20]"
                >
                  שלח
                </Button>
              </div>
            </CardContent>
          </Card>
        )}


      </div>

      {/* Action Buttons */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-4 safe-area-bottom z-50">
        <div className="max-w-3xl mx-auto">
          {canClaim && (
            <div className="flex gap-2 flex-col md:flex-row">
              <RequestForm 
                jobId={jobId}
                providerId={user?.id}
                jobPrice={job.is_urgent ? job.price + job.urgent_fee : job.price}
              />
              <Button 
                onClick={() => handleAction('claim')}
                variant="outline"
                className="flex-1 h-14 text-lg border-[#FF6D00] text-[#FF6D00] hover:bg-[#FF6D00] hover:text-white"
                disabled={claimJobMutation.isPending}
              >
                {claimJobMutation.isPending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  'תפוס ישירות'
                )}
              </Button>
            </div>
          )}

          {/* Show message if job is open but user can't claim */}
          {job.status === 'open' && !canClaim && !isRequester && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-center">
              <p className="text-yellow-800 font-medium mb-2">לא ניתן לקחת עבודה זו</p>
              <p className="text-sm text-yellow-700">
                {!profile?.is_verified ? (
                  <>כדי לקחת עבודות, יש להשלים אימות KYC</>
                ) : (
                  <>רק משתמשים מאומתים יכולים לקחת עבודות</>
                )}
              </p>
              {!profile?.is_verified && (
                <Button 
                  onClick={() => navigate(createPageUrl('KYC'))}
                  className="mt-3 bg-[#FF6D00]"
                >
                  השלם אימות
                </Button>
              )}
            </div>
          )}

          {isProvider && job.status === 'claimed' && (
            <Button 
              onClick={() => handleAction('start')}
              className="w-full h-14 bg-[#1B5E20] hover:bg-[#1B5E20]/90 text-lg"
            >
              <Navigation className="w-5 h-5 ml-2" />
              יצאתי לדרך
            </Button>
          )}

          {isProvider && job.status === 'in_progress' && (
            <Button 
              onClick={() => handleAction('arrived')}
              className="w-full h-14 bg-purple-600 hover:bg-purple-700 text-lg"
            >
              <MapPin className="w-5 h-5 ml-2" />
              הגעתי
            </Button>
          )}

          {isProvider && job.status === 'provider_arrived' && (
            <div className="text-center text-gray-500">
              ממתין לאישור הלקוח
            </div>
          )}

          {isRequester && job.status === 'provider_arrived' && (
            <Button 
              onClick={() => handleAction('complete')}
              className="w-full h-14 bg-green-600 hover:bg-green-700 text-lg"
            >
              <CheckCircle className="w-5 h-5 ml-2" />
              סיום עבודה ודירוג
            </Button>
          )}

          {((isActive && (isRequester || isProvider)) || (isRequester && job.status === 'open')) && (
            <Button 
              variant="ghost"
              onClick={() => handleAction('cancel')}
              className="w-full mt-2 text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              בטל עבודה
            </Button>
          )}
        </div>
      </div>

      {/* Rating Dialog */}
      {job?.provider_id && (
        <RatingDialog
          isOpen={showRatingDialog}
          onClose={() => setShowRatingDialog(false)}
          onSubmit={(ratingData) => completeJobMutation.mutate(ratingData)}
          targetUser={{ full_name: 'המבצע' }}
          role="provider"
        />
      )}

      {/* Confirmation Dialog */}
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {dialogAction === 'claim' && 'קחת את העבודה?'}
              {dialogAction === 'start' && 'יצאת לדרך?'}
              {dialogAction === 'arrived' && 'הגעת למיקום?'}
              {dialogAction === 'complete' && 'המשך לתשלום'}
              {dialogAction === 'cancel' && 'בטל את העבודה?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {dialogAction === 'claim' && 'לאחר לקיחת העבודה, תצטרך להשלים אותה או לבטל.'}
              {dialogAction === 'start' && 'המזמין יקבל עדכון שיצאת לדרך.'}
              {dialogAction === 'arrived' && 'המזמין יקבל עדכון שהגעת.'}
              {dialogAction === 'complete' && 'העבודה תסומן כמושלמת ותוכל לדרג את המבצע.'}
              {dialogAction === 'cancel' && (isProvider && ['in_progress', 'provider_arrived'].includes(job.status) 
                ? 'ביטול בשלב זה יגרור קנס של ₪40.'
                : 'האם אתה בטוח שברצונך לבטל?')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2">
            <AlertDialogCancel>חזור</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmAction}
              className={dialogAction === 'cancel' ? 'bg-red-600 hover:bg-red-700' : 'bg-[#1B5E20]'}
            >
              {dialogAction === 'cancel' ? 'בטל עבודה' : 'אישור'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}