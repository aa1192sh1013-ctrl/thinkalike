import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // conversations.json 업로드는 수 MB~수십 MB가 될 수 있습니다.
  // 서버 액션을 쓸 경우를 대비해 본문 크기 제한을 넉넉히 잡아 둡니다.
  experimental: {
    serverActions: {
      bodySizeLimit: "50mb",
    },
  },
};

export default nextConfig;
