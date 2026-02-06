import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Menu, Home, History, Settings, HelpCircle, LogOut, User } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/context/AppContext";

export function Sidebar() {
    const { logout, user } = useAuth();
    const { userRole, setUserRole } = useApp();
    const navigate = useNavigate();

    const handleLogout = () => {
        navigate('/');
        setUserRole(null);
        logout();
    };

    const menuItems = [
        { icon: <Home className="w-5 h-5" />, label: "Home", path: userRole === 'provider' ? '/provider/dashboard' : '/user/home' },
        { icon: <History className="w-5 h-5" />, label: "History", path: "/history" }, // Placeholder
        { icon: <User className="w-5 h-5" />, label: "Profile", path: "/profile" }, // Placeholder
        { icon: <Settings className="w-5 h-5" />, label: "Settings", path: "/settings" }, // Placeholder
        { icon: <HelpCircle className="w-5 h-5" />, label: "Help & Support", path: "/support" }, // Placeholder
    ];

    return (
        <Sheet>
            <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                    <Menu className="w-5 h-5" />
                </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[300px] sm:w-[350px]">
                <SheetHeader className="text-left mb-6">
                    <div className="flex items-center gap-3">
                        <img src="/logo.jpg" alt="MotorGadi" className="w-10 h-10 rounded-xl" />
                        <SheetTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-orange-400 bg-clip-text text-transparent">
                            MotorGadi
                        </SheetTitle>
                    </div>
                    {user && (
                        <div className="flex items-center gap-3 mt-4 p-3 bg-secondary/50 rounded-xl">
                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                                {user.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="overflow-hidden">
                                <p className="font-semibold truncate">{user.name}</p>
                                <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                            </div>
                        </div>
                    )}
                </SheetHeader>

                <div className="flex flex-col h-full">
                    <div className="flex-1 space-y-2">
                        {menuItems.map((item, index) => (
                            <Button
                                key={index}
                                variant="ghost"
                                className="w-full justify-start gap-3 h-12 text-base font-normal"
                                onClick={() => item.path && navigate(item.path)}
                            >
                                {item.icon}
                                {item.label}
                            </Button>
                        ))}
                    </div>

                    <div className="mb-8 pt-4 border-t border-border">
                        <Button
                            variant="ghost"
                            className="w-full justify-start gap-3 h-12 text-base font-normal text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={handleLogout}
                        >
                            <LogOut className="w-5 h-5" />
                            Logout
                        </Button>
                        <p className="text-xs text-center text-muted-foreground mt-4">
                            v1.0.0
                        </p>
                    </div>
                </div>
            </SheetContent>
        </Sheet>
    );
}
