import "server-only";
import { createRemoteJWKSet, jwtVerify } from "jose";

const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!;

// Google's published JWKS for verifying Firebase Auth ID tokens without the
// Admin SDK (no service account needed): https://firebase.google.com/docs/auth/admin/verify-id-tokens#verify_id_tokens_using_a_third-party_jwt_library
const JWKS = createRemoteJWKSet(
    new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com")
);

// Verifica cualquier ID token de Firebase válido (sin exigir rol admin) — para
// rutas que solo necesitan "es un usuario autenticado real", como upload/delete
// de sus propios ficheros. requireAdmin añade la comprobación de rol encima.
export async function verifyIdToken(request: Request): Promise<{ uid: string; email?: string } | null> {
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) return null;
    const idToken = authHeader.slice("Bearer ".length);

    try {
        const { payload } = await jwtVerify(idToken, JWKS, {
            issuer: `https://securetoken.google.com/${PROJECT_ID}`,
            audience: PROJECT_ID,
        });
        if (!payload.sub) return null;
        return {
            uid: payload.sub,
            email: typeof payload.email === "string" ? payload.email : undefined,
        };
    } catch {
        return null;
    }
}

export async function requireAdmin(request: Request): Promise<{ uid: string; email?: string } | null> {
    const user = await verifyIdToken(request);
    if (!user) return null;
    const { uid, email } = user;
    const idToken = request.headers.get("authorization")!.slice("Bearer ".length);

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
