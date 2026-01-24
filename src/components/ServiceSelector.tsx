import { ServiceType, SERVICE_LABELS_HINGLISH } from '@/types';
import { Car, Bike, Droplets, Wrench, Zap, Fuel, Key, Thermometer, Disc, ShieldAlert, Snowflake, Settings, Square, ShieldCheck, Package } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ServiceSelectorProps {
  selected: ServiceType | null;
  onSelect: (service: ServiceType) => void;
}

const services: { type: ServiceType; icon: React.ReactNode; label: string }[] = [
  { type: 'mechanic', icon: <Wrench className="w-8 h-8" />, label: SERVICE_LABELS_HINGLISH['mechanic'] },
  { type: 'puncture', icon: <Bike className="w-8 h-8" />, label: SERVICE_LABELS_HINGLISH['puncture'] },
  { type: 'wash', icon: <Droplets className="w-8 h-8" />, label: SERVICE_LABELS_HINGLISH['wash'] },
  { type: 'towing', icon: <Car className="w-8 h-8" />, label: SERVICE_LABELS_HINGLISH['towing'] },
  { type: 'battery', icon: <Zap className="w-8 h-8" />, label: SERVICE_LABELS_HINGLISH['battery'] },
  { type: 'fuel', icon: <Fuel className="w-8 h-8" />, label: SERVICE_LABELS_HINGLISH['fuel'] },
  { type: 'key-lockout', icon: <Key className="w-8 h-8" />, label: SERVICE_LABELS_HINGLISH['key-lockout'] },
  { type: 'overheating', icon: <Thermometer className="w-8 h-8" />, label: SERVICE_LABELS_HINGLISH['overheating'] },
  { type: 'brake-repair', icon: <Disc className="w-8 h-8" />, label: SERVICE_LABELS_HINGLISH['brake-repair'] },
  { type: 'accident', icon: <ShieldAlert className="w-8 h-8" />, label: SERVICE_LABELS_HINGLISH['accident'] },
  { type: 'ac-repair', icon: <Snowflake className="w-8 h-8" />, label: SERVICE_LABELS_HINGLISH['ac-repair'] },
  { type: 'general-service', icon: <Settings className="w-8 h-8" />, label: SERVICE_LABELS_HINGLISH['general-service'] },
  { type: 'glass-repair', icon: <Square className="w-8 h-8" />, label: SERVICE_LABELS_HINGLISH['glass-repair'] },
  { type: 'insurance-claim', icon: <ShieldCheck className="w-8 h-8" />, label: SERVICE_LABELS_HINGLISH['insurance-claim'] },
  { type: 'spare-parts', icon: <Package className="w-8 h-8" />, label: SERVICE_LABELS_HINGLISH['spare-parts'] },
];

export function ServiceSelector({ selected, onSelect }: ServiceSelectorProps) {
  return (
    <div className="grid grid-cols-3 gap-3">
      {services.map((service) => (
        <button
          key={service.type}
          onClick={() => onSelect(service.type)}
          className={cn(
            'service-card',
            selected === service.type && 'service-card-active'
          )}
        >
          <div className={cn(
            'mb-2 transition-colors',
            selected === service.type ? 'text-primary' : 'text-muted-foreground'
          )}>
            {service.icon}
          </div>
          <span className={cn(
            'text-sm font-medium text-center',
            selected === service.type ? 'text-primary' : 'text-foreground'
          )}>
            {service.label}
          </span>
        </button>
      ))}
    </div>
  );
}
