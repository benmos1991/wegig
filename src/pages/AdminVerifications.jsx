import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Shield,
  CheckCircle,
  XCircle,
  Eye,
  Loader2,
  Filter,
  Ban,
  AlertCircle,
  User,
  Calendar
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

export default function AdminVerificationsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewingRequest, setViewingRequest] = useState(null);
  const [rejectDialog, setRejectDialog] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ['verificationRequests', statusFilter],
    queryFn: async () => {
      if (statusFilter === 'all') {
        return base44.entities.VerificationRequest.list('-created_date', 100);
      }
      return base44.entities.VerificationRequest.filter({ status: statusFilter }, '-created_date', 100);
    },
  });

  const { data: allUsers = [] } = useQuery({
    queryKey: ['allUsers'],
    queryFn: () => base44.entities.User.list('', 1000),
  });

  const { data: allProfiles = [] } = useQuery({
    queryKey: ['allProfiles'],
    queryFn: () => base44.entities.UserProfile.list('', 1000),
  });

  const approveMutation = useMutation({
    mutationFn: async (request) => {
      // Update verification request
      await base44.entities.VerificationRequest.update(request.id, {
        status: 'approved',
        reviewed_at: new Date().toISOString(),
        reviewer_id: user.id
      });

      // Find and update user profile
      const profile = allProfiles.find(p => p.user_id === request.user_id);
      if (profile) {
        await base44.entities.UserProfile.update(profile.id, {
          is_verified: true,
          kyc_status: 'verified'
        });
      }

      // Send push notification
      await base44.functions.invoke('sendPushNotification', {
        user_id: request.user_id,
        title: '✅ אימות הושלם ואושר',
        body: 'החשבון שלך אומת בהצלחה! כעת אתה יכול להתחיל להשתמש בכל תכונות המערכת.',
        data: { type: 'verification_approved' }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['verificationRequests']);
      queryClient.invalidateQueries(['allProfiles']);
      toast.success('הבקשה אושרה והמשתמש אומת בהצלחה');
    },
    onError: (error) => {
      toast.error(`שגיאה באישור הבקשה: ${error.message}`);
    }
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ request, reason }) => {
      // Update verification request
      await base44.entities.VerificationRequest.update(request.id, {
        status: 'rejected',
        reviewed_at: new Date().toISOString(),
        reviewer_id: user.id,
        rejection_reason: reason
      });

      // Find and update user profile
      const profile = allProfiles.find(p => p.user_id === request.user_id);
      if (profile) {
        await base44.entities.UserProfile.update(profile.id, {
          is_verified: false,
          kyc_status: 'rejected'
        });
      }

      // Send push notification
      await base44.functions.invoke('sendPushNotification', {
        user_id: request.user_id,
        title: '❌ האימות נדחה',
        body: 'בדוק את הפרטים והגש שוב. סיבה: ' + reason,
        data: { type: 'verification_rejected', reason }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['verificationRequests']);
      queryClient.invalidateQueries(['allProfiles']);
      setRejectDialog(null);
      setRejectionReason('');
      toast.success('הבקשה נדחתה והמשתמש קיבל התראה');
    },
    onError: (error) => {
      toast.error(`שגיאה בדחיית הבקשה: ${error.message}`);
    }
  });

  if (user?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <Ban className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold mb-2">גישה נדחתה</h1>
            <p className="text-gray-500">רק מנהלי מערכת יכולים לגשת לדף זה</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const stats = {
    total: requests.length,
    submitted: requests.filter(r => r.status === 'submitted').length,
    in_review: requests.filter(r => r.status === 'in_review').length,
    approved: requests.filter(r => r.status === 'approved').length,
    rejected: requests.filter(r => r.status === 'rejected').length
  };

  const getStatusBadge = (status) => {
    const configs = {
      submitted: { label: 'הוגש', className: 'bg-blue-100 text-blue-700' },
      in_review: { label: 'בבדיקה', className: 'bg-yellow-100 text-yellow-700' },
      approved: { label: 'אושר', className: 'bg-green-100 text-green-700' },
      rejected: { label: 'נדחה', className: 'bg-red-100 text-red-700' }
    };
    const config = configs[status] || configs.submitted;
    return <Badge className={config.className}>{config.label}</Badge>;
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#003366] to-[#004080] text-white py-8 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-2">
            <Shield className="w-8 h-8" />
            <h1 className="text-2xl font-bold">ניהול בקשות אימות</h1>
          </div>
          <p className="text-white/80">בדוק ואשר בקשות אימות זהות</p>
        </div>
      </div>

      {/* Stats */}
      <div className="max-w-7xl mx-auto px-4 -mt-4">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                <p className="text-xs text-gray-500">סה"כ בקשות</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-blue-600">{stats.submitted}</p>
                <p className="text-xs text-gray-500">הוגשו</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-yellow-600">{stats.in_review}</p>
                <p className="text-xs text-gray-500">בבדיקה</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-green-600">{stats.approved}</p>
                <p className="text-xs text-gray-500">אושרו</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-red-600">{stats.rejected}</p>
                <p className="text-xs text-gray-500">נדחו</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <Filter className="w-5 h-5 text-gray-500" />
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">כל הסטטוסים</SelectItem>
                  <SelectItem value="submitted">הוגשו</SelectItem>
                  <SelectItem value="in_review">בבדיקה</SelectItem>
                  <SelectItem value="approved">אושרו</SelectItem>
                  <SelectItem value="rejected">נדחו</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center p-12">
                <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
              </div>
            ) : requests.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-12 text-center">
                <Shield className="w-16 h-16 text-gray-300 mb-4" />
                <p className="text-gray-500">אין בקשות אימות להצגה</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>משתמש</TableHead>
                    <TableHead>תאריך הגשה</TableHead>
                    <TableHead>סטטוס</TableHead>
                    <TableHead>ציון סיכון</TableHead>
                    <TableHead>נבדק על ידי</TableHead>
                    <TableHead>פעולות</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {requests.map((request) => {
                    const requestUser = allUsers.find(u => u.id === request.user_id);
                    const reviewer = request.reviewer_id ? allUsers.find(u => u.id === request.reviewer_id) : null;
                    
                    return (
                      <TableRow key={request.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                              <User className="w-4 h-4" />
                            </div>
                            <span className="font-medium">{requestUser?.full_name || 'לא ידוע'}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm text-gray-500">
                            <Calendar className="w-4 h-4" />
                            {new Date(request.created_date).toLocaleDateString('he-IL')}
                          </div>
                        </TableCell>
                        <TableCell>{getStatusBadge(request.status)}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={
                            request.risk_score > 70 ? 'border-red-500 text-red-700' :
                            request.risk_score > 40 ? 'border-yellow-500 text-yellow-700' :
                            'border-green-500 text-green-700'
                          }>
                            {request.risk_score || 0}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-gray-500">
                          {reviewer?.full_name || '-'}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setViewingRequest(request)}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            {request.status === 'submitted' && (
                              <>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-green-600 hover:text-green-700 hover:bg-green-50"
                                  onClick={() => approveMutation.mutate(request)}
                                  disabled={approveMutation.isPending}
                                >
                                  <CheckCircle className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                  onClick={() => setRejectDialog(request)}
                                >
                                  <XCircle className="w-4 h-4" />
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {/* View Request Dialog */}
      <Dialog open={!!viewingRequest} onOpenChange={() => setViewingRequest(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>פרטי בקשת אימות</DialogTitle>
            <DialogDescription>
              תאריך הגשה: {viewingRequest && new Date(viewingRequest.created_date).toLocaleString('he-IL')}
            </DialogDescription>
          </DialogHeader>
          {viewingRequest && (() => {
            const requestUser = allUsers.find(u => u.id === viewingRequest.user_id);
            const userProfile = allProfiles.find(p => p.user_id === viewingRequest.user_id);
            
            return (
            <div className="space-y-6">
              {/* User Info Card */}
              <Card className="bg-gradient-to-r from-blue-50 to-indigo-50">
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-md">
                      {userProfile?.profile_image ? (
                        <img src={userProfile.profile_image} alt="" className="w-full h-full rounded-full object-cover" />
                      ) : (
                        <User className="w-8 h-8 text-gray-400" />
                      )}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-lg text-gray-900">{requestUser?.full_name || 'לא ידוע'}</h3>
                      <p className="text-sm text-gray-600">{requestUser?.email}</p>
                      <div className="flex gap-2 mt-1">
                        {getStatusBadge(viewingRequest.status)}
                        <Badge variant="outline" className={
                          viewingRequest.risk_score > 70 ? 'border-red-500 text-red-700' :
                          viewingRequest.risk_score > 40 ? 'border-yellow-500 text-yellow-700' :
                          'border-green-500 text-green-700'
                        }>
                          ציון סיכון: {viewingRequest.risk_score || 0}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Documents Grid */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                    <Shield className="w-4 h-4" />
                    תעודת זהות - צד קדמי
                  </p>
                  <div className="relative group">
                    <img 
                      src={viewingRequest.id_front_url} 
                      alt="ID Front" 
                      className="w-full rounded-xl border-2 border-gray-200 shadow-md hover:shadow-xl transition-all cursor-pointer"
                      onClick={() => window.open(viewingRequest.id_front_url, '_blank')}
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl flex items-center justify-center">
                      <Eye className="w-8 h-8 text-white" />
                    </div>
                  </div>
                </div>

                {viewingRequest.id_back_url && viewingRequest.id_back_url !== viewingRequest.id_front_url && (
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                      <Shield className="w-4 h-4" />
                      תעודת זהות - צד אחורי
                    </p>
                    <div className="relative group">
                      <img 
                        src={viewingRequest.id_back_url} 
                        alt="ID Back" 
                        className="w-full rounded-xl border-2 border-gray-200 shadow-md hover:shadow-xl transition-all cursor-pointer"
                        onClick={() => window.open(viewingRequest.id_back_url, '_blank')}
                      />
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl flex items-center justify-center">
                        <Eye className="w-8 h-8 text-white" />
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <p className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                    <User className="w-4 h-4" />
                    צילום סלפי
                  </p>
                  <div className="relative group">
                    {viewingRequest.selfie_video_url?.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
                      <>
                        <img 
                          src={viewingRequest.selfie_video_url} 
                          alt="Selfie" 
                          className="w-full rounded-xl border-2 border-gray-200 shadow-md hover:shadow-xl transition-all cursor-pointer"
                          onClick={() => window.open(viewingRequest.selfie_video_url, '_blank')}
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl flex items-center justify-center">
                          <Eye className="w-8 h-8 text-white" />
                        </div>
                      </>
                    ) : (
                      <video 
                        src={viewingRequest.selfie_video_url} 
                        controls 
                        className="w-full rounded-xl border-2 border-gray-200 shadow-md"
                      />
                    )}
                  </div>
                </div>
              </div>
              {/* Rejection Reason */}
              {viewingRequest.rejection_reason && (
                <Card className="border-red-200 bg-red-50">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-semibold text-red-900 mb-1">סיבת דחייה</p>
                        <p className="text-sm text-red-800">{viewingRequest.rejection_reason}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Action Buttons */}
              {viewingRequest.status === 'submitted' && (
                <div className="flex gap-3 pt-4 border-t">
                  <Button
                    className="flex-1 bg-green-600 hover:bg-green-700"
                    onClick={() => {
                      approveMutation.mutate(viewingRequest);
                      setViewingRequest(null);
                    }}
                    disabled={approveMutation.isPending}
                  >
                    {approveMutation.isPending ? (
                      <Loader2 className="w-5 h-5 animate-spin ml-2" />
                    ) : (
                      <CheckCircle className="w-5 h-5 ml-2" />
                    )}
                    אשר בקשה
                  </Button>
                  <Button
                    variant="destructive"
                    className="flex-1"
                    onClick={() => {
                      setViewingRequest(null);
                      setRejectDialog(viewingRequest);
                    }}
                  >
                    <XCircle className="w-5 h-5 ml-2" />
                    דחה בקשה
                  </Button>
                </div>
              )}
            </div>
          );
          })()}
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={!!rejectDialog} onOpenChange={() => setRejectDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>דחיית בקשת אימות</DialogTitle>
            <DialogDescription>
              יש לציין סיבה לדחייה שתישלח למשתמש
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                סיבת דחייה *
              </label>
              <Textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="למשל: התמונה לא ברורה, תעודת הזהות לא קריאה, וכו׳"
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialog(null)}>
              ביטול
            </Button>
            <Button
              variant="destructive"
              onClick={() => rejectMutation.mutate({ request: rejectDialog, reason: rejectionReason })}
              disabled={!rejectionReason.trim() || rejectMutation.isPending}
            >
              {rejectMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin ml-2" />
              ) : (
                <XCircle className="w-4 h-4 ml-2" />
              )}
              דחה בקשה
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}