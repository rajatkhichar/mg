import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, orderBy, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';

export function useChatNotifications(requestId: string | null, currentUserId: string | undefined, isChatOpen: boolean) {
    const [hasUnread, setHasUnread] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        if (!requestId || !currentUserId) return;

        // Listen to the messages subcollection
        const q = query(
            collection(db, "requests", requestId, "messages"),
            orderBy("createdAt", "desc"),
            limit(1)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            if (!snapshot.empty) {
                const lastMsg = snapshot.docs[0].data();

                // If the last message was NOT sent by me, and chat is closed
                if (lastMsg.senderId !== currentUserId) {
                    if (!isChatOpen) {
                        setHasUnread(true);
                        // Optional: Show toast only if it's a *new* message arriving now, 
                        // but for simplicity we rely on the Red Dot for state.
                        // To show toast on arrival, we'd need to track 'lastMessageId' and compare.
                    }
                }
            }
        });

        return () => unsubscribe();
    }, [requestId, currentUserId, isChatOpen]);

    // Reset unread when chat opens
    useEffect(() => {
        if (isChatOpen) {
            setHasUnread(false);
        }
    }, [isChatOpen]);

    return { hasUnread };
}
