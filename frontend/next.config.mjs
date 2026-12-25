function apiUrl() {
  try {
    return new URL(
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1",
    );
  } catch {
    return new URL("http://localhost:8000/api/v1");
  }
}

const api = apiUrl();
const isLocalApi = ["localhost", "127.0.0.1", "::1"].includes(api.hostname);

function apiImagePattern() {
  return {
    protocol: api.protocol.replace(":", ""),
    hostname: api.hostname,
    ...(api.port ? { port: api.port } : {}),
    pathname: "/storage/**",
  };
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Only needed so local CMS uploads (localhost Laravel) can be optimised in dev.
    dangerouslyAllowLocalIP: isLocalApi,
    remotePatterns: [
      apiImagePattern(),
      { protocol: "http", hostname: "127.0.0.1", port: "8000", pathname: "/storage/**" },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
