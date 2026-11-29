const CACHE_KEY = "social-feed:v1";

function responseHeaders(env, extra = {}) {
    const origin = env.SOCIAL_FEED_ALLOWED_ORIGIN || "*";
    return {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Content-Type": "application/json; charset=utf-8",
        ...(origin === "*" ? {} : { Vary: "Origin" }),
        ...extra
    };
}

function jsonResponse(body, env, status = 200) {
    return new Response(JSON.stringify(body), { status, headers: responseHeaders(env) });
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
    if (!response.ok && response.status === 401) {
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

async function fetchLinkedIn(env) {
    if (env.LINKEDIN_FEED_URL) {
        const response = await fetch(env.LINKEDIN_FEED_URL);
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
        image: linkedinImage(post),
        permalink: post.permalink || "",
        createdAt: post.createdAt || post.created_time || ""
    }));
    return { status: "connected", posts };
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

export default {
    async fetch(request, env) {
        if (request.method === "OPTIONS") {
            return new Response(null, { status: 204, headers: responseHeaders(env) });
        }

        const path = new URL(request.url).pathname;
        if (request.method !== "GET" || !path.endsWith("/social-feed")) {
            return jsonResponse({ error: "Not found" }, env, 404);
        }

        const cached = await readCache(env);
        const [instagramResult, linkedinResult] = await Promise.allSettled([
            fetchInstagram(env),
            fetchLinkedIn(env)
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

        const hasPosts = Object.values(sources).some((source) => source.posts?.length);
        if (!hasPosts && cached) {
            return jsonResponse({
                ...cached,
                stale: true,
                warning: warnings.join(" ") || "Live feeds returned no posts; showing cached results."
            }, env);
        }

        const payload = {
            generatedAt: new Date().toISOString(),
            sources,
            ...(warnings.length ? { warning: warnings.join(" ") } : {})
        };

        if (hasPosts) {
            await writeCache(env, payload);
        }
        return jsonResponse(payload, env);
    }
};
