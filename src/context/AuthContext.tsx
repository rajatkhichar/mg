import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    User as FirebaseUser
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';

interface User {
    uid: string;
    email: string;
    name: string;
    phone?: string;
    photoURL?: string;
    role?: 'user' | 'provider' | 'admin';
    isProfileComplete?: boolean;
    providerDetails?: {
        phone: string;
        shopName?: string;
        services: string[];
        vehicleTypes: string[];
        experience: string;
        availability?: boolean;
        earnings?: number;
        totalJobs?: number;
        rating?: number;
        location?: {
            lat: number;
            lng: number;
            address?: string;
        };
    };
}

interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    login: (email: string, pass: string) => Promise<void>;
    signup: (email: string, pass: string, name: string, role: string, location?: { lat: number; lng: number; address?: string }, phone?: string) => Promise<void>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const { toast } = useToast();

    // Listen for auth state changes
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (currentUser) {
                try {
                    // Fetch additional user details from Firestore
                    const docRef = doc(db, "users", currentUser.uid);
                    const docSnap = await getDoc(docRef);

                    if (docSnap.exists()) {
                        setUser({
                            uid: currentUser.uid,
                            ...docSnap.data() as any
                        });
                    } else {
                        // If user exists in Auth but not in DB (edge case), just set basic info
                        setUser({
                            uid: currentUser.uid,
                            email: currentUser.email || '',
                            name: currentUser.displayName || 'User',
                        });
                    }
                } catch (error) {
                    console.error("Error fetching user data:", error);
                }
            } else {
                setUser(null);
            }
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const login = async (email: string, pass: string) => {
        try {
            await signInWithEmailAndPassword(auth, email, pass);
        } catch (error: any) {
            console.error("Login Check:", error);
            throw error;
        }
    };

    const signup = async (email: string, pass: string, name: string, role: string, location?: { lat: number; lng: number; address?: string }, phone?: string) => {
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
            const user = userCredential.user;

            // Create user document in Firestore
            const userData = {
                uid: user.uid,
                email: user.email,
                name: name,
                role: role,
                createdAt: new Date().toISOString(),
                ...(location && { location }), // Add location if provided
                ...(phone && { phone }) // Add phone if provided
            };

            await setDoc(doc(db, "users", user.uid), userData);

            // Set local state immediately for responsiveness
            setUser(userData as User);
        } catch (error: any) {
            console.error("Signup Check:", error);
            throw error;
        }
    };

    const logout = async () => {
        try {
            await signOut(auth);
            setUser(null);
            localStorage.clear(); // Clear local storage too just in case
        } catch (error) {
            console.error("Logout Error:", error);
        }
    };

    return (
        <AuthContext.Provider value={{ user, isLoading, login, signup, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
