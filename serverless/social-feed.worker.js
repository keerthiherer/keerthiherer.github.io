const CACHE_KEY = "social-feed:v1";

function responseHeaders(env, extra = {}) {
    const origin = env.SOCIAL_FEED_ALLOWED_ORIGIN || "*";
    return {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Cache-Control": "public, max-age=60",
        "Content-Type": "application/json; charset=utf-8",
        ...(origin === "*" ? {} : { Vary: "Origin" }),
        ...extra
    };
}

function jsonResponse(body, env, status = 200) {
    return new Response(JSON.stringify(body), { status, headers: responseHeaders(env) });
}

function isAllowedOrigin(env, request) {
    const allowed = env.SOCIAL_FEED_ALLOWED_ORIGIN;
    if (!allowed || allowed === "*") return true;
    return request.headers.get("Origin") === allowed;
}

function imageProxyUrl(origin, imageUrl) {
    if (!imageUrl) return "";
    try {
        const url = new URL(imageUrl);
        if (url.protocol !== "https:") return "";
        return `${origin.replace(/\/$/, "")}/social-feed-image?url=${encodeURIComponent(url.href)}`;
    } catch {
        return "";
    }
}

function parsedHosts(value) {
    return new Set(String(value || "").split(",").map((host) => host.trim().toLowerCase()).filter(Boolean));
}

function trustedProviderUrl(raw, env) {
    if (!raw) return "";
    try {
        const url = new URL(raw);
        if (url.protocol !== "https:") return "";
        const hosts = parsedHosts(env.LINKEDIN_FEED_HOSTS);
        if (hosts.size && !hosts.has(url.hostname.toLowerCase())) return "";
        return url.href;
    } catch {
        return "";
    }
}

async function readToken(env) {
    if (env.SOCIAL_TOKENS) {
        const stored = await env.SOCIAL_TOKENS.get("instagram_access_token");
        if (stored) return stored;
    }
    return env.INSTAGRAM_ACCESS_TOKEN || "";
}

async function refreshInstagramToken(env, token) {
    const url = new URL("https://graph.instagram.com/refresh_access_token");
    url.searchParams.set("grant_type", "ig_refresh_token");
    url.searchParams.set("access_token", token);
    const response = await fetch(url.toString());
    if (!response.ok) return token;
    const data = await response.json();
    if (!data.access_token) return token;
    if (env.SOCIAL_TOKENS) {
        await env.SOCIAL_TOKENS.put("instagram_access_token", data.access_token);
    }
    return data.access_token;
}

async function fetchInstagram(env) {
    if (!env.INSTAGRAM_USER_ID || (!env.INSTAGRAM_ACCESS_TOKEN && !env.SOCIAL_TOKENS)) {
        return { status: "not_configured", posts: [] };
    }

    const base = env.INSTAGRAM_GRAPH_BASE || "https://graph.instagram.com/v27.0";
    let token = await readToken(env);
    const endpoint = new URL(`${base}/${encodeURIComponent(env.INSTAGRAM_USER_ID)}/media`);
    endpoint.searchParams.set("fields", "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp");
    endpoint.searchParams.set("limit", String(env.INSTAGRAM_LIMIT || 4));

    let response = await fetch(`${endpoint}&access_token=${encodeURIComponent(token)}`);
    if (response.status === 401) {
        token = await refreshInstagramToken(env, token);
        response = await fetch(`${endpoint}&access_token=${encodeURIComponent(token)}`);
    }

    if (!response.ok) {
        return { status: "unavailable", posts: [], warning: `Instagram API returned ${response.status}.` };
    }

    const data = await response.json();
    const posts = (data.data || []).map((post) => ({
        caption: post.caption || "",
        image: post.thumbnail_url || post.media_url || "",
        permalink: post.permalink || "",
        timestamp: post.timestamp || ""
    }));
    return { status: "connected", posts };
}

function linkedinImage(post) {
    const artifacts = post.content?.media?.artifacts;
    if (!Array.isArray(artifacts)) return "";
    const image = artifacts.find((item) => item.mediaType === "image");
    return image?.downloadUrl || artifacts[0]?.downloadUrl || "";
}

async function fetchLinkedIn(env, origin) {
    const provider = trustedProviderUrl(env.LINKEDIN_FEED_URL, env);
    if (env.LINKEDIN_FEED_URL && !provider) {
        return { status: "unavailable", posts: [], warning: "LINKEDIN_FEED_URL must be an approved HTTPS endpoint." };
    }
    if (provider) {
        const response = await fetch(provider);
        if (!response.ok) {
            return { status: "unavailable", posts: [], warning: `LinkedIn provider returned ${response.status}.` };
        }
        const data = await response.json();
        const items = Array.isArray(data) ? data : data.posts || [];
        return {
            status: "connected",
            posts: items.map((post) => ({
                commentary: post.commentary || post.text || "",
                image: post.image || linkedinImage(post),
                permalink: post.permalink || post.url || "",
                createdAt: post.createdAt || post.timestamp || ""
            }))
        };
    }

    if (!env.LINKEDIN_ACCESS_TOKEN || !env.LINKEDIN_PERSON_URN) {
        return { status: "not_configured", posts: [] };
    }

    const endpoint = new URL("https://api.linkedin.com/rest/posts");
    endpoint.searchParams.set("q", "author");
    endpoint.searchParams.set("author", env.LINKEDIN_PERSON_URN);
    endpoint.searchParams.set("count", String(env.LINKEDIN_LIMIT || 4));
    endpoint.searchParams.set("sortBy", "CREATED");

    const response = await fetch(endpoint.toString(), {
        headers: {
            Authorization: `Bearer ${env.LINKEDIN_ACCESS_TOKEN}`,
            "Linkedin-Version": env.LINKEDIN_API_VERSION || "202611",
            "X-Restli-Protocol-Version": "2.0.0"
        }
    });

    if (response.status === 403 || response.status === 401) {
        return {
            status: "restricted",
            posts: [],
            warning: "LinkedIn personal feed access requires approved r_member_social scope; the profile link is shown instead."
        };
    }
    if (!response.ok) {
        return { status: "unavailable", posts: [], warning: `LinkedIn API returned ${response.status}.` };
    }

    const data = await response.json();
    const posts = (data.elements || []).map((post) => ({
        commentary: post.commentary || post.text || "",
        image: imageProxyUrl(origin, linkedinImage(post)),
        permalink: post.permalink || "",
        createdAt: post.createdAt || post.created_time || ""
    }));
    return { status: "connected", posts };
}

async function proxyLinkedInImage(request, env) {
    const raw = new URL(request.url).searchParams.get("url");
    if (!raw) return new Response("Missing image URL", { status: 400, headers: { "Content-Type": "text/plain; charset=utf-8" } });

    let target;
    try {
        target = new URL(raw);
    } catch {
        return new Response("Invalid image URL", { status: 400, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }

    const hosts = parsedHosts(env.LINKEDIN_MEDIA_HOSTS || "media.licdn.com");
    if (target.protocol !== "https:" || !hosts.has(target.hostname.toLowerCase())) {
        return new Response("Image host not allowed", { status: 403, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }

    const headers = {};
    if (env.LINKEDIN_ACCESS_TOKEN) headers.Authorization = `Bearer ${env.LINKEDIN_ACCESS_TOKEN}`;
    const response = await fetch(target.href, { headers });
    if (!response.ok) return new Response("Image unavailable", { status: 502, headers: { "Content-Type": "text/plain; charset=utf-8" } });

    const type = response.headers.get("Content-Type") || "image/jpeg";
    if (!type.startsWith("image/")) {
        return new Response("Unexpected image response", { status: 502, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }

    return new Response(response.body, {
        status: 200,
        headers: {
            "Cache-Control": "public, max-age=3600",
            "Content-Type": type,
            "Cross-Origin-Resource-Policy": "cross-origin"
        }
    });
}

async function readCache(env) {
    if (!env.SOCIAL_CACHE) return null;
    return env.SOCIAL_CACHE.get(CACHE_KEY, "json");
}

async function writeCache(env, payload) {
    if (!env.SOCIAL_CACHE) return;
    await env.SOCIAL_CACHE.put(CACHE_KEY, JSON.stringify(payload), {
        expirationTtl: Number(env.SOCIAL_CACHE_TTL || 900)
    });
}

function hasPosts(sources) {
    return Object.values(sources).some((source) => source.posts?.length);
}

function staleResponse(cached, warnings, env) {
    return jsonResponse({
        ...cached,
        stale: true,
        warning: warnings.join(" ") || "Live feeds returned no posts; showing cached results."
    }, env);
}

async function buildPayload(env, origin) {
    const [instagramResult, linkedinResult] = await Promise.allSettled([
        fetchInstagram(env),
        fetchLinkedIn(env, origin)
    ]);

    const sources = {};
    const warnings = [];

    [["instagram", instagramResult], ["linkedin", linkedinResult]].forEach(([name, result]) => {
        if (result.status === "fulfilled") {
            sources[name] = result.value;
            if (result.value.warning) warnings.push(result.value.warning);
        } else {
            sources[name] = { status: "unavailable", posts: [], warning: result.reason?.message || "Feed request failed." };
            warnings.push(sources[name].warning);
        }
    });

    const payload = {
        generatedAt: new Date().toISOString(),
        sources,
        ...(warnings.length ? { warning: warnings.join(" ") } : {})
    };
    return { payload, warnings };
}

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        const path = url.pathname;

        if (path.endsWith("/social-feed-image") && request.method === "GET") {
            return proxyLinkedInImage(request, env);
        }

        if (request.method === "OPTIONS") {
            return new Response(null, { status: 204, headers: responseHeaders(env) });
        }
        if (!isAllowedOrigin(env, request)) {
            return jsonResponse({ error: "Forbidden" }, env, 403);
        }
        if (request.method !== "GET" || !path.endsWith("/social-feed")) {
            return jsonResponse({ error: "Not found" }, env, 404);
        }

        const cached = await readCache(env);
        const ttlMs = Number(env.SOCIAL_CACHE_TTL || 900) * 1000;
        const cachedAt = cached?.generatedAt ? new Date(cached.generatedAt).getTime() : 0;
        if (cachedAt && Date.now() - cachedAt < ttlMs) {
            return jsonResponse({ ...cached, cached: true }, env);
        }

        const { payload, warnings } = await buildPayload(env, url.origin);
        if (!hasPosts(payload.sources) && cached) {
            return staleResponse(cached, warnings, env);
        }
        if (hasPosts(payload.sources)) {
            await writeCache(env, payload);
        }
        return jsonResponse(payload, env);
    },

    async scheduled(controller, env, ctx) {
        const origin = env.SOCIAL_FEED_ORIGIN || "https://keerthiherer.github.io";
        const { payload } = await buildPayload(env, origin);
        if (hasPosts(payload.sources)) {
            ctx.waitUntil(writeCache(env, payload));
        }
    }
};
