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
                            email: currentUser.email || '',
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
                    // Even if Firestore fails, keep the user logged in with basic info
                    setUser({
                        uid: currentUser.uid,
                        email: currentUser.email || '',
                        name: currentUser.displayName || 'User',
                    });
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
            console.log("Attempting login for:", email);
            await signInWithEmailAndPassword(auth, email, pass);
            console.log("Login successful!");
        } catch (error: any) {
            console.error("Login Error:", { code: error.code, message: error.message });
            throw error;
        }
    };

    const signup = async (email: string, pass: string, name: string, role: string, location?: { lat: number; lng: number; address?: string }, phone?: string) => {
        try {
            console.log("Attempting signup for:", email, "Role:", role);

            // Step 1: Create Firebase Auth account
            const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
            const authUser = userCredential.user;
            console.log("Auth user created:", authUser.uid);

            // Step 2: Prepare user data
            const userData = {
                uid: authUser.uid,
                email: authUser.email || email,
                name: name,
                role: role,
                createdAt: new Date().toISOString(),
                ...(location && { location }),
                ...(phone && { phone })
            };

            // Step 3: Write to Firestore (non-blocking — Auth is already done)
            try {
                console.log("Writing user data to Firestore...");
                await setDoc(doc(db, "users", authUser.uid), userData);
                console.log("Firestore document created successfully!");
            } catch (firestoreError: any) {
                // Firestore write failed — but Auth account was created successfully
                // Don't block the user — they can still use the app
                console.warn("Firestore write failed (rules issue?):", firestoreError?.code, firestoreError?.message);
            }

            // Step 4: Set local state — user is logged in
            setUser(userData as User);

        } catch (error: any) {
            // Only Auth errors reach here (Firestore errors are caught above)
            console.error("Signup Auth Error:", { code: error.code, message: error.message });
            throw error;
        }
    };

    const logout = async () => {
        try {
            await signOut(auth);
            setUser(null);
            localStorage.clear();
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
