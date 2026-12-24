// Rating prompt: thin wrapper over the shared policy in rate-prompt.js (a classic script
// loaded by index.html). Every call is a safe no-op on the web.
const RP = () => window.RatePrompt;
export function initRating() {
  try { RP()?.init({ iosAppId: '6838078108', androidPackage: 'com.studymusictheory.pitchline', ignoreRejections: true }); } catch { /* */ }
}
export function goodMoment() { try { RP()?.success(); } catch { /* */ } }
export function openStorePage() { try { RP()?.openStore(); } catch { /* */ } }
