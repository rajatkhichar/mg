import { ServiceProvider, SERVICE_LABELS_HINGLISH } from '@/types';
import { Star, MapPin, Phone, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ProviderCardProps {
  provider: ServiceProvider;
  onRequestService: (provider: ServiceProvider) => void;
}

export function ProviderCard({ provider, onRequestService }: ProviderCardProps) {
  return (
    <div className="card-provider animate-fade-in">
      <div className="flex items-start gap-4">
        {/* Avatar */}
        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center text-white text-xl font-bold flex-shrink-0">
          {provider.name.charAt(0)}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold text-foreground truncate">{provider.name}</h3>
            <span className={`status-badge ${provider.status === 'free' ? 'status-free' : 'status-busy'}`}>
              {provider.status === 'free' ? 'Available' : 'Busy'}
            </span>
          </div>

          {/* Services */}
          <div className="flex flex-wrap gap-1 mt-1">
            {provider.serviceTypes.map((service) => (
              <span key={service} className="text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
                {SERVICE_LABELS_HINGLISH[service]}
              </span>
            ))}
          </div>

          {/* Stats */}
          <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Star className="w-4 h-4 fill-warning text-warning" />
              {provider.rating}
            </span>
            <span className="flex items-center gap-1">
              <MapPin className="w-4 h-4" />
              {provider.distance} km
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              ~{Math.ceil((provider.distance || 1) * 5)} min
            </span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2 mt-4">
        <Button
          variant="outline"
          size="sm"
          className="flex-1"
          disabled={provider.status === 'busy'}
        >
          <Phone className="w-4 h-4" />
          Call
        </Button>
        <Button
          variant="gradient"
          size="sm"
          className="flex-1"
          onClick={() => onRequestService(provider)}
          disabled={provider.status === 'busy'}
        >
          Request Service
        </Button>
      </div>
    </div>
  );
}
