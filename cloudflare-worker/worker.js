/**
 * PhotoDeck Subdomain Router
 *
 * This Cloudflare Worker rewrites the Host header for subdomain requests
 * so that Firebase Hosting serves the correct content.
 *
 * Example:
 *   Request: https://photo-1.photodeck.us/some-path
 *   -> Forwarded to Firebase with Host: photodeck.us
 *   -> Firebase serves content for photodeck.us
 *   -> Response returned to user at photo-1.photodeck.us
 */

// Configuration
const ORIGIN_HOST = 'photodeck.us';
const FIREBASE_ORIGIN = 'photodeck-881c2.web.app';

/**
 * Handle incoming requests
 */
async function handleRequest(request) {
  const url = new URL(request.url);
  const hostname = url.hostname;

  // Check if this is a subdomain of photodeck.us
  if (hostname.endsWith('.photodeck.us') && hostname !== 'www.photodeck.us') {
    // Extract the subdomain (tenant slug)
    const subdomain = hostname.replace('.photodeck.us', '');

    // Create a new URL pointing to the origin
    const originUrl = new URL(request.url);
    originUrl.hostname = FIREBASE_ORIGIN;

    // Create new headers with the rewritten Host
    const newHeaders = new Headers(request.headers);
    newHeaders.set('Host', ORIGIN_HOST);
    newHeaders.set('X-Forwarded-Host', hostname);
    newHeaders.set('X-Original-Host', hostname);
    newHeaders.set('X-Tenant-Subdomain', subdomain);

    // Create the new request
    const newRequest = new Request(originUrl.toString(), {
      method: request.method,
      headers: newHeaders,
      body: request.body,
      redirect: 'manual', // Handle redirects manually
    });

    // Fetch from origin
    const response = await fetch(newRequest);

    // Create new response headers
    const responseHeaders = new Headers(response.headers);

    // Handle redirects - rewrite Location header to use original subdomain
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('Location');
      if (location) {
        const locationUrl = new URL(location, originUrl);
        // If redirect is to the origin, rewrite it to the subdomain
        if (locationUrl.hostname === FIREBASE_ORIGIN || locationUrl.hostname === ORIGIN_HOST) {
          locationUrl.hostname = hostname;
          responseHeaders.set('Location', locationUrl.toString());
        }
      }
    }

    // Return the response with potentially modified headers
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
    });
  }

  // For non-subdomain requests (like www.photodeck.us or photodeck.us), pass through
  return fetch(request);
}

// Worker event listener
addEventListener('fetch', (event) => {
  event.respondWith(handleRequest(event.request));
});

// For Workers using ES modules syntax (wrangler 2+)
export default {
  async fetch(request, _env, _ctx) {
    return handleRequest(request);
  },
};
