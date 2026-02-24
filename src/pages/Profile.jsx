import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  User, 
  Camera, 
  Phone, 
  MapPin, 
  Briefcase,
  Award,
  Shield,
  ChevronLeft,
  Edit,
  Save,
  Loader2,
  Crown,
  Star,
  Calendar,
  TrendingUp,
  LogOut
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';
import ProfileRatings from '@/components/ProfileRatings';

const categories = [
  { id: 'cleaning', name: 'ניקיון', icon: '🧹' },
  { id: 'assembly', name: 'הרכבה', icon: '🔧' },
  { id: 'delivery', name: 'שליחויות', icon: '📦' },
  { id: 'hanging', name: 'תלייה', icon: '🖼️' },
  { id: 'tutoring', name: 'עזרה בלימודים', icon: '📚' },
  { id: 'errands', name: 'תור לדואר', icon: '📮' },
  { id: 'other', name: 'אחר', icon: '⚡' }
];

export default function ProfilePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [editedProfile, setEditedProfile] = useState({});
  const [uploadingImage, setUploadingImage] = useState(false);

  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  React.useEffect(() => {
    if (!user && !userLoading) {
      base44.auth.redirectToLogin();
    }
  }, [user, userLoading]);

  const { data: profile, isLoading } = useQuery({
    queryKey: ['userProfile', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const profiles = await base44.entities.UserProfile.filter({ user_id: user.id });
      return profiles[0] || null;
    },
    enabled: !!user?.id,
  });

  // Check if this is the current user's own profile
  const isOwnProfile = user?.id === profile?.user_id;

  const { data: completedJobs = [] } = useQuery({
    queryKey: ['completedJobs', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      return base44.entities.Job.filter({ 
        provider_id: user.id,
        status: 'completed'
      });
    },
    enabled: !!user?.id,
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ['userReviews', profile?.user_id],
    queryFn: async () => {
      if (!profile?.user_id) return [];
      return base44.entities.Review.filter({ reviewed_id: profile.user_id, role: 'provider' }, '-created_date', 20);
    },
    enabled: !!profile?.user_id,
  });

  // Check if there's a shared job between users
  const { data: sharedJobs = [] } = useQuery({
    queryKey: ['sharedJobs', user?.id, profile?.user_id],
    queryFn: async () => {
      if (!user?.id || !profile?.user_id || user.id === profile.user_id) return [];
      
      const asRequester = await base44.entities.Job.filter({ 
        requester_id: user.id, 
        provider_id: profile.user_id 
      });
      
      const asProvider = await base44.entities.Job.filter({ 
        requester_id: profile.user_id, 
        provider_id: user.id 
      });
      
      return [...asRequester, ...asProvider].filter(job => 
        ['claimed', 'in_progress', 'provider_arrived', 'completed'].includes(job.status)
      );
    },
    enabled: !!user?.id && !!profile?.user_id,
  });

  const hasSharedJob = sharedJobs.length > 0;

  const updateProfileMutation = useMutation({
    mutationFn: async (updates) => {
      return base44.entities.UserProfile.update(profile.id, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['userProfile', user?.id]);
      toast.success('הפרופיל עודכן בהצלחה ✓');
      setIsEditing(false);
    },
    onError: () => {
      toast.error('שגיאה בעדכון הפרופיל. נסה שוב.');
    },
  });

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      await updateProfileMutation.mutateAsync({ profile_image: file_url });
      toast.success('תמונת הפרופיל עודכנה בהצלחה');
    } catch (error) {
      toast.error('שגיאה בהעלאת התמונה');
    } finally {
      setUploadingImage(false);
    }
  };



  const toggleSkill = (skillId) => {
    const currentSkills = editedProfile.skills || profile?.skills || [];
    const newSkills = currentSkills.includes(skillId)
      ? currentSkills.filter(s => s !== skillId)
      : [...currentSkills, skillId];
    setEditedProfile({ ...editedProfile, skills: newSkills });
  };

  const handleSave = () => {
    updateProfileMutation.mutate(editedProfile);
  };

  const startEditing = () => {
    setEditedProfile({
      phone: profile?.phone || '',
      skills: profile?.skills || [],
      equipment: profile?.equipment || [],
      emergency_contact: profile?.emergency_contact || {}
    });
    setIsEditing(true);
  };

  const handleLogout = async () => {
    await base44.auth.logout();
  };

  if (isLoading || userLoading || !user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#1B5E20]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => navigate(-1)} className="p-2 -mr-2">
                <ChevronLeft className="w-6 h-6 rotate-180" />
              </button>
              <div>
                <h1 className="text-xl font-bold">הפרופיל שלי</h1>
                <p className="text-sm text-gray-500">נהל את המידע האישי שלך</p>
              </div>
            </div>
            {!isEditing && (
              <Button onClick={startEditing} variant="ghost" size="sm">
                <Edit className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6 pb-32 md:pb-6">
        {/* Profile Header */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col items-center text-center">
              {/* Profile Image */}
              <div className="relative mb-4">
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#004080]/20 to-[#88D64C]/20 flex items-center justify-center overflow-hidden">
                  {uploadingImage ? (
                    <Loader2 className="w-8 h-8 animate-spin text-[#7CC546]" />
                  ) : profile?.profile_image ? (
                    <img src={profile.profile_image} alt="" className="w-full h-full object-cover object-center" />
                  ) : (
                    <User className="w-12 h-12 text-[#003366]" />
                  )}
                </div>
                <label htmlFor="profile-image" className="absolute bottom-0 right-0 p-2 bg-gradient-to-r from-[#004080] to-[#88D64C] text-white rounded-full cursor-pointer hover:shadow-md transition-all">
                  <Camera className="w-4 h-4" />
                  <input
                    id="profile-image"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageUpload}
                  />
                </label>
              </div>

              {/* User Info */}
              <h2 className="text-2xl font-bold mb-1">{user?.full_name}</h2>
              <p className="text-gray-500 mb-3">{user?.email}</p>

              {/* Badges */}
              <div className="flex flex-wrap gap-2 justify-center">
                {profile?.is_verified && (
                  <Badge className="bg-gradient-to-r from-[#004080] to-[#88D64C] text-white shadow-sm">
                    <Shield className="w-3 h-3 ml-1" />
                    מאומת
                  </Badge>
                )}
                {profile?.is_pro && (
                  <Badge className="bg-gradient-to-r from-[#004080] to-[#88D64C] text-white shadow-sm">
                    <Crown className="w-3 h-3 ml-1" />
                    PRO
                  </Badge>
                )}
                <Badge variant="outline">
                  <Calendar className="w-3 h-3 ml-1" />
                  הצטרף {format(new Date(user?.created_date), 'MMM yyyy', { locale: he })}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Ratings */}
        {profile?.total_ratings > 0 && (
          <ProfileRatings profile={profile} reviews={reviews} />
        )}

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2 md:gap-4">
          <Card>
            <CardContent className="p-3 md:p-4 text-center">
              <Award className="w-5 h-5 md:w-6 md:h-6 mx-auto mb-1 md:mb-2 text-[#7CC546]" />
              <p className="text-xl md:text-2xl font-bold">{profile?.jobs_completed || 0}</p>
              <p className="text-[10px] md:text-xs text-gray-600">עבודות</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 md:p-4 text-center">
              <Star className="w-5 h-5 md:w-6 md:h-6 mx-auto mb-1 md:mb-2 text-[#7CC546]" />
              <p className="text-xl md:text-2xl font-bold">{profile?.rating?.toFixed(1) || '5.0'}</p>
              <p className="text-[10px] md:text-xs text-gray-600">דירוג</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 md:p-4 text-center">
              <TrendingUp className="w-5 h-5 md:w-6 md:h-6 mx-auto mb-1 md:mb-2 text-[#7CC546]" />
              <p className="text-xl md:text-2xl font-bold">₪{profile?.total_earned?.toFixed(0) || 0}</p>
              <p className="text-[10px] md:text-xs text-gray-600">הרווחת</p>
            </CardContent>
          </Card>
        </div>

        {/* Contact Info - Only show for own profile or if there's a shared job */}
        {(isOwnProfile || hasSharedJob) && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">פרטי קשר</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>מספר טלפון</Label>
                {isEditing ? (
                  <Input
                    value={editedProfile.phone || ''}
                    onChange={(e) => setEditedProfile({ ...editedProfile, phone: e.target.value })}
                    placeholder="05X-XXXXXXX"
                  />
                ) : (
                  <div className="flex items-center gap-2 mt-1">
                    <Phone className="w-4 h-4 text-gray-400" />
                    <p className="text-gray-700">{profile?.phone || 'לא הוזן'}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Skills */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">תחומי התמחות</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-2">
              {categories.map((category) => {
                const isSelected = isEditing 
                  ? (editedProfile.skills || []).includes(category.id)
                  : (profile?.skills || []).includes(category.id);
                
                return (
                  <button
                    key={category.id}
                    onClick={() => isEditing && toggleSkill(category.id)}
                    disabled={!isEditing}
                    className={`p-3 rounded-xl border-2 transition-all ${
                      isSelected
                        ? 'border-[#7CC546] bg-[#7CC546]/5'
                        : 'border-gray-200'
                    } ${isEditing ? 'cursor-pointer hover:border-gray-300' : 'cursor-default'}`}
                  >
                    <div className="text-2xl mb-1">{category.icon}</div>
                    <p className="text-xs font-medium">{category.name}</p>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>



        {/* Emergency Contact - Only show for own profile */}
        {isOwnProfile && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">איש קשר לחירום</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>שם</Label>
                {isEditing ? (
                  <Input
                    value={editedProfile.emergency_contact?.name || ''}
                    onChange={(e) => setEditedProfile({
                      ...editedProfile,
                      emergency_contact: { ...editedProfile.emergency_contact, name: e.target.value }
                    })}
                  />
                ) : (
                  <p className="text-gray-700 mt-1">{profile?.emergency_contact?.name || 'לא הוזן'}</p>
                )}
              </div>
              <div>
                <Label>טלפון</Label>
                {isEditing ? (
                  <Input
                    value={editedProfile.emergency_contact?.phone || ''}
                    onChange={(e) => setEditedProfile({
                      ...editedProfile,
                      emergency_contact: { ...editedProfile.emergency_contact, phone: e.target.value }
                    })}
                  />
                ) : (
                  <p className="text-gray-700 mt-1">{profile?.emergency_contact?.phone || 'לא הוזן'}</p>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Logout Section */}
        <Card className="border-red-200">
          <CardContent className="p-4">
            <Button
              onClick={handleLogout}
              variant="outline"
              className="w-full text-red-600 border-red-300 hover:bg-red-50 hover:text-red-700"
            >
              <LogOut className="w-5 h-5 ml-2" />
              התנתק מהחשבון
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Save Button */}
      {isEditing && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-4 safe-area-bottom z-20">
          <div className="max-w-3xl mx-auto flex gap-3">
            <Button
              onClick={() => setIsEditing(false)}
              variant="outline"
              className="flex-1"
            >
              ביטול
            </Button>
            <Button
              onClick={handleSave}
              disabled={updateProfileMutation.isPending}
              className="flex-1 bg-gradient-to-r from-[#004080] to-[#88D64C] hover:shadow-lg transition-all"
            >
              {updateProfileMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Save className="w-4 h-4 ml-2" />
                  שמור שינויים
                </>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}