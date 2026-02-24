import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, TrendingUp, MapPin, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Link } from 'react-router-dom';
import { createPageUrl } from '../utils';

const categoryNames = {
  cleaning: 'ניקיון',
  assembly: 'הרכבה',
  delivery: 'שליחויות',
  hanging: 'תלייה',
  tutoring: 'עזרה בלימודים',
  errands: 'תור לדואר',
  other: 'אחר'
};

const categoryIcons = {
  cleaning: '🧹',
  assembly: '🔧',
  delivery: '📦',
  hanging: '🖼️',
  tutoring: '📚',
  errands: '📮',
  other: '⚡'
};

function GoogleMapComponent({ jobs, selectedCategory, apiKey }) {
  const mapRef = useRef(null);
  const googleMapRef = useRef(null);
  const heatmapRef = useRef(null);
  const markersRef = useRef([]);
  const infoWindowRef = useRef(null);

  useEffect(() => {
    if (!window.google) {
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=visualization&language=he`;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
      
      script.onload = () => {
        initMap();
      };
    } else {
      initMap();
    }
  }, []);

  useEffect(() => {
    if (googleMapRef.current) {
      updateMapData();
    }
  }, [jobs, selectedCategory]);

  const initMap = () => {
    if (!mapRef.current || !window.google) return;

    googleMapRef.current = new google.maps.Map(mapRef.current, {
      center: { lat: 32.0853, lng: 34.7818 },
      zoom: 11,
      mapTypeControl: true,
      streetViewControl: false,
      fullscreenControl: false,
      styles: [
        {
          featureType: 'poi',
          elementType: 'labels',
          stylers: [{ visibility: 'off' }]
        }
      ]
    });

    infoWindowRef.current = new google.maps.InfoWindow();
    updateMapData();
  };

  const updateMapData = () => {
    if (!googleMapRef.current) return;

    // Clear existing markers
    markersRef.current.forEach(marker => marker.setMap(null));
    markersRef.current = [];

    // Clear existing heatmap
    if (heatmapRef.current) {
      heatmapRef.current.setMap(null);
    }

    const filteredJobs = selectedCategory === 'all' 
      ? jobs 
      : jobs.filter(job => job.category === selectedCategory);

    const validJobs = filteredJobs.filter(job => job.location?.lat && job.location?.lng);

    // Create heatmap
    const heatmapData = validJobs.map(job => 
      new google.maps.LatLng(job.location.lat, job.location.lng)
    );

    if (heatmapData.length > 0) {
      heatmapRef.current = new google.maps.visualization.HeatmapLayer({
        data: heatmapData,
        map: googleMapRef.current,
        radius: 25,
        opacity: 0.6,
        gradient: [
          'rgba(27, 94, 32, 0)',
          'rgba(27, 94, 32, 1)',
          'rgba(76, 175, 80, 1)',
          'rgba(255, 158, 64, 1)',
          'rgba(255, 109, 0, 1)'
        ]
      });
    }

    // Create markers
    validJobs.forEach(job => {
      const marker = new google.maps.Marker({
        position: { lat: job.location.lat, lng: job.location.lng },
        map: googleMapRef.current,
        title: job.title,
        icon: {
          url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
            <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">
              <text x="20" y="25" font-size="24" text-anchor="middle" style="filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));">
                ${categoryIcons[job.category] || '📍'}
              </text>
            </svg>
          `)}`,
          scaledSize: new google.maps.Size(40, 40),
          anchor: new google.maps.Point(20, 40)
        }
      });

      marker.addListener('click', () => {
        const content = `
          <div style="text-align: right; min-width: 200px; direction: rtl;">
            <h3 style="font-weight: 600; font-size: 0.875rem; margin-bottom: 0.5rem;">${job.title}</h3>
            <p style="font-size: 0.75rem; color: #6b7280; margin-bottom: 0.5rem;">${job.location.address}</p>
            <p style="font-size: 0.875rem; font-weight: 700; color: #1B5E20; margin-bottom: 0.5rem;">₪${job.price}</p>
            <a href="${createPageUrl(`JobDetails?id=${job.id}`)}" 
               style="display: block; text-align: center; background: #1B5E20; color: white; padding: 0.25rem; border-radius: 0.25rem; font-size: 0.75rem; text-decoration: none;">
              צפה בפרטים
            </a>
          </div>
        `;
        infoWindowRef.current.setContent(content);
        infoWindowRef.current.open(googleMapRef.current, marker);
      });

      markersRef.current.push(marker);
    });
  };

  return <div ref={mapRef} style={{ width: '100%', height: '100%' }} />;
}

export default function JobHeatmapPage() {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [apiKey, setApiKey] = useState('');

  useEffect(() => {
    const fetchApiKey = async () => {
      try {
        const response = await base44.functions.invoke('getGoogleMapsKey');
        setApiKey(response.data.apiKey);
      } catch (error) {
        console.error('Error fetching API key:', error);
      }
    };
    fetchApiKey();
  }, []);

  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ['allJobs'],
    queryFn: async () => {
      const completed = await base44.entities.Job.filter({ status: 'completed' }, '-completed_at', 500);
      const open = await base44.entities.Job.filter({ status: 'open' }, '-created_date', 100);
      return [...completed, ...open];
    },
  });

  // Calculate stats by category
  const categoryStats = Object.keys(categoryNames).map(category => {
    const categoryJobs = jobs.filter(job => job.category === category);
    const avgPrice = categoryJobs.length > 0
      ? categoryJobs.reduce((sum, job) => sum + job.price, 0) / categoryJobs.length
      : 0;
    
    return {
      category,
      count: categoryJobs.length,
      avgPrice: Math.round(avgPrice),
    };
  }).sort((a, b) => b.count - a.count);

  const totalJobs = jobs.length;
  const hotspots = jobs.reduce((acc, job) => {
    const city = job.location?.city;
    if (city) {
      if (!acc[city]) acc[city] = 0;
      acc[city]++;
    }
    return acc;
  }, {});

  const topCities = Object.entries(hotspots)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-16 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center gap-3 mb-4">
            <button onClick={() => navigate(-1)} className="p-2 -mr-2">
              <ChevronLeft className="w-6 h-6 rotate-180" />
            </button>
            <div>
              <h1 className="text-2xl font-bold">מפת חום של עבודות</h1>
              <p className="text-sm text-gray-500">צפייה בריכוזי עבודות לפי אזורים</p>
            </div>
          </div>

          {/* Category Filter */}
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide -mx-4 px-4">
            <Button
              variant={selectedCategory === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedCategory('all')}
              className={selectedCategory === 'all' ? 'bg-[#1B5E20]' : ''}
            >
              הכל ({totalJobs})
            </Button>
            {categoryStats.map(({ category, count }) => (
              <Button
                key={category}
                variant={selectedCategory === category ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedCategory(category)}
                className={selectedCategory === category ? 'bg-[#1B5E20]' : ''}
              >
                {categoryIcons[category]} {categoryNames[category]} ({count})
              </Button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 p-4 max-w-7xl mx-auto">
        {/* Map */}
        <div className="lg:col-span-2">
          <Card className="overflow-hidden h-[600px]">
            {apiKey ? (
              <GoogleMapComponent jobs={jobs} selectedCategory={selectedCategory} apiKey={apiKey} />
            ) : (
              <div className="flex items-center justify-center h-full">
                <p>טוען מפה...</p>
              </div>
            )}
          </Card>
        </div>

        {/* Stats */}
        <div className="space-y-4">
          {/* Top Cities */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-4">
                <MapPin className="w-5 h-5 text-[#1B5E20]" />
                <h3 className="font-semibold">ערים מובילות</h3>
              </div>
              <div className="space-y-3">
                {topCities.map(([city, count], index) => (
                  <div key={city} className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm ${
                      index === 0 ? 'bg-[#FF6D00]' : index === 1 ? 'bg-[#FF9E40]' : 'bg-[#1B5E20]'
                    }`}>
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{city}</p>
                      <p className="text-sm text-gray-500">{count} עבודות</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Category Stats */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="w-5 h-5 text-[#1B5E20]" />
                <h3 className="font-semibold">סטטיסטיקות קטגוריות</h3>
              </div>
              <div className="space-y-3">
                {categoryStats.slice(0, 5).map(({ category, count, avgPrice }) => (
                  <div key={category} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{categoryIcons[category]}</span>
                      <div>
                        <p className="font-medium text-sm">{categoryNames[category]}</p>
                        <p className="text-xs text-gray-500">{count} עבודות</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-[#1B5E20] font-semibold">
                      ממוצע: ₪{avgPrice}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Legend */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-semibold mb-3">מקרא</h3>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded" style={{ background: '#1B5E20' }}></div>
                  <span className="text-sm">ריכוז נמוך</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded" style={{ background: '#4CAF50' }}></div>
                  <span className="text-sm">ריכוז בינוני</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded" style={{ background: '#FF9E40' }}></div>
                  <span className="text-sm">ריכוז גבוה</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded" style={{ background: '#FF6D00' }}></div>
                  <span className="text-sm">ריכוז גבוה מאוד</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}