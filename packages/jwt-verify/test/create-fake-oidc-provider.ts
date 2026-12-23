import { exportJWK, generateKeyPair, type JWTPayload, SignJWT } from "jose";

const authorityHost = "https://oidc.example.com";
const issuer = "https://issuer.example.com";

/**
 * OIDC provider without network: `fetch` answers its requests, and
 * `signToken` creates valid tokens.
 */
export const createFakeOidcProvider = async () => {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const jwk = { ...(await exportJWK(publicKey)), alg: "RS256", kid: "key-1" };
  return {
    options: { authorityHost, tenantId: "tenant" },
    fetch: (input: Request | URL | string): Promise<Response> => {
      const url = input instanceof Request ? input.url : String(input);
      return Promise.resolve(
        Response.json(
          url.includes("openid-configuration")
            ? { issuer, jwks_uri: `${authorityHost}/keys` }
            : { keys: [jwk] }
        )
      );
    },
    signToken: (payload: JWTPayload): Promise<string> =>
      new SignJWT(payload)
        .setProtectedHeader({ alg: "RS256", kid: "key-1" })
        .setIssuer(issuer)
        .setExpirationTime("1h")
        .sign(privateKey),
  };
};
