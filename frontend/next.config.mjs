function apiImagePattern() {
  try {
    const url = new URL(
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1",
    );

    return {
      protocol: url.protocol.replace(":", ""),
      hostname: url.hostname,
      ...(url.port ? { port: url.port } : {}),
      pathname: "/storage/**",
    };
  } catch {
    return {
      protocol: "http",
      hostname: "localhost",
      port: "8000",
      pathname: "/storage/**",
    };
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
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
