import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Users,
  Briefcase,
  DollarSign,
  Shield,
  Crown,
  Search,
  MoreVertical,
  CheckCircle,
  XCircle,
  Ban,
  TrendingUp,
  Calendar,
  Loader2,
  Trash,
  BarChart3,
  FileText,
  AlertCircle,
  Download,
  Star
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export default function AdminPage() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [editingRating, setEditingRating] = useState(null);
  const [newRating, setNewRating] = useState('');

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const { data: allProfiles = [] } = useQuery({
    queryKey: ['allProfiles'],
    queryFn: () => base44.entities.UserProfile.list('-created_date', 100),
  });

  const { data: allJobs = [] } = useQuery({
    queryKey: ['allJobs'],
    queryFn: () => base44.entities.Job.list('-created_date', 100),
  });

  const { data: allTransactions = [] } = useQuery({
    queryKey: ['allTransactions'],
    queryFn: () => base44.entities.Transaction.list('-created_date', 100),
  });

  const { data: allUsers = [] } = useQuery({
    queryKey: ['allUsers'],
    queryFn: () => base44.entities.User.list('', 1000),
  });

  const { data: allTickets = [] } = useQuery({
    queryKey: ['allTickets'],
    queryFn: () => base44.entities.SupportTicket.list('-created_date', 100),
  });

  const { data: allReviews = [] } = useQuery({
    queryKey: ['allReviews'],
    queryFn: () => base44.entities.Review.list('-created_date', 100),
  });

  const updateProfileMutation = useMutation({
    mutationFn: ({ profileId, data }) => base44.entities.UserProfile.update(profileId, data),
    onSuccess: () => queryClient.invalidateQueries(['allProfiles']),
  });

  const updateJobMutation = useMutation({
    mutationFn: ({ jobId, data }) => base44.entities.Job.update(jobId, data),
    onSuccess: () => queryClient.invalidateQueries(['allJobs']),
  });

  const resetSystemMutation = useMutation({
    mutationFn: async () => {
      // Reset all jobs to open status
      const jobUpdates = allJobs.map(job => 
        base44.entities.Job.update(job.id, { 
          status: 'open',
          provider_id: null,
          claimed_at: null,
          started_at: null,
          completed_at: null
        })
      );
      
      // Delete all transactions
      const transactionDeletes = allTransactions.map(transaction =>
        base44.entities.Transaction.delete(transaction.id)
      );
      
      await Promise.all([...jobUpdates, ...transactionDeletes]);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['allJobs']);
      queryClient.invalidateQueries(['allTransactions']);
      alert('המערכת אופסה בהצלחה!');
    },
  });

  const completeResetMutation = useMutation({
    mutationFn: async () => {
      const response = await base44.functions.invoke('resetSystem');
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries();
      alert('כל הנתונים נמחקו מהמערכת!');
    },
  });

  const migrateMutation = useMutation({
    mutationFn: async () => {
      const response = await base44.functions.invoke('migrateUserProfiles');
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries(['allProfiles']);
      alert(data.message || 'המיגרציה הושלמה בהצלחה!');
    },
  });

  const forceUpdateMutation = useMutation({
    mutationFn: async () => {
      const response = await base44.functions.invoke('forceAppUpdate');
      return response.data;
    },
    onSuccess: (data) => {
      alert(`✓ ${data.message}`);
    },
    onError: () => {
      alert('שגיאה בעדכון המשתמשים');
    },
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
    totalUsers: allProfiles.length,
    verifiedUsers: allProfiles.filter(p => p.is_verified).length,
    proUsers: allProfiles.filter(p => p.is_pro).length,
    openJobs: allJobs.filter(j => j.status === 'open').length,
    claimedJobs: allJobs.filter(j => j.status === 'claimed').length,
    completedJobs: allJobs.filter(j => j.status === 'completed').length,
    cancelledJobs: allJobs.filter(j => j.status === 'cancelled').length,
    moneyInProcess: allTransactions.filter(t => t.status === 'completed' && t.type === 'job_payment').reduce((sum, t) => sum + (t.amount || 0), 0),
    registeredProviders: allProfiles.filter(p => p.is_verified).length,
    totalCommission: allTransactions.filter(t => t.status === 'completed').reduce((sum, t) => sum + (t.commission || 0), 0),
    pendingTickets: allTickets.filter(t => t.status === 'open').length,
    averageRating: allReviews.length > 0 ? (allReviews.reduce((sum, r) => sum + (r.overall_rating || 0), 0) / allReviews.length).toFixed(1) : '5.0',
    totalRevenue: allTransactions.filter(t => t.status === 'completed').reduce((sum, t) => sum + (t.amount || 0), 0)
  };

  const filteredProfiles = allProfiles.filter(p => 
    searchQuery ? 
      p.user_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.phone?.includes(searchQuery)
    : true
  );

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-gray-900 text-white py-8 px-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold">ניהול מערכת</h1>
          <p className="text-gray-400 mt-1">ברוך הבא, {user.full_name}</p>
        </div>
      </div>

      {/* Stats */}
      <div className="max-w-7xl mx-auto px-4 -mt-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <Briefcase className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.openJobs}</p>
                  <p className="text-xs text-gray-500">עבודות פתוחות</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.claimedJobs}</p>
                  <p className="text-xs text-gray-500">עבודות בתהליך</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.completedJobs}</p>
                  <p className="text-xs text-gray-500">עבודות שהסתיימו</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-yellow-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">₪{stats.moneyInProcess.toLocaleString()}</p>
                  <p className="text-xs text-gray-500">כספים בתהליך</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center">
                  <Users className="w-6 h-6 text-indigo-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.registeredProviders}</p>
                  <p className="text-xs text-gray-500">מבצעים רשומים</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-orange-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">₪{stats.totalCommission.toLocaleString()}</p>
                  <p className="text-xs text-gray-500">סה"כ עמלות</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                  <XCircle className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.cancelledJobs}</p>
                  <p className="text-xs text-gray-500">עבודות שבוטלו</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
                  <AlertCircle className="w-6 h-6 text-amber-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.pendingTickets}</p>
                  <p className="text-xs text-gray-500">פניות פתוחות</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-teal-100 rounded-lg flex items-center justify-center">
                  <BarChart3 className="w-6 h-6 text-teal-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.averageRating}</p>
                  <p className="text-xs text-gray-500">דירוג ממוצע</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-emerald-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">₪{stats.totalRevenue.toLocaleString()}</p>
                  <p className="text-xs text-gray-500">סה"כ הכנסות</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Force Update Button */}
        <Card className="mt-4 border-purple-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-purple-600">עדכון חובה לכל המשתמשים</p>
                <p className="text-xs text-gray-500">כופה רענון של האפליקציה לכל המשתמשים המחוברים כרגע</p>
              </div>
              <Button 
                onClick={() => {
                  if (confirm('האם להפעיל עדכון חובה לכל המשתמשים? זה ירענן את האפליקציה בכל דפדפן.')) {
                    forceUpdateMutation.mutate();
                  }
                }}
                disabled={forceUpdateMutation.isPending}
                className="bg-purple-600 hover:bg-purple-700"
              >
                {forceUpdateMutation.isPending ? 'מעדכן...' : 'עדכן הכל'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Migration Button */}
        <Card className="mt-4 border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-blue-600">מיגרציה של פרופילים</p>
                <p className="text-xs text-gray-500">יוצר פרופיל עם ערכי ברירת מחדל למשתמשים קיימים ללא פרופיל</p>
              </div>
              <Button 
                onClick={() => {
                  if (confirm('האם להריץ מיגרציה? זה ייצור פרופיל למשתמשים קיימים שחסר להם.')) {
                    migrateMutation.mutate();
                  }
                }}
                disabled={migrateMutation.isPending}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Users className="w-4 h-4 ml-2" />
                {migrateMutation.isPending ? 'מריץ מיגרציה...' : 'הרץ מיגרציה'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Reset System Buttons */}
        <Card className="mt-4 border-red-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-red-600">איפוס מערכת</p>
                <p className="text-xs text-gray-500">מחזיר את כל העבודות לסטטוס "פתוחה" ומוחק את כל העסקאות</p>
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="destructive"
                  onClick={() => {
                    if (confirm('האם אתה בטוח שברצונך לאפס את המערכת? פעולה זו בלתי הפיכה!')) {
                      resetSystemMutation.mutate();
                    }
                  }}
                  disabled={resetSystemMutation.isPending}
                >
                  {resetSystemMutation.isPending ? 'מאפס...' : 'אפס מערכת'}
                </Button>
                <Button 
                  variant="destructive"
                  className="bg-red-700 hover:bg-red-800"
                  onClick={() => {
                    if (confirm('⚠️ אזהרה: פעולה זו תמחק את כל הנתונים מהמערכת!\n\nהדבר כולל:\n- כל העבודות\n- כל הטרנזקציות\n- כל המשתמשים (מלבד אדמינים)\n- כל ההודעות והביקורות\n\nהאם אתה בטוח שברצונך להמשיך?')) {
                      completeResetMutation.mutate();
                    }
                  }}
                  disabled={completeResetMutation.isPending}
                >
                  <Trash className="w-4 h-4 ml-2" />
                  {completeResetMutation.isPending ? 'מוחק הכל...' : 'אפס הכל'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <Tabs defaultValue="users">
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="users">משתמשים</TabsTrigger>
            <TabsTrigger value="jobs">עבודות</TabsTrigger>
            <TabsTrigger value="transactions">פעולות כספיות</TabsTrigger>
            <TabsTrigger value="tickets">פניות תמיכה</TabsTrigger>
            <TabsTrigger value="reviews">ביקורות</TabsTrigger>
            <TabsTrigger value="analytics">ניתוח נתונים</TabsTrigger>
          </TabsList>

          {/* Users Tab */}
          <TabsContent value="users">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <Input
                    placeholder="חפש משתמש..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="max-w-sm"
                  />
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>משתמש</TableHead>
                      <TableHead>סטטוס</TableHead>
                      <TableHead>דירוג</TableHead>
                      <TableHead>עבודות</TableHead>
                      <TableHead>יתרה</TableHead>
                      <TableHead>פעולות</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredProfiles.map((profile) => (
                      <TableRow key={profile.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                              {profile.profile_image ? (
                                <img src={profile.profile_image} className="w-full h-full rounded-full object-cover" />
                              ) : (
                                <Users className="w-4 h-4" />
                              )}
                            </div>
                            <span className="text-sm">{profile.phone || profile.user_id}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {profile.is_verified && (
                              <Badge variant="outline" className="text-green-600 border-green-200">
                                <Shield className="w-3 h-3 ml-1" />
                                מאומת
                              </Badge>
                            )}
                            {profile.is_pro && (
                              <Badge className="bg-[#FF6D00] text-white">PRO</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {editingRating === profile.id ? (
                            <Input
                              type="number"
                              min="0"
                              max="5"
                              step="0.1"
                              value={newRating}
                              onChange={(e) => setNewRating(e.target.value)}
                              onBlur={() => {
                                if (newRating && parseFloat(newRating) >= 0 && parseFloat(newRating) <= 5) {
                                  updateProfileMutation.mutate({
                                    profileId: profile.id,
                                    data: { rating: parseFloat(newRating) }
                                  });
                                }
                                setEditingRating(null);
                                setNewRating('');
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  if (newRating && parseFloat(newRating) >= 0 && parseFloat(newRating) <= 5) {
                                    updateProfileMutation.mutate({
                                      profileId: profile.id,
                                      data: { rating: parseFloat(newRating) }
                                    });
                                  }
                                  setEditingRating(null);
                                  setNewRating('');
                                }
                              }}
                              className="w-20 h-8"
                              autoFocus
                            />
                          ) : (
                            <div 
                              className="flex items-center gap-1 cursor-pointer hover:text-[#7CC546]"
                              onClick={() => {
                                setEditingRating(profile.id);
                                setNewRating((profile.rating || 0).toString());
                              }}
                            >
                              <Star className="w-3 h-3" />
                              {profile.rating?.toFixed(1) || '0.0'}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>{profile.jobs_completed || 0}</TableCell>
                        <TableCell>₪{(profile.wallet_balance || 0).toLocaleString()}</TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreVertical className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => {
                                  setEditingRating(profile.id);
                                  setNewRating((profile.rating || 0).toString());
                                }}
                              >
                                <Star className="w-4 h-4 ml-2 text-amber-600" />
                                ערוך דירוג
                              </DropdownMenuItem>
                              {!profile.is_verified && profile.kyc_status === 'submitted' && (
                                <DropdownMenuItem
                                  onClick={() => updateProfileMutation.mutate({
                                    profileId: profile.id,
                                    data: { kyc_status: 'verified', is_verified: true }
                                  })}
                                >
                                  <CheckCircle className="w-4 h-4 ml-2 text-green-600" />
                                  אשר אימות
                                </DropdownMenuItem>
                              )}
                              {!profile.is_pro && (
                                <DropdownMenuItem
                                  onClick={() => updateProfileMutation.mutate({
                                    profileId: profile.id,
                                    data: { is_pro: true }
                                  })}
                                >
                                  <Crown className="w-4 h-4 ml-2 text-[#FF6D00]" />
                                  הפוך ל-PRO
                                </DropdownMenuItem>
                              )}
                              {profile.is_verified && (
                                <DropdownMenuItem
                                  onClick={() => updateProfileMutation.mutate({
                                    profileId: profile.id,
                                    data: { is_verified: false }
                                  })}
                                >
                                  <XCircle className="w-4 h-4 ml-2 text-red-600" />
                                  בטל אימות
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Jobs Tab */}
          <TabsContent value="jobs">
            <Card>
              <CardContent className="p-6">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>כותרת</TableHead>
                      <TableHead>מחיר</TableHead>
                      <TableHead>סטטוס</TableHead>
                      <TableHead>תאריך</TableHead>
                      <TableHead>פעולות</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allJobs.slice(0, 20).map((job) => (
                      <TableRow key={job.id}>
                        <TableCell className="font-medium">{job.title}</TableCell>
                        <TableCell>₪{job.price}</TableCell>
                        <TableCell>
                          <Badge className={
                            job.status === 'open' ? 'bg-green-100 text-green-700' :
                            job.status === 'completed' ? 'bg-gray-100 text-gray-700' :
                            'bg-blue-100 text-blue-700'
                          }>
                            {job.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-gray-500">
                          {new Date(job.created_date).toLocaleDateString('he-IL')}
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreVertical className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              {job.status !== 'cancelled' && (
                                <DropdownMenuItem
                                  onClick={() => updateJobMutation.mutate({
                                    jobId: job.id,
                                    data: { status: 'cancelled' }
                                  })}
                                >
                                  <XCircle className="w-4 h-4 ml-2 text-red-600" />
                                  בטל עבודה
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Transactions Tab */}
          <TabsContent value="transactions">
            <Card>
              <CardContent className="p-6">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>תאריך</TableHead>
                      <TableHead>שם מבצע</TableHead>
                      <TableHead>סכום עסקה</TableHead>
                      <TableHead>עמלה (15%)</TableHead>
                      <TableHead>סטטוס</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allTransactions.slice(0, 30).map((transaction) => {
                      const user = allUsers.find(u => u.id === transaction.user_id);
                      return (
                        <TableRow key={transaction.id}>
                          <TableCell className="text-sm text-gray-500">
                            {new Date(transaction.created_date).toLocaleDateString('he-IL', {
                              year: 'numeric',
                              month: '2-digit',
                              day: '2-digit'
                            })}
                          </TableCell>
                          <TableCell className="font-medium">{user?.full_name || 'לא ידוע'}</TableCell>
                          <TableCell className="text-green-600 font-semibold">
                            ₪{transaction.amount?.toFixed(2) || '0.00'}
                          </TableCell>
                          <TableCell className="text-gray-600">
                            ₪{((transaction.amount || 0) * 0.15).toFixed(2)}
                          </TableCell>
                          <TableCell>
                            <Badge className={
                              transaction.status === 'completed' ? 'bg-green-100 text-green-700' :
                              transaction.status === 'failed' ? 'bg-red-100 text-red-700' :
                              'bg-yellow-100 text-yellow-700'
                            }>
                              {transaction.status}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Support Tickets Tab */}
          <TabsContent value="tickets">
            <Card>
              <CardContent className="p-6">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>משתמש</TableHead>
                      <TableHead>נושא</TableHead>
                      <TableHead>קטגוריה</TableHead>
                      <TableHead>עדיפות</TableHead>
                      <TableHead>סטטוס</TableHead>
                      <TableHead>תאריך</TableHead>
                      <TableHead>פעולות</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allTickets.map((ticket) => {
                      const ticketUser = allUsers.find(u => u.id === ticket.user_id);
                      return (
                        <TableRow key={ticket.id}>
                          <TableCell className="font-medium">{ticketUser?.full_name || 'לא ידוע'}</TableCell>
                          <TableCell>{ticket.subject}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{ticket.category}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge className={
                              ticket.priority === 'urgent' ? 'bg-red-100 text-red-700' :
                              ticket.priority === 'high' ? 'bg-orange-100 text-orange-700' :
                              ticket.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                              'bg-gray-100 text-gray-700'
                            }>
                              {ticket.priority}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge className={
                              ticket.status === 'resolved' ? 'bg-green-100 text-green-700' :
                              ticket.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                              'bg-yellow-100 text-yellow-700'
                            }>
                              {ticket.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-gray-500">
                            {new Date(ticket.created_date).toLocaleDateString('he-IL')}
                          </TableCell>
                          <TableCell>
                            <Button variant="ghost" size="sm">
                              <FileText className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Reviews Tab */}
          <TabsContent value="reviews">
            <Card>
              <CardContent className="p-6">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>מבקר</TableHead>
                      <TableHead>נבדק</TableHead>
                      <TableHead>דירוג כללי</TableHead>
                      <TableHead>תקשורת</TableHead>
                      <TableHead>איכות</TableHead>
                      <TableHead>זמינות</TableHead>
                      <TableHead>תאריך</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allReviews.slice(0, 30).map((review) => {
                      const reviewer = allUsers.find(u => u.id === review.reviewer_id);
                      const reviewed = allUsers.find(u => u.id === review.reviewed_id);
                      return (
                        <TableRow key={review.id}>
                          <TableCell className="font-medium">{reviewer?.full_name || 'לא ידוע'}</TableCell>
                          <TableCell>{reviewed?.full_name || 'לא ידוע'}</TableCell>
                          <TableCell>
                            <Badge className="bg-amber-100 text-amber-700">
                              ⭐ {review.overall_rating?.toFixed(1)}
                            </Badge>
                          </TableCell>
                          <TableCell>{review.communication_rating?.toFixed(1) || 'N/A'}</TableCell>
                          <TableCell>{review.quality_rating?.toFixed(1) || 'N/A'}</TableCell>
                          <TableCell>{review.timeliness_rating?.toFixed(1) || 'N/A'}</TableCell>
                          <TableCell className="text-sm text-gray-500">
                            {new Date(review.created_date).toLocaleDateString('he-IL')}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics">
            <div className="grid gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-[#1B5E20]" />
                    סטטיסטיקות מפורטות
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <h3 className="font-semibold mb-4">עבודות לפי סטטוס</h3>
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600">פתוחות</span>
                          <div className="flex items-center gap-2">
                            <div className="w-32 h-2 bg-gray-100 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-green-500" 
                                style={{ width: `${(stats.openJobs / allJobs.length) * 100}%` }}
                              />
                            </div>
                            <span className="font-semibold">{stats.openJobs}</span>
                          </div>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600">בתהליך</span>
                          <div className="flex items-center gap-2">
                            <div className="w-32 h-2 bg-gray-100 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-blue-500" 
                                style={{ width: `${(stats.claimedJobs / allJobs.length) * 100}%` }}
                              />
                            </div>
                            <span className="font-semibold">{stats.claimedJobs}</span>
                          </div>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600">הושלמו</span>
                          <div className="flex items-center gap-2">
                            <div className="w-32 h-2 bg-gray-100 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-purple-500" 
                                style={{ width: `${(stats.completedJobs / allJobs.length) * 100}%` }}
                              />
                            </div>
                            <span className="font-semibold">{stats.completedJobs}</span>
                          </div>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600">בוטלו</span>
                          <div className="flex items-center gap-2">
                            <div className="w-32 h-2 bg-gray-100 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-red-500" 
                                style={{ width: `${(stats.cancelledJobs / allJobs.length) * 100}%` }}
                              />
                            </div>
                            <span className="font-semibold">{stats.cancelledJobs}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="font-semibold mb-4">משתמשים</h3>
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600">סה"כ משתמשים</span>
                          <span className="font-semibold text-lg">{stats.totalUsers}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600">מאומתים</span>
                          <span className="font-semibold text-green-600">{stats.verifiedUsers}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600">PRO</span>
                          <span className="font-semibold text-[#FF6D00]">{stats.proUsers}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600">אחוז אימות</span>
                          <span className="font-semibold">
                            {((stats.verifiedUsers / stats.totalUsers) * 100).toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-[#1B5E20]" />
                    סיכום כספי
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-3 gap-6">
                    <div className="p-4 bg-green-50 rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">סה"כ הכנסות</p>
                      <p className="text-2xl font-bold text-green-600">₪{stats.totalRevenue.toLocaleString()}</p>
                    </div>
                    <div className="p-4 bg-blue-50 rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">כספים בתהליך</p>
                      <p className="text-2xl font-bold text-blue-600">₪{stats.moneyInProcess.toLocaleString()}</p>
                    </div>
                    <div className="p-4 bg-orange-50 rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">סה"כ עמלות</p>
                      <p className="text-2xl font-bold text-orange-600">₪{stats.totalCommission.toLocaleString()}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}