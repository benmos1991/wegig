import React, { useState, useMemo } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Search,
  MapPin,
  Filter,
  Clock,
  Star,
  ChevronLeft,
  Map,
  List,
  Loader2,
  SlidersHorizontal,
  X,
  Mic,
  MicOff
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { motion, AnimatePresence } from 'framer-motion';


const categories = [
  { id: 'all', name: 'הכל', icon: '🔍' },
  { id: 'cleaning', name: 'ניקיון בית', icon: '🧹' },
  { id: 'laundry', name: 'כביסה ועיבוד', icon: '👕' },
  { id: 'assembly', name: 'הרכבת ריהוט', icon: '🔧' },
  { id: 'moving', name: 'פינוי ומעבר דירה', icon: '📦' },
  { id: 'repairs', name: 'תיקון בית מהיר', icon: '🔨' },
  { id: 'delivery', name: 'משלוחים והובלות', icon: '🚚' },
  { id: 'shopping', name: 'עזרה בקניות', icon: '🛒' },
  { id: 'pet_care', name: 'טיפול בחיות מחמד', icon: '🐕' },
  { id: 'gardening', name: 'גינון ועבודות חוץ', icon: '🌱' },
  { id: 'painting', name: 'צביעה ושיפוצים', icon: '🎨' },
  { id: 'plumbing', name: 'אינסטלציה', icon: '🚿' },
  { id: 'electrical', name: 'חשמל ותיקונים', icon: '⚡' },
  { id: 'tutoring', name: 'שיעורים פרטיים', icon: '📚' },
  { id: 'babysitting', name: 'בייביסיטר', icon: '👶' },
  { id: 'elderly_care', name: 'טיפול בקשישים', icon: '❤️' },
  { id: 'cooking', name: 'בישול וקייטרינג', icon: '🍳' },
  { id: 'event_help', name: 'עזרה באירועים', icon: '🎉' },
  { id: 'tech_support', name: 'תמיכה טכנית', icon: '💻' },
  { id: 'translation', name: 'תרגום ועריכה', icon: '📝' },
  { id: 'photography', name: 'צילום ווידאו', icon: '📷' },
  { id: 'other', name: 'אחר', icon: '🔧' },
];

const categoryNames = {
  cleaning: 'ניקיון בית',
  laundry: 'כביסה ועיבוד',
  assembly: 'הרכבת ריהוט',
  moving: 'פינוי ומעבר דירה',
  repairs: 'תיקון בית מהיר',
  delivery: 'משלוחים והובלות',
  shopping: 'עזרה בקניות',
  pet_care: 'טיפול בחיות מחמד',
  gardening: 'גינון ועבודות חוץ',
  painting: 'צביעה ושיפוצים',
  plumbing: 'אינסטלציה',
  electrical: 'חשמל ותיקונים',
  tutoring: 'שיעורים פרטיים',
  babysitting: 'בייביסיטר',
  elderly_care: 'טיפול בקשישים',
  cooking: 'בישול וקייטרינג',
  event_help: 'עזרה באירועים',
  tech_support: 'תמיכה טכנית',
  translation: 'תרגום ועריכה',
  photography: 'צילום ווידאו',
  other: 'אחר'
};

const categoryIcons = {
  cleaning: '🧹',
  laundry: '👕',
  assembly: '🔧',
  moving: '📦',
  repairs: '🔨',
  delivery: '🚚',
  shopping: '🛒',
  pet_care: '🐕',
  gardening: '🌱',
  painting: '🎨',
  plumbing: '🚿',
  electrical: '⚡',
  tutoring: '📚',
  babysitting: '👶',
  elderly_care: '❤️',
  cooking: '🍳',
  event_help: '🎉',
  tech_support: '💻',
  translation: '📝',
  photography: '📷',
  other: '🔧'
};

export default function FindJobsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState('list');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [filters, setFilters] = useState({
    minPrice: '',
    maxPrice: '',
    city: '',
    maxDistance: '',
    sortBy: 'newest'
  });


  // Voice search setup
  const recognitionRef = React.useRef(null);

  React.useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.lang = 'he-IL';
      recognitionRef.current.continuous = false;
      
      recognitionRef.current.onstart = () => setIsListening(true);
      
      recognitionRef.current.onend = () => setIsListening(false);
      
      recognitionRef.current.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map(result => result[0].transcript)
          .join('');
        
        processVoiceQuery(transcript);
      };
      
      recognitionRef.current.onerror = () => {
        setIsListening(false);
      };
    }
  }, []);

  const processVoiceQuery = (text) => {
    // Parse voice query for category and city
    const lowerText = text.toLowerCase();
    
    // Try to match categories
    const categoryKeywords = {
      'cleaning': ['ניקיון', 'לנקות', 'נקי'],
      'laundry': ['כביסה', 'לכבס', 'עיבוד'],
      'assembly': ['הרכבה', 'להרכיב', 'ריהוט'],
      'moving': ['פינוי', 'מעבר', 'דירה', 'העברת'],
      'repairs': ['תיקון', 'לתקן', 'תיקונים'],
      'delivery': ['משלוח', 'לשלוח', 'הובלה'],
      'shopping': ['קניות', 'לקנות', 'סופר'],
      'pet_care': ['חיות', 'כלב', 'חתול', 'מחמד'],
      'gardening': ['גינון', 'גינה', 'גינה'],
      'painting': ['צביעה', 'לצבוע', 'שיפוץ'],
      'plumbing': ['אינסטלציה', 'שירותים', 'ברז'],
      'electrical': ['חשמל', 'חשמלי', 'תקע'],
      'tutoring': ['לימודים', 'לימוד', 'שיעור', 'מורה'],
      'babysitting': ['בייביסיטר', 'ילד', 'ילדים'],
      'elderly_care': ['קשישים', 'סיעוד', 'טיפול'],
      'cooking': ['בישול', 'לבשל', 'אוכל', 'קייטרינג'],
      'event_help': ['אירוע', 'מסיבה', 'חתונה'],
      'tech_support': ['טכני', 'מחשב', 'תמיכה'],
      'translation': ['תרגום', 'לתרגם', 'עריכה'],
      'photography': ['צילום', 'לצלם', 'וידאו', 'צלם'],
    };

    for (const [category, keywords] of Object.entries(categoryKeywords)) {
      if (keywords.some(kw => lowerText.includes(kw))) {
        handleCategoryChange(category);
        break;
      }
    }

    // Extract city names (common Israeli cities)
    const cities = ['תל אביב', 'תא', 'תא"ב', 'ירושלים', 'ירו', 'תרו', 'חיפה', 'רמת גן', 'גבעתיים', 'בני ברק', 'ללא'];
    const cityMatch = cities.find(city => lowerText.includes(city.toLowerCase()));
    
    if (cityMatch && cityMatch !== 'ללא') {
      setFilters(prev => ({ ...prev, city: cityMatch }));
    }

    // Set search query to full transcript
    setSearchQuery(text);
  };

  const toggleVoiceSearch = () => {
    if (recognitionRef.current) {
      if (isListening) {
        recognitionRef.current.stop();
      } else {
        recognitionRef.current.start();
      }
    }
  };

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



  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ['openJobs'],
    queryFn: () => base44.entities.Job.filter({ status: 'open' }, '-created_date', 100),
    refetchInterval: 30000,
  });

  // Check KYC status
  React.useEffect(() => {
    if (profile && profile.kyc_status !== 'verified') {
      toast.error('עליך לעבור אימות זהות כדי לחפש עבודות');
      setTimeout(() => navigate(createPageUrl('KYC')), 1500);
    }
  }, [profile]);



  // Calculate distance between two points (Haversine formula)
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Radius of the Earth in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const filteredJobs = useMemo(() => {
    let filtered = jobs.filter(job => {
      // Category filter
      if (selectedCategory !== 'all' && job.category !== selectedCategory) return false;
      
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        if (!job.title.toLowerCase().includes(query) && 
            !job.description?.toLowerCase().includes(query) &&
            !job.location?.city?.toLowerCase().includes(query)) return false;
      }
      
      // Price filters
      if (filters.minPrice && job.price < parseFloat(filters.minPrice)) return false;
      if (filters.maxPrice && job.price > parseFloat(filters.maxPrice)) return false;
      
      // City filter
      if (filters.city && !job.location?.city?.toLowerCase().includes(filters.city.toLowerCase())) return false;
      
      // Distance filter
      if (filters.maxDistance && profile?.default_location?.lat && job.location?.lat) {
        const distance = calculateDistance(
          profile.default_location.lat,
          profile.default_location.lng,
          job.location.lat,
          job.location.lng
        );
        if (distance > parseFloat(filters.maxDistance)) return false;
      }
      
      return true;
    });

    // Add distance to each job if user has location
    if (profile?.default_location?.lat) {
      filtered = filtered.map(job => ({
        ...job,
        distance: job.location?.lat ? calculateDistance(
          profile.default_location.lat,
          profile.default_location.lng,
          job.location.lat,
          job.location.lng
        ) : null
      }));
    }

    // Sort
    filtered.sort((a, b) => {
      switch (filters.sortBy) {
        case 'price-low':
          return a.price - b.price;
        case 'price-high':
          return b.price - a.price;
        case 'distance':
          if (!a.distance) return 1;
          if (!b.distance) return -1;
          return a.distance - b.distance;
        case 'newest':
        default:
          return new Date(b.created_date) - new Date(a.created_date);
      }
    });

    return filtered;
  }, [jobs, selectedCategory, searchQuery, filters, profile]);

  // Create custom marker icon
  const createMarkerIcon = (category) => {
    return L.divIcon({
      html: `<div style="font-size: 2rem; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));">${categoryIcons[category] || '📌'}</div>`,
      iconSize: [40, 40],
      iconAnchor: [20, 40],
      popupAnchor: [0, -40],
      className: 'custom-marker'
    });
  };

  const handleCategoryChange = (catId) => {
    setSelectedCategory(catId);
    if (catId === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', catId);
    }
    setSearchParams(searchParams);
  };

  const clearFilters = () => {
    setFilters({ minPrice: '', maxPrice: '', city: '', maxDistance: '', sortBy: 'newest' });
    setSearchQuery('');
    setSelectedCategory('all');
  };

  const hasActiveFilters = filters.minPrice || filters.maxPrice || filters.city || filters.maxDistance || searchQuery || filters.sortBy !== 'newest';

  return (
    <div className="min-h-screen bg-gray-50 pb-20">

      {/* Search Header */}
      <div className="bg-white border-b sticky top-16 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex gap-2">
             <div className="flex-1 relative">
               <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 md:w-5 md:h-5 text-gray-400" />
               <Input
                 placeholder="חפש עבודות..."
                 value={searchQuery}
                 onChange={(e) => setSearchQuery(e.target.value)}
                 className="pr-9 md:pr-10 pl-9 md:pl-10 h-10 md:h-11 text-sm md:text-base"
               />
               <button
                 onClick={toggleVoiceSearch}
                 className={`absolute left-2 md:left-3 top-1/2 -translate-y-1/2 p-1.5 md:p-2 rounded-lg transition-all ${
                   isListening 
                     ? 'bg-red-500 text-white animate-pulse' 
                     : 'text-gray-400 hover:text-gray-600'
                 }`}
                 title="חפש בקול"
               >
                 {isListening ? <Mic className="w-4 h-4 md:w-5 md:h-5" /> : <MicOff className="w-4 h-4 md:w-5 md:h-5" />}
               </button>
             </div>
            
            <Sheet open={isFilterOpen} onOpenChange={setIsFilterOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" className="h-11 px-3 relative">
                  <SlidersHorizontal className="w-5 h-5" />
                  {hasActiveFilters && (
                    <span className="absolute -top-1 -left-1 w-4 h-4 bg-[#7CC546] rounded-full" />
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-80">
                <SheetHeader>
                  <SheetTitle>סינון עבודות</SheetTitle>
                </SheetHeader>
                <div className="mt-6 space-y-6">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">מיון</label>
                    <select
                      value={filters.sortBy}
                      onChange={(e) => setFilters(prev => ({ ...prev, sortBy: e.target.value }))}
                      className="w-full h-10 px-3 rounded-md border border-gray-300 bg-white"
                    >
                      <option value="newest">החדשות ביותר</option>
                      <option value="price-low">מחיר: מהנמוך לגבוה</option>
                      <option value="price-high">מחיר: מהגבוה לנמוך</option>
                      {profile?.default_location && <option value="distance">קרוב אליי</option>}
                    </select>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">עיר</label>
                    <Input
                      placeholder="הכנס עיר"
                      value={filters.city}
                      onChange={(e) => setFilters(prev => ({ ...prev, city: e.target.value }))}
                    />
                  </div>

                  {profile?.default_location && (
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-2 block">מרחק מקסימלי (ק"מ)</label>
                      <Input
                        type="number"
                        placeholder="לדוגמה: 10"
                        value={filters.maxDistance}
                        onChange={(e) => setFilters(prev => ({ ...prev, maxDistance: e.target.value }))}
                      />
                      <p className="text-xs text-gray-500 mt-1">מהמיקום שהגדרת בפרופיל</p>
                    </div>
                  )}
                  
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">טווח מחירים (₪)</label>
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        placeholder="מינימום"
                        value={filters.minPrice}
                        onChange={(e) => setFilters(prev => ({ ...prev, minPrice: e.target.value }))}
                      />
                      <Input
                        type="number"
                        placeholder="מקסימום"
                        value={filters.maxPrice}
                        onChange={(e) => setFilters(prev => ({ ...prev, maxPrice: e.target.value }))}
                      />
                    </div>
                  </div>
                  
                  {hasActiveFilters && (
                    <Button 
                      variant="outline" 
                      onClick={clearFilters}
                      className="w-full"
                    >
                      <X className="w-4 h-4 ml-2" />
                      נקה סינון
                    </Button>
                  )}
                </div>
              </SheetContent>
            </Sheet>

            <div className="hidden md:flex border rounded-lg overflow-hidden">
              <Button
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                onClick={() => setViewMode('list')}
                className={`h-11 px-3 rounded-none ${viewMode === 'list' ? 'bg-gradient-to-r from-[#004080] to-[#88D64C]' : ''}`}
              >
                <List className="w-5 h-5" />
              </Button>
              <Button
                variant={viewMode === 'map' ? 'default' : 'ghost'}
                onClick={() => setViewMode('map')}
                className={`h-11 px-3 rounded-none ${viewMode === 'map' ? 'bg-gradient-to-r from-[#004080] to-[#88D64C]' : ''}`}
              >
                <Map className="w-5 h-5" />
              </Button>
            </div>
          </div>

          {/* Categories */}
          <div className="flex gap-2 overflow-x-auto py-2 md:py-3 scrollbar-hide -mx-4 px-4">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleCategoryChange(cat.id)}
                className={`flex items-center gap-1.5 md:gap-2 px-3 md:px-4 py-1.5 md:py-2 rounded-full whitespace-nowrap transition-all text-xs md:text-sm ${
                  selectedCategory === cat.id
                    ? 'bg-gradient-to-r from-[#004080] to-[#88D64C] text-white shadow-md'
                    : 'bg-white border text-gray-700 hover:border-[#7CC546]'
                }`}
              >
                <span className="text-base md:text-lg">{cat.icon}</span>
                <span className="font-medium">{cat.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <p className="text-gray-500">
            {isLoading ? 'טוען...' : `${filteredJobs.length} עבודות נמצאו`}
          </p>
          {hasActiveFilters && (
            <button 
              onClick={clearFilters}
              className="text-[#7CC546] text-sm font-medium flex items-center gap-1 hover:text-[#88D64C] transition-colors"
            >
              <X className="w-4 h-4" />
              נקה סינון
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      {viewMode === 'list' ? (
        <div className="max-w-7xl mx-auto px-4">
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <div className="flex gap-4">
                      <Skeleton className="w-12 h-12 rounded-xl" />
                      <div className="flex-1">
                        <Skeleton className="h-5 w-48 mb-2" />
                        <Skeleton className="h-4 w-32" />
                      </div>
                      <Skeleton className="h-8 w-20" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredJobs.length === 0 ? (
            <Card className="bg-gray-50 border-dashed">
              <CardContent className="p-12 text-center">
                <Search className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-700 mb-2">לא נמצאו עבודות</h3>
                <p className="text-gray-500 mb-4">נסה לשנות את הסינון או לחפש משהו אחר</p>
                {hasActiveFilters && (
                  <Button variant="outline" onClick={clearFilters}>
                    נקה סינון
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence>
                {filteredJobs.map((job, index) => (
                  <motion.div
                    key={job.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Link to={createPageUrl(`JobDetails?id=${job.id}`)}>
                      <Card className="hover:shadow-lg transition-all h-full group relative overflow-hidden">
                        {job.is_urgent && (
                          <div className="absolute top-0 left-0 bg-gradient-to-r from-[#FF6D00] to-[#FF9E40] text-white px-3 py-1 text-xs font-bold flex items-center gap-1 rounded-br-lg">
                            <span>⚡</span>
                            דחוף
                          </div>
                        )}
                      <CardContent className="p-4">
                        <div className="flex items-start gap-4">
                          <div className="w-14 h-14 bg-gray-100 rounded-xl flex items-center justify-center text-3xl flex-shrink-0 group-hover:scale-110 transition-transform">
                            {categoryIcons[job.category]}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-gray-900 truncate">{job.title}</h3>
                              <p className="text-sm text-gray-500 line-clamp-2 mt-1">{job.description}</p>
                              
                              <div className="flex items-center gap-3 mt-3 text-sm text-gray-500 flex-wrap">
                                <span className="flex items-center gap-1">
                                  <MapPin className="w-4 h-4" />
                                  {job.location?.city || 'לא צוין'}
                                </span>
                                {job.distance && (
                                  <span className="flex items-center gap-1 text-[#003366] font-medium">
                                    {job.distance.toFixed(1)} ק"מ
                                  </span>
                                )}
                                <span className="flex items-center gap-1">
                                  <Clock className="w-4 h-4" />
                                  {new Date(job.created_date).toLocaleDateString('he-IL')}
                                </span>
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex items-center justify-between mt-4 pt-4 border-t">
                            <Badge variant="outline" className="text-gray-600">
                              {categoryNames[job.category]}
                            </Badge>
                            <div className="text-left">
                              {job.is_urgent && job.urgent_fee > 0 && (
                                <span className="text-xs text-gray-500 line-through block">₪{job.price}</span>
                              )}
                              <span className={`text-xl font-bold ${job.is_urgent ? 'text-[#FF6D00]' : 'text-[#003366]'}`}>
                                ₪{job.is_urgent ? job.price + job.urgent_fee : job.price}
                              </span>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      ) : (
        <div className="h-[calc(100vh-250px)] relative">
          <MapContainer
            center={[32.0853, 34.7818]}
            zoom={11}
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; OpenStreetMap contributors'
            />
            {filteredJobs
              .filter(job => job.location?.lat && job.location?.lng)
              .map((job) => (
                <Marker
                  key={job.id}
                  position={[job.location.lat, job.location.lng]}
                  icon={createMarkerIcon(job.category)}
                >
                  <Popup>
                    <div className="text-right min-w-[200px]">
                      <span className="text-2xl">{categoryIcons[job.category]}</span>
                      <h3 className="font-semibold mt-2">{job.title}</h3>
                      <p className="text-sm text-gray-500">{job.location.address}</p>
                      <p className="text-lg font-bold text-[#003366] mt-2">₪{job.price}</p>
                      <Link 
                        to={createPageUrl(`JobDetails?id=${job.id}`)}
                        className="block mt-2 text-center bg-gradient-to-r from-[#004080] to-[#88D64C] text-white py-2 rounded-lg text-sm hover:shadow-md transition-all"
                      >
                        צפה בפרטים
                      </Link>
                    </div>
                  </Popup>
                </Marker>
              ))}
          </MapContainer>
        </div>
      )}
    </div>
  );
}