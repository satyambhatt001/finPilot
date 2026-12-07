// Frontend-only replacement for @clerk/expo. It implements the parts of
// Clerk's API that finPilot's screens use, with accounts stored in the
// browser. A ready-made demo account is included:
//   demo@finpilot.app / demo1234
import React from "react";
import { create } from "zustand";
import { DEMO_EMAIL, DEMO_PASSWORD, DEMO_USER_ID } from "./seed";
import { delay, loadJSON, saveJSON } from "./storage";

const USERS_KEY = "finpilot.demo.auth.users.v1";
const SESSION_KEY = "finpilot.demo.auth.session.v1";

type AuthUser = {
  id: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  imageUrl: string | null;
};

const DEMO_USER: AuthUser = {
  id: DEMO_USER_ID, email: DEMO_EMAIL, password: DEMO_PASSWORD,
  firstName: "Ajinkya", lastName: "Nirwal", imageUrl: null,
};

type FieldErrors = Record<string, { message: string } | undefined>;

interface AuthState {
  users: AuthUser[];
  sessionUserId: string | null;
  fetchStatus: "idle" | "fetching";
  signInStatus: string | null;
  signInErrors: FieldErrors;
  signUpStatus: string | null;
  signUpErrors: FieldErrors;
  pendingSignUp: AuthUser | null;
}

const storedUsers = loadJSON<AuthUser[]>(USERS_KEY, []);
const useAuthStore = create<AuthState>(() => ({
  users: storedUsers.some((u) => u.id === DEMO_USER_ID) ? storedUsers : [DEMO_USER, ...storedUsers],
  sessionUserId: loadJSON<string | null>(SESSION_KEY, null),
  fetchStatus: "idle",
  signInStatus: null,
  signInErrors: {},
  signUpStatus: null,
  signUpErrors: {},
  pendingSignUp: null,
}));

const set = useAuthStore.setState;
const get = useAuthStore.getState;
const saveUsers = () => saveJSON(USERS_KEY, get().users);

function startSession(userId: string) {
  set({ sessionUserId: userId, signInStatus: null, signUpStatus: null, pendingSignUp: null });
  saveJSON(SESSION_KEY, userId);
}

type NavigateFn = (args: {
  session: { currentTask: null };
  decorateUrl: (url: string) => string;
}) => void;

function toClerkUser(u: AuthUser) {
  return {
    id: u.id,
    firstName: u.firstName,
    lastName: u.lastName,
    fullName: `${u.firstName} ${u.lastName}`.trim(),
    imageUrl: u.imageUrl ?? "",
    hasImage: !!u.imageUrl,
    emailAddresses: [{ emailAddress: u.email }],
    primaryEmailAddress: { emailAddress: u.email },
    setProfileImage: async ({ file }: { file: string }) => {
      await delay(300);
      set({ users: get().users.map((x) => (x.id === u.id ? { ...x, imageUrl: file } : x)) });
      saveUsers();
    },
  };
}

export function ClerkProvider({ children }: { children: React.ReactNode; [k: string]: any }) {
  return <>{children}</>;
}

export function useAuth() {
  const sessionUserId = useAuthStore((s) => s.sessionUserId);
  return {
    isLoaded: true,
    isSignedIn: !!sessionUserId,
    userId: sessionUserId,
    getToken: async () => (sessionUserId ? `demo-token-${sessionUserId}` : null),
    signOut: async () => {
      set({ sessionUserId: null });
      saveJSON(SESSION_KEY, null);
    },
  };
}

export function useUser() {
  const sessionUserId = useAuthStore((s) => s.sessionUserId);
  const users = useAuthStore((s) => s.users);
  const u = users.find((x) => x.id === sessionUserId);
  return { isLoaded: true, isSignedIn: !!u, user: u ? toClerkUser(u) : null };
}

// ---------- sign in ----------
const signIn = {
  get status() { return get().signInStatus; },
  supportedSecondFactors: [] as { strategy: string }[],
  async password({ emailAddress, password }: { emailAddress: string; password: string }) {
    set({ fetchStatus: "fetching", signInErrors: {} });
    await delay(500);
    const u = get().users.find((x) => x.email.toLowerCase() === emailAddress.trim().toLowerCase());
    let error: any = null;
    if (!u) {
      error = { message: "Couldn't find your account." };
      set({ signInErrors: { identifier: error } });
    } else if (u.password !== password) {
      error = { message: "Password is incorrect. Try again." };
      set({ signInErrors: { password: error } });
    } else {
      set({ signInStatus: "complete", pendingSignUp: u });
    }
    set({ fetchStatus: "idle" });
    return { error };
  },
  async finalize({ navigate }: { navigate?: NavigateFn } = {}) {
    const u = get().pendingSignUp;
    if (u) startSession(u.id);
    navigate?.({ session: { currentTask: null }, decorateUrl: (url) => url });
  },
  mfa: {
    sendPhoneCode: async () => {},
    sendEmailCode: async () => {},
    verifyEmailCode: async (_: { code: string }) => {},
  },
  reset() { set({ signInStatus: null, signInErrors: {} }); },
};

export function useSignIn() {
  const errors = useAuthStore((s) => s.signInErrors);
  const fetchStatus = useAuthStore((s) => s.fetchStatus);
  useAuthStore((s) => s.signInStatus); // re-render on status change
  return { signIn, errors: { fields: errors }, fetchStatus };
}

// ---------- sign up ----------
const signUp = {
  get status() { return get().signUpStatus; },
  get unverifiedFields() { return get().signUpStatus === "missing_requirements" ? ["email_address"] : []; },
  missingFields: [] as string[],
  async password(v: { emailAddress: string; password: string; firstName: string; lastName: string }) {
    set({ fetchStatus: "fetching", signUpErrors: {} });
    await delay(500);
    const email = v.emailAddress.trim();
    let error: any = null;
    if (get().users.some((x) => x.email.toLowerCase() === email.toLowerCase())) {
      error = { message: "That email address is taken. Please try another." };
      set({ signUpErrors: { emailAddress: error } });
    } else {
      set({
        pendingSignUp: {
          id: `user_${Date.now().toString(36)}`, email, password: v.password,
          firstName: v.firstName.trim(), lastName: v.lastName.trim(), imageUrl: null,
        },
      });
    }
    set({ fetchStatus: "idle" });
    return { error };
  },
  verifications: {
    async sendEmailCode() {
      // Demo build: no email is sent; any code is accepted on the next screen.
      set({ signUpStatus: "missing_requirements" });
    },
    async verifyEmailCode({ code }: { code: string }) {
      set({ fetchStatus: "fetching" });
      await delay(400);
      if (!code.trim()) set({ signUpErrors: { code: { message: "Enter the verification code." } } });
      else set({ signUpStatus: "complete" });
      set({ fetchStatus: "idle" });
    },
  },
  reset() { set({ signUpStatus: null, signUpErrors: {}, pendingSignUp: null }); },
  async finalize({ navigate }: { navigate?: NavigateFn } = {}) {
    const u = get().pendingSignUp;
    if (u) {
      set({ users: [...get().users, u] });
      saveUsers();
      startSession(u.id);
    }
    navigate?.({ session: { currentTask: null }, decorateUrl: (url) => url });
  },
};

export function useSignUp() {
  const errors = useAuthStore((s) => s.signUpErrors);
  const fetchStatus = useAuthStore((s) => s.fetchStatus);
  useAuthStore((s) => s.signUpStatus);
  return { signUp, errors: { fields: errors }, fetchStatus };
}

export const tokenCache = undefined;
