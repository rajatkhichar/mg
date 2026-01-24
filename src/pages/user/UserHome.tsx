import { useState, useEffect } from 'react';
import { MapView } from '@/components/MapView';
import { Button } from '@/components/ui/button';
import { MapPin, Search, Star, Car, Bike, Droplets, Wrench, Menu, X, Phone, MessageCircle, Navigation, Loader2, Check, Bus, Truck, Zap, Fuel, Key, Thermometer, Disc, ShieldAlert, Snowflake, Settings, Square, ShieldCheck, Package } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Sidebar } from '@/components/Sidebar';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { ServiceProvider, RequestStatus, VehicleType, ServiceType } from '@/types';
import { BottomSheet } from '@/components/BottomSheet';
import { useToast } from '@/hooks/use-toast';
import { MapContainer, TileLayer } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { RecenterMap, LocationMarker, fetchAddress } from '@/components/MapUtils';
import { ChatWindow } from '@/components/ChatWindow';
import { useChatNotifications } from '@/hooks/useChatNotifications';

type ViewState = 'select-vehicle' | 'select-service' | 'view-providers' | 'request-sent' | 'provider-coming' | 'rate-service';

export default function UserHome() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [viewState, setViewState] = useState<ViewState>(() => {
    // Start with select-vehicle if no vehicle is selected
    return 'select-vehicle';
  });
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleType | null>(null);
  const [selectedService, setSelectedService] = useState<ServiceType | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number, address?: string } | undefined>(() => {
    // Initial state from localStorage for instant loading
    const saved = localStorage.getItem('last_user_location');
    return saved ? JSON.parse(saved) : undefined;
  });
  const [providers, setProviders] = useState<ServiceProvider[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<ServiceProvider | null>(null);
  const [currentRequestId, setCurrentRequestId] = useState<string | null>(null);
  const [showProviderDetails, setShowProviderDetails] = useState(false);
  const [rating, setRating] = useState(0);

  // Location Picker State
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [tempLocation, setTempLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [showChat, setShowChat] = useState(false);

  // Notification Hook
  const { hasUnread } = useChatNotifications(currentRequestId, user?.uid, showChat);

  // Restore Active Request on Load
  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, "requests"),
      where("userId", "==", user.uid),
      where("status", "in", ["pending", "accepted", "in-progress"])
    );
    const unsub = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const doc = snapshot.docs[0];
        const data = doc.data();
        setCurrentRequestId(doc.id);

        // Restore view state based on status
        if (data.status === 'accepted') setViewState('provider-coming');
        else if (data.status === 'pending') setViewState('request-sent');

        // We also need to restore selectedProvider if possible, 
        // but for now let's minimalize breakage. 
        // ideally we store provider details in request doc.
        if (data.providerName && !selectedProvider) {
          // Reconstruct minimal provider for display
          setSelectedProvider({
            id: data.providerId,
            name: data.providerName,
            phone: "", // might be missing if we don't fetch full provider
            location: data.providerLocation || { lat: 0, lng: 0, address: "" },
            // other fields mock or fetch
            service: data.serviceType,
            serviceTypes: [],
            area: "",
            status: "busy",
            rating: 5,
            totalJobs: 0,
            earnings: 0,
            isApproved: true
          } as any);
        }
      }
    });
    return () => unsub();
  }, [user]);

  // Get User Location & Geocode it
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const coords = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };

          // Update basic coords first
          setUserLocation(prev => {
            const newItem = { ...coords, address: prev?.address };
            localStorage.setItem('last_user_location', JSON.stringify(newItem));
            return newItem;
          });

          // Reverse Geocode in background - using a silent error handling for 403/CORS issues
          try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.lat}&lon=${coords.lng}&zoom=18&addressdetails=1`, {
              headers: {
                // Browsers usually don't allow setting User-Agent, but some environments might
                // Adding an email as per Nominatim policy if possible (though omitted here for privacy)
              }
            });

            if (res.ok) {
              const data = await res.json();
              const address = data.display_name || "Detected Location";
              setUserLocation(prev => {
                const newItem = { ...prev!, address };
                localStorage.setItem('last_user_location', JSON.stringify(newItem));
                return newItem;
              });
            } else {
              // Silent fallback on 403/rate limits
              console.log("Reverse geocoding limited by provider policy.");
            }
          } catch (err) {
            // Error is handled silently to avoid console clutter for unavoidable CORS/403 on localhost
          }
        },
        (error) => {
          console.error("Error getting location: ", error);
          if (!userLocation) {
            setUserLocation({ lat: 28.6139, lng: 77.2090, address: "Delhi, India" });
          }
        },
        {
          enableHighAccuracy: false, // Set to false for faster (though slightly less precise) results initially
          timeout: 5000,
          maximumAge: 60000
        }
      );
    }
  }, []);

  // Fetch Providers Realtime from Firebase
  useEffect(() => {
    const q = query(
      collection(db, "users"),
      where("role", "==", "provider"),
      where("isProfileComplete", "==", true)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedProviders: ServiceProvider[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        if (data.providerDetails && data.providerDetails.location) {
          fetchedProviders.push({
            id: doc.id,
            name: data.name || data.providerDetails.shopName || "Unknown Provider",
            phone: data.providerDetails.phone || "",
            service: data.providerDetails.services?.[0] || "Mechanic",
            rating: 5.0,
            totalJobs: data.providerDetails.totalJobs || 0,
            earnings: data.providerDetails.earnings || 0,
            isApproved: data.isApproved || true, // Default to true for now
            price: 0,
            eta: "10 mins",
            location: {
              lat: data.providerDetails.location.lat,
              lng: data.providerDetails.location.lng,
              address: data.providerDetails.location.address
            },
            status: data.providerDetails.availability ? 'free' : 'busy',
            area: data.providerDetails.location.address?.split(',')[0] || "Nearby",
            serviceTypes: data.providerDetails.services || [],
            vehicleTypes: data.providerDetails.vehicleTypes || []
          });
        }
      });
      setProviders(fetchedProviders);
    });

    return () => unsubscribe();
  }, []);

  const filteredProviders = providers.filter((p) => {
    const matchesService = selectedService ? p.serviceTypes?.includes(selectedService) : true;
    const matchesVehicle = selectedVehicle ? p.vehicleTypes?.includes(selectedVehicle) : true;
    return matchesService && matchesVehicle;
  });

  const freeProviders = filteredProviders.filter((p) => p.status === 'free');

  const handleVehicleSelect = (vehicle: VehicleType) => {
    setSelectedVehicle(vehicle);
    setViewState('select-service');
  };

  const handleServiceSelect = (service: ServiceType) => {
    setSelectedService(service);
    setViewState('view-providers');
  };

  const handleProviderClick = (provider: ServiceProvider) => {
    setSelectedProvider(provider);
    setShowProviderDetails(true);
  };

  const handleRequestService = async (provider: ServiceProvider) => {
    if (!user || !userLocation) return;

    setSelectedProvider(provider);
    setShowProviderDetails(false);
    setViewState('request-sent');

    try {
      const docRef = await addDoc(collection(db, "requests"), {
        userId: user.uid,
        userName: user.name || 'Customer',
        userPhone: user.phone || '',
        providerId: provider.id,
        providerName: provider.name,
        serviceType: selectedService,
        vehicleType: selectedVehicle,
        userLocation: {
          lat: userLocation.lat,
          lng: userLocation.lng,
          address: userLocation.address || "Unknown Location"
        },
        status: 'pending' as RequestStatus,
        createdAt: serverTimestamp(),
      });

      setCurrentRequestId(docRef.id);

      // Listen for status changes on this request
      const unsub = onSnapshot(doc(db, "requests", docRef.id), (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.status === 'accepted') {
            setViewState('provider-coming');
            toast({
              title: "Request Accepted! ✅",
              description: `${provider.name} is on the way!`,
            });
            // Stop listening after acceptance if handled by state
          } else if (data.status === 'completed') {
            setViewState('rate-service');
          } else if (data.status === 'rejected') {
            setViewState('view-providers');
            toast({
              variant: "destructive",
              title: "Request Rejected",
              description: "Mafi chahte hain, provider abhi available nahi hai.",
            });
          }
        }
      });

    } catch (error) {
      console.error("Error sending request:", error);
      toast({
        variant: "destructive",
        title: "Error!",
        description: "Galti ho gayi, phir se try karein.",
      });
      setViewState('view-providers');
    }
  };

  const handleCancelRequest = async () => {
    if (currentRequestId) {
      try {
        await updateDoc(doc(db, "requests", currentRequestId), {
          status: 'cancelled',
          cancelledAt: serverTimestamp()
        });
        toast({
          title: "Request Cancelled",
          description: "Aapki request cancel kar di gayi hai.",
        });
      } catch (error) {
        console.error("Error cancelling request:", error);
      }
    }
    setViewState('select-service');
    setCurrentRequestId(null);
    setSelectedProvider(null);
  };

  const handleCall = () => {
    if (selectedProvider?.phone) {
      window.open(`tel:${selectedProvider.phone}`, '_self');
    }
  };

  const handleChat = () => {
    setShowChat(true);
  };

  const handleCompleteService = async () => {
    if (currentRequestId) {
      await updateDoc(doc(db, "requests", currentRequestId), {
        status: 'completed',
        completedAt: serverTimestamp()
      });
    }
    setViewState('rate-service');
  };

  const handleSubmitRating = () => {
    toast({
      title: "Dhanyavaad! 🙏",
      description: "Thank you for your feedback!",
    });
    setViewState('select-vehicle');
    setSelectedVehicle(null);
    setSelectedService(null);
    setSelectedProvider(null);
    setRating(0);
  };

  const handleConfirmLocation = async () => {
    if (!tempLocation) return;
    setIsLocating(true);
    const address = await fetchAddress(tempLocation.lat, tempLocation.lng);

    const newLocation = { lat: tempLocation.lat, lng: tempLocation.lng, address };

    // 1. Update Local State
    setUserLocation(newLocation);
    localStorage.setItem('last_user_location', JSON.stringify(newLocation));

    // 2. Update Firestore if logged in
    if (user?.uid) {
      try {
        await updateDoc(doc(db, "users", user.uid), {
          location: newLocation
        });
      } catch (e) {
        console.error("Failed to sync location to cloud", e);
      }
    }

    setShowLocationPicker(false);
    setIsLocating(false);
    toast({
      title: "Location Updated",
      description: `Pinned at: ${address.split(',')[0]}`
    });
  };

  if (showLocationPicker && tempLocation) {
    return (
      <div className="fixed inset-0 z-50 bg-background flex flex-col animate-in fade-in duration-200">
        <div className="p-4 border-b bg-background flex items-center justify-between shadow-sm z-10">
          <div>
            <h2 className="text-lg font-bold">Set Your Location</h2>
            <p className="text-sm text-muted-foreground">Drag the pin to your exact spot</p>
          </div>
          <Button onClick={() => setShowLocationPicker(false)} variant="ghost" size="sm">Cancel</Button>
        </div>

        <div className="flex-1 relative">
          <MapContainer
            center={[tempLocation.lat, tempLocation.lng]}
            zoom={16}
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              attribution='&copy; OpenStreetMap'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <RecenterMap lat={tempLocation.lat} lng={tempLocation.lng} />
            <LocationMarker
              position={tempLocation}
              setPosition={setTempLocation}
              onDragEnd={(pos: any) => setTempLocation(pos)}
            />
          </MapContainer>

          <div className="absolute bottom-8 left-0 right-0 px-6 z-[1000] flex justify-center">
            <Button
              size="lg"
              className="shadow-xl w-full max-w-md gradient-bg h-12 text-lg"
              onClick={handleConfirmLocation}
              disabled={isLocating}
            >
              {isLocating ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Check className="w-5 h-5 mr-2" />}
              Confirm This Location
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-background overflow-hidden">
      {/* Header */}
      <header className="bg-background border-b border-border px-4 py-3 sticky top-0 z-10 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-4 w-full">
          <Sidebar />
          <div className="flex-1 text-center">
            <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-orange-400 bg-clip-text text-transparent">
              MotorGadi
            </h1>
          </div>
          <div className="w-10"></div>
        </div>
      </header>

      {/* Location Bar */}
      <div className="bg-background px-4 py-2 flex items-center justify-between border-b border-border text-sm">
        <div className="flex items-center gap-2 overflow-hidden">
          <div className="bg-orange-100 p-1.5 rounded-full text-primary">
            <MapPin className="w-4 h-4" />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">Current Location</span>
            <span className="font-medium truncate max-w-[200px]">
              {userLocation ? "Use Map Pin" : "Detecting..."}
            </span>
          </div>
        </div>
        <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => {
          if (userLocation) {
            setTempLocation({ lat: userLocation.lat, lng: userLocation.lng });
            setShowLocationPicker(true);
          }
        }}>
          Change
        </Button>
      </div>

      {/* Map Area */}
      <div className="flex-1 relative overflow-hidden">
        <MapView
          providers={filteredProviders}
          userLocation={userLocation}
          onProviderClick={handleProviderClick}
        />

        {/* Floating UI based on ViewState */}
        <div className="absolute bottom-0 left-0 right-0 z-20 pointer-events-none">
          <div className="p-4 md:p-6 w-full max-w-lg mx-auto pointer-events-auto">

            {/* 1. Select Vehicle State */}
            {viewState === 'select-vehicle' && (
              <div className="absolute bottom-0 left-0 right-0 bg-background border-t border-border p-6 rounded-t-3xl shadow-elevated animate-in slide-in-from-bottom duration-300">
                <h2 className="font-bold text-lg mb-4">Kisme service chahiye? 🚜</h2>
                <div className="grid grid-cols-3 gap-4">
                  <ServiceCard emoji="🏍️" label="Bike" onClick={() => handleVehicleSelect('bike')} active={selectedVehicle === 'bike'} />
                  <ServiceCard emoji="⚡" label="EV" onClick={() => handleVehicleSelect('ev')} active={selectedVehicle === 'ev'} />
                  <ServiceCard emoji="🚗" label="Car" onClick={() => handleVehicleSelect('car')} active={selectedVehicle === 'car'} />
                  <ServiceCard emoji="🚜" label="Tractor" onClick={() => handleVehicleSelect('tractor')} active={selectedVehicle === 'tractor'} />
                  <ServiceCard emoji="🚛" label="Truck" onClick={() => handleVehicleSelect('truck')} active={selectedVehicle === 'truck'} />
                  <ServiceCard emoji="🚌" label="Bus" onClick={() => handleVehicleSelect('bus')} active={selectedVehicle === 'bus'} />
                </div>
              </div>
            )}

            {/* 2. Select Service State */}
            {viewState === 'select-service' && (
              <div className="absolute bottom-0 left-0 right-0 bg-background border-t border-border p-6 rounded-t-3xl shadow-elevated animate-in slide-in-from-bottom duration-300">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-bold text-lg">Kya service chahiye? 🛠️</h2>
                  <Button variant="ghost" size="sm" onClick={() => setViewState('select-vehicle')} className="text-primary h-8 px-2 font-bold">← Back</Button>
                </div>
                <div className="grid grid-cols-5 gap-4">
                  <ServiceCard emoji="🔧" label={selectedVehicle === 'ev' ? "EV Expert" : "Mechanic"} onClick={() => handleServiceSelect('mechanic')} active={selectedService === 'mechanic'} />
                  <ServiceCard emoji="🛞" label="Puncture" onClick={() => handleServiceSelect('puncture')} active={selectedService === 'puncture'} />
                  <ServiceCard emoji="🧽" label="Wash" onClick={() => handleServiceSelect('wash')} active={selectedService === 'wash'} />
                  <ServiceCard emoji="🛻" label="Towing" onClick={() => handleServiceSelect('towing')} active={selectedService === 'towing'} />
                  <ServiceCard emoji={selectedVehicle === 'ev' ? "⚡" : "🔋"} label={selectedVehicle === 'ev' ? "Charging" : "Battery"} onClick={() => handleServiceSelect('battery')} active={selectedService === 'battery'} />

                  {selectedVehicle !== 'ev' && <ServiceCard emoji="⛽" label="Fuel" onClick={() => handleServiceSelect('fuel')} active={selectedService === 'fuel'} />}
                  {selectedVehicle !== 'tractor' && <ServiceCard emoji="🔑" label="Lockout" onClick={() => handleServiceSelect('key-lockout')} active={selectedService === 'key-lockout'} />}
                  {selectedVehicle !== 'ev' && <ServiceCard emoji="🌡️" label="Engine" onClick={() => handleServiceSelect('overheating')} active={selectedService === 'overheating'} />}
                  <ServiceCard emoji="🛑" label="Brakes" onClick={() => handleServiceSelect('brake-repair')} active={selectedService === 'brake-repair'} />
                  <ServiceCard emoji="🚑" label="Accident" onClick={() => handleServiceSelect('accident')} active={selectedService === 'accident'} />

                  {selectedVehicle !== 'tractor' && <ServiceCard emoji="❄️" label="AC Repair" onClick={() => handleServiceSelect('ac-repair')} active={selectedService === 'ac-repair'} />}
                  <ServiceCard emoji="⚙️" label="General" onClick={() => handleServiceSelect('general-service')} active={selectedService === 'general-service'} />
                  {selectedVehicle !== 'tractor' && <ServiceCard emoji="🪟" label="Glass" onClick={() => handleServiceSelect('glass-repair')} active={selectedService === 'glass-repair'} />}
                  <ServiceCard emoji="📄" label="Insurance" onClick={() => handleServiceSelect('insurance-claim')} active={selectedService === 'insurance-claim'} />
                  <ServiceCard emoji="📦" label="Parts" onClick={() => handleServiceSelect('spare-parts')} active={selectedService === 'spare-parts'} />
                </div>
              </div>
            )}

            {/* Close Button Component (Common for other states) */}
            {['view-providers', 'request-sent', 'provider-coming', 'rate-service'].includes(viewState) && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute -top-8 right-6 h-10 w-10 rounded-xl bg-primary shadow-elevated border-none text-white z-50 hover:bg-orange-600 transition-all animate-in fade-in zoom-in duration-200"
                onClick={() => setViewState('select-service')}
              >
                <X className="w-5 h-5" />
              </Button>
            )}

            {/* 2. View Providers State */}
            {viewState === 'view-providers' && (
              <div className="bg-card rounded-3xl shadow-elevated p-6 max-h-[60vh] flex flex-col animate-in slide-in-from-bottom duration-300">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold">Nearby Providers ({freeProviders.length})</h2>
                  <Button variant="ghost" size="sm" onClick={() => { setViewState('select-service'); setSelectedService(null); }}>Change</Button>
                </div>
                <div className="space-y-3 overflow-y-auto pr-1">
                  {freeProviders.length > 0 ? (
                    freeProviders.map((provider) => (
                      <div key={provider.id} className="p-4 border rounded-xl hover:bg-secondary/50 cursor-pointer flex items-center justify-between" onClick={() => handleProviderClick(provider)}>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">{provider.name.charAt(0)}</div>
                          <div>
                            <p className="font-medium">{provider.name}</p>
                            <p className="text-[10px] text-muted-foreground uppercase">{provider.service} • {provider.area}</p>
                          </div>
                        </div>
                        <Button size="sm" className="h-8 text-xs" onClick={(e) => { e.stopPropagation(); handleRequestService(provider); }}>Request</Button>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-muted-foreground text-sm">Koi aur provider nahi mila.</div>
                  )}
                </div>
              </div>
            )}

            {/* 3. Request Sent State */}
            {viewState === 'request-sent' && selectedProvider && (
              <div className="bg-card rounded-3xl shadow-elevated p-8 text-center animate-in slide-in-from-bottom duration-300">
                {/* External Close Button - Above the card */}
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute -top-12 right-6 h-10 w-10 rounded-xl bg-primary shadow-elevated border-none text-white z-50 hover:bg-orange-600 transition-all animate-in fade-in zoom-in duration-200"
                  onClick={handleCancelRequest}
                >
                  <X className="w-5 h-5" />
                </Button>

                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
                  <Loader2 className="w-8 h-8 text-primary animate-spin" />
                </div>
                <h2 className="text-xl font-bold mb-2">Request Sent!</h2>
                <p className="text-muted-foreground mb-6">Waiting for {selectedProvider.name} to accept...</p>
                <Button
                  variant="outline"
                  className="w-full h-12 text-destructive border-destructive/20 hover:bg-destructive/10"
                  onClick={handleCancelRequest}
                >
                  Cancel Request
                </Button>
              </div>
            )}

            {/* 4. Provider Coming State */}
            {viewState === 'provider-coming' && selectedProvider && (
              <div className="bg-card rounded-3xl shadow-elevated p-6 animate-in slide-in-from-bottom duration-300">
                <div className="flex items-center gap-4 mb-6 pt-2">
                  <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center text-white text-2xl font-bold shadow-lg">{selectedProvider.name.charAt(0)}</div>
                  <div className="flex-1">
                    <span className="text-success text-[10px] font-bold uppercase flex items-center gap-1 tracking-wider"><Check className="w-3 h-3" /> Request Accepted</span>
                    <h3 className="text-xl font-bold">{selectedProvider.name}</h3>
                    <p className="text-sm text-muted-foreground">Arriving in ~10 mins</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <Button variant="success" className="w-full h-12 shadow-sm font-bold" onClick={handleCompleteService}>Service Complete ✓</Button>

                  <Button
                    variant="gradient"
                    className="w-full h-12 shadow-sm"
                    onClick={() => {
                      if (selectedProvider?.location) {
                        const { lat, lng } = selectedProvider.location;
                        window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`, '_blank');
                      }
                    }}
                  >
                    <Navigation className="w-4 h-4 mr-2" />
                    Navigate to Provider
                  </Button>

                  <div className="grid grid-cols-2 gap-3">
                    <Button variant="outline" className="h-12 border-2" onClick={handleCall}><Phone className="w-4 h-4 mr-2" /> Call</Button>
                    <Button variant="outline" className="h-12 border-2 relative" onClick={handleChat}>
                      <MessageCircle className="w-4 h-4 mr-2" />
                      Chat
                      {hasUnread && (
                        <span className="absolute top-0 right-0 -mt-1 -mr-1 w-3 h-3 bg-red-500 rounded-full border-2 border-white"></span>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* 5. Rate Service State */}
            {viewState === 'rate-service' && selectedProvider && (
              <div className="bg-card rounded-3xl shadow-elevated p-6 text-center animate-in slide-in-from-bottom duration-300">
                <h2 className="text-2xl font-bold mb-1">Service Complete!</h2>
                <p className="text-muted-foreground mb-6">Rate your experience</p>
                <div className="flex justify-center gap-3 mb-8">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-12 h-12 cursor-pointer transition-all ${star <= rating ? 'fill-warning text-warning scale-110' : 'text-muted-foreground hover:scale-105'}`}
                      onClick={() => setRating(star)}
                    />
                  ))}
                </div>
                <Button className="w-full h-14 text-lg font-bold gradient-bg rounded-2xl shadow-lg" onClick={handleSubmitRating} disabled={rating === 0}>Submit Review</Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Provider Details Sheet */}
      <BottomSheet isOpen={showProviderDetails} onClose={() => setShowProviderDetails(false)} title="Provider Info">
        {selectedProvider && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center text-primary text-3xl font-bold">{selectedProvider.name.charAt(0)}</div>
              <div>
                <h3 className="text-xl font-bold">{selectedProvider.name}</h3>
                <p className="text-muted-foreground">{selectedProvider.area}</p>
                <div className="flex items-center gap-1 mt-1 text-warning">
                  <Star className="w-4 h-4 fill-current" />
                  <span className="font-medium text-foreground">{selectedProvider.rating}</span>
                </div>
              </div>
            </div>
            <Button className="w-full h-12 gradient-bg rounded-xl shadow-lg font-bold" onClick={() => handleRequestService(selectedProvider)}>Request Service</Button>
          </div>
        )}
      </BottomSheet>

      {/* Chat Window Render */}
      {showChat && selectedProvider && currentRequestId && (
        <ChatWindow
          requestId={currentRequestId}
          currentUser={{ uid: user!.uid, name: user!.name || 'User' }}
          recipientName={selectedProvider.name}
          onClose={() => setShowChat(false)}
        />
      )}
    </div>
  );
}

function ServiceCard({ emoji, label, active, onClick }: { emoji: string, label: string, active?: boolean, onClick: () => void }) {
  return (
    <div
      className={`flex flex-col items-center gap-2 p-3 rounded-xl border transition-all cursor-pointer ${active ? 'bg-primary/10 border-primary shadow-sm scale-105' : 'bg-card border-border hover:bg-secondary'
        }`}
      onClick={onClick}
    >
      <span className="text-2xl h-8 flex items-center justify-center">{emoji}</span>
      <span className="text-[10px] font-bold uppercase tracking-tighter text-center">{label}</span>
    </div>
  );
}
