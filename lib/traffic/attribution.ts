function short(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function attribution(data: Record<string, unknown>) {
  const source = short(data.source, 120).toLowerCase().replace(/[^a-z0-9. _-]/g, "") || "direct";
  const medium = short(data.medium, 40).toLowerCase();
  const referrer = short(data.referrer, 120).toLowerCase().replace(/[^a-z0-9.-]/g, "");
  const candidate = source === "direct" ? referrer : source;
  const paid = /^(cpc|ppc|paid|paidsearch|paid_search|display|cpm)$/.test(medium) || Boolean(data.gclid || data.msclkid);
  // Only a search engine's main host counts as organic. ads.google.com is a referral without a paid marker.
  const search = /^(?:www\.|m\.)?(?:google|bing|yahoo|duckduckgo|ecosia)\.[a-z.]{2,}$/.test(candidate)
    || /^(?:google|bing|yahoo|duckduckgo|ecosia)$/.test(candidate);
  const social = /(^|\.)(facebook|instagram|linkedin|tiktok|pinterest|reddit|x|twitter)\./.test(candidate) || /^(facebook|instagram|linkedin|tiktok|pinterest|reddit|x|twitter)$/.test(candidate);
  const channel = paid ? "Paid" : medium === "email" ? "Email" : medium === "organic" || (!medium && search) ? "Organic search"
    : medium === "social" || (!medium && social) ? "Social" : source !== "direct" || referrer ? "Referral" : "Direct";
  return { channel, source: data.gclid && source === "direct" ? "google" : data.msclkid && source === "direct" ? "bing" : candidate || "direct", campaign: short(data.campaign, 120) };
}

export function leadAttribution(data: unknown) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { channel: "Unknown", source: "unknown", campaign: "", basis: "No visit data" };
  }
  const visit = data as Record<string, unknown>;
  const regular = attribution(visit);
  const source = short(visit.source, 120).toLowerCase();
  const medium = short(visit.medium, 40).toLowerCase();
  const campaign = short(visit.campaign, 120).toLowerCase();
  const google = /^(?:google|www\.google\.com|google\.com)$/.test(regular.source);
  const paid = regular.channel === "Paid";
  if (paid && (Boolean(visit.gclid) || google)) {
    return { ...regular, channel: "Google Ads", basis: visit.gclid ? "Google Ads click ID" : "Tagged paid link" };
  }
  if (!paid && (/^(?:gbp|gmb|google_business_profile|google-business-profile)$/.test(source)
    || (google && /(?:^|[_-])(?:gbp|gmb|google_business_profile|google-business-profile)(?:$|[_-])/.test(campaign)))) {
    return { ...regular, channel: "Google Business Profile", basis: "Tagged GBP link" };
  }
  if (regular.channel === "Organic search") {
    return { ...regular, basis: medium === "organic" ? "Tagged organic link" : "Search referrer" };
  }
  return { ...regular, basis: paid ? "Paid click marker" : source !== "" ? "Tagged link" : regular.source !== "direct" ? "Referrer" : "No referrer or tags" };
}
