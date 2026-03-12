export type UserRole = 'user' | 'provider' | 'admin';
export type VehicleType = 'bike' | 'ev' | 'car' | 'tractor' | 'truck' | 'bus';

export type ServiceType = 'mechanic' | 'puncture' | 'towing' | 'battery' | 'fuel' | 'wash' | 'car-repair' | 'bike-repair' | 'car-wash' | 'key-lockout' | 'overheating' | 'brake-repair' | 'accident' | 'ac-repair' | 'general-service' | 'glass-repair' | 'insurance-claim' | 'spare-parts';

export type ProviderStatus = 'free' | 'busy';

export type RequestStatus = 'pending' | 'quoting' | 'accepted' | 'rejected' | 'in-progress' | 'completed';

export interface Location {
  lat: number;
  lng: number;
  address?: string;
}

// NEW: Quote from a provider
export interface Quote {
  id: string;
  providerId: string;
  providerName: string;
  providerPhone: string;
  price: number;
  location?: Location; // Added location to quote
  message?: string;
  submittedAt: Date;
  status: 'pending' | 'accepted' | 'rejected';
}

export interface User {
  id: string;
  name: string;
  phone: string;
  role: UserRole;
  location?: Location;
}

export interface ServiceProvider {
  id: string;
  name: string;
  phone: string;
  service: string; // Primary service for display
  serviceTypes: ServiceType[];
  vehicleTypes?: VehicleType[];
  area: string;
  status: ProviderStatus;
  rating: number;
  totalJobs: number;
  earnings: number;
  location: Location;
  distance?: number;
  isApproved: boolean;
  price?: number;
  eta?: string;
}

export interface ServiceRequest {
  id: string;
  userId: string;
  userName: string;
  userPhone: string;
  providerId?: string;           // For backwards compatibility, the accepted provider
  providerIds?: string[];        // NEW: All requested provider IDs
  serviceType: ServiceType;
  vehicleType?: string;
  userLocation: Location;
  status: RequestStatus;
  createdAt: Date;
  acceptedAt?: Date;
  completedAt?: Date;
  rating?: number;
  review?: string;
  estimatedArrival?: number;

  // NEW: Quote system
  quotes?: Quote[];              // Array of provider quotes
  acceptedQuoteId?: string;      // ID of accepted quote
  agreedPrice?: number;          // Final agreed price
}

export const SERVICE_LABELS: Record<ServiceType, string> = {
  'mechanic': 'Mechanic Repair',
  'puncture': 'Tyre/Puncture',
  'towing': 'Towing Service',
  'battery': 'Battery Jumpstart',
  'fuel': 'Fuel Delivery',
  'wash': 'Car Wash',
  'car-repair': 'Car Repair',
  'bike-repair': 'Bike Repair',
  'car-wash': 'Car Wash',
  'key-lockout': 'Key Lockout',
  'overheating': 'Engine Overheating',
  'brake-repair': 'Brake Repair',
  'accident': 'Accident Aid',
  'ac-repair': 'AC Repair',
  'general-service': 'General Service',
  'glass-repair': 'Glass Repair',
  'insurance-claim': 'Insurance Aid',
  'spare-parts': 'Spare Parts',
};

export const SERVICE_LABELS_HINGLISH: Record<ServiceType, string> = {
  'mechanic': 'Mechanic Repair 🔧',
  'puncture': 'Tyre/Puncture 🛞',
  'towing': 'Towing Service 🛻',
  'battery': 'Battery Jumpstart 🔋',
  'fuel': 'Fuel Delivery ⛽',
  'wash': 'Car Wash 🧽',
  'car-repair': 'Car Repair 🚗',
  'bike-repair': 'Bike Repair 🏍️',
  'car-wash': 'Car Wash 🧽',
  'key-lockout': 'Key Lockout 🔑',
  'overheating': 'Engine Overheating 🌡️',
  'brake-repair': 'Brake Repair 🛑',
  'accident': 'Accident Aid 🚑',
  'ac-repair': 'AC Repair ❄️',
  'general-service': 'General Service ⚙️',
  'glass-repair': 'Glass Repair 🪟',
  'insurance-claim': 'Insurance Aid 📄',
  'spare-parts': 'Spare Parts 📦',
};
