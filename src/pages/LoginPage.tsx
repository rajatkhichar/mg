import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MapPin, Mail, User, ArrowRight, Lock, Phone } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { auth } from '@/lib/firebase';
import { fetchAddress } from '@/components/MapUtils';

export default function LoginPage() {
    const navigate = useNavigate();
    const { login, signup } = useAuth();
    const { userRole } = useApp();
    const { toast } = useToast();

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [phone, setPhone] = useState('');
    const [isLogin, setIsLogin] = useState(true); // Toggle between Login and Signup
    const [isLoading, setIsLoading] = useState(false);
    const [location, setLocation] = useState<{ lat: number; lng: number; address: string } | undefined>(undefined);

    // Detect location on load (silently)
    useState(() => {
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(
                async (position) => {
                    const { latitude, longitude } = position.coords;
                    try {
                        const address = await fetchAddress(latitude, longitude);
                        setLocation({ lat: latitude, lng: longitude, address });
                    } catch (e) {
                        console.log("Silent address fetch failed", e);
                        setLocation({ lat: latitude, lng: longitude, address: "Unknown Location" });
                    }
                },
                (error) => console.log("Silent location detection failed", error),
                { enableHighAccuracy: false, timeout: 5000 }
            );
        }
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!email || !password || (!isLogin && !name)) {
            toast({
                title: "Incomplete Details",
                description: "Please fill all required fields",
                variant: "destructive"
            });
            return;
        }

        // Basic email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            toast({
                title: "Invalid Email",
                description: "Please enter a valid email address",
                variant: "destructive"
            });
            return;
        }

        setIsLoading(true);
        try {
            if (isLogin) {
                await login(email, password);
                toast({
                    title: "Welcome Back! 👋",
                    description: "Successfully logged in."
                });
            } else {
                await signup(email, password, name, userRole || 'user', location, phone);
                toast({
                    title: "Account Created! 🎉",
                    description: `Hello ${name}, app mein aapka swagat hai!`
                });
            }

            // Redirect based on selected role
            if (userRole === 'provider') {
                navigate('/provider/dashboard');
            } else {
                navigate('/user/home');
            }
        } catch (error: any) {
            console.error("Auth Error Status:", error);

            let errorMessage = "Something went wrong. Please try again.";
            const projectId = auth.app.options.projectId;

            if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password') {
                errorMessage = "Email ya Password galat hai. Dobara check karein.";
            } else if (error.code === 'auth/user-not-found') {
                errorMessage = "Yeh email registered nahi hai. Pehle account banayein.";
            } else if (error.code === 'auth/email-already-in-use') {
                errorMessage = "Yeh email pehle se registered hai. Login karein ya aur email use karein.";
            } else if (error.code === 'auth/weak-password') {
                errorMessage = "Password thoda strong rakhein (minimum 6 characters).";
            } else if (error.code === 'auth/network-request-failed') {
                errorMessage = "Network error! Internet connection check karein.";
            } else if (error.code === 'auth/too-many-requests') {
                errorMessage = "Bahut zyada attempts! Thodi der baad try karein.";
            } else if (error.code === 'auth/invalid-email') {
                errorMessage = "Email address sahi format mein nahi hai.";
            } else if (error.code) {
                errorMessage = `Error: ${error.code}. Project: ${projectId}.`;
            }

            toast({
                title: "Authentication Failed",
                description: (
                    <div className="flex flex-col gap-1">
                        <p>{errorMessage}</p>
                        <p className="text-[10px] opacity-50 font-mono">ID: {projectId}</p>
                    </div>
                ),
                variant: "destructive"
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-background flex flex-col">
            {/* Hero Section */}
            <div className="relative bg-gradient-to-br from-primary via-primary to-orange-500 text-white px-6 pt-16 pb-24">
                <div className="max-w-lg mx-auto text-center">
                    <div className="flex items-center justify-center gap-2 mb-6">
                        <img src="/logo.jpg" alt="MotorGadi" className="w-16 h-16 rounded-2xl shadow-lg" />
                    </div>
                    <h1 className="text-3xl font-bold mb-2">MotorGadi</h1>
                    <p className="text-white/80 text-lg">
                        Roadside help sirf ek tap mein 🚗
                    </p>
                </div>

                {/* Decorative circles */}
                <div className="absolute top-10 right-10 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-orange-400/20 rounded-full blur-3xl"></div>
            </div>

            {/* Login Form */}
            <div className="flex-1 px-6 -mt-12 relative z-10">
                <div className="max-w-lg mx-auto">
                    <div className="card-elevated p-6 pb-2">
                        <h2 className="text-xl font-bold text-center mb-6 text-foreground">
                            {isLogin ? 'Login' : 'Create Account'}
                        </h2>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            {!isLogin && (
                                <>
                                    <div className="animate-slide-down">
                                        <label className="text-sm font-medium text-muted-foreground mb-2 block">
                                            Your Name
                                        </label>
                                        <div className="relative">
                                            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                            <Input
                                                type="text"
                                                placeholder="Apna naam daalo"
                                                value={name}
                                                onChange={(e) => setName(e.target.value)}
                                                className="pl-10 h-12"
                                                required={!isLogin}
                                            />
                                        </div>
                                    </div>

                                    {userRole !== 'provider' && (
                                        <div className="animate-slide-down mt-4">
                                            <label className="text-sm font-medium text-muted-foreground mb-2 block">
                                                Phone Number
                                            </label>
                                            <div className="relative">
                                                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                                <Input
                                                    type="tel"
                                                    placeholder="Mobile number"
                                                    value={phone}
                                                    onChange={(e) => {
                                                        const val = e.target.value.replace(/\D/g, '');
                                                        if (val.length <= 10) setPhone(val);
                                                    }}
                                                    className="pl-10 h-12"
                                                    required={!isLogin}
                                                    maxLength={10}
                                                />
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}

                            <div>
                                <label className="text-sm font-medium text-muted-foreground mb-2 block">
                                    Email Address
                                </label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                    <Input
                                        type="email"
                                        placeholder="yourname@email.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value.trim().toLowerCase())}
                                        className="pl-10 h-12"
                                        autoComplete="email"
                                        autoCapitalize="none"
                                        inputMode="email"
                                        required
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="text-sm font-medium text-muted-foreground mb-2 block">
                                    Password
                                </label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                    <Input
                                        type="password"
                                        placeholder="Min. 6 characters"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="pl-10 h-12"
                                        autoComplete={isLogin ? 'current-password' : 'new-password'}
                                        required
                                        minLength={6}
                                    />
                                </div>
                            </div>

                            <Button
                                type="submit"
                                variant="gradient"
                                className="w-full h-12 text-lg"
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    "Processing..."
                                ) : (
                                    <>
                                        {isLogin ? 'Login' : 'Sign Up'}
                                        <ArrowRight className="w-5 h-5 ml-2" />
                                    </>
                                )}
                            </Button>
                        </form>

                        <div className="mt-6 text-center">
                            <p className="text-sm text-muted-foreground">
                                {isLogin ? "New to MotorGadi?" : "Already have an account?"}
                                <button
                                    onClick={() => setIsLogin(!isLogin)}
                                    className="ml-2 font-semibold text-primary hover:underline focus:outline-none"
                                >
                                    {isLogin ? "Create Account" : "Login"}
                                </button>
                            </p>
                        </div>

                        <div className="mt-8 flex flex-col items-center gap-1 border-t pt-4">
                            <p className="text-[8px] font-mono text-muted-foreground tracking-tighter uppercase">
                                Connected Project: {auth.app.options.projectId}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
