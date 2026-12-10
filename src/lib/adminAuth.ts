import "server-only";
import { createRemoteJWKSet, jwtVerify } from "jose";

const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!;

// Google's published JWKS for verifying Firebase Auth ID tokens without the
// Admin SDK (no service account needed): https://firebase.google.com/docs/auth/admin/verify-id-tokens#verify_id_tokens_using_a_third-party_jwt_library
const JWKS = createRemoteJWKSet(
    new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com")
);

export async function requireAdmin(request: Request): Promise<{ uid: string; email?: string } | null> {
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) return null;
    const idToken = authHeader.slice("Bearer ".length);

    let uid: string;
    let email: string | undefined;
    try {
        const { payload } = await jwtVerify(idToken, JWKS, {
            issuer: `https://securetoken.google.com/${PROJECT_ID}`,
            audience: PROJECT_ID,
        });
        if (!payload.sub) return null;
        uid = payload.sub;
        email = typeof payload.email === "string" ? payload.email : undefined;
    } catch {
        return null;
    }

    // Confirm the admin role by reading the user's own roles_admin doc through
    // the Firestore REST API using their ID token — firestore.rules already
    // allows `get` on roles_admin/{uid} only for that same uid, so a 200 here
    // means Firestore itself confirmed admin status, not just a valid token.
    const res = await fetch(
        `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/roles_admin/${uid}`,
        { headers: { Authorization: `Bearer ${idToken}` }, cache: "no-store" }
    );
    if (!res.ok) return null;

    return { uid, email };
}
