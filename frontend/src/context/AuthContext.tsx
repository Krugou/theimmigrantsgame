/* eslint-disable no-console */
'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, db } from '../services/firebase';
import { onAuthStateChanged, User, signOut as firebaseSignOut } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signOut: () => Promise<void>;
  /** Resolves to whether the save reached the cloud. */
  saveGameStateToCloud: (state: unknown) => Promise<boolean>;
  loadGameStateFromCloud: () => Promise<unknown | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (currentUser) {
        // Option to ensure user profile exists in db.  Wrap in try/catch so
        // permission errors don't bubble out as uncaught promise rejections.
        try {
          const userRef = doc(db, 'users', currentUser.uid);
          const userDoc = await getDoc(userRef);
          if (!userDoc.exists()) {
            await setDoc(userRef, {
              displayName: currentUser.displayName || 'Anonymous',
              createdAt: Date.now(),
            });
          }
        } catch (e: unknown) {
          // Firestore permission errors are common if the rules are too strict.
          console.error('failed to ensure user profile in Firestore', e);
          // you could surface a UI notification here if desired
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
    } catch (error) {
      console.error('Error signing out', error);
    }
  };

  const saveGameStateToCloud = async (state: unknown) => {
    if (!user) {
      return false;
    }
    try {
      const stateRef = doc(db, 'saves', user.uid);
      await setDoc(stateRef, state);
      return true;
    } catch (e: unknown) {
      console.error('Error saving game state to cloud (permission?)', e);
      return false;
    }
  };

  const loadGameStateFromCloud = async () => {
    if (!user) {
      return null;
    }
    // Errors propagate: callers must be able to tell "no save" from "could not read it",
    // otherwise a failed read could lead to overwriting an existing save.
    const stateSnap = await getDoc(doc(db, 'saves', user.uid));
    return stateSnap.exists() ? stateSnap.data() : null;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signOut,
        saveGameStateToCloud,
        loadGameStateFromCloud,
      }}
    >
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
