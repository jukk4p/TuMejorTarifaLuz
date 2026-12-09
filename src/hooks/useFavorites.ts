"use client";

import { useState, useEffect } from "react";
import { db } from "@/lib/firebase";
import {
    doc,
    onSnapshot,
    setDoc,
    getDoc,
    arrayUnion,
    arrayRemove,
    Firestore
} from "firebase/firestore";
import { useAuth } from "./useAuth";

const ANONYMOUS_FAVORITES_KEY = "tmtl_favorites";

function readAnonymousFavorites(): string[] {
    try {
        const raw = localStorage.getItem(ANONYMOUS_FAVORITES_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

export function useFavorites() {
    const { user } = useAuth();
    const [favorites, setFavorites] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) {
            setFavorites(readAnonymousFavorites());
            setLoading(false);
            return;
        }

        const userDocRef = doc(db, "users", user.uid);
        
        // Ensure user doc exists
        getDoc(userDocRef).then(snap => {
            if (!snap.exists()) {
                setDoc(userDocRef, { favorites: [], email: user.email }, { merge: true });
            }
        });

        const unsubscribe = onSnapshot(userDocRef, (docSnap) => {
            if (docSnap.exists()) {
                setFavorites(docSnap.data().favorites || []);
            }
            setLoading(false);
        }, (error) => {
            console.error("Firestore favorite listener error:", error);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user]);

    const toggleFavorite = async (tariffId: string) => {
        if (!user) {
            const isFavorite = favorites.includes(tariffId);
            const next = isFavorite ? favorites.filter(id => id !== tariffId) : [...favorites, tariffId];
            try {
                localStorage.setItem(ANONYMOUS_FAVORITES_KEY, JSON.stringify(next));
            } catch (error) {
                console.error("Error saving anonymous favorite:", error);
                return false;
            }
            setFavorites(next);
            return true;
        }

        try {
            const userDocRef = doc(db, "users", user.uid);
            const isFavorite = favorites.includes(tariffId);

            await setDoc(userDocRef, {
                favorites: isFavorite ? arrayRemove(tariffId) : arrayUnion(tariffId),
                email: user.email,
                lastUpdate: new Date()
            }, { merge: true });
            return true;
        } catch (error) {
            console.error("Error toggling favorite:", error);
            return false;
        }
    };

    return { favorites, toggleFavorite, loading };
}
