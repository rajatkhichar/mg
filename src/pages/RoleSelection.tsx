import { useNavigate } from 'react-router-dom';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { User, Wrench, Shield, MapPin, Clock, Star } from 'lucide-react';

export default function RoleSelection() {
  const navigate = useNavigate();
  const { setUserRole } = useApp();

  const handleRoleSelect = (role: 'user' | 'provider') => {
    setUserRole(role);
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Hero Section */}
      <div className="relative bg-gradient-to-br from-primary via-primary to-orange-500 text-white px-6 pt-12 pb-20">
        <div className="max-w-lg mx-auto">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
              <MapPin className="w-7 h-7" />
            </div>
            <h1 className="text-3xl font-bold">MotorGadi</h1>
          </div>

          <h2 className="text-2xl font-semibold mb-2">
            Gaadi ki dikkat? <br />
            Tension mat lo! 🚗
          </h2>
          <p className="text-white/80 text-lg">
            Roadside help aur car wash - sirf ek tap mein
          </p>
        </div>

        {/* Decorative circles */}
        <div className="absolute top-10 right-10 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-orange-400/20 rounded-full blur-3xl"></div>
      </div>

      {/* Features */}
      <div className="px-6 -mt-10 relative z-10">
        <div className="max-w-lg mx-auto">
          <div className="grid grid-cols-3 gap-3 mb-8">
            {[
              { icon: <MapPin className="w-5 h-5" />, label: 'Near You' },
              { icon: <Clock className="w-5 h-5" />, label: 'Fast Help' },
              { icon: <Star className="w-5 h-5" />, label: 'Top Rated' },
            ].map((feature, i) => (
              <div key={i} className="card-elevated p-4 text-center">
                <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-accent flex items-center justify-center text-primary">
                  {feature.icon}
                </div>
                <span className="text-sm font-medium text-foreground">{feature.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Role Selection */}
      <div className="flex-1 px-6 pb-8">
        <div className="max-w-lg mx-auto">
          <h3 className="text-lg font-semibold text-center mb-6 text-foreground">
            Aap kaun ho? / Who are you?
          </h3>

          <div className="space-y-4">
            {/* User Option */}
            <button
              onClick={() => handleRoleSelect('user')}
              className="w-full card-provider flex items-center gap-4 hover:border-primary border-2 border-transparent transition-all"
            >
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center text-white">
                <User className="w-8 h-8" />
              </div>
              <div className="flex-1 text-left">
                <h4 className="text-lg font-semibold text-foreground">Vehicle Owner</h4>
                <p className="text-sm text-muted-foreground">
                  Mujhe help chahiye - I need roadside help
                </p>
              </div>
              <div className="text-primary font-bold text-2xl">→</div>
            </button>

            {/* Provider Option */}
            <button
              onClick={() => handleRoleSelect('provider')}
              className="w-full card-provider flex items-center gap-4 hover:border-primary border-2 border-transparent transition-all"
            >
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-success to-emerald-400 flex items-center justify-center text-white">
                <Wrench className="w-8 h-8" />
              </div>
              <div className="flex-1 text-left">
                <h4 className="text-lg font-semibold text-foreground">Service Provider</h4>
                <p className="text-sm text-muted-foreground">
                  Main mechanic/washer hoon - I provide services
                </p>
              </div>
              <div className="text-primary font-bold text-2xl">→</div>
            </button>

            {/* Admin Option (subtle) */}
            <button
              onClick={() => navigate('/admin')}
              className="w-full flex items-center justify-center gap-2 py-3 text-muted-foreground hover:text-foreground transition-colors"
            >
              <Shield className="w-4 h-4" />
              <span className="text-sm">Admin Login</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
