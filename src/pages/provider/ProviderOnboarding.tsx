import { useState, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Wrench, Phone, Car, Truck, Bike, Briefcase, MapPin, Loader2, Move, Check, Zap, Square, ShieldCheck, Package, Bus } from 'lucide-react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { RecenterMap, LocationMarker, fetchAddress } from '@/components/MapUtils';

// Fix for default marker icon in Leaflet with React
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});




export default function ProviderOnboarding() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(false);
    const [isLocating, setIsLocating] = useState(false);
    const [showMap, setShowMap] = useState(false);
    const [tempLocation, setTempLocation] = useState<{ lat: number; lng: number } | null>(null);
    const [showPermissionHelp, setShowPermissionHelp] = useState(false);
    const [showManualSearch, setShowManualSearch] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<Array<{ lat: number; lng: number; display_name: string }>>([]);
    const [isSearching, setIsSearching] = useState(false);

    const [formData, setFormData] = useState({
        phone: '',
        shopName: '',
        experience: '',
        services: [] as string[],
        vehicleTypes: [] as string[],
        location: null as { lat: number; lng: number; address: string } | null,
    });

    const handleServiceToggle = (serviceId: string) => {
        setFormData(prev => ({
            ...prev,
            services: prev.services.includes(serviceId)
                ? prev.services.filter(s => s !== serviceId)
                : [...prev.services, serviceId]
        }));
    };

    const handleVehicleToggle = (vehicleId: string) => {
        setFormData(prev => ({
            ...prev,
            vehicleTypes: prev.vehicleTypes.includes(vehicleId)
                ? prev.vehicleTypes.filter(v => v !== vehicleId)
                : [...prev.vehicleTypes, vehicleId]
        }));
    };

    const handleSelectAllServices = () => {
        setFormData(prev => {
            const allSelected = SERVICE_TYPES.every(s => prev.services.includes(s.id));
            return {
                ...prev,
                services: allSelected ? [] : SERVICE_TYPES.map(s => s.id)
            };
        });
    };

    // fetchAddress removed in favor of shared utility

    const handleDetectLocation = () => {
        setIsLocating(true);
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(
                async (position) => {
                    const { latitude, longitude } = position.coords;
                    setTempLocation({ lat: latitude, lng: longitude });
                    setShowMap(true); // Open Map for confirmation
                    setIsLocating(false);
                },
                (error) => {
                    console.error("Location Error:", error);
                    let msg = "Could not fetch location.";
                    if (error.code === 1) {
                        setShowPermissionHelp(true);
                        // Don't toast here, show the modal instead
                        setIsLocating(false);
                        return;
                    }
                    else if (error.code === 2) msg = "Location unavailable. Check GPS.";
                    else if (error.code === 3) msg = "Location request timed out.";

                    toast({
                        title: "Location Failed",
                        description: msg,
                        variant: "destructive"
                    });
                    setIsLocating(false);
                },
                { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
            );
        } else {
            setIsLocating(false);
            toast({
                title: "Not Supported",
                description: "Geolocation is not supported by this browser.",
                variant: "destructive"
            });
        }
    };

    // Manual address search using OpenStreetMap Nominatim
    const handleAddressSearch = async () => {
        if (!searchQuery.trim()) return;

        setIsSearching(true);
        try {
            const response = await fetch(
                `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&countrycodes=in&limit=5`
            );
            const data = await response.json();

            if (data && data.length > 0) {
                setSearchResults(data.map((item: any) => ({
                    lat: parseFloat(item.lat),
                    lng: parseFloat(item.lon),
                    display_name: item.display_name
                })));
            } else {
                toast({
                    title: "No Results",
                    description: "Koi location nahi mila. Thoda alag address try karein.",
                    variant: "destructive"
                });
            }
        } catch (error) {
            console.error('Address search error:', error);
            toast({
                title: "Search Failed",
                description: "Address search mein error aaya. Dobara try karein.",
                variant: "destructive"
            });
        } finally {
            setIsSearching(false);
        }
    };

    const handleSelectSearchResult = (result: { lat: number; lng: number; display_name: string }) => {
        setTempLocation({ lat: result.lat, lng: result.lng });
        setSearchResults([]);
        setSearchQuery('');
        setShowManualSearch(false);
        setShowMap(true);
    };

    const handleConfirmLocation = async () => {
        if (!tempLocation) return;
        setIsLocating(true);
        const address = await fetchAddress(tempLocation.lat, tempLocation.lng);

        console.log('=== PROVIDER ONBOARDING: SHOP LOCATION CONFIRMED ===');
        console.log('Shop Location Lat:', tempLocation.lat);
        console.log('Shop Location Lng:', tempLocation.lng);
        console.log('Shop Address:', address);

        setFormData(prev => ({
            ...prev,
            location: {
                lat: tempLocation.lat,
                lng: tempLocation.lng,
                address: address
            }
        }));

        setShowMap(false);
        setIsLocating(false);
        toast({
            title: "Location Set ✅",
            description: `Location pinned at: ${address.split(',')[0]}`,
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Validation Logic
        if (formData.phone.length !== 10 || isNaN(Number(formData.phone))) {
            toast({
                title: "Invalid Phone Number",
                description: "Phone number must be exactly 10 digits.",
                variant: "destructive"
            });
            return;
        }

        if (!formData.phone || !formData.experience || formData.services.length === 0 || formData.vehicleTypes.length === 0 || !formData.location) {
            toast({
                title: "Incomplete Details",
                description: "Please fill all required fields, select at least one service, and detect your location.",
                variant: "destructive"
            });
            return;
        }

        // ... (rest of submit logic remains same)
        setIsLoading(true);

        try {
            if (!user?.uid) throw new Error("No user found");

            const providerData = {
                isProfileComplete: true,
                providerDetails: {
                    ...formData,
                    availability: true // Default to available
                }
            };

            console.log('=== PROVIDER ONBOARDING: SAVING TO FIRESTORE ===');
            console.log('Provider UID:', user.uid);
            console.log('Provider Data being saved:', JSON.stringify(providerData, null, 2));
            console.log('Location in formData:', JSON.stringify(formData.location, null, 2));

            await updateDoc(doc(db, "users", user.uid), providerData);

            toast({
                title: "Profile Completed! 🎉",
                description: "You are now ready to accept jobs."
            });

            // Force reload or redirect to dashboard (AuthContext might take a moment to sync, forcing navigation is safe)
            window.location.href = '/provider/dashboard';

        } catch (error) {
            console.error("Onboarding Error:", error);
            toast({
                title: "Error",
                description: "Failed to save details. Please try again.",
                variant: "destructive"
            });
        } finally {
            setIsLoading(false);
        }
    };

    if (showMap && tempLocation) {
        return (
            <div className="fixed inset-0 z-50 bg-background/95 flex flex-col">
                <div className="p-4 border-b bg-background flex items-center justify-between">
                    <div>
                        <h2 className="text-lg font-bold">Confirm Your Shop Location</h2>
                        <p className="text-sm text-muted-foreground">Drag the marker to your exact shop location</p>
                    </div>
                    <Button onClick={() => setShowMap(false)} variant="ghost" size="sm">Cancel</Button>
                </div>

                <div className="flex-1 relative">
                    <MapContainer
                        center={[tempLocation.lat, tempLocation.lng]}
                        zoom={15}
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
                            className="shadow-xl w-full max-w-md gradient-bg"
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
        <div className="min-h-screen bg-background p-6">
            <div className="max-w-xl mx-auto space-y-8">
                <div className="text-center">
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-orange-400 bg-clip-text text-transparent mb-2">
                        Complete Your Profile
                    </h1>
                    <p className="text-muted-foreground">
                        Tell us more about your services to start getting jobs.
                    </p>
                </div>

                <div className="card-elevated p-6">
                    <form onSubmit={handleSubmit} className="space-y-6">

                        {/* Phone Number */}
                        <div className="space-y-2">
                            <Label htmlFor="phone">Phone Number (Required)</Label>
                            <div className="relative">
                                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <Input
                                    id="phone"
                                    type="tel"
                                    maxLength={10}
                                    placeholder="9876543210"
                                    className="pl-9"
                                    value={formData.phone}
                                    onChange={(e) => {
                                        // Only allow numbers and max 10 chars
                                        const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                                        setFormData({ ...formData, phone: val });
                                    }}
                                />
                            </div>

                        </div>

                        {/* Location Detection */}
                        <div className="space-y-2">
                            <Label>Shop/Base Location (Required)</Label>
                            <div className="p-4 border rounded-xl bg-secondary/20">
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-2 text-muted-foreground">
                                        <MapPin className="w-5 h-5" />
                                        <span className="text-sm">
                                            {formData.location
                                                ? formData.location.address
                                                : "Location not set"}
                                        </span>
                                    </div>
                                    {formData.location && <span className="text-xs text-green-600 font-bold">✓ Set</span>}
                                </div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="w-full gap-2 border-primary text-primary hover:bg-primary/10"
                                    onClick={handleDetectLocation}
                                    disabled={isLocating}
                                >
                                    {isLocating ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
                                    {formData.location ? "Adjust Location" : "Detect & Pin Location"}
                                </Button>
                            </div>
                        </div>

                        {/* Shop Name */}
                        <div className="space-y-2">
                            <Label htmlFor="shop">Shop/Garage Name</Label>
                            <div className="relative">
                                <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <Input
                                    id="shop"
                                    placeholder="e.g. Raju Auto Works"
                                    className="pl-9"
                                    value={formData.shopName}
                                    onChange={(e) => setFormData({ ...formData, shopName: e.target.value })}
                                />
                            </div>
                        </div>

                        {/* Experience */}
                        <div className="space-y-2">
                            <Label htmlFor="exp">Experience (Years)</Label>
                            <div className="relative">
                                <Wrench className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <Input
                                    id="exp"
                                    type="number"
                                    placeholder="e.g. 5"
                                    className="pl-9"
                                    value={formData.experience}
                                    onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                                />
                            </div>
                        </div>

                        {/* Services Offered */}
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <Label>Services You Provided</Label>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 text-xs text-primary"
                                    onClick={handleSelectAllServices}
                                >
                                    {SERVICE_TYPES.every(s => formData.services.includes(s.id)) ? 'Deselect All' : 'Select All'}
                                </Button>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                {SERVICE_TYPES.map((service) => (
                                    <div
                                        key={service.id}
                                        className={`p-3 rounded-lg border cursor-pointer transition-all flex items-center gap-3 ${formData.services.includes(service.id)
                                            ? 'bg-primary/10 border-primary shadow-sm'
                                            : 'bg-card border-border hover:bg-secondary/50'
                                            }`}
                                        onClick={() => handleServiceToggle(service.id)}
                                    >
                                        <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${formData.services.includes(service.id)
                                            ? 'bg-primary border-primary text-white'
                                            : 'border-muted-foreground/30 bg-background'
                                            }`}>
                                            {formData.services.includes(service.id) && (
                                                <svg
                                                    xmlns="http://www.w3.org/2000/svg"
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    strokeWidth="3"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    className="w-3.5 h-3.5"
                                                >
                                                    <polyline points="20 6 9 17 4 12" />
                                                </svg>
                                            )}
                                        </div>
                                        <span className={`text-sm font-medium ${formData.services.includes(service.id) ? 'text-primary' : 'text-foreground'
                                            }`}>{service.label}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Vehicle Types */}
                        <div className="space-y-3">
                            <Label>Vehicle Expertise</Label>
                            <div className="grid grid-cols-3 gap-3">
                                {VEHICLE_TYPES.map((type) => (
                                    <div
                                        key={type.id}
                                        className={`p-3 rounded-lg border cursor-pointer text-center transition-colors ${formData.vehicleTypes.includes(type.id)
                                            ? 'bg-primary/10 border-primary'
                                            : 'bg-card border-border hover:bg-secondary'
                                            }`}
                                        onClick={() => handleVehicleToggle(type.id)}
                                    >
                                        <type.icon className={`w-6 h-6 mx-auto mb-2 ${formData.vehicleTypes.includes(type.id) ? 'text-primary' : 'text-muted-foreground'}`} />
                                        <span className="text-xs font-medium">{type.label}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <Button type="submit" className="w-full h-12 text-lg gradient-bg" disabled={isLoading}>
                            {isLoading ? "Saving..." : "Start Working"}
                        </Button>

                    </form>
                </div>
            </div>
            {/* Permission Help Dialog - Updated with Manual Search Option */}
            {showPermissionHelp && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 animate-in fade-in duration-200">
                    <div className="bg-card w-full max-w-sm rounded-3xl p-6 shadow-2xl space-y-4 text-center">
                        <div className="w-16 h-16 rounded-full bg-orange-100 mx-auto flex items-center justify-center text-orange-500 mb-2">
                            <MapPin className="w-8 h-8" />
                        </div>
                        <h2 className="text-xl font-bold">Location Select करें</h2>
                        <p className="text-muted-foreground text-sm">
                            GPS permission blocked है। नीचे दिए options में से कोई एक चुनें:
                        </p>

                        <div className="space-y-3 pt-2">
                            {/* Option 1: Manual Search */}
                            <Button
                                className="w-full gradient-bg h-12"
                                onClick={() => {
                                    setShowPermissionHelp(false);
                                    setShowManualSearch(true);
                                }}
                            >
                                🔍 Address Search करें
                            </Button>

                            {/* Option 2: Try GPS Again */}
                            <Button
                                variant="outline"
                                className="w-full h-12 border-primary text-primary"
                                onClick={() => {
                                    setShowPermissionHelp(false);
                                    handleDetectLocation();
                                }}
                            >
                                📍 GPS फिर से Try करें
                            </Button>

                            <Button
                                variant="ghost"
                                className="w-full"
                                onClick={() => setShowPermissionHelp(false)}
                            >
                                Cancel
                            </Button>
                        </div>

                        <p className="text-xs text-muted-foreground pt-2">
                            💡 GPS enable करने के लिए URL bar में 🔒 icon पर tap करें
                        </p>
                    </div>
                </div>
            )}

            {/* Manual Address Search Dialog */}
            {showManualSearch && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 animate-in fade-in duration-200">
                    <div className="bg-card w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-4">
                        <div className="text-center">
                            <h2 className="text-xl font-bold">🔍 Address Search</h2>
                            <p className="text-muted-foreground text-sm">
                                अपनी shop/garage का address type करें
                            </p>
                        </div>

                        <div className="flex gap-2">
                            <Input
                                placeholder="e.g. Karol Bagh, Delhi"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleAddressSearch()}
                                className="flex-1"
                            />
                            <Button
                                onClick={handleAddressSearch}
                                disabled={isSearching || !searchQuery.trim()}
                                className="gradient-bg"
                            >
                                {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Search'}
                            </Button>
                        </div>

                        {/* Search Results */}
                        {searchResults.length > 0 && (
                            <div className="max-h-60 overflow-y-auto space-y-2">
                                {searchResults.map((result, index) => (
                                    <div
                                        key={index}
                                        className="p-3 rounded-xl border bg-secondary/30 hover:bg-primary/10 hover:border-primary cursor-pointer transition-all"
                                        onClick={() => handleSelectSearchResult(result)}
                                    >
                                        <div className="flex items-start gap-2">
                                            <MapPin className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                                            <span className="text-sm">{result.display_name}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className="flex gap-3 pt-2">
                            <Button
                                variant="outline"
                                className="flex-1"
                                onClick={() => {
                                    setShowManualSearch(false);
                                    setSearchQuery('');
                                    setSearchResults([]);
                                }}
                            >
                                Cancel
                            </Button>
                            <Button
                                variant="outline"
                                className="flex-1 border-primary text-primary"
                                onClick={() => {
                                    setShowManualSearch(false);
                                    handleDetectLocation();
                                }}
                            >
                                📍 GPS Try करें
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

const SERVICE_TYPES = [
    { id: 'mechanic', label: 'Mechanic Repair' },
    { id: 'puncture', label: 'Tyre/Puncture' },
    { id: 'towing', label: 'Towing Service' },
    { id: 'battery', label: 'Battery Jumpstart' },
    { id: 'fuel', label: 'Fuel Delivery' },
    { id: 'key-lockout', label: 'Key Lockout' },
    { id: 'overheating', label: 'Engine Overheating' },
    { id: 'brake-repair', label: 'Brake Repair' },
    { id: 'accident', label: 'Accident Aid' },
    { id: 'ac-repair', label: 'AC Repair' },
    { id: 'general-service', label: 'General Service' },
    { id: 'glass-repair', label: 'Glass Repair' },
    { id: 'insurance-claim', label: 'Insurance Aid' },
    { id: 'spare-parts', label: 'Spare Parts' },
];

const VEHICLE_TYPES = [
    { id: 'bike', label: 'Bike/Scooter', icon: Bike },
    { id: 'ev', label: 'Electric (EV)', icon: Zap },
    { id: 'car', label: 'Car/SUV', icon: Car },
    { id: 'truck', label: 'Truck', icon: Truck },
    { id: 'bus', label: 'Bus', icon: Bus },
];
