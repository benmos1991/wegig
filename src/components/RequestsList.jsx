import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Star, CheckCircle, XCircle, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';

export default function RequestsList({ jobId, isRequester, onRequestAccepted }) {
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [rejectingId, setRejectingId] = useState(null);
  const queryClient = useQueryClient();

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ['requests', jobId],
    queryFn: () => base44.entities.Request.filter({ job_id: jobId }, '-created_date'),
    enabled: !!jobId
  });

  const { data: providers = {} } = useQuery({
    queryKey: ['requestProviders', requests],
    queryFn: async () => {
      const providerIds = [...new Set(requests.map(r => r.provider_id))];
      const profiles = {};
      for (const id of providerIds) {
        const userProfiles = await base44.entities.UserProfile.filter({ user_id: id });
        if (userProfiles[0]) profiles[id] = userProfiles[0];
      }
      return profiles;
    },
    enabled: requests.length > 0
  });

  const acceptMutation = useMutation({
    mutationFn: async (requestId) => {
      // Update request status
      await base44.entities.Request.update(requestId, { status: 'accepted' });
      // Get request to find provider
      const request = requests.find(r => r.id === requestId);
      // Claim job for provider and update price if proposed
      const jobUpdates = {
        provider_id: request.provider_id,
        status: 'claimed',
        claimed_at: new Date().toISOString()
      };
      if (request.proposed_price) {
        jobUpdates.price = request.proposed_price;
      }
      await base44.entities.Job.update(jobId, jobUpdates);
      
      // Reject other requests
      for (const req of requests) {
        if (req.id !== requestId && req.status === 'pending') {
          await base44.entities.Request.update(req.id, { status: 'rejected' });
        }
      }
    },
    onSuccess: () => {
      toast.success('בקשה התקבלה! הספק יקבל עדכון 🎉');
      queryClient.invalidateQueries(['job', jobId]);
      queryClient.invalidateQueries(['requests', jobId]);
      setSelectedRequest(null);
      onRequestAccepted?.();
    },
    onError: () => {
      toast.error('שגיאה בקבלת הבקשה. נסה שוב.');
    }
  });

  const rejectMutation = useMutation({
    mutationFn: async (requestId) => {
      await base44.entities.Request.update(requestId, { status: 'rejected' });
    },
    onSuccess: () => {
      toast.success('בקשה נדחתה');
      queryClient.invalidateQueries(['requests', jobId]);
      setRejectingId(null);
    }
  });

  const pendingRequests = requests.filter(r => r.status === 'pending');

  if (!isRequester) return null;

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>בקשות</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {[1, 2].map(i => (
            <Skeleton key={i} className="h-24" />
          ))}
        </CardContent>
      </Card>
    );
  }

  if (requests.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          בקשות
          {pendingRequests.length > 0 && (
            <Badge className="bg-[#FF6D00] text-white">{pendingRequests.length}</Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {requests.map((request) => {
          const provider = providers[request.provider_id];
          const statusBadgeColor = {
            pending: 'bg-yellow-100 text-yellow-800',
            accepted: 'bg-green-100 text-green-800',
            rejected: 'bg-red-100 text-red-800'
          };

          return (
            <div key={request.id} className="border rounded-lg p-4 hover:bg-gray-50 transition-colors">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  {/* Provider Info */}
                  {provider && (
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-full bg-[#1B5E20]/10 flex items-center justify-center overflow-hidden">
                        {provider.profile_image ? (
                          <img src={provider.profile_image} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-gray-300" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-sm">ספק</p>
                        <div className="flex items-center gap-1">
                          {provider.rating && (
                            <>
                              <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                              <span className="text-xs text-gray-600">{provider.rating.toFixed(1)}</span>
                              <span className="text-xs text-gray-500">({provider.total_ratings || 0} דירוגים)</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Message */}
                  <p className="text-sm text-gray-700 mb-3 line-clamp-2">{request.message}</p>

                  {/* Price and Duration */}
                  <div className="flex gap-4 text-sm mb-3">
                    {request.proposed_price && (
                      <div>
                        <span className="text-gray-600">מחיר מוצע: </span>
                        <span className="font-bold text-[#1B5E20]">₪{request.proposed_price}</span>
                      </div>
                    )}
                    {request.estimated_duration && (
                      <div>
                        <span className="text-gray-600">זמן משוער: </span>
                        <span className="font-bold">{request.estimated_duration}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Status Badge */}
                <Badge className={statusBadgeColor[request.status]}>
                  {request.status === 'pending' && 'ממתין'}
                  {request.status === 'accepted' && 'התקבל'}
                  {request.status === 'rejected' && 'נדחה'}
                </Badge>
              </div>

              {/* Actions */}
              {request.status === 'pending' && (
                <div className="flex gap-2 mt-4 pt-4 border-t">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm" className="flex-1 text-[#1B5E20]">
                        <MessageSquare className="w-4 h-4 ml-2" />
                        הצג פרטים
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle>בקשת הספק</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        {provider && (
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-full bg-[#1B5E20]/10 flex items-center justify-center overflow-hidden">
                              {provider.profile_image ? (
                                <img src={provider.profile_image} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full bg-gray-300" />
                              )}
                            </div>
                            <div>
                              <p className="font-medium">{provider.user_id}</p>
                              {provider.rating && (
                                <div className="flex items-center gap-1">
                                  <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                                  <span className="text-sm">{provider.rating.toFixed(1)}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                        <div>
                          <p className="text-sm font-medium text-gray-600">הודעה</p>
                          <p className="text-sm text-gray-700 mt-1">{request.message}</p>
                        </div>
                        {request.proposed_price && (
                          <div className="p-3 bg-blue-50 rounded-lg">
                            <p className="text-sm text-gray-600">מחיר מוצע</p>
                            <p className="text-2xl font-bold text-[#1B5E20]">₪{request.proposed_price}</p>
                          </div>
                        )}
                        {request.estimated_duration && (
                          <div>
                            <p className="text-sm font-medium text-gray-600">זמן משוער</p>
                            <p className="text-sm text-gray-700 mt-1">{request.estimated_duration}</p>
                          </div>
                        )}
                        <div className="flex gap-2 pt-4">
                          <AlertDialog>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>אישור קבלת הבקשה</AlertDialogTitle>
                                <AlertDialogDescription>
                                  הספק הזה יתחיל לעבוד על העבודה שלך
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <div className="flex gap-2">
                                <AlertDialogCancel>ביטול</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => acceptMutation.mutate(request.id)}
                                  className="bg-[#1B5E20]"
                                  disabled={acceptMutation.isPending}
                                >
                                  אישור
                                </AlertDialogAction>
                              </div>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                  
                  <Button
                    size="sm"
                    className="flex-1 bg-[#1B5E20] hover:bg-[#0D3D12]"
                    onClick={() => {
                      const dialog = document.querySelector('[role="alertdialog"]');
                      if (!dialog) {
                        acceptMutation.mutate(request.id);
                      }
                    }}
                    disabled={acceptMutation.isPending}
                  >
                    <CheckCircle className="w-4 h-4 ml-2" />
                    קבל
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    onClick={() => setRejectingId(request.id)}
                  >
                    <XCircle className="w-4 h-4" />
                  </Button>

                  <AlertDialog open={rejectingId === request.id} onOpenChange={() => setRejectingId(null)}>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>דחה בקשה?</AlertDialogTitle>
                        <AlertDialogDescription>
                          בקשה זו תהיה לא זמינה יותר לספק הזה
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <div className="flex gap-2">
                        <AlertDialogCancel>ביטול</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => rejectMutation.mutate(request.id)}
                          className="bg-red-600 hover:bg-red-700"
                          disabled={rejectMutation.isPending}
                        >
                          דחה
                        </AlertDialogAction>
                      </div>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}