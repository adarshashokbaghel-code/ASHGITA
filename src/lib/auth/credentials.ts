export function getAuthCredentials() {
  return {
    email: process.env.AUTH_EMAIL ?? "noreply@upgradsot.com",
    password: process.env.AUTH_PASSWORD ?? "123456",
  };
}
