import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';

import { User, UserRole, ServiceProvider, ServiceRequest, Location, ServiceType, ProviderStatus } from '@/types';

export type Language = 'en' | 'hi';
export type Theme = 'light' | 'dark';

interface AppContextType {
  currentUser: User | null;
  userRole: UserRole | null;
  setUserRole: (role: UserRole | null) => void;
  setCurrentUser: (user: User | null) => void;
  providers: ServiceProvider[];
  requests: ServiceRequest[];
  currentLocation: Location | null;
  setCurrentLocation: (location: Location | null) => void;
  selectedService: ServiceType | null;
  setSelectedService: (service: ServiceType | null) => void;
  addRequest: (request: ServiceRequest) => void;
  updateRequest: (id: string, updates: Partial<ServiceRequest>) => void;
  updateProviderStatus: (id: string, status: ProviderStatus) => void;
  // Theme & Language
  theme: Theme;
  setTheme: (theme: Theme) => void;
  language: Language;
  setLanguage: (language: Language) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Mock providers data
const mockProviders: ServiceProvider[] = [
  {
    id: '1',
    name: 'Ramesh Kumar',
    phone: '+91 98765 43210',
    service: 'Car Repair',
    serviceTypes: ['car-repair', 'bike-repair'],
    area: 'Connaught Place',
    status: 'free',
    rating: 4.8,
    totalJobs: 156,
    earnings: 45000,
    location: { lat: 28.6315, lng: 77.2167 },
    distance: 1.2,
    isApproved: true,
  },
  {
    id: '2',
    name: 'Suresh Auto Care',
    phone: '+91 87654 32109',
    service: 'Car Wash',
    serviceTypes: ['car-wash'],
    area: 'Karol Bagh',
    status: 'free',
    rating: 4.5,
    totalJobs: 89,
    earnings: 28000,
    location: { lat: 28.6519, lng: 77.1909 },
    distance: 2.5,
    isApproved: true,
  },
  {
    id: '3',
    name: 'Quick Fix Garage',
    phone: '+91 76543 21098',
    service: 'Mechanic',
    serviceTypes: ['car-repair', 'bike-repair'],
    area: 'Lajpat Nagar',
    status: 'busy',
    rating: 4.2,
    totalJobs: 234,
    earnings: 67000,
    location: { lat: 28.5677, lng: 77.2433 },
    distance: 3.8,
    isApproved: true,
  },
  {
    id: '4',
    name: 'Shine & Sparkle',
    phone: '+91 65432 10987',
    service: 'Car Wash',
    serviceTypes: ['car-wash'],
    area: 'Saket',
    status: 'free',
    rating: 4.9,
    totalJobs: 312,
    earnings: 89000,
    location: { lat: 28.5244, lng: 77.2090 },
    distance: 5.1,
    isApproved: true,
  },
];

export function AppProvider({ children }: { children: ReactNode }) {
  const [userRole, setUserRole] = useState<UserRole | null>(() => {
    // Initialize from localStorage
    const savedRole = localStorage.getItem('motorgadi_role');
    return (savedRole as UserRole) || null;
  });

  // Save to localStorage whenever role changes
  useEffect(() => {
    if (userRole) {
      localStorage.setItem('motorgadi_role', userRole);
    } else {
      localStorage.removeItem('motorgadi_role');
    }
  }, [userRole]);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [providers, setProviders] = useState<ServiceProvider[]>(mockProviders);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [currentLocation, setCurrentLocation] = useState<Location | null>({
    lat: 28.6139,
    lng: 77.2090,
    address: 'New Delhi, India',
  });
  const [selectedService, setSelectedService] = useState<ServiceType | null>(null);

  // Theme state with localStorage persistence
  const [theme, setThemeState] = useState<Theme>(() => {
    const savedTheme = localStorage.getItem('motorgadi_theme');
    return (savedTheme as Theme) || 'light';
  });

  // Language state with localStorage persistence
  const [language, setLanguageState] = useState<Language>(() => {
    const savedLang = localStorage.getItem('motorgadi_language');
    return (savedLang as Language) || 'en';
  });

  // Apply theme to document
  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
    localStorage.setItem('motorgadi_theme', newTheme);
    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  // Set language
  const setLanguage = (newLang: Language) => {
    setLanguageState(newLang);
    localStorage.setItem('motorgadi_language', newLang);
  };

  // Apply theme on initial load
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  useEffect(() => {
    if (!navigator.geolocation) {
      console.error('Geolocation is not supported by your browser');
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setCurrentLocation({
          lat: latitude,
          lng: longitude,
          address: 'Current Location',
        });
      },
      (error) => {
        console.warn('Geolocation error or denied:', error.message);
        // Fallback or just stay at default location
      },

      {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 0,
      }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);


  const addRequest = (request: ServiceRequest) => {
    setRequests((prev) => [...prev, request]);
  };

  const updateRequest = (id: string, updates: Partial<ServiceRequest>) => {
    setRequests((prev) =>
      prev.map((req) => (req.id === id ? { ...req, ...updates } : req))
    );
  };

  const updateProviderStatus = (id: string, status: ProviderStatus) => {
    setProviders((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status } : p))
    );
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        userRole,
        setUserRole,
        setCurrentUser,
        providers,
        requests,
        currentLocation,
        setCurrentLocation,
        selectedService,
        setSelectedService,
        addRequest,
        updateRequest,
        updateProviderStatus,
        theme,
        setTheme,
        language,
        setLanguage,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
